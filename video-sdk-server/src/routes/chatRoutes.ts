import { Router } from 'express';
import ChatController from '../controllers/ChatController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Chat message routes
router.get('/:roomId/messages', ChatController.getMessageHistory);
router.post('/:roomId/message', ChatController.sendMessage);
router.delete('/:roomId/message/:messageId', ChatController.deleteMessage);

// Pinned message routes
router.get('/:roomId/pinned', ChatController.getPinnedMessages);
router.post('/:roomId/pin/:messageId', ChatController.pinMessage);
router.delete('/:roomId/pin/:messageId', ChatController.unpinMessage);

export default router;