import {
    FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React, {useEffect} from 'react';
import {
  getCommunitySavedMessage,
  saveMessage,
} from '../DrawerScreens/CustomerSupport/customerSupportAPI';
import {showLog, showToast} from '../../util/Utility';
import CustomHeader from '../../components/customHeader';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts';
import IMAGES from '../../constants/Images';
import { useState } from 'react';
import { responsiveWidth } from 'react-native-responsive-dimensions';
import { useAnalytics } from '../../hooks/useAnalytics';
import NAVIGATION_KEYS from '../../navigation/NavigationKeys';

const SavedMessages = ({navigation, route}) => {
  const {logEvent} = useAnalytics("Saved_Message");

  const community = route?.params?.community;
  const users = route?.params?.community?.member;
  const [messages,setMessages]=useState([]);
  const [savedModal, setsavedModal] = useState(false);
  const [selected, setSelected] = useState('');
  useEffect(() => {
    getMessages();
  }, []);
  const getMessages = () => {
    getCommunitySavedMessage({communityId: community?._id})
      .then(it => {
        // showLog(it);
        if(it?.success){
            setMessages(it?.result);
        }else{
            showToast(it?.message)
        }
      })
      .catch(err => {
        showLog(err);
      });
  };
  const handleSaveMessage = id => {
    const data = {
      chatMessageId: id,
      isSaved: false,
    };
    // return
    saveMessage(data)
      .then(it => {
    showToast(it?.message);

        if (it?.success) {
            getMessages();

        }
        // showLog('Response::', it);
      })
      .catch(error => {
        showLog('Error::', error);
      });
  };
  const removeFormattedUsernames = text => {
    const regex = /@\[([^\]]+)\]\(([^)]+)\)/g; // Regular expression to match @[username](userID) pattern

    const replacedText = text?.replace(regex, (match, username, userId) => {
      return `@${userId}`;
    });

    return replacedText;
  };
  const replaceMentionsWithNames = (text, users) => {
    // console.log("sxvchbdshcbdshc",text,users)
    let temp = text;
    text = removeFormattedUsernames(text);
    const regex = /@(\w+)/g; // Regular expression to match @_id pattern
    let replacedText = text;
    let index = 0;
    // console.log("sxvchbdshcbdshc",replacedText)

    // Iterate over matches in the text
    const replacedTextParts = replacedText?.split(regex);
    replacedText = replacedTextParts?.map((part, i) => {
      if (i % 2 === 1) {
        const userId = part;
        const user = users?.find(u => u?.id === userId); // Find user by _id
        if (user) {
          // Wrap mention in Text component with bold styling
          return (
            <Text
              key={index++}
              style={{fontWeight: 'bold', color: COLORS.PRIMARY_COLOR}}>
              @{user?.name}
            </Text>
          );
        } else {
          // If user not found, keep original mention
          return (temp?.match(/@\[([^\]]+)\]\(([^)]+)\)/) || [])[1];
        }
      }
      return part;
    });

    return <Text>{replacedText}</Text>;
  };
  const renderMessage=({item,index})=>{
    return(
        
        <View style={{marginBottom:15,}}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
            }}>
            <Image
              source={
                item?.sender?.image
                  ? {uri: item?.sender?.image}
                  :
                IMAGES.PROFILE_IMAGE
              }
              style={{
                height: 30,
                width: 30,
                borderRadius: 15,
              }}
            />
            <Text
              style={{
                color: '#4a4a4a',
                fontSize: 13,
                fontFamily: 'FONT_MEDIUM',
                marginLeft: 3,
              }}>
              {item?.sender?.name || `Dear`}
            </Text>
          </View>
          <TouchableWithoutFeedback onLongPress={()=>{setsavedModal(true)
          setSelected(item?._id)}}>
          <View
            style={{
              borderWidth: 1,
              maxWidth: '70%',
              marginLeft: 10,
              marginTop: 5,
              paddingVertical: 5,
              paddingHorizontal: 15,
              borderRadius: 8,
              borderColor: '#4a4a4a80',
              minWidth: '40%',
              backgroundColor: '#FFF',
              alignSelf: 'flex-start',
              borderColor:selected === item?._id ?COLORS.PRIMARY_COLOR:'#4a4a4a80',
            }}>
            <Text
              style={{
                fontFamily: FONTS.FONT_REGULAR,
                color: '#4a4a4a',
                fontSize: 13,
              }}>
              {replaceMentionsWithNames(item?.message, users)}
            </Text>
          </View>
          </TouchableWithoutFeedback>
       
        </View>
     
    )
  }
  return (
    <CustomHeader
      commonHeading={'Saved Messages'}
      navigation={navigation}
      style={{backgroundColor: COLORS.WHITE}}
      rightSpace={true}>
      {
        messages.length>0?
        <FlatList
        contentContainerStyle={{flexGrow:1,marginHorizontal:20,marginTop:20}}
        data={messages}
        renderItem={renderMessage}
        showsVerticalScrollIndicator={false}
        keyExtractor={({item,index})=>item?._id}
      />
        :<Text style={{
                      fontFamily: FONTS.FONT_REGULAR,
                      color: COLORS.GRAY_29,
                      fontSize: 22,
                      fontFamily:FONTS.FONT_MEDIUM,
                      fontWeight:Platform.OS === 'ios'?'500':'normal',
                      marginTop:80,
                      alignSelf:'center'
                    }}>No saved messages</Text>
      }
      
      <Modal
              animationType="slide"
              transparent={true}
              visible={savedModal}>
              <TouchableWithoutFeedback
                onPress={() => {
                  setsavedModal(false);
                  setSelected('');
                }}>
                <View
                  style={{
                    alignItems: 'center',
                    justifyContent: 'center',
                    flex: 1,
                    backgroundColor: '#4A4A4A30',
                  }}>
                  <TouchableOpacity
                    style={styles.savedmodalStyle}
                    onPress={() => {
                      handleSaveMessage(selected);
                      setsavedModal(false);
                      setSelected('');
                    }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingVertical: 15,
                        paddingHorizontal: 25,
                      }}>
                      <Text
                        style={{
                          fontFamily: FONTS.FONT_REGULAR,
                          fontSize: 18,
                          color: '#4A4A4A',
                          // marginTop: 9,
                          marginRight: responsiveWidth(35),
                          // marginBottom: 9,
                        }}>
                        Unsaved
                      </Text>
                      <Image
                        source={IMAGES.SAVED_ICON}
                        style={{height: 18, width: 12}}
                        resizeMode="contain"
                      />
                    </View>
                  </TouchableOpacity>
                </View>
              </TouchableWithoutFeedback>
            </Modal>
    </CustomHeader>
  );
};

export default SavedMessages;

const styles = StyleSheet.create({
    savedmodalStyle: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    // height: Platform.OS === 'android' ? 42 : 46,
    // width: '46%',
    borderWidth: 0.8,
  },
});
