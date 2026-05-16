import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Modal,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    Dimensions,
    ScrollView
} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import DatePicker from 'react-native-date-picker';
import { PrimaryButton } from './styled';

const { width } = Dimensions.get('screen');

const FormComponent = ({ submitText = '', fields, values = [], onSubmit, onChangeValues = null }) => {
    const [formState, setFormState] = useState(() => {
        const initialState = {};
        fields.forEach((field) => {
            if (field.type !== 'info') {
                const prefilled = values.find((value) => value.name === field.name);
                initialState[field.name] =
                    prefilled?.value ||
                    (field.type === 'select' && field.isMultiSelect
                        ? []
                        : field.type === 'date' || field.type === 'time'
                            ? null
                            : field.type === 'file'
                                ? null
                                : '');
            }
        });
        return initialState;
    });

    const [errors, setErrors] = useState({});
    const [dropdownVisible, setDropdownVisible] = useState(false);
    const [currentDropdownField, setCurrentDropdownField] = useState(null);
    const [buttonError, setButtonError] = useState(false);
    const [datePickerVisible, setDatePickerVisible] = useState(false);

    const handleInputChange = (name, value) => {
        setFormState((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: null }));
        if (onChangeValues) {
            onChangeValues({ ...formState, [name]: value })
        }
    };

    const validateField = (field, value) => {
        if (field.required && (value === null || value === '' || (Array.isArray(value) && value.length === 0))) {
            return `${field.label} is required.`;
        }
        if (field.validate) {
            if (field.validate.way instanceof RegExp && !field.validate.way.test(value)) {
                return field.validate.message;
            }
            if (typeof field.validate.way === 'function' && !field.validate.way(value)) {
                return field.validate.message;
            }
        }
        return null;
    };

    const handleSubmit = () => {
        const newErrors = {};
        fields.forEach((field) => {
            const error = validateField(field, formState[field.name]);
            if (error) {
                newErrors[field.name] = error;
            }
        });

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            setButtonError(true);
            setTimeout(() => setButtonError(false), 3000);
        } else {
            onSubmit(formState);
        }
    };

    const openDropdown = (field) => {
        setCurrentDropdownField(field);
        setDropdownVisible(true);
    };

    const closeDropdown = () => {
        setCurrentDropdownField(null);
        setDropdownVisible(false);
    };

    const selectDropdownValue = (field, value) => {
        if (field.isMultiSelect) {
            const selectedValues = formState[field.name] || [];
            if (selectedValues.includes(value)) {
                handleInputChange(
                    field.name,
                    selectedValues.filter((v) => v !== value)
                );
            } else {
                handleInputChange(field.name, [...selectedValues, value]);
            }
        } else {
            handleInputChange(field.name, value);
            closeDropdown();
        }
    };

    const openDatePicker = (field) => {
        setCurrentDropdownField(field);
        setDatePickerVisible(true);
    };

    const closeDatePicker = () => {
        setCurrentDropdownField(null);
        setDatePickerVisible(false);
    };

    const handleDateChange = (selectedDate) => {
        if (currentDropdownField) {
            closeDatePicker();
            if (selectedDate) {
                handleInputChange(currentDropdownField.name, selectedDate.toISOString());
            }
        }
    };

    const handleFilePicker = async (field) => {
        try {
            const result = await DocumentPicker.pick({
                type: field.fileTypes || [DocumentPicker.types.allFiles],
            });

            // Save the file's URI and name in the state
            handleInputChange(field.name, {
                uri: result[0].uri,
                name: result[0].name,
            });
        } catch (err) {
            if (DocumentPicker.isCancel(err)) {
                console.log('File selection was cancelled.');
            } else {
                console.error('Error picking file:', err);
            }
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
                <View style={{ flex: 1 }} >
                    {fields.map((field) => {
                        const isDisabled = values.find((value) => value.name === field.name)?.disabled;

                        return (
                            <View key={field.name} style={styles.fieldContainer}>
                                <Text style={styles.label}>{field.label}</Text>

                                {field.type === 'text' || field.type === 'number' ? (
                                    <TextInput
                                        style={[
                                            styles.input,
                                            isDisabled && styles.disabledInput,
                                            errors[field.name] && styles.inputError,
                                        ]}
                                        value={formState[field.name]}
                                        onChangeText={(value) => handleInputChange(field.name, value)}
                                        placeholder={field.label}
                                        keyboardType={field.type === 'number' ? 'numeric' : 'default'}
                                        editable={!isDisabled}
                                        autoComplete="off"
                                        autoCorrect={false}
                                    />
                                ) : field.type === 'radio' ? (
                                    <View style={styles.radioContainer}>
                                        {field.options.map((option) => (
                                            <TouchableOpacity
                                                key={option.value}
                                                style={[
                                                    styles.radioOption,
                                                    formState[field.name] === option.value && styles.radioSelected,
                                                ]}
                                                onPress={() => handleInputChange(field.name, option.value)}
                                                disabled={isDisabled}
                                            >
                                                <Text style={{ fontWeight: '400', fontSize: 12 }}>{option.label}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                ) : field.type === 'select' ? (
                                    <TouchableOpacity
                                        style={[
                                            styles.input,
                                            errors[field.name] && styles.inputError,
                                        ]}
                                        onPress={() => openDropdown(field)}
                                        disabled={isDisabled}
                                    >
                                        <Text style={{ paddingVertical: 3 }}>
                                            {field.isMultiSelect
                                                ? formState[field.name]?.map((val) =>
                                                    field.options.find((opt) => opt.value === val)?.label
                                                ).join(', ') || 'Select options'
                                                : field.options.find((option) => option.value === formState[field.name])
                                                    ?.label || 'Select an option'}
                                        </Text>
                                    </TouchableOpacity>
                                ) : field.type === 'date' || field.type === 'time' ? (
                                    <TouchableOpacity
                                        style={[
                                            styles.input,
                                            errors[field.name] && styles.inputError,
                                        ]}
                                        onPress={() => openDatePicker(field)}
                                        disabled={isDisabled}
                                    >
                                        <Text style={{ paddingVertical: 3 }}>
                                            {formState[field.name]
                                                ? field.type === 'date'
                                                    ? new Date(formState[field.name]).toLocaleDateString()
                                                    : new Date(formState[field.name]).toLocaleTimeString()
                                                : `Select a ${field.type}`}
                                        </Text>
                                    </TouchableOpacity>
                                ) : field.type === 'file' ? (
                                    <TouchableOpacity
                                        style={[
                                            styles.input,
                                            errors[field.name] && styles.inputError,
                                        ]}
                                        onPress={() => handleFilePicker(field)}
                                        disabled={isDisabled}
                                    >
                                        <Text style={{ paddingVertical: 3 }}>
                                            {formState[field.name]
                                                ? `Selected: ${formState[field.name].name}`
                                                : 'Choose a file'}
                                        </Text>
                                    </TouchableOpacity>
                                ) : field.type === 'info' ? field.content : null}

                                {errors[field.name] && <Text style={styles.error}>{errors[field.name]}</Text>}
                            </View>
                        );
                    })}

                    {/* Dropdown Modal */}
                    <Modal
                        transparent={true}
                        visible={dropdownVisible}
                        animationType="fade"
                        onRequestClose={closeDropdown}
                    >
                        <TouchableOpacity
                            style={styles.modalOverlay}
                            onPress={closeDropdown}
                        >
                            <View style={styles.dropdown}>
                                {currentDropdownField && (
                                    <FlatList
                                        data={currentDropdownField.options}
                                        keyExtractor={(item) => item.value || item.label}
                                        renderItem={({ item }) => (
                                            <TouchableOpacity
                                                style={[
                                                    styles.dropdownOption,
                                                    currentDropdownField.isMultiSelect &&
                                                    formState[currentDropdownField.name]?.includes(item.value) &&
                                                    styles.dropdownSelected,
                                                ]}
                                                onPress={() => selectDropdownValue(currentDropdownField, item.value)}
                                            >
                                                <Text style={styles.dropdownText}>{item.label}</Text>
                                            </TouchableOpacity>
                                        )}
                                    />
                                )}
                            </View>
                        </TouchableOpacity>
                    </Modal>

                    {/* Date/Time Picker */}
                    {datePickerVisible && currentDropdownField && (
                        <DatePicker
                            modal
                            open={datePickerVisible}
                            date={formState[currentDropdownField.name] ? new Date(formState[currentDropdownField.name]) : new Date()}
                            mode={currentDropdownField.type === 'date' ? 'date' : 'time'}
                            onConfirm={handleDateChange}
                            onCancel={closeDatePicker}
                        />
                    )}
                </View>

                <TouchableOpacity
                    style={[
                        styles.submitButton,
                        buttonError && styles.submitButtonError,
                    ]}
                    onPress={handleSubmit}
                >
                    <Text style={styles.submitButtonText}>{submitText || 'Continue'}</Text>
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, paddingVertical: 20, backgroundColor: '#fff', width: width - 24 },
    fieldContainer: { marginBottom: 12 },
    label: { fontSize: 16, fontWeight: '400', marginBottom: 5, marginLeft: 4 },
    input: { borderWidth: 0.5, borderColor: '#ccc', paddingVertical: 6, paddingHorizontal: 18, borderRadius: 10, backgroundColor: '#fff', width: '100%', elevation: 1 },
    inputError: { borderColor: 'red' },
    disabledInput: { backgroundColor: '#f0f0f0' },
    radioContainer: { flexDirection: 'row', flexWrap: 'wrap' },
    radioOption: { paddingVertical: 4, paddingHorizontal: 12, borderWidth: 1, borderColor: '#ccc', borderRadius: 100, marginRight: 10, marginBottom: 10 },
    radioSelected: { backgroundColor: '#cce5ff' },
    error: { color: 'red', marginTop: 5, fontSize: 12, textAlign: 'right' },
    modalOverlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.5)', },
    dropdown: { backgroundColor: '#fff', width: '100%', maxHeight: 400, borderRadius: 8, padding: 10, overflow: 'scroll' },
    dropdownOption: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#ccc' },
    dropdownSelected: { backgroundColor: '#cce5ff' },
    dropdownText: { fontSize: 16 },
    submitButton: { backgroundColor: '#4285F4', paddingVertical: 15, borderRadius: 10, alignItems: 'center', marginTop: 24, elevation: 4 },
    submitButtonError: { backgroundColor: 'red' },
    submitButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});

export default FormComponent;



// can be paased inputs
// const _fields = [{
//     name: 'name',
//     label: 'Full name',
//     type: 'text',
//     required: true,
//     validate: {
//         way: /^[A-Za-z]+$/,
//         message: 'Please enter correct name'
//     }
// }, {
//     name: 'gender',
//     label: 'Gender',
//     type: 'radio',
//     required: true,
//     options: [{ label: 'Male', value: 'male' }, { label: 'Female', value: 'female' }]
// }, {
//     name: 'age',
//     label: 'Your age',
//     type: 'number',
//     required: true,
//     validate: {
//         way: /^(?:[6-9]|[1-9][0-9])$/,
//         message: 'Please enter valid age'
//     }
// }, {
//     name: 'grade',
//     label: 'Your Grade',
//     type: 'select',
//     required: true,
//     isMultiSelect: false,
//     options: [{ label: 'select your grade', value: null, selected: true }, { label: '10th', value: '10' }, { label: '11th', value: '11' }, { label: '12th', value: '12' }]
// }, {
//     name: 'dob',
//     label: 'Date of birth',
//     type: 'date',
//     required: true,
//     validate: {
//         way: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[1-2][0-9]|3[0-1])T([0-1][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]\.\d{3}Z$/,
//         message: 'date of birth should less than 2012 year'
//     }
// }, {
//     name: 'time_dob',
//     label: 'Time of birth',
//     type: 'time',
//     required: true
// }, {
//     name: 'aadhar',
//     label: 'Aadharcard',
//     type: 'file',
//     required: true
// }]