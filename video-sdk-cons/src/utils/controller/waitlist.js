import axiosInstance from "../../utils/axios";

export const history = async (query) => {
    try {
        return await axiosInstance.get('/cons/session/waitlist_history', { params: query });
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export const activeWaitlist = async (body) => {
    try {
        return await axiosInstance.get('/cons/session/active_waitlist');
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export const block = async (body) => {
    try {
        return await axiosInstance.post(`/cons/session/block_waitlist`, body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export const refund = async (body) => {
    try {
        return await axiosInstance.post(`/cons/session/refund_waitlist_request`, body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export const refundImmediate = async (body) => {
    try {
        return await axiosInstance.post(`/cons/session/refund_waitlist_immediate`, body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export const notifyUserToConnect = async (body) => {
    try {
        return await axiosInstance.post(`/cons/session/notify_user_to_connect`, body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}

export const takeOfflineSession = async (body) => {
    try {
        return await axiosInstance.post(`/cons/session/take_offline_session`, body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}

export default {
    history: history,
    activeWaitlist,
    block: block,
    refund: refund,
    takeOfflineSession: takeOfflineSession,
    refundImmediate,
    notifyUserToConnect
}
