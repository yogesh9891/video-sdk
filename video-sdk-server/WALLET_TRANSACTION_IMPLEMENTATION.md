# Wallet Transaction Implementation

## Overview
This implementation adds wallet deduction and credit functionality when waitlist calls end (manually or automatically). The system deducts coins from the user's wallet and credits the consultant's wallet based on call duration and pricing.

## Files Created/Modified

### 1. New Model: `src/models/WalletTransaction.ts`
- Mongoose model for wallet transactions
- Matches the schema from `new-app-server` for consistency
- Stores transaction history with metadata

### 2. New Service: `src/services/walletTransactionService.ts`
- `createWalletTransaction()` - Creates transaction records
- `updateUserWallet()` - Deducts/adds coins to user wallet
- `updateConsultantWallet()` - Credits/deducts coins to consultant wallet
- `handleCallCompletion()` - Main function that processes wallet transactions when calls end
- `calculateCallCharges()` - Calculates base amount, platform fee, and consultant amount

### 3. Modified: `src/controllers/VideoEventController.ts`
- Updated `endWaitlist()` method to:
  - Calculate call duration from start time to end time
  - Calculate charges based on duration and price per minute
  - Process wallet transactions before ending the waitlist

### 4. Modified: `src/services/waitlistTimerService.ts`
- Updated `handleTimerExpiration()` to:
  - Process wallet transactions when timer expires (auto-end)
  - Calculate charges for automatically ended calls

## How It Works

### When a Call Ends (Manual or Automatic)

1. **Calculate Call Duration**
   - Gets start time from Redis session data or `acceptedAt` timestamp
   - Calculates duration in seconds

2. **Calculate Charges**
   - Base Amount = (Duration in minutes) × (Price per minute)
   - Platform Amount = Base Amount × (Platform Fee Rate / 100)
   - Consultant Amount = Base Amount - Platform Amount
   - Default platform fee: 30% (configurable)

3. **Deduct from User Wallet**
   - Checks user's current wallet balance
   - Deducts only available amount (prevents negative balance)
   - Creates transaction record with type `1` (deduct)
   - Transaction for: `'live'`

4. **Credit Consultant Wallet**
   - Adds consultant amount to consultant's wallet
   - Creates transaction record with type `0` (add)
   - Transaction for: `'live'`

5. **Update Waitlist Entry**
   - Updates status to `'ended'`
   - Stores completion data in metadata

## Transaction Records

All transactions are stored in the `wallet_transactions` collection with:
- `userId` / `consultantId` - Who the transaction is for
- `userType` - 'user' or 'cons'
- `transactionFor` - 'live' (for live stream consultations)
- `coins` - Amount of coins
- `transactionType` - 0 (add) or 1 (deduct)
- `meta` - Additional metadata (sessionId, callDuration, etc.)

## Database Compatibility

Both `video-sdk-backend` and `new-app-server` use the same MongoDB database, so:
- Transaction records are accessible from both services
- Wallet balances are shared
- Consistent transaction history

## Configuration

Platform fee rate is currently hardcoded to 30% but can be made configurable:
```typescript
const platformFeeRate = 30; // Can be moved to config or consultant settings
```

## Error Handling

- If user has insufficient balance, only available amount is deducted
- All errors are logged but don't prevent waitlist from ending
- Transaction records are created even if wallet update fails (for audit)

## Wallet Monitoring & Auto-End/Extend Feature

### Overview
The system now monitors user wallet balance during active calls and:
- **Auto-ends calls** when balance becomes insufficient
- **Extends calls** when user recharges wallet during an active call

### How It Works

1. **When Call Starts (Waitlist Accepted)**
   - Wallet monitoring starts automatically
   - Checks balance every 30 seconds
   - Calculates if balance is sufficient for remaining call time

2. **During Active Call**
   - Periodic checks (every 30 seconds) verify balance
   - If balance < 1 minute cost: Call ends immediately
   - If balance < remaining time cost: Timer reduced to affordable time
   - If balance sufficient: Call continues normally

3. **When User Recharges**
   - Call `POST /api/video-events/wallet/update` with `{ userId, newBalance }`
   - System detects balance increase
   - Calculates additional time from recharge amount
   - Extends call timer automatically

### Integration with new-app-server

When wallet is updated in `new-app-server`, call the video-sdk-backend endpoint:

```javascript
// In new-app-server/utils/classes/user.js - updateUserWallet function
// After wallet is updated, add:

const axios = require('axios');
const VIDEO_SDK_BACKEND_URL = process.env.VIDEO_SDK_BACKEND_URL || 'http://localhost:3001';

// After wallet update succeeds:
try {
    await axios.post(`${VIDEO_SDK_BACKEND_URL}/api/video-events/wallet/update`, {
        userId: userId,
        newBalance: remainingAmount
    }, {
        headers: {
            'Authorization': `Bearer ${process.env.VIDEO_SDK_API_KEY}` // If using API key auth
        }
    });
    console.log('✅ Notified video-sdk-backend of wallet update');
} catch (error) {
    console.error('⚠️ Failed to notify video-sdk-backend:', error.message);
    // Don't fail the wallet update if notification fails
}
```

### API Endpoints

**POST `/api/video-events/wallet/update`**
- Body: `{ userId: string, newBalance: number }`
- Purpose: Notify system when user wallet is updated (recharge)
- Response: `{ success: boolean, data: { activeCalls: [...] } }`

### Monitoring Behavior

- **Check Interval**: Every 30 seconds
- **Minimum Balance Check**: If balance < 1 minute cost, call ends
- **Partial Balance**: Timer adjusted to affordable time
- **Recharge Detection**: Automatically extends when balance increases

## Testing Considerations

1. Test with sufficient wallet balance
2. Test with insufficient wallet balance (partial deduction)
3. Test with zero wallet balance
4. Test automatic timer expiration
5. Test manual call end
6. Test wallet recharge during active call (should extend)
7. Test insufficient balance during call (should auto-end)
8. Verify transaction records are created correctly
9. Verify wallet balances are updated correctly
10. Verify call extension when wallet is recharged

