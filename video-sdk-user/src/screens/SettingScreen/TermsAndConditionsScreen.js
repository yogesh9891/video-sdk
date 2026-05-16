import { useWindowDimensions, ScrollView } from 'react-native'
import React, { useEffect, useState } from 'react'
import COLORS from '../../constants/Colors'
import FONTS from '../../constants/Fonts'
import { termsAndConditions } from './SettingScreenApi'
import { showLog } from '../../utils/functions/commons'
import RenderHtml from 'react-native-render-html';
import { useAnalytics } from '../../hooks/useAnalytics'
import CommonHeader from '../../components/commonHeader'

const TermsAndConditionsScreen = ({ navigation }) => {
  const { logEvent } = useAnalytics("TermAndCondition");

  const { width } = useWindowDimensions();

  useEffect(() => {
    terms();
  }, [])

  const [result, setResult] = useState('');
  const terms = () => {
    showLog("fkjnde")
    termsAndConditions().then(item => {
      showLog("ewjhbfjweh", item)
      if (item?.success) {
        setResult(item?.result?.description)
      }
    }).catch(err => {
      showLog(err);
    })
  }



  return (
    <>
      <CommonHeader navigation={navigation} title="Terms and Conditions" shouldGoBack={true} />

      <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: 24, marginBottom: 20 }}>

        <RenderHtml
          baseStyle={{
            color: COLORS.BLACK,
            fontFamily: FONTS.FONT_REGULAR,
          }}
          contentWidth={width}
          source={{ html: result }}

        />
      </ScrollView>


    </>
  )
}

export default TermsAndConditionsScreen