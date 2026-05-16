import { View, Text, TouchableOpacity, Modal, ActivityIndicator, StyleSheet } from 'react-native'
import React from 'react'
import { ConsultationIcon, DashboardIcon, HomeIcon, NotificationIcon, PerformanceIcon, WalletIcon } from '../../utils/icons'
import { navigate, openDrawer } from '../../screens/_index'
import { useSelector } from 'react-redux';
import { _appScreens } from '../../screens/_names';
import { P } from '../styled';
import FastImage from 'react-native-fast-image';

// Function to get greeting based on current time
const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) {
        return 'Good Morning,';
    } else if (hour >= 12 && hour < 17) {
        return 'Good Afternoon,';
    } else if (hour >= 17 && hour < 21) {
        return 'Good Evening,';
    } else {
        return 'Good Evening,';
    }
};

export default function ParentWrapper({ currentScreen, customHeader = null, hideTop = false, hideBottomBar = false, children, label, load = false, loadMessage = null, notificationCount }) {
    const state = useSelector((state) => state.user);
    return (
        <View style={{ flex: 1, position: 'relative', backgroundColor: '#fff' }}>
            <Modal visible={load} transparent={true}>
                <View style={{
                    flex: 1,
                    backgroundColor: 'rgba(0,0,0,0.7)',
                    justifyContent: 'center',
                    alignItems: 'center'
                }}>
                    <View style={{
                        backgroundColor: 'rgba(255,255,255,0.7)',
                        padding: 30,
                        borderRadius: 10,
                        alignItems: 'center'
                    }}>
                        <Text style={{
                            fontSize: 20,
                            color: '#333',
                            marginBottom: 40,
                            fontWeight: '800'
                        }}>
                            {loadMessage || 'Processing your request...'}
                        </Text>
                        <ActivityIndicator size="large" color="#0000ff" />
                    </View>
                </View>
            </Modal>
            {!hideTop && <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 20,
                paddingVertical: 16,
                paddingTop: Platform.OS == 'ios' ? 60 : 20,
                backgroundColor: '#C92F38'
            }}>
                <TouchableOpacity
                    onPress={openDrawer}
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12
                    }}
                >
                    <FastImage
                        source={{ uri: state?.user?.profileImage }}
                        style={{ width: 40, height: 40, borderRadius: 100, borderWidth: 2, borderColor: '#fff' }}
                    />
                    <View>
                        <Text style={{ color: '#fff', fontSize: 12, opacity: 0.9 }}>{getGreeting()}</Text>
                        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>
                            {state?.user?.accountName?.length > 15 ? state?.user?.accountName?.slice(0, 12) + '...' : state?.user?.accountName}
                        </Text>
                    </View>
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                    <TouchableOpacity onPress={() => navigate(_appScreens.wallet)}>
                        <WalletIcon />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => navigate(_appScreens.notification)}>
                        <NotificationIcon />
                        <View
                            style={{
                                backgroundColor: 'red',
                                height: 17,
                                width: 17,
                                borderRadius: 100,
                                position: 'absolute',
                                top: 0,
                                right: 0,
                                alignSelf: 'flex-end',
                                justifyContent: 'center',
                                alignItems: 'center',
                            }}>
                            <Text style={{ color: '#FFF', fontSize: 10 }}>
                                {notificationCount}
                            </Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </View>}

            {customHeader && customHeader}
            <View style={{ flex: 1 }}>
                {children}
            </View>

            {!hideBottomBar && <BottomBar currentScreen={currentScreen} />}
        </View>
    )
}

const BottomBar = ({ currentScreen }) => {
    const navigateTo = (screen) => {
        navigate('app', { screen: screen })
    };

    return (
        <View style={styles.bottomBar}>
            <TouchableOpacity onPress={() => navigateTo(_appScreens.home)} style={styles.bottomBarItem}>
                <HomeIcon w={20} c={currentScreen === _appScreens.home ? '#C92F38' : '#000'} />
                <P>Home</P>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigateTo(_appScreens.waitlistHistory)} style={styles.bottomBarItem}>
                <ConsultationIcon w={20} c={currentScreen === _appScreens.waitlistHistory ? '#C92F38' : '#000'} />
                <P>Consultation</P>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigateTo(_appScreens.performance)} style={styles.bottomBarItem}>
                <PerformanceIcon w={20} c={currentScreen === _appScreens.performance ? '#C92F38' : '#000'} />
                <P>Performance</P>
            </TouchableOpacity>
        </View>
    )
}

const styles = StyleSheet.create({
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        elevation: 2,
        borderWidth: 2,
        borderColor: '#eee',
        paddingVertical: 16,
        borderRadius: 10
    },
    bottomBarItem: {
        flex: 1,
        gap: 4,
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%'
    }
})
