import { ObjectId } from 'mongodb';
import { WalletTransaction } from '../models/WalletTransaction';
import { User } from '../models/User';
import { Consultant } from '../models/Consultant';
import { Waitlist } from '../models/Waitlist';

interface WalletTransactionInput {
    userId?: string;
    consultantId?: string;
    userType: 'user' | 'cons';
    transactionFor: 'gift' | 'session_book' | 'membership' | 'consult' | 'meditation' | 'vastu' | 'topup' | 'refund' | 'wallet_deduct' | 'wallet_add' | 'wallet_refund' | 'payout' | 'shopify' | 'live';
    coins: number;
    transactionType: 0 | 1; // 0 = add, 1 = deduct
    isConsTransfer?: boolean;
    meta?: {
        sessionId?: string;
        orderId?: string;
        name?: string;
        mode?: string;
        callDuration?: number;
        userId?: string;
        [key: string]: any;
    };
}

interface CallCompletionData {
    waitlistId: string;
    userId: string;
    consultantId: string;
    callDurationInSeconds: number;
    baseAmount: number;
    platformAmount: number;
    consultantAmount: number;
    callEndedBy: string;
    startTime?: Date;
    endTime?: Date;
}

export class WalletTransactionService {
    /**
     * Create a wallet transaction record
     */
    static async createWalletTransaction(input: WalletTransactionInput): Promise<{ success: boolean; walletTransaction?: any; message?: string }> {
        try {
            const payload: any = {
                ...(input.userType === 'cons' ? {
                    consultantId: input.consultantId ? new ObjectId(input.consultantId) : null,
                    userId: null
                } : {
                    userId: input.userId ? new ObjectId(input.userId) : null,
                    consultantId: null
                }),
                userType: input.userType,
                transactionFor: input.transactionFor,
                coins: input.coins,
                startDate: new Date(),
                endDate: new Date(),
                transactionType: input.transactionType,
                isConsTransfer: input.isConsTransfer || false,
                meta: input.meta || null
            };

            const walletTransaction = await WalletTransaction.create(payload);
            return { success: true, walletTransaction };
        } catch (error: any) {
            console.error('❌ Error creating wallet transaction:', error);
            return { success: false, message: error?.message || 'Something went wrong' };
        }
    }

    /**
     * Update user wallet balance
     */
    static async updateUserWallet(userId: string, amount: number, action: 'add' | 'deduct'): Promise<{ success: boolean; newBalance?: number; message?: string }> {
        try {
            const user = await User.findOne({ _id: new ObjectId(userId) });
            if (!user) {
                return { success: false, message: 'User not found' };
            }

            const currentWallet = parseFloat((user as any).wallet) || 0;
            let newBalance = 0;

            if (action === 'deduct') {
                if (amount > currentWallet) {
                    return { success: false, message: 'Insufficient wallet balance' };
                }
                newBalance = currentWallet - amount;
            } else {
                newBalance = currentWallet + amount;
            }

            await User.updateOne(
                { _id: new ObjectId(userId) },
                { $set: { wallet: newBalance } }
            );

            return { success: true, newBalance };
        } catch (error: any) {
            console.error('❌ Error updating user wallet:', error);
            return { success: false, message: error?.message || 'Failed to update user wallet' };
        }
    }

    /**
     * Update consultant wallet balance
     */
    static async updateConsultantWallet(consultantId: string, amount: number, action: 'add' | 'deduct'): Promise<{ success: boolean; newBalance?: number; message?: string }> {
        try {
            const consultant = await Consultant.findOne({ _id: new ObjectId(consultantId) });
            if (!consultant) {
                return { success: false, message: 'Consultant not found' };
            }

            const currentWallet = parseFloat((consultant as any).wallet) || 0;
            let newBalance = 0;

            if (action === 'deduct') {
                if (amount > currentWallet) {
                    return { success: false, message: 'Insufficient wallet balance' };
                }
                newBalance = currentWallet - amount;
            } else {
                newBalance = currentWallet + amount;
            }

            await Consultant.updateOne(
                { _id: new ObjectId(consultantId) },
                { $inc: { wallet: action === 'add' ? amount : -amount } }
            );

            return { success: true, newBalance };
        } catch (error: any) {
            console.error('❌ Error updating consultant wallet:', error);
            return { success: false, message: error?.message || 'Failed to update consultant wallet' };
        }
    }

    /**
     * Handle wallet transactions when a waitlist call ends
     * This calculates amounts, deducts from user wallet, and credits consultant wallet
     */
    static async handleCallCompletion(data: CallCompletionData): Promise<{ success: boolean; message?: string }> {
        try {
            console.log('💰 Processing wallet transactions for call completion:', data);

            const { waitlistId, userId, consultantId, callDurationInSeconds, baseAmount, platformAmount, consultantAmount, callEndedBy, startTime, endTime } = data;

            // Get waitlist entry for metadata
            const waitlistEntry = await Waitlist.findOne({ _id: new ObjectId(waitlistId) });
            if (!waitlistEntry) {
                return { success: false, message: 'Waitlist entry not found' };
            }

            // Get user and consultant for names
            const user = await User.findOne({ _id: new ObjectId(userId) });
            const consultant = await Consultant.findOne({ _id: new ObjectId(consultantId) });

            // Deduct from user wallet (only if baseAmount > 0)
            if (baseAmount > 0) {
                const currentWallet = parseFloat((user as any)?.wallet) || 0;
                let deduction = 0;
                
                // Prevent negative balance - deduct only what's available
                if (currentWallet < baseAmount) {
                    deduction = currentWallet;
                } else {
                    deduction = baseAmount;
                }

                if (deduction > 0) {
                    const deductResult = await this.updateUserWallet(userId, deduction, 'deduct');
                    if (!deductResult.success) {
                        console.error('❌ Failed to deduct from user wallet:', deductResult.message);
                    }

                    // Create wallet transaction for user deduction
                    await this.createWalletTransaction({
                        userId: userId,
                        userType: 'user',
                        transactionFor: 'live',
                        coins: baseAmount, // Record full amount even if partial deduction
                        transactionType: 1, // Deduct
                        isConsTransfer: false,
                        meta: {
                            sessionId: waitlistId,
                            name: (consultant as any)?.accountName || consultant?.name || 'Consultant',
                            mode: waitlistEntry.requestType || 'video',
                            callDuration: callDurationInSeconds / 60, // Convert to minutes
                            actualDeduction: deduction,
                            requestedAmount: baseAmount
                        }
                    });
                }
            }

            // Credit consultant wallet (only if consultantAmount > 0)
            if (consultantAmount > 0) {
                const creditResult = await this.updateConsultantWallet(consultantId, consultantAmount, 'add');
                if (!creditResult.success) {
                    console.error('❌ Failed to credit consultant wallet:', creditResult.message);
                }

                // Create wallet transaction for consultant credit
                await this.createWalletTransaction({
                    consultantId: consultantId,
                    userType: 'cons',
                    transactionFor: 'live',
                    coins: consultantAmount,
                    transactionType: 0, // Add
                    isConsTransfer: false,
                    meta: {
                        sessionId: waitlistId,
                        userId: userId,
                        name: (user as any)?.name || waitlistEntry.userName || 'User',
                        mode: waitlistEntry.requestType || 'video',
                        callDuration: callDurationInSeconds / 60, // Convert to minutes
                        platformAmount: platformAmount,
                        baseAmount: baseAmount
                    }
                });
            }

            // Update waitlist entry with completion data
            await Waitlist.updateOne(
                { _id: new ObjectId(waitlistId) },
                {
                    $set: {
                        status: 'ended',
                        endedAt: endTime || new Date(),
                        endedBy: callEndedBy,
                        'metadata.callCompletion': {
                            baseAmount: baseAmount,
                            platformAmount: platformAmount,
                            consultantAmount: consultantAmount,
                            callDurationInSeconds: callDurationInSeconds,
                            startTime: startTime,
                            endTime: endTime || new Date()
                        }
                    }
                }
            );

            console.log('✅ Wallet transactions completed successfully');
            return { success: true };
        } catch (error: any) {
            console.error('❌ Error handling call completion wallet transactions:', error);
            return { success: false, message: error?.message || 'Failed to process wallet transactions' };
        }
    }

    /**
     * Calculate call charges based on duration and price per minute
     */
    static calculateCallCharges(
        callDurationInSeconds: number,
        pricePerMinute: number,
        platformFeeRate: number = 30 // Default 30% platform fee
    ): { baseAmount: number; platformAmount: number; consultantAmount: number } {
        // Calculate base amount (duration in minutes * price per minute)
        const baseAmount = (callDurationInSeconds / 60) * pricePerMinute;
        
        // Calculate platform fee
        const platformAmount = baseAmount * (platformFeeRate / 100);
        
        // Calculate consultant amount (base - platform fee)
        const consultantAmount = baseAmount - platformAmount;

        return {
            baseAmount: Math.round(baseAmount * 100) / 100, // Round to 2 decimal places
            platformAmount: Math.round(platformAmount * 100) / 100,
            consultantAmount: Math.round(consultantAmount * 100) / 100
        };
    }
}

export default WalletTransactionService;

