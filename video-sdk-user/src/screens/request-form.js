import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Button, FlatList, Alert, Modal, Platform, Dimensions, NativeModules } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { Formik } from 'formik'
import * as Yup from 'yup'

import ParentWrapper from '../components/layouts/parent-wrapper'
import { AutoCompleteText } from '../components/styled'
import controller from '../utils/controller/_index'
import { updateUserDetails } from './DetailScreen/DetailScreenApi'
import FastImage from 'react-native-fast-image'
import IMAGES from '../constants/Images'
import { checkBatteryOptimizationPermission } from '../utils/request-permissions'
import { useIsFocused } from '@react-navigation/native'
import { useModal } from '../hooks/useModal'
import { ShowInfoForPermissionBatteryOptimization } from '../components/uniques/commons'
import useUnifiedAnalytics from '../hooks/useUnifiedAnalytics'
import { CustomDatePickerModal } from '../components/commons'
import { useSelector } from 'react-redux'
import { showToast } from '../utils/commons'

const { height, width } = Dimensions.get('window');

const validationSchema = Yup.object().shape({
    firstName: Yup.string().required('First name is required'),
    lastName: Yup.string(),
    phoneNumber: Yup.string()
        .matches(/^\d{10}$/, 'Phone number must be exactly 10 digits')
        .optional('Phone number is required'),
    gender: Yup.string().required('Gender is required'),
    concern: Yup.string().optional('Concern is required'),
    language: Yup.string().optional('Language is required'),
    dateOfBirth: Yup.string().required('Date of birth is required'),
    timeOfBirth: Yup.string().required('Time of birth is required'),
    placeOfBirth: Yup.string().required('Place of birth is required'),
    maritalStatus: Yup.string().required('Marital status is required'),
});

const genderDropdown = [
    { label: 'Male', value: 'male' },
    { label: 'Female', value: 'female' },
    { label: 'Non-Binary', value: 'non-binary' },
];

const _problems = [
    { label: 'Depression', value: 'depression', },
    { label: 'Career', value: 'career', },
    { label: 'Relationship', value: 'relationship', },
    { label: 'Marriage', value: 'marriage', },
    { label: 'Finance', value: 'finance', },
    { label: 'Exam', value: 'exam', },
    { label: 'Health', value: 'health', },
    { label: 'Family', value: 'family' },
];

const getValidTime = (timeStr) => {
    if (!timeStr) {
        // Return a default time (12:00 AM) instead of current time
        const defaultTime = new Date();
        defaultTime.setHours(0, 0, 0, 0);
        return defaultTime;
    }

    // Parse time string like "12:30 PM" or "14:30"
    let hours, minutes;

    if (timeStr.includes('AM') || timeStr.includes('PM')) {
        // Handle 12-hour format
        const timeMatch = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
        if (timeMatch) {
            hours = parseInt(timeMatch[1]);
            minutes = parseInt(timeMatch[2]);
            const period = timeMatch[3].toUpperCase();

            if (period === 'PM' && hours !== 12) {
                hours += 12;
            } else if (period === 'AM' && hours === 12) {
                hours = 0;
            }
        } else {
            // Fallback to default time
            const defaultTime = new Date();
            defaultTime.setHours(0, 0, 0, 0);
            return defaultTime;
        }
    } else {
        // Handle 24-hour format
        const timeMatch = timeStr.match(/(\d+):(\d+)/);
        if (timeMatch) {
            hours = parseInt(timeMatch[1]);
            minutes = parseInt(timeMatch[2]);
        } else {
            // Fallback to default time
            const defaultTime = new Date();
            defaultTime.setHours(0, 0, 0, 0);
            return defaultTime;
        }
    }

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
};

// Function to format date in dd/mm/yyyy format
const formatDateToDDMMYYYY = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '';

    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
};

const maritalStatusOptions = ['Single', 'Married', 'Divorced', 'Widowed'];
const languagesOptions = ['English', 'Hindi'];

export default function Screen({ navigation, route }) {
    const { logEvent, logScreenView, logFreeConsultation, logPaidConsultation } = useUnifiedAnalytics();

    // Log screen view on mount
    useEffect(() => {
        logScreenView('ConsultationSubmitForm');
    }, []);
    const isFocused = useIsFocused();
    const [isButtonDisabled, setIsButtonDisabled] = useState(false);
    const _user = useSelector(state => state.user.user);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [showProblemPopup, setShowProblemPopup] = useState(false);
    const [selectedTime, setSelectedTime] = useState(new Date());
    const [_showInfoState, _openShowInfoPermissionModal, _closeShowInfoPermissionModal, ShowInfoPermissionModal] = useModal();
    const [_showLoadingState, _openShowLoadingModal, _closeShowLoadingModal, ShowLoadingModal] = useModal();
    const formikRef = React.useRef();
    const [previousForms, setPreviousForms] = useState([]);
    const [isSessionBooked, setIsSessionBooked] = useState(false);
    const [selectedFormIndex, setSelectedFormIndex] = useState(null);
    const [profileUpdatedInSession, setProfileUpdatedInSession] = useState(false);

    const validateAndShowToast = () => {
        const values = formikRef.current?.values;
        if (!values) return false;

        // Validate required fields and show toast for missing fields
        if (!values.firstName || values.firstName.trim() === '') {
            showToast('Please enter your first name');
            formikRef.current?.setFieldTouched('firstName', true);
            return false;
        }
        if (!values.gender || values.gender.trim() === '') {
            showToast('Please select your gender');
            formikRef.current?.setFieldTouched('gender', true);
            return false;
        }
        if (!values.dateOfBirth || values.dateOfBirth.trim() === '') {
            showToast('Please select your date of birth');
            formikRef.current?.setFieldTouched('dateOfBirth', true);
            return false;
        }
        if (!values.timeOfBirth || values.timeOfBirth.trim() === '') {
            showToast('Please select your time of birth');
            formikRef.current?.setFieldTouched('timeOfBirth', true);
            return false;
        }
        if (!values.placeOfBirth || values.placeOfBirth.trim() === '') {
            showToast('Please enter your place of birth');
            formikRef.current?.setFieldTouched('placeOfBirth', true);
            return false;
        }
        if (!values.placeLatLong?.lat || !values.placeLatLong?.long) {
            formikRef.current?.setFieldError('placeOfBirth', 'Please select from list');
            formikRef.current?.setFieldTouched('placeOfBirth', true);
            showToast('Please select place of birth from the list');
            return false;
        }
        if (!values.maritalStatus || values.maritalStatus.trim() === '') {
            showToast('Please select your marital status');
            formikRef.current?.setFieldTouched('maritalStatus', true);
            return false;
        }
        if (!values.concern || values.concern.trim() === '') {
            showToast('Please select your concern');
            formikRef.current?.setFieldTouched('concern', true);
            return false;
        }
        return true;
    };

    const handleSubmit = async (values) => {
        try {
            // logEvent('form_submission', {
            //     "coupon": route.params?.bookType || 'normal',
            // });
            if (Platform.OS === 'android') {
                await checkBatteryOptimizationPermission();
            }
            // _openShowLoadingModal();
            setIsButtonDisabled(true);

            const isFirstTimeSubmission = previousForms.length === 0;
            const hasIncompleteProfile = !_user?.details?.gender || !_user?.details?.dob || !_user?.details?.placeOfBirth;

            // Only update profile if it hasn't been updated in this session and conditions are met
            if ((isFirstTimeSubmission || hasIncompleteProfile) && _user && !profileUpdatedInSession) {
                try {
                    console.log("Updating user profile with form data");
                    const body = new FormData();

                    body.append('name', values.firstName);
                    body.append('gender', values.gender?.toLowerCase());
                    if (values.dateOfBirth) body.append('dateOfBirth', values.dateOfBirth);
                    body.append('timeOfBirth', values.timeOfBirth);
                    if (values.placeOfBirth) body.append('placeOfBirth', values.placeOfBirth);
                    if (values.phoneNumber) body.append('phone', values.phoneNumber);
                    const updateResponse = await updateUserDetails(body);

                    if (updateResponse.success) {
                        console.log('User profile updated successfully with form data');
                        setProfileUpdatedInSession(true); // Mark as updated to prevent duplicates
                    } else {
                        console.log('Failed to update user profile:', updateResponse.message);
                    }
                } catch (profileError) {
                    console.log('Error updating user profile:', profileError);
                }
            }

            const { success, message, data } = await controller.sessions.book({
                ...values,
                sessionMeta: route.params
            })

            if (!success) {
                Alert.alert(message);
                setIsButtonDisabled(false);
                navigation.goBack();
                return;
            } else {
                setIsButtonDisabled(false);
                if (!data?.isConsultantJustReadyToConnect) {
                    Alert.alert(route.params?.ConsultantOff ? "We will remind or notify you once when the consultant is Available" : "Successfully Joined the Session");
                }

                const isSessionBooken = route.params?.mode == 'session-book';
                if (isSessionBooken) {
                    setIsSessionBooked(true);
                    navigation.goBack();
                    return;
                } else if (!data?.isConsultantJustReadyToConnect) {
                    navigation.goBack();
                    return;
                }
            }
        } catch (error) {
            // _closeShowLoadingModal();
            setIsButtonDisabled(false);
            Alert.alert(error?.message || 'Please verify all requested!');
        }
    };

    const setPrefilled = (_prefilled, index = null) => {
        formikRef.current?.setValues(_prefilled);
        // Also set the selected time if timeOfBirth exists
        if (_prefilled.timeOfBirth) {
            setSelectedTime(getValidTime(_prefilled.timeOfBirth));
        }
        setSelectedFormIndex(index);
    }

    useEffect(() => {
        if (isFocused && _user) {
            // Reset profile update flag when user changes or component focuses
            setProfileUpdatedInSession(false);

            (async () => {
                const { success, data, message } = await controller.sessions.getPreviousForms()
                if (success) {
                    setPreviousForms((data?.length > 0) ? data : []);
                } else {
                    setPreviousForms([]);
                }

                const firstName = _user?.name?.split(' ')[0];
                const lastName = _user?.name?.split(' ')[1];
                const gender = _user?.details?.gender ? _user.details.gender.charAt(0).toUpperCase() + _user.details.gender.slice(1) : '';
                const concern = _user?.details?.problems[0] ? _user?.details?.problems[0]?.charAt(0)?.toUpperCase() + _user?.details?.problems[0]?.slice(1) : '';
                const dateOfBirth = _user?.details?.dob ? new Date(_user.details.dob).toISOString().split('T')[0] : '';
                setPrefilled({
                    "concern": concern,
                    "dateOfBirth": dateOfBirth,
                    "gender": gender,
                    "language": "Hindi",
                    "lastName": lastName,
                }, null);
            })();
        }
    }, [isFocused, _user]);

    // Initialize selected time when form values change
    useEffect(() => {
        if (formikRef.current?.values?.timeOfBirth) {
            setSelectedTime(getValidTime(formikRef.current.values.timeOfBirth));
        }
    }, [formikRef.current?.values?.timeOfBirth]);

    const hideLeftHeaderOptions = Boolean(route.params?.hideLeftHeaderOptions);

    return (
        <ParentWrapper label='Request Form' navigation={navigation} showWalletIcon={false} showNotificationIcon={false} hideLeftHeaderOptions={hideLeftHeaderOptions}>
            <ShowLoadingModal extraStyles={{ height: height, backgroundColor: 'rgba(0,0,0,0)', justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" style={{ backgroundColor: 'rgba(0,0,0,0.5)', padding: 20, borderRadius: 10 }} color="#fff" />
            </ShowLoadingModal>
            <ShowInfoPermissionModal extraStyles={{ height: height * 0.5 }}>
                <ShowInfoForPermissionBatteryOptimization
                    onConfirm={() => {
                        checkBatteryOptimizationPermission();
                        _closeShowInfoPermissionModal();
                    }}
                // onClose={_closeShowInfoPermissionModal}
                />
            </ShowInfoPermissionModal>
            <View style={{ flex: 1 }}>
                <SessionBookedConfirmation
                    isActive={isSessionBooked}
                    navigation={navigation}
                />
                <ScrollView
                    contentContainerStyle={{ paddingBottom: 100 }}
                    style={styles.container}>
                    {previousForms?.length > 0 && <FlatList
                        horizontal
                        style={{ marginBottom: 18 }}
                        data={previousForms}
                        ListFooterComponent={() => (
                            <TouchableOpacity onPress={() => setPrefilled({}, null)} style={{ height: 70, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', width: 70, alignItems: 'center', justifyContent: 'center', borderRadius: 100, marginHorizontal: 10 }}>
                                <Text style={{ fontSize: 28, color: '#000' }}>+</Text>
                            </TouchableOpacity>
                        )}
                        renderItem={({ item, index }) => (
                            <TouchableOpacity
                                onPress={() => setPrefilled(item?.request_form, index)}
                                style={{
                                    height: 70,
                                    backgroundColor: '#fff',
                                    borderWidth: 1,
                                    borderColor: selectedFormIndex === index ? '#D32F2F' : '#ddd',
                                    width: 70,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    borderRadius: 100,
                                    marginHorizontal: 10,
                                    position: 'relative'
                                }}
                            >
                                <Text style={{ fontSize: 28, color: '#000' }}>{item?.request_form?.firstName?.slice(0, 1)}</Text>
                                {selectedFormIndex === index && (
                                    <View style={{
                                        position: 'absolute',
                                        top: 2,
                                        right: 2,
                                        backgroundColor: 'green',
                                        borderRadius: 10,
                                        width: 20,
                                        height: 20,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        borderWidth: 2,
                                        borderColor: '#fff'
                                    }}>
                                        <Text style={{ color: 'white', fontSize: 10, fontWeight: 'bold' }}>✓</Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        )}
                    />}
                    <Formik
                        innerRef={formikRef}
                        initialValues={{
                            firstName: '',
                            lastName: '',
                            phoneNumber: '',
                            gender: '',
                            dateOfBirth: '',
                            timeOfBirth: '',
                            placeOfBirth: '',
                            placeLatLong: '',
                            maritalStatus: '',
                            concern: '',
                            language: 'Hindi'
                        }}
                        validationSchema={validationSchema}
                        onSubmit={async (_values) => {
                            if (Platform.OS === 'ios') {
                                handleSubmit(_values);
                            } else {
                                const isBatteryOptimizedGranted = await NativeModules.ReactNativeUtils.isBatteryOptimizationGranted();
                                if (!isBatteryOptimizedGranted?.isGranted) {
                                    _openShowInfoPermissionModal();
                                } else {
                                    handleSubmit(_values);
                                }
                            }

                        }}
                    >
                        {({ handleChange, handleSubmit, values, errors, touched, setFieldValue }) => (
                            <View>
                                <Text style={styles.label}>First Name*</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter"
                                    placeholderTextColor={'#000'}
                                    onChangeText={handleChange('firstName')}
                                    value={values.firstName}
                                />

                                {errors.firstName && touched.firstName &&
                                    <Text style={styles.errorText}>{errors.firstName}</Text>
                                }

                                <Text style={styles.label}>Last Name</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholderTextColor={'#000'}
                                    placeholder="Enter (Optional)"
                                    onChangeText={handleChange('lastName')}
                                    value={values.lastName}
                                />

                                <Text style={styles.label}>Gender*</Text>
                                <View style={styles.genderContainer}>
                                    {['Female', 'Male', 'Non-binary'].map((gender) => (
                                        <TouchableOpacity
                                            key={gender}
                                            style={[
                                                styles.genderOption,
                                                values.gender === gender && styles.genderSelected
                                            ]}
                                            onPress={() => handleChange('gender')(gender)}
                                        >
                                            <Text style={{ color: '#000' }}>{gender}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <Text style={styles.label}>Date of Birth*</Text>
                                <TouchableOpacity
                                    style={styles.input}
                                    onPress={() => setShowDatePicker(true)}
                                >
                                    <Text style={{ color: '#000' }}>{formatDateToDDMMYYYY(values.dateOfBirth) || 'Select Date'}</Text>
                                </TouchableOpacity>


                                <CustomDatePickerModal
                                    isVisible={showDatePicker}
                                    setIsVisible={setShowDatePicker}
                                    mode="date"
                                    onConfirm={(value, readableDate) => {
                                        const formattedDate = value.toISOString().split('T')[0];
                                        setFieldValue('dateOfBirth', formattedDate);
                                    }}
                                />

                                <Text style={styles.label}>Time of Birth*</Text>
                                <TouchableOpacity
                                    style={styles.input}
                                    onPress={() => {
                                        // Initialize selected time with current value or default
                                        if (values.timeOfBirth) {
                                            setSelectedTime(getValidTime(values.timeOfBirth));
                                        } else {
                                            setSelectedTime(new Date());
                                        }
                                        setShowTimePicker(true);
                                    }}
                                >
                                    <Text style={{ color: '#000' }}>{values.timeOfBirth || 'Select Time'}</Text>
                                </TouchableOpacity>


                                <CustomDatePickerModal
                                    isVisible={showTimePicker}
                                    setIsVisible={setShowTimePicker}
                                    mode="time"
                                    onConfirm={(value, readableDate) => {
                                        setFieldValue('timeOfBirth', readableDate);
                                    }}
                                />

                                <Text style={styles.label}>Place of Birth*</Text>
                                <AutoCompleteText
                                    value={values.placeOfBirth}
                                    onChange={(value) => setFieldValue('placeOfBirth', value)}
                                    error={errors.placeOfBirth}
                                    touched={touched.placeOfBirth}
                                    onPlaceSelection={_loc => {
                                        setFieldValue('placeLatLong', _loc)
                                    }}
                                    direction='top'
                                />

                                <Text style={styles.label}>Marital Status*</Text>
                                <View style={styles.optionsContainer}>
                                    {maritalStatusOptions.map((status) => (
                                        <TouchableOpacity
                                            key={status}
                                            style={[
                                                styles.optionButton,
                                                values.maritalStatus === status && styles.optionSelected
                                            ]}
                                            onPress={() => setFieldValue('maritalStatus', status)}
                                        >
                                            <Text style={values.maritalStatus === status ? styles.selectedOptionText : styles.optionText}>
                                                {status}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <Text style={styles.label}>Language*</Text>
                                <View style={styles.optionsContainer}>
                                    {languagesOptions.map((status) => (
                                        <TouchableOpacity
                                            key={status}
                                            style={[
                                                styles.optionButton,
                                                values.language === status && styles.optionSelected
                                            ]}
                                            onPress={() => setFieldValue('language', status)}
                                        >
                                            <Text style={values.language === status ? styles.selectedOptionText : styles.optionText}>
                                                {status}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                                <View style={{ paddingVertical: 40, paddingHorizontal: 5 }}>
                                    <Text style={styles.label}>Problem Area*</Text>
                                    <TouchableOpacity
                                        style={styles.input}
                                        onPress={() => setShowProblemPopup(true)}
                                    >
                                        <Text style={{ color: values.concern ? '#000' : '#999' }}>
                                            {values.concern || 'Select Problem Area'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                {errors.concern && touched.concern &&
                                    <Text style={styles.errorText}>{errors.concern}</Text>
                                }
                                {/* Problem Area Popup Modal */}
                                <Modal
                                    visible={showProblemPopup}
                                    transparent={true}
                                    animationType="slide"
                                    onRequestClose={() => setShowProblemPopup(false)}
                                >
                                    <View style={styles.modalOverlay}>
                                        <View style={styles.modalContent}>
                                            <View style={styles.modalHeader}>
                                                <Text style={styles.modalTitle}>Select Problem Area</Text>
                                                <TouchableOpacity
                                                    onPress={() => setShowProblemPopup(false)}
                                                    style={styles.closeButton}
                                                >
                                                    <Text style={styles.closeButtonText}>✕</Text>
                                                </TouchableOpacity>
                                            </View>
                                            <ScrollView style={styles.modalScrollView}>
                                                {_problems.map((problem, index) => (
                                                    <TouchableOpacity
                                                        key={`${problem.label}-${index}`}
                                                        style={[
                                                            styles.problemOption,
                                                            values?.concern === problem.label && styles.problemOptionSelected
                                                        ]}
                                                        onPress={() => {
                                                            setFieldValue('concern', problem.label);
                                                            setShowProblemPopup(false);
                                                        }}
                                                    >
                                                        <Text style={[
                                                            styles.problemOptionText,
                                                            values?.concern === problem.label && styles.problemOptionTextSelected
                                                        ]}>
                                                            {problem.label}
                                                        </Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </ScrollView>
                                        </View>
                                    </View>
                                </Modal>
                            </View>
                        )}
                    </Formik>
                </ScrollView>



                <View style={styles.fixedButtonContainer}>
                    <TouchableOpacity
                        disabled={isButtonDisabled}
                        style={styles.confirmButton}
                        onPress={() => {
                            if (validateAndShowToast()) {
                                formikRef.current?.handleSubmit();
                            }
                        }}
                    >
                        <Text style={styles.confirmButtonText}>Confirm</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </ParentWrapper>
    );
}


const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16
    },
    fixedButtonContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'white',
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: '#ddd',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: -2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    label: {
        fontSize: 16,
        marginBottom: 8,
        fontWeight: '500',
        color: '#000'
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
        color: '#000'
    },
    phoneContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        marginBottom: 4,
    },
    countryCode: {
        padding: 12,
        borderRightWidth: 1,
        borderRightColor: '#ddd',
    },
    phoneInput: {
        flex: 1,
        padding: 12,
    },
    disclaimer: {
        fontSize: 12,
        color: '#666',
        marginBottom: 16,
    },
    genderContainer: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    genderOption: {
        flex: 1,
        padding: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        marginRight: 8,
        alignItems: 'center'
    },
    genderSelected: {
        backgroundColor: '#ffeeee',
        borderColor: '#ff0000',
    },
    confirmButton: {
        backgroundColor: '#D32F2F',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 16,
    },
    confirmButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    errorText: {
        color: 'red',
        fontSize: 12,
        marginBottom: 8,
    },
    autocompleteContainer: {
        position: 'relative',
        zIndex: 1,
        marginBottom: 16,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        position: 'relative',
    },
    placeInput: {
        flex: 1,
        paddingRight: 40, // Space for the close button
        marginBottom: 0,  // Remove bottom margin as it's handled by autocompleteContainer
    },
    closeButton: {
        position: 'absolute',
        right: 12,
        top: '50%',
        transform: [{ translateY: -10 }],
        padding: 4,
    },
    suggestionsWrapper: {
        position: 'absolute',
        top: '100%',
        left: 0,
        right: 0,
        backgroundColor: 'white',
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        zIndex: 2,
        maxHeight: 200,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    suggestionsContainer: {
        maxHeight: 200,
    },
    suggestionItem: {
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    suggestionText: {
        fontSize: 14,
        color: '#333',
    },
    optionsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 16,
    },
    optionButton: {
        flex: 1,
        minWidth: '48%',
        padding: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        alignItems: 'center',
    },
    optionSelected: {
        backgroundColor: '#ffeeee',
        borderColor: '#ff0000',
    },
    optionText: {
        color: '#000',
    },
    selectedOptionText: {
        color: '#ff0000',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 20,
        width: '90%',
        maxWidth: 350,
        maxHeight: '70%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 8,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        flex: 1,
    },
    closeButton: {
        padding: 5,
    },
    closeButtonText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    modalScrollView: {
        width: '100%',
    },
    problemOption: {
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    problemOptionSelected: {
        backgroundColor: '#ffeeee',
        borderColor: '#ff0000',
    },
    problemOptionText: {
        fontSize: 14,
        color: '#333',
    },
    problemOptionTextSelected: {
        color: '#ff0000',
    },
    textStyle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 12,
        color: "#000"
    },
});


const SessionBookedConfirmation = ({ isActive, navigation }) => {
    const [openModal, setOpenModal] = useState(false);
    const timeoutRef = useRef(null);

    useEffect(() => {
        if (isActive) {
            setOpenModal(true);
            // Auto-close after 1.5s, then go home
            timeoutRef.current = setTimeout(() => {
                setOpenModal(false);
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'home' }],
                });
            }, 3000);
        }
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [isActive, navigation]);

    const handleGoHome = () => {
        setOpenModal(false);
        navigation.reset({
            index: 0,
            routes: [{ name: 'home' }],
        });
    };

    return (
        <Modal
            visible={openModal}
            transparent
            animationType="fade"
            onRequestClose={handleGoHome}
        >
            <View style={{
                flex: 1,
                backgroundColor: 'rgba(0,0,0,0.5)',
                justifyContent: 'center',
                alignItems: 'center',
            }}>
                <View style={{
                    backgroundColor: '#fff',
                    borderRadius: 16,
                    padding: 28,
                    alignItems: 'center',
                    width: 320,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.2,
                    shadowRadius: 8,
                    elevation: 8,
                }}>
                    <Text style={{
                        fontSize: 22,
                        fontWeight: 'bold',
                        color: '#2ecc71',
                        marginBottom: 6,
                        textAlign: 'center',
                    }}>
                        Session Booked
                    </Text>
                    <Text style={{
                        fontSize: 16,
                        color: '#333',
                        marginBottom: 18,
                        textAlign: 'center',
                    }}>
                        Your session has been booked successfully!
                    </Text>
                    <FastImage
                        source={IMAGES.POPULAR_CONSULTANT_GIFT_SENT_GIF}
                        style={{ height: 180, width: 220, marginBottom: 18 }}
                        resizeMode="contain"
                    />
                    <TouchableOpacity
                        onPress={handleGoHome}
                        style={{
                            backgroundColor: '#D32F2F',
                            borderRadius: 8,
                            paddingVertical: 10,
                            paddingHorizontal: 32,
                            marginTop: 8,
                        }}
                        activeOpacity={0.85}
                    >
                        <Text style={{
                            color: '#fff',
                            fontSize: 16,
                            fontWeight: '600',
                            letterSpacing: 0.5,
                        }}>
                            Go Home
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};