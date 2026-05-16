import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, TextInput, Alert, ToastAndroid, FlatList } from 'react-native'
import React, { useEffect, useState } from 'react'
import controller from '../../../utils/controller/_index';
import SimpleWrapper from '../../../components/layouts/simple-wrapper';
import { _appScreens } from '../../_names';
import { navigate } from '../../_index';
import { useIsFocused } from '@react-navigation/native';
import Header from '../../../components/Header';
import { showToast } from '../../../utils/functions/commons';
import { useSelector } from 'react-redux';

export default function Screen() {

    const _userStore = useSelector(state => state.user);
    const [load, setLoad] = useState(false);
    const [sessions, setSessions] = useState([]);
    const [showModal, setShowModal] = useState(null);
    const isFocused = useIsFocused();
    const fetchData = async () => {
        setLoad(true);
        const { success, data: _activeWaitlist, message } = await controller.waitlist.activeWaitlist();
        if (success) {
            setSessions(_activeWaitlist);
        }
        setLoad(false);
    };

    const onRefresh = React.useCallback(() => {
        setLoad(true);
        fetchData().then(() => setLoad(false));
    }, []);

    const takeOfflineSessionHndl = async (item) => {
        const { success, message, data } = await controller.waitlist.takeOfflineSession({
            waitlistId: item._id
        });
        if (success) {
            onRefresh();
        } else {
            showToast(message);
        }
    }

    const sendMessageHndl = async (item) => {
        console.log("item====>", item)
        navigate('app', {
            screen: _appScreens.LeaveAMessageChatScreen, params: {
                userId: item?.user_id,
                fromScreen: 'waitlist'
            }
        })
    }


    const notifyUserToConnectHndl = async (item) => {
        const { success, message, data } = await controller.waitlist.notifyUserToConnect({
            waitlistId: item._id
        });
        if (success) {
            onRefresh();
            showToast('User notified to connect');
        } else {
            showToast(message);
        }

    }

    const navigateToSession = (waitlistId, roomId, mode, callStatus = 'progress') => {
        navigate('app', {
            screen: _appScreens.session,
            params: {
                waitlistId: waitlistId,
                roomId: roomId,
                channel: mode,
                callStatus: callStatus,
                permissions: {
                    canShareFiles: true,
                    canUserPost: true,
                    canShareAudio: true,
                    canShareVideo: true,
                    canAccessGallery: true,
                    canAccessEndCall: true
                }
            }
        })
    }

    const renderCard = ({ item }) => (
        <View style={styles.card}>
            <Text style={styles.name}>{item.request_form.firstName} {item.request_form.lastName}</Text>
            <Text style={styles.dateTime}>{new Date(item.createdAt).toLocaleString()}</Text>
            <View style={styles.detailRow}>
                <Text style={styles.label}>TYPE : </Text>
                <Text style={styles.value}>{item.session_info.mode}</Text>
            </View>
            <View style={styles.detailRow}>
                <Text style={styles.label}>TOKEN NO : </Text>
                <Text style={styles.value}>{item._id?.slice(-12)}</Text>
            </View>
            <View style={styles.detailRow}>
                <Text style={styles.label}>TOKEN STATUS : </Text>
                <Text style={[styles.value, { color: item.status === 'waiting' ? '#EF4444' : '#22C55E' }]}>{item.status}</Text>
            </View>
            <View style={styles.detailRow}>
                <Text style={styles.label}>DURATION : </Text>
                <Text style={styles.value}>{Math.floor(item.requested_time / 60)} minutes</Text>
            </View>
            {item.status === 'missed' && <View style={styles.detailRow}>
                <Text style={[styles.value, { fontSize: 10, color: '#EF4444' }]}>We will try again in 30 minutes.</Text>
            </View>}
            <View style={styles.buttonContainer}>
                <TouchableOpacity onPress={() => setShowModal(item)} style={styles.button}>
                    <Text style={styles.buttonText}>User Details</Text>
                </TouchableOpacity>
                {item.status === 'progress' && <TouchableOpacity onPress={() => navigateToSession(item._id, item.threadId, item.session_info.mode)} style={styles.button}>
                    <Text style={styles.buttonText}>End Call</Text>
                </TouchableOpacity>}
                {item.status === 'waiting' && <TouchableOpacity onPress={() => takeOfflineSessionHndl(item)} style={styles.button}>
                    <Text style={styles.buttonText}>Offline Session</Text>
                </TouchableOpacity>}
                {item.status === 'waiting' && item.used_for !== 'session' && <TouchableOpacity onPress={() => sendMessageHndl(item)} style={styles.button}>
                    <Text style={styles.buttonText}>Send Message</Text>
                </TouchableOpacity>}
                {item.used_for === 'session' && item.status !== 'progress' && <TouchableOpacity onPress={() => navigateToSession(item._id, item.threadId, item.session_info.mode, 'not_started')} style={styles.button}>
                    <Text style={styles.buttonText}>Join Room</Text>
                </TouchableOpacity>}
            </View>
        </View>
    );

    useEffect(() => {
        if (isFocused) {
            fetchData();
        }
    }, [isFocused]);

    return (
        <Header heading="Waitlist" backType="smart" onBackPress={() => {
            // Custom back handler to go to waitlist-history
            navigate('app', { screen: _appScreens.waitlistHistory });
        }}>
            <UserDetailsModal
                visible={Boolean(showModal)}
                details={showModal}
                onClose={() => setShowModal(null)}
            />
            <FlatList
                onRefresh={onRefresh}
                refreshing={load}
                data={sessions}
                renderItem={renderCard}
                keyExtractor={item => item.id}
                contentContainerStyle={{ padding: 16 }}
                style={{ flex: 1, backgroundColor: '#fff' }}
                ListFooterComponent={() => (
                    <Text style={styles.noteText}>
                        "Missed Chat/Call monthly limit: {_userStore?.user?.limit?.missedCallCount || 0} You can have up to 60 offline sessions each month. However, if your busy time is more than 3 hours a day on average over the last 7 days, you can have unlimited offline sessions."
                    </Text>
                )}
            />
        </Header>
    );
}

const UserDetailsModal = ({ visible, onClose, details }) => {
    return (
        <Modal visible={visible} transparent={true} animationType='fade'>
            <View style={{
                flex: 1,
                backgroundColor: 'rgba(0,0,0,0.5)',
                justifyContent: 'center',
                padding: 20
            }}>
                <View style={{
                    backgroundColor: '#fff',
                    borderRadius: 16,
                    padding: 20
                }}>
                    <View style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 20
                    }}>
                        <Text style={{
                            fontSize: 18,
                            fontWeight: '600',
                            color: '#000'
                        }}>User Details</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Text style={{ fontSize: 22, color: '#666' }}>×</Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={{ maxHeight: 400 }}>
                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>Name</Text>
                            <Text style={{ fontSize: 16, color: '#000' }}>{details?.request_form?.firstName} {details?.request_form?.lastName}</Text>
                        </View>

                        {/* <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>Phone Number</Text>
                            <Text style={{ fontSize: 16, color: '#000' }}>{details?.request_form?.phoneNumber}</Text>
                        </View> */}

                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>Gender</Text>
                            <Text style={{ fontSize: 16, color: '#000' }}>{details?.request_form?.gender}</Text>
                        </View>

                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>Date of Birth</Text>
                            <Text style={{ fontSize: 16, color: '#000' }}>
                                {new Date(details?.request_form?.dateOfBirth).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'long',
                                    year: 'numeric',
                                })}
                            </Text>
                        </View>



                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>Time of Birth</Text>
                            <Text style={{ fontSize: 16, color: '#000' }}>{details?.request_form?.timeOfBirth}</Text>
                        </View>

                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>Place of Birth</Text>
                            <Text style={{ fontSize: 16, color: '#000' }}>{details?.request_form?.placeOfBirth}</Text>
                        </View>

                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>Marital Status</Text>
                            <Text style={{ fontSize: 16, color: '#000' }}>{details?.request_form?.maritalStatus}</Text>
                        </View>

                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>Concern</Text>
                            <Text style={{ fontSize: 16, color: '#000' }}>{details?.request_form?.concern}</Text>
                        </View>
                    </ScrollView>

                    <TouchableOpacity
                        onPress={onClose}
                        style={{
                            backgroundColor: '#DC2626',
                            padding: 12,
                            borderRadius: 8,
                            alignItems: 'center',
                            marginTop: 20
                        }}
                    >
                        <Text style={{ color: '#fff', fontSize: 16 }}>Close</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4
    },
    name: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
        marginBottom: 4,
    },
    dateTime: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 12,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    label: {
        fontSize: 14,
        color: '#000',
        fontWeight: '500',
        textTransform: 'uppercase'
    },
    value: {
        fontSize: 14,
        color: '#000',
        textTransform: 'uppercase'
    },
    buttonContainer: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 12,
    },
    button: {
        flex: 1,
        backgroundColor: '#DC2626',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 6,
        alignItems: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '500',
    },
    noteText: {
        fontSize: 12,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 18,
        marginTop: 16,
        marginHorizontal: 16,
    }
});