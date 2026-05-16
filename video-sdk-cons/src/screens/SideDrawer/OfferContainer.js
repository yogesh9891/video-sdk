import React, { useEffect, useRef, useState } from 'react';
import Header from '../../components/Header';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import FONTS from '../../constants/Fonts';
import { calculateHeight, calculateWidth } from '../../constants/Dimensions';
import ToggleSwitch from 'toggle-switch-react-native';
import ErrorToast from '../../components/ErrorToast';
import { useAnalytics } from '../../hooks/useAnalytics';
import SimpleWrapper from '../../components/simple-wrapper';
import { _get, _patch, ENDPOINTS } from '../../constants/Networking';
import { API_URL } from '../../utils/constants';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'react-native';
import Toast from 'react-native-toast-message';
import { showToast } from '../../utils/functions/commons';
import useStateStorage from '../../hooks/useStateStorage';

const OfferContainer = () => {
  const { logEvent } = useAnalytics('OfferContainer');

  const paginationRef = useRef({ page: 1, nextPage: false });
  const PAGINATION = paginationRef.current;

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const isFocused = useIsFocused();

  const fetchOffers = async (page) => {
    PAGINATION.page == 1 && setLoading(true);
    const url =
      API_URL +
      ENDPOINTS.mainStack.fetchOffers +
      '?couponType=OFFERS&page=' +
      page;
    try {
      const response = await _get(url);
      if (response.code == 200) {
        PAGINATION.nextPage = Math.ceil(response.result.total / 10) > PAGINATION.page;
        const list = response.result.list.map((element) => {
          return {
            id: element._id,
            title: element.title,
            discount: element.couponDiscount,
            active: element?.offerIsActive,
            price: response.result.price,
            adminCommission: response.result.adminCommission,
            userType: element?.userType,
          };
        });
        page == 1 ? setData(list) : setData(data.concat(list));
      }
    } catch (error) {
      ErrorToast(error);
    }
    setLoading(false);
  };

  const onEndReached = () => {
    if (!loading && PAGINATION.nextPage) {
      PAGINATION.page = PAGINATION.page + 1;
      fetchOffers(PAGINATION.page);
    }
  };
  useEffect(() => {
    // Reset pagination when screen is focused
    PAGINATION.page = 1;
    PAGINATION.nextPage = false;
    fetchOffers(1);
  }, [isFocused]);
  return (
    <SimpleWrapper hideElevation={false} title="Offers" backType="home">
      {loading ? (
        <ActivityIndicator
          animating
          color="#CD2F38"
          style={{ top: calculateHeight(45) }}
        />
      ) : data.length == 0 ? (
        <Text style={styles.emptyComponent}>No Data Found</Text>
      ) : (
        <FlatList
          data={data}
          style={{ marginVertical: calculateHeight(2) }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Image
              source={{ uri: 'https://firebasestorage.googleapis.com/v0/b/occult-science-vedicmeet.appspot.com/o/apps%2Fassests%2Fspecial_offer.png?alt=media' }}
              style={{
                width: '100%',
                height: 180,
                resizeMode: 'contain',
                marginBottom: 60
              }}
            />
          }
          renderItem={element => (
            <OfferCard key={element.index} item={element.item} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: calculateHeight(4) }} />}
          onEndReachedThreshold={0.5}
          onEndReached={onEndReached}
        />
      )}
    </SimpleWrapper>
  );
};

const OfferCard = ({
  item,
}) => {
  const [toggle, setToggle] = useState(item.active);
  
  // Use useStateStorage to track the last toggle time for all offers (global cooldown)
  const [lastToggleTime, setLastToggleTime] = useStateStorage(0, 'offer_toggle_global');

  // Helper function to format remaining time
  const formatRemainingTime = (remainingMs) => {
    const remainingMinutes = Math.floor(remainingMs / (60 * 1000));
    const remainingSeconds = Math.floor((remainingMs % (60 * 1000)) / 1000);
    
    if (remainingMinutes > 0) {
      return `${remainingMinutes} minutes${remainingSeconds > 0 ? ` and ${remainingSeconds} seconds` : ''}`;
    }
    return `${remainingSeconds} seconds`;
  };

  const handleToggle = async () => {
    const currentTime = Date.now();
    const oneHourInMs = 60 * 60 * 1000; // 1 hour in milliseconds
    
    // Only apply cooldown when deactivating (turning OFF) an offer
    if (toggle && lastToggleTime > 0 && (currentTime - lastToggleTime) < oneHourInMs) {
      const remainingTime = oneHourInMs - (currentTime - lastToggleTime);
      const timeMessage = formatRemainingTime(remainingTime);
      showToast(`Offer can be deactivated after ${timeMessage}`);
      return;
    }

    const url = API_URL + ENDPOINTS.mainStack.activateOffer + '/' + item.id;
    const _payload = {
      isActive: !toggle,
    };
    try {
      const response = await _patch(url, _payload);
      if (response?.code == 200) {
        setToggle(toggle => !toggle);
        // Only store timestamp when deactivating (turning OFF) an offer
        if (toggle) { // If it was ON and now turning OFF
          setLastToggleTime(currentTime);
        }
        showToast(response?.message)
      } else if (response?.code == 400) {
        showToast(response?.message)
      }
    } catch (error) {
      ErrorToast(error);
    }
  };
  // console.log("djwsbgjw",item)
  // console.log(item.price - ((item.price / 100) * item.discount))
  const customPays = item.price.default - ((item.price.default / 100) * item.discount);
  const adminShare = (customPays / 100) * item.adminCommission;
  const myShare = customPays - adminShare;
  // console.log("Itttteeeeemmmm", item)
  return (
    <View style={cardStyles.container}>
      {[
        { key: 'Offer Name', value: item?.title },
        { key: 'User Type', value: `${item?.userType}` },
        { key: 'India', value: `My Share: ₹${myShare} | VM Share: ₹${adminShare}` },
        { key: 'Offer Discount', value: `${item?.discount}%` },
        { key: 'Customer Pays', value: `₹${customPays}` },

      ].map((element, index) => (
        <Text key={`${item.id}-${index}`} style={cardStyles.text}>
          {element?.key}
          <Text style={{ fontFamily: FONTS.FONT_REGULAR }}>
            : {element?.value}
          </Text>
        </Text>
      ))}
      <View style={[cardStyles.divider, { marginTop: calculateHeight(1) }]} />
      <View style={cardStyles.activationContainer}>
        <Text style={cardStyles.activationText}>Activation</Text>
        <ToggleSwitch
          isOn={toggle}
          onColor="#5BC236"
          useNativeDriver
          thumbOffStyle={cardStyles.toggleThumb}
          thumbOnStyle={cardStyles.toggleThumb}
          onToggle={handleToggle}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  emptyComponent: {
    color: '#000',
    fontFamily: FONTS.FONT_BOLD,
    fontSize: 20,
    alignSelf: 'center',
    marginTop: calculateHeight(Platform.OS == 'android' ? 45 : 40),
  },
  video: {
    width: calculateWidth(100),
    height: calculateHeight(20),
  },
});

const cardStyles = StyleSheet.create({
  container: {
    borderWidth: 0.3,
    elevation: 1,
    backgroundColor: '#fff',
    marginHorizontal: calculateWidth(5),
    borderRadius: 15,
    padding: calculateHeight(1)
  },
  text: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_MEDIUM,
    fontSize: 15,
    marginHorizontal: calculateWidth(3),
  },
  divider: {
    borderBottomWidth: 1,
    borderColor: '#4A4A4A',
  },
  activationContainer: {
    width: '100%',
    backgroundColor: '#F9F9F9',
    borderBottomLeftRadius: 9,
    borderBottomRightRadius: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: calculateHeight(1.5),
    paddingHorizontal: calculateWidth(5),
    marginVertical: calculateHeight(0.01),
  },
  activationText: {
    color: '#4A4A4A',
    fontFamily: FONTS.FONT_REGULAR,
  },
  toggleThumb: {
    width: calculateWidth(5),
    height: calculateHeight(2.5),
    borderRadius: 100,
  },
});

export default OfferContainer; 