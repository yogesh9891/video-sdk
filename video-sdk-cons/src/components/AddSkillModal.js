import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import Modal from 'react-native-modal';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Button from './Button';
import {calculateHeight, calculateWidth} from '../constants/Dimensions';
import FONTS from '../constants/Fonts';

const modalButton = [
  {value: 'Cancel', textColor: '#000', backgroundColor: '#E2E2E2'},
  {value: 'Okay', textColor: '#fff', backgroundColor: '#C92F38'},
];

export const AddSkillModal = ({
  heading,
  information,
  handleModal,
  okayButton,
  noButton,
  opacity,
  okayButtonPress,
  rightButtonText,
  leftButtonText,
}) => {
  const modalMap = okayButton ? [modalButton[1]] : modalButton;
  return (
    <Modal
      isVisible
      onBackdropPress={handleModal}
      backdropOpacity={opacity}
      useNativeDriver
      useNativeDriverForBackdrop>
      <View style={modalStyles.container}>
        <View style={modalStyles.header}>
          <Text style={modalStyles.heading}>{heading}</Text>
          <MaterialCommunityIcons
            name="close"
            style={modalStyles.icon}
            onPress={handleModal}
          />
        </View>
        <View style={modalStyles.divider}></View>
        <Text style={modalStyles.information}>{information}</Text>
        <View style={modalStyles.buttonContainer}>
          {!noButton &&
            modalMap.map((element, index) => (
              <Button
                key={index}
                value={
                  rightButtonText && index == 1
                    ? rightButtonText
                    : leftButtonText
                    ? leftButtonText
                    : element.value
                }
                textColor={element.textColor}
                containerStyle={[
                  modalStyles.button,
                  {
                    backgroundColor: element.backgroundColor,
                  },
                ]}
                onPress={() =>
                  okayButtonPress && element.value == 'Okay'
                    ? okayButtonPress()
                    : handleModal()
                }
              />
            ))}
        </View>
      </View>
    </Modal>
  );
};

const modalStyles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    marginHorizontal: calculateWidth(5),
    borderRadius: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: calculateHeight(1),
    paddingBottom: calculateHeight(0.5),
  },
  heading: {
    flex: 1,
    color: '#000',
    fontFamily: FONTS.FONT_REGULAR,
    fontSize: 20,
    textAlign: 'center',
    marginLeft: calculateWidth(10),
  },
  icon: {
    color: '#000',
    fontSize: 25,
    marginRight: '2%',
  },
  divider: {
    borderBottomWidth: 0.5,
    marginBottom: calculateHeight(1.5),
  },
  information: {
    color: '#000',
    fontFamily: FONTS.FONT_REGULAR,
    paddingHorizontal: calculateWidth(5),
  },
  buttonContainer: {
    flexDirection: 'row',
    marginHorizontal: calculateWidth(3),
    marginTop: calculateHeight(2),
    marginBottom: calculateHeight(1),
  },
  button: {
    flex: 1,
    marginHorizontal: calculateWidth(2),
  },
});