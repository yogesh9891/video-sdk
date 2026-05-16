import { Request, Response } from 'express';
import DataChannelService from '../services/dataChannelService';

export class LiveKitWebhookController {
    
    /**
     * Handle LiveKit webhook events
     * POST /webhooks/livekit
     */
    static async handleWebhook(req: Request, res: Response): Promise<void> {
        try {
            const { event, room, participant, data } = req.body;
            
            console.log('📥 Received LiveKit webhook:', { event, room: room?.name, participant: participant?.identity });

            // Handle different webhook events
            switch (event) {
                case 'room_started':
                    console.log('🏠 Room started:', room?.name);
                    break;
                    
                case 'room_finished':
                    console.log('🏠 Room finished:', room?.name);
                    break;
                    
                case 'participant_joined':
                    console.log('👤 Participant joined:', participant?.identity, 'to room:', room?.name);
                    break;
                    
                case 'participant_left':
                    console.log('👤 Participant left:', participant?.identity, 'from room:', room?.name);
                    break;
                    
                case 'data_received':
                    await this.handleDataReceived(room?.name, data, participant);
                    break;
                    
                default:
                    console.log('📥 Unhandled webhook event:', event);
            }

            res.status(200).json({ success: true });
        } catch (error) {
            console.error('❌ Error handling LiveKit webhook:', error);
            res.status(500).json({ 
                success: false, 
                error: error instanceof Error ? error.message : 'Unknown error' 
            });
        }
    }

    /**
     * Handle data channel messages received via webhook
     */
    private static async handleDataReceived(roomName: string, data: any, participant: any) {
        try {
            if (!roomName || !data || !participant) {
                console.log('⚠️ Missing data for data_received webhook');
                return;
            }

            // Extract message from data
            let messageString: string;
            
            if (typeof data === 'string') {
                messageString = data;
            } else if (data.payload) {
                // Handle Uint8Array payload
                if (data.payload instanceof Uint8Array) {
                    messageString = new TextDecoder().decode(data.payload);
                } else if (typeof data.payload === 'string') {
                    messageString = data.payload;
                } else {
                    console.log('⚠️ Unknown payload format:', typeof data.payload);
                    return;
                }
            } else {
                console.log('⚠️ Unknown data format:', typeof data);
                return;
            }

            console.log('📨 Processing data channel message:', messageString);

            // Prepare sender info
            const senderInfo = {
                senderId: participant.identity,
                senderName: participant.name || participant.identity,
                senderRole: participant.metadata?.role || 'participant',
                isHost: participant.metadata?.isHost || false
            };

            // Process the message through our data channel service
            const result = await DataChannelService.processDataChannelMessage(
                roomName, 
                messageString, 
                senderInfo
            );

            if (result?.success) {
                console.log('✅ Data channel message processed successfully:', result.type);
            } else {
                console.log('⚠️ Data channel message processing failed:', result?.error);
            }

        } catch (error) {
            console.error('❌ Error processing data channel message:', error);
        }
    }

    /**
     * Handle data channel messages from direct API calls
     * POST /api/livekit/data-channel
     */
    static async handleDataChannelMessage(req: Request, res: Response): Promise<void> {
        try {
            const { roomName, message, senderInfo } = req.body;
            const currentUser = (req as any).user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            if (!roomName || !message) {
                res.status(400).json({
                    success: false,
                    message: 'Room name and message are required'
                });
                return;
            }

            // Prepare sender info
            const sender = {
                senderId: currentUser.id,
                senderName: currentUser.name || 'Anonymous',
                senderRole: senderInfo?.role || 'participant',
                isHost: senderInfo?.isHost || false
            };

            // Process the message
            const result = await DataChannelService.processDataChannelMessage(
                roomName, 
                message, 
                sender
            );

            if (result?.success) {
                res.json({
                    success: true,
                    data: result
                });
            } else {
                res.status(400).json({
                    success: false,
                    message: result?.error || 'Failed to process message'
                });
            }

        } catch (error) {
            console.error('❌ Error handling data channel message:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get message history for a room
     * GET /api/livekit/:roomName/messages
     */
    static async getMessageHistory(req: Request, res: Response): Promise<void> {
        try {
            const { roomName } = req.params;
            const { limit = 50, offset = 0 } = req.query;
            const currentUser = (req as any).user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            const messages = await DataChannelService.getMessageHistory(
                roomName, 
                Number(limit), 
                Number(offset)
            );

            res.json({
                success: true,
                data: {
                    messages,
                    total: messages.length,
                    hasMore: messages.length === Number(limit)
                }
            });

        } catch (error) {
            console.error('❌ Error getting message history:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get message history',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get pinned messages for a room
     * GET /api/livekit/:roomName/pinned
     */
    static async getPinnedMessages(req: Request, res: Response): Promise<void> {
        try {
            const { roomName } = req.params;
            const currentUser = (req as any).user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            const pinnedMessages = await DataChannelService.getPinnedMessages(roomName);

            res.json({
                success: true,
                data: {
                    pinnedMessages
                }
            });

        } catch (error) {
            console.error('❌ Error getting pinned messages:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get pinned messages',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
}

export default LiveKitWebhookController;
