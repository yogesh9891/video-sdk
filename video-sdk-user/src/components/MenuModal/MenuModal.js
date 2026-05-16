import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, Image } from 'react-native';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts';



export default function MenuModal(props) {




    return (



        <View style={styles.container}>


            <Modal
                animationType="slide"
                transparent={true}
                visible={props?.isModalVisible}

            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                        <View>
                            <Text style={{ fontFamily: FONTS.FONT_MEDIUM, fontSize: 24, color: COLORS.GRAY_29 }}>{props.modalTitle}</Text>
                        </View>
                        <View >
                            <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 14, color: COLORS.TUNDORA, textAlign: 'center', marginHorizontal: 10, }}>{props?.modalMessage}</Text>
                        </View>
                        <View style={{ borderTopWidth: 1, width: '100%', borderColor: COLORS.TUNDORA, marginTop: 20, flexDirection: 'row', justifyContent: props.onCancel ? 'space-between' : 'center', alignItems: 'center', }}>
                            <TouchableOpacity style={{ paddingVertical: 10, flex: 1 }} onPress={props.onPress}>
                                <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 18, color: COLORS.MATTER_HORN, textAlign: 'center' }}>{props.modalButtonName}</Text>
                            </TouchableOpacity>
                            {props.onCancel &&
                                <View style={{ borderWidth: 0.5, height: '100%', padding: 0, borderColor: '#1F242880' }} />}
                            {props.onCancel &&
                                <TouchableOpacity style={{ paddingVertical: 10, flex: 1 }} onPress={props.onCancel}>
                                    <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 18, color: COLORS.MATTER_HORN, textAlign: 'center' }}>Cancel</Text>
                                </TouchableOpacity>}
                        </View>
                    </View>
                </View>
            </Modal>
        </View>

    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: 'black'

    },
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        backgroundColor: '#00000070'

    },
    modalContent: {
        backgroundColor: '#F2F2F2',
        paddingTop: 20,
        borderRadius: 10,
        marginHorizontal: 30,
        alignItems: 'center',



    },
    modalTitle: {
        fontSize: 18,
        // fontWeight: 'bold',
        fontFamily: FONTS.FONT_BOLD
    },
    modalMessage: {
        marginVertical: 15,
        fontSize: 17,
        marginHorizontal: 10,
        fontFamily: FONTS.FONT_BOLD
    },
    modalButton: {
        fontSize: 18,
        fontFamily: FONTS.FONT_REGULAR,
        color: '#ffffff',
        fontWeight: 'bold'
    },
});

// export default App;
