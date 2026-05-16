import { api } from "./api-wrapper";

export const updateDeviceInfo = async (data) => {
    return await api.put('/user/seed/device', data);
}

export const callsStatus = async (data) => {
    console.log("data --> ", data);
    return await api.post('/user/session/call_status', data);
}
export default {
    updateDeviceInfo,
    callsStatus
}
