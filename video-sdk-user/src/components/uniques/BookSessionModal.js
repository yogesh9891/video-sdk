import { View, Text, TouchableOpacity, Image, Dimensions, Modal } from 'react-native';
import React from 'react';
import RBSheet from 'react-native-raw-bottom-sheet';
import { AvailableSessions } from '../../screens/PopularConsultant/ConsultantDetailPage';
import MainButton from '../ButtonComponent/MainButton';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import COLORS from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';

const { height } = Dimensions.get('window');

const BookSessionModal = ({
  BookSessionModalVisible,
  slotStart,
  selectedDuration,
  setSelectedDuration,
  setSelectedTime,
  selectedTime,
  setBookSessionModalVisible,
  state,
  onBookSession,
  loading,
  bookedSession = []
}) => {
console.log("State",state?.consultant?.price)
  return <Modal
    visible={BookSessionModalVisible}
    transparent={true}
    animationType="fade"
    onRequestClose={() => setBookSessionModalVisible(false)}
  >
    <View
      style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: "center", alignItems: "center" }}>
      <View
        style={{
          backgroundColor: 'white',
          borderRadius: 20,
          paddingTop: 20,
          paddingBottom: 30,
          width: '90%',
          height: height * 0.8, // Exactly 80% of screen height
        }}>
        {/* Header with close button */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 20,
            position: 'relative'
          }}>
          <TouchableOpacity
            style={{
              position: 'absolute',
              left: 24,
              padding: 5,
            }}
            onPress={() => setBookSessionModalVisible(false)}
          >
            <Image
              source={IMAGES.CLOSE_ICON}
              style={{
                width: 20,
                height: 20,
              }}
            />
          </TouchableOpacity>

          <Text style={{
            fontSize: 20,
            fontFamily: FONTS.FONT_REGULAR,
            color: COLORS.BLACK,
            fontWeight: '500',
            textAlign: 'center'
          }}>
            Fixed Session
          </Text>
        </View>

        {/* Minutes Options */}
        <AvailableSessions
          slotStart={slotStart}
          selectedDuration={selectedDuration}
          setSelectedDuration={setSelectedDuration}
          setSelectedTime={setSelectedTime}
          selectedTime={selectedTime}
          bookedSession={bookedSession}
        />
        <View
          style={{
            marginHorizontal: 24,
            marginBottom: 10,
            marginTop: 10,
            borderRadius: 8,
            paddingVertical: 8,
            paddingHorizontal: 14,
            minHeight: 40,
          }}
        >
          {(() => {
            const originalPrice = state?.consultant?.price?.default * selectedDuration;
            let discount = 0;
            if (selectedDuration === 15) {
              discount = 0.20;
            } else if (selectedDuration === 30) {
              discount = 0.15;
            } else if (selectedDuration === 60) {
              discount = 0.10;
            }
            const discountedPrice = (originalPrice * (1 - discount)).toFixed(2);
            return (
              <>
                <Text style={{ fontSize: 12, color: '#A0A0A0', marginRight: 8, marginBottom: 10 }}>
                  <Text style={{ fontWeight: 'bold' }}>NOTE: </Text>
                  <Text style={{ fontSize: 12, color: '#A0A0A0', fontWeight: '400' }}>
                    {' '} {Math.ceil(discountedPrice)} coins will be deducted on session book. if this session doesn't get booked, the amount will be refunded.
                  </Text>
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                  <Text
                    style={{
                      fontSize: 14,
                      color: '#A0A0A0',
                      textDecorationLine: 'line-through',
                      marginRight: 8,
                    }}
                  >
                    {Math.ceil(originalPrice)}
                  </Text>
                  <Text
                    style={{
                      fontSize: 15,
                      color: COLORS.BG_ONLINE_OFFLINES[2],
                      fontWeight: '700',
                      marginRight: 8,
                    }}
                  >
                    {Math.ceil(discountedPrice)} Coins
                  </Text>
                  {discount > 0 && (
                    <View
                      style={{
                        backgroundColor: '#FFEAEA',
                        borderRadius: 12,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        marginLeft: 2,
                        alignSelf: 'center',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          color: '#C92F38',
                          fontWeight: '700',
                        }}
                      >
                        {discount * 100}% Off
                      </Text>
                    </View>
                  )}
                </View>
              </>
            );
          })()}
        </View>
        <MainButton
          title="Book Session"
          disabled={selectedTime === null || loading}
          onPress={onBookSession}
          containerStyle={{
            backgroundColor: COLORS.BG_ONLINE_OFFLINES[2],
            paddingVertical: 10,
            borderRadius: 60,
            marginHorizontal: 24,
          }}
        />
      </View>
    </View>
  </Modal>
};

export default BookSessionModal;
