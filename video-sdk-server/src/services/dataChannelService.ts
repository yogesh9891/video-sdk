import { ChatMessage, IChatMessage } from '../models/ChatMessage';

export class DataChannelService {
    
    /**
     * Process and save data channel messages to database
     */
    static async processDataChannelMessage(roomId: string, messageString: string, senderInfo: any) {
        try {
            console.log('🔄 Processing data channel message:', messageString);
            
            // Parse the message string to extract type and data
            if (messageString.startsWith('CHAT_ALL:')) {
                return await this.handleChatMessage(roomId, messageString, senderInfo);
            } else if (messageString.startsWith('PIN_MESSAGE:')) {
                return await this.handlePinMessage(roomId, messageString, senderInfo);
            } else if (messageString.startsWith('CONSULTANT_DISCONNECTED:')) {
                return await this.handleConsultantDisconnection(roomId, messageString, senderInfo);
            } else if (messageString.startsWith('CONSULTANT_RECONNECTED:')) {
                return await this.handleConsultantReconnection(roomId, messageString, senderInfo);
            }
            
        } catch (error) {
            console.error('❌ Error processing data channel message:', error);
        }
    }

    /**
     * Handle chat messages from data channel
     */
    private static async handleChatMessage(roomId: string, messageString: string, senderInfo: any) {
        try {
            const messageData = JSON.parse(messageString.substring(9)); // Remove 'CHAT_ALL:' prefix
            
            // Save message to database
            const chatMessage = new ChatMessage({
                roomId,
                senderId: senderInfo.senderId || messageData.senderId || 'anonymous',
                senderName: senderInfo.senderName || messageData.senderName || 'Anonymous',
                senderRole: senderInfo.senderRole || messageData.senderRole || 'participant',
                message: messageData.message || messageData.text,
                messageType: messageData.messageType || 'text',
                timestamp: new Date(),
                isHost: senderInfo.isHost || messageData.isHost || false,
                reactions: {},
                isDeleted: false
            });

            await chatMessage.save();
            console.log('💾 Chat message saved to database via data channel');
            
            return {
                success: true,
                messageId: chatMessage._id.toString(),
                type: 'chat_saved'
            };
        } catch (error) {
            console.error('❌ Error saving chat message to database:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    /**
     * Handle pin/unpin messages from data channel
     */
    private static async handlePinMessage(roomId: string, messageString: string, senderInfo: any) {
        try {
            const pinData = JSON.parse(messageString.substring(12)); // Remove 'PIN_MESSAGE:' prefix
            
            if (pinData.action === 'pin') {
                // Find the original message in database
                const messageId = pinData.message.id || pinData.messageId;
                const originalMessage = await ChatMessage.findOne({ 
                    _id: messageId, 
                    roomId, 
                    isDeleted: false 
                });
                
                if (originalMessage) {
                    // Check if already pinned
                    const existingPin = await ChatMessage.findOne({ 
                        roomId, 
                        messageId: originalMessage._id.toString(), 
                        isPinned: true 
                    });

                    if (!existingPin) {
                        // Create pinned message
                        const pinnedMessage = new ChatMessage({
                            roomId,
                            messageId: originalMessage._id.toString(),
                            originalMessage: {
                                id: originalMessage._id.toString(),
                                senderId: originalMessage.senderId,
                                senderName: originalMessage.senderName,
                                message: originalMessage.message,
                                timestamp: originalMessage.timestamp,
                                isHost: originalMessage.isHost,
                                messageType: originalMessage.messageType
                            },
                            pinnedBy: senderInfo.senderId || pinData.pinnedBy,
                            pinnedByRole: senderInfo.senderRole === 'consultant' || senderInfo.senderRole === 'host' ? 'consultant' : 'participant',
                            pinnedAt: new Date(),
                            isActive: true
                        });

                        await pinnedMessage.save();
                        console.log('📌 Message pinned to database via data channel');
                        
                        return {
                            success: true,
                            pinId: pinnedMessage._id.toString(),
                            type: 'message_pinned'
                        };
                    }
                }
            } else if (pinData.action === 'unpin') {
                // Unpin message
                const result = await ChatMessage.findOneAndUpdate(
                    { roomId, messageId: pinData.messageId, isPinned: true },
                    { 
                        isPinned: false,
                        pinnedAt: null,
                        pinnedBy: null
                    }
                );
                
                if (result) {
                    console.log('📌 Message unpinned from database via data channel');
                    return {
                        success: true,
                        type: 'message_unpinned'
                    };
                }
            }
            
            return { success: false, error: 'Invalid pin operation' };
        } catch (error) {
            console.error('❌ Error handling pin message:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    /**
     * Handle consultant disconnection notifications
     */
    private static async handleConsultantDisconnection(roomId: string, messageString: string, senderInfo: any) {
        try {
            const disconnectData = JSON.parse(messageString.substring(24)); // Remove 'CONSULTANT_DISCONNECTED:' prefix
            
            // Log the disconnection event
            console.log('🔄 Consultant disconnection recorded:', {
                roomId,
                reason: disconnectData.reason,
                timestamp: disconnectData.disconnectedAt
            });
            
            // You can add additional database logging here if needed
            // For example, save to an events log table
            
            return { success: true, type: 'consultant_disconnected' };
        } catch (error) {
            console.error('❌ Error handling consultant disconnection:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    /**
     * Handle consultant reconnection notifications
     */
    private static async handleConsultantReconnection(roomId: string, messageString: string, senderInfo: any) {
        try {
            const reconnectData = JSON.parse(messageString.substring(22)); // Remove 'CONSULTANT_RECONNECTED:' prefix
            
            // Log the reconnection event
            console.log('🔄 Consultant reconnection recorded:', {
                roomId,
                timestamp: reconnectData.reconnectedAt
            });
            
            // You can add additional database logging here if needed
            // For example, save to an events log table
            
            return { success: true, type: 'consultant_reconnected' };
        } catch (error) {
            console.error('❌ Error handling consultant reconnection:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    /**
     * Get message history for a room
     */
    static async getMessageHistory(roomId: string, limit: number = 50, offset: number = 0) {
        try {
            const messages = await ChatMessage.find({ 
                roomId, 
                isDeleted: false 
            })
            .sort({ timestamp: -1 })
            .skip(offset)
            .limit(limit)
            .lean();

            return messages.map(msg => ({
                id: msg._id.toString(),
                senderId: msg.senderId,
                senderName: msg.senderName,
                senderRole: msg.senderRole,
                message: msg.message,
                messageType: msg.messageType,
                timestamp: msg.timestamp,
                isHost: msg.isHost,
                reactions: msg.reactions || {}
            }));
        } catch (error) {
            console.error('❌ Error getting message history:', error);
            return [];
        }
    }

    /**
     * Get pinned messages for a room
     */
    static async getPinnedMessages(roomId: string) {
        try {
            const pinnedMessages = await ChatMessage.find({ 
                roomId, 
                isPinned: true 
            })
            .sort({ pinnedAt: -1 })
            .lean();

            return pinnedMessages.map(msg => ({
                id: msg._id.toString(),
                senderId: msg.senderId,
                senderName: msg.senderName,
                senderRole: msg.senderRole,
                message: msg.message,
                messageType: msg.messageType,
                timestamp: msg.timestamp,
                isHost: msg.isHost,
                reactions: msg.reactions || {}
            }));
        } catch (error) {
            console.error('❌ Error getting pinned messages:', error);
            return [];
        }
    }
}

export default DataChannelService;
