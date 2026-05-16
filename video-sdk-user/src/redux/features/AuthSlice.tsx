import {createSlice} from '@reduxjs/toolkit';

const initialState = {
  authData: {
    token: null,
  },
};

const AuthSlice = createSlice({
  name: 'auth',
  initialState: initialState,
  reducers: {
    updateToken: (state, {payload}) => {
      state.authData.token = payload;
    },
  },
});

export const {updateToken} = AuthSlice.actions;
export default AuthSlice.reducer;
