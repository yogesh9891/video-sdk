import { View, Text, Modal, StyleSheet, TouchableOpacity, Linking } from 'react-native'
import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux';
import axiosInstance from '../../utils/axios';
import useCache from '../../hooks/useCache';

export default function ReviewOfferPopupCMP({ remainingTime, isFreeFirstCall }) {
    const [isModalVisible, setIsModalVisible] = useState(false)
    const [hasShownBefore, setHasShownBefore] = useState(false)
    const { consultancyAccessbilities } = useSelector(state => state.user);
    const [getCache, setCache, del] = useCache();
    useEffect(() => {
        const checkIsOfferValid = async () => {
            const cacheData = await getCache("review_offer_playstore_popup");
            if (cacheData) {
                return;
            }
            await setCache("review_offer_playstore_popup", -1, true);
            setIsModalVisible(true)
        }
        if (isFreeFirstCall && remainingTime && (remainingTime < 120) && !hasShownBefore && consultancyAccessbilities?.isOnCallReviewCanExtend) {
            checkIsOfferValid();
        }
    }, [remainingTime, hasShownBefore, isFreeFirstCall])

    const handleClose = () => {
        setIsModalVisible(false)
        setHasShownBefore(true)
    }

    const openPlayStore = async () => {
        try {
            const supported = await Linking.canOpenURL('market://details?id=com.vedicmeet.user');
            if (supported) {
                await Linking.openURL('market://details?id=com.vedicmeet.user');
            } else {
                // fallback to https if market:// is not supported
                await Linking.openURL('https://play.google.com/store/apps/details?id=com.vedicmeet.user');
            }
            handleClose();
            await axiosInstance.post('/user/wallet/playstore-review-added');
        } catch (error) {
            handleClose();
        }
    }

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={isModalVisible}
            onRequestClose={handleClose}
        >
            <View style={styles.centeredView}>
                <View style={styles.modalView}>
                    <Text style={styles.modalText}>Want 5 More Minutes?</Text>
                    <Text style={styles.descriptionText}>
                        Rate & Review us on Play Store to get 5 minutes of additional time!
                    </Text>
                    <TouchableOpacity
                        style={styles.rateButton}
                        onPress={openPlayStore}
                    >
                        <Text style={styles.buttonText}>Rate on Play Store</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.closeButton}
                        onPress={handleClose}
                    >
                        <Text style={styles.closeButtonText}>I don't want to rate</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    centeredView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalView: {
        margin: 20,
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 35,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        width: '80%',
    },
    modalText: {
        marginBottom: 15,
        textAlign: 'center',
        fontSize: 24,
        fontWeight: 'bold',
        color: '#2196F3',
    },
    descriptionText: {
        marginBottom: 25,
        textAlign: 'center',
        fontSize: 16,
        color: '#666',
        lineHeight: 22,
    },
    rateButton: {
        backgroundColor: '#c92f38',
        borderRadius: 25,
        padding: 15,
        elevation: 2,
        width: '100%',
        marginBottom: 10,
    },
    buttonText: {
        color: 'white',
        fontWeight: 'bold',
        textAlign: 'center',
        fontSize: 16,
    },
    closeButton: {
        padding: 10,
    },
    closeButtonText: {
        color: '#666',
        fontSize: 14,
    },
})