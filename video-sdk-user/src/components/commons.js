import React, { useImperativeHandle, useState, useEffect } from "react";
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View, TextInput, Alert, Dimensions, Modal } from "react-native";
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { CloseIcon, DeleteIcon, PollIcon } from "../utils/icons";
import axios from "axios";
import { CHAT_SOCKET_URI } from "../utils/constant";
import { showToast } from "../utils/commons";
import DatePicker from "react-native-date-picker";

const { width } = Dimensions.get('window');
export const QuickMenu = React.forwardRef(({ Icon, menus = _menus }, ref) => {
    const [menuVisible, setMenuVisible] = useState(false);
    const animation = useSharedValue(0);

    const toggleMenu = () => {
        if (!menuVisible) {
            setMenuVisible(true);
            animation.value = withTiming(1, {
                duration: 300
            });
        } else {
            animation.value = withTiming(0, {
                duration: 300
            }, () => {
                runOnJS(setMenuVisible)(false);
            });
        }
    };

    const closeMenu = () => {
        if (menuVisible) {
            animation.value = withTiming(0, {
                duration: 300
            }, () => {
                runOnJS(setMenuVisible)(false);
            });
        }
    };

    useImperativeHandle(ref, () => ({
        closeMenu
    }));

    const animatedStyle = useAnimatedStyle(() => {
        return {
            opacity: animation.value,
            transform: [{
                translateY: interpolate(
                    animation.value,
                    [0, 1],
                    [-20, 0]
                )
            }]
        };
    });

    return (
        <View style={[toggleMenuStyle.menuContainer]}>
            <TouchableOpacity onPress={toggleMenu}>
                {Icon}
            </TouchableOpacity>
            {menuVisible && (
                <Animated.View style={[
                    toggleMenuStyle.menuContent,
                    { right: -10 },
                    animatedStyle
                ]}>
                    <View style={{ position: 'absolute', right: 0, top: -19.8 }}>
                        <Svg width="54" height="20" viewBox="0 0 55 20">
                            <Path
                                d="M0 20 L55 20 L55 0 Q45 10 27.5 10 Q10 10 0 20 Z"
                                fill="#BA3030"
                            />
                        </Svg>
                    </View>
                    {menus.map((_menu, index) => (
                        _menu?.type === 'header' ?
                            <Text style={toggleMenuStyle.menuHeader}>{_menu.label}</Text>
                            :
                            <TouchableOpacity
                                disabled={_menu?.disabled}
                                key={index}
                                onPress={() => {
                                    _menu?.onPress()
                                    closeMenu()
                                }}
                                style={[toggleMenuStyle.menuItem, { backgroundColor: _menu?.disabled ? '#ccc' : '#BA3030' }]}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                    {_menu.icon}
                                    <Text style={{ color: '#fff', fontWeight: '500' }}>{_menu.label}</Text>
                                </View>
                            </TouchableOpacity>
                    ))}
                </Animated.View>
            )}
        </View>
    );
});


const toggleMenuStyle = StyleSheet.create({
    menuContainer: {
        position: 'relative',
    },
    toggleIcon: {
        width: 24,
        height: 24,
    },
    menuContent: {
        position: 'absolute',
        top: 36,
        backgroundColor: '#fff',
        borderTopLeftRadius: 16,
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
        overflow: 'hidden',
        paddingBottom: 0,
        minWidth: 150,
        elevation: 8,
        zIndex: 1000
    },
    menuItem: {
        paddingVertical: 10,
        paddingHorizontal: 18,
        backgroundColor: '#BA3030',
        borderBottomWidth: 0.5,
        borderBottomColor: '#fff',
    },
    menuHeader: {
        fontSize: 10,
        backgroundColor: '#DE6868',
        color: '#fff',
        fontWeight: '500',
        paddingVertical: 12,
        paddingHorizontal: 12,

    }
});


export const Empty = () => {
    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', marginVertical: 120 }}>
            <Text style={{ fontWeight: '500' }}>No data found!</Text>
        </View>
    );
};


export const ToolMenu = ({ onSelectTool }) => {
    const _menu = [
        { label: 'Poll', Icon: PollIcon },
        // { label: 'Poll 2', Icon: PollIcon },
    ]
    return <View style={{ backgroundColor: '#fff', padding: 10, height: 200 }}>
        <FlatList
            data={_menu}
            keyExtractor={(item) => item.label}
            numColumns={2}
            contentContainerStyle={{ flexGrow: 1 }}
            style={{ width: '100%' }}
            ItemSeparatorComponent={() => <View style={{ height: 10, backgroundColor: '#fff' }} />}
            renderItem={({ item }) => (
                <TouchableOpacity
                    key={item.label}
                    onPress={() => onSelectTool(item.label)}
                    style={{
                        flex: 1,
                        paddingVertical: 10,
                        paddingHorizontal: 18,
                        borderBottomWidth: 0.5,
                        borderBottomColor: '#fff',
                        minWidth: 0,
                        backgroundColor: '#fff',
                        margin: 10,
                        // Shadow for iOS
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.2,
                        shadowRadius: 1,
                        // Shadow for Android
                        elevation: 1,
                        borderRadius: 10
                    }}
                >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <item.Icon w={34} />
                        <Text style={{ color: '#000', fontSize: 18 }}>{item.label}</Text>
                    </View>
                </TouchableOpacity>
            )}
        />
    </View>
};

export const PollTool = ({ onSubmit, onClose }) => {
    const [question, setQuestion] = useState('');
    const [options, setOptions] = useState(['']);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const addOption = () => {
        setOptions([...options, '']);
    };

    const updateOption = (index, value) => {
        const newOptions = [...options];
        newOptions[index] = value;
        setOptions(newOptions);
    };

    const removeOption = (index) => {
        if (options.length > 1) {
            const newOptions = options.filter((_, i) => i !== index);
            setOptions(newOptions);
        }
    };

    const handleSubmit = () => {
        if (!question.trim()) {
            Alert.alert('Error', 'Please enter a question');
            return;
        }

        const validOptions = options.filter(opt => opt.trim());
        if (validOptions.length < 2) {
            Alert.alert('Error', 'Please add at least 2 options');
            return;
        }

        setIsSubmitting(true);
        onSubmit({ question, options: validOptions });
        setIsSubmitting(false);
    };

    return (
        <View style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center'
        }}>
            <View style={{
                width: '90%',
                backgroundColor: '#fff',
                borderRadius: 16,
                padding: 20,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 8,
                elevation: 5
            }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 16, color: '#000' }}>Create Poll</Text>
                    <TouchableOpacity
                        style={{
                            top: -10
                        }}
                        onPress={() => onClose?.()}>
                        <CloseIcon w={34} c="#000" />
                    </TouchableOpacity>
                </View>

                {/* Question Input */}
                <TextInput
                    style={{
                        borderWidth: 1,
                        borderColor: '#ddd',
                        borderRadius: 8,
                        padding: 12,
                        marginBottom: 16,
                        fontSize: 16,
                        color: '#000'
                    }}
                    placeholder="Enter your question"
                    placeholderTextColor="#000"
                    value={question}
                    onChangeText={setQuestion}
                />

                {/* Options List */}
                <Text style={{ fontSize: 16, fontWeight: '500', marginBottom: 8, color: '#000' }}>Options</Text>
                {options.map((option, index) => (
                    <View key={index} style={{ flexDirection: 'row', marginBottom: 8, alignItems: 'center' }}>
                        <TextInput
                            style={{
                                flex: 1,
                                borderWidth: 1,
                                borderColor: '#ddd',
                                borderRadius: 8,
                                padding: 12,
                                fontSize: 16,
                                color: '#000'
                            }}
                            placeholder={`Option ${index + 1}`}
                            placeholderTextColor="#000"
                            value={option}
                            onChangeText={(value) => updateOption(index, value)}
                        />
                        {options.length > 1 && (
                            <TouchableOpacity
                                onPress={() => removeOption(index)}
                                style={{
                                    padding: 8,
                                    marginLeft: 8,
                                    borderRadius: 8
                                }}
                            >
                                <DeleteIcon w={34} c="#000" />
                            </TouchableOpacity>
                        )}
                    </View>
                ))}

                {/* Add Option Button */}
                <TouchableOpacity
                    onPress={addOption}
                    style={{
                        backgroundColor: '#4CAF50',
                        padding: 12,
                        borderRadius: 8,
                        alignItems: 'center',
                        marginBottom: 16
                    }}
                >
                    <Text style={{ color: 'white', fontSize: 16 }}>Add Option</Text>
                </TouchableOpacity>

                {/* Submit Button */}
                <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={isSubmitting}
                    style={{
                        backgroundColor: '#2196F3',
                        padding: 12,
                        borderRadius: 8,
                        alignItems: 'center'
                    }}
                >
                    <Text style={{ color: 'white', fontSize: 16 }}>
                        {isSubmitting ? 'Creating Poll...' : 'Create Poll'}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

export const PollShow = ({ currentUser, ...props }) => {
    const _currentUserId = currentUser._id;

    // Extract poll data from props
    const { question, options, responses } = props.specialType;

    // Find if current user has already responded
    const userResponse = responses?.find(
        (resp) => resp.userId?.toString?.() === _currentUserId?.toString?.()
    );
    const initialSelectedOptionId = userResponse?.selectedOptionId || null;

    // Local state for selection if user hasn't voted yet
    const [selectedOptionId, setSelectedOptionId] = useState(initialSelectedOptionId);

    const hasVoted = !!initialSelectedOptionId;

    const handleOptionSelect = async (optionId) => {
        // Prevent changing vote if already voted or if this option is already selected
        if (hasVoted || selectedOptionId === optionId) return;
        setSelectedOptionId(optionId);
        const { data: { success } } = await axios.post(
            `${CHAT_SOCKET_URI}/api/chats/update-poll-vote`,
            {
                userId: _currentUserId,
                messageId: props._id,
                optionId: optionId
            }
        );
        if (success) {
            showToast('Voted successfully!');
        } else {
            showToast('Something went wrong!');
        }
    };

    return (
        <View style={{ padding: 8, width: width * 0.7 }}>
            <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 8, color: '#000' }}>{question}</Text>
            {options.map((option, index) => {
                const isSelected = option.id === selectedOptionId;
                return (
                    <TouchableOpacity
                        key={option.id || index}
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginBottom: 6,
                            backgroundColor: isSelected ? '#D1E7DD' : '#F3F4F6',
                            borderRadius: 8,
                            padding: 8,
                            opacity: hasVoted ? 0.7 : 1,
                        }}
                        disabled={hasVoted || isSelected}
                        onPress={() => handleOptionSelect(option.id)}
                        activeOpacity={0.7}
                    >
                        <View
                            style={{
                                width: 18,
                                height: 18,
                                borderRadius: 9,
                                borderWidth: 2,
                                borderColor: isSelected ? '#2196F3' : '#B0B0B0',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: 10,
                                backgroundColor: isSelected ? '#2196F3' : 'transparent',
                            }}
                        >
                            {isSelected && (
                                <View
                                    style={{
                                        width: 10,
                                        height: 10,
                                        borderRadius: 5,
                                        backgroundColor: '#fff',
                                    }}
                                />
                            )}
                        </View>
                        <Text style={{ flex: 1, fontSize: 15, color: '#222' }}>{option.text}</Text>
                        <Text style={{ marginLeft: 10, color: '#000', fontSize: 13 }}>
                            {option?.totalVotes || 0} vote{(option?.totalVotes === 1 || option?.totalVotes === 0) ? '' : 's'}
                        </Text>
                    </TouchableOpacity>
                );
            })}
            {selectedOptionId && hasVoted && (
                <Text style={{ color: '#2196F3', marginTop: 8, fontSize: 13 }}>
                    You voted for : {options.find(opt => opt.id === selectedOptionId)?.text}
                </Text>
            )}
            {selectedOptionId && !hasVoted && (
                <Text style={{ color: '#2196F3', marginTop: 8, fontSize: 13 }}>
                    You voted for : {options.find(opt => opt.id === selectedOptionId)?.text}
                </Text>
            )}
        </View>
    );
};

export const DatePickerModal = ({ showDatePicker, setShowDatePicker, getValidDate, values, setFieldValue, mode }) => {
    const [selectedDate, setSelectedDate] = useState(null);

    useEffect(() => {
        if (showDatePicker) {
            // Handle both cases: when values is an object or when it's just a string value
            const currentValue = typeof values === 'object'
                ? (mode === 'date' ? values.dateOfBirth : values.timeOfBirth)
                : values;

            if (getValidDate) {
                setSelectedDate(getValidDate(currentValue));
            } else {
                setSelectedDate(currentValue);
            }
        }
    }, [showDatePicker, values, mode, getValidDate]);

    const handleDateChange = (date) => {
        if (date) {
            setSelectedDate(date);
            const fieldName = mode === 'date' ? 'dateOfBirth' : 'timeOfBirth';
            let formattedDate;

            if (mode === 'date') {
                formattedDate = date.toISOString().split('T')[0];
            } else {
                // For time mode, format as HH:MM AM/PM
                const hours = date.getHours();
                const minutes = date.getMinutes().toString().padStart(2, '0');
                const ampm = hours >= 12 ? 'PM' : 'AM';
                const displayHours = hours % 12 || 12; // Convert to 12-hour format
                formattedDate = `${displayHours}:${minutes} ${ampm}`;
            }

            setFieldValue(fieldName, formattedDate);
        }
    };

    const handleDone = () => {
        setShowDatePicker(false);
    };

    // Get the current value for display
    const getCurrentValue = () => {
        if (typeof values === 'object') {
            return mode === 'date' ? values.dateOfBirth : values.timeOfBirth;
        }
        if (getValidDate) {
            return getValidDate(values);
        }
        return values;
    };

    const _date = selectedDate || getCurrentValue();

    return (
        <Modal
            transparent={true}
            animationType="slide"
            visible={showDatePicker}
            onRequestClose={() => setShowDatePicker(false)}
        >
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' }}>
                <View style={{ backgroundColor: '#fff', margin: 20, borderRadius: 10, padding: 20 }}>
                    <DatePicker
                        mode={mode}
                        timeZoneOffsetInMinutes={5.5 * 60}
                        date={_date}
                        onDateChange={handleDateChange}
                    />
                    <TouchableOpacity onPress={handleDone} style={{ marginTop: 10, alignItems: 'center' }}>
                        <Text style={{ color: '#D32F2F', fontWeight: 'bold' }}>Done</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    )
}



export const CustomDatePickerModal = ({ isVisible, setIsVisible, mode = 'date', onConfirm }) => {
    const [selectedDate, setSelectedDate] = useState(new Date());
    const handleDone = () => {
        if (mode === 'date') {
            const _readableDate = selectedDate.toLocaleDateString('en-US', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            })

            onConfirm(selectedDate, _readableDate)
        } else {
            const _readableDate = selectedDate.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            })

            onConfirm(selectedDate, _readableDate)
        }
        setIsVisible(false)
    };

    return (
        <Modal
            transparent={true}
            animationType="slide"
            visible={isVisible}
            onRequestClose={() => setIsVisible(false)}
        >
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)' }}>
                <View style={{ backgroundColor: '#fff', margin: 20, borderRadius: 10, padding: 20 }}>
                    <DatePicker
                        mode={mode}
                        timeZoneOffsetInMinutes={5.5 * 60}
                        date={selectedDate}
                        onDateChange={setSelectedDate}
                        theme="light"
                        style={{

                        }}
                        dividerColor="#000"
                    />
                    <TouchableOpacity onPress={handleDone} style={{ marginTop: 10, alignItems: 'center' }}>
                        <Text style={{ color: '#D32F2F', fontWeight: 'bold' }}>Done</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    )
}
