import { View, Text, TouchableOpacity, Image, StatusBar, Platform } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import ChatContainer from '../components/uniques/session-containers/chat'
import { getSocket, initiateSocketConnection } from '../utils/socket-connections'
import { navigate } from './_index'
import { APP_SOCKET_URI, CHAT_SOCKET_URI, COLORS } from '../utils/constant'
import { _appScreens } from './_names'
import { useSelector } from 'react-redux'
import IMAGES from '../constants/Images'
import { _EVENT_EMITTER_EVENTS } from '../utils/event-emitter'
import NAVIGATION_KEYS from '../navigation/NavigationKeys'
import { ConsultantViewJSX } from '../components/uniques/consultant-view'

export default function Sessions({ route }) {
    const {
        roomId,
        waitlistId,
    } = route?.params || {}

    const { user } = useSelector(state => state.user);
    const _permissions = {
        canShareFiles: false,
        canUserPost: false,
        canShareAudio: false,
        canShareVideo: false,
        canAccessGallery: true,
        canAccessEndCall: false
    }

    const chatContainerRef = useRef(null)

    const appSocket = getSocket(`${APP_SOCKET_URI}/app`);
    const [connectedState, setConnectedState] = useState({ chat: false, audio: false, video: false })
    const [sessionDetails, setSessionDetails] = useState(null);
    const [viewConsultantFormRequest, setViewConsultantFormRequest] = useState(null);

    useEffect(() => {
        initiateSocketConnection({
            uri: `${CHAT_SOCKET_URI}/chats`,
            currentUser: user,
            onConnect: connected => {
                setConnectedState(prev => ({ ...prev, chat: connected }))
            }
        });

        if (waitlistId && appSocket) {
            appSocket.emit('get-session-details', { waitlistId }, ({ success, data }) => {
                if (success && data) {
                    setSessionDetails(data);
                }
            });
        }

    }, [roomId, appSocket, waitlistId])

    return (
        <View style={{ flex: 1, position: 'relative' }}>
            <View style={{ zIndex: 2, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#c92f38', paddingVertical: 16, paddingHorizontal: 22, paddingTop: Platform.OS === 'ios' ? (StatusBar.currentHeight || 0) + 50 : 10 }}>
                <TouchableOpacity
                    onPress={() => {
                        navigate('app', { screen: _appScreens.home })
                    }}
                    style={{
                        paddingHorizontal: 10,
                        paddingVertical: 10,
                        marginLeft: -10,
                    }}>
                    <Image
                        style={{ height: 20, width: 22 }}
                        source={IMAGES.BACK_ICON}
                        tintColor={'#fff'}
                    />
                </TouchableOpacity>

                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Image
                        source={{ uri: sessionDetails?.consultantDetails?.profileImage }}
                        style={{ width: 40, height: 40, borderRadius: 20 }}
                    />
                    <View>
                        <Text style={{ fontSize: 16, color: '#fff', flex: 1, textTransform: 'capitalize' }}>{sessionDetails?.consultantDetails?.accountName || 'Sessions'}</Text>
                        <Text style={{ color: '#fff', fontSize: 12 }}>Chat Ended</Text>
                    </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 24 }}>

                </View>
            </View>
            <View style={{ flex: 1 }}>
                <View style={{ flex: 1, display: 'flex' }}>
                    <ChatContainer
                        ref={chatContainerRef}
                        currentUser={{
                            _id: user._id,
                            name: user.name,
                            photo: user.profileImage
                        }}
                        waitlistId={waitlistId}
                        threadId={roomId}
                        isConnected={connectedState.chat}
                        permissions={_permissions}
                        hideCompleteInputBox={true}
                    />
                    <TouchableOpacity
                        onPress={() => {
                            setViewConsultantFormRequest(sessionDetails?.consultantDetails?._id);
                        }}
                        style={{
                            backgroundColor: COLORS.primary,
                            paddingHorizontal: 12,
                            paddingVertical: 12,
                            marginHorizontal: 12,
                            marginBottom: 18,
                            borderRadius: 30
                        }}
                    >
                        <Text style={{ color: '#fff', textAlign: 'center', fontSize: 18, fontWeight: '600' }}>CONSULT AGAIN</Text>
                    </TouchableOpacity>
                </View>
            </View>
            {viewConsultantFormRequest && <ConsultantViewJSX
                id={viewConsultantFormRequest}
                closeCons={() => { setViewConsultantFormRequest(null) }}
            />
            }
        </View>
    )
}