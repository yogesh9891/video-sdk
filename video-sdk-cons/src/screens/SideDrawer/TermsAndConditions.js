import React, {useEffect, useState} from 'react';
import {ScrollView, View} from 'react-native';
import Header from '../../components/Header';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import ErrorToast from '../../components/ErrorToast';
import RenderHtml from 'react-native-render-html';
import {calculateWidth} from '../../constants/Dimensions';
import {useRoute} from '@react-navigation/native';
import { useAnalytics } from '../../hooks/useAnalytics';
import { API_URL } from '../../utils/constants';
import { _get, ENDPOINTS } from '../../constants/Networking';

const TnCContainer = () => {
  const route = useRoute();
  const [data, setData] = useState('');
  useEffect(() => {
    fetchData();
  }, []);
  const {logEvent} = useAnalytics('TnCContainer');

  const fetchData = async () => {
    const suffix = route.params?.type == 'privacy' ? 3 : 2;
    const url = API_URL + ENDPOINTS.mainStack.cms + '?type=' + suffix;
    try {
      const response = await _get(url);
      response.code == 200 && setData({html: response.result.description});
    } catch (error) {
      ErrorToast(error);
    }
  };

  return (
    <Header
      heading={
        route.params?.type == 'privacy'
          ? 'Privacy Policy'
          : 'Terms & Conditions'
      }
      elevation>
      <ScrollView style={{flex: 1}}>
        <View
          style={{
            marginHorizontal: responsiveWidth(5),
            marginTop: responsiveHeight(2),
          }}>
          <RenderHtml contentWidth={calculateWidth(100)} source={data} />
        </View>
      </ScrollView>
    </Header>
  );
};

export default TnCContainer;
