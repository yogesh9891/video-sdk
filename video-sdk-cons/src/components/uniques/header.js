import { ActivityIndicator, View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, TextInput, Alert, ToastAndroid, NativeModules, Linking, Button, Pressable, FlatList, Dimensions, SafeAreaView, KeyboardAvoidingView, Image, Platform } from 'react-native'
import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux';
import FastImage from 'react-native-fast-image';
import { navigate } from '../../screens/_index';
import { _appScreens } from '../../screens/_names';
import { useIsFocused } from '@react-navigation/native';


const { width } = Dimensions.get('window');


export default function HomeHeaderUnique({ user, totalOnlyTimes ,flag}) { 
    // const [twoSecondToggler, setTwoSecondToggler] = useState(false);
    // const isFocused = useIsFocused();

    // // useEffect(() => {
    // //     let interval;
    // //     if (isFocused) {
    // //         interval = setInterval(() => {
    // //             setTwoSecondToggler(prev => !prev);
    // //         }, 6000);
    // //     }
    // //     return () => {
    // //         if (interval) {
    // //             clearInterval(interval);
    // //         }
    // //     };
    // // }, [isFocused]);
    return <View style={{ backgroundColor: '#C92F38', paddingTop: 30, paddingBottom: 40 }}>
         <View
            style={{
                backgroundColor: '#fff',
                borderRadius: 12,
                padding: 16,
                marginHorizontal: 20
            }}>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingBottom: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: '#eee'
                }}>
                <Text style={{ fontSize: 14, color: '#333', fontWeight: '500' }}>Missed Chat & Calls</Text>
                <Text style={{ fontSize: 14, color: '#C92F38', fontWeight: '600' }}>{flag || 0}</Text>
            </View>
            <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 12
            }}>
                <Text style={{ fontSize: 14, color: '#333', fontWeight: '500' }}>Online time</Text>
                <Text style={{ fontSize: 14, color: '#C92F38', fontWeight: '600' }}>
                    {String(Math.floor(totalOnlyTimes / 3600)).padStart(2, '0')}Hrs {String(Math.floor((totalOnlyTimes % 3600) / 60)).padStart(2, '0')}Mins
                </Text>
            </View>
        </View>
{/* 
        {twoSecondToggler == false && <FastImage
            source={{ uri: 'https://firebasestorage.googleapis.com/v0/b/occult-science-vedicmeet.appspot.com/o/converted-webp%2F9071838b-5512-4803-9a1b-0779461fa265?alt=media' }}
            style={{
                width: width - 40, height: 95,
                borderRadius: 12,
                marginHorizontal: 20
            }}
        />} */}
    </View>
}