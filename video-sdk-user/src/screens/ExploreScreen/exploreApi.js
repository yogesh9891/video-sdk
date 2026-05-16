import { API_URL, STORAGE_KEYS } from '../../utils/constant.js';
import { getValueFromAsyncStorage, showLog } from '../../utils/functions/commons.js';

export const getExploreList = async ({ page = 1, limit = 10, search = null, exploreId = null }) => {
  let link;
  if (exploreId) {
    link = `${API_URL}/v1/explore?page=${page}&limit=${limit}&exploreId=${exploreId}`;
  } else if (search?.search?.length > 0) {
    link = `${API_URL}/v1/explore?page=${page}&limit=${limit}&search=${search?.search}`;
  } else {
    link = `${API_URL}/v1/explore?page=${page}&limit=${limit}`;
  }
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  console.log("link", link);
  console.log("token", token);
  const response = await fetch(
    link,
    {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        'authorization': token,
        "Content-Type": "application/json",
      }
    },
  );
  return response.json();
}

export const setExploreData = async (body) => {

  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/explore/action`,
    {
      method: 'PUT',
      headers: {
        // 'App-Os': 'iOS',
        'authorization': token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body)
    },
  );
  return response.json();
}

export const getExploreComment = async (exploreId) => {

  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/explore/comments?exploreId=${exploreId}`,
    {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        'authorization': token,
        "Content-Type": "application/json",
      }
    },
  );
  return response.json();
}

export const getSavedData = async ({ mediaType, page, limit }) => {

  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  showLog("linkkkkk", `${API_URL}/explore/bookmark_list?mediaType=${mediaType}&page=${page}&limit=${limit}`);
  const response = await fetch(
    `${API_URL}/v1/explore/bookmark_list?mediaType=${mediaType}&page=${page}&limit=${limit}`,
    {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        'authorization': token,
        "Content-Type": "application/json",
      }
    },
  );
  return response.json();
}

export const getLikeCount = async (exploreId) => {

  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/explore/counts?exploreId=${exploreId}`,
    {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        'authorization': token,
        "Content-Type": "application/json",
      }
    },
  );
  return response.json();
}
