import { Server as SocketIOServer } from 'socket.io';
import { ChatMessage, IChatMessage } from '../models/ChatMessage';

interface ChatMessageInterface {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  message: string;
  messageType: 'text' | 'system' | 'emoji' | 'gift';
  timestamp: Date;
  reactions: Record<string, string>;
  isDeleted?: boolean;
}

interface ChatRoom {
  roomId: string;
  messages: ChatMessageInterface[];
  participants: Set<string>;
  moderators: Set<string>;
  typingUsers: Set<string>;
}

export class ChatService {
  private io: SocketIOServer;
  private chatRooms: Map<string, ChatRoom> = new Map();

  constructor(io: SocketIOServer) {
    this.io = io;
    this.setupSocketHandlers();
  }

  private setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      console.log('Chat: User connected:', socket.id);

      // Join chat room
      socket.on('join-chat', (data: { roomId: string; userId: string; userName: string; userRole: string }) => {
        this.handleJoinChat(socket, data);
      });

      // Send message
      socket.on('send-message', (data: { roomId: string; message: string; messageType?: string }) => {
        this.handleSendMessage(socket, data);
      });

      // Typing indicator
      socket.on('typing', (data: { roomId: string; userId: string; userName: string; isTyping: boolean }) => {
        this.handleTyping(socket, data);
      });

      // React to message
      socket.on('react-to-message', (data: { roomId: string; messageId: string; reaction: string; userId: string }) => {
        this.handleReactToMessage(socket, data);
      });

      // Delete message
      socket.on('delete-message', (data: { roomId: string; messageId: string; userId: string; userRole: string }) => {
        this.handleDeleteMessage(socket, data);
      });

      // Pin/Unpin message
      socket.on('pin-message', (data: { roomId: string; messageId: string; userId: string; userRole: string }) => {
        this.handlePinMessage(socket, data);
      });

      socket.on('unpin-message', (data: { roomId: string; messageId: string; userId: string; userRole: string }) => {
        this.handleUnpinMessage(socket, data);
      });

      // Leave chat
      socket.on('leave-chat', (data: { roomId: string; userId: string; userName: string }) => {
        this.handleLeaveChat(socket, data);
      });

      // Disconnect
      socket.on('disconnect', () => {
        console.log('Chat: User disconnected:', socket.id);
        this.handleUserDisconnect(socket);
      });
    });
  }

  private async handleJoinChat(socket: any, data: { roomId: string; userId: string; userName: string; userRole: string }) {
    const { roomId, userId, userName, userRole } = data;
    
    // Join socket room
    socket.join(roomId);
    
    // Get or create chat room
    let chatRoom = this.chatRooms.get(roomId);
    if (!chatRoom) {
      chatRoom = {
        roomId,
        messages: [],
        participants: new Set(),
        moderators: new Set(),
        typingUsers: new Set()
      };
      this.chatRooms.set(roomId, chatRoom);
    }

    // Add user to room
    chatRoom.participants.add(userId);
    if (userRole === 'moderator' || userRole === 'host') {
      chatRoom.moderators.add(userId);
    }

    try {
      // Load message history from database
      const messageHistory = await ChatMessage.find({ 
        roomId, 
        isDeleted: false 
      })
      .sort({ timestamp: -1 })
      .limit(50)
      .lean();

      // Convert database messages to interface format
      const recentMessages = messageHistory.map(msg => ({
        id: msg._id.toString(),
        senderId: msg.senderId,
        senderName: msg.senderName,
        senderRole: msg.senderRole,
        message: msg.message,
        messageType: msg.messageType,
        timestamp: msg.timestamp,
        reactions: msg.reactions || {}
      })).reverse(); // Reverse to get chronological order

      // Load pinned messages
            // const pinnedMessages = await PinnedMessage.find({ 
            //   roomId, 
            //   isActive: true 
            // })
            // .sort({ pinnedAt: -1 })
            // .lean();

      // Send recent messages and pinned messages to user
      socket.emit('chat-joined', {
        roomId,
        recentMessages,
        pinnedMessages: [],
        participants: chatRoom.participants.size,
        moderators: Array.from(chatRoom.moderators)
      });

          console.log(`💾 Loaded ${recentMessages.length} messages for room ${roomId}`);
    } catch (error) {
      console.error('❌ Error loading message history:', error);
      
      // Fallback to in-memory messages
      const recentMessages = chatRoom.messages.slice(-50);
      socket.emit('chat-joined', {
        roomId,
        recentMessages,
        pinnedMessages: [],
        participants: chatRoom.participants.size,
        moderators: Array.from(chatRoom.moderators)
      });
    }

    // Notify other users
    socket.to(roomId).emit('user-joined-chat', {
      userId,
      userName,
      userRole
    });

    console.log(`Chat: User ${userName} joined room ${roomId}`);
  }

  private async handleSendMessage(socket: any, data: { roomId: string; message: string; messageType?: string }) {
    const { roomId, message, messageType = 'text' } = data;
    const chatRoom = this.chatRooms.get(roomId);
    
    if (!chatRoom) {
      socket.emit('chat-error', { message: 'Chat room not found' });
      return;
    }

    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date();

    try {
      // Save message to database
      const dbMessage = new ChatMessage({
        roomId,
        senderId: socket.userId || 'anonymous',
        senderName: socket.userName || 'Anonymous',
        senderRole: socket.userRole || 'participant',
        message: message.trim(),
        messageType: messageType as 'text' | 'system' | 'emoji' | 'gift',
        timestamp,
        isHost: socket.userRole === 'consultant' || socket.userRole === 'host',
        reactions: {},
        isDeleted: false
      });

      await dbMessage.save();
      console.log(`💾 Chat message saved to database: ${messageId}`);

      // Create message object for real-time transmission
      const chatMessage: ChatMessageInterface = {
        id: messageId,
        senderId: socket.userId || 'anonymous',
        senderName: socket.userName || 'Anonymous',
        senderRole: socket.userRole || 'participant',
        message: message.trim(),
        messageType: messageType as 'text' | 'system' | 'emoji' | 'gift',
        timestamp,
        reactions: {}
      };

      // Add message to room (for real-time access)
      chatRoom.messages.push(chatMessage);
      
      // Keep only last 100 messages in memory
      if (chatRoom.messages.length > 100) {
        chatRoom.messages = chatRoom.messages.slice(-100);
      }

      // Broadcast to all users in room
      this.io.to(roomId).emit('new-message', chatMessage);
      
      console.log(`Chat: Message sent in room ${roomId}:`, chatMessage.message);
    } catch (error) {
      console.error('❌ Error saving chat message to database:', error);
      
      // Still send message in real-time even if database save fails
      const chatMessage: ChatMessageInterface = {
        id: messageId,
        senderId: socket.userId || 'anonymous',
        senderName: socket.userName || 'Anonymous',
        senderRole: socket.userRole || 'participant',
        message: message.trim(),
        messageType: messageType as 'text' | 'system' | 'emoji' | 'gift',
        timestamp,
        reactions: {}
      };

      chatRoom.messages.push(chatMessage);
      this.io.to(roomId).emit('new-message', chatMessage);
    }
  }

  private handleTyping(socket: any, data: { roomId: string; userId: string; userName: string; isTyping: boolean }) {
    const { roomId, userId, userName, isTyping } = data;
    const chatRoom = this.chatRooms.get(roomId);
    
    if (!chatRoom) return;

    if (isTyping) {
      chatRoom.typingUsers.add(userId);
    } else {
      chatRoom.typingUsers.delete(userId);
    }

    // Broadcast typing status
    socket.to(roomId).emit('user-typing', {
      userId,
      userName,
      isTyping,
      typingUsers: Array.from(chatRoom.typingUsers)
    });
  }

  private handleReactToMessage(socket: any, data: { roomId: string; messageId: string; reaction: string; userId: string }) {
    const { roomId, messageId, reaction, userId } = data;
    const chatRoom = this.chatRooms.get(roomId);
    
    if (!chatRoom) return;

    const message = chatRoom.messages.find(msg => msg.id === messageId);
    if (!message) return;

    // Update reactions
    if (message.reactions[userId]) {
      delete message.reactions[userId];
    } else {
      message.reactions[userId] = reaction;
    }

    // Broadcast reaction update
    this.io.to(roomId).emit('message-reaction-updated', {
      messageId,
      reactions: message.reactions
    });
  }

  private handleDeleteMessage(socket: any, data: { roomId: string; messageId: string; userId: string; userRole: string }) {
    const { roomId, messageId, userId, userRole } = data;
    const chatRoom = this.chatRooms.get(roomId);
    
    if (!chatRoom) return;

    const message = chatRoom.messages.find(msg => msg.id === messageId);
    if (!message) return;

    // Check permissions
    const canDelete = message.senderId === userId || userRole === 'moderator' || userRole === 'host';
    if (!canDelete) {
      socket.emit('chat-error', { message: 'Permission denied' });
      return;
    }

    // Mark message as deleted
    message.isDeleted = true;

    // Broadcast deletion
    this.io.to(roomId).emit('message-deleted', { messageId });
  }

  private async handlePinMessage(socket: any, data: { roomId: string; messageId: string; userId: string; userRole: string }) {
    const { roomId, messageId, userId, userRole } = data;
    const chatRoom = this.chatRooms.get(roomId);
    
    if (!chatRoom) {
      socket.emit('chat-error', { message: 'Chat room not found' });
      return;
    }

    // Check permissions (only consultants/moderators can pin)
    if (userRole !== 'consultant' && userRole !== 'moderator' && userRole !== 'host') {
      socket.emit('chat-error', { message: 'Only consultants can pin messages' });
      return;
    }

    try {
      // Find the message in database
      const dbMessage = await ChatMessage.findOne({ _id: messageId, roomId, isDeleted: false });
      if (!dbMessage) {
        socket.emit('chat-error', { message: 'Message not found' });
        return;
      }

      // Check if message is already pinned
      const existingPin = await ChatMessage.findOne({ 
        roomId, 
        messageId, 
        isPinned: true 
      });

      if (existingPin) {
        socket.emit('chat-error', { message: 'Message is already pinned' });
        return;
      }

      // Create pinned message
        const pinnedMessage = new ChatMessage({
        roomId,
        senderId: userId,
        senderName: dbMessage.senderName,
        senderRole: dbMessage.senderRole,
        message: dbMessage.message,
        messageType: 'pinned',
        timestamp: dbMessage.timestamp,
        isHost: dbMessage.isHost,
        isPinned: true
      });

      await dbMessage.save();
      console.log(`📌 Message pinned to database: ${messageId}`);

    } catch (error) {
      console.error('❌ Error pinning message:', error);
      socket.emit('chat-error', { message: 'Failed to pin message' });
    }
  }

  private async handleUnpinMessage(socket: any, data: { roomId: string; messageId: string; userId: string; userRole: string }) {
    const { roomId, messageId, userId, userRole } = data;
    const chatRoom = this.chatRooms.get(roomId);
    
    if (!chatRoom) {
      socket.emit('chat-error', { message: 'Chat room not found' });
      return;
    }

    // Check permissions (only consultants/moderators can unpin)
    if (userRole !== 'consultant' && userRole !== 'moderator' && userRole !== 'host') {
      socket.emit('chat-error', { message: 'Only consultants can unpin messages' });
      return;
    }

    try {
      // Find and update pinned message
          const dbMessage = await ChatMessage.findOneAndUpdate(
        { roomId, messageId, isPinned: true },
        { 
          isPinned: false,
          pinnedAt: null,
          pinnedBy: null
        },
        { new: true }
      );

      if (!dbMessage) {
        socket.emit('chat-error', { message: 'Pinned message not found' });
        return;
      }

      console.log(`📌 Message unpinned from database: ${messageId}`);

      // Broadcast unpin to all users
      this.io.to(roomId).emit('message-unpinned', {
        messageId,
        unpinnedBy: socket.userName || 'Consultant',
        unpinnedAt: dbMessage.pinnedAt
      });

    } catch (error) {
      console.error('❌ Error unpinning message:', error);
      socket.emit('chat-error', { message: 'Failed to unpin message' });
    }
  }

  private handleLeaveChat(socket: any, data: { roomId: string; userId: string; userName: string }) {
    const { roomId, userId, userName } = data;
    const chatRoom = this.chatRooms.get(roomId);
    
    if (chatRoom) {
      chatRoom.participants.delete(userId);
      chatRoom.moderators.delete(userId);
      chatRoom.typingUsers.delete(userId);

      // Notify other users
      socket.to(roomId).emit('user-left-chat', {
        userId,
        userName
      });

      // Remove room if empty
      if (chatRoom.participants.size === 0) {
        this.chatRooms.delete(roomId);
      }
    }

    socket.leave(roomId);
    console.log(`Chat: User ${userName} left room ${roomId}`);
  }

  private handleUserDisconnect(socket: any) {
    // Remove user from all rooms they were in
    this.chatRooms.forEach((chatRoom, roomId) => {
      if (chatRoom.participants.has(socket.userId)) {
        this.handleLeaveChat(socket, {
          roomId,
          userId: socket.userId,
          userName: socket.userName || 'Anonymous'
        });
      }
    });
  }

  // Public methods for REST API
  public getChatRoom(roomId: string) {
    return this.chatRooms.get(roomId);
  }

  public getActiveChatRooms() {
    return Array.from(this.chatRooms.keys());
  }

  public closeChatRoom(roomId: string) {
    const chatRoom = this.chatRooms.get(roomId);
    if (chatRoom) {
      this.io.to(roomId).emit('chat-room-closed', { roomId });
      this.chatRooms.delete(roomId);
    }
  }

  public broadcastSystemMessage(roomId: string, message: string, senderName: string) {
    const chatRoom = this.chatRooms.get(roomId);
    if (!chatRoom) return;

    const systemMessage: ChatMessageInterface = {
      id: `sys_${Date.now()}`,
      senderId: 'system',
      senderName: senderName,
      senderRole: 'moderator',
      message,
      messageType: 'system',
      timestamp: new Date(),
      reactions: {}
    };

    chatRoom.messages.push(systemMessage);
    this.io.to(roomId).emit('new-message', systemMessage);
  }

  // Handle data channel messages and save to database
  public async handleDataChannelMessage(roomId: string, messageData: any, senderInfo: any) {
    try {
      console.log('🔄 Processing data channel message for database save:', messageData);
      
      if (messageData.type === 'CHAT_ALL') {
        // Save chat message to database
        const chatMessage = new ChatMessage({
          roomId,
          senderId: senderInfo.senderId || 'anonymous',
          senderName: senderInfo.senderName || 'Anonymous',
          senderRole: senderInfo.senderRole || 'participant',
          message: messageData.message,
          messageType: messageData.messageType || 'text',
          timestamp: new Date(),
          isHost: senderInfo.isHost || false,
          reactions: {},
          isDeleted: false
        });

        await chatMessage.save();
        console.log('💾 Chat message saved to database via data channel');
        
        // Return the saved message for real-time broadcasting
        return {
          id: chatMessage._id.toString(),
          senderId: chatMessage.senderId,
          senderName: chatMessage.senderName,
          senderRole: chatMessage.senderRole,
          message: chatMessage.message,
          messageType: chatMessage.messageType,
          timestamp: chatMessage.timestamp,
          isHost: chatMessage.isHost,
          reactions: chatMessage.reactions
        };
      } else if (messageData.type === 'PIN_MESSAGE') {
        // Handle pin/unpin operations
        if (messageData.action === 'pin') {
          // Find the original message in database
          const originalMessage = await ChatMessage.findOne({ 
            _id: messageData.message.id, 
            roomId, 
            isDeleted: false 
          });
          
          if (originalMessage) {
            // Create pinned message
            const dbMessage = new ChatMessage({
              roomId,
              senderId: originalMessage.senderId,
              senderName: originalMessage.senderName,
              senderRole: originalMessage.senderRole,
              message: originalMessage.message,
              messageType: originalMessage.messageType,
              timestamp: originalMessage.timestamp,
              isHost: originalMessage.isHost,
              reactions: originalMessage.reactions
            });

            await dbMessage.save();
            console.log('📌 Message pinned to database via data channel');
          }
        } else if (messageData.action === 'unpin') {
          // Unpin message
          await ChatMessage.findOneAndUpdate(
            { roomId, messageId: messageData.messageId, isPinned: true },
            { 
              isPinned: false,
              pinnedAt: null,
              pinnedBy: null
            }
          );
          console.log('📌 Message unpinned from database via data channel');
        }
      }
    } catch (error) {
      console.error('❌ Error processing data channel message for database:', error);
    }
  }

  // Public methods for REST API
  public async getMessageHistory(roomId: string, limit: number = 50, offset: number = 0) {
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

  public async getPinnedMessages(roomId: string) {
    try {
        const pinnedMessages = await ChatMessage.find({ 
        roomId, 
        isPinned: true,
        isDeleted: false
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
        reactions: msg.reactions
      }));
    } catch (error) {
      console.error('❌ Error getting pinned messages:', error);
      return [];
    }
  }

  public async saveMessageToDatabase(roomId: string, messageData: {
    senderId: string;
    senderName: string;
    senderRole: string;
    message: string;
    messageType?: string;
    isHost?: boolean;
  }) {
    try {
      const dbMessage = new ChatMessage({
        roomId,
        senderId: messageData.senderId,
        senderName: messageData.senderName,
        senderRole: messageData.senderRole,
        message: messageData.message,
        messageType: messageData.messageType || 'text',
        timestamp: new Date(),
        isHost: messageData.isHost || false,
        reactions: {},
        isDeleted: false
      });

      await dbMessage.save();
      return dbMessage;
    } catch (error) {
      console.error('❌ Error saving message to database:', error);
      throw error;
    }
  }
}
