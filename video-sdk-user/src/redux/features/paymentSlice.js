import {createAsyncThunk, createSlice} from '@reduxjs/toolkit';
import {getValueFromAsyncStorage, setValueInAsyncStorage} from '../../utils/functions/commons';
import { showLog } from '../../utils/functions/commons';
import { API_URL, STORAGE_KEYS } from '../../utils/constant';

const initialState = {
  availableCoin:'',
  savingsAmount:'',
  status: 'idle', 
};

export const getAvailableAmount = createAsyncThunk(
    'paymentDetails/available',
    async () => {
      // showLog('kk33kkkkkk');
      const token = await getValueFromAsyncStorage(STORAGE_KEYS.userToken);
      // showLog('kk33kkkkkk', token);
  try {
    const response = await fetch(`${API_URL}/v1/user/available_balance`, {
      method: 'GET',
      headers: {
        // 'App-Os': 'iOS',
        accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'App-Device-Language': 'en-GB',
        'App-Language': 'en-GB',
      },
    });
    let newData = await response.json();
    if (!newData.success){ 
      throw new Error(`JOBLIST STATUS: ${response.status}`);
    }
      return newData;
  } catch (error) {
  }
    },
  );

  export const paymentSlice = createSlice({
    name: 'paymentDetails',
    initialState,
    extraReducers: builder => {
      builder
        .addCase(getAvailableAmount.pending, state => {
          state.status = 'loading';
        })
        .addCase(getAvailableAmount.fulfilled,  (state, action) => {
          state.status = 'idle';
          state.availableCoin = action?.payload?.result?.availableBalance?.toFixed(2);
          state.savingsAmount = action?.payload?.result?.savingBalance;
        });
    },
  });
  export default paymentSlice.reducer;
