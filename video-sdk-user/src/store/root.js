import { configureStore } from '@reduxjs/toolkit'
import appReducer from './slices/app'
import userReducer from './slices/user'
import AuthSlice from '../redux/features/AuthSlice'
import userDataReducer from '../redux/features/userDetailsSlice'
import paymentReducer from '../redux/features/paymentSlice'

export const store = configureStore({
    reducer: {
        app: appReducer,
        user: userReducer,
        auth: AuthSlice,
        userData: userDataReducer,
        payment: paymentReducer
    },
})