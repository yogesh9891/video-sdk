import { getValueFromAsyncStorage } from '../../utils/functions/commons';
import { API_URL, STORAGE_KEYS } from '../../utils/constant';
const getMeditationList=async (body)=>{
    let token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    console.log("token====>",token);
    const response = await fetch(
      `${API_URL}/v1/meditation`,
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
  export const deductionFromAccount = async (body)=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
   
    const response = await fetch(
        `${API_URL}/v1/payment/via_wallet`,
        {
          method: 'POST',
          headers: {
            // 'App-Os': 'iOS',
           'authorization': token,
            "Content-Type":"multipart/form-data",
          },
          body:body
        },
      );
      return response.json();
  }
const playAndPause=async (body)=>{
    let token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
      `${API_URL}/v1/meditation/play_stop`,
      {
        method: 'POST',
        headers: {
          // 'App-Os': 'iOS',
         'authorization': token,
         "Content-Type":"multipart/form-data",
        },
      body:body
      },
    );
    return response.json();
}
const getMeditationDashboard=async ()=>{
    let token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
      `${API_URL}/v1/meditation/dashboard`,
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

const getMasterList=async ()=>{
  let token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
      `${API_URL}/master`,
      {
        method: 'GET',
        headers: {
          'accept': "application/json",
          'authorization': token,
        },
      },
    );
    return response.json();
}
  export {getMeditationList,playAndPause,getMeditationDashboard,getMasterList}