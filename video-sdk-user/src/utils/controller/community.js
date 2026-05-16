import axios from 'axios';
import { CHAT_SOCKET_URI } from '../../utils/constant';

export const joinCommunity = async (body) => {
    try {
        const response = await axios.post(`${CHAT_SOCKET_URI}/api/chats/create-thread-group`, body);
        return response.data || response;
    } catch (error) {
        return {
            success: false,
            message: error?.response?.data?.message || error?.message || 'Request failed',
            data: error?.response?.data?.data || {}
        };
    }
}

export default {
    joinCommunity
}
