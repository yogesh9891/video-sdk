import { registerTimerWithCallback, cancelTimer, getRemainingTime, extendTimer, redis } from './redis';
import { Waitlist } from '../models/Waitlist';
import { VideoEvent } from '../models/VideoEvent';
import { User } from '../models/User';
import { ObjectId } from 'mongodb';
import { generateRoleBasedToken } from './liveket';
import { config } from '../config/config';
import { WalletTransactionService } from './walletTransactionService';

// Redis key prefixes for waitlist timers
const WAITLIST_TIMER_PREFIX = 'waitlist:timer:';
const WAITLIST_SESSION_PREFIX = 'waitlist:session:';
const WAITLIST_QUEUE_PREFIX = 'waitlist:queue:';
const WALLET_MONITOR_PREFIX = 'wallet:monitor:';
const WALLET_CHECK_INTERVAL = 30000; // Check every 30 seconds

// Store active intervals for wallet monitoring
const activeWalletIntervals: Map<string, NodeJS.Timeout> = new Map();

interface ActiveCallSession {
    waitlistId: string;
    eventId: string;
    userId: string;
    consultantId: string;
    pricePerMinute: number;
    startTime: Date;
    lastCheckedBalance: number;
    lastCheckedTime: Date;
}

// Interface for waitlist session data stored in Redis
interface WaitlistSessionData {
    waitlistId: string;
    eventId: string;
    userId: string;
    userName: string;
    requestType: 'chat' | 'audio' | 'video';
    requested_time: number; // in seconds
    pricePerMinute: number;
    startTime: string; // ISO string
    consultantId: string;
    consultantName: string;
}

/**
 * Start a waitlist session timer in Redis
 * When timer expires, automatically ends the session and accepts next user
 */
export async function startWaitlistTimer(
    waitlistId: string,
    eventId: string,
    requestedTime: number, // in seconds
    sessionData: WaitlistSessionData
): Promise<boolean> {
    try {
        const timerKey = `${WAITLIST_TIMER_PREFIX}${waitlistId}`;
        const sessionKey = `${WAITLIST_SESSION_PREFIX}${waitlistId}`;

        // Store session data in Redis (with TTL slightly longer than timer for cleanup)
        await redis.setex(
            sessionKey,
            requestedTime + 60, // Add 60 seconds buffer for cleanup
            JSON.stringify(sessionData)
        );

        // Register timer with callback for auto-end and auto-accept
        const success = await registerTimerWithCallback(
            timerKey,
            requestedTime,
            async () => {
                console.log(`⏰ Waitlist timer expired for: ${waitlistId}`);
                await handleTimerExpiration(waitlistId, eventId, sessionData);
            }
        );

        if (success) {
            console.log(`✅ Waitlist timer started: ${waitlistId} for ${requestedTime} seconds`);
            
            // Start wallet monitoring for this active call
            await startWalletMonitoring(waitlistId);
        }

        return success;
    } catch (error) {
        console.error(`❌ Failed to start waitlist timer for ${waitlistId}:`, error);
        return false;
    }
}

/**
 * Handle timer expiration - auto-end current session and auto-accept next user
 */
async function handleTimerExpiration(
    waitlistId: string,
    eventId: string,
    sessionData: WaitlistSessionData
): Promise<void> {
    try {
        console.log(`🔄 Handling timer expiration for waitlist: ${waitlistId}`);

        // 1. End the current waitlist entry
        const waitlistEntry = await Waitlist.findOne({
            _id: new ObjectId(waitlistId),
            eventId: eventId
        });

        if (waitlistEntry && waitlistEntry.status === 'accepted') {
            // Process wallet transactions before ending
            if (waitlistEntry.consultantId) {
                const WalletTransactionService = (await import('./walletTransactionService')).WalletTransactionService;
                
                // Calculate call duration
                const startTime = sessionData.startTime ? new Date(sessionData.startTime) : (waitlistEntry.acceptedAt || new Date());
                const endTime = new Date();
                const callDurationInSeconds = Math.max(0, Math.floor((endTime.getTime() - startTime.getTime()) / 1000));
                
                // Get price per minute from session data or waitlist entry
                const pricePerMinute = sessionData.pricePerMinute || waitlistEntry.pricePerMinute || 0;
                const platformFeeRate = 30; // Default 30% platform fee, can be configured
                
                // Calculate charges
                const charges = WalletTransactionService.calculateCallCharges(
                    callDurationInSeconds,
                    pricePerMinute,
                    platformFeeRate
                );

                // Process wallet transactions
                await WalletTransactionService.handleCallCompletion({
                    waitlistId: waitlistId,
                    userId: waitlistEntry.userId,
                    consultantId: waitlistEntry.consultantId,
                    callDurationInSeconds: callDurationInSeconds,
                    baseAmount: charges.baseAmount,
                    platformAmount: charges.platformAmount,
                    consultantAmount: charges.consultantAmount,
                    callEndedBy: 'system', // Auto-ended by timer
                    startTime: startTime,
                    endTime: endTime
                });
            }

            // Update waitlist entry status to 'ended'
            waitlistEntry.status = 'ended';
            waitlistEntry.endedAt = new Date();
            waitlistEntry.endedBy = 'system'; // Auto-ended by timer
            await waitlistEntry.save();

            // Stop wallet monitoring
            await stopWalletMonitoring(waitlistId);

            console.log(`✅ Auto-ended waitlist entry: ${waitlistId}`);

            // 2. Auto-accept next user in waitlist
            await autoAcceptNextUser(eventId, waitlistId);
        }

        // Clean up Redis keys
        const timerKey = `${WAITLIST_TIMER_PREFIX}${waitlistId}`;
        const sessionKey = `${WAITLIST_SESSION_PREFIX}${waitlistId}`;
        await Promise.all([
            redis.del(timerKey),
            redis.del(sessionKey)
        ]);

    } catch (error) {
        console.error(`❌ Error handling timer expiration for ${waitlistId}:`, error);
    }
}

/**
 * Auto-accept the next waiting user in the waitlist
 */
async function autoAcceptNextUser(eventId: string, endedWaitlistId: string): Promise<void> {
    try {
        console.log(`🔄 Auto-accepting next user for event: ${eventId}`);

        // Find next waiting user (oldest first)
        const nextWaitlistEntry = await Waitlist.findOne({
            eventId: eventId,
            status: 'waiting'
        }).sort({ createdAt: 1 }); // Oldest first

        if (!nextWaitlistEntry) {
            console.log(`ℹ️ No waiting users found for event: ${eventId}`);
            return;
        }

        console.log(`✅ Found next user to auto-accept: ${nextWaitlistEntry._id}`);

        // Get video event
        const videoEvent = await VideoEvent.findOne({ _id: new ObjectId(eventId) });
        if (!videoEvent) {
            console.error(`❌ Video event not found: ${eventId}`);
            return;
        }

        // Update waitlist entry status
        nextWaitlistEntry.status = 'accepted';
        nextWaitlistEntry.acceptedAt = new Date();
        nextWaitlistEntry.consultantId = videoEvent.created_by?.toString() || 'system';
        nextWaitlistEntry.consultantName = 'Auto-Accept System';
        await nextWaitlistEntry.save();

        // Generate token for the accepted user
        const isHost = false;
        const isModerator = false;
        const isViewer = nextWaitlistEntry.requestType === 'chat';
        const canVideo = nextWaitlistEntry.requestType === 'video';
        const canAudio = nextWaitlistEntry.requestType === 'audio' || nextWaitlistEntry.requestType === 'video';

        const token = await generateRoleBasedToken({
            identity: nextWaitlistEntry.userId,
            room: videoEvent.room_id,
            role: 'participant',
            joinType: nextWaitlistEntry.requestType as 'video' | 'audio' | 'chat' | 'viewer',
            metadata: {
                userId: nextWaitlistEntry.userId,
                userName: nextWaitlistEntry.userName,
                isHost: isHost,
                isModerator: isModerator,
                isViewer: isViewer,
                canVideo: canVideo,
                canAudio: canAudio,
                canChat: true,
                waitlistAccepted: true,
                autoAccepted: true, // Flag to indicate auto-acceptance
                originalRequestType: nextWaitlistEntry.requestType
            }
        });

        // Start timer for the newly accepted user
        if (nextWaitlistEntry.requested_time && nextWaitlistEntry.requested_time > 0) {
            const sessionData: WaitlistSessionData = {
                waitlistId: (nextWaitlistEntry._id as ObjectId).toString(),
                eventId: eventId,
                userId: nextWaitlistEntry.userId,
                userName: nextWaitlistEntry.userName,
                requestType: nextWaitlistEntry.requestType,
                requested_time: nextWaitlistEntry.requested_time,
                pricePerMinute: nextWaitlistEntry.pricePerMinute || 0,
                startTime: new Date().toISOString(),
                consultantId: videoEvent.created_by?.toString() || 'system',
                consultantName: 'Auto-Accept System'
            };

            await startWaitlistTimer(
                (nextWaitlistEntry._id as ObjectId).toString(),
                eventId,
                nextWaitlistEntry.requested_time,
                sessionData
            );
        }

        console.log(`✅ Auto-accepted next user: ${nextWaitlistEntry.userName} (${nextWaitlistEntry._id})`);

        // TODO: Emit socket event to notify consultant and user about auto-acceptance
        // This can be done via Socket.IO or LiveKit data channel

    } catch (error) {
        console.error(`❌ Error auto-accepting next user for event ${eventId}:`, error);
    }
}

/**
 * Extend waitlist timer (for recharges, bonuses, etc.)
 */
export async function extendWaitlistTimer(
    waitlistId: string,
    additionalTime: number // in seconds
): Promise<boolean> {
    try {
        const timerKey = `${WAITLIST_TIMER_PREFIX}${waitlistId}`;
        const sessionKey = `${WAITLIST_SESSION_PREFIX}${waitlistId}`;

        // Get current session data
        const sessionDataStr = await redis.get(sessionKey);
        if (!sessionDataStr) {
            console.error(`❌ Session data not found for waitlist: ${waitlistId}`);
            return false;
        }

        const sessionData: WaitlistSessionData = JSON.parse(sessionDataStr);

        // Extend timer
        const extended = await extendTimer(timerKey, additionalTime);
        if (extended) {
            // Update session data with new requested_time
            sessionData.requested_time += additionalTime;
            const currentTTL = await redis.ttl(sessionKey);
            await redis.setex(sessionKey, currentTTL + additionalTime, JSON.stringify(sessionData));

            // Update waitlist entry in database
            const waitlistEntry = await Waitlist.findOne({ _id: new ObjectId(waitlistId) });
            if (waitlistEntry) {
                waitlistEntry.requested_time = sessionData.requested_time;
                await waitlistEntry.save();
            }

            console.log(`✅ Extended waitlist timer: ${waitlistId} by ${additionalTime} seconds`);
        }

        return extended;
    } catch (error) {
        console.error(`❌ Failed to extend waitlist timer for ${waitlistId}:`, error);
        return false;
    }
}

/**
 * Cancel waitlist timer (when session ends manually)
 */
export async function cancelWaitlistTimer(waitlistId: string): Promise<boolean> {
    try {
        const timerKey = `${WAITLIST_TIMER_PREFIX}${waitlistId}`;
        const sessionKey = `${WAITLIST_SESSION_PREFIX}${waitlistId}`;

        const cancelled = await cancelTimer(timerKey);
        await redis.del(sessionKey);

        // Stop wallet monitoring
        await stopWalletMonitoring(waitlistId);

        if (cancelled) {
            console.log(`✅ Cancelled waitlist timer: ${waitlistId}`);
        }

        return cancelled;
    } catch (error) {
        console.error(`❌ Failed to cancel waitlist timer for ${waitlistId}:`, error);
        return false;
    }
}

/**
 * Get remaining time for a waitlist session
 */
export async function getWaitlistRemainingTime(waitlistId: string): Promise<number> {
    try {
        const timerKey = `${WAITLIST_TIMER_PREFIX}${waitlistId}`;
        return await getRemainingTime(timerKey);
    } catch (error) {
        console.error(`❌ Failed to get remaining time for waitlist ${waitlistId}:`, error);
        return -1;
    }
}

/**
 * Get waitlist session data from Redis
 */
export async function getWaitlistSessionData(waitlistId: string): Promise<WaitlistSessionData | null> {
    try {
        const sessionKey = `${WAITLIST_SESSION_PREFIX}${waitlistId}`;
        const sessionDataStr = await redis.get(sessionKey);

        if (!sessionDataStr) {
            return null;
        }

        return JSON.parse(sessionDataStr) as WaitlistSessionData;
    } catch (error) {
        console.error(`❌ Failed to get session data for waitlist ${waitlistId}:`, error);
        return null;
    }
}

/**
 * Update waitlist timer (recalculate from wallet)
 */
export async function updateWaitlistTimer(
    waitlistId: string,
    newRequestedTime: number
): Promise<boolean> {
    try {
        const timerKey = `${WAITLIST_TIMER_PREFIX}${waitlistId}`;
        const sessionKey = `${WAITLIST_SESSION_PREFIX}${waitlistId}`;

        // Get current session data
        const sessionDataStr = await redis.get(sessionKey);
        if (!sessionDataStr) {
            console.error(`❌ Session data not found for waitlist: ${waitlistId}`);
            return false;
        }

        const sessionData: WaitlistSessionData = JSON.parse(sessionDataStr);
        const currentRemaining = await getRemainingTime(timerKey);

        if (currentRemaining <= 0) {
            console.error(`❌ Timer already expired for waitlist: ${waitlistId}`);
            return false;
        }

        // Calculate elapsed time
        const elapsedTime = sessionData.requested_time - currentRemaining;
        const newTotalTime = elapsedTime + newRequestedTime;

        // Cancel old timer and start new one
        await cancelTimer(timerKey);
        
        // Update session data
        sessionData.requested_time = newTotalTime;
        await redis.setex(sessionKey, newTotalTime + 60, JSON.stringify(sessionData));

        // Start new timer with remaining time
        await registerTimerWithCallback(
            timerKey,
            newRequestedTime,
            async () => {
                await handleTimerExpiration(waitlistId, sessionData.eventId, sessionData);
            }
        );

        // Update waitlist entry in database
        const waitlistEntry = await Waitlist.findOne({ _id: new ObjectId(waitlistId) });
        if (waitlistEntry) {
            waitlistEntry.requested_time = newTotalTime;
            await waitlistEntry.save();
        }

        console.log(`✅ Updated waitlist timer: ${waitlistId} to ${newRequestedTime} seconds`);
        return true;
    } catch (error) {
        console.error(`❌ Failed to update waitlist timer for ${waitlistId}:`, error);
        return false;
    }
}

/**
 * Start monitoring wallet balance for an active call
 */
export async function startWalletMonitoring(waitlistId: string): Promise<boolean> {
    try {
        const waitlistEntry = await Waitlist.findOne({ _id: new ObjectId(waitlistId) });
        if (!waitlistEntry || waitlistEntry.status !== 'accepted') {
            return false;
        }

        const sessionData = await getWaitlistSessionData(waitlistId);
        if (!sessionData) {
            console.error(`❌ Session data not found for wallet monitoring: ${waitlistId}`);
            return false;
        }

        // Get user's current wallet balance
        const user = await User.findOne({ _id: new ObjectId(waitlistEntry.userId) });
        const currentBalance = parseFloat((user as any)?.wallet) || 0;

        const activeSession: ActiveCallSession = {
            waitlistId: waitlistId,
            eventId: waitlistEntry.eventId,
            userId: waitlistEntry.userId,
            consultantId: waitlistEntry.consultantId || '',
            pricePerMinute: waitlistEntry.pricePerMinute || 0,
            startTime: waitlistEntry.acceptedAt || new Date(),
            lastCheckedBalance: currentBalance,
            lastCheckedTime: new Date()
        };

        // Store active session in Redis
        const monitorKey = `${WALLET_MONITOR_PREFIX}${waitlistId}`;
        await redis.setex(
            monitorKey,
            3600, // 1 hour TTL
            JSON.stringify(activeSession)
        );

        // Start periodic check
        await scheduleWalletCheck(waitlistId);

        console.log(`✅ Started wallet monitoring for waitlist: ${waitlistId}`);
        return true;
    } catch (error) {
        console.error(`❌ Failed to start wallet monitoring for ${waitlistId}:`, error);
        return false;
    }
}

/**
 * Stop monitoring wallet balance for a call
 */
export async function stopWalletMonitoring(waitlistId: string): Promise<void> {
    try {
        const monitorKey = `${WALLET_MONITOR_PREFIX}${waitlistId}`;
        await redis.del(monitorKey);
        
        // Clear interval if exists
        if (activeWalletIntervals.has(waitlistId)) {
            clearInterval(activeWalletIntervals.get(waitlistId)!);
            activeWalletIntervals.delete(waitlistId);
        }
        
        console.log(`✅ Stopped wallet monitoring for waitlist: ${waitlistId}`);
    } catch (error) {
        console.error(`❌ Failed to stop wallet monitoring for ${waitlistId}:`, error);
    }
}

/**
 * Check wallet balance and handle insufficient balance or recharge
 */
export async function checkWalletBalance(waitlistId: string): Promise<{ sufficient: boolean; shouldEnd: boolean; canExtend: boolean; newTime?: number }> {
    try {
        const monitorKey = `${WALLET_MONITOR_PREFIX}${waitlistId}`;
        const sessionDataStr = await redis.get(monitorKey);
        
        if (!sessionDataStr) {
            return { sufficient: true, shouldEnd: false, canExtend: false };
        }

        const activeSession: ActiveCallSession = JSON.parse(sessionDataStr);
        
        // Get current user wallet balance
        const user = await User.findOne({ _id: new ObjectId(activeSession.userId) });
        const currentBalance = parseFloat((user as any)?.wallet) || 0;
        
        // Get remaining time from timer
        const timerKey = `${WAITLIST_TIMER_PREFIX}${waitlistId}`;
        const remainingTime = await redis.ttl(timerKey);
        
        if (remainingTime <= 0) {
            // Timer already expired, no need to check
            return { sufficient: true, shouldEnd: false, canExtend: false };
        }

        // Calculate cost for remaining time (in minutes)
        const remainingMinutes = remainingTime / 60;
        const costForRemainingTime = remainingMinutes * activeSession.pricePerMinute;

        // Check if balance is sufficient for remaining time
        const isSufficient = currentBalance >= costForRemainingTime;

        // Check if user recharged (balance increased)
        const balanceIncreased = currentBalance > activeSession.lastCheckedBalance;
        const rechargeAmount = currentBalance - activeSession.lastCheckedBalance;

        let shouldEnd = false;
        let canExtend = false;
        let newTime: number | undefined;

        if (!isSufficient) {
            // Insufficient balance - check if we can continue for a bit more
            // If balance is less than 1 minute cost, end immediately
            const oneMinuteCost = activeSession.pricePerMinute;
            if (currentBalance < oneMinuteCost) {
                shouldEnd = true;
                console.log(`⚠️ Insufficient balance for waitlist ${waitlistId}. Ending call. Balance: ${currentBalance}, Required: ${oneMinuteCost}`);
            } else {
                // Calculate how much time we can afford
                const affordableMinutes = currentBalance / activeSession.pricePerMinute;
                const affordableSeconds = Math.floor(affordableMinutes * 60);
                
                // Update timer to match affordable time
                if (affordableSeconds < remainingTime) {
                    await updateWaitlistTimer(waitlistId, affordableSeconds);
                    console.log(`⚠️ Reduced timer for waitlist ${waitlistId} to ${affordableSeconds} seconds due to low balance`);
                }
            }
        } else if (balanceIncreased && rechargeAmount > 0) {
            // User recharged - extend call based on new balance
            const additionalMinutes = rechargeAmount / activeSession.pricePerMinute;
            const additionalSeconds = Math.floor(additionalMinutes * 60);
            
            if (additionalSeconds > 0) {
                canExtend = true;
                newTime = additionalSeconds;
                await extendWaitlistTimer(waitlistId, additionalSeconds);
                console.log(`💰 User recharged for waitlist ${waitlistId}. Extended by ${additionalSeconds} seconds (${additionalMinutes.toFixed(2)} minutes)`);
            }
        }

        // Update last checked balance
        activeSession.lastCheckedBalance = currentBalance;
        activeSession.lastCheckedTime = new Date();
        await redis.setex(monitorKey, 3600, JSON.stringify(activeSession));

        return {
            sufficient: isSufficient,
            shouldEnd,
            canExtend,
            newTime
        };
    } catch (error) {
        console.error(`❌ Error checking wallet balance for ${waitlistId}:`, error);
        return { sufficient: true, shouldEnd: false, canExtend: false };
    }
}

/**
 * Schedule periodic wallet balance check
 */
async function scheduleWalletCheck(waitlistId: string): Promise<void> {
    try {
        // Clear any existing interval for this waitlist
        if (activeWalletIntervals.has(waitlistId)) {
            clearInterval(activeWalletIntervals.get(waitlistId)!);
            activeWalletIntervals.delete(waitlistId);
        }

        // Set up interval check
        const checkInterval = setInterval(async () => {
            try {
                const monitorKey = `${WALLET_MONITOR_PREFIX}${waitlistId}`;
                const exists = await redis.exists(monitorKey);
                
                if (!exists) {
                    // Monitoring stopped, clear interval
                    if (activeWalletIntervals.has(waitlistId)) {
                        clearInterval(activeWalletIntervals.get(waitlistId)!);
                        activeWalletIntervals.delete(waitlistId);
                    }
                    return;
                }

                const result = await checkWalletBalance(waitlistId);
                
                if (result.shouldEnd) {
                    // End the call due to insufficient balance
                    await endCallDueToInsufficientBalance(waitlistId);
                    if (activeWalletIntervals.has(waitlistId)) {
                        clearInterval(activeWalletIntervals.get(waitlistId)!);
                        activeWalletIntervals.delete(waitlistId);
                    }
                }
            } catch (error) {
                console.error(`❌ Error in wallet check interval for ${waitlistId}:`, error);
            }
        }, WALLET_CHECK_INTERVAL);

        // Store interval reference
        activeWalletIntervals.set(waitlistId, checkInterval);
    } catch (error) {
        console.error(`❌ Failed to schedule wallet check for ${waitlistId}:`, error);
    }
}

/**
 * Handle wallet update event (when user recharges)
 */
export async function handleWalletUpdate(userId: string, newBalance: number): Promise<void> {
    try {
        // Find all active calls for this user
        const activeWaitlists = await Waitlist.find({
            userId: userId,
            status: 'accepted'
        });

        for (const waitlist of activeWaitlists) {
            const waitlistId = String(waitlist._id);
            const monitorKey = `${WALLET_MONITOR_PREFIX}${waitlistId}`;
            const exists = await redis.exists(monitorKey);
            
            if (exists) {
                // Check balance and extend if possible
                const result = await checkWalletBalance(waitlistId);
                
                if (result.canExtend && result.newTime) {
                    console.log(`💰 Extended call for user ${userId} by ${result.newTime} seconds after recharge`);
                }
            }
        }
    } catch (error) {
        console.error(`❌ Error handling wallet update for user ${userId}:`, error);
    }
}

/**
 * End call due to insufficient balance
 */
async function endCallDueToInsufficientBalance(waitlistId: string): Promise<void> {
    try {
        console.log(`🛑 Ending call due to insufficient balance: ${waitlistId}`);
        
        const waitlistEntry = await Waitlist.findOne({ _id: new ObjectId(waitlistId) });
        if (!waitlistEntry || waitlistEntry.status !== 'accepted') {
            return;
        }

        // Get session data
        const sessionData = await getWaitlistSessionData(waitlistId);
        if (!sessionData) {
            return;
        }

        // Calculate charges for call duration so far
        const startTime = sessionData.startTime ? new Date(sessionData.startTime) : (waitlistEntry.acceptedAt || new Date());
        const endTime = new Date();
        const callDurationInSeconds = Math.max(0, Math.floor((endTime.getTime() - startTime.getTime()) / 1000));
        
        const pricePerMinute = waitlistEntry.pricePerMinute || 0;
        const platformFeeRate = 30;
        
        const charges = WalletTransactionService.calculateCallCharges(
            callDurationInSeconds,
            pricePerMinute,
            platformFeeRate
        );

        // Process wallet transactions
        await WalletTransactionService.handleCallCompletion({
            waitlistId: waitlistId,
            userId: waitlistEntry.userId,
            consultantId: waitlistEntry.consultantId || '',
            callDurationInSeconds: callDurationInSeconds,
            baseAmount: charges.baseAmount,
            platformAmount: charges.platformAmount,
            consultantAmount: charges.consultantAmount,
            callEndedBy: 'system_insufficient_balance',
            startTime: startTime,
            endTime: endTime
        });

        // Update waitlist status
        waitlistEntry.status = 'ended';
        waitlistEntry.endedAt = endTime;
        waitlistEntry.endedBy = 'system_insufficient_balance';
        await waitlistEntry.save();

        // Cancel timer
        await cancelWaitlistTimer(waitlistId);

        console.log(`✅ Call ended due to insufficient balance: ${waitlistId}`);
    } catch (error) {
        console.error(`❌ Error ending call due to insufficient balance for ${waitlistId}:`, error);
    }
}

/**
 * Recalculate and update timer based on current wallet balance
 */
export async function recalculateTimerFromWallet(waitlistId: string): Promise<{ success: boolean; newTime?: number; message?: string }> {
    try {
        const waitlistEntry = await Waitlist.findOne({ _id: new ObjectId(waitlistId) });
        if (!waitlistEntry || waitlistEntry.status !== 'accepted') {
            return { success: false, message: 'Waitlist not found or not accepted' };
        }

        // Get user's current wallet balance
        const user = await User.findOne({ _id: new ObjectId(waitlistEntry.userId) });
        const currentBalance = parseFloat((user as any)?.wallet) || 0;
        
        // Get price per minute
        const pricePerMinute = waitlistEntry.pricePerMinute || 0;
        
        if (pricePerMinute <= 0) {
            return { success: false, message: 'Invalid price per minute' };
        }

        // Calculate affordable time from wallet balance
        const affordableMinutes = currentBalance / pricePerMinute;
        const affordableSeconds = Math.floor(affordableMinutes * 60);

        if (affordableSeconds <= 0) {
            return { success: false, message: 'Insufficient balance for any call time' };
        }

        // Get current elapsed time
        const sessionData = await getWaitlistSessionData(waitlistId);
        if (!sessionData) {
            return { success: false, message: 'Session data not found' };
        }

        const startTime = sessionData.startTime ? new Date(sessionData.startTime) : (waitlistEntry.acceptedAt || new Date());
        const currentTime = new Date();
        const elapsedSeconds = Math.floor((currentTime.getTime() - startTime.getTime()) / 1000);
        
        // Calculate remaining time needed
        const timerKey = `${WAITLIST_TIMER_PREFIX}${waitlistId}`;
        const currentRemaining = await redis.ttl(timerKey);
        
        // Total time should be elapsed + remaining
        const totalTimeNeeded = elapsedSeconds + (currentRemaining > 0 ? currentRemaining : 0);
        
        // If affordable time is less than needed, update timer
        if (affordableSeconds < totalTimeNeeded) {
            const newRemainingTime = Math.max(0, affordableSeconds - elapsedSeconds);
            if (newRemainingTime > 0) {
                await updateWaitlistTimer(waitlistId, newRemainingTime);
                return { success: true, newTime: newRemainingTime };
            } else {
                // Not enough balance, end call
                await endCallDueToInsufficientBalance(waitlistId);
                return { success: false, message: 'Insufficient balance, call ended' };
            }
        } else {
            // Can extend if there's more balance
            const additionalTime = affordableSeconds - totalTimeNeeded;
            if (additionalTime > 0) {
                await extendWaitlistTimer(waitlistId, additionalTime);
                return { success: true, newTime: additionalTime };
            }
        }

        return { success: true };
    } catch (error: any) {
        console.error(`❌ Error recalculating timer from wallet for ${waitlistId}:`, error);
        return { success: false, message: error?.message || 'Failed to recalculate timer' };
    }
}

