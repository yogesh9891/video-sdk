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
  StatusBar,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts';
import { checkAndUncheck, getRemedyTask, getTask, getTaskDetails } from './RemedyScreenAPI';
import { mantra } from '../../utils/static-data/mantra';
import { useIsFocused } from '@react-navigation/native';
import IMAGES from '../../constants/Images';
import { handlePress } from '../HomeScreen/home';
import { _appScreens } from '../_names';
import { navigate } from '../_index';
import CommonHeader from '../../components/commonHeader';
const limit = 10;

export default GeneralRemedies = ({ navigation }) => {
  const [taskList, setTaskList] = useState([]);
  const [taskListTotal, setTaskListTotal] = useState(0);
  const [page1, setPage1] = useState(1);
  const isFoccused = useIsFocused();
  const pageViewerRef = useRef(null);
  const getList = () => {
    getTask({ limit: limit, page: page1 })
      .then(item => {
        if (item?.success) {
          if (Array.isArray(taskList) && taskList.length > 0 && page1 > 1) {
            setTaskListTotal(item?.result?.total);
            setTaskList(it => [...it, ...item?.result?.list]);
          } else {
            setTaskListTotal(item?.result?.total);
            setTaskList(item?.result?.list);
          }
        } else if (item?.code == 404 && !isSigningOut) {
          signOut({ navigation });
          setIsSigningOut(true);
          return;
        }
      })
      .catch(error => {
        showLog(error);
      });
  };

 
  useEffect(() => {
    if(isFoccused){
      getList();
    }
  }, [isFoccused]);
  return (
    <View style={styles.mainConatiner}>
      <CommonHeader navigation={navigation} title="General Remedies" shouldGoBack={true} />
        <FlatList
          data={mantra}
          numColumns={2}
          contentContainerStyle={{ paddingHorizontal: 8, gap: 12 }}
          columnWrapperStyle={{ gap: 12 }}
          ListHeaderComponent={() => {
            return <Text style={{ fontSize: 18, fontWeight: '500', marginTop: 12, color: '#000', marginBottom: 10 }}></Text>
          }}
          renderItem={({ item }) => {
            return (
              <TouchableOpacity
                onPress={() => {
                  navigation.navigate(_appScreens.generalRemedyDescription, { data: item });
                }}
                style={{
                  flex: 1,
                  borderRadius: 12,
                  overflow: 'hidden',
                  marginBottom: 12,
                  backgroundColor: '#fff',
                  elevation: 2,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                }}
              >
                <View style={{ padding: 4 }}>
                  <Image
                    source={{ uri: item.banner }}
                    style={{ width: '100%', height: 100, borderRadius: 8 }}
                  />
                  <Text
                    numberOfLines={2}
                    style={{
                      color: '#000',
                      fontSize: 16,
                      fontWeight: 'bold',
                      marginTop: 4,
                      marginLeft: 4
                    }}>
                    {item.label}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={{
                      color: '#000',
                      fontSize: 12,
                      opacity: 0.8,
                      marginLeft: 4,
                      marginBottom: 4
                    }}>
                    {item.description}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      
    </View>
  )
}

const styles = StyleSheet.create({
  mainConatiner: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
    paddingBottom: 16
  },
});
