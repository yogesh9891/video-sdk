import { Request, Response } from 'express';
import { VideoEvent, IVideoEvent } from '../models/VideoEvent';
import { User } from '../models/User';
import { Participant, IParticipant } from '../models/Participant';
import { Waitlist, IWaitlist } from '../models/Waitlist';
import { Consultant } from '../models/Consultant';
import { 
    generateJoinToken, 
    generateRoleBasedToken,
    createRoomIfNotExists, 
    deleteRoom as deleteLiveKitRoom,
    getRoomStats, 
    generateModeratorToken,
    generateViewerToken
} from '../services/liveket';
import RedisVideoService from '../services/redis-enhanced';
import { startWaitlistTimer, cancelWaitlistTimer, extendWaitlistTimer, getWaitlistRemainingTime, getWaitlistSessionData, updateWaitlistTimer } from '../services/waitlistTimerService';
import { v4 as uuidv4 } from 'uuid';
import { ObjectId } from 'mongodb';
import { config } from '../config/config';

// Helper function to get participant permissions based on role
const getParticipantPermissions = (isHost: boolean, isModerator: boolean, isViewer: boolean) => {
    return {
        canVideo: !isViewer,
        canAudio: !isViewer,
        canChat: true,
        canScreenShare: isModerator,
        canModerate: isModerator,
        canEndEvent: isHost,
        canBlockUsers: isModerator,
        canViewParticipantList: true,
        canSendMessages: true,
        canReceiveMessages: true,
        isHost,
        isModerator,
        isViewer
    };
};

// Extended interface for VideoEventCache to match our usage
interface ExtendedVideoEventCache {
    eventId: string;
    roomId: string;
    name: string;
    status: string;
    participantCount: number;
    maxParticipants: number;
    hostId: string;
    settings: {
        allowChat: boolean;
        allowScreenShare: boolean;
        allowRecording: boolean;
        requireApproval: boolean;
        autoRecord: boolean;
    };
    permissions: {
        canJoin: {
            enabled: boolean;
            onlySubscribers: boolean;
            minWalletBalance: number;
        };
        canChat: {
            enabled: boolean;
            onlySubscribers: boolean;
            minWalletBalance: number;
        };
        canVideo: {
            enabled: boolean;
            onlySubscribers: boolean;
            minWalletBalance: number;
        };
        canAudio: {
            enabled: boolean;
            onlySubscribers: boolean;
            minWalletBalance: number;
        };
    };
    createdAt: number;
    // Additional fields for database events
    _id?: string;
    event_name?: string;
    greeting_message?: string;
    expected_duration?: number;
    max_participants?: number;
    is_private?: boolean;
    current_participants?: number;
    created_by?: any;
    room_id?: string;
    started_at?: Date;
    ended_at?: Date;
    created_at?: number;
    updated_at?: number;
}

export class VideoEventController {

    static async likeEvent(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const { isLiked } = req.body;
            let userId = req.user?.id || req.body.userId;
            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }
        
            const participant = await Participant.findOne({ identity: userId });
            if (!participant) {
                res.status(404).json({
                    success: false,
                    message: 'Participant not found'
                });
                return;
            }
            participant.isLiked = isLiked;
            await participant.save();
            if (isLiked) {
                videoEvent.likes++;
            } else {
                videoEvent.likes--;
            }
            await videoEvent.save();
            res.status(200).json({
                success: true,
                message: 'Event liked successfully',
                data: {
                    likes: videoEvent.likes
                }
            }); 
        }
        catch (error) {
            console.error('❌ Error liking event:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to like event',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
    /**
     * Create a new video event
     * POST /api/video-events
     */
    static async createVideoEvent(req: Request, res: Response): Promise<void> {
        try {
            const {
                event_name,
                greeting_message,
                duration,
                max_participants = 20,
                is_private = false,
                settings = {},
                permissions = {}
            } = req.body;

            const createdBy = req.user?.id || req.body.createdBy;

            if (!createdBy) {
                res.status(400).json({
                    success: false,
                    message: 'User ID is required'
                });
                return;
            }

            // Validate required fields
            if (!event_name || event_name.trim().length === 0) {
                res.status(400).json({
                    success: false,
                    message: 'Event name is required'
                });
                return;
            }

            if (!greeting_message || greeting_message.trim().length === 0) {
                res.status(400).json({
                    success: false,
                    message: 'Greeting message is required'
                });
                return;
            }

            const roomId = uuidv4();

            // Create room in LiveKit
            const livekitRoom = await createRoomIfNotExists(roomId, {
                name: event_name,
                maxParticipants: max_participants
            });

            // Create video event in database
            const videoEvent = new VideoEvent({
                event_name: event_name.trim(),
                greeting_message: greeting_message.trim(),
                expected_duration: duration || 60,
                max_participants,
                is_private,
                created_by: new ObjectId(createdBy),
                room_id: roomId,
                settings: {
                    allowChat: settings.allowChat !== false,
                    allowScreenShare: settings.allowScreenShare !== false,
                    allowRecording: settings.allowRecording || false,
                    requireApproval: settings.requireApproval || false,
                    autoRecord: settings.autoRecord || false
                },
                permissions: {
                    canJoin: {
                        enabled: permissions.canJoin?.enabled !== false,
                        onlySubscribers: permissions.canJoin?.onlySubscribers || false,
                        minWalletBalance: permissions.canJoin?.minWalletBalance || 0
                    },
                    canChat: {
                        enabled: permissions.canChat?.enabled !== false,
                        onlySubscribers: permissions.canChat?.onlySubscribers || false,
                        minWalletBalance: permissions.canChat?.minWalletBalance || 0
                    },
                    canVideo: {
                        enabled: permissions.canVideo?.enabled !== false,
                        onlySubscribers: permissions.canVideo?.onlySubscribers || false,
                        minWalletBalance: permissions.canVideo?.minWalletBalance || 0
                    },
                    canAudio: {
                        enabled: permissions.canAudio?.enabled !== false,
                        onlySubscribers: permissions.canAudio?.onlySubscribers || false,
                        minWalletBalance: permissions.canAudio?.minWalletBalance || 0
                    }
                }
            });

            await videoEvent.save();

            // Cache the event
            await RedisVideoService.cacheVideoEvent({
                eventId: videoEvent._id?.toString() || '',
                roomId: videoEvent.room_id,
                name: videoEvent.event_name,
                status: videoEvent.status,
                participantCount: videoEvent.current_participants,
                maxParticipants: videoEvent.max_participants,
                hostId: videoEvent.created_by?.toString() || '',
                settings: videoEvent.settings,
                permissions: videoEvent.permissions,
                createdAt: videoEvent.createdAt.getTime()
            });

            res.status(201).json({
                success: true,
                message: 'Video event created successfully',
                data: {
                    _id: videoEvent._id,
                    event_name: videoEvent.event_name,
                    greeting_message: videoEvent.greeting_message,
                    expected_duration: videoEvent.expected_duration,
                    max_participants: videoEvent.max_participants,
                    is_private: videoEvent.is_private,
                    status: videoEvent.status,
                    room_id: videoEvent.room_id,
                    settings: videoEvent.settings,
                    permissions: videoEvent.permissions,
                    created_at: videoEvent.createdAt
                }
            });

        } catch (error) {
            console.error('❌ Error creating video event:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to create video event',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get all video events
     * GET /api/video-events
     */
    static async getVideoEvents(req: Request, res: Response): Promise<void> {
        try {
            const { status, created_by, limit = 50, page = 1 } = req.query;

            let filter: any = {};
            
            if (status) {
                filter.status = status;
            }
            
            if (created_by) {
                filter.created_by = new ObjectId(created_by as string);
            }

            const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

            const videoEvents = await VideoEvent.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit as string))
                .lean();
            const total = await VideoEvent.countDocuments(filter);

            res.json({
                success: true,
                data: videoEvents.map(event => ({
                    _id: event._id,
                    event_name: event.event_name,
                    greeting_message: event.greeting_message,
                    expected_duration: event.expected_duration,
                    max_participants: event.max_participants,
                    is_private: event.is_private,
                    status: event.status,
                    current_participants: event.current_participants,
                    created_by: event.created_by?.toString() || '',
                    room_id: event.room_id,
                    started_at: event.started_at,
                    ended_at: event.ended_at,
                    settings: event.settings,
                    permissions: event.permissions,
                    created_at: event.createdAt,
                    updated_at: event.updatedAt
                })),
                pagination: {
                    page: parseInt(page as string),
                    limit: parseInt(limit as string),
                    total,
                    pages: Math.ceil(total / parseInt(limit as string))
                }
            });

        } catch (error) {
            console.error('❌ Error fetching video events:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch video events',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get live video events
     * GET /api/video-events/live
     */
   

    /**
     * GET /api/video-events/live/current
     * Get the latest live event with previous and next event IDs
     */
    static async getCurrentLiveEvent(req: Request, res: Response): Promise<void> {
        try {
            const { created_by } = req.query;

            let filter: any = { status: 'live' };
            
            if (created_by) {
                filter.created_by = new ObjectId(created_by as string);
            }

            // Get the latest live event
            const currentEvent = await VideoEvent.findOne(filter)
                .sort({ started_at: -1, createdAt: -1 })
                .lean();
            if (!currentEvent) {
                res.json({
                    success: true,
                    data: null,
                    message: 'No live events found'
                });
                return;
            }

            // Get previous event (most recent event before current one)
            const previousEvent = await VideoEvent.findOne({
                ...filter,
                $or: [
                    { started_at: { $lt: currentEvent.started_at } },
                    { 
                        started_at: { $eq: currentEvent.started_at },
                        createdAt: { $lt: currentEvent.createdAt }
                    }
                ]
            })
            .sort({ started_at: -1, createdAt: -1 })
            .select('_id event_name status started_at createdAt');

            // Get next event (most recent event after current one)
            const nextEvent = await VideoEvent.findOne({
                ...filter,
                $or: [
                    { started_at: { $gt: currentEvent.started_at } },
                    { 
                        started_at: { $eq: currentEvent.started_at },
                        createdAt: { $gt: currentEvent.createdAt }
                    }
                ]
            })
            .sort({ started_at: 1, createdAt: 1 })
            .select('_id event_name status started_at createdAt');

            // Format the response
            const response = {
                _id: currentEvent._id,
                event_name: currentEvent.event_name,
                greeting_message: currentEvent.greeting_message,
                expected_duration: currentEvent.expected_duration,
                max_participants: currentEvent.max_participants,
                is_private: currentEvent.is_private,
                status: currentEvent.status,
                current_participants: currentEvent.current_participants,
                created_by: currentEvent.created_by?.toString() || '',
                room_id: currentEvent.room_id,
                started_at: currentEvent.started_at,
                ended_at: currentEvent.ended_at,
                settings: currentEvent.settings,
                permissions: currentEvent.permissions,
                created_at: currentEvent.createdAt,
                updated_at: currentEvent.updatedAt,
                navigation: {
                    previous: previousEvent ? {
                        _id: previousEvent._id,
                        event_name: previousEvent.event_name,
                        status: previousEvent.status,
                        started_at: previousEvent.started_at,
                        created_at: previousEvent.createdAt
                    } : null,
                    next: nextEvent ? {
                        _id: nextEvent._id,
                        event_name: nextEvent.event_name,
                        status: nextEvent.status,
                        started_at: nextEvent.started_at,
                        created_at: nextEvent.createdAt
                    } : null
                }
            };

            res.json({
                success: true,
                data: response
            });

        } catch (error) {
            console.error('❌ Error fetching current live event:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch current live event',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get a specific video event by ID
     * GET /api/video-events/:eventId
     */
    static async getVideoEvent(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;

            // Try to get from cache first
            let event = await RedisVideoService.getCachedVideoEvent(eventId);

            if (!event) {
                // Get from database
                const dbEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) })
                    .lean();
                
                if (!dbEvent) {
                    res.status(404).json({
                        success: false,
                        message: 'Video event not found'
                    });
                    return;
                }

                event = {
                    eventId: dbEvent._id?.toString() || '',
                    roomId: dbEvent.room_id,
                    name: dbEvent.event_name,
                    status: dbEvent.status,
                    participantCount: dbEvent.current_participants,
                    maxParticipants: dbEvent.max_participants,
                    hostId: dbEvent.created_by?._id?.toString() || '',
                    settings: dbEvent.settings,
                    permissions: dbEvent.permissions,
                    createdAt: dbEvent.createdAt.getTime(),
                    // Additional fields for response
                    _id: dbEvent._id?.toString(),
                    event_name: dbEvent.event_name,
                    greeting_message: dbEvent.greeting_message,
                    expected_duration: dbEvent.expected_duration,
                    max_participants: dbEvent.max_participants,
                    is_private: dbEvent.is_private,
                    current_participants: dbEvent.current_participants,
                    created_by: dbEvent.created_by?.toString() || '',
                    room_id: dbEvent.room_id,
                    started_at: dbEvent.started_at,
                    ended_at: dbEvent.ended_at,
                    created_at: dbEvent.createdAt.getTime(),
                    updated_at: dbEvent.updatedAt.getTime()
                } as ExtendedVideoEventCache;

                // Cache the event
                await RedisVideoService.cacheVideoEvent(event);
            }

            if (!event) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Get LiveKit room stats
            const livekitStats = await getRoomStats(event.roomId);

            // Get participants
            const participants = await Participant.find({ roomId: event.roomId, isOnline: true }).sort({ joinedAt: 1 });

            res.json({
                success: true,
                data: {
                    ...event,
                    livekit_stats: livekitStats,
                    participants: participants.map(p => ({
                        userId: p.identity,
                        name: p.name,
                        profileImage: p.metadata?.profileImage || null,
                        isOnline: p.isOnline,
                        joinedAt: p.joinedAt,
                        wallet: p.metadata?.wallet || 0
                    }))
                }
            });

        } catch (error) {
            console.error('❌ Error fetching video event:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch video event',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Update a video event
     * PUT /api/video-events/:eventId
     */
    static async updateVideoEvent(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const updateData = req.body;

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if user is the creator
            if (videoEvent.created_by?.toString() !== req.user?.id) {
                res.status(403).json({
                    success: false,
                    message: 'You can only update your own video events'
                });
                return;
            }

            // Update allowed fields
            const allowedFields = ['event_name', 'greeting_message', 'expected_duration', 'max_participants', 'is_private', 'settings', 'permissions', 'status'];
            
            for (const field of allowedFields) {
                if (updateData[field] !== undefined) {
                    (videoEvent as any)[field] = updateData[field];
                }
            }

            await videoEvent.save();

            // Update cache
            await RedisVideoService.cacheVideoEvent({
                eventId: videoEvent._id?.toString() || '',
                roomId: videoEvent.room_id,
                name: videoEvent.event_name,
                status: videoEvent.status,
                participantCount: videoEvent.current_participants,
                maxParticipants: videoEvent.max_participants,
                hostId: videoEvent.created_by?.toString() || '',
                settings: videoEvent.settings,
                permissions: videoEvent.permissions,
                createdAt: videoEvent.createdAt.getTime()
            });

            res.json({
                success: true,
                message: 'Video event updated successfully',
                data: {
                    _id: videoEvent._id,
                    event_name: videoEvent.event_name,
                    greeting_message: videoEvent.greeting_message,
                    expected_duration: videoEvent.expected_duration,
                    max_participants: videoEvent.max_participants,
                    is_private: videoEvent.is_private,
                    status: videoEvent.status,
                    settings: videoEvent.settings,
                    permissions: videoEvent.permissions,
                    updated_at: videoEvent.updatedAt
                }
            });

        } catch (error) {
            console.error('❌ Error updating video event:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to update video event',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Close a video event
     * POST /api/video-events/:eventId/close
     */
    static async closeVideoEvent(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if user is the creator
            if (videoEvent.created_by?.toString() !== req.user?.id) {
                res.status(403).json({
                    success: false,
                    message: 'You can only close your own video events'
                });
                return;
            }

            // End the event manually since the method might not exist
            videoEvent.status = 'ended';
            videoEvent.ended_at = new Date();
            await videoEvent.save();

            // Remove all participants
            await Participant.updateMany(
                { roomId: videoEvent.room_id },
                { isOnline: false, leftAt: new Date() }
            );

      
            // Clear cache
            await RedisVideoService.clearVideoEventCache(eventId);

            res.json({
                success: true,
                message: 'Video event closed successfully',
                data: {
                    _id: videoEvent._id,
                    status: videoEvent.status,
                    ended_at: videoEvent.ended_at
                }
            });

        } catch (error) {
            console.error('❌ Error closing video event:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to close video event',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get event participants
     * GET /api/video-events/:eventId/participants
     */
    static async getEventParticipants(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            const participants = await Participant.find({ roomId: videoEvent.room_id })
                .sort({ joinedAt: 1 });

            res.json({
                success: true,
                data: participants.map(p => ({
                    userId: p.identity,
                    name: p.name,
                    profileImage: p.metadata?.profileImage || null,
                    isOnline: p.isOnline,
                    joinedAt: p.joinedAt,
                    leftAt: p.leftAt,
                    wallet: p.metadata?.wallet || 0,
                    isBlocked: p?.isBlocked || false,
                    blockedAt: p?.blockedAt || null,
                    isRemoved: p?.isRemoved || false,
                    removedAt: p?.removedAt || null,
                    joinType: p.joinType,
                    role: p.role,
                    metadata: p.metadata
                }))
            });

        } catch (error) {
            console.error('❌ Error fetching event participants:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch event participants',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Modify participant (block/unblock)
     * POST /api/video-events/:eventId/participants/:userId
     */
    static async modifyParticipant(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, userId } = req.params;
            const { action } = req.body;

            console.log('🔄 🕵️🕵️🕵️🕵️🕵️🕵️🕵️🕵️ Modify participant:', { eventId, userId, action });

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if user is the creator
            if (videoEvent.created_by?.toString() !== req.user?.id) {
                res.status(403).json({
                    success: false,
                    message: 'You can only modify participants in your own video events'
                });
                return;
            }

            const participant = await Participant.findOne({ 
                roomId: videoEvent.room_id, 
                identity: userId 
            });

            if (!participant) {
                res.status(404).json({
                    success: false,
                    message: 'Participant not found'
                });
                return;
            }

            if (action === 'block') {
                participant.isBlocked = true;
                participant.blockedAt = new Date();
                participant.metadata = { ...participant.metadata, isBlocked: true };
            } else if (action === 'unblock') {
                participant.isBlocked = false;
                participant.blockedAt = null;
                participant.metadata = { ...participant.metadata, isBlocked: false, blockedAt: null };
            } else if (action === 'mute') {
                participant.metadata = { ...participant.metadata, isMuted: true, mutedAt: new Date() };
            } else if (action === 'unmute') {
                participant.metadata = { ...participant.metadata, isMuted: false, mutedAt: null };
            } else if (action === 'remove') {
                participant.isRemoved = true;
                participant.removedAt = new Date();
                participant.leftAt = new Date();
                participant.metadata = { ...participant.metadata, isRemoved: true, removedAt: new Date() };
            } else {
                res.status(400).json({
                    success: false,
                    message: 'Invalid action. Use "block", "unblock", "mute", "unmute", or "remove"'
                });
                return;
            }



           let updatedParticipant = await participant.save();

                        // update livekit token metadata
                        const token = await generateRoleBasedToken({
                            identity: participant.identity,
                            room: videoEvent.room_id,
                            role: participant.role,
                            joinType: updatedParticipant.metadata.joinType,
                            metadata: {
                                userId: participant.identity,
                                userName: participant.name,
                                isHost: updatedParticipant.metadata.role === 'host',
                                isModerator: updatedParticipant.metadata.role === 'moderator',
                                isViewer: updatedParticipant.metadata.role === 'viewer',
                                canVideo: updatedParticipant.metadata.canVideo,
                                canAudio: updatedParticipant.metadata.canAudio,
                                canChat: updatedParticipant.metadata.canChat,
                                ...updatedParticipant.metadata
                            }
                        });
                       
                       

            res.json({
                success: true,
                message: `Participant ${action}ed successfully`,
                data: {
                    userId: participant.identity,
                    isBlocked: participant.metadata?.isBlocked || false,
                    isOnline: participant.isOnline
                }
            });

        } catch (error) {
            console.error('❌ Error modifying participant:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to modify participant',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get event waitlist
     * GET /api/video-events/:eventId/waitlist
     */
    static async getEventWaitlist(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const { requestType, status } = req.query;

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Build filter based on query parameters
            let filter: any = { 
                eventId: eventId,
                status: { $in: ['waiting', 'accepted'] }
            };

            if (requestType) {
                filter.requestType = requestType;
            }

            if (status) {
                filter.status = status;
            }

            const waitlistEntries = await Waitlist.find(filter).sort({ position: 1, joinedAt: 1 });


            res.json({
                success: true,
                data: waitlistEntries || []
            });

        } catch (error) {
            console.error('❌ Error fetching event waitlist:', error);
            res.status(500).json({
                success: false,
                data: [],
                message: 'Failed to fetch event waitlist',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Join waitlist for video event
     * POST /api/video-events/:eventId/waitlist/join
     */
    static async joinWaitlist(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const { requestType, message, formData } = req.body;
            const currentUser = req.user;

            console.log('currentUser : ', currentUser);
            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Validate request type
            const validRequestTypes = ['chat', 'audio', 'video'];
            if (requestType && !validRequestTypes.includes(requestType)) {
                res.status(400).json({
                    success: false,
                    message: 'Invalid request type. Must be one of: chat, audio, video'
                });
                return;
            }

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if event is live
            if (videoEvent.status !== 'live') {
                res.status(400).json({
                    success: false,
                    message: 'Event is not live'
                });
                return;
            }

            // Check if user is already on waitlist
            const existingEntry = await Waitlist.findOne({
                eventId: eventId,
                userId: currentUser.id,
                status: { $in: ['waiting', 'accepted'] }
            });

            if (existingEntry) {
                res.status(400).json({
                    success: false,
                    message: 'You are already on the waitlist'
                });
                return;
            }

            // Check if user is already a participant
            const existingParticipant = await Participant.findOne({
                roomId: videoEvent.room_id,
                userId: currentUser.id,
                isOnline: true
            });

            if (existingParticipant) {
                res.status(400).json({
                    success: false,
                    message: 'You are already participating in this event'
                });
                return;
            }

            // Get consultant's price per minute for live stream waitlist
            const consultant = await Consultant.findOne({ _id: new ObjectId(videoEvent.created_by.toString()) });
            const pricePerMinute = consultant?.price?.privateCallOnLive || consultant?.price?.default || 0;

            // Get user's wallet balance
            const walletBalance = currentUser.wallet || 0;

            // Calculate requested_time in seconds: (wallet balance ÷ price per minute) × 60
            // If price per minute is 0 or wallet is 0, set requested_time to 0
            let requested_time = 0;
            if (pricePerMinute > 0 && walletBalance > 0) {
                requested_time = Math.floor((walletBalance / pricePerMinute) * 60);
            }

            // Create waitlist entry with enhanced metadata and form data
            const waitlistEntry = new Waitlist({
                eventId: eventId,
                userId: currentUser.id,
                userName: currentUser.name || currentUser.accountName || 'Anonymous',
                userAvatar: currentUser.profileImage || null,
                requestType: requestType || 'chat',
                message: message || null,
                status: 'waiting',
                formData: formData || {},
                requested_time: requested_time,
                pricePerMinute: pricePerMinute,
                metadata: {
                    wallet: walletBalance,
                    canVideo: requestType === 'video',
                    canAudio: requestType === 'audio' || requestType === 'video',
                    canChat: true,
                    requestType: requestType || 'chat',
                    joinType: requestType === 'chat' ? 'viewer' : requestType || 'chat',
                    isViewer: requestType === 'chat',
                    isParticipant: requestType === 'audio' || requestType === 'video',
                    permissions: {
                        canVideo: requestType === 'video',
                        canAudio: requestType === 'audio' || requestType === 'video',
                        canChat: true,
                        canScreenShare: false,
                        canModerate: false
                    }
                }
            });

            await waitlistEntry.save();

            res.status(201).json({
                success: true,
                message: 'Successfully joined waitlist',
                data: {
                    id: waitlistEntry._id,
                    userId: waitlistEntry.userId,
                    userName: waitlistEntry.userName,
                    userAvatar: waitlistEntry.userAvatar,
                    requestType: waitlistEntry.requestType,
                    status: waitlistEntry.status,
                    message: waitlistEntry.message,
                    position: waitlistEntry.position,
                    joinedAt: waitlistEntry.joinedAt,
                    requested_time: waitlistEntry.requested_time,
                    pricePerMinute: waitlistEntry.pricePerMinute,
                    formData: waitlistEntry.formData,
                    metadata: waitlistEntry.metadata
                }
            });

        } catch (error) {
            console.error('❌ Error joining waitlist:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to join waitlist',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Accept waitlist entry
     * POST /api/video-events/:eventId/waitlist/:waitlistId/accept
     */
    static async acceptWaitlistEntry(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, waitlistId } = req.params;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if user is the event creator
            if (videoEvent.created_by?.toString() !== currentUser.id) {
                res.status(403).json({
                    success: false,
                    message: 'Only the event creator can accept waitlist entries'
                });
                return;
            }

            const waitlistEntry = await Waitlist.findOne({
                _id: new ObjectId(waitlistId),
                eventId: eventId,
                status: 'waiting'
            });

            if (!waitlistEntry) {
                res.status(404).json({
                    success: false,
                    message: 'Waitlist entry not found or already processed'
                });
                return;
            }

            // Update waitlist entry
            waitlistEntry.status = 'accepted';
            waitlistEntry.acceptedAt = new Date();
            waitlistEntry.consultantId = currentUser.id;
            waitlistEntry.consultantName = currentUser.name || currentUser.accountName || 'Consultant';
            await waitlistEntry.save();

            // Start Redis timer for automatic session end and next user auto-accept
            if (waitlistEntry.requested_time && waitlistEntry.requested_time > 0) {
                const waitlistIdStr = String(waitlistEntry._id);
                const sessionData = {
                    waitlistId: waitlistIdStr,
                    eventId: eventId,
                    userId: waitlistEntry.userId,
                    userName: waitlistEntry.userName,
                    requestType: waitlistEntry.requestType,
                    requested_time: waitlistEntry.requested_time,
                    pricePerMinute: waitlistEntry.pricePerMinute || 0,
                    startTime: new Date().toISOString(),
                    consultantId: currentUser.id,
                    consultantName: currentUser.name || currentUser.accountName || 'Consultant'
                };

                await startWaitlistTimer(
                    waitlistIdStr,
                    eventId,
                    waitlistEntry.requested_time,
                    sessionData
                );

                // Wallet monitoring is automatically started in startWaitlistTimer
            }

            // Generate new token for the accepted user
            const isHost = false;
            const isModerator = false;
            const isViewer = waitlistEntry.requestType === 'chat';
            const canVideo = waitlistEntry.requestType === 'video';
            const canAudio = waitlistEntry.requestType === 'audio' || waitlistEntry.requestType === 'video';

            // update participant
            const participant = await Participant.findOne({
                roomId: videoEvent.room_id,
                identity: waitlistEntry.userId,
                leftAt: null,
                isBlocked: false,
                isOnline: true

            });
            if(participant) {
            participant.role = 'participant';
            participant.joinType = waitlistEntry.requestType;
                participant.metadata = { ...participant.metadata,
                    role: 'participant',
                    joinType: waitlistEntry.requestType,
                    canVideo: canVideo,
                    canAudio: canAudio,
                    canChat: true,
                    waitlistId: waitlistEntry._id
                     };
                await participant.save();
            }

            const token = await generateRoleBasedToken({
                identity: waitlistEntry.userId,
                room: videoEvent.room_id,
                role:  'participant',
                joinType: waitlistEntry.requestType as 'video' | 'audio' | 'chat' | 'viewer',
                metadata: {
                    userId: waitlistEntry.userId,
                    userName: waitlistEntry.userName,
                    isHost: isHost,
                    isModerator: isModerator,
                    isViewer: isViewer,
                    canVideo: canVideo,
                    canAudio: canAudio,
                    canChat: true,
                    waitlistAccepted: true,
                    originalRequestType: waitlistEntry.requestType
                }
            });

            // Prepare response data
            const responseData = {
                waitlistEntry: {
                    id: waitlistEntry._id,
                    userId: waitlistEntry.userId,
                    userName: waitlistEntry.userName,
                    requestType: waitlistEntry.requestType,
                    status: waitlistEntry.status,
                    acceptedAt: waitlistEntry.acceptedAt,
                    consultantId: waitlistEntry.consultantId,
                    consultantName: waitlistEntry.consultantName,
                    requested_time: waitlistEntry.requested_time || 0,
                    pricePerMinute: waitlistEntry.pricePerMinute || 0
                },
                token: {
                    token,
                    url: config.livekitUrl,
                    expiresIn: 3600,
                    roomId: videoEvent.room_id,
                    identity: videoEvent.room_id + '-' + waitlistEntry.userName,
                    name: videoEvent.event_name,
                    role: waitlistEntry.requestType === 'chat' ? 'viewer' : 'participant',
                    joinType: waitlistEntry.requestType,
                    permissions: getParticipantPermissions(isHost, isModerator, isViewer)
                },
                // Add notification data for real-time updates
            };

            res.json({
                success: true,
                message: 'Waitlist entry accepted successfully',
                data: responseData
            });

        } catch (error) {
            console.error('❌ Error accepting waitlist entry:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to accept waitlist entry',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Reject waitlist entry
     * POST /api/video-events/:eventId/waitlist/:waitlistId/reject
     */
    static async rejectWaitlistEntry(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, waitlistId } = req.params;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if user is the event creator
            if (videoEvent.created_by?.toString() !== currentUser.id) {
                res.status(403).json({
                    success: false,
                    message: 'Only the event creator can reject waitlist entries'
                });
                return;
            }

            const waitlistEntry = await Waitlist.findOne({
                _id: new ObjectId(waitlistId),
                eventId: eventId,
                status: 'waiting'
            });

            if (!waitlistEntry) {
                res.status(404).json({
                    success: false,
                    message: 'Waitlist entry not found or already processed'
                });
                return;
            }

            // Update waitlist entry
            waitlistEntry.status = 'rejected';
            waitlistEntry.rejectedAt = new Date();
            waitlistEntry.consultantId = currentUser.id;
            waitlistEntry.consultantName = currentUser.name || currentUser.accountName || 'Consultant';
            await waitlistEntry.save();

            res.json({
                success: true,
                message: 'Waitlist entry rejected successfully',
                data: {
                    id: waitlistEntry._id,
                    userId: waitlistEntry.userId,
                    userName: waitlistEntry.userName,
                    requestType: waitlistEntry.requestType,
                    status: waitlistEntry.status,
                    rejectedAt: waitlistEntry.rejectedAt,
                    consultantId: waitlistEntry.consultantId,
                    consultantName: waitlistEntry.consultantName
                }
            });

        } catch (error) {
            console.error('❌ Error rejecting waitlist entry:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to reject waitlist entry',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Remove from waitlist
     * DELETE /api/video-events/:eventId/waitlist/:waitlistId
     */
    static async removeFromWaitlist(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, waitlistId } = req.params;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            const waitlistEntry = await Waitlist.findOne({
                _id: new ObjectId(waitlistId),
                eventId: eventId
            });

            if (!waitlistEntry) {
                res.status(404).json({
                    success: false,
                    message: 'Waitlist entry not found'
                });
                return;
            }

            // Check if user is the entry owner or event creator
            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            const isOwner = waitlistEntry.userId === currentUser.id;
            const isEventCreator = videoEvent?.created_by?.toString() === currentUser.id;

            if (!isOwner && !isEventCreator) {
                res.status(403).json({
                    success: false,
                    message: 'You can only remove your own waitlist entries'
                });
                return;
            }

            await Waitlist.findByIdAndDelete(waitlistId);

            res.json({
                success: true,
                message: 'Successfully removed from waitlist',
                data: {
                    id: waitlistEntry._id,
                    userId: waitlistEntry.userId,
                    userName: waitlistEntry.userName,
                    requestType: waitlistEntry.requestType
                }
            });

        } catch (error) {
            console.error('❌ Error removing from waitlist:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to remove from waitlist',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get waitlist entries by type
     * GET /api/video-events/:eventId/waitlist/type/:requestType
     */
    static async getWaitlistByType(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, requestType } = req.params;
            const { status } = req.query;

            // Validate request type
            const validRequestTypes = ['chat', 'audio', 'video'];
            if (!validRequestTypes.includes(requestType)) {
                res.status(400).json({
                    success: false,
                    message: 'Invalid request type. Must be one of: chat, audio, video'
                });
                return;
            }

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Build filter
            let filter: any = { 
                eventId: eventId,
                requestType: requestType
            };

            if (status) {
                filter.status = status;
            } else {
                filter.status = { $in: ['waiting', 'accepted'] };
            }

            const waitlistEntries = await Waitlist.find(filter).sort({ position: 1, joinedAt: 1 });

            res.json({
                success: true,
                data: {
                    requestType: requestType,
                    entries: waitlistEntries.map(entry => ({
                        id: entry._id,
                        userId: entry.userId,
                        userName: entry.userName,
                        userAvatar: entry.userAvatar,
                        requestType: entry.requestType,
                        status: entry.status,
                        message: entry.message,
                        position: entry.position,
                        joinedAt: entry.joinedAt,
                        acceptedAt: entry.acceptedAt,
                        rejectedAt: entry.rejectedAt,
                        consultantId: entry.consultantId,
                        consultantName: entry.consultantName,
                        requested_time: entry.requested_time || 0,
                        pricePerMinute: entry.pricePerMinute || 0,
                        formData: entry.formData,
                        metadata: entry.metadata
                    })),
                    summary: {
                        total: waitlistEntries.length,
                        waiting: waitlistEntries.filter(e => e.status === 'waiting').length,
                        accepted: waitlistEntries.filter(e => e.status === 'accepted').length
                    }
                }
            });

        } catch (error) {
            console.error('❌ Error fetching waitlist by type:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch waitlist by type',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Bulk accept waitlist entries by type
     * POST /api/video-events/:eventId/waitlist/accept-type
     */
    static async bulkAcceptByType(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const { requestType, maxCount = 5 } = req.body;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Validate request type
            const validRequestTypes = ['chat', 'audio', 'video'];
            if (!validRequestTypes.includes(requestType)) {
                res.status(400).json({
                    success: false,
                    message: 'Invalid request type. Must be one of: chat, audio, video'
                });
                return;
            }

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if user is the event creator
            if (videoEvent.created_by?.toString() !== currentUser.id) {
                res.status(403).json({
                    success: false,
                    message: 'Only the event creator can accept waitlist entries'
                });
                return;
            }

            // Get waiting entries of the specified type
            const waitingEntries = await Waitlist.find({
                eventId: eventId,
                requestType: requestType,
                status: 'waiting'
            }).sort({ position: 1, joinedAt: 1 }).limit(maxCount);

            if (waitingEntries.length === 0) {
                res.json({
                    success: true,
                    message: 'No waiting entries found for this type',
                    data: {
                        accepted: [],
                        count: 0
                    }
                });
                return;
            }

            // Accept all entries
            const acceptedEntries = [];
            for (const entry of waitingEntries) {
                entry.status = 'accepted';
                entry.acceptedAt = new Date();
                entry.consultantId = currentUser.id;
                entry.consultantName = currentUser.name || currentUser.accountName || 'Consultant';
                await entry.save();

                // Generate token for each accepted entry
                const isHost = false;
                const isModerator = false;
                const isViewer = entry.requestType === 'chat';
                const canVideo = entry.requestType === 'video';
                const canAudio = entry.requestType === 'audio' || entry.requestType === 'video';

                const token = await generateRoleBasedToken({
                    identity: entry.userId,
                    room: videoEvent.room_id,
                    role: entry.requestType === 'chat' ? 'viewer' : 'participant',
                    // joinType: entry.requestType === 'chat' ? 'viewer' : entry.requestType,
                    metadata: {
                        userId: entry.userId,
                        userName: entry.userName,
                        isHost: isHost,
                        isModerator: isModerator,
                        isViewer: isViewer,
                        canVideo: canVideo,
                        canAudio: canAudio,
                        canChat: true,
                        waitlistAccepted: true,
                        originalRequestType: entry.requestType
                    }
                });

                acceptedEntries.push({
                    id: entry._id,
                    userId: entry.userId,
                    userName: entry.userName,
                    requestType: entry.requestType,
                    status: entry.status,
                    acceptedAt: entry.acceptedAt,
                    requested_time: entry.requested_time || 0,
                    pricePerMinute: entry.pricePerMinute || 0,
                    token: {
                        token,
                        url: config.livekitUrl,
                        expiresIn: 3600,
                        roomId: videoEvent.room_id,
                        identity: videoEvent.room_id + '-' + entry.userName,
                        name: videoEvent.event_name,
                        role: entry.requestType === 'chat' ? 'viewer' : 'participant',
                        joinType: entry.requestType,
                        permissions: getParticipantPermissions(isHost, isModerator, isViewer)
                    }
                });
            }

            res.json({
                success: true,
                message: `Successfully accepted ${acceptedEntries.length} ${requestType} waitlist entries`,
                data: {
                    accepted: acceptedEntries,
                    count: acceptedEntries.length,
                    requestType: requestType
                }
            });

        } catch (error) {
            console.error('❌ Error bulk accepting waitlist entries:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to bulk accept waitlist entries',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    static async endWaitlist(req: Request, res: Response): Promise<void> {
        try {
            const { eventId ,waitlistId} = req.params;
            const currentUser = req.user;
            const currentUserId = currentUser?._id.toString() || currentUser?.id;
            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            const waitlistEntry = await Waitlist.findOne({
                _id: new ObjectId(waitlistId),
                eventId: eventId
            });

            if (!waitlistEntry) {
                res.status(404).json({
                    success: false,
                    message: 'Waitlist entry not found'
                });
                return; 
            }

            console.log('🔄 Waitlist entry:', waitlistEntry);
            console.log('🔄 Current user:', currentUserId);
            console.log('🔄 Waitlist entry userId:', waitlistEntry?.userId);
            console.log('🔄 Waitlist entry consultantId:', waitlistEntry?.consultantId);
            
            // Only process wallet transactions if the waitlist was accepted (active call)
            if (waitlistEntry.status === 'accepted' && waitlistEntry.consultantId) {
                // Import wallet transaction service
                const WalletTransactionService = (await import('../services/walletTransactionService')).WalletTransactionService;
                const { redis } = await import('../services/redis');
                
                // Get session start time from Redis or use acceptedAt
                const sessionKey = `waitlist:session:${waitlistId}`;
                let sessionData = null;
                let startTime = waitlistEntry.acceptedAt || new Date();
                
                try {
                    const sessionDataStr = await redis.get(sessionKey);
                    if (sessionDataStr) {
                        sessionData = JSON.parse(sessionDataStr);
                        if (sessionData.startTime) {
                            startTime = new Date(sessionData.startTime);
                        }
                    }
                } catch (error) {
                    console.log('⚠️ Could not get session data from Redis, using acceptedAt');
                }

                const endTime = new Date();
                const callDurationInSeconds = Math.max(0, Math.floor((endTime.getTime() - startTime.getTime()) / 1000));
                
                // Get price per minute from waitlist entry or consultant
                const pricePerMinute = waitlistEntry.pricePerMinute || 0;
                const platformFeeRate = 30; // Default 30% platform fee, can be configured
                
                // Calculate charges
                const charges = WalletTransactionService.calculateCallCharges(
                    callDurationInSeconds,
                    pricePerMinute,
                    platformFeeRate
                );

                // Process wallet transactions
                await WalletTransactionService.handleCallCompletion({
                    waitlistId: waitlistId,
                    userId: waitlistEntry.userId,
                    consultantId: waitlistEntry.consultantId,
                    callDurationInSeconds: callDurationInSeconds,
                    baseAmount: charges.baseAmount,
                    platformAmount: charges.platformAmount,
                    consultantAmount: charges.consultantAmount,
                    callEndedBy: currentUserId,
                    startTime: startTime,
                    endTime: endTime
                });
            }

            waitlistEntry.status = 'ended';
            waitlistEntry.endedAt = new Date();
            waitlistEntry.endedBy = currentUserId;
            await waitlistEntry.save();

            // Cancel Redis timer if active
            await cancelWaitlistTimer(waitlistId);

            // Wallet monitoring is automatically stopped in cancelWaitlistTimer

            // update  participant
            await Participant.updateOne({
                roomId: videoEvent.room_id,
                identity: waitlistEntry.userId
            }, {
                role: 'viewer',
                joinType: 'viewer',
                requestType: 'viewer',
                metadata: {
                    role: 'viewer',
                    joinType: 'viewer',
                    requestType: 'viewer',
                }
            });
       

            res.json({
                success: true,
                message: 'Waitlist ended successfully'
            });
        }
        catch (error) {
            console.error('❌ Error ending waitlist:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to end waitlist',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }

    }

    /**
     * Update requested_time for a waitlist entry
     * PUT /api/video-events/:eventId/waitlist/:waitlistId/update-time
     * Body: { requested_time?: number, additionalTime?: number, recalculateFromWallet?: boolean }
     */
    static async updateRequestedTime(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, waitlistId } = req.params;
            const { requested_time, additionalTime, recalculateFromWallet } = req.body;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            const waitlistEntry = await Waitlist.findOne({
                _id: new ObjectId(waitlistId),
                eventId: eventId
            });

            if (!waitlistEntry) {
                res.status(404).json({
                    success: false,
                    message: 'Waitlist entry not found'
                });
                return;
            }

            // Check if user is the entry owner or event creator
            const isOwner = waitlistEntry.userId === currentUser.id;
            const isEventCreator = videoEvent.created_by?.toString() === currentUser.id;

            if (!isOwner && !isEventCreator) {
                res.status(403).json({
                    success: false,
                    message: 'You can only update your own waitlist entries'
                });
                return;
            }

            const previousTime = waitlistEntry.requested_time || 0;
            let newRequestedTime = previousTime;

            // If recalculateFromWallet is true, recalculate from current wallet balance
            if (recalculateFromWallet) {
                const consultant = await Consultant.findOne({ _id: new ObjectId(videoEvent.created_by.toString()) });
                const pricePerMinute = consultant?.price?.privateCallOnLive || consultant?.price?.default || 0;
                const walletBalance = currentUser.wallet || 0;

                if (pricePerMinute > 0 && walletBalance > 0) {
                    newRequestedTime = Math.floor((walletBalance / pricePerMinute) * 60);
                } else {
                    newRequestedTime = 0;
                }

                // Update pricePerMinute if it has changed
                if (pricePerMinute > 0 && pricePerMinute !== waitlistEntry.pricePerMinute) {
                    waitlistEntry.pricePerMinute = pricePerMinute;
                }
            } 
            // If additionalTime is provided, add it to current requested_time
            else if (additionalTime !== undefined && additionalTime !== null) {
                newRequestedTime = Math.max(0, previousTime + Number(additionalTime));
            }
            // If requested_time is provided directly, use it
            else if (requested_time !== undefined && requested_time !== null) {
                newRequestedTime = Math.max(0, Number(requested_time));
            }

            waitlistEntry.requested_time = newRequestedTime;
            await waitlistEntry.save();

            // Update Redis timer if session is active
            if (waitlistEntry.status === 'accepted') {
                const waitlistIdStr = String(waitlistEntry._id);
                
                if (recalculateFromWallet) {
                    // Recalculate - need to update timer with new time
                    const sessionData = await getWaitlistSessionData(waitlistIdStr);
                    if (sessionData) {
                        await updateWaitlistTimer(waitlistIdStr, newRequestedTime);
                    } else {
                        // Session not in Redis, start new timer
                        const newSessionData = {
                            waitlistId: waitlistIdStr,
                            eventId: eventId,
                            userId: waitlistEntry.userId,
                            userName: waitlistEntry.userName,
                            requestType: waitlistEntry.requestType,
                            requested_time: newRequestedTime,
                            pricePerMinute: waitlistEntry.pricePerMinute || 0,
                            startTime: new Date().toISOString(),
                            consultantId: videoEvent.created_by?.toString() || '',
                            consultantName: ''
                        };
                        await startWaitlistTimer(
                            waitlistIdStr,
                            eventId,
                            newRequestedTime,
                            newSessionData
                        );
                    }
                } else if (additionalTime !== undefined && additionalTime !== null) {
                    // Extend timer
                    await extendWaitlistTimer(waitlistIdStr, Number(additionalTime));
                } else if (requested_time !== undefined && requested_time !== null) {
                    // Update timer with new time
                    await updateWaitlistTimer(waitlistIdStr, newRequestedTime);
                }
            }

            res.json({
                success: true,
                message: 'Requested time updated successfully',
                data: {
                    id: waitlistEntry._id,
                    userId: waitlistEntry.userId,
                    requested_time: waitlistEntry.requested_time,
                    pricePerMinute: waitlistEntry.pricePerMinute,
                    previous_time: previousTime,
                    updatedAt: waitlistEntry.updatedAt
                }
            });

        } catch (error) {
            console.error('❌ Error updating requested time:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to update requested time',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get remaining time for a waitlist session
     * GET /api/video-events/:eventId/waitlist/:waitlistId/remaining-time
     */
    static async getWaitlistRemainingTime(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, waitlistId } = req.params;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            const waitlistEntry = await Waitlist.findOne({
                _id: new ObjectId(waitlistId),
                eventId: eventId
            });

            if (!waitlistEntry) {
                res.status(404).json({
                    success: false,
                    message: 'Waitlist entry not found'
                });
                return;
            }

            // Check if user is the entry owner or event creator
            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            const isOwner = waitlistEntry.userId === currentUser.id;
            const isEventCreator = videoEvent?.created_by?.toString() === currentUser.id;

            if (!isOwner && !isEventCreator) {
                res.status(403).json({
                    success: false,
                    message: 'You can only view remaining time for your own waitlist entries'
                });
                return;
            }

            // Get remaining time from Redis
            const remainingTime = await getWaitlistRemainingTime(String(waitlistEntry._id));

            res.json({
                success: true,
                data: {
                    waitlistId: String(waitlistEntry._id),
                    remainingTime: remainingTime, // in seconds, -1 if expired, -2 if not found
                    requested_time: waitlistEntry.requested_time || 0,
                    status: waitlistEntry.status
                }
            });

        } catch (error) {
            console.error('❌ Error getting waitlist remaining time:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get remaining time',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get blocked users for an event
     * GET /api/video-events/:eventId/blocked-users
     */
    static async getBlockedUsers(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if user is the creator or has moderator permissions
            if (videoEvent.created_by?.toString() !== req.user?.id && req.user?.role !== 'moderator') {
                res.status(403).json({
                    success: false,
                    message: 'You can only view blocked users for your own video events'
                });
                return;
            }

            const blockedParticipants = await Participant.find({ 
                roomId: videoEvent.room_id,
                'metadata.isBlocked': true
            }).sort({ leftAt: -1 });

            res.json({
                success: true,
                data: blockedParticipants.map(p => ({
                    userId: p.identity,
                    name: p.name,
                    profileImage: p.metadata?.profileImage || null,
                    blockedAt: p.leftAt,
                    wallet: p.metadata?.wallet || 0,
                    joinedAt: p.joinedAt
                }))
            });

        } catch (error) {
            console.error('❌ Error fetching blocked users:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch blocked users',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    static async generateEventToken(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const currentUser = req.user;
            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });

            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if event is live
            if (videoEvent.status !== 'live') {
                res.status(400).json({
                    success: false,
                    message: 'Event is not live'
                });
                return;
            }

            // Determine user role and permissions
            const isHost = false;   
            const isModerator = false;
            const isViewer = true;
            let metadata:any = {}
            let participant:any = null;
           
            if(isViewer) {
                participant = await Participant.findOne({
                    roomId: videoEvent.room_id,
                    identity: currentUser?._id || currentUser?.id,
                    leftAt: null,
                });
                if(participant) {
                    metadata ={ ...participant.metadata, role: participant.role, joinType: participant.joinType ,isBlocked: participant.isBlocked, isRemoved: participant.isRemoved};
                    participant = metadata;
                }  else {

                    const newParticipant = new Participant({
                        participantId: uuidv4(),
                        roomId: videoEvent.room_id,
                        identity:  currentUser?._id || currentUser?.id,
                        name: currentUser?.name || 'Anonymous',
                        role: 'viewer',
                        joinType: 'viewer',
                        joinedAt: new Date(),
                        isOnline: true,
                        metadata: {
                            role: 'viewer',
                            joinType: 'viewer',
                            isHost: false,
                            isModerator:false,
                            isViewer: true,
                            isBlocked: false,
                            canVideo: false,
                            canAudio: false,
                            canChat: true,
                            canScreenShare: false,
                            canModerate: false
                        }
                    });
        
                    await newParticipant.save();
        
                    // Update participant count
                    videoEvent.current_participants = (videoEvent.current_participants || 0) + 1;
                    await videoEvent.save();
                    participant = newParticipant;
                    metadata ={ ...newParticipant.metadata, role: newParticipant.role, joinType: newParticipant.joinType ,isBlocked: newParticipant.isBlocked, isRemoved: newParticipant.isRemoved};
                }
            }

            if(participant?.isRemoved) {
                res.status(403).json({
                    success: false,
                    message: 'You are removed from this event'
                });
                return;
            }
            console.log('🔄 Metadata:', metadata);

            // Generate role-based token
            const token = await generateRoleBasedToken({
                identity: participant?.identity || currentUser?._id || currentUser?.id,
                role: participant?.role || 'viewer',
                room: videoEvent.room_id,
                joinType: participant?.joinType || 'viewer',
                metadata: metadata
            });

            const permissions = getParticipantPermissions(isHost, isModerator, participant?.role === 'viewer');

            // Get navigation data (previous and next events)
            const previousEvent = await VideoEvent.findOne({
                status: 'live',
                $or: [
                    { started_at: { $lt: videoEvent.started_at } },
                    { 
                        started_at: { $eq: videoEvent.started_at },
                        createdAt: { $lt: videoEvent.createdAt }
                    }
                ]
            })
            .sort({ started_at: -1, createdAt: -1 })
            .select('_id event_name status started_at createdAt');

            const nextEvent = await VideoEvent.findOne({
                status: 'live',
                $or: [
                    { started_at: { $gt: videoEvent.started_at } },
                    { 
                        started_at: { $eq: videoEvent.started_at },
                        createdAt: { $gt: videoEvent.createdAt }
                    }
                ]
            })
            .sort({ started_at: 1, createdAt: 1 })
            .select('_id event_name status started_at createdAt');

            console.log('🔄 participant:', participant);
            res.json({
                success: true,
                data: {
                    token,
                    url: config.livekitUrl,
                    expiresIn: 3600,
                    roomId: videoEvent.room_id,
                    roomName: videoEvent.event_name,
                    identity: participant?.identity || currentUser?._id || currentUser?.id,
                    name: participant?.name || currentUser?.name || 'Anonymous',
                    role: participant?.role || 'viewer',
                    joinType: metadata?.joinType || 'viewer',
                    permissions: permissions,
                    navigation: {
                        previous: previousEvent ? {
                            _id: previousEvent._id,
                            event_name: previousEvent.event_name,
                            status: previousEvent.status,
                            started_at: previousEvent.started_at,
                            created_at: previousEvent.createdAt
                        } : null,
                        next: nextEvent ? {
                            _id: nextEvent._id,
                            event_name: nextEvent.event_name,
                            status: nextEvent.status,
                            started_at: nextEvent.started_at,
                            created_at: nextEvent.createdAt
                        } : null
                    }
                }
            });
        } catch (error) {
            console.error('❌ Error generating event token:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to generate event token',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
    static async generateHostToken(req: Request, res: Response): Promise<void> {
        try {
        const { eventId } = req.params;
            const { participantName, role = 'participant', joinType = 'video' } = req.body;
            const currentUser = req.user;
            console.log('🔄 Generating event token for event:', {
                participantName,
                role,
                joinType,
                currentUser
            });
            
            console.log('🔄 Generating event token for event:', eventId);
            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });

            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if event is live
            if (videoEvent.status !== 'live') {
                res.status(400).json({
                    success: false,
                    message: 'Event is not live'
                });
                return;
            }

            // Determine user role and permissions
            const isHost = videoEvent.created_by?.toString() === currentUser?._id 
            const isModerator = role === 'moderator' || isHost || currentUser?.role === 'moderator';
            const isViewer = joinType === 'viewer' || role === 'viewer';
            let metadata = {
                userId: currentUser?._id || currentUser?.id,
                userName: participantName || currentUser?.name,
                isHost: isHost,
                isModerator: isModerator,
                isViewer: isViewer
            }
            if(isViewer) {
                let participant = await Participant.findOne({
                    roomId: videoEvent.room_id,
                    identity: currentUser?._id || currentUser?.id
                });
                if(participant) {
                    metadata = { ...participant.metadata, ...metadata };
                }
            }

            console.log('🔄 Metadata:', {
                identity: participantName || currentUser?.name || 'Anonymous',
                room: videoEvent.room_id,
                role: role,
                joinType: joinType,
                metadata: metadata
            });

            // Generate role-based token
            const token = await generateRoleBasedToken({
                identity: participantName || currentUser?.name || 'Anonymous',
                room: videoEvent.room_id,
                role: role,
                joinType: joinType,
                metadata: metadata
            });

            const permissions = getParticipantPermissions(isHost, isModerator, isViewer);

            // Get navigation data (previous and next events)
            const previousEvent = await VideoEvent.findOne({
                status: 'live',
                $or: [
                    { started_at: { $lt: videoEvent.started_at } },
                    { 
                        started_at: { $eq: videoEvent.started_at },
                        createdAt: { $lt: videoEvent.createdAt }
                    }
                ]
            })
            .sort({ started_at: -1, createdAt: -1 })
            .select('_id event_name status started_at createdAt');

            const nextEvent = await VideoEvent.findOne({
                status: 'live',
                $or: [
                    { started_at: { $gt: videoEvent.started_at } },
                    { 
                        started_at: { $eq: videoEvent.started_at },
                        createdAt: { $gt: videoEvent.createdAt }
                    }
                ]
            })
            .sort({ started_at: 1, createdAt: 1 })
            .select('_id event_name status started_at createdAt');

            res.json({
                success: true,
                data: {
                    token,
                    url: config.livekitUrl,
                    expiresIn: 3600,
                    roomId: videoEvent.room_id,
                    identity: videoEvent.room_id + '-' + videoEvent.event_name,
                    name: videoEvent.event_name,
                    role: role,
                    joinType: joinType,
                    permissions: permissions,
                    navigation: {
                        previous: previousEvent ? {
                            _id: previousEvent._id,
                            event_name: previousEvent.event_name,
                            status: previousEvent.status,
                            started_at: previousEvent.started_at,
                            created_at: previousEvent.createdAt
                        } : null,
                        next: nextEvent ? {
                            _id: nextEvent._id,
                            event_name: nextEvent.event_name,
                            status: nextEvent.status,
                            started_at: nextEvent.started_at,
                            created_at: nextEvent.createdAt
                        } : null
                    }
                }
            });
        } catch (error) {
            console.error('❌ Error generating event token:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to generate event token',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }


    static async duplicateVideoEvent(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }
            const newVideoEvent = new VideoEvent({
                ...videoEvent,
                _id: undefined,
                room_id: undefined,
                created_at: undefined,
                updated_at: undefined
            });
            await newVideoEvent.save();
            res.json({
                success: true,
                message: 'Video event duplicated successfully',
                data: newVideoEvent
            });
        }
        catch (error) {
            console.error('❌ Error duplicating video event:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to duplicate video event',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    static async deleteVideoEvent(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }
            await videoEvent.deleteOne();
            res.json({
                success: true,
                message: 'Video event deleted successfully'
            }); 
        }
        catch (error) {
            console.error('❌ Error deleting video event:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to delete video event',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
    static async blockUser(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, userId } = req.params;
            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }
            const participant = await Participant.findOne({ _id: new ObjectId(userId), roomId: videoEvent.room_id });
            if (!participant) {
                res.status(404).json({
                    success: false,
                    message: 'Participant not found'
                });
                return;
            }
            participant.isBlocked = true;
            participant.blockedAt = new Date();
            participant.metadata = { ...participant.metadata, isBlocked: true, blockedAt: new Date() };
            await participant.save();
            res.json({
                success: true,
                message: 'User blocked successfully'
            });
            await RedisVideoService.cacheVideoEvent({
                eventId: videoEvent._id?.toString() || '',
                roomId: videoEvent.room_id,
                name: videoEvent.event_name,
                status: videoEvent.status,
                participantCount: videoEvent.current_participants,
                maxParticipants: videoEvent.max_participants,
                hostId: videoEvent.created_by?.toString() || '',
                settings: videoEvent.settings,
                permissions: videoEvent.permissions,
                createdAt: videoEvent.createdAt.getTime()
            });
        }
        catch (error) {
            console.error('❌ Error blocking user:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to block user',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
    static async unblockUser(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, userId } = req.params;
            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }
            const participant = await Participant.findOne({ _id: new ObjectId(userId), roomId: videoEvent.room_id });
            if (!participant) {
                res.status(404).json({
                    success: false,
                    message: 'Participant not found'
                });
                return;
            }
            participant.metadata = { ...participant.metadata, isBlocked: false };
            await participant.save();
            res.json({
                success: true,
                message: 'User unblocked successfully'
            });
            await RedisVideoService.cacheVideoEvent({
                eventId: videoEvent._id?.toString() || '',
                roomId: videoEvent.room_id,
                name: videoEvent.event_name,
                status: videoEvent.status,
                participantCount: videoEvent.current_participants,
                maxParticipants: videoEvent.max_participants,
                hostId: videoEvent.created_by?.toString() || '',
                settings: videoEvent.settings,
                permissions: videoEvent.permissions,
                createdAt: videoEvent.createdAt.getTime()
            });
            }
        catch (error) {
            console.error('❌ Error unblocking user:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to unblock user',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Join a video event with role-based access
     * POST /api/video-events/:eventId/join
     */
    static async joinVideoEvent(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const { userId, userName, role = 'participant', joinType = 'video' } = req.body;
            const currentUser = req.user;

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if event is live
            if (videoEvent.status !== 'live') {
                res.status(400).json({
                    success: false,
                    message: 'Event is not live'
                });
                return;
            }

            // Determine user role and permissions
            const isHost = videoEvent.created_by?.toString() === (userId || currentUser?.id);
            const isModerator = role === 'moderator' || isHost;
            const isViewer = joinType === 'viewer' || role === 'viewer';

            // Check if user is blocked
            const blockedUser = await Participant.findOne({
                roomId: videoEvent.room_id,
                userId: userId || currentUser?._id || currentUser?.id,
                'metadata.isBlocked': true
            });

            if (blockedUser) {
                res.status(403).json({
                    success: false,
                    message: 'You are blocked from joining this event'
                });
                return;
            }

            // Check if user is already a participant
            const existingParticipant = await Participant.findOne({
                roomId: videoEvent.room_id,
                identity: userId || currentUser?._id || currentUser?.id
            });

            if (existingParticipant) {
                // Update existing participant's role if needed
                if (existingParticipant.metadata?.role !== role || existingParticipant.metadata?.joinType !== joinType) {
                    existingParticipant.metadata = {
                        ...existingParticipant.metadata,
                        role: role,
                        joinType: joinType,
                        isHost: isHost,
                        isModerator: isModerator,
                        isViewer: isViewer
                    };
                    await existingParticipant.save();
                }

                res.json({
                    success: true,
                    message: 'Already joined the event',
                    data: { 
                        participant: existingParticipant,
                        role: role,
                        joinType: joinType,
                        permissions: getParticipantPermissions(isHost, isModerator, isViewer)
                    }
                });
                return;
            }

            // Create new participant with role-based metadata
            const newParticipant = new Participant({
                participantId: uuidv4(),
                roomId: videoEvent.room_id,
                identity:  currentUser?._id || currentUser?.id,
                name: userName || currentUser?.name || 'Anonymous',
                role: role,
                joinedAt: new Date(),
                isOnline: true,
                metadata: {
                    role: role,
                    joinType: joinType,
                    isHost: isHost,
                    isModerator: isModerator,
                    isViewer: isViewer,
                    isBlocked: false,
                    canVideo: !isViewer,
                    canAudio: !isViewer,
                    canChat: true,
                    canScreenShare: isModerator,
                    canModerate: isModerator
                }
            });

            await newParticipant.save();

            // Update participant count
            videoEvent.current_participants = (videoEvent.current_participants || 0) + 1;
            await videoEvent.save();

            res.json({
                success: true,
                message: 'Successfully joined video event',
                data: { 
                    participant: newParticipant,
                    role: role,
                    joinType: joinType,
                    permissions: getParticipantPermissions(isHost, isModerator, isViewer)
                }
            });

        } catch (error) {
            console.error('❌ Error joining video event:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to join video event',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Join as viewer (chat-only participant)
     * POST /api/video-events/:eventId/join-viewer
     */
    static async joinAsViewer(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const { userId, userName } = req.body;
            const currentUser = req.user;

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if event is live
            if (videoEvent.status !== 'live') {
                res.status(400).json({
                    success: false,
                    message: 'Event is not live'
                });
                return;
            }

            // Check if user is blocked
            const blockedUser = await Participant.findOne({
                roomId: videoEvent.room_id,
                userId: userId || currentUser?._id || currentUser?.id,
                'metadata.isRemoved': true,
            });

            if (blockedUser) {
                res.status(403).json({
                    success: false,
                    message: 'You are blocked from joining this event'
                });
                return;
            }

            // Check if user is already a participant
            const existingParticipant = await Participant.findOne({
                roomId: videoEvent.room_id,
                identity:  currentUser?._id || currentUser?.id
            });

            console.log('🔄 Existing participant:', existingParticipant);
            if (existingParticipant) {
                // Update to viewer mode if not already
                if (existingParticipant.metadata?.joinType !== 'viewer') {
                    existingParticipant.metadata = {
                        ...existingParticipant.metadata,
                        joinType: existingParticipant.metadata?.joinType || 'viewer',
                        isViewer: true,
                        canVideo: false,
                        canAudio: false,
                        canChat: true
                    };
                    await existingParticipant.save();
                }

                res.json({
                    success: true,
                    message: 'Already joined as viewer',
                    data: { 
                        participant: existingParticipant,
                        role: existingParticipant.role || 'viewer',
                        joinType: existingParticipant.metadata?.joinType || 'viewer',
                        permissions: getParticipantPermissions(false, false, true)
                    }
                });
                return;
            }

            // Create new viewer participant
            const newParticipant = new Participant({
                roomId: videoEvent.room_id,
                identity:  currentUser?._id || currentUser?.id,
                participantId: uuidv4(),
                name: userName || currentUser?.name || 'Anonymous',
                role: 'viewer',
                joinedAt: new Date(),
                leftAt: undefined,
                lastActivityAt: new Date(),
                isOnline: true,
                metadata: {
                    role: 'viewer',
                    joinType: 'viewer',
                    isHost: false,
                    isModerator: false,
                    isViewer: true,
                    isBlocked: false,
                    canVideo: false,
                    canAudio: false,
                    canChat: true,
                    canScreenShare: false,
                    canModerate: false
                }
            });

            await newParticipant.save();

            // Update participant count
            videoEvent.current_participants = (videoEvent.current_participants || 0) + 1;
            await videoEvent.save();

            res.json({
                success: true,
                message: 'Successfully joined as viewer',
                data: { 
                    participant: newParticipant,
                    role: 'viewer',
                    joinType: 'viewer',
                    permissions: getParticipantPermissions(false, false, true)
                }
            });

        } catch (error) {
            console.error('❌ Error joining as viewer:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to join as viewer',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Leave a video event
     * POST /api/video-events/:eventId/leave
     */
    static async leaveVideoEvent(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const currentUser = req.user;

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Find and remove participant
            const participant = await Participant.findOneAndDelete({
                roomId: videoEvent.room_id,
                userId: currentUser?._id || currentUser?.id
            });

            if (participant) {
                // Update participant count
                videoEvent.current_participants = Math.max(0, (videoEvent.current_participants || 0) - 1);
                await videoEvent.save();
            }

            res.json({
                success: true,
                message: 'Successfully left video event'
            });

        } catch (error) {
            console.error('❌ Error leaving video event:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to leave video event',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Check if user can access event
     * GET /api/video-events/:eventId/access
     */
    static async checkEventAccess(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const currentUser = req.user;

            const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
            if (!videoEvent) {
                res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
                return;
            }

            // Check if event is live
            if (videoEvent.status !== 'live') {
                res.status(400).json({
                    success: false,
                    message: 'Event is not live'
                });
                return;
            }

            // Check if user is blocked
            const blockedUser = await Participant.findOne({
                roomId: videoEvent.room_id,
                userId: currentUser?._id || currentUser?.id,
                'metadata.isBlocked': true
            });

            if (blockedUser) {
                res.status(403).json({
                    success: false,
                    message: 'You are blocked from accessing this event'
                });
                return;
            }

            // Check if event is private and user is not the creator
            if (videoEvent.is_private && videoEvent.created_by?.toString() !== currentUser?._id || currentUser?.id) {
                res.status(403).json({
                    success: false,
                    message: 'This is a private event. You need an invitation to join.'
                });
                return;
            }

            res.json({
                success: true,
                message: 'Access granted',
                data: { canJoin: true }
            });

        } catch (error) {
            console.error('❌ Error checking event access:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to check event access',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get user's video events
     * GET /api/video-events/user/events
     */
    static async getUserVideoEvents(req: Request, res: Response): Promise<void> {
        try {
            const currentUser = req.user;
            const { page = 1, limit = 10 } = req.query;

            const skip = (Number(page) - 1) * Number(limit);

            const videoEvents = await VideoEvent.find({
                $or: [
                    { created_by: currentUser?._id || currentUser?.id },
                    { 'participants.userId': currentUser?._id || currentUser?.id }
                ]
            })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(Number(limit))
            .populate('created_by', 'name email');

            const total = await VideoEvent.countDocuments({
                $or: [
                    { created_by: currentUser?._id || currentUser?.id },
                    { 'participants.userId': currentUser?._id || currentUser?.id }
                ]
            });

            res.json({
                success: true,
                data: videoEvents,
                pagination: {
                    page: Number(page),
                    limit: Number(limit),
                    total,
                    pages: Math.ceil(total / Number(limit))
                }
            });

        } catch (error) {
            console.error('❌ Error fetching user video events:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch user video events',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Handle consultant disconnection (non-manual)
    static async handleConsultantDisconnection(req: Request, res: Response) {
        try {
            const { eventId } = req.params;
            const { disconnectReason, timestamp } = req.body;
            const currentUser = (req as any).user;

            console.log('🔄 Handling consultant disconnection:', {
                eventId,
                disconnectReason,
                timestamp,
                consultantId: currentUser?._id || currentUser?.id
            });

            // Update the video event to mark consultant as disconnected
            const videoEvent = await VideoEvent.findOneAndUpdate(
                { _id: eventId, created_by: currentUser?._id || currentUser?.id },
                {
                    $set: {
                        'status': 'consultant_disconnected',
                        'consultantDisconnectedAt': new Date(timestamp || Date.now()),
                        'disconnectReason': disconnectReason || 'network_issue'
                    }
                },
                { new: true }
            );

            if (!videoEvent) {
                return res.status(404).json({
                    success: false,
                    message: 'Video event not found or user not authorized'
                });
            }

            // Store disconnection info in Redis for quick access
            await RedisVideoService.setEventDisconnection(eventId, {
                consultantId: currentUser?._id || currentUser?.id,
                disconnectedAt: new Date(timestamp || Date.now()),
                reason: disconnectReason || 'network_issue',
                participants: (videoEvent as any).participants || []
            });

            // Notify all participants about consultant disconnection
            // This will be handled by the frontend reconnection logic

            res.json({
                success: true,
                message: 'Consultant disconnection recorded',
                data: {
                    eventId,
                    status: 'consultant_disconnected',
                    disconnectedAt: (videoEvent as any).consultantDisconnectedAt
                }
            });

        } catch (error) {
            console.error('❌ Error handling consultant disconnection:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to handle consultant disconnection',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Handle consultant reconnection
    static async handleConsultantReconnection(req: Request, res: Response) {
        try {
            const { eventId } = req.params;
            const currentUser = (req as any).user;

            console.log('🔄 Handling consultant reconnection:', {
                eventId,
                consultantId: currentUser?._id || currentUser?.id
            });

            // Update the video event to mark consultant as reconnected
            const videoEvent = await VideoEvent.findOneAndUpdate(
                { _id: eventId, created_by: currentUser?._id || currentUser?.id },
                {
                    $set: {
                        'status': 'live',
                        'consultantReconnectedAt': new Date(),
                        'disconnectReason': null
                    },
                    $unset: {
                        'consultantDisconnectedAt': 1
                    }
                },
                { new: true }
            );

            if (!videoEvent) {
                return res.status(404).json({
                    success: false,
                    message: 'Video event not found or user not authorized'
                });
            }

            // Remove disconnection info from Redis
            await RedisVideoService.removeEventDisconnection(eventId);

            // Get all participants who were connected before disconnection
            const disconnectionInfo = await RedisVideoService.getEventDisconnection(eventId);
            const previousParticipants = disconnectionInfo?.participants || (videoEvent as any).participants || [];

            res.json({
                success: true,
                message: 'Consultant reconnected successfully',
                data: {
                    eventId,
                    status: 'live',
                    reconnectedAt: (videoEvent as any).consultantReconnectedAt,
                    previousParticipants: previousParticipants.map((p: any) => ({
                        userId: p.userId,
                        name: p.name,
                        shouldReconnect: true
                    }))
                }
            });

        } catch (error) {
            console.error('❌ Error handling consultant reconnection:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to handle consultant reconnection',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Check if consultant is disconnected and get reconnection info
    static async getConsultantConnectionStatus(req: Request, res: Response) {
        try {
            const { eventId } = req.params;

            console.log('🔄 Checking consultant connection status:', { eventId });

            // Check Redis for disconnection info
            const disconnectionInfo = await RedisVideoService.getEventDisconnection(eventId);
            
            if (disconnectionInfo) {
                return res.json({
                    success: true,
                    data: {
                        isConsultantDisconnected: true,
                        disconnectedAt: disconnectionInfo.disconnectedAt,
                        reason: disconnectionInfo.reason,
                        consultantId: disconnectionInfo.consultantId
                    }
                });
            }

            // Check database for current status
            const videoEvent = await VideoEvent.findById(eventId);
            
            if (!videoEvent) {
                return res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
            }

            res.json({
                success: true,
                data: {
                    isConsultantDisconnected: (videoEvent as any).status === 'consultant_disconnected',
                    status: videoEvent.status,
                    consultantId: videoEvent.created_by
                }
            });

        } catch (error) {
            console.error('❌ Error checking consultant connection status:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to check consultant connection status',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Handle user reconnection to live stream
    static async handleUserReconnection(req: Request, res: Response) {
        try {
            const { eventId } = req.params;
            const currentUser = (req as any).user;

            console.log('🔄 Handling user reconnection:', {
                eventId,
                userId: currentUser?.id
            });

            // Check if consultant is back online
            const disconnectionInfo = await RedisVideoService.getEventDisconnection(eventId);
            
            if (disconnectionInfo) {
                return res.json({
                    success: false,
                    message: 'Consultant is still disconnected. Please wait for consultant to reconnect.',
                    data: {
                        isConsultantDisconnected: true,
                        disconnectedAt: disconnectionInfo.disconnectedAt,
                        reason: disconnectionInfo.reason
                    }
                });
            }

            // Check if user was previously connected
            const videoEvent = await VideoEvent.findById(eventId);
            
            if (!videoEvent) {
                return res.status(404).json({
                    success: false,
                    message: 'Video event not found'
                });
            }

            // Check if user was a participant before disconnection
            const wasParticipant = (videoEvent as any).participants?.some((p: any) => p.userId === currentUser?.id);
            
            if (!wasParticipant) {
                return res.status(403).json({
                    success: false,
                    message: 'User was not previously connected to this event'
                });
            }

            // Generate new token for reconnection
            const token = await generateRoleBasedToken({
                identity: currentUser?.name || 'User',
                room: videoEvent.room_id,
                role: 'participant',
                joinType: 'video',
                metadata: {
                    userId: currentUser?.id,
                    userName: currentUser?.name || 'User',
                    userRole: 'participant',
                    userType: 'user',
                    isReconnection: true
                }
            });

            res.json({
                success: true,
                message: 'User reconnection successful',
                data: {
                    token: token,
                    serverUrl: config.livekitUrl,
                    eventId,
                    userId: currentUser?.id,
                    reconnectedAt: new Date()
                }
            });

        } catch (error) {
            console.error('❌ Error handling user reconnection:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to handle user reconnection',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Handle wallet update (when user recharges during active call)
     * POST /api/video-events/wallet/update
     * Body: { userId: string, newBalance: number }
     */
    static async handleWalletUpdate(req: Request, res: Response): Promise<void> {
        try {
            const { userId, newBalance } = req.body;
            const currentUser = req.user;

            if (!userId) {
                res.status(400).json({
                    success: false,
                    message: 'User ID is required'
                });
                return;
            }

            // Verify user is updating their own wallet or is admin
            if (currentUser?.id !== userId && currentUser?.role !== 'admin') {
                res.status(403).json({
                    success: false,
                    message: 'You can only update your own wallet'
                });
                return;
            }

            // Import wallet functions from waitlistTimerService
            const { handleWalletUpdate: handleWalletUpdateService, recalculateTimerFromWallet } = await import('../services/waitlistTimerService');

            // Handle wallet update for all active calls
            await handleWalletUpdateService(userId, newBalance);

            // Get user's active waitlist entries
            const activeWaitlists = await Waitlist.find({
                userId: userId,
                status: 'accepted'
            });

            const results = [];
            for (const waitlist of activeWaitlists) {
                const waitlistId = (waitlist as any)._id?.toString();
                const result = await recalculateTimerFromWallet(waitlistId);
                results.push({
                    waitlistId,
                    success: result.success,
                    newTime: result.newTime,
                    message: result.message
                });
            }

            res.json({
                success: true,
                message: 'Wallet update processed successfully',
                data: {
                    userId,
                    newBalance,
                    activeCalls: results
                }
            });
        } catch (error) {
            console.error('❌ Error handling wallet update:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to handle wallet update',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
}

export default VideoEventController;
