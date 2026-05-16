import React, {useState} from 'react';
import {ScrollView, StyleSheet, Text} from 'react-native';
import Header from '../../components/Header';
import {_get} from '../../constants/Networking';
import {calculateHeight, calculateWidth} from '../../constants/Dimensions';
import Button from '../../components/Button';
import {AddSkillModal} from '../../components/AddSkillModal';
import {useSelector} from 'react-redux';
import FONTS from '../../constants/Fonts';
import { useAnalytics } from '../../hooks/useAnalytics';

const AboutUs = () => {
  const {logEvent} = useAnalytics('AboutUs');

  const user = useSelector((state) => state.user.user);
  const [modalVisible, setModalVisible] = useState(false);

  const handleModal = () => {
    setModalVisible(!modalVisible);
  };

  return (
    <Header heading="Bio" elevation backType="home">
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={{color: '#4A4A4A', fontFamily: FONTS.FONT_REGULAR}}>
          {user.bio}
        </Text>
      </ScrollView>
      <Button
        value="Update"
        textColor="#FFF"
        containerStyle={{backgroundColor: '#CD2F38'}}
        onPress={handleModal}
      />
      {modalVisible && (
        <AddSkillModal
          heading="About"
          information="You can't update directly here. To update this section, you must contact our support team."
          handleModal={handleModal}
        />
      )}
    </Header>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginHorizontal: calculateWidth(4),
    marginTop: calculateHeight(2),
  },
});

export default AboutUs;
