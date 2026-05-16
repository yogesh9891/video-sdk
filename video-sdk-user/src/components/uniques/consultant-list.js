import { View, Text, FlatList, StyleSheet, TouchableOpacity, Image, Dimensions, ImageBackground } from 'react-native'
import React, { useEffect, useState } from 'react'
import controller from '../../utils/controller/_index'
import FONTS from '../../constants/Fonts';
import COLORS from '../../constants/Colors';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.7;

export default function ConsultantList({ onConsultantPress }) {
  const [list, setList] = useState([]);

  useEffect(() => {
    (async () => {
      const { success, data, message } = await controller.commons.consultantList();
      if (success) {
        setList(data.list);
      } else {
        setList([]);
      }
    })()
  }, []);

  const renderConsultantCard = ({ item }) => (

    <TouchableOpacity
      style={{
        marginLeft: 12,
        marginRight: 0,
        borderRadius: 16,
        borderWidth: 0.5,
        borderColor: 'rgba(242, 84, 84, 0.5)',
        overflow: 'hidden',
        backgroundColor: '#fff',
        ...Platform.select({
          ios: {
            shadowColor: '#000',
            shadowOffset: { width: 10, height: 12 },
            shadowOpacity: 1,
            shadowRadius: 12,
          },
          android: {
            elevation: 10,
          },
        }),
      }}
      onPress={() => onConsultantPress(item)}>
      <ImageBackground
        source={{ uri: item?.profileImage }}
        style={{ height: 160, width: 145 }}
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
            bottom: 0.2,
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
              {item.accountName}
            </Text>

          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}>

          </View>
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );

  return (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      data={list}
      renderItem={renderConsultantCard}
      keyExtractor={item => item._id}
      snapToInterval={CARD_WIDTH + 16}
      decelerationRate="fast"
      snapToAlignment="center"
    />
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f5f5f5',
  },
  listContainer: {
    paddingHorizontal: 8,
    paddingVertical: 16,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: 'white',
    borderRadius: 16,
    marginHorizontal: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  cardContent: {
    flexDirection: 'column',
    padding: 16,
  },
  leftSection: {
    marginRight: 16,
  },
  imageContainer: {
    position: 'relative',
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f0f0f0',
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: 'white',
  },
  rightSection: {
    flex: 1,
    justifyContent: 'space-between',
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  location: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
  },
  priceContainer: {
    marginBottom: 12,
  },
  priceLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2196F3',
  },
  perMin: {
    fontSize: 12,
    color: '#666',
    fontWeight: '400',
  },
  sessionTypes: {
    flexDirection: 'row',
    gap: 8,
  },
  sessionBadge: {
    backgroundColor: '#f0f0f0',
    padding: 6,
    borderRadius: 8,
    minWidth: 32,
    alignItems: 'center',
  },
  sessionText: {
    fontSize: 16,
  },
  consultNow: {
    backgroundColor: '#B22222',
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 2,
    color: '#fff',
    paddingVertical: 12,
    textAlign: 'center',
    margin: 8,
    borderRadius: 12
  }
});