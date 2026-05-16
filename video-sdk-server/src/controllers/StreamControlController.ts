import { Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import { User } from '../models/User';
import { VideoEvent } from '../models/VideoEvent';
import { 
    sendData,
    muteParticipantAudio,
    muteParticipantVideo 
} from '../services/liveket';

// Interface for stream control state
interface IStreamControlState {
    sessionId: string;
    isMainStreamMuted: boolean;
    activePrivateCall: {
        callId: string;
        roomId: string;
        participants: string[];
        isSharedToMainStream: boolean;
        callType: 'audio' | 'video';
    } | null;
    sharedPrivateCall: {
        callId: string;
        roomId: string;
        participants: string[];
        sharedAt: Date;
    } | null;
}

// In-memory storage for stream control states (in production, use Redis)
const streamControlStates: Map<string, IStreamControlState> = new Map();

export class StreamControlController {
    
    /**
     * Toggle main stream mute
     * POST /api/stream-control/:sessionId/mute
     */
    static async toggleMainStreamMute(req: Request, res: Response): Promise<void> {
        try {
            const { sessionId } = req.params;
            const { muted, reason = 'manual' } = req.body;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Verify session exists and user is the host
            const session = await VideoEvent.findOne({ _id: new ObjectId(sessionId) });
            if (!session) {
                res.status(404).json({
                    success: false,
                    message: 'Session not found'
                });
                return;
            }

            if (session.created_by.toString() !== currentUser.id) {
                res.status(403).json({
                    success: false,
                    message: 'Only the session host can control stream muting'
                });
                return;
            }

            // Get or create stream control state
            let controlState = streamControlStates.get(sessionId);
            if (!controlState) {
                controlState = {
                    sessionId,
                    isMainStreamMuted: false,
                    activePrivateCall: null,
                    sharedPrivateCall: null
                };
                streamControlStates.set(sessionId, controlState);
            }

            // Update mute state
            controlState.isMainStreamMuted = muted;

            // Send control message to main stream room
            const controlData = {
                type: 'main_stream_mute_toggle',
                sessionId,
                muted,
                reason,
                controlledBy: currentUser.id,
                timestamp: new Date().toISOString()
            };

            await sendData(session.room_id, new TextEncoder().encode(JSON.stringify(controlData)));

            res.json({
                success: true,
                message: `Main stream ${muted ? 'muted' : 'unmuted'}`,
                data: {
                    sessionId,
                    isMainStreamMuted: muted,
                    reason,
                    controlledBy: currentUser.id,
                    timestamp: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error toggling main stream mute:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to toggle main stream mute',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Share private call to main stream
     * POST /api/stream-control/:sessionId/share-private-call
     */
    static async sharePrivateCallToMainStream(req: Request, res: Response): Promise<void> {
        try {
            const { sessionId } = req.params;
            const { privateCallId, privateCallRoomId } = req.body;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Verify session exists and user is the host
            const session = await VideoEvent.findOne({ _id: new ObjectId(sessionId) });
            if (!session) {
                res.status(404).json({
                    success: false,
                    message: 'Session not found'
                });
                return;
            }

            if (session.created_by.toString() !== currentUser.id) {
                res.status(403).json({
                    success: false,
                    message: 'Only the session host can share private calls'
                });
                return;
            }

            // Get stream control state
            let controlState = streamControlStates.get(sessionId);
            if (!controlState) {
                controlState = {
                    sessionId,
                    isMainStreamMuted: false,
                    activePrivateCall: null,
                    sharedPrivateCall: null
                };
                streamControlStates.set(sessionId, controlState);
            }

            // Check if there's an active private call
            if (!controlState.activePrivateCall) {
                res.status(400).json({
                    success: false,
                    message: 'No active private call to share'
                });
                return;
            }

            // Update shared private call state
            controlState.sharedPrivateCall = {
                callId: privateCallId,
                roomId: privateCallRoomId,
                participants: controlState.activePrivateCall.participants,
                sharedAt: new Date()
            };

            controlState.activePrivateCall.isSharedToMainStream = true;

            // Send sharing notification to main stream
            const shareData = {
                type: 'private_call_shared_to_main_stream',
                sessionId,
                privateCallId,
                privateCallRoomId,
                participants: controlState.activePrivateCall.participants,
                sharedBy: currentUser.id,
                timestamp: new Date().toISOString()
            };

            await sendData(session.room_id, new TextEncoder().encode(JSON.stringify(shareData)));

            // Also notify the private call room
            await sendData(privateCallRoomId, new TextEncoder().encode(JSON.stringify({
                type: 'private_call_shared_notification',
                sharedToMainStream: true,
                timestamp: new Date().toISOString()
            })));

            res.json({
                success: true,
                message: 'Private call shared to main stream',
                data: {
                    sessionId,
                    privateCallId,
                    privateCallRoomId,
                    sharedAt: controlState.sharedPrivateCall.sharedAt,
                    participants: controlState.activePrivateCall.participants
                }
            });

        } catch (error) {
            console.error('❌ Error sharing private call to main stream:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to share private call to main stream',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Stop sharing private call to main stream
     * POST /api/stream-control/:sessionId/stop-sharing-private-call
     */
    static async stopSharingPrivateCall(req: Request, res: Response): Promise<void> {
        try {
            const { sessionId } = req.params;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Verify session exists and user is the host
            const session = await VideoEvent.findOne({ _id: new ObjectId(sessionId) });
            if (!session) {
                res.status(404).json({
                    success: false,
                    message: 'Session not found'
                });
                return;
            }

            if (session.created_by.toString() !== currentUser.id) {
                res.status(403).json({
                    success: false,
                    message: 'Only the session host can stop sharing private calls'
                });
                return;
            }

            // Get stream control state
            const controlState = streamControlStates.get(sessionId);
            if (!controlState || !controlState.sharedPrivateCall) {
                res.status(400).json({
                    success: false,
                    message: 'No private call is currently being shared'
                });
                return;
            }

            const sharedCall = controlState.sharedPrivateCall;

            // Update state
            controlState.sharedPrivateCall = null;
            if (controlState.activePrivateCall) {
                controlState.activePrivateCall.isSharedToMainStream = false;
            }

            // Send stop sharing notification to main stream
            const stopShareData = {
                type: 'private_call_stopped_sharing',
                sessionId,
                privateCallId: sharedCall.callId,
                stoppedBy: currentUser.id,
                timestamp: new Date().toISOString()
            };

            await sendData(session.room_id, new TextEncoder().encode(JSON.stringify(stopShareData)));

            // Also notify the private call room
            await sendData(sharedCall.roomId, new TextEncoder().encode(JSON.stringify({
                type: 'private_call_unshared_notification',
                sharedToMainStream: false,
                timestamp: new Date().toISOString()
            })));

            res.json({
                success: true,
                message: 'Stopped sharing private call to main stream',
                data: {
                    sessionId,
                    privateCallId: sharedCall.callId,
                    stoppedAt: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error stopping private call sharing:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to stop sharing private call',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Set active private call
     * POST /api/stream-control/:sessionId/set-active-private-call
     */
    static async setActivePrivateCall(req: Request, res: Response): Promise<void> {
        try {
            const { sessionId } = req.params;
            const { privateCallId, privateCallRoomId, participants, callType } = req.body;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Verify session exists and user is the host
            const session = await VideoEvent.findOne({ _id: new ObjectId(sessionId) });
            if (!session) {
                res.status(404).json({
                    success: false,
                    message: 'Session not found'
                });
                return;
            }

            if (session.created_by.toString() !== currentUser.id) {
                res.status(403).json({
                    success: false,
                    message: 'Only the session host can set active private calls'
                });
                return;
            }

            // Get or create stream control state
            let controlState = streamControlStates.get(sessionId);
            if (!controlState) {
                controlState = {
                    sessionId,
                    isMainStreamMuted: false,
                    activePrivateCall: null,
                    sharedPrivateCall: null
                };
                streamControlStates.set(sessionId, controlState);
            }

            // Set active private call
            controlState.activePrivateCall = {
                callId: privateCallId,
                roomId: privateCallRoomId,
                participants,
                isSharedToMainStream: false,
                callType
            };

            // Auto-mute main stream when private call starts
            controlState.isMainStreamMuted = true;

            // Send notifications
            const activeCallData = {
                type: 'active_private_call_set',
                sessionId,
                privateCallId,
                privateCallRoomId,
                participants,
                callType,
                mainStreamMuted: true,
                setBy: currentUser.id,
                timestamp: new Date().toISOString()
            };

            await sendData(session.room_id, new TextEncoder().encode(JSON.stringify(activeCallData)));

            res.json({
                success: true,
                message: 'Active private call set',
                data: {
                    sessionId,
                    activePrivateCall: controlState.activePrivateCall,
                    isMainStreamMuted: controlState.isMainStreamMuted
                }
            });

        } catch (error) {
            console.error('❌ Error setting active private call:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to set active private call',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Clear active private call
     * POST /api/stream-control/:sessionId/clear-active-private-call
     */
    static async clearActivePrivateCall(req: Request, res: Response): Promise<void> {
        try {
            const { sessionId } = req.params;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Verify session exists and user is the host
            const session = await VideoEvent.findOne({ _id: new ObjectId(sessionId) });
            if (!session) {
                res.status(404).json({
                    success: false,
                    message: 'Session not found'
                });
                return;
            }

            if (session.created_by.toString() !== currentUser.id) {
                res.status(403).json({
                    success: false,
                    message: 'Only the session host can clear active private calls'
                });
                return;
            }

            // Get stream control state
            const controlState = streamControlStates.get(sessionId);
            if (!controlState || !controlState.activePrivateCall) {
                res.status(400).json({
                    success: false,
                    message: 'No active private call to clear'
                });
                return;
            }

            const activeCall = controlState.activePrivateCall;

            // Clear active private call
            controlState.activePrivateCall = null;
            controlState.sharedPrivateCall = null;
            controlState.isMainStreamMuted = false; // Unmute main stream

            // Send notifications
            const clearCallData = {
                type: 'active_private_call_cleared',
                sessionId,
                privateCallId: activeCall.callId,
                mainStreamUnmuted: true,
                clearedBy: currentUser.id,
                timestamp: new Date().toISOString()
            };

            await sendData(session.room_id, new TextEncoder().encode(JSON.stringify(clearCallData)));

            res.json({
                success: true,
                message: 'Active private call cleared',
                data: {
                    sessionId,
                    isMainStreamMuted: controlState.isMainStreamMuted,
                    clearedAt: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error clearing active private call:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to clear active private call',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get stream control state
     * GET /api/stream-control/:sessionId/state
     */
    static async getStreamControlState(req: Request, res: Response): Promise<void> {
        try {
            const { sessionId } = req.params;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Verify session exists
            const session = await VideoEvent.findOne({ _id: new ObjectId(sessionId) });
            if (!session) {
                res.status(404).json({
                    success: false,
                    message: 'Session not found'
                });
                return;
            }

            // Get stream control state
            const controlState = streamControlStates.get(sessionId) || {
                sessionId,
                isMainStreamMuted: false,
                activePrivateCall: null,
                sharedPrivateCall: null
            };

            res.json({
                success: true,
                data: {
                    sessionId,
                    isMainStreamMuted: controlState.isMainStreamMuted,
                    activePrivateCall: controlState.activePrivateCall,
                    sharedPrivateCall: controlState.sharedPrivateCall,
                    lastUpdated: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error getting stream control state:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get stream control state',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
}
