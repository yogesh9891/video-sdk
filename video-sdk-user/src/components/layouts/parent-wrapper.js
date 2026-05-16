import { View, Text, TouchableOpacity, Image, StyleSheet, Platform } from 'react-native'
import React from 'react'
import { goBack, openDrawer } from '../../screens/_index'
import { useSelector } from 'react-redux';
import IMAGES from '../../constants/Images';
import { _appScreens } from '../../screens/_names';
import FONTS from '../../constants/Fonts';
import COLORS from '../../constants/Colors';
import { BackwardIcon } from '../../utils/icons';
import { LoadingModal } from '../LoadingModal';

export default function ParentWrapper({
    children, label, load = false, loadMessage = null,
    notificationCount, navigation,
    showWalletIcon = true,
    showNotificationIcon = true,
    hideLeftHeaderOptions = false,
}) {
    return (
        <View style={styles.mainContainer}>
            <LoadingModal
                visible={load}
                message={loadMessage || 'Processing your request...'}
                variant="default"
            />

            <View style={styles.header}>
                <View style={styles.headerContent}>
                    <View style={styles.titleContainer}>
                        <TouchableOpacity
                            style={hideLeftHeaderOptions ? { display: 'none' } : {}}
                            onPress={openDrawer}>
                            <Image
                                style={styles.menuIcon}
                                source={IMAGES.NEW_MENU_BAR_ICON}
                            />
                        </TouchableOpacity>

                        <Text style={[styles.title, { color: COLORS.WHITE }]}>
                            {label || 'VedicMeet'}
                        </Text>
                    </View>
                    <View style={styles.iconsContainer}>
                        {showWalletIcon && (
                            <TouchableOpacity
                                onPress={() => navigation.navigate(_appScreens.topUp)}
                                style={styles.iconButton}>
                                <Image
                                    style={styles.walletIcon}
                                    source={IMAGES.VEDIC_COIN}
                                />
                            </TouchableOpacity>
                        )}
                        {showNotificationIcon && (
                            <TouchableOpacity
                                style={styles.iconButton}
                                onPress={() => navigation.navigate(_appScreens.notificationScreen, {
                                    count: notificationCount,
                                })}>
                                <Image
                                    style={styles.bellIcon}
                                    source={IMAGES.BELL_ICON}
                                />
                                {notificationCount != 0 && (
                                    <View style={styles.notificationBadge}>
                                        <Text style={styles.notificationText}>
                                            {notificationCount > 9 ? `9` : notificationCount}
                                        </Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>
            <View style={styles.content}>
                {children}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        paddingTop: Platform.OS === 'ios' ? 40 : 20,
        backgroundColor: COLORS.PRIMARY_COLOR,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 5,
    },
    titleContainer: {
        flexDirection: 'row',
        flex: 1,
        alignItems: 'center',
    },
    menuIcon: {
        width: 27,
        height: 24,
        marginRight: 8,
        tintColor: COLORS.WHITE,
    },
    title: {
        flex: 1,
        fontSize: 20,
        fontFamily: FONTS.FONT_REGULAR,
        color: '#484848',
        marginRight: 50,
        fontWeight: '500',
    },
    iconsContainer: {
        flexDirection: 'row',
        gap: 6,
    },
    iconButton: {
        padding: 5,
        marginRight: 12,
    },
    walletIcon: {
        width: 28,
        height: 28,
    },
    bellIcon: {
        width: 19,
        height: 24,
    },
    notificationBadge: {
        width: 16,
        height: 16,
        borderRadius: 9,
        backgroundColor: '#f00',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'absolute',
        right: 0,
        top: -2,
    },
    notificationText: {
        fontFamily: FONTS.FONT_REGULAR,
        fontSize: 9,
        color: COLORS.WHITE,
    },
    content: {
        flex: 1,
        backgroundColor: '#fff',
    },
});