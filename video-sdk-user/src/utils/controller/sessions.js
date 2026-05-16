import { api } from "./api-wrapper";

export const couponStatus = async (body) => {
    return await api.post('/user/session/coupon-status', body);
}

export const book = async (body) => {
    console.log("body", body);
    return await api.post('/user/session/book', body);
}

export const waitlistStatus = async (body) => {
    return await api.get('/user/session/waitlist-status', body);
}

export const history = async (body) => {
    const response = await api.get('/user/session/waitlist-history', body);
    if (!response.success) {
        console.log('error : ', response);
    }
    return response;
}

export const getPreviousForms = async (body) => {
    return await api.get('/user/session/request-forms');
}

// Keep for rollback reference
export const generateAgoraToken1to1 = async (body) => {
    return await api.post('/user/session/generate_token_1to1', body);
}


// New LiveKit token generation
export const generateLiveKitToken = async (body) => {
    return await api.post('/user/session/generate_token_1to1', body);
}

export const rechargeStatus = async (body) => {
    return await api.post('/user/session/recharge-status', body);
}

export const blockChatsToConsultant = async (body) => {
    return await api.post('/user/session/block-chats-to-consultant', body);
}


export default {
    couponStatus,
    book,
    generateAgoraToken1to1,
    generateLiveKitToken,
    getPreviousForms,
    waitlistStatus,
    history,
    blockChatsToConsultant,
    rechargeStatus
}
