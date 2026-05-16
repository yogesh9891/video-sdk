import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Dimensions,
    Image,
    Pressable,
    ActivityIndicator,
    TextInput,
    ScrollView,
} from 'react-native';
import PagerView from 'react-native-pager-view';
import { calculateRatings } from '../utils/functions/commons';
import { CloseIcon, CompletionRate, EmptyStarIcon, FullStarIcon, HalfStarIcon, RightArrowIcon } from '../utils/icons';
import axios from 'axios';
import CacheManager from '../utils/classes/cache-manager';
import { CACHE_KEYS } from '../utils/constant';
import BackgroundTimer from 'react-native-background-timer';

const { width } = Dimensions.get('window');

export const HighlightBG = ({ children, onPress = null, center = 'left' }) => {
    return <TouchableOpacity onPress={onPress}>
        <Text style={{ textAlign: center, backgroundColor: '#00DDB3', paddingHorizontal: 12, paddingVertical: 5, marginHorizontal: 12, marginVertical: 12, borderRadius: 4, fontWeight: '600', color: '#fff' }}>{children}</Text>
    </TouchableOpacity>
}

export const P = ({ children, center = 'center', style = {} }) => {
    return <Text style={{ fontSize: 12, color: '#6c757d', textAlign: center, ...style }}>{children}</Text>
}

export const P1 = ({ children }) => {
    return <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#343a40' }}>{children}</Text>
}

export const P2 = ({ children }) => {
    return <Text style={{ fontSize: 20, color: '#6c757d' }}>{children}</Text>
}

export const P3 = ({ children, center = 'center', style = {} }) => {
    return <Text style={{ fontSize: 16, color: '#6c757d', textAlign: center, ...style }}>{children}</Text>
}


export const PrimaryButton = ({ label = '', onPress = null, children, type = 'basic', btnStyle = {} }) => <TouchableOpacity
    style={[
        type === 'basic' ? styles.basicButton : null,
        type === 'danger' ? styles.dangerButton : null,
        btnStyle
    ]}
    onPress={onPress}>
    <Text style={styles.buttonText}>{children || label}</Text>
</TouchableOpacity>

export const Stepper = ({
    steps,
    activeState = 0,
    changeSlide,
    hideBottomBtn = false,
}) => {
    const [activeStep, setActiveStep] = useState(activeState);
    const pagerRef = React.useRef(null);

    // Memoize step indicators to prevent unnecessary recalculations
    const stepIndicators = useMemo(() => {
        return steps.map((step, index) => ({
            id: index,
            title: step.title,
            isActive: index === activeStep,
            isCompleted: index <= activeStep,
        }));
    }, [steps, activeStep]);

    useEffect(() => {
        // Sync PagerView to the initial activeState
        if (pagerRef.current) {
            pagerRef.current.setPage(activeState);
        }
    }, [activeState]);

    // Handle slide changes with optional validation
    const handleSlideChange = useCallback(
        async (targetStep) => {
            if (changeSlide) {
                const canChange = await changeSlide({ from: activeStep, to: targetStep });
                if (!canChange) return;
            }
            setActiveStep(targetStep);
            if (pagerRef.current) pagerRef.current.setPage(targetStep);
        },
        [activeStep, changeSlide]
    );

    return (
        <View style={stepperStyle.container}>
            {/* Step Indicators */}
            <View style={stepperStyle.stepIndicatorContainer}>
                {stepIndicators.map((step, index) => (
                    <View key={index} style={stepperStyle.stepWrapper}>
                        <View
                            style={[
                                stepperStyle.stepCircle,
                                step.isCompleted && stepperStyle.activeStepCircle,
                            ]}
                        >
                            <Text
                                style={[
                                    stepperStyle.stepNumber,
                                    step.isCompleted && stepperStyle.activeStepNumber,
                                ]}
                            >
                                {step.id + 1}
                            </Text>
                        </View>
                        {step.isActive && <Text style={stepperStyle.stepTitle}>{step.title}</Text>}
                        {index < steps.length - 1 && (
                            <View
                                style={[
                                    stepperStyle.stepLine,
                                    index < activeStep && stepperStyle.activeStepLine,
                                ]}
                            />
                        )}
                    </View>
                ))}
            </View>

            {/* Pager Content */}
            <PagerView
                style={stepperStyle.pagerView}
                ref={pagerRef}
                initialPage={activeState}
                scrollEnabled={false} // Disable swipe for controlled behavior
                onPageSelected={(e) => {
                    const targetStep = e.nativeEvent.position;
                    handleSlideChange(targetStep);
                }}
            >
                {steps.map((step, index) => (
                    <View key={index} style={stepperStyle.page}>
                        <View style={stepperStyle.stepBody}>{step.content}</View>
                    </View>
                ))}
            </PagerView>

            {/* Navigation Buttons */}
            {!hideBottomBtn && (
                <View style={stepperStyle.buttonContainer}>
                    <TouchableOpacity
                        style={[stepperStyle.button, activeStep === 0 && stepperStyle.disabledButton]}
                        onPress={() => handleSlideChange(activeStep - 1)}
                        disabled={activeStep === 0}
                    >
                        <Text style={stepperStyle.buttonText}>Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[
                            stepperStyle.button,
                            activeStep === steps.length - 1 && stepperStyle.finishButton,
                        ]}
                        onPress={() =>
                            activeStep < steps.length - 1
                                ? handleSlideChange(activeStep + 1)
                                : console.log('Stepper finished!')
                        }
                    >
                        <Text style={stepperStyle.buttonText}>
                            {activeStep === steps.length - 1 ? 'Finish' : 'Next'}
                        </Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
};

export const RatingComponent = ({ rating }) => {
    // Function to get the star icons based on the rating value
    const getStarIcons = (rating) => {
        // Full stars are the integer part of the rating
        const fullStars = Math.floor(rating);
        // Check if there's a half star (e.g., for ratings like 4.5, 3.5, etc.)
        const hasHalfStar = rating % 1 >= 0.5;
        // Empty stars are the remaining stars to make a total of 5
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

        const stars = [];

        // Add full stars
        for (let i = 0; i < fullStars; i++) {
            stars.push(<FullStarIcon c='#B4690E' w={12} key={`full-${i}`} />);
        }

        // Add half star if needed
        if (hasHalfStar) {
            stars.push(<HalfStarIcon c='#B4690E' w={16} key="half" />);
        }

        // Add empty stars
        for (let i = 0; i < emptyStars; i++) {
            stars.push(<EmptyStarIcon c='#B4690E' w={15} key={`empty-${i}`} />);
        }

        return stars;
    };

    return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            {getStarIcons(rating)}
        </View>
    );
};



export const CourseCard = ({ data, index, onCoursePress }) => {

    const { outComeIn5, total } = calculateRatings(data.ratings);

    return <Pressable onPress={() => onCoursePress(data)} style={[
        {
            width: "50%",
            position: "relative",
        },
        index % 2 === 0
            ? {
                paddingRight: 4,
            } : {
                paddingLeft: 4
            }
    ]}>
        <Image source={{ uri: data.banner }} style={{ height: 140, borderRadius: 4 }} />
        <Text style={{ marginTop: 4, fontSize: 12, fontWeight: '500' }} numberOfLines={2}>{data.title} </Text>
        <Text style={{ fontSize: 10 }}>{data.instructor}</Text>
        <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
            <Text style={{ fontSize: 15, fontWeight: '500' }}>{outComeIn5}</Text>
            <RatingComponent rating={outComeIn5} />
            <Text style={{ fontSize: 10 }}>({total})</Text>
        </View>

        {!data?.isPaid && <View style={{
            flexDirection: 'row', justifyContent: 'flex-start', position: 'absolute', top: 4, right: 4
        }}>
            <Text style={{ backgroundColor: '#ECEB98', paddingVertical: 3, paddingHorizontal: 12, fontWeight: '600', fontSize: 14, borderRadius: 4 }}>FREE</Text>
        </View>}
        {data?.isPaid && <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Text style={{ fontWeight: '600', fontSize: 18 }}>${data.price}</Text>
            <Text style={{ textDecorationLine: 'line-through' }}>${data.price}</Text>
        </View>}

        {data?.isBestSeller && <View style={{ flexDirection: 'row', justifyContent: 'flex-start', marginTop: 12 }}>
            <Text style={{ backgroundColor: '#ECEB98', paddingVertical: 3, paddingHorizontal: 12, fontWeight: '600', fontSize: 14 }}>Bestseller</Text>
        </View>}
    </Pressable>
}


export const CourseCardStat = ({ data, index, onCoursePress }) => {

    return <Pressable style={{ position: 'relative', borderWidth: 1, borderColor: '#C0C0C0', padding: 4, borderRadius: 4 }}
        onPress={() => onCoursePress(data)} >
        <View style={{ flexDirection: 'row', gap: 12 }}>
            <Image source={{ uri: data.banner }} style={{ height: 60, width: 120, borderRadius: 4 }} />
            <View>
                <Text style={{ fontSize: 16, fontWeight: '500' }}>{data.title} </Text>
                <Text style={{ fontSize: 10 }}>{data.instructor}</Text>
            </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 12, marginVertical: 4, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', }}>
                <Text style={{ fontWeight: '600', fontSize: 12 }}>Completion :</Text>
                <Text style={{ fontSize: 12 }}> 45%</Text>
            </View>
            <View style={{ flexDirection: 'row', }}>
                <Text style={{ fontWeight: '600', fontSize: 12 }}>Lectures :</Text>
                <Text style={{ fontSize: 12 }}> 2/12 (4h 11m)</Text>
            </View>
            <View style={{ flexDirection: 'row', }}>
                <Text style={{ fontWeight: '600', fontSize: 12 }}>Problems :</Text>
                <Text style={{ fontSize: 12 }}> 4/40</Text>
            </View>
        </View>
        <CompletionRate />
        <PrimaryButton
            onPress={() => onCoursePress(data)}
            label='Continue'
            btnStyle={{ paddingVertical: 4, marginTop: 8 }}
        />
    </Pressable>
}

export const TopicOverview = ({ data, index, onTopicPress }) => {
    const _arr = ['#FCFFC1', '#FFE893', '#FBB4A5', '#FB9EC6', '#F6D6D6', '#81BFDA', '#F5F0CD', '#A5DD9B', '#C5EBAA']
    return <View style={{ backgroundColor: _arr[index % 8], paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12 }}>
        <Text style={{ fontSize: 21, color: '#000', fontWeight: '600' }}>{data.topic}</Text>
        <Text style={{ marginTop: 8, fontSize: 10 }}>Lectures</Text>
        <View style={{ marginTop: 4 }}>
            {data?.lectures?.map((_lecture, idx) => <Pressable
                onPress={() => { onTopicPress(_lecture) }}
                style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}
                key={_lecture.title}>
                <Text style={{ fontSize: 18 }}>{_lecture.title}</Text>
                <RightArrowIcon w={14} />
            </Pressable>)}
        </View>
        <View style={{ marginTop: 8 }}>
            <Text style={{ fontWeight: '600' }}>6 Hrs 18 Mins</Text>
            <Text>{data?.lectures.length} Lessons</Text>
        </View>
    </View>
}

// styles



const stepperStyle = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 20,
        backgroundColor: '#fff',
    },
    stepIndicatorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    stepWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    stepCircle: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#ccc',
        justifyContent: 'center',
        alignItems: 'center',
    },
    activeStepCircle: {
        backgroundColor: '#4285F4',
    },
    stepNumber: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    activeStepNumber: {
        color: '#fff',
    },
    stepTitle: {
        marginLeft: 10,
        fontSize: 16,
        fontWeight: 'bold',
        color: '#4285F4',
    },
    stepLine: {
        height: 4,
        width: 40,
        backgroundColor: '#ccc',
        marginHorizontal: 5,
    },
    activeStepLine: {
        backgroundColor: '#4285F4',
    },
    pagerView: {
        flex: 1
    },
    page: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },
    stepTitleContent: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    stepBody: {
        fontSize: 16,
        textAlign: 'center',
        color: '#666',
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    button: {
        backgroundColor: '#4285F4',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        flex: 1,
        marginHorizontal: 5,
    },
    finishButton: {
        backgroundColor: '#34A853',
    },
    disabledButton: {
        backgroundColor: '#ccc',
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
});


export const AutoCompleteText = ({ value, onChange, error, touched, onPlaceSelection, _styles = {}, direction = 'bottom' }) => {
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const timeoutRef = useRef(null);

    const debounce = (func, delay) => {
        return (...args) => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
            timeoutRef.current = setTimeout(() => {
                func(...args);
            }, delay);
        };
    };

    const fetchPlaces = async (text) => {
        if (text.length < 2) {
            setSuggestions([]);
            setShowSuggestions(false);
            return;
        }

        setLoading(true);
        setShowSuggestions(true);
        try {
            const _cacheKey = `${CACHE_KEYS.places}_${text}`;
            const _cachedData = await CacheManager.getCache(_cacheKey);
            if (_cachedData) {
                setSuggestions(_cachedData);
                return;
            }
            const { data: { success, data, message } } = await axios.post('https://api.vedicmeet.com/api/users/commons/geo_details', { place: text });
            if (success) {
                await CacheManager.setCache(_cacheKey, data);
                setSuggestions(data || []);
            }
        } catch (error) {
        } finally {
            setLoading(false);
        }
    };

    const debouncedFetchPlaces = useCallback(
        debounce(fetchPlaces, 500),
        []
    );

    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    const handleCloseSuggestions = () => {
        setShowSuggestions(false);
        setSuggestions([]);
    };

    return (
        <View style={[styles.autocompleteContainer, _styles?.autocompleteContainer]}>
            <View style={styles.inputContainer}>
                <TextInput
                    style={[styles.input, styles.placeInput, _styles?.input]}
                    value={value}
                    onChangeText={(text) => {
                        onChange(text);
                        debouncedFetchPlaces(text);
                    }}
                    placeholder="Enter place of birth"
                    placeholderTextColor={'#4A4A4A80'}
                />
                {(loading || showSuggestions) && (
                    <TouchableOpacity
                        style={styles.closeButton}
                        onPress={handleCloseSuggestions}
                    >
                        {loading ? (
                            <ActivityIndicator size="small" color="#666" />
                        ) : (
                            <CloseIcon name="close" size={20} color="#666" />
                        )}
                    </TouchableOpacity>
                )}
            </View>

            {showSuggestions && suggestions.length > 0 && (
                <View style={[styles.suggestionsWrapper, { [direction === 'bottom' ? 'top' : 'bottom']: '100%' }]}>
                    <ScrollView
                        style={styles.suggestionsContainer}
                        nestedScrollEnabled={true}
                        keyboardShouldPersistTaps="handled"
                    >
                        {suggestions.map((place, index) => (
                            <TouchableOpacity
                                key={index}
                                style={styles.suggestionItem}
                                onPress={() => {
                                    onChange(place.label);
                                    onPlaceSelection(JSON.parse(place.value), place.label)
                                    handleCloseSuggestions();
                                }}
                            >
                                <Text style={styles.suggestionText}>{place.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
            )}
            {error && touched && <Text style={styles.errorText}>{error}</Text>}
        </View>
    );
};


const styles = StyleSheet.create({
    errorText: {
        color: 'red',
        fontSize: 12,
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
        color: '#000'
    },
    buttonText: {
        fontSize: 16,
        color: '#ffffff',
        fontWeight: '600',
    },
    basicButton: {
        backgroundColor: '#5783db',
        paddingVertical: 12,
        width: '100%',
        alignItems: 'center',
        borderRadius: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
        elevation: 5,
    },
    dangerButton: {
        backgroundColor: '#ED0800',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
        elevation: 5,
    },
    autocompleteContainer: {
        width: '100%',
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
        color: '#000',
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
    }
});



export const Timer = ({ isSpecialAudioEndless, seconds: initialSeconds, onTimerComplete, twoMinutesLeftTimer, style, color }) => {


    if (isSpecialAudioEndless) {
        return (
            <Text style={{ fontSize: 12, fontWeight: '600', color: color || '#000', textTransform: 'uppercase', ...style }}>
                Endless
            </Text>
        );
    }

    const [seconds, setSeconds] = useState(initialSeconds);
    const [showTimeOver, setShowTimeOver] = useState(false);
    const [twoMinWarningShown, setTwoMinWarningShown] = useState(false);
    const timerRef = useRef(null);

    useEffect(() => {
        // Reset timer when initialSeconds changes
        setSeconds(initialSeconds);
        setShowTimeOver(false);
        setTwoMinWarningShown(false);

        // Clear existing interval
        if (timerRef.current) {
            BackgroundTimer.clearInterval(timerRef.current);
        }

        // Start new timer with BackgroundTimer
        timerRef.current = BackgroundTimer.setInterval(() => {
            setSeconds(prev => {
                if (prev <= 0) {
                    BackgroundTimer.clearInterval(timerRef.current);
                    setShowTimeOver(true);
                    if (onTimerComplete) {
                        onTimerComplete();
                    }
                    return 0;
                }

                // Check for 2 minutes warning
                if (prev === 15 && !twoMinWarningShown) {
                    setTwoMinWarningShown(true);
                    twoMinutesLeftTimer?.();
                }

                return prev - 1;
            });
        }, 1000);

        return () => {
            if (timerRef.current) {
                BackgroundTimer.clearInterval(timerRef.current);
            }
        };
    }, [initialSeconds, onTimerComplete, twoMinutesLeftTimer]);

    const formatTime = (totalSeconds) => {
        if (totalSeconds >= 3600) {
            const hours = Math.floor(totalSeconds / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const seconds = totalSeconds % 60;
            return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
        const minutes = Math.floor(totalSeconds / 60);
        const remainingSeconds = totalSeconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    };


    return (
        <Text style={{ fontSize: 12, fontWeight: '600', color: color || '#000', textTransform: 'uppercase', ...style }}>
            {showTimeOver ? 'Chat Ended' : formatTime(seconds)}
        </Text>
    );
};


export const TimerText = ({ seconds, onCompleteText = null, style = {} }) => {
    const [timeLeft, setTimeLeft] = useState(seconds || 0);

    useEffect(() => {
        // Update timeLeft when seconds prop changes
        setTimeLeft(seconds || 0);
    }, [seconds]);

    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 0) {
                    clearInterval(timer);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [seconds]); // Reset timer when seconds changes

    const formatTime = (secs) => {
        if (typeof secs !== 'number' || isNaN(secs)) {
            return onCompleteText || 'Available';
        }

        const minutes = Math.floor(Math.abs(secs) / 60);
        const remainingSeconds = Math.abs(secs) % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    };

    return (
        <Text style={{ fontSize: 12, fontWeight: '600', color: '#000', ...style }}>
            {!seconds ? onCompleteText || 'Available' : timeLeft === 0 ? onCompleteText || 'Available' : formatTime(timeLeft)}
        </Text>
    );
};
