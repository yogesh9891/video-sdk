import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getValueFromAsyncStorage, setValueInAsyncStorage } from '../../utils/functions/commons';
// import { fetchProducts } from './productAPI';
import { API_URL, STORAGE_KEYS } from '../../utils/constant';
const initialState = {
  userData: {},
  masterData: {},
  graphology: [],
  rechargeOptions: [],
  memberList: [],
  communityList: [],
  communityCommonMessage: [],
  charges: {},
  preFieldData: [],
  status: 'idle',
};
import { showLog } from '../../utils/functions/commons';
import { getBannerList } from '../../screens/HomeScreen/HomeScreenAPI';
import { getMasterList } from '../../screens/Meditation/MeditationAPI';
import { useDispatch } from 'react-redux';

export const getUserDataAsync = createAsyncThunk(
  'userData/details',
  async () => {
    // showLog('kk33kkkkkk');
    const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
    // showLog('kk33kkkkkk', token);
    try {
      const response = await fetch(`${API_URL}/auth/details?userType=user`, {
        method: 'GET',
        headers: {
          // 'App-Os': 'iOS',
          accept: 'application/json',
          'authorization': `Bearer ${token}`,
          'App-Device-Language': 'en-GB',
          'App-Language': 'en-GB',
        },
      });
      let newData = await response.json();
      if (!newData.success) {
        throw new Error(`JOBLIST STATUS: ${response.status}`);
      }

      await setValueInAsyncStorage("UserData", JSON.stringify(newData?.data))
      return { data: newData.data };
    } catch (error) {
      showLog(error)
      try {
        const asyncStorageData = await getValueFromAsyncStorage("UserData");
        if (asyncStorageData !== null) {
          // Data retrieved successfully from AsyncStorage
          let data = JSON.parse(asyncStorageData);
          return { data };
        } else {
          showLog('No data found in AsyncStorage');
          return null; // Or any other default value you want to return
        }
      } catch (asyncStorageError) {
        return null; // Or handle the error in any other way
      }
    }



  },
);
export const getUserDataGraphologyAsync = createAsyncThunk(
  'userData/graphology',
  async () => {
    const data = await getMasterList();
    if (!data.success) {
      throw new Error(`JOBLIST STATUS: ${response.status}`);
    }
    return data;
  },
);


export const userDataSlice = createSlice({
  name: 'userData',
  initialState,
  reducers: {
    updateUserData: (state, action) => {
      state.userData = { ...state.userData, ...action.payload };
    },
    updateUserStreak: (state, action) => {
      const { streak, lastStreakDay } = action.payload;
      state.userData = { 
        ...state.userData, 
        streak: streak,
        lastStreakDay: lastStreakDay 
      };
    }
  },
  extraReducers: builder => {
    builder
      .addCase(getUserDataAsync.pending, state => {
        state.status = 'loading';
      })
      .addCase(getUserDataAsync.fulfilled, (state, action) => {
        state.status = 'idle';
        state.userData = action?.payload?.data;
      })
      .addCase(getUserDataGraphologyAsync.pending, state => {
        state.status = 'loading';
      })
      .addCase(getUserDataGraphologyAsync.fulfilled, (state, action) => {
        state.status = 'idle';
        state.masterData = action.payload.result;
        state.graphology = action.payload.result?.masterData?.graphology;
        state.charges = action.payload.result?.masterData?.charges;
        state.feedbackPrefieldData = action.payload.result?.masterData?.feedbackPrefieldData;
        state.rechargeOptions = action.payload.result?.rechargeList;
        state.memberList = action.payload.result?.membershipPlans;
        state.communityList = action.payload.result?.communityList;
        state.communityCommonMessage = action.payload.result?.masterData?.communityCommonMessage;
      });
  },
});

export const { updateUserData, updateUserStreak } = userDataSlice.actions;
export default userDataSlice.reducer;
