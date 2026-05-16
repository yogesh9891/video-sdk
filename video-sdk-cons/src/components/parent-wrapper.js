import { View, Text, TouchableOpacity, Modal, ActivityIndicator, StyleSheet, StatusBar, Platform } from 'react-native'
import React, { useEffect, useState } from 'react'
import FastImage from 'react-native-fast-image';
import { useSelector } from 'react-redux';
import { P } from './styled';
import { ConsultationIcon, HomeIcon, NotificationIcon, PerformanceIcon, WalletIcon } from '../assets/icons/index'
import { goBack, navigate, navigationRef } from '../screens/_index'
import { TourGuideZone } from 'rn-tourguide';
export default function ParentWrapper({ customHeader = null, hideBottomBar = false, children, label, load = false, loadMessage = null }) {

    const { name, profilePicture, userName } = useSelector((state) => state.auth.userData);

    return (
        <View style={{ flex: 1, position: 'relative', backgroundColor: '#fff' }}>
            <StatusBar
                translucent={true}
                backgroundColor={'#C92F38'}
                barStyle={'light-content'}
            />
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
            <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 20,
                paddingVertical: 16,
                paddingTop: 40,
                backgroundColor: '#C92F38'
            }}>
                <TouchableOpacity
                    onPress={() => {
                        navigate('ProfilePage')
                    }}
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12
                    }}
                >
                    <FastImage
                        source={{ uri: profilePicture }}
                        style={{ width: 40, height: 40, borderRadius: 100, borderWidth: 2, borderColor: '#fff' }}
                    />
                    <View>
                        <Text style={{ color: '#fff', fontSize: 12, opacity: 0.9, fontWeight: '600' }}>Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'},</Text>
                        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>
                            {name?.length > 15 ? name?.slice(0, 12) + '...' : name}
                        </Text>
                    </View>
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                    <TouchableOpacity onPress={() => navigate('WalletContainer')}>
                        <WalletIcon />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => { navigate('NotificationContainer') }}>
                        <NotificationIcon />
                    </TouchableOpacity>
                </View>
            </View>

            {customHeader && customHeader}

            <View style={{ flex: 1 }}>
                {children}
            </View>

            {/* {!hideBottomBar && currentScreen !== 'Home' && <BottomBar currentScreen={currentScreen} />} */}
        </View>
    )
}

export const BottomBar = ({ navigation }) => {

    const [currentScreen, setCurrentScreen] = useState(null);

    useEffect(() => {
        // Check initial route when component mounts
        if (navigationRef.isReady()) {
            const currentRoute = navigationRef.getCurrentRoute();
            console.log("currentRoute", currentRoute);
            setCurrentScreen(currentRoute?.name)
        }

        // Add listener for future navigation changes
        const unsubscribe = navigationRef.addListener('state', () => {
            if (navigationRef.isReady()) {
                const route = navigationRef.getCurrentRoute();
                setCurrentScreen(route?.name)
            }
        });

        return () => {
            // Clean up listener on unmount
            if (unsubscribe) unsubscribe();
        };
    }, []);

    const _blockedScreen = ['Call', 'IncomingCallUI', 'IncomingCallUI']

    if (!_blockedScreen.includes(currentScreen)) {
        return (
            <View style={styles.bottomBar}>
                <TouchableOpacity
                    onPress={() => {
                        console.log('trying to navigate to home')
                        navigation.navigate('Home')
                        console.log('current screen : ', currentScreen)
                        // navigate('AvailabilityDashboardContainer')
                        // navigate('CategoryContainer', { path: 'call' })
                        // navigate('AvailabilityDashboardContainer', { path: 'chat' })
                        // navigate('WaitlistChatContainer')
                        // navigate('WaitlistAudioContainer')
                        // navigate('WaitlistVCContainer')
                    }}
                    style={styles.bottomBarItem}>
                    <HomeIcon c={'Home' == currentScreen ? '#C92F38' : '#000'} w={20} />
                    <P>Home 1</P>
                </TouchableOpacity>
                <View style={styles.bottomBarItem}>
                    <TourGuideZone
                        zone={7}
                        text={<View style={{}}>
                            <Text style={{ color: '#fff', fontSize: 21, fontWeight: '600', marginBottom: 20 }}>Consultation</Text>
                            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '300' }}>This section maintains a complete record of your past consultations, allowing you to review previous sessions and understand user concerns better.</Text>
                        </View>}
                        style={{
                            position: 'absolute',
                            zIndex: 1,
                            width: '100%',
                            height: '100%',
                            bottom: 0
                        }}
                    >
                        <TouchableOpacity onPress={() => {
                            navigate('Orders')
                        }} style={styles.bottomBarItem}>
                            <ConsultationIcon c={'Orders' == currentScreen ? '#C92F38' : '#000'} w={20} />
                            <P>Consultation</P>
                        </TouchableOpacity>
                    </TourGuideZone>
                </View>
                <View style={styles.bottomBarItem}>
                    <TourGuideZone
                        zone={8}
                        text={<View style={{}}>
                            <Text style={{ color: '#fff', fontSize: 21, fontWeight: '600', marginBottom: 20 }}>Performance</Text>
                            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '300' }}>This section helps consultants track their ranking and overall activity on the platform. The ranking is based on availability, completed sessions, and user feedback.</Text>
                        </View>}
                        style={{
                            position: 'absolute',
                            zIndex: 1,
                            width: '100%',
                            height: '100%',
                            bottom: 0
                        }}
                    >
                        <TouchableOpacity
                            onPress={() => {
                                navigate('RankingContainer')
                            }} style={styles.bottomBarItem}>
                            <PerformanceIcon c={'RankingContainer' == currentScreen ? '#C92F38' : '#000'} w={20} />
                            <P>Performance</P>
                        </TouchableOpacity>
                    </TourGuideZone>
                </View>
            </View>
        )
    }
}

export function SimpleWrapper({ children, rightHeader = null, title = 'Screen' }) {

    return <View style={{ flex: 1, position: 'relative', backgroundColor: '#fff' }}>
        <StatusBar
            translucent={true}
            backgroundColor={'transparent'}
            barStyle={'dark-content'}
        />
        <View style={{
            padding: 20,
            flexDirection: 'row',
            backgroundColor: '#fff',
            ...Platform.select({
                ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.25,
                    shadowRadius: 3.84,
                },
                android: {
                    elevation: 5,
                }
            })
        }}>
            <TouchableOpacity onPress={() => goBack()}>
                <BackwardIcon2 w={30} />
            </TouchableOpacity>
            <Text style={{ flex: 1, color: '#000', fontSize: 20, fontWeight: '500', textAlign: 'center' }}>{title}</Text>
            {rightHeader}
        </View>
        <View style={{ flex: 1 }}>
            {children}
        </View>
    </View>
}

const styles = StyleSheet.create({
    bottomBar: {
        position: 'absolute',
        bottom: 20,
        left: 20,
        right: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        borderColor: '#eee',
        paddingVertical: 12,
        borderRadius: 16,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
            },
            android: {
                elevation: 4,
            }
        }),
    },
    bottomBarItem: {
        flex: 1,
        gap: 4,
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%'
    }
})
