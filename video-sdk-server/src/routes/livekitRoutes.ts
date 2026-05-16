import { Router } from 'express';
import LiveKitWebhookController from '../controllers/LiveKitWebhookController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Webhook route (no authentication required for LiveKit webhooks)
router.post('/webhooks/livekit', LiveKitWebhookController.handleWebhook);

// API routes (authentication required)
router.use(authenticate);

// Data channel message processing
router.post('/data-channel', LiveKitWebhookController.handleDataChannelMessage);

// Message history and pinned messages
router.get('/:roomName/messages', LiveKitWebhookController.getMessageHistory);
router.get('/:roomName/pinned', LiveKitWebhookController.getPinnedMessages);

export default router;
