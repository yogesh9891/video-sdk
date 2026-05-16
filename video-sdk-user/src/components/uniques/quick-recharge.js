import { View, Text, Modal, Image, TextInput, TouchableOpacity, StyleSheet, ScrollView, TouchableWithoutFeedback, Platform } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import RazorpayCheckout from 'react-native-razorpay';
import controller from '../../utils/controller/_index';
import IMAGES from '../../constants/Images'
import { COLORS, RAZORPAY } from '../../utils/constant';
import { showToast } from '../../utils/commons';
import { useDispatch, useSelector } from 'react-redux';
import { setUser, updateUser } from '../../store/slices/user';
import PagerView from 'react-native-pager-view';
import { responsiveWidth } from 'react-native-responsive-dimensions';
import { useNavigation } from '@react-navigation/native';
import { encryptData, getOrderId, initPayment } from '../../screens/MyWallet/mywalletApi';
import { FormSuccess, handlePress } from '../../screens/HomeScreen/home';
import useFacebookEvents from '../../hooks/useFacebookAnalytics';
import { useAnalytics } from '../../hooks/useAnalytics';
import { decryptData } from '../../screens/MyWallet/mywalletApi';
import FONTS from '../../constants/Fonts';
import MainButton from '../ButtonComponent/MainButton';
import { showLog } from '../../utils/functions/commons';
import { RAZORPAY_LIVE_KEY } from '../../constants/GlobalConstants';
import { CloseIcon } from '../../utils/icons';
import useUserIP from '../../hooks/useUserIP';

export default function QuickRechargeCMP({ isModalVisible, setIsModalVisible }) {
    const navigation = useNavigation();
    const { logCustomEvent, logPurchase } = useFacebookEvents('PaymentsPage');
    const { logPurchaseForGoogle, logEvent } = useAnalytics("PaymentsPage")
    const pagerRef = useRef(null);

    const dispatch = useDispatch();
    const { user } = useSelector(state => state.user);
    const minimumRechargeAmount = useSelector(it => it?.user?.minimumRechargeAmount);
    const [activeState, setActiveState] = useState(0);
    const [totalConsultationTaken, setTotalConsultationTaken] = useState(1);
    const [value, setValue] = useState('');
    const [checkValue, setCheckValue] = useState(false);
    const [customAmount, setCustomAmount] = useState('');
    const [isSigningOut, setIsSigningOut] = useState(false);
    const [data, setData] = useState(null);
    const userData = useSelector(it => it.userData?.userData);
    const rechargeOption = useSelector(it => it?.userData?.rechargeOptions);
    const { ipAddress } = useUserIP();

    const makePayment = () => {
        setIsModalVisible(false);
        pagerRef.current.setPage(0);
        setActiveState(0);

        logEvent('InitiateCheckout', {
            value: Number(data?.paidAmount),
            currency: "INR",
            fb_order_id: data?._id,
            // user_id: userData?._id,
            platform: Platform.OS,
        });


        let formData = new FormData();
        formData.append("paidAmount", data?.paidAmount);
        formData.append("orderInitiateId", data?._id);
        formData.append("currency", "INR");
        formData.append("gst", data?.gst);
        formData.append("sgst", data?.sgst);
        formData.append("igst", data?.igst);
        formData.append("coins", data?.coins);
        encryptData(formData).then(it => {
            if (it.success) {
                let formData = new FormData();
                formData.append("reqData", it?.result);
                getOrderId(formData).then(it => {
                    if (it.success) {
                        let formData = new FormData();
                        formData.append("reqData", it?.result);
                        decryptData(formData).then(it => {
                            console.log("it=>>decryptData>>>>>>>>>>>>>>>>>", it);
                            showLog(it);
                            if (it?.success) {
                                console.log("it?.success=>>>>>>>>>>>>>>>>>>>", it);
                                callRazorPay(it);
                            }
                        }).catch(err => {
                            showLog(err)
                        })
                    }
                }).then(err => {
                    showLog(err);
                })
            }
        }).catch(err => {
            showLog(err)
        })
    }
    const callRazorPay = (item) => {
        try {
            var options = {
                currency: 'INR',
                key: RAZORPAY_LIVE_KEY,
                amount: item?.result?.paidAmount * 100,
                name: 'Vedic Meet',
                order_id: item?.result?.orderId,
                prefill: {
                    email: userData?.email,
                    contact: userData?.mobile,
                    name: userData?.name
                },
                theme: { color: COLORS.PRIMARY_COLOR }
            }
            RazorpayCheckout.open(options).then(async (data) => {
                // handle success
                const { success, data: userResponse } = await controller.auth.verifyToken();
                if (success && userResponse?.user) {
                    dispatch(setUser(userResponse.user));
                };

                logPurchase(Number(item?.result?.paidAmount), "INR", {
                    orderId: item?.result?.orderId,
                    userId: userData?._id
                });

                showToast("Payment Successful");
            }).catch((error) => {
                logEvent('Checkout Failure', {
                    purchase_amount: item?.result?.paidAmount,
                    currency: "INR",
                    order_id: item?.result?.orderId,
                    user_id: userData?._id,
                    reason: error?.message || 'Not Specified!'
                });

                showToast("Payment failed");
            });
        } catch (error) {
            console.log("error=>>>>>>>>>>>>>>>>>>>", error);
            showLog(error);
        }
    }

    const handleClose = () => {
        setIsModalVisible(false)
    }

    const handlePayment = item => {

        if (!item?.rechargeCoins && customAmount < minimumRechargeAmount) {
            showToast(`Please enter an amount above ${minimumRechargeAmount}`);
            return;
        } else if (isNaN(customAmount)) {
            showToast('Only numbers allowed');
            return;
        } else if (item?.code == 404 && !isSigningOut) {
            signOut({ navigation });
            setIsSigningOut(true);
            return;
        }
        let data = item?.rechargeCoins
            ? {
                coins: `${item?.rechargeCoins}`,
                rechargeId: `${item?._id}`,
                paidAmount: `${item?.rechargeDiscount || item?.rechargeAmount}`,
            }
            : {
                paidAmount: `${customAmount}`,
            };
        initPayment(data)
            .then(it => {
                if (it?.success) {
                    let formData = new FormData();
                    formData.append('reqData', it?.result);
                    decryptData(formData)
                        .then(it => {
                            if (it.success) {
                                console.log("it?.result", it?.result);
                                setData(it?.result);
                                pagerRef.current.setPage(1);
                                setActiveState(1);
                            }
                        })
                        .catch(err => {
                            showLog(err);
                        });
                }
            })
            .catch(err => {
                showLog(err);
            });
    };

    const signOut = ({ navigation }) => {
        // Add your sign out logic here
        navigation.navigate('Login');
    }

    const fetchWaitlistStatus = async () => {
        const { success, data } = await controller.sessions.waitlistStatus();
        if (success) {
            setTotalConsultationTaken(data?.totalConsultationTaken);
        }
    }

    useEffect(() => {
        fetchWaitlistStatus();
    }, []);


    return <Modal
        animationType="slide"
        transparent={true}
        visible={isModalVisible}
        onRequestClose={handleClose}
    >
        <View style={styles.overlay}>
            <PagerView style={styles.bottomSheet} scrollEnabled={false} initialPage={activeState} ref={pagerRef}>
                <ScrollView
                    key="0"
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled={true}
                    keyboardShouldPersistTaps="handled"
                    bounces={true}
                    scrollEventThrottle={16}
                >
                    {/* Header */}
                    <TouchableOpacity onPress={handleClose} style={{ position: 'absolute', top: 5, right: 5, zIndex: 1000, padding: 10 }}>
                        <CloseIcon w={45} />
                    </TouchableOpacity>
                    <View style={styles.header}>
                        <Text style={styles.balanceLabel}>AVAILABLE BALANCE</Text>
                        <View style={styles.balanceRow}>
                            <Text style={styles.balanceText}>{Number(user?.wallet || 0).toFixed(2)}</Text>
                            <Image source={IMAGES.VEDIC_COIN} style={styles.coinIconLarge} resizeMode="contain" />
                        </View>
                    </View>

                    <View
                        style={{
                            marginHorizontal: 24,
                            marginTop: 24,
                            marginBottom: 30,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 12,
                        }}>
                        <TextInput
                            keyboardType="numeric"
                            value={customAmount}
                            onChangeText={it => setCustomAmount(it)}
                            style={{
                                flex: 1,
                                height: 48,
                                borderWidth: 0.5,
                                borderColor: '#4A4A4A',
                                borderRadius: 10,
                                backgroundColor: '#FFF',
                                color: '#4A4A4A',
                                paddingLeft: 17,
                                fontSize: 16,
                                fontFamily: FONTS.FONT_REGULAR,
                            }}
                            placeholder="Enter an amount"
                            placeholderTextColor={'#4A4A4A80'}
                        />
                        {customAmount && (
                            <View
                                style={{
                                    height: 48,
                                    borderWidth: 0.5,
                                    borderColor: '#4A4A4A',
                                    borderRadius: 10,
                                    paddingHorizontal: 12,
                                }}>
                                <View style={{ flexDirection: 'row', gap: 4 }}>
                                    <Text
                                        style={{
                                            color: '#4A4A4A',
                                            fontSize: 18,
                                            fontFamily: FONTS.FONT_REGULAR,
                                            textAlignVertical: 'center',
                                        }}>
                                        {parseInt(customAmount)}
                                    </Text>
                                    <Image
                                        source={IMAGES.VEDIC_COIN}
                                        style={{ height: 20, width: 20, marginRight: 3, marginTop: 3 }}
                                    />
                                </View>
                                <Text style={{ fontSize: 12, textAlign: 'center', color: COLORS.BLACK }}>Coins</Text>
                            </View>)}
                    </View>
                    {/* Input Row */}
                    <View
                        style={{
                            marginTop: 10,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View
                                style={{
                                    height: 7,
                                    width: 7,
                                    borderRadius: 110,
                                    backgroundColor: COLORS.black,
                                }}
                            />
                            <View
                                style={{
                                    borderWidth: 0.8,
                                    width: responsiveWidth(37),
                                    borderColor: COLORS.black,
                                }}
                            />
                        </View>

                        <Text
                            style={{
                                fontFamily: FONTS.FONT_REGULAR,
                                fontSize: 18,
                                color: COLORS.black,
                                marginHorizontal: 10,
                            }}>
                            or
                        </Text>

                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View
                                style={{
                                    borderWidth: 0.8,
                                    width: responsiveWidth(37),
                                    borderColor: COLORS.black,
                                }}
                            />
                            <View
                                style={{
                                    height: 7,
                                    width: 7,
                                    borderRadius: 110,
                                    backgroundColor: COLORS.black,
                                }}
                            />
                        </View>
                    </View>
                    <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 20, color: '#4A4A4A', marginTop: 15, marginHorizontal: 24, fontWeight: '500' }}>
                        Choose Recharge Options
                    </Text>

                    <View
                        style={{
                            marginHorizontal: 24,
                            flexWrap: 'wrap',
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 15,
                        }}>
                        {Array.isArray(rechargeOption) && rechargeOption.length > 0
                            ? [...rechargeOption]
                                .sort((a, b) => {
                                    const aValue = a?.rechargeDiscount ?? a?.rechargeAmount;
                                    const bValue = b?.rechargeDiscount ?? b?.rechargeAmount;
                                    return aValue - bValue;
                                })
                                .map((item, index) => {
                                    let _isToShow = false;
                                    if (item?.applicableOnConsultationComplete == totalConsultationTaken) {
                                        _isToShow = true;
                                    } else if (totalConsultationTaken >= 2 && item?.applicableOnConsultationComplete == 3) {
                                        _isToShow = true;
                                    }
                                    if (_isToShow) {
                                        return (
                                            <TouchableOpacity
                                                onPress={() => {
                                                    handlePress();
                                                    handlePayment(item)
                                                }}
                                                style={[
                                                    {
                                                        borderWidth: 1,
                                                        borderRadius: 12,
                                                        borderColor: '#E8E8E8',
                                                        width: responsiveWidth(26),
                                                        backgroundColor: 'white',
                                                        marginTop: 10,
                                                        marginHorizontal: 5,
                                                        overflow: 'hidden',
                                                    },
                                                ]}>
                                                <View
                                                    style={{
                                                        paddingVertical: 12,
                                                        paddingHorizontal: 8,
                                                        alignItems: 'center',
                                                    }}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                                                        <Image
                                                            source={IMAGES.VEDIC_COIN}
                                                            style={{
                                                                height: 24,
                                                                width: 24,
                                                                marginRight: 4,
                                                            }}
                                                        />
                                                        <Text
                                                            style={{
                                                                fontFamily: FONTS.FONT_MEDIUM,
                                                                fontSize: 18,
                                                                color: '#4A4A4A',
                                                            }}>
                                                            {item?.rechargeCoins}
                                                        </Text>
                                                    </View>
                                                </View>

                                                <View
                                                    style={{
                                                        backgroundColor: '#FFE0E0',
                                                        paddingVertical: 6,
                                                        paddingHorizontal: 8,
                                                        flexDirection: 'row',
                                                        justifyContent: 'center',
                                                        alignItems: 'center',
                                                        gap: 6,
                                                    }}>
                                                    {item?.rechargeDiscount && item?.rechargeDiscount < item?.rechargeAmount && (
                                                        <View style={{ position: 'relative' }}>
                                                            <Text
                                                                style={{
                                                                    fontFamily: FONTS.FONT_REGULAR,
                                                                    fontSize: 12,
                                                                    color: '#4A4A4A',
                                                                }}>
                                                                {item?.rechargeAmount} coins
                                                            </Text>
                                                            <View
                                                                style={{
                                                                    position: 'absolute',
                                                                    top: '50%',
                                                                    left: -2,
                                                                    right: -2,
                                                                    height: 1,
                                                                    backgroundColor: '#4A4A4A',
                                                                }}
                                                            />
                                                        </View>
                                                    )}
                                                    <Text
                                                        style={{
                                                            fontFamily: FONTS.FONT_REGULAR,
                                                            fontSize: 12,
                                                            color: '#C92F38',
                                                        }}>
                                                        {item?.rechargeDiscount || item?.rechargeAmount} coins
                                                    </Text>
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    }
                                    return null;
                                }) : null}
                    </View>
                    <View style={[{ backgroundColor: '#FFF' }]}>
                        <MainButton
                            onPress={() => {
                                FormSuccess();
                                handlePayment()
                            }}
                            containerStyle={{
                                marginVertical: 10,
                                borderRadius: 50,
                                borderWidth: 0.5,
                                borderColor: COLORS.PRIMARY_COLOR,
                                marginHorizontal: 24,
                            }}
                            title={'Recharge Now'}
                        />
                    </View>
                </ScrollView>
                <ScrollView
                    key="1"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                    nestedScrollEnabled={true}
                    keyboardShouldPersistTaps="handled"
                    bounces={true}
                    scrollEventThrottle={16}
                >

                    <TouchableOpacity
                        onPress={() => {
                            pagerRef.current.setPage(0);
                            setActiveState(0);
                        }}
                        style={{ position: 'absolute', top: 15, left: 25, zIndex: 1000, padding: 10 }}>
                        <Image
                            style={{
                                height: 50,
                                width: 50,
                            }}
                            source={IMAGES.NEW_BACK_ICON}
                            resizeMode="contain"
                        />
                    </TouchableOpacity>
                    <View
                        style={[
                            {
                                marginBottom: 10,
                                marginHorizontal: 24,
                                marginTop: 22,
                                paddingBottom: 20,
                                borderWidth: 0.5,
                                borderColor: '#4A4A4A',
                                borderRadius: 16,
                                borderStyle: 'dashed',
                            },
                            styles.boxShadow,
                        ]}>

                        {checkValue && value.length !== 0 ? (
                            <Image
                                source={IMAGES.VEDIC_MEET_ICON_PAYMENT1}
                                style={{
                                    height: 60,
                                    width: 60,
                                    alignSelf: 'center',
                                    marginTop: 21,
                                }}
                            />
                        ) : (
                            <Image
                                source={IMAGES.VEDIC_MEET_ICON_PAYMENT}
                                style={{
                                    height: 80,
                                    width: 80,
                                    alignSelf: 'center',
                                    marginTop: 21,
                                }}
                            />
                        )}

                        <Text
                            style={{
                                fontFamily: FONTS.FONT_MEDIUM,
                                color: '#4A4A4A',
                                fontSize: 22,
                                textAlign: 'center',
                                marginTop: 6,
                            }}>
                            Vedic Meet
                        </Text>

                        <View
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                alignSelf: 'center',
                                marginTop: 6,
                            }}>
                            <Text
                                style={{
                                    fontFamily: FONTS.FONT_REGULAR,
                                    color: '#0A0A0A',
                                    fontSize: 14,
                                    textAlign: 'center',
                                }}>
                                Personal Guidance
                                {/* {moment(data?.createdAt).format('DD MMM, YYYY')} */}
                            </Text>


                        </View>


                        <View style={{ marginHorizontal: 30, }}>



                        </View>
                    </View>
                    <View
                        style={[
                            {
                                marginBottom: 10,
                                marginHorizontal: 24,
                                marginTop: 22,
                                borderWidth: 0.5,
                                borderColor: '#4A4A4A',
                                borderRadius: 16,
                                borderStyle: 'dashed',
                            },
                            styles.boxShadow,
                        ]}>



                        <View
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                marginTop: 12,
                                justifyContent: 'space-between',
                                marginLeft: 25,
                                marginRight: 25,

                            }}>
                            <Text
                                style={{
                                    fontFamily: FONTS.FONT_MEDIUM,
                                    color: '#4A4A4A',
                                    fontSize: 18,
                                    marginLeft: 1,
                                }}>
                                Your Order
                            </Text>
                            <Text
                                style={{
                                    fontFamily: FONTS.FONT_REGULAR,
                                    color: '#4A4A4A',
                                    fontSize: 18,
                                }}>
                                <View style={{ paddingTop: 16, flexDirection: 'row', alignItems: 'center' }}>
                                    <Image source={IMAGES.VEDIC_COIN} style={{ height: 20, width: 20, marginRight: 3, marginTop: 3 }} />
                                    <Text style={{ fontFamily: FONTS.FONT_MEDIUM, fontSize: 20, color: '#4A4A4A' }}> {Math.floor(data?.coins)}</Text>
                                </View>

                            </Text>
                        </View>

                        <View
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                marginTop: 12,
                                justifyContent: 'space-between',
                                marginLeft: 25,
                                marginRight: 25,

                            }}>
                            <Text
                                style={{
                                    fontFamily: FONTS.FONT_REGULAR,
                                    color: '#4A4A4A',
                                    fontSize: 18,
                                    marginLeft: 1,
                                }}>
                                Recharge Amount
                            </Text>
                            <Text
                                style={{
                                    fontFamily: FONTS.FONT_REGULAR,
                                    color: '#4A4A4A',
                                    fontSize: 18,
                                }}>
                                ₹  {data?.rechargeAmount}
                            </Text>
                        </View>

                        <View
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                marginTop: 12,
                                justifyContent: 'space-between',
                                marginLeft: 25,
                                marginRight: 25,

                            }}>
                            <Text
                                style={{
                                    fontFamily: FONTS.FONT_REGULAR,
                                    color: '#4A4A4A',
                                    fontSize: 18,
                                    marginLeft: 1,
                                }}>
                                GST ({data?.gst}%)

                            </Text>
                            <Text
                                style={{
                                    fontFamily: FONTS.FONT_REGULAR,
                                    color: '#4A4A4A',
                                    fontSize: 18,
                                }}>
                                ₹  {Number(parseFloat(data?.paidAmount) - parseFloat(data?.rechargeAmount)).toFixed(2)}
                            </Text>
                        </View>
                        <View
                            style={{
                                borderWidth: 0.6,
                                borderColor: '#4A4A4A80',
                                marginTop: 20,
                                borderStyle: 'dashed',
                            }}
                        />

                        <View
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                marginLeft: 25,
                                marginRight: 25,
                                marginBottom: 25,
                                marginTop: 18,
                                justifyContent: 'space-between',
                            }}>
                            <Text
                                style={{
                                    fontFamily: FONTS.FONT_MEDIUM,
                                    color: '#4A4A4A',
                                    fontSize: 23,
                                    marginLeft: 1,
                                }}>
                                Total
                            </Text>
                            <Text
                                style={{
                                    fontFamily: FONTS.FONT_MEDIUM,
                                    color: '#4A4A4A',
                                    fontSize: 23,
                                }}>
                                ₹    {data?.paidAmount}

                            </Text>
                        </View>
                    </View>
                    <View
                        style={{ justifyContent: 'center', gap: 25, paddingTop: 5, flexDirection: 'row', alignItems: 'center' }}
                    >

                        <Image
                            source={IMAGES.RazorPay_ICON}
                            style={{
                                alignSelf: 'center',
                                marginTop: 21,
                            }}
                        />
                        <Image
                            source={IMAGES.Secured_ICON}
                            style={{
                                alignSelf: 'center',
                                marginTop: 21,
                            }}
                        />
                    </View>
                    <MainButton
                        onPress={makePayment}
                        title={`Pay now`}
                        containerStyle={{ marginHorizontal: 24, marginBottom: 20, marginTop: 10 }}
                    />
                </ScrollView>
            </PagerView>
        </View>
    </Modal>
}

const styles = StyleSheet.create({
    boxShadow: {
        backgroundColor: '#ffffff',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 1, height: 1 },
                shadowOpacity: 0.1,
                shadowRadius: 3,
            },
            android: {
                elevation: 3,
            },
        }),
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.25)',
        justifyContent: 'flex-end',
    },
    bottomSheet: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: '70%',
        backgroundColor: '#fff',
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
        overflow: 'hidden',
        elevation: 10,
    },
    scrollContent: {
        paddingBottom: 18,
        paddingTop: 0,
        flexGrow: 1,
    },
    header: {
        backgroundColor: '#C0392B',
        paddingTop: 22,
        paddingBottom: 18,
        paddingHorizontal: 22,
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
    },
    balanceLabel: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '500',
        letterSpacing: 1,
        marginBottom: 2,
    },
    balanceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    balanceText: {
        color: '#fff',
        fontSize: 48,
        fontWeight: 'bold',
        marginRight: 8,
    },
    coinIconLarge: {
        width: 32,
        height: 32,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 18,
        marginHorizontal: 18,
    },
    input: {
        flex: 1,
        backgroundColor: '#F7F7F7',
        borderRadius: 10,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 16,
        color: '#222',
        marginRight: 10,
        borderWidth: 1,
        borderColor: '#ECECEC',
    },
    proceedBtn: {
        backgroundColor: '#C0392B',
        borderRadius: 8,
        paddingHorizontal: 22,
        paddingVertical: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    proceedBtnText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 18,
        marginHorizontal: 18,
    },
    divider: {
        flex: 1,
        height: 1.5,
        backgroundColor: '#E0E0E0',
    },
    orText: {
        marginHorizontal: 10,
        color: '#888',
        fontWeight: '500',
        fontSize: 15,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        paddingHorizontal: 10,
    },
    card: {
        width: '31%',
        backgroundColor: '#fff',
        borderRadius: 14,
        marginBottom: 14,
        alignItems: 'center',
        paddingVertical: 18,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#F5C6CB',
    },
    cardCoinRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    coinIcon: {
        width: 22,
        height: 22,
        marginRight: 6,
    },
    cardCoinText: {
        fontSize: 22,
        fontWeight: '700',
        color: '#444',
    },
    cardPriceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    oldPrice: {
        color: '#C0392B',
        fontSize: 15,
        textDecorationLine: 'line-through',
        marginRight: 6,
        fontWeight: '500',
    },
    newPrice: {
        color: '#222',
        fontSize: 15,
        fontWeight: '700',
    },
})
