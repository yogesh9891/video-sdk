import { View, Text, Image, ScrollView, TouchableOpacity, ImageBackground, Platform, FlatList, useWindowDimensions, Alert } from 'react-native'
import React, { useState, useEffect } from 'react'
import CustomHeader from '../../components/customHeader'
import IMAGES from '../../constants/Images'
import COLORS from '../../constants/Colors'
import FONTS from '../../constants/Fonts'
import { StyleSheet } from 'react-native'
import MainButton from '../../components/ButtonComponent/MainButton'
import { responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions'
import { getVastuReport, vastubookmark } from './VastuApi'
import { FinalPriceText, getFinalPrice, showLog, showToast } from '../../utils/functions/commons'
import RenderHtml from 'react-native-render-html';
import { StarRatingDisplay } from 'react-native-star-rating-widget'
import { useAnalytics } from '../../hooks/useAnalytics'
import { _appScreens } from '../_names';
import { useIsFocused } from '@react-navigation/native'
import { useSelector } from 'react-redux'

const DATA = [
  {
    id: 1,
    title: 'First Item',
  },
  {
    id: 2,
    title: 'Second Item',
  },
  {
    id: 3,
    title: 'Third Item',
  },
  {
    id: 4,
    title: 'Fourth Item',
  },
  {
    id: 5,
    title: 'Fifth Item',
  },
];

const MyReport = ({ navigation, route }: { navigation: any, route: any }) => {
  const { logEvent } = useAnalytics("Vastu_compass_Report_Screen");

  const [screen, setScreen] = useState('MyReport');
  const [download, setdownload] = useState(false);
  const [report, setReport] = useState<any>('');
  let [reportid, setReportid] = useState('');
  let [records, setRecords] = useState<any>('');
  const [fullData, setFullData] = useState<any>('');
  const [recomendedConsultant, setRecomendedConsultant] = useState<any[]>([]);
  const [bookmark, setBookmark] = useState(false);
  const [userMembership, setuserMemberhip] = useState<any[]>([]);
  const isFocused = useIsFocused();
  const userSeedInfo = useSelector((item: any) => item?.user);

  const data = route?.params
  console.log("reppppport data", data)
  // showLog("jhberbfhy",data)

  const handleMembershipCalculation = (userMembership: any, price: number, consultantid: string) => {
    if (userMembership?.planType === "GOLD") {
      let discountRate = ((userMembership?.discountPercentage) * price) / 100;
      let finalPrice = price - discountRate;

      return finalPrice.toFixed(2);
    }
    else {
      if (userMembership?.consultantId === consultantid) {
        let discountRate = ((userMembership?.discountPercentage) * price) / 100;

        let finalPrice = price - discountRate;

        return finalPrice.toFixed(2);
      }

    }
  }

  const getVastuDetailsReport = () => {


    getVastuReport({
      direction: data?.data?.direction,
      vastuTitle: data?.data?.data?.vastuTitle || data?.data?.vastuTitle,
      titleId: data?.data?.data?.titleId || data?.data?.titleId,
      report: 'report',
    })
      .then(item => {
        {
          if (item?.success)
            // showLog("======11======>",item?.result);
            setFullData(item?.result)
          setReport(item?.result?.report);
          reportid = item?.result?.vastuRecordId
          setReportid(reportid)
          records = item?.result?.vastuRecord
          setRecords(records)
          setRecomendedConsultant(item?.result?.recommendConsultant)
          setBookmark(item?.result?.vastuRecord?.status)
          setuserMemberhip(item?.result?.userMembership)
        }
      })
      .catch(error => {
        showLog(error);
      });
  };
  useEffect(() => {
    getVastuDetailsReport()
  }, [isFocused])
  const { width } = useWindowDimensions();



  const bookmarkapi = (status: boolean) => {
    const body = new FormData();
    body.append("vastuRecordId", records?.id);

    body.append("status", status)
    // showLog('djdjdjddj',body)

    vastubookmark(body).then(item => {
      // showLog('itemhaibhai',item)
      if (item?.success) {
        // getTaskData()
        showToast(item?.message)
        getVastuDetailsReport()
      }
    }).catch(err => {
      showLog(err);
    })
  }
  console.log("recomendedConsultant", recomendedConsultant)
  return (
    <CustomHeader
      rightButton1={true}
      music={(records?.status ? IMAGES.RED_SAVED_ICON : IMAGES.SAVED_ICON)}
      musicIconStyle={{ width: (records?.status ? 24 : 28), height: 24 }}
      musictintcolor={(records?.status) ? '#C92F38' : '#4A4A4A'}
      // rightButton1Disabled={records?true:false}
      onPressRightButton={() => {
        setBookmark(!bookmark)
        bookmarkapi(!bookmark)
        // handleDownloadPDF()
      }}
      commonHeading={'My Report'}
      navigation={navigation}
      onPressBack={() => {
        navigation.goBack()
        navigation.goBack()
      }}
      //   commonHeading={true}
      style={{ backgroundColor: COLORS.WHITE }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Image source={{ uri: report?.vastuCategory?.vastuCompassCategoryImage }}
          style={{ height: 110, width: 114, marginTop: 22, marginLeft: 50 }}
        />
        <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 20, color: '#4A4A4A', marginLeft: 53, width: '30%', marginTop: 20 }}>{report?.vastuCategory?.title}</Text>
      </View>


      <View style={{ backgroundColor: '#D9D9D94D', flexDirection: 'row', alignItems: 'center', paddingVertical: 13, marginTop: 9 }}>
        <Image source={IMAGES.VASTU_RED_ELLIPSE_ICON} style={{ height: 16, width: 16, marginLeft: 24 }} tintColor={fullData?.zone === 'yellow' ? '#FFA41C' : fullData?.zone === 'green' ? '#04B264' : COLORS.PRIMARY_COLOR} />
        <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: fullData?.zone === 'yellow' ? '#FFA41C' : fullData?.zone === 'green' ? '#04B264' : COLORS.PRIMARY_COLOR, marginLeft: 7, marginTop: -2 }}>{fullData?.zone?.charAt(0).toUpperCase() + fullData?.zone?.slice(1)} Zone</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ borderWidth: 0.8, borderColor: '#4A4A4A', backgroundColor: '#F4F4F4', width: 65, marginTop: 11, marginLeft: 24, alignItems: 'center', justifyContent: 'center', borderRadius: 30, paddingVertical: 4, paddingHorizontal: 10 }}>

          <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 12, color: '#4A4A4A', lineHeight: 15 }}>English</Text>
        </View>
        <View style={{ marginHorizontal: 24 }}>
          <RenderHtml
            baseStyle={{
              color: COLORS.BLACK,
              fontFamily: FONTS.FONT_REGULAR
            }}
            contentWidth={width}
            source={{ html: report?.descriptionEngish }}
          />
        </View>


        <View style={{ marginHorizontal: 24, marginTop: 23, borderWidth: 1, borderRadius: 16, borderColor: '#C92F38', backgroundColor: '#C92F3814' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'center', marginTop: 15 }}>
            <Image source={IMAGES.VASTU_CAUTION_ICON} style={{ height: 20, width: 20 }} />
            <Text style={{ fontFamily: FONTS.FONT_MEDIUM, fontSize: 18, color: '#4A4A4A', marginLeft: 10, marginRight: 10, lineHeight: 22 }}>Caution</Text>
            <Image source={IMAGES.VASTU_CAUTION_ICON} style={{ height: 20, width: 20 }} />
          </View>

          <View style={{ marginHorizontal: 23 }}>
            <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 18, color: '#4A4A4A', marginLeft: 10, marginRight: 10, lineHeight: 22, marginTop: 16, marginBottom: 20 }}>
              Ignoring these Vastu principles can magnify the negative impact of the red zone energy, creating a challenging and potentially detrimental living environment. Consulting a Vastu expert is crucial to ensure the proper placement of the bed and furniture, introduce harmonizing elements into the bedroom space, and ultimately create a more peaceful and supportive environment for fostering a healthy and loving relationship.
            </Text>
          </View>

        </View>

        <View style={{ backgroundColor: '#D9D9D94D', height: 4, marginTop: 19 }} />

        <View style={{ borderWidth: 0.8, borderColor: '#4A4A4A', backgroundColor: '#F4F4F4', width: 65, marginTop: 11, marginLeft: 24, alignItems: 'center', justifyContent: 'center', borderRadius: 12, paddingVertical: 4, paddingHorizontal: 10 }}>

          <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 12, color: '#4A4A4A', lineHeight: 15 }}>Hindi</Text>
        </View>


        <View style={{ marginHorizontal: 24 }}>
          <RenderHtml
            baseStyle={{
              color: COLORS.BLACK,
            }}
            contentWidth={width}
            source={{ html: report?.descriptionHindi }}
          />
        </View>

        <View style={{ marginHorizontal: 24, marginTop: 23, borderWidth: 1, borderRadius: 16, borderColor: '#C92F38', backgroundColor: '#C92F3814' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'center', marginTop: 15 }}>
            <Image source={IMAGES.VASTU_CAUTION_ICON} style={{ height: 20, width: 20 }} />
            <Text style={{ fontFamily: FONTS.FONT_MEDIUM, fontSize: 20, color: '#4A4A4A', marginLeft: 8, marginRight: 8, }}>सावधानी</Text>
            <Image source={IMAGES.VASTU_CAUTION_ICON} style={{ height: 20, width: 20 }} />
          </View>

          <View style={{ marginHorizontal: 23 }}>
            <Text style={{ fontFamily: FONTS.FONT_REGULAR, fontSize: 18, color: '#4A4A4A', marginLeft: 10, marginRight: 10, marginTop: 16, marginBottom: 20 }}>
              इन वास्तु सिद्धांतों को नजरअंदाज करने से रेड ज़ोन ऊर्जा का नकारात्मक प्रभाव बढ़ सकता है, जिससे एक चुनौतीपूर्ण और संभावित रूप से हानिकारक रहने का वातावरण बन सकता है। बिस्तर और फर्नीचर के उचित स्थान को सुनिश्चित करने, शयन कक्ष में सामंजस्यपूर्ण तत्वों को शामिल करने और अंततः एक स्वस्थ और प्रेमपूर्ण रिश्ते को बढ़ावा देने के लिए अधिक शांतिपूर्ण और सहायक वातावरण बनाने के लिए वास्तु विशेषज्ञ से परामर्श करना महत्वपूर्ण है

            </Text>
          </View>

        </View>

        <View style={{ backgroundColor: '#F4F4F4', paddingVertical: 14, marginTop: 22 }}>
          <Text style={{ marginLeft: 23, fontFamily: FONTS.FONT_REGULAR, fontSize: 16, color: '#4A4A4A', lineHeight: 20 }}>Recommended Consultants</Text>
        </View>

        <View style={{ marginBottom: 30, marginTop: 20, }}>

          <FlatList
            data={recomendedConsultant}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ marginLeft: 0 }}
            renderItem={({ item, index }) => {
              // showLog("dcdmnbj",userMembership)
              const priceData = getFinalPrice({
                userSeedInfo: userSeedInfo,
                actualPrice: item?.price?.default || item?.price,
                offer: item?.offer
              })
              const { isOffer, price, newPrice, text: OfferText } = priceData || { isOffer: false, price: 0, newPrice: 0, text: null }
              return (


                <TouchableOpacity
                  style={{
                    position: 'relative',
                    marginLeft: index === 0 ? 24 : 12,
                    marginRight:
                      index === recomendedConsultant?.length - 1
                        ? 20
                        : 0,
                    borderRadius: 16,
                    borderWidth: 0.5,
                    borderColor: 'rgba(242, 84, 84, 0.5)',
                    backgroundColor: '#fff',
                    marginBottom: 16,
                    ...Platform.select({
                      ios: {
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.15,
                        shadowRadius: 10,
                      },
                      android: {
                        elevation: 8,
                        shadowColor: '#000',
                      },
                    }),
                  }}
                  onPress={() => {
                    navigation.navigate(_appScreens.consultantDetailPage, { id: item?._id })
                  }}>
                  <ImageBackground
                    source={{ uri: item?.profileImage }}
                    style={[
                      { height: 160, width: 145 }
                    ]}
                    imageStyle={{ borderRadius: 12 }}
                    resizeMode="cover">
                    <View
                      style={{
                        flexDirection: 'column',
                        justifyContent: 'center',
                        backgroundColor: COLORS.WHITE,
                        height: 50,
                        width: 145,
                        borderBottomLeftRadius: 12,
                        borderBottomRightRadius: 12,
                        position: 'absolute',
                        bottom: 0.2
                      }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                        <Text
                          numberOfLines={1}
                          style={{
                            fontFamily: FONTS.FONT_REGULAR,
                            fontWeight: '500',
                            fontSize: 12,
                            color: COLORS.BLACK,
                            textAlign: 'center',
                            maxWidth: '80%',
                          }}>
                          {item?.name}
                        </Text>
                      </View>

                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>

                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 4,
                          }}>
                          <FinalPriceText
                            isOffer={isOffer}
                            price={price}
                            newPrice={newPrice}
                          />
                        </View>
                      </View>
                    </View>
                  </ImageBackground>
                </TouchableOpacity>
              )
            }}

            showsVerticalScrollIndicator={false}
          />

        </View>

      </ScrollView>
      <MainButton
        title={'Check other rooms'}
        containerStyle={{ marginHorizontal: 24, marginBottom: 12, marginTop: 10, borderRadius: 24, paddingVertical: 9 }}
        onPress={() => { navigation.navigate(_appScreens.vastuMainScreen, { screen: "MyReport" }) }}
        textStyle={{}}
        disabled={false}
      />

    </CustomHeader>
  )
}

const styles = StyleSheet.create({

  box: {
    // width: 100,
    // height: 100,
    // backgroundColor: '#FFFFFf',

    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.25)',
        shadowOffset: { width: -0.75, height: 0.75 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
      },
      android: {
        elevation: 5,
      },
    }),
  }
})


export default MyReport