import { API_URL } from "../../utils/constant";
import { getValueFromAsyncStorage } from "../../utils/functions/commons";

export const getUpdatedTime = async ({consultantFormRequestId}) => {
    showLog(`${API_URL}/v1/cons/verify/wallet/balance&consultantFormRequestId=${consultantFormRequestId}`)
     const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(`${API_URL}/v1/cons/verify/wallet/balance?consultantFormRequestId=${consultantFormRequestId}`, {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      }
    });
    return response.json();
  };