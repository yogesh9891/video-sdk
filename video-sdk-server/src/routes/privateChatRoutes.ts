import { Router } from 'express';
import { PrivateChatController } from '../controllers/PrivateChatController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Private Chat routes
router.post('/request', PrivateChatController.requestPrivateChat);
router.post('/:chatId/accept', PrivateChatController.acceptPrivateChat);
router.post('/:chatId/message', PrivateChatController.sendMessage);
router.get('/:chatId/messages', PrivateChatController.getMessages);
router.post('/:chatId/end', PrivateChatController.endPrivateChat);
router.get('/session/:sessionId', PrivateChatController.getSessionPrivateChats);

export default router;
