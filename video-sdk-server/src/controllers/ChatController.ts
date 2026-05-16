import { Request, Response } from 'express';
import { ChatMessage, IChatMessage } from '../models/ChatMessage';

export class ChatController {


    /**
     * Get chat message history for a room
     * GET /api/chat/:roomId/messages
     */
    static async getMessageHistory(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const { waitlistId } = req.query;
            const { limit = 50, offset = 0 } = req.query;
            const currentUser = (req as any).user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            let filter: any = {
                roomId: eventId,
                isDeleted: false,
            }
            if(waitlistId && waitlistId !== 'undefined'){
                filter.waitlistId = waitlistId;
            } else {
                filter.waitlistId = null
            }

            console.log('🔄 Filter:', filter);
            const messages = await ChatMessage.find(filter)
            // .sort({ timestamp: -1 })
            .skip(Number(offset))
            .limit(Number(limit))
            .lean();
            const unpinnedMessages = await ChatMessage.find({ 
                roomId: eventId, 
                isPinned: false ,
                isDeleted: false
            })
            // .sort({ timestamp: -1 })
            .lean();
            const pinnedMessages = await ChatMessage.find({ 
                roomId: eventId, 
                isPinned: true ,
                isDeleted: false
            })
            // .sort({ timestamp: -1 })
            .lean();

            res.json({
                success: true,
                data: {
                    messages: messages || [],
                    unpinnedMessages: unpinnedMessages || [],
                    pinnedMessages: pinnedMessages || [],
                    total: unpinnedMessages.length + pinnedMessages.length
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
     * GET /api/chat/:roomId/pinned
     */
    static async getPinnedMessages(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const currentUser = (req as any).user;

            const pinnedMessages = await ChatMessage.find({ 
                roomId: eventId     , 
                isPinned: true ,
                isDeleted: false
            })
            .sort({ timestamp: -1 })
            .lean();

            
            res.json({
                success: true,
                data: {
                    pinnedMessages: pinnedMessages || [],
                    total: pinnedMessages.length,
                    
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

    /**
     * Send a chat message
     * POST /api/chat/:roomId/message
     */
    static async sendMessage(req: Request, res: Response): Promise<void> {
        try {
            const { eventId } = req.params;
            const { message, messageType = 'text',isPinned = false,isHost = false,waitlistId } = req.body;
            const currentUser = (req as any).user;

            console.log('🔄 Sending message:', { eventId, message, messageType, isPinned, isHost, waitlistId, currentUser });
            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            if (!message || !message.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Message content is required'
                });
                return;
            }

            const chatMessage = new ChatMessage({
                roomId: eventId,
                senderId: currentUser.id || currentUser._id,
                senderName: currentUser.name || 'Anonymous',
                waitlistId: waitlistId || null,
                senderRole: isHost ? 'consultant' : 'participant',
                message: message.trim(), 
                messageType: messageType as 'text' | 'system' | 'emoji' | 'gift',
                timestamp: new Date(),
                isHost: isHost,
                isPinned: isPinned,
                reactions: {},
                isDeleted: false
            });

            await chatMessage.save();

            res.json({
                success: true,
                data: {
                    message: chatMessage
                }
            });

        } catch (error) {
            console.error('❌ Error sending message:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to send message',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Pin a message
     * POST /api/chat/:roomId/pin/:messageId
     */
    static async pinMessage(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, messageId, } = req.params;
            const { isPinned ,isHost } = req.body;
            const currentUser = (req as any).user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Check permissions (only consultants can pin)
            if (!isHost) {
                res.status(403).json({
                    success: false,
                    message: 'Only consultants can pin messages'
                });
                return;
            }

            // Find the message
            const dbMessage = await ChatMessage.findOne({ _id: messageId, roomId: eventId, isDeleted: false });
            if (!dbMessage) {
                res.status(404).json({
                    success: false,
                    message: 'Message not found'
                });
                return;
            }

            const updatePinMessage = {
                isPinned: isPinned ,
                pinnedAt: isPinned  ? new Date() : null,
                pinnedBy: isPinned  ? currentUser.id : null
            }
           console.log('🔄 Pin message:', updatePinMessage);

          
         await ChatMessage.findByIdAndUpdate({_id: messageId}, updatePinMessage);
         res.json({
            success: true,
            data: {
                message: dbMessage
            }
        });

        } catch (error) {
            console.error('❌ Error pinning message:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to pin message',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Unpin a message
     * DELETE /api/chat/:roomId/pin/:messageId
     */
    static async unpinMessage(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, messageId ,isHost = false } = req.params;
            const currentUser = (req as any).user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Check permissions (only consultants can unpin)
            if (isHost) {
                res.status(403).json({
                    success: false,
                    message: 'Only consultants can unpin messages'
                });
                return;
            }

            // Find and update pinned message
            const dbMessage = await ChatMessage.findOneAndUpdate(
                { _id: messageId, roomId: eventId, isDeleted: false },
                { isPinned: false, pinnedAt: null, pinnedBy: null }
            );

            if (!dbMessage) {
                res.status(404).json({
                    success: false,
                    message: 'Message not found'
                });
                return;
            }

            res.json({
                success: true,
                data: {
                    message: dbMessage
                }
            });

        } catch (error) {
            console.error('❌ Error unpinning message:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to unpin message',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Delete a message
     * DELETE /api/chat/:roomId/message/:messageId
     */
    static async deleteMessage(req: Request, res: Response): Promise<void> {
        try {
            const { eventId, messageId } = req.params;
            const currentUser = (req as any).user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Find the message
            const message = await ChatMessage.findOne({ _id: messageId, roomId: eventId, isDeleted: false });
            if (!message) {
                res.status(404).json({
                    success: false,
                    message: 'Message not found'
                });
                return;
            }

            // Check permissions
            const canDelete = message.senderId === currentUser.id || 
                            currentUser.role === 'consultant' || 
                            currentUser.role === 'host';

            if (!canDelete) {
                res.status(403).json({
                    success: false,
                    message: 'Permission denied'
                });
                return;
            }

            // Mark message as deleted
            await ChatMessage.findByIdAndUpdate(messageId, {
                isDeleted: true,
                deletedAt: new Date(),
                deletedBy: currentUser.id
            });

            res.json({
                success: true,
                message: 'Message deleted successfully'
            });

        } catch (error) {
            console.error('❌ Error deleting message:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to delete message',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
}

export default ChatController;