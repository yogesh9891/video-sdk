import { API_URL, STORAGE_KEYS } from '../../utils/constant.js'

import { getValueFromAsyncStorage, showLog } from '../../utils/functions/commons.js';
export const getFollowList = async (data)=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    {showLog("dwjshb",API_URL)}
    const response = await fetch(
        `${API_URL}/v1/user/follow`,
        {
          method: 'POST',
          headers: {
            // 'App-Os': 'iOS',
           'authorization': token,
            "Content-Type":"multipart/form-data",
          },
          body:data
        },
      );
      return response.json();
  }