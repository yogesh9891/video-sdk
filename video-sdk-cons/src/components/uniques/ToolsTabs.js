import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image } from 'react-native'
import React from 'react'
import { Tools } from '../../utils/icons'

const _tab_items = [
    {
        label: 'Summaries',
        Icon: Tools.details,
    },
    {
        label: 'Quick Notes',
        Icon: Tools.quickNotes,
    },
    {
        label: 'Gallery',
        Icon: Tools.gallery,
    },
    // {
    //     label: 'Share',
    //     Icon: Tools.share,
    // },
    {
        label: 'Details',
        Icon: Tools.details,
    },
    {
        label: 'Create Kundali',
        image: require('../../assets/images/Kundali_1.png'),
    },
    {
        label: 'Kundali',
        image: require('../../assets/images/Kundali_1.png'),
    },
    {
        label: 'Matching',
        image: require('../../assets/icons/LOVWE.png'),
    },
    {
        label: 'Panchang',
        image: require('../../assets/icons/panchang.png'),
    },
    {
        label: 'Name Numerology',
        image: require('../../assets/icons/NAME.png'),
    },
    {
        label: 'DOB Calculator',
        image: require('../../assets/icons/NumerologyCalCI.png'),
    },
    {
        label: 'Tarot Shuffle',
        image: require('../../assets/icons/tarot.png'),
    },
    {
        label: 'Lo Shu Grid',
        image: require('../../assets/icons/loshugrid.png'),
    }
];

export default function ToolsTabs({ onToolPress }) {
    return (
        <View style={styles.container}>
            <ScrollView>
                <View style={styles.grid}>
                    {_tab_items.map((item, index) => (
                        <TouchableOpacity
                            key={item.label}
                            style={styles.item}
                            activeOpacity={0.7}
                            onPress={() => onToolPress(item.label)}
                        >
                            <View style={styles.iconContainer}>
                                {item.Icon ? <item.Icon color="#E4405F" /> : <Image source={item.image} style={{ width: 44, height: 44 }} />}
                            </View>
                            <Text style={styles.label}>{item.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
        backgroundColor: '#f8f8f8',
        height: 200
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 16,
    },
    item: {
        width: '30%',
        alignItems: 'center',
        gap: 8,
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#eee',
        justifyContent: 'center',
        alignItems: 'center',
    },
    label: {
        fontSize: 14,
        color: '#222',
        textAlign: 'center',
    }
});