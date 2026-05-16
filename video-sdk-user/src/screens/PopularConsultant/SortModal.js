import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableWithoutFeedback,
  TouchableOpacity,
  Image,
} from 'react-native';
import React from 'react';
import IMAGES from '../../constants/Images';
import FONTS from '../../constants/Fonts';
import {responsiveWidth} from 'react-native-responsive-dimensions';
import COLORS from '../../constants/Colors';
import { showLog } from '../../util/Utility';

const SortModal = ({setmodalcall, modalcall, selected, setSelected,onPress}) => {
  const data = [
    {id: 1, title: 'Most helpful',key:"mostHelpful"},
    {id: 2, title: 'Most recent', key:"mostRecent"},
  ];
  const toggleSelection = itemId => {
    // Only one filter can be selected at a time - replace current selection
    if (selected.includes(itemId?.id)) {
      // If clicking the same item, keep it selected (don't deselect)
      return;
    } else {
      // Replace selection with the new one
      setSelected([itemId?.id,itemId]);
    }
  };
  return (
    <Modal animationType="slide" transparent={true} visible={modalcall}>
      <TouchableWithoutFeedback
        onPress={() => {
          setmodalcall(false);
        }}>
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            backgroundColor: '#4A4A4A30',
          }}>
          <TouchableWithoutFeedback>

          <View style={styles.modalView}>
            <View
              style={{
                alignItems: 'center',
                justifyContent: 'space-between',
                flexDirection: 'row',
                marginHorizontal: 24,
              }}>
              <View />
              <Text
                style={{
                  color: '#4A4A4A',
                  fontFamily: FONTS.FONT_MEDIUM,
                  fontSize: 16,
                  marginTop: 20,
                  marginLeft: responsiveWidth(4),
                }}>
                Sort reviews by
              </Text>
              <TouchableOpacity
                style={{marginTop: 22}}
                onPress={() => {
                  setmodalcall(false);
                }}>
                <Image
                  source={IMAGES.CLOSE_ICON}
                  style={{width: 19, height: 19}}
                />
              </TouchableOpacity>
            </View>

            <View
              style={{
                height: 1,
                backgroundColor: '#4A4A4A80',
                marginTop: 15,
              }}
            />
            {data.map((item, index) => {
              return (
                <TouchableOpacity
                  onPress={() => toggleSelection(item)}
                  style={styles.promotionalView}>
                  <View style={styles.promotionalSelectedView}>
                    {selected.includes(item?.id) && (
                      <Image
                        resizeMode="contain"
                        source={IMAGES.TICK_ICON}
                        style={{height: 11, width: 11}}
                      />
                    )}
                  </View>
                  <Text style={styles.promotionalText}>{item?.title}</Text>
                </TouchableOpacity>
              );
            })}

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 20,
                marginHorizontal: 23,
                justifyContent: 'space-evenly',
              }}>
              <View
                style={{
                  flexDirection: 'column',
                  alignItems: 'center',
                  marginRight: 20,
                }}>
                <TouchableOpacity
                  style={{
                    backgroundColor: '#D9D9D9',
                    height: 40,
                    width: 130,
                    marginTop: 8,
                    borderRadius: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 30,
                  }}
                  onPress={() => {
                    setmodalcall(false);
                  }}>
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      color: COLORS.GRAY_29,
                      fontSize: 16,
                    }}>
                    Cancel
                  </Text>
                </TouchableOpacity>
              </View>

              <View
                style={{
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <TouchableOpacity onPress={()=>{
                  onPress()
                  setmodalcall(false)
                  }}
                  style={{
                    backgroundColor: '#C92F38',
                    height: 40,
                    width: 130,
                    marginTop: 8,
                    borderRadius: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 30,
                  }}>
                  <Text
                    style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      color: '#FFF',
                      fontSize: 16,
                    }}>
                    Apply
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
          </TouchableWithoutFeedback>

        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default SortModal;

const styles = StyleSheet.create({
  modalView: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    // height: 250,
    marginHorizontal: 14,
  },
  promotionalView: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    marginLeft: 22,
  },
  promotionalText: {
    flex: 1,
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 16,
    color: COLORS.GRAY_29,
    marginLeft: 7,
  },
  promotionalSelectedView: {
    height: 20,
    width: 20,
    borderWidth: 0.6,
    borderRadius: 3,
    borderColor: COLORS.TUNDORA,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
