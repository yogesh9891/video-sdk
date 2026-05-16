import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, TextInput, Alert, ToastAndroid, FlatList, SafeAreaView, Pressable } from 'react-native'
import React, { useState, useEffect } from 'react'
import ParentWrapper from '../../../components/layouts/parent-wrapper';
import controller from '../../../utils/controller/_index';
import { navigate } from '../../_index';
import { _appScreens } from '../../_names';
import { ChatIcon, EditIcon, GoLiveIcon, MenuIcon, RemedyIcon, TimerIcon, TopArrowIcon } from '../../../utils/icons'
import { useModal } from '../../../hooks/useModal';
import ToolsWebview from '../../../components/tools-webview';
import { showToast } from '../../../utils/functions/commons';
import { COLORS, WEBSITE_URL } from '../../../utils/constants';
import { useIsFocused } from '@react-navigation/native';

const TABS = [
    { id: 'chat', label: 'Chat' },
    { id: 'call', label: 'Call' },
    { id: 'video', label: 'Video' }
];

const Header = ({ onTabChange }) => {
    const [activeTab, setActiveTab] = useState('chat');

    const handleTabPress = (tabId) => {
        setActiveTab(tabId);
        onTabChange(tabId);
    };

    return (
        <View style={styles.container}>
            {/* Top Section */}
            <View style={styles.topSection}>
                <View></View>
                <TouchableOpacity onPress={() => { navigate('app', { screen: _appScreens.waitlist }) }} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 20, fontWeight: '500', color: COLORS.secondary, paddingRight: 12 }}>Waitlist : </Text>
                    {/* Timer Icon */}
                    <View onPress={() => { navigate('app', { screen: _appScreens.waitlist }) }} style={styles.timerButton}>
                        <TimerIcon w={40} color="#000" />
                    </View>
                </TouchableOpacity>
            </View>

            {/* Tabs Section */}
            <View style={styles.tabsContainer}>
                {TABS.map((tab) => (
                    <TouchableOpacity
                        key={tab.id}
                        style={[
                            styles.tabButton,
                            activeTab === tab.id && styles.activeTab
                        ]}
                        onPress={() => handleTabPress(tab.id)}
                    >
                        <Text style={[
                            styles.tabText,
                            activeTab === tab.id && styles.activeTabText
                        ]}>{tab.label}</Text>
                        {activeTab === tab.id && <TopArrowIcon />}
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    )
}

export default function Screen({ navigation }) {
    const [waitlist, setWaitlist] = useState([]);
    const isFocused = useIsFocused();
    const [load, setLoad] = useState(false);
    const [_openedKundali, openModal, closeModal, ModalWrapper] = useModal();
    const [opendedKundali, setOpenedKundali] = useState(null);
    const [activeTab, setActiveTab] = useState('chat');

    const fetchData = async () => {
        setLoad(true);
        const { success, data: _waitlistHistory, message } = await controller.waitlist.history();
        if (success) {
            setWaitlist(_waitlistHistory);
        }
        setLoad(false);
    };

    const onRefresh = React.useCallback(() => {
        setLoad(true);
        fetchData().then(() => setLoad(false));
    }, []);

    useEffect(() => {
        if (isFocused) {
            fetchData();
        }
    }, [isFocused]);

    const openKundaliHndl = (item) => {
        const _form = item?.request_form;
        if (!_form) return `${WEBSITE_URL}/kundali`;

        const {
            firstName = '',
            lastName = '',
            dateOfBirth = '',
            timeOfBirth = '',
            placeLatLong = {},
            gender = '',
            placeOfBirth = ''
        } = _form;

        // Defensive: check for date and time format
        const [year, month, day] = (dateOfBirth || '').split('-');
        let [hour, min] = (timeOfBirth || '').split(':');
        // Remove AM/PM if present and convert to 24h if needed
        let sec = '00';
        if (min && min.includes(' ')) {
            // e.g. "03 AM"
            [min,] = min.split(' ');
        }
        if (timeOfBirth && timeOfBirth.toLowerCase().includes('am') || timeOfBirth.toLowerCase().includes('pm')) {
            // If time is in 12h format with AM/PM
            let [h, m] = timeOfBirth.split(':');
            let [mm, ampm] = m.split(/[\s ]+/); // handles normal and unicode space
            let hNum = parseInt(h, 10);
            if (ampm && ampm.toLowerCase().includes('pm') && hNum < 12) hNum += 12;
            if (ampm && ampm.toLowerCase().includes('am') && hNum === 12) hNum = 0;
            hour = hNum.toString().padStart(2, '0');
            min = mm.padStart(2, '0');
        }
        // Defensive: fallback if split fails
        const lat = placeLatLong.lat || '';
        const lon = placeLatLong.long || '';

        // Encode URI components
        const name = encodeURIComponent(`${firstName} ${lastName} User`);
        const location_label = encodeURIComponent(placeOfBirth);

        const _url = `${WEBSITE_URL}/tools/kundali?name=${name}&day=${day || ''}&month=${month || ''}&year=${year || ''}&hour=${hour || ''}&min=${min || ''}&sec=${sec}&lat=${lat}&lon=${lon}&gender=${encodeURIComponent(gender)}&tzone=5.5&location_label=${location_label}`;
        openModal(_url);
    }

    const renderItem = (props) => <RenderItem {...props} refresh={fetchData} openKundaliHndl={openKundaliHndl} activeTab={activeTab} />;

    const filteredWaitlist = waitlist.filter(item => {
        // Handle audio mode to show under call tab
        if (activeTab === 'call') {
            return item.session_info.mode === 'call' || item.session_info.mode === 'audio';
        }
        return item.session_info.mode === activeTab;
    });

    return <ParentWrapper
        label='Dashboard'
        hideTop={true}
        customHeader={<Header onTabChange={setActiveTab} />}
        currentScreen={_appScreens.waitlistHistory}
    >
        <ModalWrapper
            extraStyles={{
                height: '100%',
                borderTopLeftRadius: 0,
                borderTopRightRadius: 0,
                padding: 0,
                flexDirection: 'column',
                justifyContent: 'flex-end',
            }}
        >
            {_openedKundali && <View style={{ flex: 1, backgroundColor: '#fff', padding: 12 }}>
                <SafeAreaView style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
                        <Text style={{ fontSize: 24, fontWeight: '600', color: '#000' }}>Kundali</Text>
                        <TouchableOpacity onPress={() => closeModal()}>
                            <Text style={{ fontSize: 16, fontWeight: '600', color: '#fff', backgroundColor: '#C92F3A', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 4 }}>Close</Text>
                        </TouchableOpacity>
                    </View>
                    <ToolsWebview
                        uri={_openedKundali}
                    />
                </SafeAreaView>
            </View>}
        </ModalWrapper>
        <Text style={{ fontSize: 12, fontWeight: '600', color: '#000', margin: 12, textAlign: 'center', backgroundColor: '#eee', padding: 12, borderRadius: 12 }}>Last 7 days order history</Text>
        <FlatList
            onRefresh={onRefresh}
            refreshing={load}
            data={filteredWaitlist}
            renderItem={renderItem}
            keyExtractor={item => item._id}
            contentContainerStyle={styles.listContainer}
            ItemSeparatorComponent={<View style={{ height: 12 }} />}
            ListEmptyComponent={
                <View style={{ padding: 20, alignItems: 'center' }}>
                    <Text style={{ fontSize: 16, color: '#666' }}>No {activeTab} data available</Text>
                </View>
            }
            showsVerticalScrollIndicator={false}
        />
    </ParentWrapper>
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#DC3545',
        paddingTop: 32,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24
    },
    topSection: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12
    },
    goLiveButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 8,
        gap: 4
    },
    goLiveText: {
        fontSize: 16,
        fontWeight: '500',
        color: '#000'
    },
    liveBadge: {
        backgroundColor: '#DC3545',
        paddingHorizontal: 4,
        paddingVertical: 2,
        borderRadius: 4
    },
    liveText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#fff'
    },
    timerButton: {
        backgroundColor: '#fff',
        width: 40,
        height: 40,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center'
    },
    tabsContainer: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingTop: 16,
        paddingHorizontal: 12,
        marginTop: 18,
        borderBottomWidth: 0.5,
        borderColor: '#000'
    },
    tabButton: {
        flex: 1,
        alignItems: 'center',
        position: 'relative'
    },
    tabText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
        paddingBottom: 6
    },
    activeTabText: {
        color: '#DC3545',
        fontWeight: '600'
    },
    activeIndicator: {
        position: 'absolute',
        bottom: 0,
        width: 24,
        height: 3,
        backgroundColor: '#DC3545',
        borderRadius: 1.5
    },
    listContainer: {
        padding: 8,
        paddingBottom: '20%'
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 12,
        marginBottom: 8,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 2,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    headerLeft: {
        flex: 1,
    },
    name: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    phone: {
        fontSize: 12,
        color: '#666',
        marginTop: 2,
    },
    statusContainer: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    status: {
        fontSize: 11,
        fontWeight: '600',
    },
    detailsContainer: {
        gap: 8,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    detail: {
        flex: 1,
    },
    detailLabel: {
        fontSize: 11,
        color: '#666',
        marginBottom: 2,
    },
    detailValue: {
        fontSize: 13,
        color: '#333',
        fontWeight: '500',
    },
    couponContainer: {
        flexDirection: 'column',
        alignItems: 'flex-start',
        backgroundColor: '#FBE9E7',
        padding: 8,
        borderRadius: 6,
        marginTop: 8,
        gap: 6,
    },
    couponText: {
        color: '#D84315',
        fontSize: 12,
        fontWeight: '500',
    },
    buttonContainer: {
        flexDirection: 'row',
        gap: 16,
        marginTop: 12,
    },
    actionButton: {
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 3,
        justifyContent: 'center',
        alignItems: 'center',
    },
    logsButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        marginTop: 8,
    },
    logsButtonText: {
        fontSize: 12,
        color: '#666',
        marginRight: 4,
    },
    logsContainer: {
        marginTop: 8,
        backgroundColor: '#F5F5F5',
        borderRadius: 6,
        padding: 8,
    },
    logItem: {
        flexDirection: 'row',
        padding: 4,
        gap: 8,
    },
    logTime: {
        fontSize: 11,
        color: '#666',
        width: 80,
    },
    logMessage: {
        flex: 1,
        fontSize: 11,
        color: '#333',
    },
});

// Define RenderItem as a proper function component
const RenderItem = React.memo(function RenderItem({ item, refresh, openKundaliHndl, activeTab }) {
    const [showLogs, setShowLogs] = useState(false);
    const [status, setStatus] = useState(item?.status);

    const blockUpdateHndl = async () => {
        const { success, message, data } = await controller.waitlist.block({
            waitlistId: item._id,
            status: status == 'waiting' ? 'blocked' : 'waiting',
            userStatus: item?.isBlocked ? false : true
        });
        if (success) {
            setStatus(data?.status);
            refresh();
            showToast('Successfully updated user status!');
        } else {
            showToast(message);
        }
    }

    const refundHndl = async () => {
        // Handle case where timeLap or endTime is undefined
        if (!item.timeLap?.endTime) {
            Alert.alert('Cannot process refund', 'Call end time information is missing');
            return;
        }

        const startTime = new Date(item?.timeLap?.startTime).getTime();
        const endTime = new Date(item?.timeLap?.endTime).getTime();
        const sessionDuration = Math.round((endTime - startTime) / (1000 * 60)); // Convert ms to minutes

        const endCallTime = new Date(item.timeLap.endTime);
        const currentDate = new Date();

        // Validate that endCallTime is a valid date
        if (isNaN(endCallTime.getTime())) {
            Alert.alert('Cannot process refund', 'Invalid call end time');
            return;
        }

        // Calculate time difference in milliseconds
        const timeDiffMs = currentDate.getTime() - endCallTime.getTime();
        const hoursDiff = timeDiffMs / (24 * 60 * 60 * 1000);

        if (hoursDiff > 2) {
            Alert.alert('Refund not allowed', 'You cannot refund the call after 24 hours');
        } else {
            if (sessionDuration > 3) {
                const { success, message, data } = await controller.waitlist.refund({
                    waitlistId: item._id
                });

                if (success) {
                    refresh();
                    showToast(message);
                } else {
                    showToast(message);
                }
            } else {
                const { success, message, data } = await controller.waitlist.refundImmediate({
                    waitlistId: item._id
                });

                if (success) {
                    refresh();
                    showToast(message);
                } else {
                    showToast(message);
                }
            }
        }
    }

    const takeOfflineSessionHndl = async () => {
        const { success, message, data } = await controller.waitlist.takeOfflineSession({
            waitlistId: item._id
        });
        if (success) {
            refresh();
        } else {
            showToast(message);
        }
    }

    const notifyUserToConnectHndl = async () => {
        const { success, message, data } = await controller.waitlist.notifyUserToConnect({
            waitlistId: item._id
        });
        if (success) {
            refresh();
        } else {
            showToast(message);
        }
    }

    const viewLastChats = async (item) => {
        if (!item?.session_info?.canConsultantAccessHistory) {
            Alert.alert('You cannot access the history of this call');
            return;
        }
        navigate('app', {
            screen: _appScreens.session,
            params: {
                roomId: item.threadId,
                waitlistId: item._id,
                channel: 'chat',
                callStatus: item.status,
                fromScreen: 'waitlist-history',
                permissions: {
                    canShareFiles: true,
                    canUserPost: true,
                    canShareAudio: false,
                    canShareVideo: false,
                    canAccessGallery: true,
                    canAccessEndCall: false
                }
            }
        })
    }

    return <View style={{
        elevation: 4,
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
        margin: 8
    }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 12 }}>
            <Pressable
                onPress={() => {
                    if (!item?.session_info?.canConsultantAccessHistory) {
                        Alert.alert('You cannot access the history of this call');
                        return;
                    }
                    navigate('app', {
                        screen: _appScreens.session,
                        params: {
                            roomId: item.threadId,
                            waitlistId: item._id,
                            channel: 'chat',
                            callStatus: item.status,
                            fromScreen: 'waitlist-history',
                            permissions: {
                                canShareFiles: true,
                                canUserPost: true,
                                canShareAudio: false,
                                canShareVideo: false,
                                canAccessGallery: true,
                                canAccessEndCall: false
                            }
                        }
                    })
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <ChatIcon w={18} />
                <Text style={{ fontSize: 16, fontWeight: '500', color: '#000', textTransform: 'capitalize' }}>{item.session_info.mode}</Text>
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 24 }}>
                {/* <EditIcon w={20} />
                <MenuIcon w={18} /> */}
            </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 }}>
            <Text style={{ fontSize: 16, fontWeight: '500', color: '#000' }}>New Customer {"\n"}Indian</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '500', color: '#000' }}>₹{item.onCompletion?.consultantAmount?.toFixed(2) || '0.00'}</Text>
            <Text style={{ fontSize: 16, fontWeight: '500', color: '#c92f38' ,marginLeft:'5'}}>{item.onCompletion?.isAmountRefunded ? "Refunded":null}</Text>
            </View> 

        </View>
        <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>Order ID : {item.orderId}</Text>
            <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>Name : {item.request_form.firstName} {item.request_form.lastName}</Text>
            <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>Gender : {item.request_form.gender}</Text>
            <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>
                Date of Birth : {
                    new Date(item.request_form.dateOfBirth).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                    })
                }
            </Text>

            <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>Place of Birth : {item.request_form.placeOfBirth}</Text>
            <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>Problem Area : {item.request_form.concern}</Text>
            <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>Order Date : {new Date(item.createdAt).toLocaleDateString()}</Text>

            <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>Order Time : {new Date(item.createdAt).toLocaleTimeString()}</Text>
            {/* <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>Duration : {item.timeLap ?
                (() => {
                    const diff = Math.floor((new Date(item.timeLap.endTime).getTime() - new Date(item.timeLap.startTime).getTime()) / 1000);
                    const minutes = Math.floor(diff / 60);
                    const seconds = diff % 60;
                    return `${minutes}m ${seconds}s`;
                })()
                : `${Math.floor(item.requested_time / 60)}m`
            }</Text> */}
            {(!(['canceled', 'missed']).includes(item.status)) && (
                <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>
                    Duration : {
                        item.timeLap
                            ? (() => {
                                const diff = Math.floor(
                                    (new Date(item.timeLap.endTime).getTime() -
                                        new Date(item.timeLap.startTime).getTime()) / 1000
                                );
                                const minutes = Math.floor(diff / 60);
                                const seconds = diff % 60;
                                return `${minutes}m ${seconds}s`;
                            })()
                            : `${Math.floor(item.requested_time / 60)}m`}
                </Text>
            )}

            <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>Rate : ₹{item.session_info.price}/min</Text>
            <Text style={{ fontSize: 14, fontWeight: '400', color: item.status == 'canceled' || item.status == 'missed' ? 'red' : '#000', textTransform: 'capitalize' }}>Status : {item.status}</Text>
            <Text style={{ fontSize: 14, fontWeight: '400', color: '#000' }}>Suggest Remedy : none</Text>
            {item.status == 'completed' &&
                <TouchableOpacity onPress={() => {
                    navigate('app', {
                        screen: _appScreens.remedyContainer,
                        params: {
                            requestID: item._id,
                            userID: item.user_id,
                        }
                    })
                }} style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 12, borderWidth: 0.5, borderColor: '#000', borderRadius: 12 }}>
                    <RemedyIcon />
                    <Text style={{ fontSize: 12, fontWeight: '400', color: '#000' }}>Suggest Remedy</Text>
                </TouchableOpacity>
            }
        </View>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
            {item.status == 'completed' && <TouchableOpacity
                key={'refund-action'}
                style={[styles.actionButton, { flex: 1, backgroundColor: '#c72f38' }]}
                onPress={refundHndl}
            >
                <Text style={{ textAlign: 'center', color: '#fff', paddingVertical: 12, borderRadius: 8 }}>Refund</Text>
            </TouchableOpacity>}
            {item.status == 'completed' && activeTab !== 'call' && <TouchableOpacity
                key={'chat-action'}
                style={[styles.actionButton, { flex: 1, backgroundColor: '#c72f38' }]}
                onPress={() => viewLastChats(item)}
            >
                <Text style={{ textAlign: 'center', color: '#fff', paddingVertical: 12, borderRadius: 8 }}>Chat</Text>
            </TouchableOpacity>}
            <TouchableOpacity
                key={'open-kundali'}
                style={[styles.actionButton, { flex: 1, backgroundColor: '#c72f38' }]}
                onPress={() => {
                    openKundaliHndl(item);
                }}
            >
                <Text style={{ textAlign: 'center', color: '#fff', paddingVertical: 12, borderRadius: 8 }}>Open Kundali</Text>
            </TouchableOpacity>
        </View>
    </View >;
});