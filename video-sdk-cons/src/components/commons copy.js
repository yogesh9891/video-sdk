import { Platform, NativeModules, Linking, StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import appEventEmitter from '../util/event-emitter';
import { ArrowRight } from '../util/icons';

export const TourTooltip = ({ isFirstStep, isLastStep, handleNext, handlePrev, handleStop, currentStep, ...props }) => {

    const _style = {};
    if (currentStep?.name === '1' || currentStep?.name === '2' || currentStep?.name === '3') {
        _style.marginTop = -20;
    } else if (currentStep?.name === '4' || currentStep?.name === '5' || currentStep?.name === '6') {
        _style.marginTop = -120;
    } else if (currentStep?.name === '7' || currentStep?.name === '8') {
        _style.marginTop = -120;
    }

    return <View style={{
        borderRadius: 16,
        padding: 18,
        ..._style,
        position: 'relative',
    }}>
        <TouchableOpacity
            style={{
                position: 'absolute',
                top: 16,
                right: 16,
                zIndex: 2,
                paddingVertical: 6,
                paddingHorizontal: 14,
                borderRadius: 4,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                borderWidth: 1,
                borderColor: "rgba(255, 255, 255, 0.67)",
                borderRadius: 100
            }}
            onPress={async () => {
                appEventEmitter.emit('listen_for_scrolling_stop', {
                    type: 'stop',
                    value: true
                });
                handleStop();
            }}>
            <Text style={{ color: '#fff', fontSize: 14, fontWeight: '400' }}>Skip</Text>
            <ArrowRight />
        </TouchableOpacity>
        {typeof currentStep?.text === 'string' ? <Text>{currentStep.text}</Text> : currentStep?.text}
        <View style={{
            flexDirection: 'row',
            gap: 24,
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 24
        }}>
            {!isFirstStep && (
                <TouchableOpacity
                    onPress={() => {
                        appEventEmitter.emit('listen_for_scrolling', {
                            type: 'prev',
                            orderScreen: Number(currentStep?.name),
                            callback: () => {
                                handlePrev()
                            },
                        })
                    }}
                >
                    <Text style={{ color: '#fff', fontSize: 16, fontWeight: '400', borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.67)', paddingBottom: 3 }}>PREVIOUS</Text>
                </TouchableOpacity>
            )}
            <TouchableOpacity
                style={{
                    backgroundColor: "#fff",
                    paddingVertical: 4,
                    paddingBottom: 5,
                    paddingHorizontal: 15,
                    paddingRight: 18,
                    borderRadius: 100
                }}
                onPress={() => {
                    if (isLastStep) {
                        appEventEmitter.emit('listen_for_scrolling_stop', {
                            type: 'stop',
                            value: true
                        });
                        handleStop();
                    } else {
                        appEventEmitter.emit('listen_for_scrolling', {
                            type: 'next',
                            orderScreen: Number(currentStep?.name),
                            callback: async () => {
                                handleNext();
                            },
                        });
                    }
                }}>
                <Text style={{ color: "#000", letterSpacing: 3, fontSize: 18, fontWeight: '400' }}>{isLastStep ? 'Finish' : 'Next'}</Text>
            </TouchableOpacity>
        </View>
    </View>
}


export const setStorageValue = async (key, value) => {
    try {
        if (typeof key !== 'string') {
            throw new Error("Key must be a string.");
        }
        const stringValue = JSON.stringify(value);
        await AsyncStorage.setItem(key, stringValue);
    } catch (error) {
        console.error("Error setting value in AsyncStorage:", error);
    }
};

export const getStorageValue = async (key) => {
    try {
        if (typeof key !== 'string') {
            throw new Error("Key must be a string.");
        }
        const stringValue = await AsyncStorage.getItem(key);
        return stringValue != null ? JSON.parse(stringValue) : null;
    } catch (error) {
        return null;
    }
};


function sumToSingleDigit(number) {
    let sum = 0;

    // Convert the number to a string to iterate over its digits
    while (number.toString().length > 1) {
        sum = 0;

        // Iterate over each digit of the number and add them to the sum
        for (let digit of number.toString()) {
            sum += parseInt(digit);
        }

        // Update the number with the sum
        number = sum;
    }

    // Once the number becomes a single-digit number, return it
    return number;
}

export const destinyPersonality = (props) => {
    const [day, mahina, saal] = (props || "0-0-0000").split('-');

    const date = String(day).padStart(2, '0');
    const month = String(mahina).padStart(2, '0');
    const year = String(saal).padStart(4, '0');
    // Calculate personality and destiny
    const personality = parseInt(date[0] || "0") + parseInt(date[1] || "0");
    const destiny =
        parseInt(month[0] || "0") +
        parseInt(month[1] || "0") +
        parseInt(personality || "0") +
        parseInt(year[0] || "0") +
        parseInt(year[1] || "0") +
        parseInt(year[2] || "0") +
        parseInt(year[3] || "0");

    // Ensure sumToSingleDigit is defined
    if (typeof sumToSingleDigit !== "function") {
        throw new Error("sumToSingleDigit is not defined");
    }

    // Return results
    return {
        personality: sumToSingleDigit(personality),
        destiny: sumToSingleDigit(destiny),
    };
}; 