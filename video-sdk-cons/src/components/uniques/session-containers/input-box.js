import React, { useEffect, useRef, useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ToastAndroid, KeyboardAvoidingView, Platform, Keyboard, SafeAreaView } from 'react-native'
import ImagePicker from 'react-native-image-crop-picker';
import { AddIcon, AddIcon2, AttachIcon, CameraIcon, CloseIcon, CrossIcon, CrossIcon2, EmojiIcon, GalleryIcon, KeyboardIcon, MicIcon2, SendIcon, UpArrowIcon } from '../../../utils/icons';
import { useOverlayMenu } from '../../../hooks/useOverlayMenu';
import { CHAT_SOCKET_URI } from '../../../utils/constants';
import axios from 'axios';
import ToolsTabs from '../ToolsTabs';
import { uploadAudioToServer } from '../../../utils/functions/fs-ops';
import { useAudioRecorder } from '../../../hooks/useAudioRecorder';
import AudioMeter from './audio-meter';
import { showToast } from '../../../utils/functions/commons';
import { responsiveHeight } from 'react-native-responsive-dimensions';

export default function InputBox({
    permissions,
    tryingMessageSending,
    threadId,
    currentUser,
    replyTo,
    communityId,
    sendMessage,
    selectTool,
    hideToolBox = true,
    waitlistId
}) {
    const [message, setMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [isToolBoxOpen, setIsToolBoxOpen] = useState(false);
    const [isToolModalOpen, setIsToolModalOpen] = useState(false);
    const [keyboardHeight, setKeyboardHeight] = useState(0);
    const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
    const [isOpen, toggleMenu, MenuComponent] = useOverlayMenu();
    const [isStartingRecording, setIsStartingRecording] = useState(false);

    // Keyboard event listeners
    useEffect(() => {
        const keyboardDidShowListener = Keyboard.addListener(
            'keyboardDidShow',
            (e) => {
                setKeyboardHeight(e.endCoordinates.height);
                setIsKeyboardVisible(true);
                // Ensure the input is visible by scrolling if needed
                setTimeout(() => {
                    // This will help ensure the input is visible
                }, 100);
            }
        );
        const keyboardDidHideListener = Keyboard.addListener(
            'keyboardDidHide',
            () => {
                setKeyboardHeight(0);
                setIsKeyboardVisible(false);
            }
        );
        return () => {
            keyboardDidShowListener?.remove();
            keyboardDidHideListener?.remove();
        };
    }, [waitlistId]);

    // Add additional keyboard handling for better visibility
    const handleInputFocus = () => {
        setIsTyping(true);
        // Ensure the input is visible when focused
        setTimeout(() => {
            // This will help ensure the input is visible
        }, 100);
    };

    const handleInputBlur = () => {
        setIsTyping(false);
    };

    const {
        isRecording,
        startRecording,
        stopRecording,
        metering
    } = useAudioRecorder(
        async (audioUri) => {
            try {
                console.log('Audio recording completed, uploading...');
                const cdnUrl = await uploadAudioToServer(audioUri);
                console.log('Audio uploaded successfully:', cdnUrl);

                const _newMessage = {
                    threadId: threadId,
                    communityId: null,
                    from: {
                        id: currentUser._id,
                        name: currentUser.name,
                        profileImg: currentUser.profileImage
                    },
                    content: '',
                    type: 'audio',
                    replyTo: null,
                    metadata: {
                        filename: 'audio.mp4',
                        mimetype: 'audio/mp4',
                        fileUrl: cdnUrl
                    }
                };

                sendMessage(_newMessage);
                setMessage('');
            } catch (error) {
                console.error('Error uploading audio:', error);
                showToast('Failed to upload audio message');
            }
        });


    const sendTextMessage = async (type = 'message', metadata = null) => {
        if (!message.trim()) return;

        if (tryingMessageSending) {
            const _canSend = await tryingMessageSending();
            if (!_canSend) return;
        }

        const _newMessage = {
            threadId: threadId,
            from: {
                id: currentUser._id,
                name: currentUser.name,
                profileImg: currentUser.profileImage
            },
            content: message.trim(),
            type: type,
            metadata,
            ...(replyTo && { replyTo: replyTo._id }),
            ...(communityId && { communityId: communityId }),
        };

        sendMessage(_newMessage);
        setMessage('');
    };

    const handleCameraCapture = async () => {
        try {
            toggleMenu();
            const options = {
                mediaType: 'photo',
                quality: 1,
                includeBase64: false,
                saveToPhotos: true,
            };

            const response = await ImagePicker.openCamera({
                mediaType: 'photo',
                quality: 1,
                cropping: false,
            });

            const imageUri = response.path;
            const imageType = response.mime;
            const imageName = response.filename || 'camera_image.jpg';

            // Create form data for upload
            const formData = new FormData();
            formData.append('file', {
                uri: imageUri,
                type: imageType,
                name: imageName
            });
            formData.append('type', 'chats');
            const { data } = await axios.post(
                `${CHAT_SOCKET_URI}/api/chats/upload`,
                formData,
                { headers: { 'Content-Type': 'multipart/form-data' } }
            );

            if (!data.success) {
                console.log('Image upload failed:', data.message);
                return;
            }

            const fileUri = data.data.fileUrl;

            const _newMessage = {
                threadId: threadId,
                communityId: '', // Can be populated if needed
                from: {
                    id: currentUser._id,
                    name: currentUser.name,
                    profileImg: currentUser.profileImage
                },
                content: '', // Empty for image messages
                type: 'image', // Setting type to image
                replyTo: null, // No reply for this message
                metadata: {
                    filename: imageName,
                    mimetype: imageType,
                    fileUrl: fileUri
                }
            };

            sendMessage(_newMessage);
            setMessage('');
        } catch (error) {
            console.log(error);
        }
    };

    const handleImagePicker = async () => {
        try {
            toggleMenu();
            const response = await ImagePicker.openPicker({
                mediaType: 'photo',
                quality: 1,
                cropping: false,
            });

            const imageUri = response.path;
            const imageType = response.mime;
            const imageName = response.filename || 'image.jpg';

            // Create form data for upload
            const formData = new FormData();
            formData.append('file', {
                uri: imageUri,
                type: imageType,
                name: imageName
            });
            formData.append('type', 'chats');
            const { data } = await axios.post(
                `${CHAT_SOCKET_URI}/api/chats/upload`,
                formData,
                { headers: { 'Content-Type': 'multipart/form-data' } }
            );

            if (!data.success) {
                console.log('Image upload failed:', data.message);
                return;
            }

            const fileUri = data.data.fileUrl;

            const _newMessage = {
                threadId: threadId,
                communityId: '', // Can be populated if needed
                from: {
                    id: currentUser._id,
                    name: currentUser.name,
                    profileImg: currentUser.profileImage
                },
                content: '', // Empty for image messages
                type: 'image', // Setting type to image
                replyTo: null, // No reply for this message
                metadata: {
                    filename: imageName,
                    mimetype: imageType,
                    fileUrl: fileUri
                }
            };

            sendMessage(_newMessage);
            setMessage('');
        } catch (error) {
            console.log(error);
        }
    };

    return (
        <SafeAreaView style={{ backgroundColor: '#fff', paddingBottom: Platform.OS === 'ios' ? 10 : 0 }}>
            <View style={[
                styles.mainContainer,
                {
                    // Ensure the input box is properly positioned above the keyboard
                    position: 'relative',
                    zIndex: 1000,
                }
            ]}>
                <View style={[
                    styles.inputContainer,
                    {
                        position: 'relative',
                        zIndex: 1000,
                        // Add dynamic padding based on keyboard visibility
                        paddingBottom: isKeyboardVisible ? (Platform.OS === 'ios' ? 40 : 30) : (Platform.OS === 'ios' ? 30 : 20),
                        // Add additional top padding when keyboard is visible
                        paddingTop: isKeyboardVisible ? 16 : 12,
                    }
                ]}>
                    {isRecording ? <View style={styles.inputContainer3}>
                        <View style={{ flexDirection: 'row', gap: 24, alignItems: 'center', paddingHorizontal: 24 }}>
                            <AudioMeter
                                level={metering}
                                isActive={isRecording}
                            />
                            <Text style={{ color: '#fff', fontWeight: '600' }}>Recording...</Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 8 }}>
                            <TouchableOpacity
                                style={{ backgroundColor: '#fff', borderRadius: 100, padding: 4 }}
                                onPress={() => stopRecording({ send: false })}
                            >
                                <CrossIcon2 />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={{ backgroundColor: '#4CAF50', borderRadius: 100, padding: 4 }}
                                onPress={() => stopRecording({ send: true })}
                            >
                                <SendIcon name="send" w={18} color="#fff" />
                            </TouchableOpacity>
                        </View>
                    </View> : <View style={styles.inputContainer2}>

                        {hideToolBox && <TouchableOpacity onPress={() => setIsToolBoxOpen(!isToolBoxOpen)} style={{ paddingHorizontal: 8 }}>
                            {isToolBoxOpen ? <KeyboardIcon /> : <AddIcon2 />}
                        </TouchableOpacity>}

                        <TextInput
                            style={styles.input}
                            placeholder="Your message"
                            placeholderTextColor="#000"
                            value={message}
                            onChangeText={setMessage}
                            onFocus={handleInputFocus}
                            onBlur={handleInputBlur}
                            multiline
                            keyboardType="default"
                            returnKeyType="default"
                            blurOnSubmit={false}
                            enablesReturnKeyAutomatically={true}
                            textAlignVertical="top"
                            onLayout={(event) => { }}
                        />

                        <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginRight: 12 }} onPress={handleCameraCapture}>
                            <CameraIcon w={28} />
                        </TouchableOpacity>

                    </View>}

                    <TouchableOpacity
                        style={[
                            styles.sendButton,
                            ...(isRecording ? [{ display: 'none' }] : [])
                        ]}
                        onPress={async () => {
                            if (!permissions?.canUserPost) {
                                showToast('You are not allowed to post!');
                                return;
                            }

                            if (message?.trim()?.length == 0) {
                                if (isRecording) {
                                    stopRecording({ send: true });
                                    return;
                                }

                                setIsStartingRecording(true);

                                try {
                                    await startRecording();
                                } catch (error) {
                                    showToast('Failed to start recording');
                                } finally {
                                    setIsStartingRecording(false);
                                }
                            } else {
                                if (!permissions?.canUserPost) {
                                    showToast('You are not allowed to post!');
                                    return;
                                }

                                if (isRecording) {
                                    stopRecording({ send: true });
                                    return;
                                }

                                if (message?.trim()?.length > 0) {
                                    const _regexCheck = /(\b[\w\.-]+@[\w\.-]+\.\w{2,4}\b)|(\b(?:\+\d{1,3}[-. ]?)?\d{10}\b)/g.test(message);
                                    if (_regexCheck) {
                                        showToast('Message cannot contain email or phone number!');
                                        return;
                                    }
                                    sendTextMessage();
                                } else {
                                    console.log('no message')
                                }
                            }
                        }}
                    >
                        {(message?.trim()?.length > 0) ?
                            <SendIcon name="send" w={18} color={"#fff"} /> :
                            <MicIcon2 w={18} />}
                    </TouchableOpacity>
                </View>

                {isToolBoxOpen && <ToolsTabs
                    onToolPress={(_tool) => {
                        selectTool(_tool);
                        setIsToolBoxOpen(false);
                    }}
                />}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    mainContainer: {
        backgroundColor: '#fff',
        position: 'relative',
        zIndex: 1000,
        paddingBottom: Platform.OS === 'ios' ? 0 : 0, // Remove fixed padding to let KeyboardAvoidingView handle it
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12, // Increased padding from 8 to 12
        borderTopWidth: 1,
        borderTopColor: '#E5E7EB',
        gap: 6,
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: -2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 5,
        minHeight: 70, // Increased from 60 to 70
        position: 'relative',
        zIndex: 1001,
        // Add safe area padding for better keyboard handling
        paddingBottom: Platform.OS === 'ios' ? 30 : 20, // Increased padding
    },
    inputContainer2: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        backgroundColor: '#fff',
        borderColor: '#eee',
        borderRadius: 100
    },
    inputContainer3: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        paddingVertical: 7,
        backgroundColor: '#c92f38',
        borderColor: '#eee',
        borderRadius: 100
    },

    input: {
        flex: 1,
        borderRadius: 20,
        paddingHorizontal: 15,
        paddingVertical: 15, // Increased from 12 to 15
        marginHorizontal: 3,
        color: '#000',
        minHeight: 55, // Increased from 45 to 55
        maxHeight: 120, // Increased from 100 to 120
        textAlignVertical: 'center',
        paddingTop: 12, // Increased from 10 to 12
        paddingBottom: 12, // Increased from 10 to 12
        lineHeight: 20,
        fontSize: 16
    },
    sendButton: {
        padding: 12, // Increased from 9 to 12
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        backgroundColor: '#fff',
        borderColor: '#000',
        borderRadius: 100
    },
    micButton: {
        padding: 12, // Increased from 9 to 12
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        backgroundColor: '#fff',
        borderColor: '#000',
        borderRadius: 100,
        marginRight: 8
    },
});