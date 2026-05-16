import { API_URL, STORAGE_KEYS } from '../../utils/constant.js'
import { getValueFromAsyncStorage } from '../../utils/functions/commons.js';

export const getNotificationList=async ({page,limit})=>{
    // showLog("Bododododood",page,limit)
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    // showLog(token);
    const response = await fetch(
        `${API_URL}/v1/notification?page=${page}&limit=${limit}`,
        {
          method: 'GET',
          headers: {
            // 'App-Os': 'iOS',
           'authorization': token,
            "Content-Type":"application/json",
          }
        },
      );
      return response.json();
  }

  export const readNotification=async ({notificationId})=>{
    // showLog("Bododododood",page,limit)
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    // showLog(token);
    const response = await fetch(
        `${API_URL}/v1/notification/mark_read?notificationId=${notificationId}`,
        {
          method: 'GET',
          headers: {
            // 'App-Os': 'iOS',
           'authorization': token,
            "Content-Type":"application/json",
          }
        },
      );
      return response.json();
  }

  export const markAllNotificationsAsRead=async ()=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
        `${API_URL}/v1/notification/mark_all_read`,
        {
          method: 'POST',
          headers: {
            'authorization': token,
            "Content-Type":"application/json",
          }
        },
      );
      return response.json();
  }