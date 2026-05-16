import { api } from "./api-wrapper";

export const login = async (data) => {
    const response = await api.post('/auth/send-otp', data);
    return response;
}

export const checkConsultationStatusWithThisDevice = async (data) => {
    return await api.post('/auth/check-consultation-status-with-this-device', data);
}

export const register = async (data) => {
    return await api.post('/auth/user/register', data);
}

export const verifyOtp = async (data) => {
    const response = await api.post('/auth/user/verify-otp', data);
    console.log("login response==>", response);
    return response;
}

export const verifyToken = async () => {
    return await api.get('/auth/verify');
}

export const resendOtp = async (data) => {
    return await api.post('/auth/resend_otp', data);
}

const SocialLogin = async (data) => {
    return await api.post('/auth/social-login', data);
}

export default {
    login,
    verifyOtp,
    verifyToken,
    register,
    resendOtp,
    SocialLogin,
    checkConsultationStatusWithThisDevice
}
