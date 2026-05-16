import React, {useEffect, useState} from 'react';
import { ENDPOINTS, _get, _put} from '../../../constants/Networking';
import ErrorToast from '../../../components/ErrorToast';
import {useNavigation, useRoute} from '@react-navigation/native';
import Header from '../../../components/Header';
import WarningCard from '../../../components/WarningCard';
import Button from '../../../components/Button';
import {ActivityIndicator, Platform, View} from 'react-native';
import {calculateHeight} from '../../../constants/Dimensions';
import { useAnalytics } from '../../../hooks/useAnalytics';
import { API_URL } from '../../../utils/constants';
import { showToast } from '../../../utils/functions/commons';

const WarningDetailContainer = () => {
  const {logEvent} = useAnalytics('WarningDetailContainer');

  const navigation = useNavigation();
  const {
    item,
    animation,
  } = useRoute().params;
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    setLoading(true);
    fetchData();
  }, []);
  const fetchData = async () => {
    const url = API_URL + ENDPOINTS.mainStack.fetchWarningDetails + item.id;
    try {
      const response = await _get(url);
      if (response.code == 200) item.message = response.result.warning;
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };

  const handleAcknowledge = async () => {
    const url = API_URL + ENDPOINTS.mainStack.acknowledgeWarning;
    const _payload = {
      warningId: item.id,
    };
    try {
      const response = await _put(url, _payload);
      if (response.code == 200) {
        animation;
        showToast(response.message);
        navigation.goBack();
      }
    } catch (error) {
      ErrorToast(error);
    }
  };
  return (
    <Header heading="Warnings" elevation backType="home">
      {loading ? (
        <ActivityIndicator
          animating
          color="#CD2F38"
          style={{top: calculateHeight(45)}}
        />
      ) : (
        <>
          <View style={{flex: 1}}>
            <WarningCard item={item} whiteBackground />
          </View>
          {item.status != 'Acknowledged' && (
            <Button
              value="Acknowledge"
              textColor="#fff"
              onPress={handleAcknowledge}
              containerStyle={{
                bottom: Platform.OS == 'ios' ? calculateHeight(1) : undefined,
              }}
            />
          )}
        </>
      )}
    </Header>
  );
};

export default WarningDetailContainer;
