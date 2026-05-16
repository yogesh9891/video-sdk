import {
    View,
    Text,
    StyleSheet,
    Image,
    TouchableOpacity,
    ScrollView,
    FlatList,
    Modal,
    TouchableWithoutFeedback,
  } from 'react-native';
  import React, {useEffect, useRef, useState} from 'react';
  import CustomHeader from '../../components/customHeader';
  import COLORS from '../../constants/Colors';
  import RenderHtml from 'react-native-render-html';
  import { useWindowDimensions } from 'react-native';

  export default  generalRemedyDescription = ({navigation, route}) => { 
    const { data } = route.params;
    const { width } = useWindowDimensions();
    
    return(
      <CustomHeader
      navigation={navigation}
      rightButton1={true}
      commonHeading={'General Remedies'}
      rightSpace={true}
      style={{backgroundColor:COLORS.WHITE}}
      >
       <ScrollView style={styles.container}>
        <Image 
          source={{uri: data?.banner}} 
          style={styles.bannerImage} 
          resizeMode="cover"
        />
        <View style={styles.contentContainer}>
          <Text style={styles.title}>{data?.label}</Text>
          <Text style={styles.description}>{data?.description}</Text>
          <View style={styles.htmlContainer}>
            <RenderHtml
              contentWidth={width}
              source={{ html: data?.content }}
              tagsStyles={{
                h2: { color: '#333', marginBottom: 10, fontSize: 18, fontWeight: 'bold' },
                p: { color: '#666', marginBottom: 10, fontSize: 16 },
                li: { color: '#666', fontSize: 16, marginBottom: 5 },
                ol: { marginBottom: 20 },
                ul: { marginBottom: 20 },
                div: { backgroundColor: '#f9f9f9', padding: 10, borderRadius: 8, marginVertical: 15 }
              }}
            />
          </View>
        </View>
       </ScrollView>
      </CustomHeader>
    )
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: COLORS.WHITE,
    },
    bannerImage: {
      width: '100%',
      height: 200,
    },
    contentContainer: {
      padding: 16,
    },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      color: COLORS.BLACK,
      marginBottom: 8,
    },
    description: {
      fontSize: 18,
      color: COLORS.GRAY,
      marginBottom: 16,
    },
    htmlContainer: {
      marginTop: 8,
    },
  });