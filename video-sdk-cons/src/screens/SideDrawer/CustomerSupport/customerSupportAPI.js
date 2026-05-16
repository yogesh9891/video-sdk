import axiosInstance from '../../../utils/axios.js';

export const getsupportNumber = async () => {
  try {
    const response = await axiosInstance.get(
      '/v1/support/support-number',
    );
    console.log("response===>", response)
    return response;
  } catch (error) {
    return error.response?.data || { success: false, message: error.message };
  }
};
export const getQueryList = async ({ page, limit }) => {
  try {
    const response = await axiosInstance.get('/v1/support/query', {
      params: { page, limit }
    });
    return response;
  } catch (error) {
    return error.response?.data || { success: false, message: error.message };
  }
};
