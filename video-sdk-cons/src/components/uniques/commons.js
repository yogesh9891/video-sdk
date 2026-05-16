import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View, Text, TouchableOpacity, ActivityIndicator, Modal, Dimensions, FlatList } from "react-native"
import { CHAT_SOCKET_URI } from '../../utils/constants';
import axios from 'axios';
import FONTS from '../../constants/Fonts';
import COLORS from '../../constants/Colors';
import IMAGES from '../../constants/Images';
import { destinyPersonality } from '../../utils/functions/commons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Clipboard from '@react-native-clipboard/clipboard';
import Toast from 'react-native-toast-message';
import { getQuickNotes } from '../../utils/controller/support';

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
    const itemWidth = (screenWidth - 80) / 2 // 2 items per row with padding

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

export const SessionDetailsJSX = ({ userDetails, sessionDetails }) => {
    const { profileImage, name, zodiac } = userDetails || {};
    const form = sessionDetails?.request_form || {};
    const sessionFields = [
        { label: 'Concern', value: form.concern },
        { label: 'Date of Birth', value: form.dateOfBirth },
        { label: 'Time of Birth', value: form.timeOfBirth },
        { label: 'Place of Birth', value: form.placeOfBirth },
        { label: 'Gender', value: form.gender },
        { label: 'Marital Status', value: form.maritalStatus },
        { label: 'Language', value: form.language == 2 ? 'Hindi' : 'English' },
        // { label: 'Phone Number', value: form.phoneNumber },
    ];

    const { personality, destiny, personalYear } = destinyPersonality(form.dateOfBirth);

    return (
        <View style={{ backgroundColor: COLORS.BACKGROUND_COLOR, flex: 1, padding: 20 }}>
            {/* User Card */}
            <View style={{ alignItems: 'center', marginBottom: 24 }}>
                <Image
                    source={profileImage ? { uri: profileImage } : IMAGES.CIRCLE}
                    style={{ width: 120, height: 120, borderRadius: 60, marginBottom: 12, backgroundColor: COLORS.WHITE }}
                    resizeMode="cover"
                />
                <Text style={{ fontSize: 20, fontFamily: FONTS.FONT_BOLD, color: COLORS.BLACK }}>{name || 'User'}</Text>
                {zodiac ? (
                    <Text style={{ fontSize: 14, fontFamily: FONTS.FONT_MEDIUM, color: COLORS.PRIMARY_COLOR, marginTop: 2 }}>{zodiac}</Text>
                ) : null}
            </View>
            {/* Session Details */}
            <View style={{ backgroundColor: COLORS.WHITE, borderRadius: 16, padding: 18, shadowColor: COLORS.BLACK, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 }}>
                <Text style={{ fontSize: 16, fontFamily: FONTS.FONT_BOLD, color: COLORS.BLACK, marginBottom: 12 }}>Session Details</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    {sessionFields.map((item, idx) => (
                        <View key={item.label} style={{ width: '48%', marginBottom: 14 }}>
                            <Text style={{ fontSize: 13, color: COLORS.GRAY_29, fontFamily: FONTS.FONT_MEDIUM }}>{item.label}</Text>
                            <Text style={{ fontSize: 15, color: COLORS.BLACK, fontFamily: FONTS.FONT_REGULAR, marginTop: 2 }} numberOfLines={2}>
                                {item.value || '-'}
                            </Text>
                        </View>
                    ))}
                    <View style={{ width: '48%', marginBottom: 14 }}>
                        <Text style={{ fontSize: 13, color: COLORS.GRAY_29, fontFamily: FONTS.FONT_MEDIUM }}>Personality</Text>
                        <Text style={{ fontSize: 15, color: COLORS.BLACK, fontFamily: FONTS.FONT_REGULAR, marginTop: 2 }}>{personality}</Text>
                    </View>
                    <View style={{ width: '48%', marginBottom: 14 }}>
                        <Text style={{ fontSize: 13, color: COLORS.GRAY_29, fontFamily: FONTS.FONT_MEDIUM }}>Destiny</Text>
                        <Text style={{ fontSize: 15, color: COLORS.BLACK, fontFamily: FONTS.FONT_REGULAR, marginTop: 2 }}>{destiny}</Text>
                    </View>
                    <View style={{ width: '48%', marginBottom: 14 }}>
                        <Text style={{ fontSize: 13, color: COLORS.GRAY_29, fontFamily: FONTS.FONT_MEDIUM }}>Personal Year</Text>
                        <Text style={{ fontSize: 15, color: COLORS.BLACK, fontFamily: FONTS.FONT_REGULAR, marginTop: 2 }}>{personalYear}</Text>
                    </View>
                </View>
            </View>
        </View>
    );
}

export const ThreadAllPreviousSummariesJSX = ({ roomId }) => {
    const [allPreviousSummaries, setAllPreviousSummaries] = useState([]) // { summary: string, createdAt: string }

    useEffect(() => {
        axios.get(`${CHAT_SOCKET_URI}/api/chats/get-summary?threadId=${roomId}`)
            .then(({ data: { success, data } }) => {
                setAllPreviousSummaries(success ? data : [])
            })
            .catch(err => {
                setAllPreviousSummaries([])
            })
    }, [roomId])

    const renderSummaryItem = ({ item, index }) => {

        return <View>
            <Text style={{ fontSize: 15, color: COLORS.BLACK, fontFamily: FONTS.FONT_REGULAR, marginTop: 2, marginBottom: 20 }}>{item.summary}</Text>

            <Text style={{ textAlign: 'right', fontSize: 12, color: COLORS.BLACK, fontFamily: FONTS.FONT_BOLD, marginTop: 2, marginBottom: 20 }}>{new Date(item.createdAt).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })}</Text>
        </View>
    }

    return <View
        style={{
            backgroundColor: '#fff',
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            padding: 20,
            paddingBottom: 40,
            minHeight: 300,
            maxHeight: Dimensions.get('window').height - 200
        }}
    >
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
            <View style={{ width: 50, height: 5, backgroundColor: '#ccc', borderRadius: 5 }}></View>
        </View>
        <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 16 }}>All Previous Summaries</Text>

        {allPreviousSummaries.length === 0 ? (
            <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No previous summaries found</Text>
            </View>
        ) : (
            <FlatList
                data={allPreviousSummaries}
                renderItem={renderSummaryItem}
                keyExtractor={item => item._id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
            />
        )}
    </View>
}

export const QuickNotesJSX = () => {
    const [quickNotes, setQuickNotes] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchQuickNotes()
    }, [])

    const fetchQuickNotes = async () => {
        setLoading(true)
        try {
            const response = await getQuickNotes()
            if (response.success) {
                setQuickNotes(response.data || [])
            } else {
                setQuickNotes([])
            }
        } catch (error) {
            setQuickNotes([])
        } finally {
            setLoading(false)
        }
    }

    const handleCopy = (note) => {
        Clipboard.setString(note.note || '')
        Toast.show({
            type: 'success',
            text1: 'Copied',
            text2: 'Note copied to clipboard'
        })
    }

    const renderNoteItem = ({ item, index }) => {
        return (
            <View style={quickNotesStyles.noteCard}>
                <View style={quickNotesStyles.noteContent}>
                    <Text style={quickNotesStyles.noteText}>{item.note}</Text>
                    {item.createdAt && (
                        <Text style={quickNotesStyles.noteDate}>
                            {new Date(item.createdAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                            })}
                        </Text>
                    )}
                </View>
                <TouchableOpacity
                    style={quickNotesStyles.copyButton}
                    onPress={() => handleCopy(item)}
                    activeOpacity={0.7}
                >
                    <MaterialCommunityIcons name="content-copy" size={20} color={COLORS.PRIMARY_COLOR} />
                </TouchableOpacity>
            </View>
        )
    }

    return (
        <View
            style={{
                backgroundColor: '#fff',
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 20,
                paddingBottom: 40,
                minHeight: 300,
                maxHeight: Dimensions.get('window').height - 200
            }}
        >
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
                <View style={{ width: 50, height: 5, backgroundColor: '#ccc', borderRadius: 5 }}></View>
            </View>
            <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 16, fontFamily: FONTS.FONT_BOLD }}>Quick Notes</Text>

            {loading ? (
                <View style={quickNotesStyles.emptyContainer}>
                    <ActivityIndicator size="large" color={COLORS.PRIMARY_COLOR} />
                    <Text style={quickNotesStyles.emptyText}>Loading notes...</Text>
                </View>
            ) : quickNotes.length === 0 ? (
                <View style={quickNotesStyles.emptyContainer}>
                    <MaterialCommunityIcons name="note-text-outline" size={48} color={COLORS.GRAY_29} />
                    <Text style={quickNotesStyles.emptyText}>No quick notes found</Text>
                    <Text style={quickNotesStyles.emptySubText}>Create notes in Quick Notes section</Text>
                </View>
            ) : (
                <FlatList
                    data={quickNotes}
                    renderItem={renderNoteItem}
                    keyExtractor={item => item._id?.toString() || Math.random().toString()}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    ItemSeparatorComponent={() => <View style={quickNotesStyles.separator} />}
                />
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    columnWrapper: {
        justifyContent: 'space-between',
        marginBottom: 15,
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
    // Full screen modal styles
    fullScreenContainer: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullScreenImageContainer: {
        flex: 1,
        width: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullScreenImage: {
        width: '100%',
        height: '100%',
    },
    loadingIndicator: {
        position: 'absolute',
        zIndex: 1,
    },
    closeButton: {
        position: 'absolute',
        top: 50,
        right: 20,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    closeButtonText: {
        color: 'white',
        fontSize: 20,
        fontWeight: 'bold',
    },
});

const quickNotesStyles = StyleSheet.create({
    noteCard: {
        backgroundColor: COLORS.WHITE,
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.08,
        shadowRadius: 2,
        elevation: 2,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        borderLeftWidth: 3,
        borderLeftColor: COLORS.PRIMARY_COLOR,
    },
    noteContent: {
        flex: 1,
        marginRight: 12,
    },
    noteText: {
        fontSize: 15,
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.BLACK,
        lineHeight: 22,
        marginBottom: 8,
    },
    noteDate: {
        fontSize: 12,
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.GRAY_29,
        marginTop: 4,
    },
    copyButton: {
        padding: 8,
        borderRadius: 8,
        backgroundColor: '#F5F5F5',
        justifyContent: 'center',
        alignItems: 'center',
        minWidth: 36,
        minHeight: 36,
    },
    separator: {
        height: 8,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 200,
        paddingVertical: 40,
    },
    emptyText: {
        fontSize: 16,
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.GRAY_29,
        marginTop: 16,
        textAlign: 'center',
    },
    emptySubText: {
        fontSize: 14,
        fontFamily: FONTS.FONT_REGULAR,
        color: COLORS.GRAY_29,
        marginTop: 8,
        textAlign: 'center',
    },
});
