import axiosInstance from "../../utils/axios";

export const updateSessionStatus = async (data) => {
    try {
        return await axiosInstance.put('/cons/availability/sessions-status', data);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}
export const updateBoostStatus = async (data) => {
    try {
        return await axiosInstance.put('/cons/availability/boost-status', data);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}

export const updateAvailabilityTimeSlots = async (data) => {
    try {
        return await axiosInstance.put('/cons/availability/time-slots', data);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}


export const updateDeviceInfo = async (data) => {
    try {
        return await axiosInstance.put('/cons/seed/device', data);
    } catch (error) {
        console.log("error=======>", error);
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export const consultantInit = async (cb) => {
    try {
        const data = await axiosInstance.get('/cons/session/init');
        cb(data);
    } catch (error) {
        cb({
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        })
    }
}

export const callsStatus = async (data) => {
    try {
        return await axiosInstance.post('/cons/session/call_status', data);
    } catch (error) {
        console.log("error in callsStatus", error);
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}

export const testNotification = async () => {
    try {
        return await axiosInstance.get('/test-notification');
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}
export default {
    updateSessionStatus,
    updateBoostStatus,
    updateAvailabilityTimeSlots,
    updateDeviceInfo,
    callsStatus,
    consultantInit,
    testNotification
}
