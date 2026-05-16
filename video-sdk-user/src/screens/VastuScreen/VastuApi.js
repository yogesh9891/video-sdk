import { API_URL, STORAGE_KEYS } from '../../utils/constant';
import { getValueFromAsyncStorage, showLog } from '../../utils/functions/commons';

export const getVastuCampusCategory=async ()=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
        `${API_URL}/v1/vastu-compass`,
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
export const getVastuReportList=async ({limit,page})=>{
    showLog(limit,page)
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    showLog('hshshshshs',token)
    const response = await fetch(
        `${API_URL}/v1/vastu-compass/report_list?page=${page}&limit=${limit}`,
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


export const vastubookmark=async (body)=>{
  const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
      `${API_URL}/v1/vastu-compass/bookmark`,
      {
        method: 'PUT',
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

export const getVastuReport=async ({direction,vastuTitle,titleId,report})=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    showLog('tokenhai',token)
    showLog("Link------",`${API_URL}/v1/vastu-compass/report?type=${report}&direction=${direction}&vastuTitle=${vastuTitle}&titleId=${titleId}`)
    const response = await fetch(
        `${API_URL}/v1/vastu-compass/report?type=${report}&direction=${direction}&vastuTitle=${vastuTitle}&titleId=${titleId}`,
        {
          method: 'GET',
          headers: {
            // 'App-Os': 'iOS',
           'authorization': token,
            "Content-Type":"application/json",
          }
        },
      );
      console.log('response',response)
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

export const setSavedAmount=async (body)=>{
  const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
      `${API_URL}/v1/user/save_amount_membership`,
      {
        method: 'PUT',
        headers: {
          // 'App-Os': 'iOS',
         'authorization': token,
          "Content-Type":"application/json",
        },
        body:JSON.stringify(body)
      },
    );
    return response.json();
}