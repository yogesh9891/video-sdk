import mongoose, { Document, Schema } from 'mongoose';

export interface IWalletTransaction extends Document {
    userId?: mongoose.Types.ObjectId;
    consultantId?: mongoose.Types.ObjectId;
    transactionId?: mongoose.Types.ObjectId;
    walletDeductReason?: string;
    invoiceURI?: string;
    transactionFor: 'gift' | 'session_book' | 'membership' | 'consult' | 'meditation' | 'vastu' | 'topup' | 'refund' | 'wallet_deduct' | 'wallet_add' | 'wallet_refund' | 'payout' | 'shopify' | 'live';
    userType: 'user' | 'cons';
    coins: number;
    totalAmountPayToPlateform?: number;
    startDate?: Date;
    endDate?: Date;
    planDuration?: string;
    planType?: 'GOLD' | 'SILVER' | 'OTHERS';
    discountPercentage?: number;
    transactionType: 0 | 1; // 0 = add, 1 = deduct
    isConsTransfer?: boolean;
    isPayout?: boolean;
    payoutDate?: {
        startDate?: Date;
        endDate?: Date;
    };
    meta?: {
        sessionId?: string;
        orderId?: string;
        name?: string;
        mode?: string;
        callDuration?: number;
        userId?: string;
        [key: string]: any;
    };
    createdAt?: Date;
    updatedAt?: Date;
}

const WalletTransactionSchema = new Schema<IWalletTransaction>({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'users',
        default: null
    },
    consultantId: {
        type: Schema.Types.ObjectId,
        ref: 'consultants',
        default: null
    },
    transactionId: {
        type: Schema.Types.ObjectId,
        ref: 'transactions',
        default: null
    },
    walletDeductReason: {
        type: String,
        default: ''
    },
    invoiceURI: {
        type: String,
        default: ''
    },
    transactionFor: {
        type: String,
        enum: ['gift', 'session_book', 'membership', 'consult', 'meditation', 'vastu', 'topup', 'refund', 'wallet_deduct', 'wallet_add', 'wallet_refund', 'payout', 'shopify', 'live'],
        required: true
    },
    userType: {
        type: String,
        enum: ['user', 'cons'],
        required: true
    },
    coins: {
        type: Number,
        default: 0,
        required: true
    },
    totalAmountPayToPlateform: {
        type: Number,
        default: 0
    },
    startDate: {
        type: Date,
        default: Date.now
    },
    endDate: {
        type: Date,
        default: Date.now
    },
    planDuration: {
        type: String,
        default: ''
    },
    planType: {
        type: String,
        enum: ['GOLD', 'SILVER', 'OTHERS'],
        default: null
    },
    discountPercentage: {
        type: Number,
        default: null
    },
    transactionType: {
        type: Number,
        enum: [0, 1], // 0 = add, 1 = deduct
        required: true
    },
    isConsTransfer: {
        type: Boolean,
        default: false
    },
    isPayout: {
        type: Boolean,
        default: false
    },
    payoutDate: {
        startDate: {
            type: Date,
            default: null
        },
        endDate: {
            type: Date,
            default: null
        }
    },
    meta: {
        type: Schema.Types.Mixed,
        default: null
    }
}, {
    timestamps: true,
    toJSON: {
        virtuals: true
    }
});

// Indexes for better query performance
WalletTransactionSchema.index({ createdAt: -1 });
WalletTransactionSchema.index({ userId: 1 });
WalletTransactionSchema.index({ consultantId: 1 });
WalletTransactionSchema.index({ transactionFor: 1 });
WalletTransactionSchema.index({ transactionType: 1 });

export const WalletTransaction = mongoose.model<IWalletTransaction>('wallet_transactions', WalletTransactionSchema);
export default WalletTransaction;

