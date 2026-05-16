import { Router } from 'express';
import { StreamControlController } from '../controllers/StreamControlController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Stream Control routes
router.post('/:sessionId/mute', StreamControlController.toggleMainStreamMute);
router.post('/:sessionId/share-private-call', StreamControlController.sharePrivateCallToMainStream);
router.post('/:sessionId/stop-sharing-private-call', StreamControlController.stopSharingPrivateCall);
router.post('/:sessionId/set-active-private-call', StreamControlController.setActivePrivateCall);
router.post('/:sessionId/clear-active-private-call', StreamControlController.clearActivePrivateCall);
router.get('/:sessionId/state', StreamControlController.getStreamControlState);

export default router;
