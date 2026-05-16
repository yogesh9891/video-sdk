import { View, Text, TouchableOpacity, StyleSheet, FlatList, ToastAndroid, Platform, Image } from 'react-native'
import React, { useState, useEffect } from 'react'
import FastImage from 'react-native-fast-image';
import CustomHeader from '../components/customHeader'
import COLORS from '../constants/Colors'
import controller from '../utils/controller/_index';
import dynamicLinks from '@react-native-firebase/dynamic-links';
import { Empty } from '../components/commons';
import { goBack, navigate } from './_index';
import Share from 'react-native-share';
import { _appScreens } from './_names';
import FONTS from '../constants/Fonts';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import IMAGES from '../constants/Images';
import { StarRatingDisplay } from 'react-native-star-rating-widget';
import { responsiveFontSize, responsiveWidth } from 'react-native-responsive-dimensions';
import MainButton from '../components/ButtonComponent/MainButton';
import NAVIGATION_KEYS from '../navigation/NavigationKeys';
import CommonHeader, { HeaderCMP } from '../components/commonHeader';
import { useIsFocused } from '@react-navigation/native';
import Loader from '../components/customHeader/Loader';


export default function Screen({ navigation }) {
    const [waitlist, setWaitlist] = useState([]);
    const [load, setLoad] = useState(false);
    const isFocused = useIsFocused();

    useEffect(() => {
        if (isFocused) {
            (async () => {
                setLoad(true)
                const { success, data: _waitlistHistory, message } = await controller.sessions.history();
                if (success) {
                    setWaitlist(_waitlistHistory);
                }
                setLoad(false);
            })();
        }
    }, [isFocused]);

    const renderItem = (props) => <RenderItem {...props} />;

    return (
        <>
            <HeaderCMP
                title="Consultation History"
            />
            {load && <Loader />}
            <FlatList
                data={waitlist}
                renderItem={renderItem}
                keyExtractor={item => item._id}
                ListEmptyComponent={<Empty />}
                showsVerticalScrollIndicator={false}
            />
        </>
    );
}

const styles = StyleSheet.create({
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
    searchView: {
        flexDirection: 'row',
        borderWidth: 1,
        paddingVertical: Platform.OS === 'ios' ? 10 : 5,
        // paddingHorizontal: 15,
        alignItems: 'center',
        borderColor: '#A4A4A4',
        borderRadius: 48,
    },
    boxShadow: {
        ...Platform.select({
            // backgroundColor: 'red',
            ios: {
                shadowColor: 'rgba(0, 0, 0, 0.10)',
                shadowOffset: { width: 1, height: 1 },
                shadowOpacity: 1,
                shadowRadius: 3,
            },
            android: {
                elevation: 3,
            },
        }),
    },
    boxShadowView: {
        ...Platform.select({
            // backgroundColor: 'red',
            ios: {
                shadowColor: 'rgba(0, 0, 0, 0.10)',
                shadowOffset: { width: 1, height: 1 },
                shadowOpacity: 1,
                shadowRadius: 3,
            },
            android: {
                elevation: 1,
            },
        }),
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
    },
    name: {
        fontSize: 20,
        fontWeight: '300',
        color: '#333',
    },
    profileImage: {
        width: 60,
        height: 60,
        borderRadius: 30,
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
        justifyContent: 'center',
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


const RenderItem = React.memo(function RenderItem({ item }) {
    const _consultant = item?.consultant[0];
    const shareConsultant = async team => {
        const invitationLink = await dynamicLinks()?.buildShortLink(
            {
                link: `https://vedicmeet.page.link/userApp?constHistory`,
                domainUriPrefix: 'https://vedicmeet.page.link',
                android: {
                    packageName: 'com.vedicmeet.user',
                },
            },
            dynamicLinks.ShortLinkType.DEFAULT,
        );
        Share.open({
            title: `Vedic Meet`,
            message: `Hey, I personally recommend you check out the Vedic Meet app to get solutions to your daily life problems with Vedic consultations like career, health, and more. Get Vedic remedies,experience Vedic meditation, access the Vastu compass and valuable content, and join problem-solving communities. Download now! ${invitationLink}`,
        });
    };
    return (
        <View
            style={[
                {
                    borderWidth: 0.5,
                    borderColor: '#4A4A4A',
                    borderRadius: 12,
                    marginHorizontal: 8,
                    marginTop: 10,
                    paddingBottom: 23,
                    backgroundColor: '#fff',
                    marginBottom: 21,
                },
                styles.boxShadow,
            ]}>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingTop: 10,
                    paddingHorizontal: 16,
                    justifyContent: 'space-between',
                }}>
                <Text
                    style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: 14,
                        color: _consultant?.isActive === 'online' ? '#09AE1A' : '#C92F38',
                    }}>
                    {_consultant?.isActive === 'online' ? 'Currently online' : 'Currently offline'}
                </Text>
                <TouchableOpacity
                    onPress={() => {
                        navigate(
                            NAVIGATION_KEYS.CUSTOMER_SUPPORT_Technical_SUPPORT_SCREEN,
                            {
                                data: {
                                    id: 4,
                                    title: 'Consultant ',
                                    src: IMAGES.CUSTOMER_SUPPORT_CONSULTANT_IMAGE,
                                    key: 'CONSULTANT',
                                },
                                consultantformrequestId: item?._id,
                            },
                        );
                    }}>
                    <Text
                        style={{
                            fontFamily: FONTS.FONT_MEDIUM,
                            fontSize: 16,
                            color: '#C92F38',
                            fontWeight: 500,
                        }}>
                        HELP
                    </Text>
                </TouchableOpacity>
            </View>
            <View
                style={{ height: 0.5, backgroundColor: '#4A4A4A', marginTop: 6 }}
            />

            <TouchableOpacity
                style={{
                    flexDirection: 'row',
                    marginTop: 15,
                    marginLeft: 16,
                    justifyContent: 'space-between',
                    marginRight: 22,
                }}
                onPress={() => {
                    // navigate('app', {
                    //     screen: _appScreens.sessions,
                    //     params: {
                    //         waitlistId: item._id,
                    //         roomId: item.threadId,
                    //         channel: 'chat',
                    //         callStatus: item.status,
                    //         permissions: {
                    //             canShareFiles: false,
                    //             canUserPost: false,
                    //             canShareAudio: false,
                    //             canShareVideo: false,
                    //             canAccessGallery: true,
                    //             canAccessEndCall: false
                    //         }
                    //     }
                    // })
                    navigate('app', {
                        screen: _appScreens.OnCallEndScreen,
                        params: {
                            waitlistId: item._id,
                            roomId: item.threadId
                        }
                    }
                    )
                }}>
                <View style={{ flexDirection: 'column' }}>
                    <Text
                        style={{
                            fontFamily: FONTS.FONT_MEDIUM,
                            fontSize: 16,
                            color: '#4A4A4A',
                            fontWeight: '500',
                            marginTop: 4,
                        }}>
                        {_consultant?.accountName}
                    </Text>

                    <Text
                        style={{
                            fontFamily: FONTS.FONT_REGULAR,
                            fontSize: 14,
                            color: '#4A4A4A',
                            marginTop: 4,
                        }}>
                        {dayjs(item?.createdAt).format('DD MMM, YYYY | hh:mm A')}
                    </Text>

                    <Text
                        style={{
                            fontFamily: FONTS.FONT_REGULAR,
                            fontSize: 14,
                            color: item.status.toLowerCase() === 'missed' || item.status.toLowerCase() === 'canceled' ? '#FF0000' : '#09AE1A',
                            marginTop: 4,
                            textTransform: 'capitalize',
                        }}>
                        {item.status.toUpperCase()}
                    </Text>

                    <View
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 4,
                        }}>
                        <Text
                            style={{
                                fontFamily: FONTS.FONT_MEDIUM,
                                fontSize: 12,
                                color: '#4A4A4A',
                                fontWeight: 500,
                            }}>
                            Consultation Type :
                        </Text>
                        <Text
                            style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 12,
                                color: '#4A4A4A',
                            }}>
                            {' '}
                            {item?.coupon ? item?.coupon?.description : 'Normal Chat'}
                        </Text>
                    </View>
                    {/* added section */}
                    <View
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 4,
                        }}>
                        <Text
                            style={{
                                fontFamily: FONTS.FONT_MEDIUM,
                                fontSize: 14,
                                color: '#4A4A4A',
                                fontWeight: 500,
                            }}>
                            Consultation Mode :
                        </Text>
                        <Text
                            style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 14,
                                color: '#4A4A4A',
                                textTransform: 'capitalize'
                            }}>
                            {' '}
                            {item.session_info.mode}
                        </Text>
                    </View>

                </View>

                <View style={{ flexDirection: 'column', alignItems: 'center' }}>
                    <Image
                        source={{ uri: _consultant?.profileImage }}
                        style={{
                            height: 44,
                            width: 44,
                            borderRadius: 56,
                            borderWidth: 0.5,
                            borderColor: '#C92F38',
                        }}
                        resizeMode="cover"
                    />

                    <View
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 6,
                        }}>
                        <Image
                            source={IMAGES.VEDIC_COIN}
                            style={{ height: 16, width: 16 }}
                            resizeMode="contain"
                        />
                        <Text
                            style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 12,
                                color: '#4A4A4A',
                                marginLeft: 3,
                            }}>
                            {item.session_info.price} coins/min
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>

            <View
                style={{
                    marginTop: 10,
                    height: 0.5,
                    backgroundColor: '#4A4A4A',
                    marginRight: 16,
                }}
            />

            <TouchableOpacity style={{ marginTop: 11, marginLeft: 16 }}
                onPress={() => {
                    // navigate('app', {
                    //     screen: _appScreens.sessions,
                    //     params: {
                    //         roomId: item.threadId,
                    //         channel: 'chat',
                    //         callStatus: item.status,
                    //         permissions: {
                    //             canShareFiles: false,
                    //             canUserPost: false,
                    //             canShareAudio: false,
                    //             canShareVideo: false,
                    //             canAccessGallery: true,
                    //             canAccessEndCall: false
                    //         }
                    //     }
                    // })
                    navigate('app', {
                        screen: _appScreens.OnCallEndScreen,
                        params: {
                            waitlistId: item._id,
                            roomId: item.threadId
                        }
                    }
                    )
                }}
            >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text
                        style={{
                            fontFamily: FONTS.FONT_MEDIUM,
                            fontSize: 14,
                            color: '#4A4A4A',
                            fontWeight: 500,
                        }}>
                        Rate :{' '}
                    </Text>
                    <Image
                        source={IMAGES.VEDIC_COIN}
                        style={{ height: 14, width: 14, marginTop: 1 }}
                    />
                    <Text
                        style={{
                            fontFamily: FONTS.FONT_REGULAR,
                            fontSize: 14,
                            color: '#4A4A4A',
                            marginLeft: 2,
                        }}>
                        {item.session_info.price} coins/min
                    </Text>
                </View>

                <View
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        marginTop: 5,
                        display: (item.status.toLowerCase() === 'missed' || item.status.toLowerCase() === 'canceled') ? 'none' : 'flex',
                    }}>
                    <Text
                        style={{
                            fontFamily: FONTS.FONT_MEDIUM,
                            fontSize: 14,
                            color: '#4A4A4A',
                            fontWeight: 500,
                        }}>
                        Duration :{' '}
                    </Text>
                    <Text
                        style={{
                            fontFamily: FONTS.FONT_REGULAR,
                            fontSize: 14,
                            color: '#4A4A4A',
                            marginLeft: 2,
                        }}>
                        {item.timeLap ?
                            (() => {
                                const diff = Math.floor((new Date(item.timeLap.endTime).getTime() - new Date(item.timeLap.startTime).getTime()) / 1000);
                                const minutes = Math.floor(diff / 60);
                                const seconds = diff % 60;
                                return `${minutes}m ${seconds}s`;
                            })()
                            : `${Math.floor(item.requested_time / 60)}m`
                        }
                    </Text>
                </View>

                <View
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        marginTop: 5,
                        display: (item.status.toLowerCase() === 'missed' || item.status.toLowerCase() === 'canceled') ? 'none' : 'flex',
                    }}>
                    <Text
                        style={{
                            fontFamily: FONTS.FONT_MEDIUM,
                            fontSize: 14,
                            color: '#4A4A4A',
                            fontWeight: 500,
                        }}>
                        Deduction :{' '}
                    </Text>
                    <Image
                        source={IMAGES.VEDIC_COIN}
                        style={{ height: 14, width: 14, marginTop: 1 }}
                    />
                    <Text
                        style={{
                            fontFamily: FONTS.FONT_REGULAR,
                            fontSize: 14,
                            color: '#4A4A4A',
                            marginLeft: 2,
                        }}>
                        {item?.onCompletion?.amountToDeduct != null ? Number(item.onCompletion.amountToDeduct).toFixed(2) : ''}
                    </Text>
                </View>
                {/* {item?.ratingReviewList[0]?.review && (
                    <View style={{ marginTop: 5, marginLeft: -2 }}>
                        <StarRatingDisplay
                            color="#FFA41C"
                            starSize={17}
                            emptyColor={COLORS.GRAY_29}
                            starStyle={{
                                height: 1,
                                width: 1,
                                marginRight: 18,
                                marginLeft: 0,
                            }}
                            rating={item?.ratingReviewList[0]?.rating}
                        />
                    </View>
                )} */}
                {/* {item?.ratingReviewList[0]?.review && (
                    <View style={{ marginTop: 20 }}>
                        <Text
                            style={{
                                fontFamily: FONTS.FONT_MEDIUM,
                                fontSize: 14,
                                color: '#4A4A4A',
                                fontWeight: 500,
                            }}>
                                Review :{' '}
                            </Text>
                            <Text
                                style={{
                                    fontFamily: FONTS.FONT_REGULAR,
                                    fontSize: responsiveFontSize(1.7),
                                    color: '#4A4A4A',
                                    marginLeft: 2,
                                    marginRight: 20,
                                }}>
                                {item?.ratingReviewList[0]?.review}
                            </Text>
                        </View>
                    )} */}
            </TouchableOpacity>

            <TouchableOpacity
                style={{
                    borderWidth: 0.5,
                    borderColor: '#4A4A4A',
                    borderRadius: 6,
                    marginLeft: 16,
                    width: responsiveWidth(45),
                    marginTop: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 5,
                    paddingLeft: 10,
                    paddingRight: 11,
                }}
                onPress={shareConsultant}>
                <Image
                    source={IMAGES.SHARE_ICON}
                    style={{ height: 12, width: 14 }}
                    tintColor={'#4A4A4A'}
                    resizeMode="contain"
                />
                <Text
                    style={{
                        fontFamily: FONTS.FONT_REGULAR,
                        fontSize: responsiveFontSize(1.6),
                        color: '#4A4A4A',
                        marginLeft: 5,
                    }}>
                    Share with your friends
                </Text>
            </TouchableOpacity>

            <MainButton
                title={'Consult Me'}
                onPress={() => {
                    navigate(NAVIGATION_KEYS.CONSULTANT_DETAIL_PAGE, {
                        id: _consultant?._id
                    });
                }}
                containerStyle={{
                    paddingVertical: 8,
                    marginHorizontal: 16,
                    borderRadius: 27,
                    marginTop: 16,
                    backgroundColor: _consultant?.isActive === 'online' ? COLORS.PRIMARY_COLOR : '#E7E7E7',
                }}
                textStyle={{
                    fontSize: 14,
                    color: _consultant?.isActive === 'online' ? COLORS.WHITE : COLORS.GRAY_29,
                }}
            />
        </View>
    );
})