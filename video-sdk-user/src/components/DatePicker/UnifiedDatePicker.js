/**
 * Unified Date Picker Component
 * 
 * A standardized date/time picker component that consolidates all date picker
 * implementations across the app. Supports both date and time selection with
 * consistent formatting and API.
 */

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Modal,
    StyleSheet,
    Platform,
} from 'react-native';
import DatePicker from 'react-native-date-picker';

/**
 * Unified Date Picker Component
 * 
 * @param {object} props
 * @param {boolean} props.isVisible - Whether the picker modal is visible
 * @param {function} props.setIsVisible - Function to control visibility
 * @param {string} props.mode - 'date' | 'time' | 'datetime'
 * @param {Date|string} props.value - Current date/time value
 * @param {function} props.onConfirm - Callback when date is confirmed (date, formattedString)
 * @param {function} props.onChange - Callback when date changes (for non-modal usage)
 * @param {Date} props.minimumDate - Minimum selectable date
 * @param {Date} props.maximumDate - Maximum selectable date
 * @param {string} props.dateFormat - Date format: 'iso' | 'locale' | 'custom'
 * @param {string} props.timeFormat - Time format: '12h' | '24h'
 * @param {string} props.placeholder - Placeholder text
 * @param {object} props.style - Container style
 * @param {object} props.pickerStyle - Picker style
 * @param {boolean} props.useModal - Whether to use modal (default: true)
 * @param {string} props.timeZoneOffset - Timezone offset in minutes (default: 5.5 * 60 for IST)
 * @param {string} props.theme - Picker theme: 'light' | 'dark' | 'auto'
 */
const UnifiedDatePicker = ({
    isVisible = false,
    setIsVisible,
    mode = 'date',
    value = null,
    onConfirm = null,
    onChange = null,
    minimumDate = null,
    maximumDate = null,
    dateFormat = 'iso', // 'iso' | 'locale' | 'custom'
    timeFormat = '12h', // '12h' | '24h'
    placeholder = null,
    style = {},
    pickerStyle = {},
    useModal = true,
    timeZoneOffset = 5.5 * 60, // IST default
    theme = 'light',
    ...otherProps
}) => {
    const [selectedDate, setSelectedDate] = useState(new Date());

    // Initialize selected date from value prop
    useEffect(() => {
        if (value) {
            if (value instanceof Date) {
                setSelectedDate(value);
            } else if (typeof value === 'string') {
                // Try to parse ISO string or other formats
                const parsed = new Date(value);
                if (!isNaN(parsed.getTime())) {
                    setSelectedDate(parsed);
                }
            }
        } else {
            setSelectedDate(new Date());
        }
    }, [value, isVisible]);

    /**
     * Format date based on mode and format preference
     */
    const formatDate = (date) => {
        if (!date) return '';

        if (mode === 'date') {
            switch (dateFormat) {
                case 'iso':
                    return date.toISOString().split('T')[0]; // YYYY-MM-DD
                case 'locale':
                    return date.toLocaleDateString('en-US', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric'
                    });
                default:
                    return date.toISOString().split('T')[0];
            }
        } else if (mode === 'time') {
            if (timeFormat === '24h') {
                return date.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false
                });
            } else {
                return date.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                });
            }
        } else if (mode === 'datetime') {
            const dateStr = dateFormat === 'iso'
                ? date.toISOString().split('T')[0]
                : date.toLocaleDateString('en-US', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric'
                });
            const timeStr = timeFormat === '24h'
                ? date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
                : date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
            return `${dateStr} ${timeStr}`;
        }
        return '';
    };

    /**
     * Handle date confirmation
     */
    const handleConfirm = (date) => {
        setSelectedDate(date);
        const formatted = formatDate(date);
        
        if (onConfirm) {
            onConfirm(date, formatted);
        }
        
        if (onChange) {
            onChange(date, formatted);
        }
        
        if (useModal && setIsVisible) {
            setIsVisible(false);
        }
    };

    /**
     * Handle date change (for non-modal usage)
     */
    const handleDateChange = (date) => {
        setSelectedDate(date);
        if (onChange) {
            const formatted = formatDate(date);
            onChange(date, formatted);
        }
    };

    /**
     * Handle cancel
     */
    const handleCancel = () => {
        if (setIsVisible) {
            setIsVisible(false);
        }
    };

    // If using modal, render modal wrapper
    if (useModal) {
        return (
            <Modal
                transparent={true}
                animationType="slide"
                visible={isVisible}
                onRequestClose={handleCancel}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, style]}>
                        <DatePicker
                            mode={mode}
                            date={selectedDate}
                            onDateChange={handleDateChange}
                            onConfirm={handleConfirm}
                            onCancel={handleCancel}
                            minimumDate={minimumDate}
                            maximumDate={maximumDate}
                            timeZoneOffsetInMinutes={timeZoneOffset}
                            theme={theme}
                            style={[styles.picker, pickerStyle]}
                            dividerColor="#000"
                            {...otherProps}
                        />
                        <View style={styles.buttonContainer}>
                            <TouchableOpacity
                                onPress={handleCancel}
                                style={[styles.button, styles.cancelButton]}
                            >
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => handleConfirm(selectedDate)}
                                style={[styles.button, styles.confirmButton]}
                            >
                                <Text style={styles.confirmButtonText}>Done</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        );
    }

    // Non-modal usage (inline)
    return (
        <View style={[styles.inlineContainer, style]}>
            <DatePicker
                mode={mode}
                date={selectedDate}
                onDateChange={handleDateChange}
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                timeZoneOffsetInMinutes={timeZoneOffset}
                theme={theme}
                style={[styles.picker, pickerStyle]}
                {...otherProps}
            />
        </View>
    );
};

/**
 * Date Picker Input Component
 * A wrapper that provides a touchable input with the picker modal
 * 
 * @param {object} props - Same as UnifiedDatePicker plus:
 * @param {string} props.displayValue - Display value (if different from formatted value)
 * @param {object} props.inputStyle - Style for the input touchable
 * @param {object} props.textStyle - Style for the input text
 */
export const DatePickerInput = ({
    displayValue = null,
    inputStyle = {},
    textStyle = {},
    placeholder = 'Select date',
    ...pickerProps
}) => {
    const [isVisible, setIsVisible] = useState(false);
    const [formattedValue, setFormattedValue] = useState(null);

    const handleConfirm = (date, formatted) => {
        setFormattedValue(formatted);
        if (pickerProps.onConfirm) {
            pickerProps.onConfirm(date, formatted);
        }
    };

    const displayText = displayValue || formattedValue || placeholder;

    return (
        <>
            <TouchableOpacity
                style={[styles.input, inputStyle]}
                onPress={() => setIsVisible(true)}
            >
                <Text style={[styles.inputText, !formattedValue && styles.placeholderText, textStyle]}>
                    {displayText}
                </Text>
            </TouchableOpacity>
            <UnifiedDatePicker
                {...pickerProps}
                isVisible={isVisible}
                setIsVisible={setIsVisible}
                onConfirm={handleConfirm}
            />
        </>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
    },
    modalContent: {
        backgroundColor: '#fff',
        margin: 20,
        borderRadius: 10,
        padding: 20,
        minWidth: 300,
    },
    picker: {
        width: '100%',
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 20,
        gap: 10,
    },
    button: {
        flex: 1,
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: '#f5f5f5',
    },
    confirmButton: {
        backgroundColor: '#D32F2F',
    },
    cancelButtonText: {
        color: '#666',
        fontWeight: '600',
        fontSize: 16,
    },
    confirmButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
    inlineContainer: {
        width: '100%',
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 12,
        borderRadius: 8,
        minHeight: 44,
        justifyContent: 'center',
    },
    inputText: {
        color: '#000',
        fontSize: 16,
    },
    placeholderText: {
        color: '#999',
    },
});

export default UnifiedDatePicker;

