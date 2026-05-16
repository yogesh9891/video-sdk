import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View, Text, TouchableOpacity, ActivityIndicator, Modal, Dimensions, FlatList, Animated } from "react-native"
import Video from 'react-native-video';
import { WebView } from 'react-native-webview';

import { PrimaryButton, RatingComponent } from "../styled";
import { _course } from "../../utils/db/courses/content";
import { calculateRatings } from "../../utils/functions/commons";
import { CHAT_SOCKET_URI } from '../../utils/constant';
import axios from 'axios';
import COLORS from '../../constants/Colors';
import { CloseIcon } from '../../utils/icons';
import IMAGES from '../../constants/Images';
import { getConfettiHTML } from '../../assets/confetti-animation.js';



// // Generate Firebase Dynamic Links for testing
// import dynamicLinks from '@react-native-firebase/dynamic-links';
// export const generateDynamicLink = async (screen, params = {}) => {
//     try {
//         const link = await dynamicLinks().buildShortLink({
//             link: `https://vedicmeet.page.link/${screen}`,
//             domainUriPrefix: 'https://vedicmeet.page.link',
//             android: {
//                 packageName: 'com.vedicmeet.user', // Update with your actual package name
//                 fallbackUrl: 'https://vedicmeet.com',
//             },
//             ios: {
//                 bundleId: 'com.vedicmeet.user', // Update with your actual bundle ID
//                 fallbackUrl: 'https://vedicmeet.com',
//             },
//             social: {
//                 title: 'Vedic Meet',
//                 descriptionText: 'Open Vedic Meet App',
//                 imageUrl: 'https://vedicmeet.com/logo.png', // Update with your logo URL
//             },
//             navigation: {
//                 forcedRedirectEnabled: true,
//             },
//         }, dynamicLinks.ShortLinkType.DEFAULT);

//         console.log(`Generated Dynamic Link for ${screen}:`, link);
//         return link;
//     } catch (error) {
//         console.error('Error generating dynamic link:', error);
//         return null;
//     }
// };

export const VideoPlayer = ({ videoUrl }) => {
    const videoRef = useRef(null);
    const [isPaused, setIsPaused] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const currentTimeRef = useRef(0);
    const durationRef = useRef(0);

    const [formattedTime, setFormattedTime] = useState({
        current: '00:00',
        duration: '00:00',
    });

    const handleLoad = useCallback((data) => {
        durationRef.current = Math.floor(data.duration);
        setFormattedTime((prev) => ({
            ...prev,
            duration: formatTime(durationRef.current),
        }));
        setIsLoading(false);
    }, []);

    const handleProgress = useCallback((data) => {
        currentTimeRef.current = Math.floor(data.currentTime);
        setFormattedTime((prev) => ({
            ...prev,
            current: formatTime(currentTimeRef.current),
        }));
    }, []);

    const togglePausePlay = useCallback(() => {
        setIsPaused((prev) => !prev);
    }, []);

    const toggleFullscreen = useCallback(() => {
        setIsFullscreen((prev) => !prev);
    }, []);

    const formatTime = (time) => {
        if (!time || isNaN(time)) return '00:00';
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes < 10 ? '0' : ''}${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    };

    const VideoComponent = useCallback(
        ({ fullscreen }) => (
            <View
                style={[
                    videoStyles.videoContainer,
                    fullscreen && videoStyles.fullscreenVideo,
                ]}
            >
                {isLoading && (
                    <ActivityIndicator
                        style={videoStyles.loading}
                        size="large"
                        color="#0000ff"
                    />
                )}
                <Video
                    ref={videoRef}
                    source={{ uri: videoUrl }}
                    style={fullscreen ? videoStyles.fullscreenVideo : videoStyles.video}
                    paused={isPaused}
                    onLoad={handleLoad}
                    onProgress={handleProgress}
                    resizeMode={fullscreen ? 'cover' : 'contain'}
                    onError={(e) => console.error('Video Error:', e)}
                />
                {/* Controls */}
                <View style={videoStyles.controls}>
                    <TouchableOpacity
                        onPress={togglePausePlay}
                        style={videoStyles.controlButton}
                    >
                        <Text style={videoStyles.controlText}>
                            {isPaused ? 'Play' : 'Pause'}
                        </Text>
                    </TouchableOpacity>
                    <Text style={videoStyles.time}>
                        {formattedTime.current} / {formattedTime.duration}
                    </Text>
                    <TouchableOpacity
                        onPress={toggleFullscreen}
                        style={videoStyles.controlButton}
                    >
                        <Text style={videoStyles.controlText}>
                            {fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        ),
        [isPaused, isLoading, formattedTime]
    );

    return (
        <>
            {!isFullscreen && <VideoComponent fullscreen={false} />}
            {isFullscreen && (
                <Modal
                    visible={isFullscreen}
                    transparent={false}
                    animationType="fade"
                >
                    <View style={videoStyles.fullscreenContainer}>
                        <VideoComponent fullscreen />
                    </View>
                </Modal>
            )}
        </>
    );
};







const videoStyles = StyleSheet.create({
    videoContainer: {
        width: '100%',
        height: 300,
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullscreenContainer: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullscreenVideo: {
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
    },
    video: {
        width: '100%',
        height: 300,
    },
    controls: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 10,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        width: '100%',
        position: 'absolute',
        bottom: 0,
    },
    controlButton: {
        padding: 10,
        backgroundColor: '#1E90FF',
        borderRadius: 5,
    },
    controlText: {
        color: '#fff',
        fontSize: 14,
    },
    time: {
        color: '#fff',
        fontSize: 14,
    },
    loading: {
        position: 'absolute',
        zIndex: 1,
    },
});


export const GalleryJSX = ({ roomId }) => {
    const [mediaFiles, setMediaFiles] = useState([])
    const [selectedItem, setSelectedItem] = useState(null)
    const [isFullScreen, setIsFullScreen] = useState(false)
    const [imageLoading, setImageLoading] = useState(false)
    // Get screen width to calculate grid dimensions
    const screenWidth = Dimensions.get('window').width
    const itemWidth = (screenWidth - 60) / 2 // 2 items per row with padding

    useEffect(() => {
        axios.get(`${CHAT_SOCKET_URI}/api/chats/get-media-files?threadId=${roomId}`)
            .then(({ data: { success, data } }) => {
                setMediaFiles(success ? data : [])
            })
            .catch(err => {
                setMediaFiles([])
            })
    }, [roomId])

    const handleImagePress = (item) => {
        if (item.type === 'image') {
            if (selectedItem && selectedItem._id === item._id && isFullScreen) {
                // If same image is tapped and it's full screen, minimize it
                setIsFullScreen(false)
                setSelectedItem(null)
            } else {
                // If different image or not full screen, show full screen
                setSelectedItem(item)
                setIsFullScreen(true)
                setImageLoading(true)
            }
        } else {
            // For non-image items, just set as selected
            setSelectedItem(item)
        }
    }

    const renderMediaItem = ({ item, index }) => {
        const isAudio = item.type === 'audio'

        return (
            <TouchableOpacity
                style={[styles.mediaItem, { width: itemWidth, height: itemWidth }]}
                onPress={() => handleImagePress(item)}
            >
                {isAudio ? (
                    <View style={styles.audioContainer}>
                        <View style={styles.audioIcon}>
                            <Text style={styles.audioIconText}>♪</Text>
                        </View>
                        <Text style={styles.audioText}>Audio</Text>
                        <Text style={styles.audioFilename} numberOfLines={1}>
                            {item.metadata.filename}
                        </Text>
                    </View>
                ) : (
                    <Image
                        source={{ uri: item.metadata.fileUrl }}
                        style={styles.image}
                        resizeMode="cover"
                    />
                )}
                <View style={styles.timeStampContainer}>
                    <Text style={styles.timeStamp}>
                        {new Date(item.createdAt).toLocaleDateString()}
                    </Text>
                </View>
            </TouchableOpacity>
        )
    }

    return (
        <>
            <View
                style={{
                    backgroundColor: '#fff',
                    borderTopLeftRadius: 20,
                    borderTopRightRadius: 20,
                    padding: 20,
                    paddingBottom: 40,
                    // ...(selectedItem ? {
                    //     height: Dimensions.get('window').height - 200
                    // } : {
                    //     minHeight: 300,
                    //     maxHeight: Dimensions.get('window').height - 200
                    // })
                    minHeight: 300,
                    maxHeight: Dimensions.get('window').height - 200
                }}
            >
                <View style={{ alignItems: 'center', marginBottom: 20 }}>
                    <View style={{ width: 50, height: 5, backgroundColor: '#ccc', borderRadius: 5 }}></View>
                </View>
                <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 16 }}>Gallery</Text>

                {mediaFiles.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No media files found</Text>
                    </View>
                ) : (
                    <FlatList
                        data={mediaFiles}
                        renderItem={renderMediaItem}
                        keyExtractor={item => item._id}
                        numColumns={2}
                        columnWrapperStyle={styles.columnWrapper}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 20 }}
                    />
                )}
            </View>

            {/* Full Screen Image Modal */}
            {isFullScreen && selectedItem && selectedItem.type === 'image' && (
                <Modal
                    visible={isFullScreen}
                    transparent={true}
                    animationType="fade"
                    onRequestClose={() => {
                        setIsFullScreen(false)
                        setSelectedItem(null)
                    }}
                >
                    <View style={styles.fullScreenContainer}>
                        <TouchableOpacity
                            style={styles.fullScreenImageContainer}
                            onPress={() => {
                                setIsFullScreen(false)
                                setSelectedItem(null)
                            }}
                            activeOpacity={1}
                        >
                            {imageLoading && (
                                <ActivityIndicator size="large" color="white" style={styles.loadingIndicator} />
                            )}
                            <Image
                                key={selectedItem.metadata?.fileUrl}
                                source={{ uri: selectedItem.metadata.fileUrl }}
                                style={styles.fullScreenImage}
                                resizeMode="contain"
                                onError={(error) => {
                                    setImageLoading(false)
                                }}
                                onLoadStart={() => {
                                    setImageLoading(true)
                                }}
                                onLoad={() => {
                                    setImageLoading(false)
                                }}
                            />
                        </TouchableOpacity>

                        {/* Close button */}
                        <TouchableOpacity
                            style={styles.closeButton}
                            onPress={() => {
                                setIsFullScreen(false)
                                setSelectedItem(null)
                            }}
                        >
                            <Text style={styles.closeButtonText}>✕</Text>
                        </TouchableOpacity>
                    </View>
                </Modal>
            )}
        </>
    )
}

export const NextCallerModalJSX = () => {
    return (
        <View
            style={{
                backgroundColor: '#fff',
                borderRadius: 16,
                padding: 24,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 4,
                margin: 20,
            }}
        >
            <Text
                style={{
                    fontSize: 20,
                    fontWeight: 'bold',
                    color: '#333',
                    marginBottom: 12
                }}
            >
                This Consultant is not available right now.
            </Text>
            <Text
                style={{
                    fontSize: 16,
                    color: '#666',
                    marginTop: 16
                }}
            >
                Please wait for the next consultant, we are connecting you in 3 seconds.
            </Text>
        </View>
    )
}

// Lottie Confetti Animation Component using WebView
const ConfettiAnimation = ({ fullscreen = false }) => {
    const htmlContent = getConfettiHTML();

    const containerStyle = fullscreen ? {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1000,
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
    } : {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1,
    };

    return (
        <View style={[containerStyle, { pointerEvents: 'none' }]}>
            <WebView
                source={{ html: htmlContent }}
                style={{
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'transparent',
                }}
                scrollEnabled={false}
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                startInLoadingState={false}
                mixedContentMode="compatibility"
                allowsInlineMediaPlayback={true}
                mediaPlaybackRequiresUserAction={false}
                pointerEvents="none"
            />
        </View>
    );
};

export const ExtraCoinsModalJSX = ({ extraCoins, onClose, discount }) => {
    return (
        <>
            {/* Fullscreen Confetti Animation */}
            <ConfettiAnimation fullscreen={true} />

            {/* Modal Content */}
            <View
                style={{
                    backgroundColor: '#fff',
                    borderRadius: 24,
                    paddingHorizontal: 24,
                    paddingTop: 32,
                    paddingBottom: 32,
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.22,
                    shadowRadius: 8,
                    elevation: 8,
                    margin: 12,
                    minWidth: 320,
                    minHeight: 180,
                    position: 'relative',
                    zIndex: 2, // Above confetti but below close button
                }}
            >
                {/* Close Button */}
                <TouchableOpacity
                    onPress={onClose}
                    style={{
                        position: 'absolute',
                        top: 16,
                        right: 16,
                        width: 28,
                        height: 28,
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1001
                    }}
                >
                    <CloseIcon w={36} c={'#fff'} />
                </TouchableOpacity>

                {/* Content */}
                <View style={{ alignItems: 'center' }}>
                    <Image
                        source={IMAGES.VEDIC_COIN}
                        style={{
                            height: 48,
                            width: 48,
                            alignSelf: 'center',
                            marginBottom: 18,
                        }}
                    />
                    {/* Main message */}
                    <Text style={{
                        fontSize: 20,
                        fontWeight: '600',
                        color: '#c92f38',
                        marginBottom: 18,
                        textAlign: 'center',
                    }}>
                        'VEDICMEET{discount}' applied
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                        <Image
                            source={IMAGES.VEDIC_COIN}
                            style={{ width: 20, height: 20, marginBottom: 20 }}
                            resizeMode="contain"
                        />
                        <Text
                            style={{
                                fontSize: 18,
                                fontWeight: '400',
                                color: '#111',
                                textAlign: 'center',
                            }}
                        >
                            {extraCoins} extra in your wallet with this coupon!
                        </Text>
                    </View>

                    {/* Congratulations */}
                    <Text
                        style={{
                            fontSize: 22,
                            color: '#E23636',
                            fontWeight: '600',
                            marginTop: 10,
                            textAlign: 'center'
                        }}
                    >
                        Congratulations!!
                    </Text>
                </View>
            </View>
        </>
    )
}

export const CancelCallModalJSX = ({ onSelectReason }) => {
    const reasons = [
        { key: 'consultant_not_available', label: 'Consultant not available for a long time' },
        { key: 'waiting_time_too_long', label: 'Waiting time is too long' },
        { key: 'want_to_join_another_consultant', label: 'Want to join another consultant' },
        { key: 'not_ready_right_now', label: 'I\'m not ready right now' },
        { key: 'got_the_call_but_couldnt_connect', label: 'Got the call but couldn\'t connect' },
        { key: 'just_want_to_cancel_now', label: 'Just want to cancel now' },
        { key: 'let_waitlist_continue', label: 'Okay, let\'s wait for consultant' }
    ];

    const reasonBoxStyle = {
        backgroundColor: '#f5f5f5',
        borderRadius: 8,
        padding: 12,
        marginBottom: 10,
        width: '100%'
    };

    const continueSessionStyle = {
        backgroundColor: COLORS.PRIMARY_COLOR,
        color: '#fff',
        borderRadius: 8,
        padding: 12,
        marginBottom: 10,
        width: '100%'
    };
    return (
        <View
            style={{
                backgroundColor: '#fff',
                borderRadius: 16,
                padding: 24,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 4,
                margin: 20,
            }}
        >
            <Text
                style={{
                    fontSize: 20,
                    fontWeight: 'bold',
                    color: '#333',
                    marginBottom: 16,
                    // textAlign: 'center'
                }}
            >
                Why do you want to cancel this session?
            </Text>
            <View style={{ width: '100%', marginTop: 8 }}>
                {reasons.map((reason, idx) => (
                    <TouchableOpacity
                        key={idx}
                        style={{
                            ...(reason.key === 'let_waitlist_continue' ? continueSessionStyle : reasonBoxStyle),
                            marginBottom: idx === reasons.length - 1 ? 0 : 10
                        }}
                        onPress={() => {
                            onSelectReason(reason.key)
                        }}
                    >
                        <Text style={{ fontSize: 16, color: reason.key === 'let_waitlist_continue' ? '#fff' : '#333' }}>
                            {reason.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
}

export const ShowInfoForPermissionBatteryOptimization = ({ onConfirm, onClose }) => {
    return (
        <View
            style={{
                // padding: 30,
                // marginHorizontal: 18,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#fafcff'
            }}
        >
            <View
                style={{
                    backgroundColor: '#e8f0fe',
                    borderRadius: 64,
                    height: 72,
                    width: 72,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16,
                }}
            >
                <Text style={{ fontSize: 40, color: '#3a6fd8' }}>🔋</Text>
            </View>
            <Text
                style={{
                    fontSize: 20,
                    fontWeight: '600',
                    color: '#1a334d',
                    marginBottom: 11,
                    textAlign: 'center',
                    lineHeight: 28,
                }}
            >
                Enable Background Permission
            </Text>
            <Text
                style={{
                    fontSize: 16,
                    color: '#46576e',
                    marginBottom: 4,
                    textAlign: 'center',
                    lineHeight: 23,
                }}
            >
                To stay connected with your consultant, please allow background access in the next prompt. Without this, you may miss important call notifications.
            </Text>
            <Text
                style={{
                    fontSize: 14,
                    color: '#a3adc2',
                    marginBottom: 0,
                    marginTop: 4,
                    textAlign: 'center',
                }}
            >
                You can always change this later from your device settings.
            </Text>
            <View style={{ width: '100%', marginTop: 30 }}>
                <PrimaryButton
                    btnStyle={{
                        backgroundColor: COLORS.PRIMARY_COLOR,
                        borderRadius: 20,
                        paddingVertical: 13,
                        width: '100%',
                        shadowColor: COLORS.PRIMARY_COLOR,
                        shadowOffset: { width: 0, height: 3 },
                        shadowOpacity: 0.08,
                        shadowRadius: 4,
                        elevation: 2,
                        alignItems: "center"
                    }}
                    label="Continue"
                    type="primary"
                    onPress={onConfirm}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    columnWrapper: {
        justifyContent: 'space-between',
        marginBottom: 15
    },
    mediaItem: {
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: '#f0f0f0',
        position: 'relative'
    },
    image: {
        width: '100%',
        height: '100%'
    },
    audioContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 10,
        backgroundColor: '#e1e1e1'
    },
    audioIcon: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8
    },
    audioIconText: {
        color: 'white',
        fontSize: 28,
        fontWeight: 'bold'
    },
    audioText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333'
    },
    audioFilename: {
        fontSize: 12,
        color: '#666',
        marginTop: 4,
        textAlign: 'center'
    },
    timeStampContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        padding: 4
    },
    timeStamp: {
        color: 'white',
        fontSize: 10,
        textAlign: 'right'
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 200
    },
    emptyText: {
        fontSize: 16,
        color: '#999'
    },
    fullScreenContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullScreenImageContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullScreenImage: {
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
        flex: 1,
    },
    loadingIndicator: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        marginLeft: -20,
        marginTop: -20,
        zIndex: 1,
    },
    closeButton: {
        position: 'absolute',
        top: 50,
        right: 20,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 20,
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButtonText: {
        color: 'white',
        fontSize: 24,
    },
    debugText: {
        color: 'white',
        fontSize: 12,
        textAlign: 'center',
        marginTop: 10,
        paddingHorizontal: 20,
    },
});
