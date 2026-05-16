import express from "express";
import videoEventRoutes from "./videoEventRoutes";
import livekitRoutes from "./livekitRoutes";

const router = express.Router();

// Health check
router.get('/', (req: any, res: any) => {
    res.send('Video SDK API is running');
});

// API routes
router.use('/video-events', videoEventRoutes);
router.use('/livekit', livekitRoutes);

export default router;
