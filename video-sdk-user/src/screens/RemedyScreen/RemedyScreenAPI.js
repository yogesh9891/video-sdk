import { getValueFromAsyncStorage } from "../../utils/functions/commons";
import { API_URL, STORAGE_KEYS } from '../../utils/constant';

export const addTask=async (body)=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
        `${API_URL}/v1/task/add`,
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
export const  getTask=async ({limit,page})=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
        `${API_URL}/v1/task/list?limit=${limit}&page=${page}`,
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
export const getRemedyTask=async ({limit,page})=>{
  const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
      `${API_URL}/v1/task/order_task_remedy?type=REMEDY&consultantRequestFormId=null&limit=${limit}&page=${page}`,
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
export const deleteTask=async (taskId)=>{
    const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
        `${API_URL}/v1/task/delete?taskRemedyId=${taskId}`,
        {
          method: 'DELETE',
          headers: {
            // 'App-Os': 'iOS',
           'authorization': token,
            "Content-Type":"application/json",
          }
        },
      );
      return response.json();
}
export const getTaskDetails=async (taskId)=>{
  const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
      `${API_URL}/v1/task/details?taskRemedyId=${taskId}`,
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
export const updateTask=async (body)=>{
  const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
      `${API_URL}/v1/task/update`,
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
export const checkAndUncheck=async (body)=>{
  const token=await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
      `${API_URL}/v1/task/check_uncheck`,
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



