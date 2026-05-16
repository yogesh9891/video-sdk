import { API_URL, STORAGE_KEYS } from '../../utils/constant';
import { getValueFromAsyncStorage, showLog } from '../../utils/functions/commons';
export const getMusicList = async ({ page, limit }) => {
  console.log("i got hit")
  showLog("Bododododood", page, limit)
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  console.log("token====>", token)
  const response = await fetch(
    `${API_URL}/v1/music?page=${page}&limit=${limit}`,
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
export const getFavouriteList = async ({ page, limit }) => {
  showLog("Bododododood", page, limit)
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/music/fav_list?page=${page}&limit=${limit}`,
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
export const getSongsList = async (music_id) => {
  // showLog("Bododododood",page,limit)
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/music/media?musicId=${music_id}`,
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
export const addFavoritesSong = async (body) => {
  // showLog("Bododododood",page,limit)
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/music/fav_add`,
    {
      method: 'POST',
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
export const addRecentMusic = async (body) => {
  showLog("Bododododood", body);
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/music/recent_add`,
    {
      method: 'POST',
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
export const getMoodList = async (body) => {
  showLog("Bododododood", body);
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/music/mood_list?type=${body}`,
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
export const setTodayMood = async (body) => {
  showLog("Bododododood", body);
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/music/mood_set`,
    {
      method: 'POST',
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