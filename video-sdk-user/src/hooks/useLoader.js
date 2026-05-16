import React, { useState, useCallback, useMemo, useRef } from 'react';
import { Modal, View, StyleSheet, Pressable, ActivityIndicator, Text } from 'react-native';

export const useLoader = () => {
    const [isVisible, setIsVisible] = useState(false);
    const tempRef = useRef(null);

    const openModal = useCallback((_data) => {
        if (_data) {
            tempRef.current = _data;
        }
        setIsVisible(true);
    }, []);

    const closeModal = useCallback((_data = null) => {
        tempRef.current = _data;
        setIsVisible(false);
    }, []);

    const ModalWrapper = useMemo(() => {
        return ({ children }) => (
            <Modal
                transparent
                visible={isVisible}
                animationType="slide"
                onRequestClose={closeModal}
            >
                <View style={styles.overlay}>
                    <View style={styles.modalContent}>
                        <ActivityIndicator size="large" color="#fff" />
                        <Text style={{ fontSize: 12, color: '#fff', textAlign: 'center', marginTop: 20 }}>Please Wait</Text>
                        {children}
                    </View>
                </View>
            </Modal>
        );
    }, [isVisible, closeModal]);

    return [tempRef.current, openModal, closeModal, ModalWrapper];
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalContent: {
        width: '100%',
        padding: 20,
        backgroundColor: 'rgba(0,0,0,0)',
        borderRadius: 10,
    },
});
