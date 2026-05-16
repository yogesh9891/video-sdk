import axiosInstance from "../../utils/axios";

export const login = async (data) => {
    try {
        const { data: response } = await axiosInstance.post('/auth/send-otp', data);
        return response;
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export const socialLogin = async (data) => {
    try {
        const { data: response } = await axiosInstance.post('/auth/social-login', data);
        return response;
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export const resendOtp = async (data) => {
    try {
        const response = await axiosInstance.post('/auth/resend_otp', data);
        return response;
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
};

export const getUser = async (cb) => {
    try {
        const response = await axiosInstance.get(ROUTES.auth.getUser);
        if (cb) {
            cb(response);
            return;
        }
        return {
            success: true,
            data: response
        };
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };

    }
}

export const verifyOtp = async (data) => {
    try {
        const response = await axiosInstance.post('/auth/cons/verify-otp', data);
        return response;
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
}

export const verifyToken = async () => {
    try {
        const response = await axiosInstance.get('/auth/verify');
        return response;
    } catch (error) {
        return {
            success: false,
            message: error?.message || 'Request failed',
            data: {}
        };
    }
};

export default {
    login,
    socialLogin,
    getUser,
    verifyOtp,
    verifyToken,
    resendOtp
}
