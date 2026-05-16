import {getValueFromAsyncStorage, showLog} from '../../../utils/functions/commons.js';
import { API_URL, STORAGE_KEYS } from '../../../utils/constant.js';
export const getConsultationHistory = async ({page,limit,searchKey}) => {
    const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
      `${API_URL}/v1/cons/order/history?page=${page}&limit=${limit}&listFor=user&search=${searchKey}`,
      {
        method: 'GET',
        headers: {
          // 'App-Os': 'iOS',
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      },
    );
    return response.json();

  }
  export const getLiveConsultationHistory = async ({page,limit,searchKey}) => {
    const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);

    showLog("qwertyuytdfgf",`${BASE_URL}/v1/cons/order/live/history?page=${page}&limit=${limit}&listFor=user&search=${searchKey}`)
    
    const response = await fetch(
      `${API_URL}/v1/cons/order/live/history?page=${page}&limit=${limit}&listFor=user&search=${searchKey}`,
      {
        method: 'GET',
        headers: {
          // 'App-Os': 'iOS',
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      },
    );
    return response.json();
  }