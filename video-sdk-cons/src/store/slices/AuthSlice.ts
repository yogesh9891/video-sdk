import {createSlice} from '@reduxjs/toolkit';

const initialState = {
  authData: {
    token: '',
  },
  userData: {
    id: '',
    bio: '',
    name: '',
    email: '',
    profilePicture: '',
    highestQualification: '',
    degree: '',
    college: '',
    certificates: [],
    referCode: '',
    channelName: '',
    userName: '',
  },
  FCMToken: '',
  VoIPToken: '',
  InitiationCount: false,
};

const AuthSlice = createSlice({
  name: 'auth',
  initialState: initialState,
  reducers: {
    updateToken: (state, payload) => {
      state.authData.token = payload.payload;
    },
    updateUserData: (
      state,
      {
        payload: {
          id,
          bio,
          name,
          email,
          profilePicture,
          highestQualification,
          degree,
          college,
          certificates,
          referCode,
          channelName,
          userName
        },
      },
    ) => {
      state.userData.id = id;
      state.userData.bio = bio;
      state.userData.name = name;
      state.userData.profilePicture = profilePicture;
      state.userData.email = email;
      state.userData.highestQualification = highestQualification;
      state.userData.degree = degree;
      state.userData.college = college;
      state.userData.certificates = certificates;
      state.userData.referCode = referCode;
      state.userData.channelName = channelName;
      state.userData.userName = userName;

    },
    updateFCMToken: (state, payload) => {
      state.FCMToken = payload.payload;
    },
    updateVoIPToken: (state, payload) => {
      state.VoIPToken = payload.payload;
    },
    updateInitiationCount: (state, payload) => {
      state.InitiationCount = payload.payload;
    },
  },
});

export const {
  updateToken,
  updateUserData,
  updateFCMToken,
  updateVoIPToken,
  updateInitiationCount,
} = AuthSlice.actions;
export default AuthSlice.reducer;
