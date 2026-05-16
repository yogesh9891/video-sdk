import { api } from "./api-wrapper";

export const consultantList = async () => {
    return await api.get('/user/cons/get-list');
}

export const consultantDetails = async (_id) => {
    const response = await api.get(`/user/cons/get-single?id=${_id}`);
    if (!response.success) {
        console.log('error -> ', JSON.stringify(response, null, 2));
    }
    return response;
}

export const availableCoupon = async () => {
    const response = await api.get(`/user/cons/available-coupon`);
    if (!response.success) {
        console.log('error -> ', JSON.stringify(response, null, 2));
    }
    return response;
}

export const relationConsAction = async (data) => {
    return await api.put(`/user/cons/relation-action`, data);
}

export const submitFeedback = async (data) => {
    return await api.post(`/user/cons/feedback`, data);
}

export default {
    consultantList,
    consultantDetails,
    relationConsAction,
    submitFeedback,
    availableCoupon
}
