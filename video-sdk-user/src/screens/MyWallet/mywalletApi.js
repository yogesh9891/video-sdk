import { getValueFromAsyncStorage } from '../../utils/functions/commons';
import { API_URL, STORAGE_KEYS } from '../../utils/constant';

export const encryptData = async data => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(`${API_URL}/v1/crypto/encrypt`, {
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
export const decryptData = async data => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(`${API_URL}/v1/crypto/decrypt`, {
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
export const initPayment = async data => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(`${API_URL}/v1/payment/init`, {
    method: 'POST',
    headers: {
      // 'App-Os': 'iOS',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  return response.json();
};

export const initiatePayment = async data => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  console.log("data", data);
  console.log("API_URL", `${API_URL}/v1/payment/phonepe-initiate`);
  console.log("token", token);
  const response = await fetch(`${API_URL}/v1/payment/phonepe-initiate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  return response.json();
};

export const confirmPhonePePayment = async ( data)=> {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(`${API_URL}/v1/payment/phonepe-callback`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  return response.json();
};
export const getOrderId = async data => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(`${API_URL}/v1/payment/create`, {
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
export const confirmPayment = async data => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(`${API_URL}/v1/payment/confirm`, {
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
export const getTransactionHistory = async ({ page, limit }) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/payment/transaction_list?limit=${limit}&page=${page}&userType=user`,
    {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    },
  );
  return response.json();
};



export const getCoupons = async ({ couponType, page, limit }) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/user/coupon?couponType=${couponType}&page=${page}&limit=${limit}`,
    {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    },
  );
  return response.json();
};
