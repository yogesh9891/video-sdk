import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Button, FlatList, Alert } from 'react-native'
import React, { useEffect, useState } from 'react'
import { Formik } from 'formik'
import * as Yup from 'yup'
import { UnifiedDatePicker } from '../../components/DatePicker'

import { AutoCompleteText } from '../styled'
import controller from '../../utils/controller/_index'

const validationSchema = Yup.object().shape({
    firstName: Yup.string().required('First name is required'),
    lastName: Yup.string(),
    phoneNumber: Yup.string()
        .matches(/^\d{10}$/, 'Phone number must be exactly 10 digits')
        .required('Phone number is required'),
    gender: Yup.string().required('Gender is required'),
    dateOfBirth: Yup.string().required('Date of birth is required'),
    timeOfBirth: Yup.string().required('Time of birth is required'),
    placeOfBirth: Yup.string().required('Place of birth is required'),
    maritalStatus: Yup.string().required('Marital status is required'),
});

export default function QuickForm({ onSubmit }) {
    // const { mode, consultantId, coupon } = route.params;
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);
    const maritalStatusOptions = ['Single', 'Married', 'Divorced', 'Widowed'];
    const formikRef = React.useRef();
    const [previousForms, setPreviousForms] = useState([]);

    const handleSubmit = async (values) => {
        if (!values.placeLatLong?.lat || !values.placeLatLong?.long) {
            formikRef.current?.setFieldError('placeOfBirth', 'Please select from list');
            return;
        }

        onSubmit({
            ...values,
            sessionMeta: 'chat'
        });

    };

    const setPrefilled = (_prefilled) => {
        formikRef.current?.setValues(_prefilled);
    }

    useEffect(() => {
        (async () => {
            const { success, data, message } = await controller.sessions.getPreviousForms()
            if (success) {
                setPreviousForms((data?.length > 0) ? data : []);
            } else {
                setPreviousForms([]);
            }
        })();
    }, []);

    return <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 60 }}
        style={styles.container}>
        {previousForms?.length > 0 && <FlatList
            horizontal
            style={{ marginBottom: 18 }}
            data={previousForms}
            ListFooterComponent={() => (
                <TouchableOpacity onPress={() => setPrefilled({})} style={{ height: 70, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', width: 70, alignItems: 'center', justifyContent: 'center', borderRadius: 100, marginHorizontal: 10 }}>
                    <Text style={{ fontSize: 28, color: '#000' }}>+</Text>
                </TouchableOpacity>
            )}
            renderItem={({ item }) => (
                <TouchableOpacity onPress={() => setPrefilled(item?.request_form)} style={{ height: 70, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', width: 70, alignItems: 'center', justifyContent: 'center', borderRadius: 100, marginHorizontal: 10 }}>
                    <Text style={{ fontSize: 28, color: '#000' }}>{item?.request_form?.firstName?.slice(0, 1)}</Text>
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
                maritalStatus: ''
            }}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
        >
            {({ handleChange, handleSubmit, values, errors, touched, setFieldValue }) => (
                <View>
                    <Text style={styles.label}>First Name*</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Enter"
                        onChangeText={handleChange('firstName')}
                        value={values.firstName}
                        placeholderTextColor="#black"
                    />

                    {errors.firstName && touched.firstName &&
                        <Text style={styles.errorText}>{errors.firstName}</Text>
                    }

                    <Text style={styles.label}>Last Name</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Enter (Optional)"
                        onChangeText={handleChange('lastName')}
                        value={values.lastName}
                        placeholderTextColor="#black"
                    />

                    <Text style={styles.label}>Phone Number*</Text>
                    <View style={styles.phoneContainer}>
                        <Text style={styles.countryCode}>🇮🇳 +91</Text>
                        <TextInput
                            style={styles.phoneInput}
                            placeholder="Enter phone number"
                            onChangeText={handleChange('phoneNumber')}
                            value={values.phoneNumber}
                            keyboardType="numeric"
                            placeholderTextColor="#black"
                        />
                    </View>
                    <Text style={styles.disclaimer}>*Relax, your number won't be shared with Astrologer*</Text>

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
                                <Text>{gender}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.label}>Date of Birth*</Text>
                    <TouchableOpacity
                        style={styles.input}
                        onPress={() => setShowDatePicker(true)}
                    >
                        <Text style={{ color: '#000' }}>{values.dateOfBirth || 'Select Date'}</Text>
                    </TouchableOpacity>
                    <UnifiedDatePicker
                        isVisible={showDatePicker}
                        setIsVisible={setShowDatePicker}
                        mode="date"
                        value={values.dateOfBirth || null}
                        onConfirm={(date, formatted) => {
                            setFieldValue('dateOfBirth', formatted);
                        }}
                        dateFormat="iso"
                    />

                    <Text style={styles.label}>Time of Birth*</Text>
                    <TouchableOpacity
                        style={styles.input}
                        onPress={() => setShowTimePicker(true)}
                    >
                        <Text style={{ color: '#000' }}>{values.timeOfBirth || 'Select Time'}</Text>
                    </TouchableOpacity>
                    <UnifiedDatePicker
                        isVisible={showTimePicker}
                        setIsVisible={setShowTimePicker}
                        mode="time"
                        value={values.timeOfBirth ? new Date(`2000-01-01T${values.timeOfBirth}`) : null}
                        onConfirm={(date, formatted) => {
                            setFieldValue('timeOfBirth', formatted);
                        }}
                        timeFormat="12h"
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

                    <TouchableOpacity
                        style={styles.confirmButton}
                        onPress={handleSubmit}
                    >
                        <Text style={styles.confirmButtonText}>Confirm</Text>
                    </TouchableOpacity>
                </View>
            )}
        </Formik>
    </ScrollView>
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16
    },
    label: {
        fontSize: 16,
        marginBottom: 8,
        fontWeight: '500',
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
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
        alignItems: 'center',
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
});