import { API_URL, STORAGE_KEYS } from '../../utils/constant'
import { getValueFromAsyncStorage, showLog } from '../../utils/functions/commons';

export const getBannerList=async ()=>{
    // showLog("Bododododood",page,limit)
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
        `${API_URL}/v1/banner?userType=user`,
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


export const getNotificationCount=async ()=>{
  // showLog("Bododododood",page,limit)
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
      `${API_URL}/v1/notification/count?userType=user`,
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

export const getPersonalizedMessage = async (body) => {
    const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/user/new_community/horoscope_personal`,
    {
      method: 'POST',
      headers: {
        // 'App-Os': 'iOS',
        'accept': "application/json",
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
  return response.json();
}

export const getCategoryList=async ()=>{
  const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/category?page=1&limit=10&status=true`,
    {
      method: 'GET',
      headers: {
        'authorization': token,
        "Content-Type":"application/json",  
      }
    },
  );
  return response.json();
}

