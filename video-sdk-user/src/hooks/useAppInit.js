import { useEffect } from 'react';
import axiosInstance from '../utils/axios';
import { useDispatch, useSelector } from 'react-redux';
import { updateUserState } from '../store/slices/user';

const useAppInit = () => {
    const dispatch = useDispatch();
    const { user } = useSelector(state => state.user);
    useEffect(() => {
        axiosInstance
            .get(`/user/session/waitlist-status`)
            .then(({ data: {
                totalConsultationTaken,
                consultancyAccessbilities,
                alreadyTakenConsultancies,
                canceledORMissedConsultancies
            } }) => {
                dispatch(updateUserState({
                    key: 'totalConsultationTaken',
                    value: totalConsultationTaken
                }));
                dispatch(updateUserState({
                    key: 'consultancyAccessbilities',
                    value: consultancyAccessbilities
                }));
                dispatch(updateUserState({
                    key: 'alreadyTakenConsultancies',
                    value: alreadyTakenConsultancies
                }));
                dispatch(updateUserState({
                    key: 'canceledORMissedConsultancies',
                    value: canceledORMissedConsultancies
                }));
            });

        return () => {

        };
    }, [user?._id]);
};

export default useAppInit;
