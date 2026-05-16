import { API_URL, STORAGE_KEYS } from '../../utils/constant';
import { getValueFromAsyncStorage } from '../../utils/functions/commons';


export const logOut=async (body)=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
        `${API_URL}/auth/log_out`,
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
      console.log("response", response)
      return response.json();
}

export const deleteAccount=async (body)=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
        `${API_URL}/auth/delete?userType=user`,
        {
          method: 'DELETE',
          body:body,
          headers: {
            // 'App-Os': 'iOS',
           'authorization': token,
            "Content-Type":"application/json",
          },
          
        },
      );
      
      return response.json();
}

export const termsAndConditions=async ()=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
        `${API_URL}/v1/cms/details?type=2&userType=user`,
        {
          method: 'GET',
          headers: {
            // 'App-Os': 'iOS',
           'authorization': token,
            "Content-Type":"application/json",
           
          },
          
        },
      );
      
      return response.json();
}

export const privacyPolicy=async ()=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
        `${API_URL}/v1/cms/details?type=3&userType=user`,
        {
          method: 'GET',
          headers: {
            // 'App-Os': 'iOS',
           'authorization': token,
            "Content-Type":"application/json",
          },
          
        },
      );
      
      return response.json();
}