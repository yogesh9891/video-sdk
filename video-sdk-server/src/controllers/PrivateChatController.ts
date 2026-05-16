import { Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import { User } from '../models/User';
import { VideoEvent } from '../models/VideoEvent';
import { 
    generateJoinToken, 
    createRoomIfNotExists,
    sendData 
} from '../services/liveket';

// Interface for private chat messages
interface IPrivateChatMessage {
    _id?: string;
    sessionId: string;
    senderId: string;
    receiverId: string;
    message: string;
    timestamp: Date;
    isRead: boolean;
    messageType: 'text' | 'system' | 'typing';
}

// In-memory storage for private chat messages (in production, use Redis or database)
const privateChatMessages: Map<string, IPrivateChatMessage[]> = new Map();
const activePrivateChats: Map<string, { sessionId: string; participants: string[]; roomId: string }> = new Map();

export class PrivateChatController {
    
    /**
     * Request private chat
     * POST /api/private-chat/request
     */
    static async requestPrivateChat(req: Request, res: Response): Promise<void> {
        try {
            const { sessionId, question, coinsPaid } = req.body;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            // Validate session exists and is live
            const session = await VideoEvent.findOne({ _id: new ObjectId(sessionId), status: 'live' });
            if (!session) {
                res.status(404).json({
                    success: false,
                    message: 'Session not found or not live'
                });
                return;
            }

            // Check if user already has an active private chat
            const existingChat = Array.from(activePrivateChats.values()).find(
                chat => chat.participants.includes(currentUser.id)
            );

            if (existingChat) {
                res.status(400).json({
                    success: false,
                    message: 'You already have an active private chat'
                });
                return;
            }

            // Create private chat room
            const chatRoomId = `private-chat-${sessionId}-${currentUser.id}-${Date.now()}`;
            await createRoomIfNotExists(chatRoomId, {
                name: `Private Chat - ${currentUser.name}`,
                maxParticipants: 2,
                emptyTimeout: 30 * 60 // 30 minutes
            });

            // Store active chat
            activePrivateChats.set(chatRoomId, {
                sessionId,
                participants: [currentUser.id, session.created_by.toString()],
                roomId: chatRoomId
            });

            // Initialize chat messages
            privateChatMessages.set(chatRoomId, []);

            // Generate tokens for both participants
            const userToken = await generateJoinToken({
                identity: currentUser.id,
                room: chatRoomId,
                metadata: {
                    userId: currentUser.id,
                    userName: currentUser.name || currentUser.accountName,
                    role: 'participant',
                    chatType: 'private'
                }
            });

            const consultantToken = await generateJoinToken({
                identity: session.created_by.toString(),
                room: chatRoomId,
                metadata: {
                    userId: session.created_by.toString(),
                    userName: 'Consultant',
                    role: 'host',
                    chatType: 'private'
                }
            });

            res.status(201).json({
                success: true,
                message: 'Private chat request created',
                data: {
                    chatId: chatRoomId,
                    roomId: chatRoomId,
                    tokens: {
                        user: userToken,
                        consultant: consultantToken
                    },
                    participants: {
                        user: {
                            id: currentUser.id,
                            name: currentUser.name || currentUser.accountName
                        },
                        consultant: {
                            id: session.created_by.toString(),
                            name: 'Consultant'
                        }
                    },
                    question,
                    coinsPaid
                }
            });

        } catch (error) {
            console.error('❌ Error requesting private chat:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to request private chat',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Accept private chat request
     * POST /api/private-chat/:chatId/accept
     */
    static async acceptPrivateChat(req: Request, res: Response): Promise<void> {
        try {
            const { chatId } = req.params;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            const activeChat = activePrivateChats.get(chatId);
            if (!activeChat) {
                res.status(404).json({
                    success: false,
                    message: 'Private chat not found'
                });
                return;
            }

            // Verify user is the consultant
            const session = await VideoEvent.findOne({ _id: new ObjectId(activeChat.sessionId) });
            if (!session || session.created_by.toString() !== currentUser.id) {
                res.status(403).json({
                    success: false,
                    message: 'Only the consultant can accept private chat requests'
                });
                return;
            }

            // Generate fresh tokens
            const userToken = await generateJoinToken({
                identity: activeChat.participants[0],
                room: chatId,
                metadata: {
                    userId: activeChat.participants[0],
                    role: 'participant',
                    chatType: 'private'
                }
            });

            const consultantToken = await generateJoinToken({
                identity: currentUser.id,
                room: chatId,
                metadata: {
                    userId: currentUser.id,
                    role: 'host',
                    chatType: 'private'
                }
            });

            res.json({
                success: true,
                message: 'Private chat accepted',
                data: {
                    chatId,
                    roomId: chatId,
                    tokens: {
                        user: userToken,
                        consultant: consultantToken
                    },
                    status: 'accepted'
                }
            });

        } catch (error) {
            console.error('❌ Error accepting private chat:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to accept private chat',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Send private chat message
     * POST /api/private-chat/:chatId/message
     */
    static async sendMessage(req: Request, res: Response): Promise<void> {
        try {
            const { chatId } = req.params;
            const { message, messageType = 'text' } = req.body;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            const activeChat = activePrivateChats.get(chatId);
            if (!activeChat) {
                res.status(404).json({
                    success: false,
                    message: 'Private chat not found'
                });
                return;
            }

            if (!activeChat.participants.includes(currentUser.id)) {
                res.status(403).json({
                    success: false,
                    message: 'You are not a participant in this chat'
                });
                return;
            }

            // Create message
            const chatMessage: IPrivateChatMessage = {
                _id: new ObjectId().toString(),
                sessionId: activeChat.sessionId,
                senderId: currentUser.id,
                receiverId: activeChat.participants.find(p => p !== currentUser.id) || '',
                message,
                timestamp: new Date(),
                isRead: false,
                messageType
            };

            // Store message
            const messages = privateChatMessages.get(chatId) || [];
            messages.push(chatMessage);
            privateChatMessages.set(chatId, messages);

            // Send via LiveKit data channel
            const messageData = {
                type: 'private_chat_message',
                chatId,
                message: chatMessage,
                timestamp: new Date().toISOString()
            };

            await sendData(chatId, new TextEncoder().encode(JSON.stringify(messageData)));

            res.json({
                success: true,
                message: 'Message sent',
                data: {
                    messageId: chatMessage._id,
                    timestamp: chatMessage.timestamp
                }
            });

        } catch (error) {
            console.error('❌ Error sending private chat message:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to send message',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get private chat messages
     * GET /api/private-chat/:chatId/messages
     */
    static async getMessages(req: Request, res: Response): Promise<void> {
        try {
            const { chatId } = req.params;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            const activeChat = activePrivateChats.get(chatId);
            if (!activeChat) {
                res.status(404).json({
                    success: false,
                    message: 'Private chat not found'
                });
                return;
            }

            if (!activeChat.participants.includes(currentUser.id)) {
                res.status(403).json({
                    success: false,
                    message: 'You are not a participant in this chat'
                });
                return;
            }

            const messages = privateChatMessages.get(chatId) || [];

            res.json({
                success: true,
                data: {
                    messages: messages.map(msg => ({
                        id: msg._id,
                        senderId: msg.senderId,
                        message: msg.message,
                        timestamp: msg.timestamp,
                        isRead: msg.isRead,
                        messageType: msg.messageType
                    })),
                    chatId,
                    participantCount: activeChat.participants.length
                }
            });

        } catch (error) {
            console.error('❌ Error getting private chat messages:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get messages',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * End private chat
     * POST /api/private-chat/:chatId/end
     */
    static async endPrivateChat(req: Request, res: Response): Promise<void> {
        try {
            const { chatId } = req.params;
            const currentUser = req.user;

            if (!currentUser) {
                res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
                return;
            }

            const activeChat = activePrivateChats.get(chatId);
            if (!activeChat) {
                res.status(404).json({
                    success: false,
                    message: 'Private chat not found'
                });
                return;
            }

            if (!activeChat.participants.includes(currentUser.id)) {
                res.status(403).json({
                    success: false,
                    message: 'You are not a participant in this chat'
                });
                return;
            }

            // Send end chat notification
            const endData = {
                type: 'private_chat_ended',
                chatId,
                endedBy: currentUser.id,
                timestamp: new Date().toISOString()
            };

            await sendData(chatId, new TextEncoder().encode(JSON.stringify(endData)));

            // Clean up
            activePrivateChats.delete(chatId);
            privateChatMessages.delete(chatId);

            res.json({
                success: true,
                message: 'Private chat ended',
                data: {
                    chatId,
                    endedAt: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Error ending private chat:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to end private chat',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Get active private chats for a session
     * GET /api/private-chat/session/:sessionId
     */
    static async getSessionPrivateChats(req: Request, res: Response): Promise<void> {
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

            // Get all active chats for this session
            const sessionChats = Array.from(activePrivateChats.entries())
                .filter(([_, chat]) => chat.sessionId === sessionId)
                .map(([chatId, chat]) => ({
                    chatId,
                    sessionId: chat.sessionId,
                    roomId: chat.roomId,
                    participants: chat.participants,
                    messageCount: privateChatMessages.get(chatId)?.length || 0
                }));

            res.json({
                success: true,
                data: {
                    chats: sessionChats,
                    totalChats: sessionChats.length
                }
            });

        } catch (error) {
            console.error('❌ Error getting session private chats:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to get session private chats',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
}
