import React, { useImperativeHandle, useState, useEffect, useRef } from "react";
import { StyleSheet, Text, TouchableOpacity, View, Dimensions } from "react-native";
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useSelector } from "react-redux";
import { PrimaryButton } from "./styled";
import FastImage from "react-native-fast-image";

export const QuickMenu = React.forwardRef(({ Icon, menus }, ref) => {
    const [menuVisible, setMenuVisible] = useState(false);
    const animation = useSharedValue(0);

    const toggleMenu = () => {
        if (!menuVisible) {
            setMenuVisible(true);
            animation.value = withTiming(1, {
                duration: 300
            });
        } else {
            animation.value = withTiming(0, {
                duration: 300
            }, () => {
                runOnJS(setMenuVisible)(false);
            });
        }
    };

    const closeMenu = () => {
        if (menuVisible) {
            animation.value = withTiming(0, {
                duration: 300
            }, () => {
                runOnJS(setMenuVisible)(false);
            });
        }
    };

    useImperativeHandle(ref, () => ({
        closeMenu
    }));

    const animatedStyle = useAnimatedStyle(() => {
        return {
            opacity: animation.value,
            transform: [{
                translateY: interpolate(
                    animation.value,
                    [0, 1],
                    [-20, 0]
                )
            }]
        };
    });

    return (
        <View style={[toggleMenuStyle.menuContainer]}>
            <TouchableOpacity onPress={toggleMenu}>
                {Icon}
            </TouchableOpacity>
            {menuVisible && (
                <Animated.View style={[
                    toggleMenuStyle.menuContent,
                    { right: -10 },
                    animatedStyle
                ]}>
                    <View style={{ position: 'absolute', right: 0, top: -19.8 }}>
                        <Svg width="54" height="20" viewBox="0 0 55 20">
                            <Path
                                d="M0 20 L55 20 L55 0 Q45 10 27.5 10 Q10 10 0 20 Z"
                                fill="#BA3030"
                            />
                        </Svg>
                    </View>
                    {menus.map((_menu, index) => (
                        _menu?.type === 'header' ?
                            <Text style={toggleMenuStyle.menuHeader}>{_menu.label}</Text>
                            :
                            <TouchableOpacity
                                disabled={_menu?.disabled}
                                key={index}
                                onPress={() => {
                                    _menu?.onPress()
                                    closeMenu()
                                }}
                                style={[toggleMenuStyle.menuItem, { backgroundColor: _menu?.disabled ? '#ccc' : '#BA3030' }]}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                    {_menu.icon}
                                    <Text style={{ color: '#fff', fontWeight: '500' }}>{_menu.label}</Text>
                                </View>
                            </TouchableOpacity>
                    ))}
                </Animated.View>
            )}
        </View>
    );
});

const toggleMenuStyle = StyleSheet.create({
    menuContainer: {
        position: 'relative',
    },
    toggleIcon: {
        width: 24,
        height: 24,
    },
    menuContent: {
        position: 'absolute',
        top: 36,
        backgroundColor: '#fff',
        borderTopLeftRadius: 16,
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
        overflow: 'hidden',
        paddingBottom: 0,
        minWidth: 150,
        elevation: 8,
        zIndex: 1000
    },
    menuItem: {
        paddingVertical: 10,
        paddingHorizontal: 18,
        backgroundColor: '#BA3030',
        borderBottomWidth: 0.5,
        borderBottomColor: '#fff',
    },
    menuHeader: {
        fontSize: 10,
        backgroundColor: '#DE6868',
        color: '#fff',
        fontWeight: '500',
        paddingVertical: 12,
        paddingHorizontal: 12,

    }
});

export const Empty = () => {
    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text>No data found!</Text>
        </View>
    );
};

const consultationGuidelines = [
    { time: 0, text: "Customer ka naam lekar Greet kijiye" },
    { time: 20, text: "Client ki problem ko repeat karke confirm kiye?" },
    { time: 40, text: "Agar client multiple sawal poochhe: Main aapke sabhi sawalon ka jawab doongi, lekin ek-ek karke chalenge taaki aapko clarity mile." },
    { time: 55, text: "Duration puche ki kabse problem face karna par raha?" },
    { time: 85, text: "Emotionally connect kijiye" },
    { time: 115, text: "Client se unke problems aur life se related sawal poochhiye" },
    { time: 145, text: "Birth chart ya tarot card mein jo dikh raha woh bataiye" },
    { time: 205, text: "Agar client bole 'jaldi batao' toh calmly boliye: Main detail dekh rahi hoon. Jaldi karne se prediction galat ho sakti hai - aur main galat nahi bolna chahti." },
    { time: 235, text: "Explain kijiye na ki haan/na mein jawab dijiye" },
    { time: 265, text: "Vedic Remedy mat dijiye - general suggestion dijiye" },
    { time: 295, text: "Chat end ke time par aisa msg kijiye jisse woh aapse paid consult kare." }
];

export const InfoHelperMarquee = ({ timer = 0, isActive = true }) => {
    const [currentText, setCurrentText] = useState(consultationGuidelines[0].text);
    const [isVisible, setIsVisible] = useState(true);
    const { app: _appStore } = useSelector(state => state.user);

    useEffect(() => {
        if (!isActive || !isVisible) return;

        // Find the current guideline based on timer value
        let selectedText = consultationGuidelines[0].text;
        for (let i = 0; i < consultationGuidelines.length; i++) {
            const current = consultationGuidelines[i];
            const next = consultationGuidelines[i + 1];
            if (next) {
                if (timer >= current.time && timer < next.time) {
                    selectedText = current.text;
                    break;
                }
            } else {
                // Last guideline
                if (timer >= current.time) {
                    selectedText = current.text;
                    break;
                }
            }
        }
        setCurrentText(selectedText);
    }, [timer, isActive, isVisible]);

    const handleClose = () => {
        setIsVisible(false);
    };

    if (!_appStore?.consultantMasterSettings?.isSessionHelperInfoActive) {
        return null;
    }

    if (!isActive || !isVisible) return null;

    return (
        <View style={{
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            paddingVertical: 8,
            borderRadius: 6,
            paddingHorizontal: 15,
            marginHorizontal: 10,
            marginVertical: 5,
            overflow: 'hidden'
        }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{
                    color: '#FFD700',
                    fontSize: 12,
                    fontWeight: 'bold',
                    marginRight: 8
                }}>
                    💡
                </Text>
                <Text
                    style={{
                        color: '#FFFFFF',
                        fontSize: 14,
                        fontWeight: '400',
                        flex: 1
                    }}
                >
                    {currentText}
                </Text>
                <TouchableOpacity
                    onPress={handleClose}
                    style={{
                        marginLeft: 10,
                        padding: 4
                    }}
                >
                    <Text style={{
                        color: '#FFFFFF',
                        fontSize: 16,
                        fontWeight: 'bold'
                    }}>
                        ✕
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

export const ShowInfoForPermissionBatteryOptimization = ({ onConfirm, onClose }) => {
    return <View style={{
        padding: 28,
        alignItems: 'center',
        justifyContent: 'center'
    }}>
        <Text style={{
            fontSize: 22,
            fontWeight: 'bold',
            color: '#007AFF',
            marginBottom: 12,
            textAlign: 'center'
        }}>
            Get the Most Out of Your Experience!
        </Text>
        <Text style={{
            fontSize: 16,
            color: '#333',
            marginBottom: 10,
            textAlign: 'center'
        }}>
            To connect with your consultant, please allow background permissions in the next the popup. If you decline, you won’t be able to receive calls from the consultant.
        </Text>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 24 }}>
            <PrimaryButton type='danger' btnStyle={{ backgroundColor: 'blue' }} onPress={onConfirm} label="I understand" />
            <PrimaryButton type='danger' onPress={onClose} label="Deny" />
        </View>
    </View>
}


export const ImageWithFallback = ({ uri, imgStyle }) => {
    return <FastImage
        source={{
            uri: uri || 'https://cdn-icons-png.flaticon.com/512/1077/1077114.png',
            priority: FastImage.priority.high
        }}
        style={{ width: 34, height: 34, borderRadius: 20, ...imgStyle }}
        resizeMode={FastImage.resizeMode.cover}
    />
}

export const SimpleRoundedButton = ({ onPress }) => {
    return <TouchableOpacity
        onPress={onPress}
        style={{
            alignSelf: 'center',
            paddingVertical: 7,
            paddingHorizontal: 18,
            backgroundColor: '#fff',
            borderRadius: 24,
            borderWidth: 1,
            borderColor: '#e4405f',
            marginTop: 6,
            marginBottom: 4,
            shadowColor: '#E4405F20',
            shadowOpacity: 0.14,
            shadowOffset: { width: 0, height: 2 },
            shadowRadius: 8,
            elevation: 2,
        }}
        activeOpacity={0.85}
    >
        <Text style={{
            fontSize: 14,
            fontWeight: '600',
            color: '#e4405f',
            textAlign: 'center',
            letterSpacing: 0.1,
        }}>
            User Details
        </Text>
    </TouchableOpacity>
}