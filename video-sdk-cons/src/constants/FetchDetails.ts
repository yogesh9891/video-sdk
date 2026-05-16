import { ENDPOINTS, _get} from './Networking';
import {updateFCMToken, updateToken, updateUserData} from '../store/slices/AuthSlice';
import ErrorToast from '../components/ErrorToast';
import {store} from '../store/root';
import { API_URL } from '../utils/constants';


const FetchDetails = async (navigation?:any) => {
  const url = API_URL + ENDPOINTS.mainStack.fetchDetails;

  try {
    const response = await _get(url);
    if (response.status == 200) {
      store.dispatch(
        updateUserData({
          id: response.result.userId,
          bio: response.result.bio,
          name: response.result.name,
          email: response.result.email,
          profilePicture: response.result.profileImage
            ? response.result.profileImage
            : 'https://www.pngall.com/wp-content/uploads/5/Profile-Male-Transparent.png',
          highestQualification: response.result.education.highestQualification,
          degree: response.result.education.degreeDiploma,
          college: response.result.education.college,
          certificates: response.result.EducationCertificate,
          referCode: response.result.referId,
          channelName: response.result._id,
          userName: response.result.userName||response.result.name,
        }),
      );
    }
  } catch (error) {
    ErrorToast(error);
  }
};

export default FetchDetails;
