import axiosInstance from '../../utils/axios';
import { API_URL, STORAGE_KEYS } from '../../utils/constant';
import { getValueFromAsyncStorage } from '../../utils/functions/commons';

export const getConsultantList = async (body) => {
  try {
    const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
      `${API_URL}/v1/user/cons/consultant_list`,
      {
        method: 'POST',
        headers: {
          // 'App-Os': 'iOS',
          "authorization": token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body)
      },
    );
    return response.json();

    // return await axiosInstance.post(`/v1/user/cons/consultant_list`, body, {
    //   headers: {
    //     'authorization': token,
    //     'Content-Type': 'application/json'
    //   }
    // });
  } catch (error) {
    return {
      success: false,
      message: error?.message || 'Request failed',
      data: {}
    };
  }
}

export const getConsultantDetails = async (id) => {
  try {
    return await axiosInstance.get(`/user/cons/popular?consultantId=${id}`);
  } catch (error) {
    return {
      success: false,
      message: error?.message || 'Request failed',
      data: {}
    };
  }
}

export const followConsultant = async (data) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/user/follow`,
    {
      method: 'POST',
      headers: {
        // 'App-Os': 'iOS',
        "authorization": token,
        "Content-Type": "multipart/form-data",
      },
      body: data
    },
  );
  return response.json();
}

export const appliedCoupon = async (data) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/user/applied_coupon`,
    {
      method: 'POST',
      headers: {
        // 'App-Os': 'iOS',
        "authorization": token,
        "Content-Type": "multipart/form-data",
      },
      body: data
    },
  );
  return response.json();
}

export const requestNotificationPermissionRequest = async (data) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/add_fcm_token`,
    {
      method: 'POST',
      headers: {
        // 'App-Os': 'iOS',
        "authorization": token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data)
    },
  );
  return response.json();
}

export const setIntakeForm = async (data) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/cons/consultationIntekeForm`,
    {
      method: 'POST',
      headers: {
        // 'App-Os': 'iOS',
        "authorization": token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data)
    },
  );
  return response.json();
}

export const checkConsultantFixedSession = async (consultantId) => {
  // Extract the consultantId value if it's an object
  const id = typeof consultantId === 'object' ? consultantId.consultantId : consultantId;
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);

  const response = await axiosInstance.get(
    `/v1/cons/check_consultant_fixed_session?id=${id}`
  )
  // const response = await fetch(
  //   `${API_URL}/v1/cons/check_consultant_fixed_session?id=${id}`,
  //   {
  //     method: 'GET',
  //     headers: {
  //       // 'App-Os': 'iOS',
  //       'vm-user-auth': token,
  //       "authorization": token,
  //       "Content-Type": "application/json",
  //     }
  //   },
  // );

  return response
}

export const getReviewsList = async (data) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/user/review`,
    {
      method: 'POST',
      headers: {
        // 'App-Os': 'iOS',
        "authorization": token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data)
    },
  );
  return response.json();
}

export const sendFeedbackIndividual = async (data) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/user/add-review`,
    {
      method: 'POST',
      headers: {
        // 'App-Os': 'iOS',
        "authorization": token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data)
    },
  );
  return response.json();
}

export const checkAvailability = async ({ consultantId, callType }) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/user/check_availability?consultantId=${consultantId}&callType=${callType}`,
    {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        "authorization": token,
        "Content-Type": "application/json",
      }
    },
  );
  return response.json();
}

export const getAvailabilityStatus = async ({ id }) => {
  // showLog("Bododododood",page,limit)
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  console.log("token :: ", token);
  const response = await fetch(
    `${API_URL}/v1/cons/availability?consultantId=${id}`,
    {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        "vm-user-auth": token,
        "Content-Type": "application/json",
      }
    },
  );
  return response.json();
}

export const intakeFormShow = async () => {
  // showLog("Bododododood",page,limit)
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/intake`,
    {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        "authorization": token,
        "Content-Type": "application/json",
      }
    },
  );
  return response.json();
}

export const saveIntakeForm = async (data) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/intake/add_update`,
    {
      method: 'POST',
      headers: {
        // 'App-Os': 'iOS',
        "authorization": token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data)
    },
  );
  return response.json();
}


export const getConsultantSessionList = async () => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/fixed_session/get_slots?userType=user`,
    {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        "authorization": token,
        "Content-Type": "application/json",
      }
    },
  );
  return response.json();
}

export const bookFixedSession = async (data) => {
  const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
  const response = await fetch(
    `${API_URL}/v1/fixed_session/book_session`,
    {
      method: 'POST',
      headers: {
        // 'App-Os': 'iOS',
        "authorization": token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data)
    },
  );
  return response.json();
}

export const getRankingUserReviewNumber = async () => {
  try {
    const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    const response = await fetch(
      `${API_URL}/v1/cons/ranking_user_review_number`,
      {
        method: 'GET',
        headers: {
          "authorization": token,
          "Content-Type": "application/json",
        }
      },
    );
    return response.json();

  } catch (error) {
    return {
      success: false,
      message: error?.message || 'Request failed',
      data: {}
    };
  }
}

