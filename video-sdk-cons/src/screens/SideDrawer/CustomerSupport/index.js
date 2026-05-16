import { View, Text, Image, StyleSheet, FlatList, TouchableOpacity, Linking, Alert, Platform } from 'react-native'
import React from 'react'
import COLORS from '../../../constants/Colors'
import { useState } from 'react'
import { showToast, signOut } from '../../../utils/functions/commons'
import { useEffect } from 'react'
import { useIsFocused } from '@react-navigation/native'
import { useAnalytics } from '../../../hooks/useAnalytics'
import Header from '../../../components/Header'
import { _appScreens } from '../../_names'
import { MainButton } from '../../../components/Button'
import { getQueryList,getsupportNumber } from './customerSupportAPI'
const limit = 10;


const openWhatsApp = (phoneNumber, message) => {
  // Remove any non-numeric characters from phone number
  const cleanPhoneNumber = phoneNumber?.replace(/\D/g, '');
  
  // Create WhatsApp URL with proper format
  let url = `whatsapp://send?phone=${cleanPhoneNumber}&text=${encodeURIComponent(message)}`;
  
  // For iOS, also try the alternative URL scheme
  if (Platform.OS === 'ios') {
    url = `https://wa.me/${cleanPhoneNumber}?text=${encodeURIComponent(message)}`;
  }

  Linking.canOpenURL(url)
    .then((supported) => {
      if (supported) {
        return Linking.openURL(url);
      } else {
        // Try alternative URL schemes
        const alternativeUrl = Platform.OS === 'ios' 
          ? `whatsapp://send?phone=${cleanPhoneNumber}&text=${encodeURIComponent(message)}`
          : `https://wa.me/${cleanPhoneNumber}?text=${encodeURIComponent(message)}`;
        
        return Linking.canOpenURL(alternativeUrl)
          .then((altSupported) => {
            if (altSupported) {
              return Linking.openURL(alternativeUrl);
            } else {
              Alert.alert(
                'WhatsApp Not Found', 
                'WhatsApp is not installed on your device. Please install WhatsApp to continue.',
                [
                  { text: 'OK', style: 'default' }
                ]
              );
            }
          });
      }
    })
    .catch((err) => {
      console.error('An error occurred while opening WhatsApp:', err);
      Alert.alert(
        'Error', 
        'Unable to open WhatsApp. Please make sure WhatsApp is installed on your device.',
        [
          { text: 'OK', style: 'default' }
        ]
      );
    });
};
const makePhoneCall = (phoneNumber) => {
  const callUrl = `tel:${phoneNumber}`;
  Linking.canOpenURL(callUrl)
    .then((supported) => {
      if (supported) {
        Linking.openURL(callUrl);
      } else {
        Alert.alert('Error', 'Your device cannot make phone calls.');
      }
    })
    .catch((err) => console.error('Error:', err));
};

const isWithinBusinessHours = () => {
  const now = new Date();
  
  // Get current time in IST using Intl.DateTimeFormat for more reliable timezone handling
  const istTime = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false
  }).formatToParts(now);
  
  const currentHour = parseInt(istTime.find(part => part.type === 'hour').value);
  const currentMinute = parseInt(istTime.find(part => part.type === 'minute').value);
  const currentTimeInMinutes = currentHour * 60 + currentMinute;
  
  // Business hours: 10:30 AM (630 minutes) to 6:30 PM (1110 minutes)
  const startTimeInMinutes = 10 * 60 + 30; // 10:30 AM
  const endTimeInMinutes = 18 * 60 + 30;   // 6:30 PM
  return currentTimeInMinutes >= startTimeInMinutes && currentTimeInMinutes <= endTimeInMinutes;
};

const TicketHistoryScreen = ({ navigation, route }) => {
  const { logEvent } = useAnalytics("customerSupport_TicketHistory");

  const [ticketList, setTicketList] = useState("");
  const [totalTicketList, setTotalTicketList] = useState(0);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [supportNumber, setSupportNumber] = useState('');
  const [isPhoneSupportAvailable, setIsPhoneSupportAvailable] = useState(false);

  let [page, setPage] = useState(1);
  const isFocused = useIsFocused();
  useEffect(() => {
    if (isFocused)
      getTicketList();
  }, [isFocused])
  const getTicketList = () => {
    getsupportNumber().then(it => {
      console.log("it===>", it)
      setSupportNumber(it?.result?.supportNumber);
    }).catch(err => {
      showLog(err);
    })
    getQueryList({ page, limit }).then(
      it => {
        console.log("it===>", it)
        if (it?.success) {
          if (ticketList?.length > 0 && page > 1) {
            setTicketList(item => [...item, ...it?.result?.list]);
            setTotalTicketList(it?.result?.total);
          } else {
            setTicketList(it?.result?.list);
            setTotalTicketList(it?.result?.total);
          }

        }
        else if (it?.code == 404 && !isSigningOut) {
          signOut({ navigation })

          setIsSigningOut(true);
          return;
        }
      }
    ).catch(err => {
      console.log("err===>", err);
    })
  }

  const fromScreen = route?.params?.fromScreen;
  
  return (
    <Header
      heading={'Vedic Meet'}
      navigation={navigation}
      backType="auto"
      fromScreen={fromScreen}
      style={{ backgroundColor: COLORS.WHITE }}
    >
               <View style={{ marginTop: 14, marginHorizontal: 24,flex:1,justifyContent:'center',alignItems:'center'}}>
            <View style={[styles.supportBox, styles.boxShadow]}>
              <Text style={styles.supportBoxText}>
                No waiting, no tickets - just a team that listens and cares. Message us on WhatsApp or call our team for quick support☺️
              </Text>
            </View>
          </View>




   
      <MainButton
       disabled={!isPhoneSupportAvailable}
        onPress={() => makePhoneCall(supportNumber) }
        containerStyle={{
          marginVertical: 10,
          borderRadius: 37,
          borderWidth: 0.5,
          borderColor: isPhoneSupportAvailable ? COLORS.PRIMARY_COLOR : '#CCCCCC',
          marginHorizontal: 24,
          backgroundColor: isPhoneSupportAvailable ? COLORS.PRIMARY_COLOR : "#d97a7a",
          opacity: isPhoneSupportAvailable ? 1 : 0.7

        }}
        title={'Support via Phone Call'}
        subtitle={isPhoneSupportAvailable ? '10:30 AM – 6:30 PM' : 'Available 10:30 AM – 6:30 PM'}
      />
      <MainButton
        onPress={() =>openWhatsApp(supportNumber, 'Hello! I need some help with the app.')        }
        containerStyle={{
          marginVertical: 10,
          borderRadius: 37,
          borderWidth: 0.5,
          borderColor: COLORS.PRIMARY_COLOR,
          marginHorizontal: 24

        }}
        title={'Support via WhatsApp'}
      />
      {/* <MainButton
        onPress={() => navigation.navigate(_appScreens.CreateTicketScreen, { fromScreen: 'TicketHistoryScreen' })}
        containerStyle={{
          marginVertical: 10,
          borderRadius: 37,
          borderWidth: 0.5,
          borderColor: COLORS.PRIMARY_COLOR,
          marginHorizontal: 24,
          marginBottom: 24

        }}
        title={'Raise New Query'}
      /> */}


    </Header>
  )
}


export default TicketHistoryScreen

const styles = StyleSheet.create({
  boxShadow: {
    backgroundColor: '#fff',
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(74, 74, 74, 0.05)',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 5,
      },

      android: {
        elevation: 3,
      },
    }),
  }
})