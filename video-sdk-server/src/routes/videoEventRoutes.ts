import { Router } from 'express';
import VideoEventController from '../controllers/VideoEventController';
import { authenticate } from '../middleware/auth';
import ChatController from '../controllers/ChatController';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticate);


// Video Event routes
router.post('/', VideoEventController.createVideoEvent);
router.get('/', VideoEventController.getVideoEvents);
router.get('/live/current', VideoEventController.getCurrentLiveEvent);
router.get('/:eventId', VideoEventController.getVideoEvent);
router.put('/:eventId', VideoEventController.updateVideoEvent);
router.post('/:eventId/close', VideoEventController.closeVideoEvent);
router.post('/:eventId/duplicate', VideoEventController.duplicateVideoEvent);
router.delete('/:eventId', VideoEventController.deleteVideoEvent);  

// Participant management
router.get('/:eventId/participants', VideoEventController.getEventParticipants);
router.post('/:eventId/participants/:userId', VideoEventController.modifyParticipant);
router.get('/:eventId/blocked-users', VideoEventController.getBlockedUsers);
router.post('/:eventId/blocked-users/:userId', VideoEventController.blockUser);
router.delete('/:eventId/blocked-users/:userId', VideoEventController.unblockUser);
router.post('/:eventId/like', VideoEventController.likeEvent);

// Waitlist management
router.get('/:eventId/waitlist', VideoEventController.getEventWaitlist);
router.get('/:eventId/waitlist/type/:requestType', VideoEventController.getWaitlistByType);
router.post('/:eventId/waitlist/join', VideoEventController.joinWaitlist);
router.post('/:eventId/waitlist/accept-type', VideoEventController.bulkAcceptByType);
router.post('/:eventId/waitlist/:waitlistId/accept', VideoEventController.acceptWaitlistEntry);
router.post('/:eventId/waitlist/:waitlistId/reject', VideoEventController.rejectWaitlistEntry);
router.delete('/:eventId/waitlist/:waitlistId', VideoEventController.removeFromWaitlist);
router.put('/:eventId/waitlist/:waitlistId/update-time', VideoEventController.updateRequestedTime);
router.get('/:eventId/waitlist/:waitlistId/remaining-time', VideoEventController.getWaitlistRemainingTime);
router.post('/:eventId/token', VideoEventController.generateEventToken);
//end waitlist  
router.post('/:eventId/waitlist/end/:waitlistId', VideoEventController.endWaitlist);
// host token
router.post('/:eventId/host/token', VideoEventController.generateHostToken);

// User participation
router.post('/:eventId/join', VideoEventController.joinVideoEvent);
router.post('/:eventId/join-viewer', VideoEventController.joinAsViewer);
router.post('/:eventId/leave', VideoEventController.leaveVideoEvent);
router.get('/:eventId/access', VideoEventController.checkEventAccess);
router.get('/user/events', VideoEventController.getUserVideoEvents);

// Reconnection handling
router.post('/:eventId/consultant/disconnect', VideoEventController.handleConsultantDisconnection);
router.post('/:eventId/consultant/reconnect', VideoEventController.handleConsultantReconnection);
router.get('/:eventId/consultant/status', VideoEventController.getConsultantConnectionStatus);
router.post('/:eventId/user/reconnect', VideoEventController.handleUserReconnection);


router.get('/:eventId/messages', ChatController.getMessageHistory);
router.post('/:eventId/message', ChatController.sendMessage);
router.delete('/:eventId/message/:messageId', ChatController.deleteMessage);
router.post('/:eventId/pin/:messageId', ChatController.pinMessage);
router.delete('/:eventId/pin/:messageId', ChatController.unpinMessage);

// Wallet management
router.post('/wallet/update', VideoEventController.handleWalletUpdate);

// waitlist messages user wishes to send to the waitlist
// 
export default router;
