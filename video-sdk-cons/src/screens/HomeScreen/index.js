import { ActivityIndicator, View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, Alert,  Linking, Pressable, FlatList, Dimensions, SafeAreaView, KeyboardAvoidingView, Image, Platform, StatusBar, RefreshControl } from 'react-native'
import React, { useState, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux';
import ParentWrapper from '../../components/layouts/parent-wrapper';
import controller from '../../utils/controller/_index';
import { setAppStore, setUser } from '../../store/slices/user';
import { firebaseToken } from '../../utils/firebase';
import DatePicker from 'react-native-date-picker';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getDeviceId, getDeviceName } from '../../utils/devices';
import { checkBatteryOptimizationPermission, requestPermissions } from '../../utils/request-permissions';
import { _appScreens } from '../_names';
import { navigate } from '../_index';
import { AddIcon, AvailabilityIcon, CallIcon, ChatIcon, ExclamationIcon, FixedSessionIcon, PlayIcon2, RightArrowIcon } from '../../utils/icons';
import FastImage from 'react-native-fast-image';
import { API_URL } from '../../utils/constants';
import { _get, ENDPOINTS } from '../../constants/Networking';
import dayjs from 'dayjs';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import COLORS from '../../constants/Colors';
import { updateFCMToken } from '../../store/slices/AuthSlice';
import { useIsFocused } from '@react-navigation/native';
import { showToast } from '../../utils/functions/commons';
import { useVoipToken } from '../../utils/voip-notification';
import { useModal } from '../../hooks/useModal';
import Toast, { ErrorToast } from 'react-native-toast-message';
import { ShowInfoForPermissionBatteryOptimization } from '../../components/commons';
import HomeHeaderUnique from '../../components/uniques/header';
import { useLocalStorage } from '../../hooks/useStateStorage';
import DeviceInfo from 'react-native-device-info';
import { getStoreURL } from '../splash';




const SessionStatusSection = ({ statuses, onStatusToggle }) => {
    const { user } = useSelector((state) => state.user);
    const _lastKeyState = useRef(null);
    const [_showInfoState, _openShowInfoPermissionModal, _closeShowInfoPermissionModal, ShowInfoPermissionModal] = useModal();

    const statusItems = [
        // { key: 'canGoOffline', label: 'Can Consult Offline' },
        { key: 'isChatLive', label: 'Chat Call', Icon: ChatIcon },
        { key: 'isVoiceLive', label: 'Voice Call', Icon: CallIcon },
        // { key: 'isVideoLive', label: 'Video Call', Icon: VideoIcon },
        // { key: 'isGoLive', label: 'Can Go Live (Broadcast)' }
    ];

    const { height } = Dimensions.get('window');

    return (
        <View style={{}}>
            <ShowInfoPermissionModal extraStyles={{ height: height * 0.5 }}>
                <ShowInfoForPermissionBatteryOptimization
                    onConfirm={() => {
                        onStatusToggle(_lastKeyState.current);
                        _closeShowInfoPermissionModal();
                    }}
                    onClose={_closeShowInfoPermissionModal}
                />
            </ShowInfoPermissionModal>
            <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#000',
                marginBottom: 20,
                marginLeft: 12
            }}>Categories</Text>
            <View style={{
                gap: 16,
                backgroundColor: '#fff',
                borderRadius: 24,
                padding: 12,
                marginHorizontal: 12,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 4,
                elevation: 2
            }}>
                {statusItems.map(({ key, label, Icon }) => (
                    <View key={key} style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingVertical: 12,
                        paddingHorizontal: 12,
                        borderBottomWidth: key !== 'isVideoLive' ? 1 : 0,
                        borderBottomColor: '#eee'
                    }}>
                        <View style={{
                            flexDirection: 'column',
                            alignItems: 'flex-start',
                            gap: 4
                        }}>
                            <View style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 12
                            }}>
                                <Icon />
                                <Text style={{
                                    fontSize: 16,
                                    color: '#000',
                                    fontWeight: '500'
                                }}>{label}</Text>
                            </View>
                            {/* <View style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 4,
                                marginLeft: 30
                            }}>

                                <Text style={{
                                    fontSize: 12,
                                    color: '#C92F38',
                                    fontWeight: '400'
                                }}>
                                    {user?.price?.default || 20} coins/min
                                </Text>
                            </View> */}
                            {/* <View style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 12
                            }}>
                                <Icon />
                                <Text style={{
                                    fontSize: 16,
                                    color: '#000',
                                    fontWeight: '500'
                                }}>{label}</Text>
                            </View> */}
                            <View style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 4,
                                marginLeft: 30
                            }}>

                                <Text style={{
                                    fontSize: 12,
                                    color: '#C92F38',
                                    fontWeight: '400'
                                }}>
                                    {user?.price?.default || 20} ₹/min
                                </Text>
                            </View>
                        </View>
                        <TouchableOpacity
                            onPress={async () => {
                                if (Platform.OS === 'ios') {
                                    onStatusToggle(key);
                                } else {
                                    const isBatteryOptimizationGranted = await checkBatteryOptimizationPermission(); // if false its granted and if true its not granted
                                    if (!isBatteryOptimizationGranted) {
                                        onStatusToggle(key);
                                    } else {
                                        _lastKeyState.current = key;
                                        _openShowInfoPermissionModal();
                                    }
                                }
                            }}
                            style={{
                                width: 44,
                                height: 24,
                                backgroundColor: statuses && statuses[key] ? '#4CAF50' : '#E0E0E0',
                                borderRadius: 12,
                                justifyContent: 'center',
                                padding: 2
                            }}>
                            <View
                                style={{
                                    width: 20,
                                    height: 20,
                                    backgroundColor: '#fff',
                                    borderRadius: 10,
                                    transform: [{ translateX: statuses && statuses[key] ? 20 : 0 }]
                                }}
                            />
                        </TouchableOpacity>
                    </View>
                ))}
            </View>
        </View>
    );
};

const AvailabilitySection = () => {
    const { user } = useSelector((state) => state.user);
    const [data, setData] = useState({ chat: [], call: [], video: [] });
    const [loading, setLoading] = useState(false);
    const isFocused = useIsFocused();
    const fetchData = async () => {
        if (!user?._id) {
            return;
        }

        setLoading(true);
        const url = API_URL + ENDPOINTS.mainStack.fetchAvailability + user._id;

        try {
            const response = await _get(url);
            if (response.code == 200) {
                setData({
                    chat: response.result?.chat || [],
                    call: response.result?.call || [],
                    video: response.result?.video || [],
                });
            }
        } catch (error) {
            ErrorToast(error);
        }
        setLoading(false);
    };

    useEffect(() => {
        if (isFocused) {
            fetchData();
        }
    }, [isFocused]);
    const totalAvailabilities =
        data.chat?.reduce((acc, curr) => acc + (curr?.entries?.[0]?.time?.length || 0), 0) +
        data.call?.reduce((acc, curr) => acc + (curr?.entries?.[0]?.time?.length || 0), 0) +
        data.video?.reduce((acc, curr) => acc + (curr?.entries?.[0]?.time?.length || 0), 0);

    return (
        <View style={{
            paddingHorizontal: 20,
        }}>
            <Text style={{
                fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 14
            }}>Availability</Text>

            <TouchableOpacity
                onPress={() => {
                    navigate(_appScreens.categoryContainer)
                }}
                style={{
                    backgroundColor: '#fff',
                    borderRadius: 12,
                    padding: 20,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 8,
                    elevation: 2
                }}>
                <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12
                }}>
                    <AvailabilityIcon />
                    {loading ? (
                        <ActivityIndicator color="#C92F38" size="small" />
                    ) : (
                        <Text style={{
                            fontSize: 16,
                            color: '#666',
                            fontWeight: '500'
                        }}>{totalAvailabilities} Availabilities</Text>
                    )}
                </View>

                <TouchableOpacity
                    onPress={() => {
                        navigate(_appScreens.categoryContainer)
                    }}
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4
                    }}>
                    <AddIcon />
                    <Text style={{
                        fontSize: 14,
                        color: '#C92F38',
                        fontWeight: '600'
                    }}>Add</Text>
                </TouchableOpacity>
            </TouchableOpacity>
        </View>
    )
}

const SupportQuerySection = () => {
    const { user } = useSelector((state) => state.user);
    const [data, setData] = useState({ chat: [], call: [], video: [] });
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        if (!user?._id) {
            return;
        }

        setLoading(true);
        const url = API_URL + ENDPOINTS.mainStack.fetchAvailability + user._id;

        try {
            const response = await _get(url);
            if (response.code == 200) {
                setData({
                    chat: response.result?.chat || [],
                    call: response.result?.call || [],
                    video: response.result?.video || [],
                });
            }
        } catch (error) {
            ErrorToast(error);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, [user?._id]);
    const totalAvailabilities =
        data.chat?.reduce((acc, curr) => acc + (curr?.entries?.[0]?.time?.length || 0), 0) +
        data.call?.reduce((acc, curr) => acc + (curr?.entries?.[0]?.time?.length || 0), 0) +
        data.video?.reduce((acc, curr) => acc + (curr?.entries?.[0]?.time?.length || 0), 0);

    return (
        <View style={{
            paddingHorizontal: 20,
        }}>
            <Text style={{
                fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 14
            }}>Customer's Query</Text>

            <TouchableOpacity
                onPress={() => {
                    navigate(_appScreens.useSupportList)
                }}
                style={{
                    backgroundColor: '#fff',
                    borderRadius: 12,
                    padding: 20,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 8,
                    elevation: 2
                }}>
                <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12
                }}>
                    <ChatIcon />
                    {loading ? (
                        <ActivityIndicator color="#C92F38" size="small" />
                    ) : (
                        <Text style={{
                            fontSize: 16,
                            color: '#666',
                            fontWeight: '500'
                        }}>Customer's Query</Text>
                    )}
                </View>

                <TouchableOpacity
                    onPress={() => {
                        navigate(_appScreens.useSupportList)
                    }}
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4
                    }}>
                    <RightArrowIcon />

                </TouchableOpacity>
            </TouchableOpacity>
        </View>
    )
}

const QuickChatsNotesSection = () => {
    return <View style={{
        paddingHorizontal: 20
    }}>
        <Text style={{
            fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 14
        }}>Quick Notes</Text>

        <TouchableOpacity
            onPress={() => {
                navigate(_appScreens.QuickNotesScreen)
            }}
            style={{
                backgroundColor: '#fff',
                borderRadius: 12,
                padding: 20,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
                elevation: 2
            }}>
            <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12
            }}>
                <ChatIcon />
                <Text style={{
                    fontSize: 16,
                    color: '#666',
                    fontWeight: '500'
                }}>Quick Notes</Text>
            </View>

            <TouchableOpacity
                onPress={() => {
                    navigate(_appScreens.QuickNotesScreen)
                }}
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4
                }}>
                <RightArrowIcon />
            </TouchableOpacity>
        </TouchableOpacity>
    </View>
}

const FixedSessionModal = ({ visible, onClose, data }) => {
    if (!data) return null;
    const sessions = Array.isArray(data) ? data : [data];
    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={{
                        flex: 1,
                        justifyContent: 'flex-end'
                    }}
                >
                    <View style={{
                        backgroundColor: '#fff',
                        borderTopLeftRadius: 24,
                        borderTopRightRadius: 24,
                        height: '85%',
                        width: '100%',
                        overflow: 'hidden'
                    }}>
                        <View style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            paddingHorizontal: 20,
                            paddingTop: 20,
                            paddingBottom: 16,
                            borderBottomWidth: 1,
                            borderBottomColor: '#eee'
                        }}>
                            <Text style={{
                                fontSize: 18,
                                fontWeight: '600',
                                color: '#333'
                            }}>Fixed Sessions</Text>
                            <TouchableOpacity
                                onPress={onClose}
                                style={{
                                    padding: 8,
                                    marginRight: -8
                                }}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            >
                                <MaterialCommunityIcons name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>

                        {sessions.length === 0 || !sessions[0] ? (
                            <View style={{
                                flex: 1,
                                alignItems: 'center',
                                justifyContent: 'center',
                                paddingHorizontal: 20
                            }}>
                                <MaterialCommunityIcons
                                    name="calendar-clock"
                                    size={48}
                                    color="#666"
                                    style={{ marginBottom: 16 }}
                                />
                                <Text style={{
                                    fontSize: 16,
                                    color: '#666',
                                    textAlign: 'center',
                                    fontWeight: '500'
                                }}>You don't have any booked sessions</Text>
                            </View>
                        ) : (
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={{
                                    paddingHorizontal: 20,
                                    paddingTop: 12,
                                    paddingBottom: Platform.OS === 'ios' ? 40 : 20
                                }}
                                style={{
                                    flex: 1
                                }}
                            >
                                {sessions.map((session, index) => (
                                    <View
                                        key={index}
                                        style={{
                                            backgroundColor: session.status === 'completed' ? '#E8F5E9' : '#FFF5F5',
                                            borderRadius: 12,
                                            padding: 16,
                                            marginBottom: 12,
                                            borderLeftWidth: 4,
                                            borderLeftColor: session.status === 'completed' ? '#4CAF50' : '#FF5252'
                                        }}
                                    >
                                        <View style={{
                                            flexDirection: 'row',
                                            justifyContent: 'space-between',
                                            marginBottom: 8
                                        }}>
                                            <Text style={{
                                                fontSize: 16,
                                                fontWeight: '500',
                                                color: '#333'
                                            }}>{session?.title || 'Session'}</Text>
                                            <Text style={{
                                                fontSize: 14,
                                                color: session.status === 'completed' ? '#4CAF50' : '#FF5252',
                                                fontWeight: '500',
                                                textTransform: 'uppercase'
                                            }}>{session.status}</Text>
                                        </View>

                                        <View style={{
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            marginBottom: 8
                                        }}>
                                            <MaterialCommunityIcons
                                                name="clock-outline"
                                                size={16}
                                                color="#666"
                                                style={{ marginRight: 8 }}
                                            />
                                            <Text style={{
                                                fontSize: 14,
                                                color: '#666'
                                            }}>
                                                {dayjs(session.startTime, 'HH:mm').format('hh:mm A')} - {dayjs(session.timeTo, 'HH:mm').format('hh:mm A')}
                                            </Text>
                                        </View>

                                        <View style={{
                                            flexDirection: 'row',
                                            alignItems: 'center'
                                        }}>
                                            <MaterialCommunityIcons
                                                name="calendar"
                                                size={16}
                                                color="#666"
                                                style={{ marginRight: 8 }}
                                            />
                                            <Text style={{
                                                fontSize: 14,
                                                color: '#666'
                                            }}>
                                                {dayjs(session.date).format('DD MMM YYYY')}
                                            </Text>
                                        </View>
                                    </View>
                                ))}
                            </ScrollView>
                        )}
                    </View>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </Modal>
    );
};

const FixedSessionSection = ({ activeFixedSession = 0 }) => {
    const [modalVisible, setModalVisible] = useState(false);
    const [fixedSessionData, setFixedSessionData] = useState(null);
    const [loading, setLoading] = useState(false);
    const state = useSelector((state) => state.user);
    const checkConsultantFixedSessionAvailability = async () => {
        setLoading(true);
        try {
            const channelName = state.user._id;
            const response = await _get(API_URL + ENDPOINTS.mainStack.checkConsultantFixedSessionAvailability + `?id=${channelName}`);
            if (response && response.result) {
                setFixedSessionData(response.result);
                setModalVisible(true);
            } else {
                setFixedSessionData([]);
                setModalVisible(true);
            }
        } catch (error) {
            console.error("Error fetching sessions:", error);
            ErrorToast(error);
            setFixedSessionData([]);
            setModalVisible(true);
        }
        setLoading(false);
    };

    return (
        <View style={{
            paddingHorizontal: 20,
            marginTop: 24
        }}>
            <Text style={{
                fontSize: 16, fontWeight: '600', color: '#333',
                marginBottom: 16
            }}>Fixed Session</Text>

            <View style={{
                backgroundColor: '#fff',
                borderRadius: 24,
                padding: 20,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
                elevation: 2,
                position: 'relative'
            }}>
                {activeFixedSession ? (
                    <Text
                        key={activeFixedSession}
                        style={{
                            position: 'absolute',
                            top: -4,
                            right: -4,
                            fontSize: 16,
                            fontWeight: '600',
                            marginBottom: 16,
                            backgroundColor: '#C92F38',
                            padding: 4,
                            borderRadius: 100,
                            width: 30,
                            height: 30,
                            textAlign: 'center',
                            textAlignVertical: 'center',
                            color: '#fff'
                        }}
                    >
                        <Text style={{ color: '#fff' }}>{activeFixedSession}</Text>
                    </Text>
                ) : null}
                <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 8
                }}>
                    <View style={{
                        width: 64,
                        height: 64,
                        borderRadius: 32,
                        backgroundColor: '#FFF5F5',
                        justifyContent: 'center',
                        alignItems: 'center'
                    }}>
                        <FixedSessionIcon w={36} />
                    </View>
                    <View style={{
                        flex: 1,
                        marginLeft: 12
                    }}>
                        <Text style={{
                            fontSize: 16,
                            fontWeight: '600',
                            color: '#000',
                            marginBottom: 4
                        }}>Fixed Session</Text>
                        <Text style={{
                            fontSize: 14,
                            color: '#666',
                            lineHeight: 20,
                            flex: 1,
                            flexWrap: 'wrap'
                        }}>Fixed Session are scheduled consultations, where users book a time slot and pre-pay, with payment reflected in your wallet after the consultation</Text>
                    </View>
                </View>

                <TouchableOpacity
                    onPress={checkConsultantFixedSessionAvailability}
                    disabled={loading}
                    style={{
                        marginTop: 12,
                        paddingTop: 12,
                        borderTopWidth: 1,
                        borderTopColor: '#eee',
                        opacity: loading ? 0.7 : 1
                    }}>
                    {loading ? (
                        <ActivityIndicator color="#C92F38" />
                    ) : (
                        <Text style={{
                            fontSize: 14,
                            color: '#C92F38',
                            fontWeight: '600',
                            textAlign: 'center'
                        }}>Check booked sessions</Text>
                    )}
                </TouchableOpacity>
            </View>

            <FixedSessionModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                data={fixedSessionData?._fixedSession || []}
            />
        </View>
    );
}

const FreeTrialOfferSection = () => {
    const [modalVisible, setModalVisible] = useState(false);
    const onStatusMessage = () => {
        const statusBarHeight = StatusBar.currentHeight || 0;
        Toast.show({
            type: 'success',
            text1: "You are not allowed to turn off the free trial offer",
            text2: "Please connect to support",
            position: 'top',
            text2Style: {
                color: '#000',
                fontSize: 12,
                fontWeight: '600',
            },
            visibilityTime: 4000,
            topOffset: statusBarHeight - 30, // Move closer to status bar
            props: {
                style: {
                    backgroundColor: '#4CAF50',
                    borderRadius: 0, // Make it look like a notification banner
                    marginHorizontal: 0,
                    paddingHorizontal: 16,
                    paddingVertical: 16, // Increased padding for more space
                    borderLeftWidth: 4,
                    borderLeftColor: '#fff',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.25,
                    shadowRadius: 4,
                    elevation: 5,
                }
            }
        });
    };


    return (
        <>
            <View style={{
                paddingHorizontal: 20,
                marginTop: 24
            }}>
                <View style={{
                    backgroundColor: '#fff',
                    borderRadius: 24,
                    padding: 20,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 8,
                    elevation: 2
                }}>
                    <View style={{ flexDirection: 'column' }}>
                        <View style={{ flexDirection: 'row' }}>
                            <Text style={{
                                fontSize: 14,
                                fontWeight: '600',
                                color: '#666',
                                lineHeight: 20
                            }}>New Customer Offer</Text>
                            <TouchableOpacity
                                style={{ marginLeft: 10 }}
                                onPress={() => setModalVisible(true)}
                            >
                                <Image
                                    source={IMAGES.INFO_ICON}
                                    style={{ height: 22, width: 22 }}
                                    resizeMode="contain"
                                />
                            </TouchableOpacity>

                        </View>
                        <Text style={{
                            fontSize: 12,
                            color: '#666',
                        }}>@ 1 - For New Customers</Text>
                    </View>
                    <TouchableOpacity
                        onPress={onStatusMessage}
                        style={{
                            width: 44,
                            height: 24,
                            backgroundColor: '#4CAF50',
                            borderRadius: 12,
                            justifyContent: 'center',
                            padding: 2
                        }}>
                        <View
                            style={{
                                width: 20,
                                height: 20,
                                backgroundColor: '#fff',
                                borderRadius: 10,
                                transform: [{ translateX: 20 }]
                            }}
                        />
                    </TouchableOpacity>

                </View>
            </View>
            <Modal
                visible={modalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>New Customer Offer</Text>
                            <TouchableOpacity
                                onPress={() => setModalVisible(false)}
                                style={styles.closeButton}
                            >
                                <Text style={styles.closeButtonText}>×</Text>
                            </TouchableOpacity>
                        </View>
                        <View style={styles.modalBody}>
                            <Text style={{ color: 'black' }}>
                                New customers can choose a first consultation at ₹1 per minute for chat or ₹5 per minute for call, and both sessions can run unlimited time, controlled by the admin. For the second consultation, they can choose ₹5 per minute for chat/call or ₹99 for an unlimited session, also controlled by the admin. Consultants earn their agreed percentage from each consultation. These promotional offers stay on permanently to attract new customers and increase work; the toggle can’t be turned off.
                            </Text>
                        </View>
                    </View>
                </View>
            </Modal>
            {/* <View style={{
                backgroundColor: '#fff',
                borderRadius: 24,
                padding: 20,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
                elevation: 2
            }}>
                <View style={{ flexDirection: 'column' }}>
                    <View style={{ flexDirection: 'row' }}>
                        <Text style={{
                            fontSize: 14,
                            fontWeight: '600',
                            color: '#666',
                            lineHeight: 20
                        }}>Free Trial offer</Text>
                        <TouchableOpacity
                            style={{ marginLeft: 10 }}
                            onPress={() => setModalVisible(true)}
                        >
                            <Image
                                source={IMAGES.INFO_ICON}
                                style={{ height: 20, width: 20 }}
                                resizeMode="contain"
                            />
                        </TouchableOpacity>

                    </View>
                    <Text style={{
                        fontSize: 12,
                        color: '#666',
                    }}>@ 0 - For New Customers</Text>
                </View>
                <TouchableOpacity
                    onPress={onStatusMessage}
                    style={{
                        width: 44,
                        height: 24,
                        backgroundColor: '#4CAF50',
                        borderRadius: 12,
                        justifyContent: 'center',
                        padding: 2
                    }}>
                    <View
                        style={{
                            width: 20,
                            height: 20,
                            backgroundColor: '#fff',
                            borderRadius: 10,
                            transform: [{ translateX: 20 }]
                        }}
                    />
                </TouchableOpacity>


            </View> */}

            <Modal
                visible={modalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>New Customer Offer</Text>
                            <TouchableOpacity
                                onPress={() => setModalVisible(false)}
                                style={styles.closeButton}
                            >
                                <Text style={styles.closeButtonText}>×</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.modalBody}>
                            <Text style={{ color: 'black' }}>
                                New customers can choose a first consultation at ₹1 per minute for chat or ₹5 per minute for call, and both sessions can run unlimited time, controlled by the admin. For the second consultation, they can choose ₹5 per minute for chat/call or ₹99 for an unlimited session, also controlled by the admin. Consultants earn their agreed percentage from each consultation. These promotional offers stay on permanently to attract new customers and increase work; the toggle can’t be turned off.
                            </Text>
                        </View>
                    </View>
                </View>
            </Modal>
        </>

    )
}


const AutoBoostProfileSection = ({ statuses }) => {
    const [toggles, setToggles] = useState({
        isChatLive: false,
        isVoiceLive: false,
        isVideoLive: false
    });

    const handleToggle = async (key) => {
        const { success, message, data } = await controller.home.updateBoostStatus({
            key: key,
            value: !toggles[key]
        });
        if (!success) {
            showToast(message);
            return;
        } else {
            setToggles(prev => ({
                ...prev,
                [key]: !prev[key]
            }));
        }
    };

    useEffect(() => {
        setToggles({
            isChatLive: statuses?.isChatLive || false,
            isVoiceLive: statuses?.isVoiceLive || false,
            isVideoLive: statuses?.isVideoLive || false
        });
    }, [statuses]);

    return (
        <View style={{
            paddingHorizontal: 20,
            marginTop: 24
        }}>

            <View style={{
                backgroundColor: '#fff',
                borderRadius: 24,
                padding: 20,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
                elevation: 2
            }}>

                <View
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                    }}>
                    <FastImage
                        source={require('../../assets/gif/Boost.gif')}
                        style={{ height: 44, width: 44, marginTop: 10, marginLeft: 14 }}
                    />
                    <View
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 7,
                        }}>
                        <Text
                            style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                color: '#4A4A4A',
                                fontSize: 16,
                            }}>
                            Auto Boost
                        </Text>
                        <TouchableOpacity
                            style={{ marginLeft: 10 }}
                            onPress={() =>
                                navigate(_appScreens.BoostProfile)
                            }>
                            <Image
                                source={IMAGES.INFO_ICON}
                                style={{ height: 20, width: 20 }}
                                resizeMode="contain"
                            />
                        </TouchableOpacity>
                    </View>
                    <TouchableOpacity
                        style={{ marginTop: 6, marginRight: 16 }}
                        onPress={() => navigate('BoostOrderContainer')}>
                        <Image
                            source={IMAGES.HISTORY_ICON}
                            style={{ height: 21, width: 24 }}
                            resizeMode="contain"
                        />
                    </TouchableOpacity>
                </View>


                <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16
                }}>
                    <FastImage
                        source={{ uri: 'https://firebasestorage.googleapis.com/v0/b/occult-science-vedicmeet.appspot.com/o/apps%2Fassests%2Fauto-boost.png?alt=media' }}
                        style={{ width: 140, height: 140 }}
                    />
                </View>

                <View style={{ flexDirection: 'row' }}>
                    {[
                        { key: 'isChatLive', label: 'Chat' },
                        { key: 'isVoiceLive', label: 'Call' },
                        { key: 'isVideoLive', label: 'Video' }
                    ].map((item, index, arr) => (
                        <View key={item.key} style={{
                            gap: 6,
                            flex: 1,
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingVertical: 12,
                            borderTopWidth: 1,
                            borderTopColor: '#eee'
                        }}>
                            <View style={{
                                width: 44,
                                height: 24,
                                backgroundColor: toggles[item.key] ? '#4CAF50' : '#E0E0E0',
                                borderRadius: 12,
                                justifyContent: 'center',
                                padding: 2
                            }}>
                                <TouchableOpacity
                                    onPress={() => handleToggle(item.key)}
                                    style={{
                                        width: 20,
                                        height: 20,
                                        backgroundColor: '#fff',
                                        borderRadius: 10,
                                        transform: [{ translateX: toggles[item.key] ? 20 : 0 }]
                                    }}
                                />
                            </View>
                            <Text style={{
                                fontSize: 14,
                                color: '#000',
                                fontWeight: '500'
                            }}>{item.label}</Text>
                        </View>
                    ))}
                </View>
            </View>
        </View>
    )
}

export default function Screen() {

    const dispatch = useDispatch();
    const state = useSelector((state) => state.user);
    const [selectedKey, setSelectedKey] = useState(null);
    const [nextSelectedTime, setNextSelectedTime] = useState(null);
    const [nextSelectedDate, setNextSelectedDate] = useState(null);
    const [openTimePickerModal, setOpenTimePickerModal] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(null);
    const [data, setData] = useState([]);
    const [load, setLoad] = useState(false);
    const [totalOnlyTimes, setTotalOnlyTimes] = useState(0);
    const [flag, setFlag] = useState(0);
    const [badgeCount, setBadgeCount] = useState({
        noticeBoard: 0,
        notification: 0,
        warning: 0,
    });
    const [refreshing, setRefreshing] = useState(false);
    const [lastSessionTakenAt, setLastSessionTakenAt] = useLocalStorage();
    const { token: voipToken, error } = useVoipToken();
    const { isCallRecieving } = useSelector(state => state.app);

    const extractVideoID = (element) => {
        if (element.includes('youtube.com/watch'))
            return element.substring(element.indexOf('?') + 3);
        else if (element.includes('youtube.com/live'))
            return element.substring(
                element.indexOf('live') + 5,
                element.indexOf('?'),
            );
        else if (element.includes('youtu.be')) {
            if (element.includes('?'))
                return element.substring(
                    element.indexOf('y') + 9,
                    element.indexOf('?'),
                );
            else return element.substring(element.indexOf('y') + 9);
        } else if (element.includes('shorts')) {
            if (element.includes('?'))
                return element.substring(
                    element.indexOf('shorts') + 7,
                    element.indexOf('?'),
                );
            else return element.substring(element.indexOf('shorts') + 7);
        }
    };

    const fetchGrowthAndTraining = async () => {
        const url = API_URL + ENDPOINTS.mainStack.growthCategories;
        try {
            const response = await _get(url);
            const rawArray = [];
            response.result.list.map(
                (element) => {
                    // Only process categories that have videos
                    if (element.growthTrainingMedia && element.growthTrainingMedia.length > 0) {
                        // Process all videos from each category
                        element.growthTrainingMedia.forEach((video) => {
                            const videoID = extractVideoID(video.videoLink);

                            // Only add if we have a valid videoID
                            if (videoID) {
                                rawArray.push({
                                    ...video,
                                    thumbnail: `https://img.youtube.com/vi/${videoID}/0.jpg`,
                                    categoryTitle: element.title,
                                });
                            }
                        });
                    }
                },
            );
            setData(rawArray);
        } catch (error) {
            ErrorToast(error);
        }
    };

    const fetchBanners = async () => {
        const url = API_URL + ENDPOINTS.mainStack.fetchBanners + '?userType=cons';
        try {
            const response = await _get(url);
            const imageArray = [];
            if (response.code == 200) {
                response.result.list.map((element) =>
                    imageArray.push(element.bannerImage),
                );
                setBadgeCount(badgeCount => ({
                    ...badgeCount,
                    activeFixedSessions: response.result.activeFixedSessions,
                    noticeBoard: response.result.noticeCount,
                    warning: response.result.waringCount,
                }));
            };
        } catch (error) {
            ErrorToast(error);
        }
    };

    const handleStatusToggle = async (key) => {
        try {
            const { success, data, message } = await controller.auth.verifyToken();
            const { APP_VERSION, TYPE_OF_UPDATE } = data.appDetails;
            const currentVersion = DeviceInfo.getVersion();
            console.log('APP_VERSION : ', APP_VERSION);
            console.log('currentVersion : ', currentVersion);
            if (success && currentVersion !== APP_VERSION) {
                if (TYPE_OF_UPDATE === 'force') {
                    Alert.alert(
                        'Update Required',
                        'We need you to update the app to continue',
                        [
                            {
                                text: 'Update',
                                onPress: () => {
                                    Linking.openURL(getStoreURL());
                                }
                            },
                            {
                                text: 'Cancel',
                                style: 'cancel',
                                onPress: () => { }
                            }
                        ]
                    );
                    return;
                } else {
                    // Non-force update - show alert and handle user choice
                    return new Promise((resolve) => {
                        Alert.alert(
                            'Update Available',
                            'A new version is available',
                            [
                                {
                                    text: 'Update',
                                    onPress: () => {
                                        Linking.openURL(getStoreURL());
                                        resolve(false); // Exit the function when user chooses update
                                    }
                                },
                                {
                                    text: 'Cancel',
                                    style: 'cancel',
                                    onPress: () => {
                                        // Continue with the original flow when user cancels
                                        resolve(true);
                                    }
                                }
                            ]
                        );
                    }).then(async (shouldContinue) => {
                        if (!shouldContinue) {
                            return;
                        }
                        // Only continue if user didn't choose update (or if they did, this won't execute due to app store redirect)
                        await checkBatteryOptimizationPermission();
                        setSelectedKey(key);
                        if (state.user.sessionsStatus[key]) {
                            setOpenTimePickerModal(true)
                            return;
                        }
                        updateSessionStatus(key);
                    });
                }
            }

            await checkBatteryOptimizationPermission();
            setSelectedKey(key);
            if (state.user.sessionsStatus[key]) {
                setOpenTimePickerModal(true)
                return;
            }
            updateSessionStatus(key);
        } catch (error) {
            console.log('Error in check Battery Optimization Permission : ', error);
        }
    };

    const updateSessionStatus = async (key, nextAvailableTime) => {
        setLoad(true)
        const { success, message, data } = await controller.home.updateSessionStatus({
            key: key,
            value: !state.user.sessionsStatus[key],
            ...(nextAvailableTime ? { nextAvailableTime: nextAvailableTime } : {})
        });
        if (!success) {
            showToast(message);
            setLoad(false)
            setOpenTimePickerModal(false)
            return;
        }
        showToast(message);
        dispatch(setUser(data));
        setLoad(false);
        setOpenTimePickerModal(false)
    }

    const fetchData = async () => {
        const channelName = state.user._id;
        const url = API_URL + ENDPOINTS.mainStack.fetchAvailabilityDashboard + channelName;
        try {
            const response = await _get(url);
            if (response.code == 200) {
                setTotalOnlyTimes(response?.result?.totalOnlineTime)
                setFlag(response?.result?.missedCallCount)
            }
        } catch (error) {
            console.log(error);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        try {
            await Promise.all([
                fetchGrowthAndTraining(),
                fetchBanners(),
                fetchData()
            ]);
        } catch (error) {
            console.log('Error refreshing data:', error);
        } finally {
            setRefreshing(false);
        }
    };
    
    useEffect(() => {
        fetchGrowthAndTraining();
        fetchBanners();
        fetchData();
    }, []);

    useEffect(() => {
        // ask for all permissions
        const checkPermissions = async () => {
            await requestPermissions();
            await checkBatteryOptimizationPermission();
        }

        const alwaysRunToStayUpdated = async () => {
            const _firebaseToken = await firebaseToken();
            const _deviceId = getDeviceId();
            const _deviceName = getDeviceName();
            dispatch(updateFCMToken(_firebaseToken));
            controller.home.updateDeviceInfo({
                token: _firebaseToken,
                deviceId: _deviceId,
                deviceName: _deviceName,
                ...(voipToken ? { voipToken: voipToken } : {})
            });
        }

        controller.home.consultantInit(({ success, data }) => {
            if (success) {
                dispatch(setAppStore(data));
            }
        });

        const checkLastCallState = async () => {
            if (isCallRecieving) {
                return;
            }
            const _lastSessionTakenAt = await lastSessionTakenAt('last_session_taken_at');
            if (_lastSessionTakenAt) {
                const isCallTakenInLast10Seconds = Date.now() - _lastSessionTakenAt.at < 10000;
                if (isCallTakenInLast10Seconds) {
                    navigate('app', _lastSessionTakenAt.navigate);
                }
            }
        }

        checkPermissions();
        alwaysRunToStayUpdated();
        checkLastCallState();

        // Add cleanup function
        return () => {
            // Cleanup any subscriptions or listeners if needed
        };
    }, [voipToken]);


    const formatDateToCustom = (date) => {
        const day = date.getDate();
        const month = date.toLocaleDateString('en-US', { month: 'long' });
        const year = date.getFullYear();
        return `${day} ${month} ${year}`;
    };

    return (
        <>
            <ParentWrapper
                notificationCount={badgeCount.notification}
                currentScreen={_appScreens.home}
                load={load}
                label='Dashboard'
                customHeader={null}
            >
                <HomeHeaderUnique user={state.user} totalOnlyTimes={totalOnlyTimes} flag={flag} />
                <ScrollView
                    style={{
                        flex: 1,
                        backgroundColor: '#fff',
                        borderRadius: 24,
                        marginTop: -20
                    }}
                    contentContainerStyle={{
                        paddingTop: 28,
                        paddingBottom: 24,
                    }}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            colors={['#C92F38']}
                            tintColor="#C92F38"
                            title="Pull to refresh"
                            titleColor="#C92F38"
                        />
                    }
                >

                    <Modal
                        visible={openTimePickerModal}
                        transparent
                        animationType="fade"
                        onRequestClose={() => setOpenTimePickerModal(false)}
                    >
                        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
                            <View style={{ backgroundColor: '#fff', borderRadius: 24, width: '80%' }}>
                                <Text style={{ color: '#000', fontSize: 18, marginBottom: 10, fontWeight: '600', textAlign: 'center', padding: 20, borderBottomColor: 'rgba(0, 0, 0, 0.5)', borderBottomWidth: 0.2 }}>Next Availability Time</Text>

                                {Boolean(showTimePicker) ?

                                    <View style={{

                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        zIndex: 99999,
                                        elevation: 99999
                                    }}>
                                        <View style={{
                                            backgroundColor: '#fff',
                                            borderRadius: 12,
                                            padding: 16,
                                            width: '100%',
                                            elevation: 99999,
                                            zIndex: 99999
                                        }}>
                                            <DatePicker
                                                modal
                                                open={Boolean(showTimePicker)}
                                                date={showTimePicker === 'date' ?
                                                    (nextSelectedDate || new Date()) :
                                                    (nextSelectedTime || (nextSelectedDate || new Date()))
                                                }
                                                mode={showTimePicker}
                                                onConfirm={(selectedDate) => {
                                                    setShowTimePicker(null);
                                                    if (showTimePicker === 'date') {
                                                        setNextSelectedDate(selectedDate);
                                                    } else {
                                                        setNextSelectedTime(selectedDate);
                                                    }
                                                }}
                                                onCancel={() => {
                                                    setShowTimePicker(null);
                                                }}
                                            />

                                        </View>
                                    </View>
                                    : <View style={{ paddingHorizontal: 20, marginTop: 12 }}>
                                        <Pressable
                                            style={{ paddingVertical: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.1)' }}
                                            onPress={() => setShowTimePicker('date')}>
                                            <Text style={{ color: '#000', fontSize: 18 }}>
                                                {nextSelectedDate ? formatDateToCustom(nextSelectedDate) : 'Select Date'}
                                            </Text>

                                        </Pressable>
                                        <Pressable
                                            style={{ paddingVertical: 14, marginTop: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.1)' }}
                                            onPress={() => setShowTimePicker('time')}>
                                            <Text style={{ color: '#000', fontSize: 18 }}>{nextSelectedTime ? nextSelectedTime.toLocaleTimeString() : 'Select Time'}</Text>
                                        </Pressable>
                                    </View>}

                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, padding: 20 }}>
                                    <TouchableOpacity
                                        onPress={() => setOpenTimePickerModal(false)}
                                        style={{ backgroundColor: "rgba(0, 0, 0, 0.1)", flex: 1, padding: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }}>
                                        <Text style={{ color: '#000', fontSize: 16, fontWeight: '600' }}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => {
                                        if (showTimePicker) {
                                            // If picker is open, close it and set default values
                                            if (showTimePicker === 'date') {
                                                setNextSelectedDate(new Date());
                                            }
                                            setShowTimePicker(null);
                                            return;
                                        }

                                        if (!nextSelectedTime) {
                                            showToast('Please select a time');
                                            return;
                                        }

                                        // Extra check: Only allow future dates (date must not be in the past)
                                        if (nextSelectedDate) {
                                            // Only consider date part (ignore time)
                                            const today = new Date();
                                            today.setHours(0, 0, 0, 0);
                                            const selectedDateCopy = new Date(nextSelectedDate);
                                            selectedDateCopy.setHours(0, 0, 0, 0);
                                            if (selectedDateCopy < today) {
                                                showToast('Please select today or any future date.');
                                                return;
                                            }
                                        }

                                        // Combine selected date and time
                                        let finalDateTime = nextSelectedTime;
                                        if (nextSelectedDate) {
                                            // Create a new date with the selected date and time
                                            const selectedDate = new Date(nextSelectedDate);
                                            const selectedTime = new Date(nextSelectedTime);

                                            finalDateTime = new Date(
                                                selectedDate.getFullYear(),
                                                selectedDate.getMonth(),
                                                selectedDate.getDate(),
                                                selectedTime.getHours(),
                                                selectedTime.getMinutes(),
                                                selectedTime.getSeconds()
                                            );
                                        }

                                        updateSessionStatus(selectedKey, finalDateTime)
                                    }} style={{ backgroundColor: COLORS.PRIMARY_COLOR, flex: 1, padding: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }}>
                                        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>Save</Text>
                                    </TouchableOpacity>

                                </View>
                            </View>
                        </View>
                    </Modal>


                    <View style={{ marginTop: 12, position: 'relative' }}>
                        <TouchableOpacity
                            style={{ paddingVertical: 12 }}
                            onPress={async () => {
                                navigate(_appScreens.NoticeBoardContainer)
                            }}>
                            <View style={{
                                backgroundColor: '#fff',
                                borderRadius: 12,
                                padding: 16,
                                marginHorizontal: 20,
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 8,
                                borderWidth: 1,
                                borderColor: '#FFA500'
                            }}>
                                <ExclamationIcon />
                                <Text style={{ fontSize: 14, color: '#333', fontWeight: '500' }}>Important Notices</Text>
                            </View>
                        </TouchableOpacity>
                        <View
                            style={{
                                backgroundColor: 'red',
                                height: 17,
                                width: 17,
                                borderRadius: 100,
                                position: 'absolute',
                                top: 10,
                                right: 20,
                                alignSelf: 'flex-end',
                                justifyContent: 'center',
                                alignItems: 'center',
                            }}>
                            <Text style={{ color: '#FFF', fontSize: 10 }}>
                                {badgeCount.noticeBoard}
                            </Text>
                        </View>
                    </View>

                    <View style={{
                        paddingVertical: 24,
                        paddingHorizontal: 20
                    }}>
                        <View style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: 16
                        }}>
                            <Text style={{ fontSize: 16, fontWeight: '600', color: '#333' }}>Training Sessions</Text>
                            <TouchableOpacity onPress={() => navigate(_appScreens.GrowthAndTraining)}>
                                <Text style={{ fontSize: 14, color: '#666' }}>View all</Text>
                            </TouchableOpacity>
                        </View>

                        <FlatList
                            data={data}
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            keyExtractor={item => item._id}
                            contentContainerStyle={{ gap: 12 }}
                            ListEmptyComponent={() => {
                                return <View style={{
                                    marginTop: 20,
                                    width: '100%',
                                }}>

                                    <Text style={{ fontSize: 20, fontWeight: '300', color: '#333', textAlign: 'center' }}>Not Available</Text>
                                </View>
                            }}
                            renderItem={({ item }) => (
                                <View style={{
                                    width: 160,
                                    height: 160,
                                    borderRadius: 12,
                                    backgroundColor: '#f0f0f0',
                                    overflow: 'hidden',
                                    position: 'relative'
                                }}>
                                    <FastImage
                                        source={{ uri: item.thumbnail }}
                                        style={{
                                            width: '100%',
                                            height: '100%'
                                        }}
                                    />
                                    <TouchableOpacity
                                        onPress={() => {
                                            // Navigate to Training Sessions screen with video data
                                            navigate(_appScreens.GrowthAndTraining, {
                                                selectedVideo: {
                                                    id: item._id,
                                                    title: item.title,
                                                    videoLink: item.videoLink,
                                                    thumbnail: item.thumbnail,
                                                    categoryTitle: item.categoryTitle
                                                }
                                            });
                                        }}
                                        style={{
                                            position: 'absolute',
                                            top: '50%',
                                            left: '50%',
                                            transform: [{ translateX: -20 }, { translateY: -20 }],
                                            width: 40,
                                            height: 40,
                                            borderRadius: 20,
                                            backgroundColor: 'rgba(255,255,255,0.9)',
                                            justifyContent: 'center',
                                            alignItems: 'center'
                                        }}
                                    >
                                        <PlayIcon2 />
                                    </TouchableOpacity>
                                </View>
                            )}
                        />
                    </View>

                    <View style={[styles.container, styles.contentContainer]}>
                        {/* 
                    <UsageLimitsSection limits={state.limit} />
                    <PricingSection
                        prices={state.price}
                        onPriceEdit={handlePriceEdit}
                    /> 
                    <ToolsWebview /> 
                    */}


                        {/* temperory comment out */}

                        <SessionStatusSection
                            key={JSON.stringify(state.user.sessionsStatus)}
                            statuses={state.user.sessionsStatus}
                            onStatusToggle={handleStatusToggle}
                        />

                        <AvailabilitySection />
                        <SupportQuerySection />
                        <QuickChatsNotesSection />
                        <FixedSessionSection activeFixedSession={badgeCount?.activeFixedSessions || 0} />

                        <FreeTrialOfferSection />

                        {/* <OtherOptionsSection initData={initData} /> */}

                        <AutoBoostProfileSection
                            statuses={state.user.boostSessionsStatus}
                        />
                    </View>
                </ScrollView>
            </ParentWrapper>
            <Toast ref={(ref) => Toast.setRef(ref)} />
        </>
    );
}


const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    contentContainer: {
        paddingHorizontal: 12,
        paddingBottom: 120,
        gap: 12,
    },
    section: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 12,
        color: '#333',
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    label: {
        fontSize: 16,
        color: '#666',
    },
    value: {
        fontSize: 16,
        fontWeight: '500',
        color: '#333',
    },
    statusList: {
        gap: 16,
        borderRadius: 12,
        backgroundColor: '#fff',
        paddingHorizontal: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 1,
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        paddingHorizontal: 16
    },
    statusLabel: {
        fontSize: 16,
        color: '#333',
        flex: 1,
    },
    statusButton: {
        backgroundColor: '#f0f0f0',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
    },
    statusButtonActive: {
        backgroundColor: '#4CAF50',
    },
    statusIndicator: {
        backgroundColor: '#f0f0f0',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
    },
    statusIndicatorActive: {
        backgroundColor: '#4CAF50',
    },
    statusButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
        minWidth: 32,
        textAlign: 'center',
    },
    statusButtonTextActive: {
        color: '#fff',
    },
    editableValue: {
        textDecorationLine: 'underline',
        color: '#007AFF',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 20,
        width: '80%',
        maxWidth: 400,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 16,
        color: '#333',
        textAlign: 'center',
    },
    priceInput: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        marginBottom: 16,
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    modalButton: {
        flex: 1,
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#ddd',
        alignItems: 'center',
    },
    modalButtonPrimary: {
        backgroundColor: '#007AFF',
        borderColor: '#007AFF',
    },
    modalButtonText: {
        fontSize: 16,
        color: '#333',
    },
    modalButtonTextPrimary: {
        color: '#fff',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalSubtitle: {
        fontSize: 16,
        fontWeight: '500',
        color: '#333',
        marginBottom: 16,
    },
    modalBody: {
        marginBottom: 20,
    },
    benefitItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    benefitBullet: {
        fontSize: 16,
        color: '#4CAF50',
        marginRight: 8,
        marginTop: 2,
    },
    benefitText: {
        fontSize: 14,
        color: 'red',
        flex: 1,
        lineHeight: 20,
    },
    modalFooter: {
        alignItems: 'center',
    },
    closeButton: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButtonText: {
        fontSize: 20,
        color: '#666',
        fontWeight: 'bold',
    },
});