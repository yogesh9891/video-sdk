import axiosInstance from "../../utils/axios";

// Keep for rollback reference
export const generateAgoraToken1to1 = async (body) => {
    try {
        return await axiosInstance.post('/cons/session/generate_token_1to1', body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

// New LiveKit token generation
export const generateLiveKitToken = async (body) => {
    try {
        return await axiosInstance.post('/cons/session/generate_token_1to1', body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}

export const createLiveEvent = async (body) => {
    try {
        return await axiosInstance.post('/cons/session/create_live_event', body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export const getLiveEvent = async (body) => {
    try {
        return await axiosInstance.post('/cons/session/get_live_event', body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export const closeLiveEvent = async (body) => {
    try {
        return await axiosInstance.post('/cons/session/close_live_event', body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export default {
    generateAgoraToken1to1,
    generateLiveKitToken,
    createLiveEvent,
    getLiveEvent,
    closeLiveEvent
}
