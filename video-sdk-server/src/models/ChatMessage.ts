import mongoose, { Document, Schema } from 'mongoose';

export interface IChatMessage extends Document {
    _id: string;
    roomId: string;
    eventId?: string;
    waitlistId?: string;
    senderId: string;
    senderName: string;
    isPinned: boolean;
    pinnedAt: Date | null;
    pinnedBy: string | null;
    senderRole: 'consultant' | 'participant' | 'viewer';
    message: string;
    messageType: 'text' | 'system' | 'emoji' | 'gift' | 'image' | 'file';
    timestamp: Date;
    isHost: boolean;
    reactions: Record<string, string>; // userId -> reaction emoji
    isDeleted: boolean;
    deletedAt: Date | null;
    deletedBy: string | null;
    metadata?: Record<string, any>;
    createdAt: Date;
    updatedAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>({
    roomId: { 
        type: String, 
        required: true, 
        index: true 
    },
    eventId: { 
        type: String, 
        index: true 
    },
    waitlistId: { 
        type: String, 
        index: true,
        default: null
    },
    senderId: { 
        type: String, 
        required: true, 
        index: true 
    },
    senderName: { 
        type: String, 
        required: true 
    },
    isPinned: { 
        type: Boolean, 
        default: false 
    },
    pinnedAt: { 
        type: Date 
    },
    pinnedBy: { 
        type: String
    },
    senderRole: { 
        type: String, 
        enum: ['consultant', 'participant', 'viewer'], 
        default: 'participant' 
    },
    message: { 
        type: String, 
        required: true 
    },
    messageType: { 
        type: String, 
        enum: ['text', 'system', 'emoji', 'gift', 'image', 'file'], 
        default: 'text' 
    },
    timestamp: { 
        type: Date, 
        default: Date.now, 
        index: true 
    },
    isHost: { 
        type: Boolean, 
        default: false 
    },
    reactions: { 
        type: Map, 
        of: String, 
        default: {} 
    },
    isDeleted: { 
        type: Boolean, 
        default: false 
    },
    deletedAt: { 
        type: Date 
    },
    deletedBy: { 
        type: String 
    },
    metadata: { 
        type: Schema.Types.Mixed, 
        default: {} 
    }
}, {
    timestamps: true
});

// Indexes for better query performance
ChatMessageSchema.index({ roomId: 1, timestamp: -1 });
ChatMessageSchema.index({ eventId: 1, timestamp: -1 });
ChatMessageSchema.index({ senderId: 1, timestamp: -1 });
ChatMessageSchema.index({ isDeleted: 1, timestamp: -1 });

// TTL index to automatically delete old messages after 30 days
ChatMessageSchema.index({ timestamp: 1 }, { expireAfterSeconds: 2592000 }); // 30 days

export const ChatMessage = mongoose.model<IChatMessage>('ChatMessage', ChatMessageSchema);
