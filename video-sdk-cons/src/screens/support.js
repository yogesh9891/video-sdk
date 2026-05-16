import { View, Text, TouchableOpacity, Modal } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { BackwardIcon, BackwardIcon2, DropDownIcon, LeftIcon } from '../utils/icons'
import ChatContainer from '../components/uniques/session-containers/chat'
import VideoContainer from '../components/uniques/session-containers/video'
import { initiateSocketConnection } from '../utils/socket-connections'
import { navigate } from './_index'
import { CHAT_SOCKET_URI, COLORS } from '../utils/constants'
import { _appScreens } from './_names'
import { QuickMenu } from '../components/commons'
import RNScreenshotPrevent from 'react-native-screenshot-prevent';
import { useIsFocused } from '@react-navigation/native';
import { useSelector } from 'react-redux'
import { GalleryJSX } from '../components/uniques/commons'
import FastImage from 'react-native-fast-image'

export default function Support({ route }) {
    const {
        channel = 'chat',
        roomId,
        label,
        permissions,
    } = route?.params || {}

    const { user } = useSelector(state => state.user);
    const isFocused = useIsFocused();

    const _permissions = {
        canShareFiles: permissions?.canShareFiles,
        canUserPost: permissions?.canUserPost,
        canShareAudio: permissions?.canShareAudio,
        canShareVideo: permissions?.canShareVideo,
        canAccessGallery: permissions?.canAccessGallery,
        canAccessEndCall: permissions?.canAccessEndCall
    }

    const quickMenuRef = useRef(null)
    const [currentChannel, setCurrentChannel] = useState(channel)
    const [connectedState, setConnectedState] = useState({ chat: false, audio: false, video: false })
    const [tabState, setTabState] = useState(null) // gallery 

    const _menus = [{
        type: 'header',
        label: 'Call Types',
    }, {
        label: 'Chat Call',
        onPress: () => setCurrentChannel('chat')
    }, {
        disabled: !_permissions.canShareAudio,
        label: 'Audio Call',
        onPress: () => {
            setConnectedState(prev => ({ ...prev, audio: true }))
            setCurrentChannel('audio')
        }
    }, {
        disabled: !_permissions.canShareVideo,
        label: 'Video Call',
        onPress: () => {
            setConnectedState(prev => ({ ...prev, video: true }))
            setCurrentChannel('video')
        }
    }, {
        type: 'header',
        label: 'Call Options',
    }, {
        disabled: !_permissions.canAccessGallery,
        label: 'Gallery',
        onPress: () => {
            setTabState('gallery')
        }
    }];

    useEffect(() => {
        initiateSocketConnection({
            uri: `${CHAT_SOCKET_URI}/chats`,
            currentUser: user,
            onConnect: connected => {
                setConnectedState(prev => ({ ...prev, chat: connected }))
            }
        })
    }, [roomId])

    useEffect(() => {
        if (isFocused) {
            RNScreenshotPrevent.enabled(true);
        } else {
            RNScreenshotPrevent.enabled(false);
        }
    }, [isFocused]);

    return (
        <View style={{ flex: 1, position: 'relative' }}>
            <View style={{ zIndex: 2, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#C92F38', paddingVertical: 16, paddingHorizontal: 22 }}>
                <TouchableOpacity onPress={() => navigate('app', { screen: _appScreens.home })}>
                    <LeftIcon c='#fff' w={17} />
                </TouchableOpacity>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                    <FastImage
                        source={{ uri: 'https://vedicmeet.com/statics/vedic-meet-circle-logo.webp' }}
                        style={{ width: 34, height: 34, borderRadius: 20 }}
                        resizeMode={FastImage.resizeMode.cover}
                    />
                    <View>
                        <Text style={{ fontWeight: '500', color: '#fff' }}>VEDICMEET</Text>
                        <Text style={{ fontSize: 12, color: '#fff' }}>Admin</Text>
                    </View>
                </View>
                <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 12 }}>
                    <QuickMenu menus={_menus} ref={quickMenuRef} Icon={<DropDownIcon w={30} c='#fff' />} />
                </View>
            </View>

            <View style={{ flex: 1, display: currentChannel === 'chat' ? 'flex' : 'none' }}>
                <ChatContainer
                    currentUser={{
                        _id: user._id,
                        name: user.name,
                        photo: user.profileImage
                    }}
                    threadId={roomId}
                    isConnected={connectedState.chat}
                    permissions={_permissions}
                />
            </View>
            <View style={{ flex: 1, display: currentChannel !== 'chat' ? 'flex' : 'none' }}>
                <VideoContainer
                    roomId={roomId}
                    callType={currentChannel === 'chat' ? null : currentChannel}
                    hasUsedCall={(connectedState.audio || connectedState.video)}
                />
            </View>

            {/* Gallery Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={(tabState === 'gallery')}
                onRequestClose={() => { setTabState(null) }}
            >
                <TouchableOpacity
                    style={{
                        flex: 1,
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        justifyContent: 'flex-end'
                    }}
                    activeOpacity={1}
                    onPress={() => { setTabState(null) }}
                >
                    <GalleryJSX roomId={roomId} />
                </TouchableOpacity>
            </Modal>
        </View>
    )
}