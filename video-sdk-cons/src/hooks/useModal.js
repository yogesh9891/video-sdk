import React, { useState, useCallback, useMemo, useRef } from 'react';
import { Modal, View, StyleSheet, Pressable, Dimensions } from 'react-native';

const { height, width } = Dimensions.get('window');
export const useModal = () => {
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
        return ({ children, extraStyles = {} }) => (
            <Modal
                transparent
                visible={isVisible}
                animationType="slide"
                onRequestClose={closeModal}
            >
                <View style={styles.overlay}>
                    <View style={[styles.modalContent, { ...extraStyles }]}>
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
        justifyContent: 'flex-end',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    modalContent: {
        width: '100%',
        padding: 20,
        backgroundColor: 'white',
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
    },
});
