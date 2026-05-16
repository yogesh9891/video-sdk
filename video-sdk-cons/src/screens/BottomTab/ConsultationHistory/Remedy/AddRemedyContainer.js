import React, { Fragment, useEffect, useRef, useState } from 'react';
import Header from '../../../../components/Header';
import {
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import FONTS from '../../../../constants/Fonts';
import { calculateHeight, calculateWidth } from '../../../../constants/Dimensions';
import Button from '../../../../components/Button';
import { useNavigation, useRoute } from '@react-navigation/native';
import ErrorToast from '../../../../components/ErrorToast';
import { ENDPOINTS, _get, _post } from '../../../../constants/Networking';
import { useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import ImageCropPicker from 'react-native-image-crop-picker';
import { Dropdown } from 'react-native-element-dropdown';
import { useAnalytics } from '../../../../hooks/useAnalytics';
import { API_URL } from '../../../../utils/constants';
import { showToast } from '../../../../utils/functions/commons';

const AddRemedyContainer = () => {
    const { logEvent } = useAnalytics('AddRemedyContainer');

    const state = useSelector((state) => state.user);
    const channelName = state.user._id;

    const navigation = useNavigation();
    const route = useRoute();
    const inputRef = useRef({
        title: '',
        concern: '',
        remedy: '',
    });

    const INPUT = inputRef.current;
    const PAYLOAD = useRef({ concern: '', remedy: '' }).current;
    const [attachment, setAttachment] = useState(null);
    const [aocList, setAOCList] = useState([]);
    const [remedyList, setRemedyList] = useState([]);
    const [description, setDescription] = useState('');
    useEffect(() => {
        fetchAOCList();
    }, []);

    const handleSubmit = async () => {
        if (INPUT.concern && INPUT.remedy && description) {
            const url = API_URL + ENDPOINTS.mainStack.addNotes;
            var attachmentObj;
            if (attachment) {
                attachmentObj = {
                    name: attachment.mime,
                    type: attachment.mime,
                    uri: attachment.path,
                };
            }
            const _payload = new FormData();
            _payload.append('type', 'REMEDY');
            _payload.append('consultantRequestFormId', route.params?.requestID);
            _payload.append('consultantId', channelName);
            _payload.append('userId', route.params?.userID);
            _payload.append('title', INPUT.title);
            _payload.append('description', description);
            _payload.append('areaOfConcern', PAYLOAD.concern);
            _payload.append('remedy', PAYLOAD.remedy);
            attachment && _payload.append('remedyAttachment', attachmentObj);
            try {
                const response = await _post(url, _payload, {
                    'Content-Type': 'multipart/form-data',
                });
                if(response.code == 200){
                    navigation.goBack();
                    showToast(response.message);
                }
            } catch (error) {
                console.log("error=====>",error)
            }
        } else ErrorToast('Fields cannot be empty.');
    };
    const pickImage = async () => {
        try {
            const image = await ImageCropPicker.openPicker({
                multiple: false,
                mediaType: 'photo',
            });
            setAttachment(image);
        } catch (error) { }
    };

    const fetchAOCList = async () => {
        const url = API_URL + ENDPOINTS.mainStack.fetchRemedyData + '?type=AREAOFCONCERN';
        try {
            const response = await _get(url);
            const list = response.data.list.map(element => {
                return { id: element._id, label: element.title, value: element.title };

            });
            setAOCList(list);
        } catch (error) {
            console.log("error=====>",error)
        }
    };

    const fetchRemedyList = async () => {
        const url =
            API_URL +
            ENDPOINTS.mainStack.fetchRemedyData +
            '?type=REMEDY&areaOfConcernId=' +
            INPUT.concern;
        try {
            const response = await _get(url);
            const list = response.data.list.map(element => {
                return { id: element._id, label: element.title, value: element.title };
            });
            setRemedyList(list);
        } catch (error) { }
    };

    const fecthDescription = async () => {
        const url =
            API_URL +
            ENDPOINTS.mainStack.fetchRemedyData +
            '?type=DESCRIPTION&areaOfConcernRemedyId=' +
            INPUT.remedy;
        try {
            const response = await _get(url);
            setDescription(response.data.description);
        } catch (error) { }
    };

    const fields = [
        { value: 'Title*', type: 'text', ref: 'title' },
        { value: null, type: 'divider' },
        {
            value: 'Area of concern',
            type: 'dropdown',
            ref: 'concern',
            dropdownData: aocList,
            endFunc: fetchRemedyList,
        },
        {
            value: 'Remedy',
            type: 'dropdown',
            ref: 'remedy',
            dropdownData: remedyList,
            endFunc: fecthDescription,
        },
        { value: null, type: 'divider' },
        {
            value: ' Remedy Description',
            type: 'text',
            inputProps: { multiline: true },
            inputStyles: { minHeight: calculateHeight(30), textAlignVertical: 'top' },
            ref: 'description',
            stateValue: description,
        },
    ];

    return (
        <Header heading="Remedy" backType="drawer">
            <ScrollView showsVerticalScrollIndicator={false}>
                {fields.map((element, index) => {
                    return (
                        <Fragment key={index}>
                            {element.type == 'divider' ? (
                                <Fragment>
                                    <View style={styles.divider}></View>
                                    {/* {index == 4 && (
                    <Fragment>
                      <Pressable
                        style={styles.attachmentInput}
                        onPress={pickImage}>
                        <Paperclip />
                        <Text style={styles.attachmentText}>Attachment</Text>
                      </Pressable>
                      {attachment?.path && (
                        <Image
                          source={{uri: attachment.path}}
                          style={styles.attachmentImage}
                        />
                      )}
                    </Fragment>
                  )} */}
                                </Fragment>
                            ) : element.type == 'dropdown' ? (
                                <View style={styles.textInputContainer}>
                                    <Text style={styles.heading}>{element.value}</Text>
                                    <Dropdown
                                        data={element.dropdownData}
                                        labelField="label"
                                        valueField="value"
                                        placeholder={`Select ${element.value}`}
                                        placeholderStyle={{
                                            fontFamily: FONTS.FONT_REGULAR,
                                            fontSize: 18,
                                            marginVertical: 5,
                                            color: "rgba(74, 74, 74, 0.50)",
                                        }}
                                        onChange={value => {
                                            INPUT[element.ref] = value.id;
                                            PAYLOAD[element.ref] = value.label;
                                            element.endFunc();
                                        }}
                                        style={{
                                            // marginHorizontal: calculateWidth(5),
                                            borderWidth: 0.5,
                                            borderColor: '#4A4A4A',
                                            borderRadius: 8,
                                            paddingHorizontal: calculateWidth(3),

                                        }}
                                        itemTextStyle={{ fontFamily: FONTS.FONT_REGULAR, color: '#0A0A0A' }}
                                        selectedTextStyle={{
                                            fontFamily: FONTS.FONT_REGULAR,
                                            fontSize: 18,
                                            marginVertical: 5,
                                            color: '#0A0A0A'
                                        }}
                                    />
                                </View>
                            ) : (
                                <View style={styles.textInputContainer}>
                                    <Text style={styles.heading}>{element.value}</Text>
                                    <View style={styles.textInputInnerContainer}>
                                        <TextInput
                                            placeholder={'Enter'}
                                            placeholderTextColor="rgba(74, 74, 74, 0.50)"
                                            onChangeText={(value) =>
                                                (INPUT[element.ref] = value)
                                            }
                                            value={element.stateValue}
                                            editable={element.value != 'Description'}
                                            style={[styles.textInput, element.inputStyles, { color: '#0A0A0A' }]}
                                            {...element.inputProps}
                                        />
                                    </View>

                                </View>

                            )}
                        </Fragment>
                    );
                })}
            </ScrollView>
            <View style={styles.buttonContainer}>
                <Button
                    value="Cancel"
                    containerStyle={[styles.button, { backgroundColor: '#D9D9D9' }]}
                    textColor="#4A4A4A"
                    textStyle={{ fontFamily: FONTS.FONT_MEDIUM }}
                    onPress={navigation.goBack}
                />
                <Button
                    value="Save"
                    containerStyle={styles.button}
                    textColor="#fff"
                    textStyle={{ fontFamily: FONTS.FONT_MEDIUM }}
                    onPress={handleSubmit}
                />
            </View>
            <Toast />
        </Header>
    );
};

const styles = StyleSheet.create({
    divider: {
        height: calculateHeight(1),
        backgroundColor: '#F4F4F4',
        marginVertical: calculateHeight(1),
    },
    attachmentInput: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 0.5,
        borderColor: '#4A4A4A',
        borderRadius: 7,
        elevation: 3,
        backgroundColor: '#fff',
        marginHorizontal: calculateWidth(5),
        paddingVertical: calculateHeight(1),
        paddingHorizontal: calculateWidth(3),
        marginVertical: calculateHeight(1),
    },
    attachmentText: {
        color: '#4A4A4A',
        fontFamily: FONTS.FONT_REGULAR,
        marginLeft: calculateWidth(2),
    },
    attachmentImage: {
        width: calculateWidth(90),
        height: calculateHeight(20),
        objectFit: 'contain',
        alignSelf: 'center',
    },
    textInputContainer: {
        marginHorizontal: calculateWidth(5),
        marginVertical: calculateHeight(1),
    },
    textInputInnerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 0.5,
        borderColor: '#4A4A4A',
        borderRadius: 7,
        elevation: 3,
        backgroundColor: '#fff',
        paddingHorizontal: calculateWidth(2),
    },
    heading: {
        color: '#4A4A4A',
        fontFamily: FONTS.FONT_MEDIUM,
        marginBottom: calculateHeight(0.5),
        fontSize: 18,

    },
    short_heading: {
        color: '#4A4A4A',
        fontFamily: FONTS.FONT_MEDIUM,
        marginBottom: calculateHeight(0.5),
        fontSize: 20,
        marginLeft: 20
    },
    textInput: {
        flex: 1,
        fontFamily: FONTS.FONT_REGULAR,
        fontSize: 15,
        paddingVertical: calculateHeight(0.8),
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: calculateHeight(2.5),
        marginBottom: calculateHeight(1),
    },
    button: {
        width: '44%',
        height: '80%',
        marginHorizontal: 0,
        borderRadius: 12,
        marginRight: calculateWidth(2),
    },
});

export default AddRemedyContainer;
