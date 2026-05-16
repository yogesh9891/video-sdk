import {API_URL, STORAGE_KEYS} from '../../utils/constant.js';
import {getValueFromAsyncStorage, showLog} from '../../utils/functions/commons.js';
export const sendFeedback = async (data) => {
    const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
      `${API_URL}/v1/feedback/add`,
      {
        method: 'POST',
        headers: {
          // 'App-Os': 'iOS',
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body:data
      },
    );
    return response.json();
  }