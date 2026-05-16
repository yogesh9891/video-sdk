import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import COLORS from '../../constants/Colors';

export default function ActivityLoader() {
    return (
        <View style={styles.container}>
            <ActivityIndicator size="large" color={COLORS.PRIMARY_COLOR} style={styles.activityIndicator} />
        </View>
    )
}
const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        // borderWidth:1
    },
    loader: {
        alignSelf: 'center',
        height: 150,
        width: 150,
    },
    activityIndicator: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        height: 80
    }
})