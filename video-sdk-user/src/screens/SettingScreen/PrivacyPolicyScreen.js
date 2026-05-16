import { useWindowDimensions, ScrollView } from 'react-native'
import React, { useState, useEffect } from 'react'
import COLORS from '../../constants/Colors'
import RenderHtml from 'react-native-render-html';
import { showLog } from '../../utils/functions/commons';
import { privacyPolicy } from './SettingScreenApi';
import { useAnalytics } from '../../hooks/useAnalytics';
import CommonHeader from '../../components/commonHeader';
import FONTS from '../../constants/Fonts';



const PrivacyPolicyScreen = ({ navigation }) => {
  const { logEvent } = useAnalytics("Privacy_Policy_Screen");

  const [result, setResult] = useState('');
  const { width } = useWindowDimensions();

  useEffect(() => {
    policy();

  }, [])

  const policy = () => {
    showLog("fkjnde")
    privacyPolicy().then(item => {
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
      <CommonHeader navigation={navigation} title="Privacy Policy" shouldGoBack={true} />

      <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: 24, marginBottom: 20 }}>
        <RenderHtml
          baseStyle={{
            color: COLORS.BLACK,
            fontFamily: FONTS.FONT_REGULAR
          }}
          contentWidth={width}
          source={{ html: result }}

        />
      </ScrollView>
    </>

  )
}

export default PrivacyPolicyScreen