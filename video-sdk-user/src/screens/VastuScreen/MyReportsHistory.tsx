import { View, Text, ScrollView,Image, FlatList } from 'react-native'
import React,{useEffect,useState} from 'react'
import IMAGES from '../../constants/Images'
import FONTS from '../../constants/Fonts'
import MainButton from '../../components/ButtonComponent/MainButton'
import { responsiveWidth } from 'react-native-responsive-dimensions'
import { getVastuReportList } from './VastuApi'
import { showLog } from '../../utils/functions/commons'
import COLORS from '../../constants/Colors'
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(customParseFormat);
import { useIsFocused } from '@react-navigation/native'
import { useAnalytics } from '../../hooks/useAnalytics'
import { _appScreens } from '../_names'
import CommonHeader from '../../components/commonHeader'

const limit=10;
const MyReportsHistory = ({navigation}:{navigation:any}) => {
  const {logEvent} = useAnalytics("Vastu_Compass_ReportHistory");

    const isFocused=useIsFocused();
    const [reportList,setReportList]=useState([]);
    const [reportTotalList,setReportTotalList] = useState(0);
    let [page,setPage] = useState(1);
    useEffect(() => {
        getMyReportList();
      }, [isFocused])
      const getMyReportList=()=>{
        getVastuReportList({limit:limit,page:page}).then(item=>{
            if(item?.success){
                if (reportList?.length > 0 && page > 1) {
                    setReportTotalList(item?.result?.total);
                    setReportList(it => [...it, ...item?.result?.list]);
                  } else {
                    setReportTotalList(item?.result?.total);
                    setReportList(item?.result?.list);
                  }
                showLog(item?.result)
            }
        }).catch(err=>{
            showLog(err)
        })
      }
      const loadMoreData = item => {
        showLog('nknjn');
        if (
          page <= Math.ceil(reportTotalList / limit) &&
          reportList?.length >= limit
        ) {
          page = page + 1;
          setPage(page);
          getMyReportList();
        }
      };
  return (
    <>
       <CommonHeader navigation={navigation} title="My Reports" shouldGoBack={true} />

        <View >
            {   
                reportList.length>0 ? 
                <FlatList
                  showsVerticalScrollIndicator={false}
                  data={reportList}
                  renderItem={({item})=>{
                    return(
                <View>
                <View style={{flexDirection:'row',marginTop:12,marginHorizontal:24,height:65,alignItems:'center',justifyContent:'space-between'}}>
                    <Image source={{uri:item?.vastuCompassCategoryImage}} style={{height:62,width:62}} resizeMode='contain'/>
    
                    <View style={{flexDirection:'column',marginTop:7}}>
                        <Text style={{fontFamily:FONTS.FONT_REGULAR,color:'#4A4A4A',fontSize:16}}>{item?.vastuTitle}</Text>
                        <View style={{flexDirection:'row',alignItems:'center',marginTop:6}}>
                            <View style={{borderBottomWidth:1,borderColor:'#4A4A4A',width:responsiveWidth(42)}}/>
                            <View style={{height:4,width:4,borderRadius:4,backgroundColor:'#4A4A4A'}}/>
                        </View>
                        <View style={{flexDirection:'row',alignItems:'center',marginTop:2}}>
                            <Image source={IMAGES.VASTU_CLOCK_ICON} style={{height:10,width:10,marginRight:4,marginTop:1}} resizeMode='contain'/>
                            <Text style={{fontFamily:FONTS.FONT_REGULAR,fontSize:13,color:'#4A4A4A'}}>{dayjs(item?.createdAt).format("DD MMMM YYYY")}</Text>
                        </View>
    
                    </View>
    
                    {/* <View style={{backgroundColor:'#C92F38',height:32,width:77,marginTop:10,borderRadius:6}}>
    
                    </View> */}
                    <MainButton title='Report' containerStyle={{paddingTop:4,
                        paddingBottom:6,paddingHorizontal:16,borderRadius:6,marginTop:10}} textStyle={{fontSize:16}} onPress={()=>{navigation.navigate(_appScreens.myReport,{data:item})}}/>
    
                </View>
                <View style={{borderWidth:0.5,borderColor:'#4A4A4A80',marginTop:12}}/>
                </View>
                    )
                }}
                onEndReached={loadMoreData}
                onEndReachedThreshold={0.1}
                />
                :
                <Text style={{alignSelf:'center',fontSize:26,fontFamily:FONTS.FONT_MEDIUM,color:COLORS.GRAY_29,marginTop:50}}>No Reports</Text>
            }
           
        </View>
    </>
  )
}

export default MyReportsHistory