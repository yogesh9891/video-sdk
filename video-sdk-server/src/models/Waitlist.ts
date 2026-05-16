import mongoose, { Document, Schema } from 'mongoose';

export interface IWaitlist extends Document {
    eventId: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    requestType: 'chat' | 'audio' | 'video';
    status: 'waiting' | 'accepted' | 'rejected' | 'expired' | 'ended';
    message?: string;
    position: number;
    joinedAt: Date;
    acceptedAt?: Date;
    rejectedAt?: Date;
    expiresAt?: Date;
    consultantId?: string;
    consultantName?: string;
    endedAt?: Date;
    endedBy?: string;
    requested_time?: number; // Time in seconds - calculated from wallet balance ÷ price per minute × 60
    pricePerMinute?: number; // Consultant's price per minute at the time of joining
    formData?: {
        firstName?: string;
        lastName?: string;
        phoneNumber?: string;
        gender?: string;
        dateOfBirth?: string;
        timeOfBirth?: string;
        placeOfBirth?: string;
        placeLatLong?: {
            lat: number;
            long: number;
        };
        maritalStatus?: string;
        concern?: string;
        language?: string;
    };
    metadata?: {
        isHost?: boolean;
        isModerator?: boolean;
        canVideo?: boolean;
        canAudio?: boolean;
        canChat?: boolean;
        wallet?: number;
        [key: string]: any;
    };
    createdAt: Date;
    updatedAt: Date;
}

const WaitlistSchema = new Schema<IWaitlist>({
    eventId: {
        type: String,
        required: true,
        index: true
    },
    userId: {
        type: String,
        required: true,
        index: true
    },
    userName: {
        type: String,
        required: true
    },
    userAvatar: {
        type: String,
        default: null
    },
    requestType: {
        type: String,
        enum: ['chat', 'audio', 'video'],
        required: true
    },
    status: {
        type: String,
        enum: ['waiting', 'accepted', 'rejected', 'expired', 'ended'],
        default: 'waiting',
        index: true
    },
    message: {
        type: String,
        default: null
    },
    position: {
        type: Number,
        required: true,
        default: 0
    },
    joinedAt: {
        type: Date,
        default: Date.now
    },
    acceptedAt: {
        type: Date,
        default: null
    },
    rejectedAt: {
        type: Date,
        default: null
    },
    expiresAt: {
        type: Date,
        default: null
    },
    consultantId: {
        type: String,
        default: null
    },
    consultantName: {
        type: String,
        default: null
    },
    endedAt: {
        type: Date,
        default: null
    },
    endedBy: {
        type: String,
        default: null
    },
    requested_time: {
        type: Number,
        default: 0, // Time in seconds
        min: 0
    },
    pricePerMinute: {
        type: Number,
        default: 0,
        min: 0
    },
    formData: {
        type: Schema.Types.Mixed,
        default: {}
    },
    metadata: {
        type: Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true
});

// Indexes for better query performance
WaitlistSchema.index({ eventId: 1, status: 1 });
WaitlistSchema.index({ eventId: 1, position: 1 });
WaitlistSchema.index({ userId: 1, eventId: 1 });
WaitlistSchema.index({ status: 1, joinedAt: 1 });

// Pre-save middleware to set position
WaitlistSchema.pre('save', async function(next) {
    if (this.isNew && this.status === 'waiting') {
        const count = await Waitlist.countDocuments({ 
            eventId: this.eventId, 
            status: 'waiting' 
        });
        this.position = count + 1;
    }
    next();
});

export const Waitlist = mongoose.model<IWaitlist>('Live-Waitlist', WaitlistSchema);
export default Waitlist;
