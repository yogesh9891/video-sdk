import { API_URL, STORAGE_KEYS } from '../../utils/constant';
import { getValueFromAsyncStorage } from '../../utils/functions/commons';

const updateUserDetails = async (body) => {
  try {
    console.log("body====>", JSON.stringify(body));
    const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
      `${API_URL}/v1/user/update`,
      {
        method: 'PUT',
        headers: {
          // 'App-Os': 'iOS',
          "authorization": token,
        },
        body: body,
      },
    );
    console.log("response", response)
    return response.json();
  } catch (error) {
    console.log("***** Error====>", error)
    return error
  }
}

const updateUserStreak = async (body) => {
  try {
    const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
      `${API_URL}/v1/user/streakupdate`,
      {
        method: 'PUT',
        headers: {
          "authorization": token,
          // Remove Content-Type header to let the browser set it automatically with the correct boundary
        },
        body: body, // Don't stringify FormData
      },
    );
    return response.json();
  } catch (error) {
    console.log("***** Error====>", error)
    return error
  }
}


const getCommunityMembers = async (body) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/user/community_member`,
    {
      method: 'POST',
      headers: {
        'accept': "application/json",
        "authorization": token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
  return response.json();
}
const getMemberList = async () => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/user/new_community/get-list?groupId=family`,
    {
      method: 'GET',
      headers: {
        'accept': "application/json",
        "authorization": token,
        "Content-Type": "application/json",
      },

    },
  );
  console.log(`${API_URL}/v1/user/new_community/get-list?groupId=family`,
    {
      method: 'GET',
      headers: {
        'accept': "application/json",
        "authorization": token,
        "Content-Type": "application/json",
      },

    },)
  return response.json();
}

export { updateUserDetails, getCommunityMembers, getMemberList, updateUserStreak };