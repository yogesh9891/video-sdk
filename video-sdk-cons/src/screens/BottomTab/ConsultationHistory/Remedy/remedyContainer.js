import React, { useCallback, useRef, useState } from 'react';
import Header from '../../../../components/Header';
import {
    ActivityIndicator,
    FlatList,
    Linking,
    Platform,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { calculateHeight, calculateWidth } from '../../../../constants/Dimensions';
import Button from '../../../../components/Button';
import {
    useFocusEffect,
    useNavigation,
    useRoute,
} from '@react-navigation/native';
import { ENDPOINTS, _get } from '../../../../constants/Networking';
import { useAnalytics } from '../../../../hooks/useAnalytics';
import FONTS from '../../../../constants/Fonts';
import ErrorToast from '../../../../components/ErrorToast';
import Hyperlink from 'react-native-hyperlink';
import { API_URL } from '../../../../utils/constants';
import { _appScreens } from '../../../_names';
import { navigate } from '../../../_index';

const RemedyContainer = () => {
    const { logEvent } = useAnalytics('RemedyContainer');
    const navigation = useNavigation();
    const route = useRoute();
    const paginationRef = useRef({ page: 1, nextPage: false });
    const PAGINATION = paginationRef.current;
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    useFocusEffect(
        useCallback(() => {
            fetchRemedies(PAGINATION.page);
        }, []),
    );

    const fetchRemedies = async (page) => {
        PAGINATION.page == 1 && setLoading(true);
        const url =
            API_URL +
            ENDPOINTS.mainStack.fetchNotes +
            '?type=REMEDY&consultantRequestFormId=' +
            route.params?.requestID +
            '&page=' +
            page;
        try {
            const response = await _get(url);
            if (response.code == 200) {
                PAGINATION.nextPage = Math.ceil(response.data.total / 10) == 0;
                const list = response.data.list.map(element => {
                    return {
                        title: element.title,
                        concern: element.areaOfConcern,
                        remedy: element.remedy,
                        description: element.description,
                    };
                });
                response?.data.list == 0 ? setData(list) : setData(data.concat(list));
            }
        } catch (error) {
            console.log("error : ", error)
            ErrorToast(error);
        }
        setLoading(false);
    };

    const onEndReached = () => {
        if (!loading && PAGINATION.nextPage) {
            fetchRemedies(PAGINATION.page + 1);
            PAGINATION.page = PAGINATION.page + 1;
        }
    };

    return (
        <Header heading="Suggested Remedies" backType="drawer">
            {loading ? (
                <ActivityIndicator animating color="#CD2F38" style={{ flex: 1 }} />
            ) : (
                <FlatList
                    data={data}
                    showsVerticalScrollIndicator={false}
                    onEndReachedThreshold={0.5}
                    onEndReached={onEndReached}
                    renderItem={element => (
                        <RemedyCard key={element.index} item={element.item} />
                    )}
                    ListEmptyComponent={
                        <Text style={styles.emptyComponent}>No Data Found</Text>
                    }
                />
            )}
            <Button
                value="Add New"
                textColor="#fff"
                onPress={() =>
                    navigate('app', {
                        screen: _appScreens.addRemedyContainer,
                        params: {
                            requestID: route.params?.requestID,
                            userID: route.params?.userID,
                        }
                    })
                }
            />
        </Header>
    );
};

const RemedyCard = ({ item }) => {
    return (
        <View style={cardStyles().container}>
            {[
                item.title,
                item.concern,
                item.remedy,
                'Description',
                item.description,
            ].map((element, index) => {
                const mainHeading = index == 0;
                const subHeading = index == 0 || index == 1 || index == 3;
                return (
                    <Hyperlink onPress={(url, text) => {
                        Linking.openURL(url);
                    }} linkDefault={Platform.OS === 'android' ? false : true} linkStyle={{ color: 'blue' }}>
                        <Text key={index} style={[cardStyles(mainHeading, subHeading).text, { color: '#000' }]}>
                            {element}
                        </Text>
                    </Hyperlink>
                );
            })}
        </View>
    );
};

const styles = {
    emptyComponent: {
        color: '#000',
        fontFamily: FONTS.FONT_BOLD,
        fontSize: 20,
        alignSelf: 'center',
        marginTop: calculateHeight(Platform.OS == 'android' ? 42 : 37),
    },
};

const cardStyles = (mainHeading, subHeading) =>
    StyleSheet.create({
        container: {
            borderWidth: 0.5,
            borderColor: '#4A4A4A',
            marginHorizontal: calculateWidth(5),
            borderRadius: 10,
            paddingVertical: calculateHeight(1.5),
            paddingHorizontal: calculateWidth(5),
            marginVertical: calculateHeight(1.5),
        },
        text: {
            color: subHeading ? '#4A4A4A' : 'rgba(74, 74, 74)',
            fontFamily: FONTS.FONT_REGULAR,
            fontSize: mainHeading ? 18 : 16,
        },
    });

export default RemedyContainer;
