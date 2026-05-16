import { API_URL } from "../../utils/constant";
import { getValueFromAsyncStorage } from "../../utils/functions/commons";

export const getTopConsultantList=async (body)=>{
    // showLog("Bododododood",page,limit)
    const token=await getValueFromAsyncStorage('UserToken');
    const response = await fetch(
        `${API_URL}/v1/user/top_consultant_list`,
        {
          method: 'POST',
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
