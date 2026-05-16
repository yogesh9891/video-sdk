import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    user: null,
    totalConsultationTaken: 0,
    consultancyAccessbilities: null,
    canShowFirstTimeBanner: true,
    alreadyTakenConsultancies: [],
    canceledORMissedConsultancies: [],
    minimumRechargeAmount: 0,
    minimumRechargeForFirstConsultancy: null
};

const userSlice = createSlice({
    name: 'user',
    initialState: initialState,
    reducers: {
        setUser: (state, { payload }) => {
            state.user = payload;
        },
        updateUser: (state, { payload }) => {
            const { key, value } = payload;
            state.user[key] = value;
        },
        updateUserState: (state, { payload }) => {
            const { key, value } = payload;
            state[key] = value;
        }
    },
});

export const { setUser, updateUserState, updateUser } = userSlice.actions;
export default userSlice.reducer;
