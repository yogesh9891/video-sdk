import {
  FlatList,
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import React, {useEffect, useState} from 'react';
import COLORS from '../../constants/Colors';
import FONTS from '../../constants/Fonts';
import IMAGES from '../../constants/Images';
import {showLog} from '../../utils/functions/commons';
import MainButton from '../../components/ButtonComponent/MainButton';
import { useSelector } from 'react-redux';
import { useAnalytics } from '../../hooks/useAnalytics';
import CommonHeader from '../../components/commonHeader';

const FilterScreen = ({navigation,route}) => {
  const {logEvent} = useAnalytics("PopularConsultant_FilterScreen");

  const masterData=useSelector(item=>item?.userData?.masterData); 
  const [currentHead, setCurrentHead] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState([]);
  const filterData = [
    {id: 1, head: 'Sort by'},
    {id: 2, head: 'Problem'},
    {id: 3, head: 'Gender'},
    {id: 4, head: 'Expertise'},
    {id: 5, head: 'Language'},
  ];
  const [gender, setGender] = useState([]);
  const [language, setLanguage] = useState([]);
  const [skills, setSkills] = useState([]);
  const [expertise, setExpertise] = useState([]);
  let [popular, setPopular] = useState();
  let [experience, setExperience] = useState();
  let [price, setPrice] = useState();
  let [orders, setOrders] = useState();
  let [rating, setRating] = useState();
  const CONSULTS = route?.params?.fromScreen;


  const filterSubData = [
    {
      id: 1,
      title: 'Sort by',
      subHead: [
        {id: 1, title: '', subTitle: [{id: 1, title: 'Popular'}]},
        {
          id: 1,
          title: 'Experience',
          subTitle: [
            {id: 1, title: 'High to Low'},
            {id: 2, title: 'Low to High'},
          ],
        },
        {
          id: 2,
          title: 'Price',
          subTitle: [
            {id: 1, title: 'High to Low'},
            {id: 2, title: 'Low to High'},
          ],
        },
        {
          id: 3,
          title: 'Orders',
          subTitle: [
            {id: 1, title: 'High to Low'},
            {id: 2, title: 'Low to High'},
          ],
        },
        {
          id: 4,
          title: 'Rating',
          subTitle: [
            {id: 1, title: 'High to Low'},
            {id: 2, title: 'Low to High'},
          ],
        },
      ],
    },
    {
      id: 2,
      title: 'Problem',
      subHead: [
        { title: 'Depression', key: 'depression', id: 1, image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/depression', bgColor: '#6B5B95' },
        { title: 'Career', key: 'career', id: 2, image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/career', bgColor: '#55C1FF' },
        { title: 'Relationship', key: 'relationship', id: 3, image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/relationship', bgColor: '#FF6B8A' },
        { title: 'Marriage', key: 'marriage', id: 4, image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/marriage', bgColor: '#8B4513' },
        { title: 'Finance', key: 'finance', id: 5, image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/finance', bgColor: '#3CB371' },
        { title: 'Exam', key: 'exam', id: 6, image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/exam', bgColor: '#4B0082' },
        { title: 'Health', key: 'health', id: 7, image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/health', bgColor: '#20B2AA' },
        { title: 'Family', key: 'family', id: 8, image: 'https://vedic-meet.s3.ap-south-1.amazonaws.com/problem/family', bgColor: '#FFA07A' },
      ],
      // subHead: [
      //   // {id: 1, title: 'Face Reading'},
      //   // {id: 2, title: 'KP'},
      //   // {id: 3, title: 'Life Coach'},
      //   // {id: 4, title: 'Nadi'},
      //   // {id: 5, title: 'Numerology'},
      //   // {id: 6, title: 'Palmistry'},
      //   // {id: 7, title: 'Prashana'},
      //   // {id: 8, title: 'Psychic'},
      //   // {id: 9, title: 'Tarot'},
      //   // {id: 10, title: 'Vastu'},
      //   // {id: 11, title: 'Vedic'},
      //   // {id: 12, title: 'Lal Kitab'},
      //   // {id: 13, title: 'Reiki'},
      //   // {id: 14, title: 'Feng Shui'},
      //   ...masterData?.categoryList
      // ],
    },
    {
      id: 3,
      title: 'Gender',
      subHead: [
        {id: 1, title: 'female'},
        {id: 2, title: 'male'},
        {id: 3, title: 'non-binary'},
      ],
    },
    {
      id: 4,
      title: 'Expertise',
      subHead: [
        {id: 1, title: 'Face Reading'},
        {id: 2, title: 'KP'},
        {id: 3, title: 'Life Coach'},
      ],
    },
    {
      id: 5,
      title: 'Language',
      subHead: [
        {id: 1, title: 'Bengali'},
        {id: 2, title: 'English'},
        {id: 3, title: 'Gujarati'},
        {id: 4, title: 'Hindi'},
        {id: 5, title: 'Kannada'},
        {id: 6, title: 'Marathi'},
        {id: 7, title: 'Punjabi'},
        {id: 8, title: 'Tamil'},
        {id: 9, title: 'Telugu'},
        {id: 10, title: 'Urdu'},
        // ...masterData?.languageList

      ],
    },
    // {
    //   id: 4,
    //   subHead: [
    //     // {id: 1, title: 'Career'},
    //     // {id: 2, title: 'Job'},
    //     // {id: 3, title: 'Finance'},
    //     // {id: 4, title: 'Business'},
    //     // {id: 5, title: 'Relationship'},
    //     // {id: 6, title: 'Trust Issues'},
    //     // {id: 7, title: 'Marriage'},
    //     // {id: 8, title: 'Depression'},
    //     // {id: 9, title: 'Mental Instability'},
    //     // {id: 10, title: 'Emotional Instability'},
    //     // {id: 11, title: 'Exam'},
    //     // {id: 12, title: 'Education'},
    //     // {id: 13, title: 'Family'},
    //     // {id: 14, title: 'Health'},
    //     // {id: 15, title: 'Addiction'},
    //     ...masterData?.categoryList

    //   ],
    // },
    // {
    //   id: 5,
    //   subHead: [
    //     // {id: 1, title: 'Bengali'},
    //     // {id: 2, title: 'English'},
    //     // {id: 3, title: 'Gujarati'},
    //     // {id: 4, title: 'Hindi'},
    //     // {id: 5, title: 'Kannada'},
    //     // {id: 6, title: 'Marathi'},
    //     // {id: 7, title: 'Punjabi'},
    //     // {id: 8, title: 'Tamil'},
    //     // {id: 9, title: 'Telugu'},
    //     // {id: 10, title: 'Urdu'},
    //     ...masterData?.languageList

    //   ],
    // },
  ];

  const showExpertise = route?.params?.showExpertise;
 

  //for mutiselect sorrtby 

  const popularlist = (item) => {
      if(popular?.includes(item?.title)){
        popular =undefined
        setPopular(popular)
      }else{
        popular = item?.title
        setPopular(popular)
      }
      
   
  }

  const experincelist = (item) => {
    if(experience?.includes(item?.title)){
      experience =undefined
      setExperience(experience)
    }else{
      experience = item?.title
      setExperience(experience)
    }
    // experience = item?.title
    // setExperience(experience)
 
}

const pricelist = (item) => {
  if(price?.includes(item?.title)){
    price =undefined
    setPrice(price)
  }else{
    price = item?.title
    setPrice(price)
  }
  // price = item?.title
  // setPrice(price)

}
const orderslist = (item) => {
  if(orders?.includes(item?.title)){
    orders =undefined
    setOrders(orders)
  }else{
    orders = item?.title
    setOrders(orders)
  }
  // orders = item?.title
  // setOrders(orders)

}

const ratinglist = (item) => {
  if(rating?.includes(item?.title)){
    rating =undefined
    setRating(rating)
  }else{
    rating = item?.title
    setRating(rating)
  }
  // rating = item?.title
  // setRating(rating)

}

  const list = ["",skills,gender, expertise, language ];

  const setList = ["",setSkills,setGender, setExpertise,setLanguage];

  function addOrRemoveString(newString) {
    const index = selectedCategory.indexOf(newString);
    if (index !== -1) {
      const updatedArray = [...selectedCategory];
      updatedArray.splice(index, 1);
      setSelectedCategory(updatedArray);
      // Remove the string from the array
    } else {
      setSelectedCategory(prevState => [...prevState, newString]);
      // Add the string to the array
    }
  }
  const renderList = ({item, index}) => {
    return (
       ( (showExpertise||CONSULTS === 'Consults') && index === 3 ) ? null :
      <TouchableOpacity
        onPress={() => setCurrentHead(index)}
        key={index}
        style={{
          flexDirection:'row',
          paddingVertical: 16,
          paddingHorizontal: 18,
          backgroundColor: currentHead === index ? COLORS.WHITE : 'transparent',
          alignItems:'center'
        }}>
        <Text
          style={{
            color: COLORS.GRAY_29,
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: 16,
          }}>
          {item.head} 
        </Text>
        {((index===0 && (popular || experience ||price || rating || orders) )||list[index].length>0) &&
        <View style={{height:4,width:4,borderRadius:2,backgroundColor:COLORS.PRIMARY_COLOR,marginLeft:5}}/>}
      </TouchableOpacity>
    );
  };

  useEffect(()=>{
    // showLog("abcd",route)
    if(route?.params?.skills||route?.params?.gender||route?.params?.language||route?.params?.expertise||route?.params?.popular||route?.params?.price||route?.params?.experience||route?.params?.orders||route?.params?.rating){
      setGender(route?.params?.gender);
      setExpertise(route?.params?.expertise);
      setSkills(route?.params?.skills);
      setLanguage(route?.params?.language);
      (popular = route?.params?.popular),
      setPopular(popular),
      (experience = route?.params?.experience),
      setExperience(experience),
      (price = route?.params?.price),
      setPrice(price),
      (orders = route?.params?.orders),
      setOrders(orders),
      (rating = route?.params?.rating),
      setRating(rating);


    }
  },[route?.params?.skills||route?.params?.gender||route?.params?.language||route?.params?.expertise])
  const clearFilters = ()=>{
    setGender([]);
    setExpertise([]);
    setSkills([]);
    setLanguage([]);
    setPrice()
    setOrders()
    setRating()
    setExperience()
    setPopular()
  }
 
  return (
    <>
    <CommonHeader navigation={navigation} title="Filter" shouldGoBack={true} />
      <View style={styles.mainContainer}>
        <View style={{flex: 1, flexDirection: 'row'}}>
          <View style={{flex: 1, backgroundColor: '#D9D9D959'}}>
            {/* <Text style={{color:'#0A0A0A'}}>{currentHead}</Text> */}
            <FlatList
              data={filterData}
              keyExtractor={(item, index) => item.id}
              showsVerticalScrollIndicator={false}
              renderItem={renderList}
            />
          </View>
          <View style={{flex: 2, paddingLeft: 21, paddingTop: 10}}>
            {/* {console.log('sjsjsjssjsj',filterSubData[currentHead]?.subHead[0]?.subTitle)} */}
          <ScrollView showsVerticalScrollIndicator={false}>
            { filterSubData[currentHead]?.subHead[0]?.subTitle?
            filterSubData[currentHead]?.subHead?.map((item, index) => {
              return (
<View>
 {item.title&& <View>
  <Text
                    style={{
                      color: COLORS.GRAY_29,
                      fontFamily: FONTS.FONT_MEDIUM,
                      fontSize: 18,
                      fontWeight:600

                      
                    }}>
                    {item.title}
                  </Text>
  </View>}

             {item.title==''&& filterSubData[currentHead]?.subHead[0]?.subTitle?.map((item, index) => {
              return ( 
                
                <TouchableOpacity onPress={()=>popularlist(item)}
                  key={index}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginVertical: 13,
                  }}>
                {/* {showLog('jsjshsjsjjsjsj',item,index)} */}

                  <View
                   onPress={()=>popularlist(item)}
                  key={index}
                    
                    style={{
                      height: 20,
                      width: 20,
                      borderWidth: 1,
                      borderRadius: 4,
                      borderColor: COLORS.GRAY_29,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}>
                    {popular==item?.title && (
                      <Image
                        source={IMAGES.TICK_ICON}
                        style={{height: 15, width: 15}}
                        resizeMode="contain"
                      />
                    )}
                  </View>
                  <Text
                    style={{
                      color: COLORS.GRAY_29,
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      marginLeft: 10,
                      
                    }}>
                    {item.title}
                  </Text>
                </TouchableOpacity>
              )
                  })
              }
{item.title=='Experience'&& filterSubData[currentHead]?.subHead[1]?.subTitle?.map((item, index) => {
              return ( 
                
                <TouchableOpacity
                onPress={()=>experincelist(item)}
                  key={index}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginVertical: 13,
                  }}>
                {/* {showLog('jsjshsjsjjsjsj',item,index)} */}

                  <View
                      onPress={()=>experincelist(item)}
                    
                    style={{
                      height: 20,
                      width: 20,
                      borderWidth: 1,
                      borderRadius: 4,
                      borderColor: COLORS.GRAY_29,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}>
                    {experience==item?.title  && (
                      <Image
                        source={IMAGES.TICK_ICON}
                        style={{height: 15, width: 15}}
                        resizeMode="contain"
                      />
                    )}
                  </View>
                  <Text
                    style={{
                      color: COLORS.GRAY_29,
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      marginLeft: 10,
                    }}>
                    {item.title}
                  </Text>
                </TouchableOpacity>
              )
                  })
              }

{item.title=='Price'&& filterSubData[currentHead]?.subHead[2]?.subTitle?.map((item, index) => {
              return ( 
                
                <TouchableOpacity
                onPress={()=>pricelist(item)}
                  key={index}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginVertical: 13,
                  }}>
                {showLog('jsjshsjsjjsjsj',item,index)}

                  <View
                onPress={()=>pricelist(item)}
                    
                    style={{
                      height: 20,
                      width: 20,
                      borderWidth: 1,
                      borderRadius: 4,
                      borderColor: COLORS.GRAY_29,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}>
                    {price==item?.title  && (
                      <Image
                        source={IMAGES.TICK_ICON}
                        style={{height: 15, width: 15}}
                        resizeMode="contain"
                      />
                    )}
                  </View>
                  <Text
                    style={{
                      color: COLORS.GRAY_29,
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      marginLeft: 10,
                    }}>
                    {item.title}
                  </Text>
                </TouchableOpacity>
              )
                  })
              }

{item.title=='Orders'&& filterSubData[currentHead]?.subHead[3]?.subTitle?.map((item, index) => {
              return ( 
                
                <TouchableOpacity
                onPress={()=>orderslist(item)}
                  key={index}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginVertical: 13,
                  }}>
                {showLog('jsjshsjsjjsjsj',item,index)}

                  <View
                   onPress={()=>orderslist(item)}
                    
                    style={{
                      height: 20,
                      width: 20,
                      borderWidth: 1,
                      borderRadius: 4,
                      borderColor: COLORS.GRAY_29,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}>
                    {orders==item?.title  && (
                      <Image
                        source={IMAGES.TICK_ICON}
                        style={{height: 15, width: 15}}
                        resizeMode="contain"
                      />
                    )}
                  </View>
                  <Text
                    style={{
                      color: COLORS.GRAY_29,
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      marginLeft: 10,
                    }}>
                    {item.title}
                  </Text>
                </TouchableOpacity>
              )
                  })
              }

{item.title=='Rating'&& filterSubData[currentHead]?.subHead[4]?.subTitle?.map((item, index) => {
              return ( 
                
                <TouchableOpacity
                onPress={()=>ratinglist(item)}
                  key={index}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginVertical: 13,
                  }}>
                {showLog('jsjshsjsjjsjsj',item,index)}

                  <View
                    onPress={()=>ratinglist(item)}
                    
                    style={{
                      height: 20,
                      width: 20,
                      borderWidth: 1,
                      borderRadius: 4,
                      borderColor: COLORS.GRAY_29,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}>
                    {rating==item?.title  && (
                      <Image
                        source={IMAGES.TICK_ICON}
                        style={{height: 15, width: 15}}
                        resizeMode="contain"
                      />
                    )}
                  </View>
                  <Text
                    style={{
                      color: COLORS.GRAY_29,
                      fontFamily: FONTS.FONT_REGULAR,
                      fontSize: 16,
                      marginLeft: 10,
                    }}>
                    {item.title}
                  </Text>
                </TouchableOpacity>
              )
                  })
              }

                </View>
                );
            })
        :
        filterSubData[currentHead]?.subHead?.map((item, index) => {
          return (
            <TouchableOpacity
            onPress={() => {
                  const currentList = list[currentHead];
                  const currentItem = item?.title;
         
                  // Check if the item is already selected
                  const isItemSelected = currentList.includes(currentItem);

                  if (isItemSelected) {
                    // Item is already selected, remove it
                    setList[currentHead](
                      currentList.filter(it => it !== currentItem),
                    );
                  } else {
                    // Item is not selected, add it
                    setList[currentHead](prev => [...prev, currentItem]);
                  }
                }}
              key={index}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginVertical: 13,
              }}>
              <View
                onPress={() => {
                  const currentList = list[currentHead];
                  const currentItem = item?.title;

                  // Check if the item is already selected
                  const isItemSelected = currentList.includes(currentItem);

                  if (isItemSelected) {
                    // Item is already selected, remove it
                    setList[currentHead](
                      currentList.filter(it => it !== currentItem),
                    );
                  } else {
                    // Item is not selected, add it
                    setList[currentHead](prev => [...prev, currentItem]);
                  }
                }}
                style={{
                  height: 20,
                  width: 20,
                  borderWidth: 1,
                  borderRadius: 4,
                  borderColor: COLORS.GRAY_29,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                {list[currentHead]?.includes(item.title) && (
                  <Image
                    source={IMAGES.TICK_ICON}
                    style={{height: 15, width: 15}}
                    resizeMode="contain"
                  />
                )}
              </View>
              <Text
                style={{
                  color: COLORS.GRAY_29,
                  fontFamily: FONTS.FONT_REGULAR,
                  fontSize: 16,
                  marginLeft: 10,
                  textTransform:'capitalize'
                }}>
                {item.title}
              </Text>
            </TouchableOpacity>
          );
        })
          }

            
            </ScrollView>
            {/* <FlatList
              data={}
              renderItem={({item}) => {
                return (
                  
                );
              }}
            /> */}
          </View>
        </View>
        
      </View>
      <View
          style={{flexDirection: 'row', marginHorizontal: 24, marginTop: 10,marginBottom:30}}>
          <MainButton
            onPress={clearFilters}
            title={'Clear Filters'}
            containerStyle={{
              
              flex: 5,
              marginRight: 26,
              borderRadius: 10,
              backgroundColor: COLORS.WHITE,
              borderWidth: 1,
              borderColor: '#DBDBDB',
            }}
            textStyle={{color: COLORS.GRAY_29,fontSize:16}}
          />
          <MainButton
            title={'Show Results'}
            containerStyle={{flex: 5, marginLeft: 26, borderRadius: 10}}
    
    onPress={()=>{

route?.params?.Goback({skills,gender,expertise,language,popular,experience,price,orders,rating})
navigation?.goBack()

    }} textStyle={{fontSize:16}}
          />
        </View>
    </>
  );
};

export default FilterScreen;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
  },
});
