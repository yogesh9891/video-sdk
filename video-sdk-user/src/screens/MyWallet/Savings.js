import { View, Text, Modal, TouchableWithoutFeedback, TouchableOpacity, Platform, Image } from 'react-native'
import React, { useState } from 'react'
import IMAGES from '../../constants/Images'
import COLORS from '../../constants/Colors'
import { StyleSheet } from 'react-native'
import FONTS from '../../constants/Fonts'
import { responsiveWidth } from 'react-native-responsive-dimensions'
import FastImage from 'react-native-fast-image'
import { useSelector } from 'react-redux'
import { useAnalytics } from '../../hooks/useAnalytics'
import { StatusBar } from 'react-native'
import { _appScreens } from '../_names';
import CommonHeader from '../../components/commonHeader';

const Savings = ({ navigation }) => {
  const { logEvent } = useAnalytics("Savings_Screen");

  const [modalcall, setmodalcall] = useState(false);
  const savingsAmount = useSelector(it => it?.payment?.savingsAmount)

  return (
    <View style={styles.mainConatiner}>
      <CommonHeader navigation={navigation} title="Savings" shouldGoBack={true} />

      <Modal animationType="slide" transparent={true} visible={modalcall}>

        <TouchableWithoutFeedback onPress={() => { setmodalcall(false) }}>

          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              backgroundColor: '#4A4A4A30'
            }}>
            <View style={styles.modalView}>

              <View style={{ alignItems: 'center', justifyContent: 'space-between', flexDirection: 'row', marginHorizontal: 24 }}>
                <View />
                <Text
                  style={{
                    color: '#4A4A4A',
                    fontFamily: FONTS.FONT_MEDIUM,
                    fontSize: 16,
                    marginTop: 17,
                    marginLeft: responsiveWidth(4),
                    lineHeight: 19
                  }}>
                  Savings
                </Text>
                <TouchableOpacity style={{ marginTop: 16 }} onPress={() => { setmodalcall(false) }}>
                  <Image source={IMAGES.CLOSE_ICON} style={{ width: 18, height: 18 }} />
                </TouchableOpacity>
              </View>

              <View style={{ height: 1, backgroundColor: '#4A4A4A80', marginTop: 10 }} />

              <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: '#4A4A4A', marginTop: 15, marginHorizontal: 25, }}>
                The total amount shown here is what you've saved until now by getting discounts on consultancy, buying subscriptions, meditation access, or getting the vastu compass access at a lower price. This amount reflects your savings after spending on various features in the app. It's just a way to show how much you've saved.Remember, this is just the total savings after taking into account all your app purchases. It's not actual money that you can use.
              </Text>
            </View>

          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <View style={{ flexDirection: 'column', alignItems: 'center', marginTop: 2 }}>
        <FastImage source={IMAGES.MEDITATION_TROPHY_IMAGE} style={{ height: 250, width: 250 }} />
        <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 28, color: '#4A4A4A', marginTop: -30, fontWeight: '600' }}>Congratulations!</Text>

        <View style={[{ marginTop: 40, marginHorizontal: 24 }, styles.boxShadow]}>
          <View
            style={[{
              alignItems: 'center', borderRadius: 16, borderWidth: 1, borderColor: '#c92f38', paddingTop: 31, paddingBottom: 36, paddingHorizontal: 80
            }, styles.component4]}
          >
            <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 22, color: '#4A4A4A80', fontWeight: '600' }}>You Saved</Text>

            <View style={{ flexDirection: 'row', marginTop: 12, alignItems: 'baseline' }}>
              <Text style={{ fontFamily: FONTS.FONT_MEDIUM, fontSize: 38, color: '#4A4A4A', fontWeight: '600' }}>{savingsAmount || 0} coins</Text>
              {/* <Text style={{fontFamily:FONTS.FONT_MEDIUM,fontSize:24,color:'#4A4A4A'}}>00</Text> */}
              <Image
                source={IMAGES.VEDIC_COIN}
                style={{
                  height: 37,
                  width: 37,
                  marginLeft: 10,

                }}
              />

            </View>
          </View>

        </View>

      </View>
    </View>
  )
}

export default Savings;

const styles = StyleSheet.create({
  mainConatiner: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
  },
  modalView: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    // height: Platform.OS==="android"? 290:285,
    width: '90%',
    paddingBottom: 25
  },
  component4: {
    backgroundColor: 'white',
    ...Platform.select({
      ios: {
        shadowColor: '#c92f38',
        shadowOffset: { width: -6, height: 5 },
        shadowOpacity: 0.5,
        shadowRadius: 5,
      },
      android: {
        elevation: 5,
      },
    }),
  },

});