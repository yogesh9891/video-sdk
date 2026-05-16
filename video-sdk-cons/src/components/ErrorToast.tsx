import Toast from 'react-native-toast-message';

type props = {
  response: {data: {message: string}};
};

const ErrorToast = (error: props | any) => {
  const errorMessage = error?.response?.data?.message
    ? error.response.data.message
    : error
    ? error.toString()
    : 'Try Again';
  return Toast.show({type: 'error', text1: errorMessage});
};

export default ErrorToast;
