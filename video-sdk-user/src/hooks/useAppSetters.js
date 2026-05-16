import { useEffect } from 'react'
import { useDispatch } from 'react-redux';
import { setUser } from '../store/slices/user';
import controller from '../utils/controller/_index';

export default function useAppSetters() {
    const dispatch = useDispatch();

    const fetchLatestUser = async () => {
        try {
            const response = await controller.auth.verifyToken();
            const { success, data, message } = response;
            if (success && data?.user) {
                dispatch(setUser(data.user));
                return { success: true, user: data.user };
            } else {
                return { success: false, message };
            }
        } catch (error) {
            console.error('Error fetching user:', error);
            return { success: false, error: error.message };
        }
    };

    return { fetchLatestUser };
}