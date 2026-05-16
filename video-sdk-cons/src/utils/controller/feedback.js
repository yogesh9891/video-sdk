import axiosInstance from "../../utils/axios";

export const all = async (body) => {
    try {
        return await axiosInstance.get('/cons/feedback/all');
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}


export const submitFlag = async (body) => {
    try {
        return await axiosInstance.post('/cons/feedback/submit-flag', body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}


export const submitReply = async (body) => {
    try {
        return await axiosInstance.post('/cons/feedback/submit-reply', body);
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export default {
    all: all,
    submitFlag: submitFlag,
    submitReply: submitReply
}
