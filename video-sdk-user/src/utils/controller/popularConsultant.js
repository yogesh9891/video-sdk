import { api } from "./api-wrapper";

export const getConsultantDetails = async (data) => {
    return await api.put('/user/seed/device', data);
}

const leaveAMessage = async (consultantId, isLeaveAMessage) => {
    return await api.get(`/user/cons/consultant_leave_a_message?consultantId=${consultantId}&isLeaveAMessage=${isLeaveAMessage}`);
}

export default {
    getConsultantDetails,
    leaveAMessage
}
