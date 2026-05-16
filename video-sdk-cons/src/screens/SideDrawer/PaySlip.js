import {View, Text, TouchableOpacity, Image} from 'react-native';
import React, {useState} from 'react';
import Header from '../../components/Header';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import dayjs from 'dayjs';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import Button from '../../components/Button';
import DatePicker from 'react-native-date-picker';
import { _get,ENDPOINTS } from '../../constants/Networking';
import { useAnalytics } from '../../hooks/useAnalytics';
import { API_URL } from '../../utils/constants';
import { goBack } from '../_index';
import { showToast } from '../../utils/functions/commons';


const PaySlip = () => {
  const {logEvent} = useAnalytics('PaySlip');

  const [date, setDate] = useState(new Date());
  const [open, setOpen] = useState(false);
  const [checkStartDate, setcheckStartDate] = useState(false);

  

  const sendPayslip = async () => {
      const url = `${API_URL}${ENDPOINTS.mainStack.sendSlip}?month=${dayjs(date).format('MM')}&year=${dayjs(date).format('YYYY')}`; 
      try {
        const response = await _get(url);
        console.log("response==",response?.message);
        showToast(response?.message);
        if (response.status == 200) {
          goBack()
        }else{

        }
      } catch (error) { }
  }
  return (
    <Header heading="Pay Slip" backType="home">
      
      <DatePicker
        modal
        open={open}
        date={date || new Date()}
        mode="date"
        maximumDate={new Date()}
        onConfirm={(selectedDate) => {
          setOpen(false);
          setDate(selectedDate);
          setcheckStartDate(true);
        }}
        onCancel={() => {
          setOpen(false);
        }}
      />

      <View style={{marginTop: responsiveHeight(3),flex:1}}>
        <TouchableOpacity
          style={{
            borderWidth: 0.5,
            marginHorizontal: responsiveWidth(5),
            borderRadius: 10,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
          onPress={() => {
            setOpen(true), setcheckStartDate(true);
          }}>
          <Text
            style={{
              paddingTop: 16,
              paddingBottom: 15,
              marginLeft: 19,
              color: 'rgba(74, 74, 74, 0.50)',
              fontSize: 16,
              fontFamily: FONTS.FONT_REGULAR,
            }}>
            {checkStartDate
              ? dayjs(date).format('MM/YYYY')
              : 'Select Month'}
          </Text>
          <Image
            source={IMAGES.CALENDAR_ICON}
            style={{height: 19, width: 20, marginRight: 14}}
            tintColor="#4A4A4A"
            resizeMode="contain"
          />
        </TouchableOpacity>
      </View>

      <Button value="Send on Email" onPress={sendPayslip} textColor="#fff" />
    </Header>
  );
};

export default PaySlip;
