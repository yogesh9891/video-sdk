import { API_URL, STORAGE_KEYS } from '../../utils/constant.js';
import { getValueFromAsyncStorage, showLog } from '../../utils/functions/commons.js';
export const getsupportNumber = async () => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/support/support-number`,
    {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        authorization:token,
        'Content-Type': 'application/json',
      },
    },
  );
  return response.json();
};