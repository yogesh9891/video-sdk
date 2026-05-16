import { API_URL, STORAGE_KEYS } from '../../utils/constant';
import { getValueFromAsyncStorage } from '../../utils/functions/commons';

export const membershipPurchase = async data => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(`${API_URL}/v1/payment/membership_purchase`, {
    method: 'POST',
    headers: {
      // 'App-Os': 'iOS',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'multipart/form-data',
    },
    body: data,
  });
  return response.json();
};

export const getMembershipStatus = async ({checkFor}) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken); 
  const response = await fetch(`${API_URL}/v1/user/membership`+`?checkFor=${checkFor}`, {
    method: 'GET',
    headers: {
      // 'App-Os': 'iOS',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  return response.json();
};
