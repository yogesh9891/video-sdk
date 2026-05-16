import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import PagerView from 'react-native-pager-view';
import { Tools } from '../assets/icons/index'
import ToolsWebview from './tools-webview';
import { _get, ENDPOINTS } from '../constants/Networking';
import { calculateHeight, calculateWidth } from '../constants/Dimensions';
import FONTS from '../constants/Fonts';
import IMAGES from '../constants/Images';
import { API_URL } from '../utils/constants';
import { getFormattedDate } from '../utils/functions/commons';

export function ToolsQuickContainer({
    children, clickImage, pickMedia, isToolBoxOpen,
    setIsToolBoxOpen, requestFormId, hideTools = [], details, extraParentStyle, extraToolContainerStyle
}) {

    const pagerRef = useRef(null)
    const [activePage, setActivePage] = useState(1)
    const [selectedTool, setSelectedTool] = useState(null);
    const [kundaliId, setKundaliId] = useState(null);

    useEffect(() => {
        // get kundali id from request form id
        (async () => {
            try {
                const url = API_URL + ENDPOINTS.mainStack.getKundaliIdFromRequestForm + '?requestFormId=' + requestFormId
                const response = await _get(url)
                setKundaliId(response?.success ? response?.result?._id : null)
            } catch (error) {
                setKundaliId(null)
                console.log("error : ", JSON.stringify(error, null, 2))
            }
        })()
    }, [requestFormId])
    return (
        <View style={{ flex: 1, position: 'relative', ...extraParentStyle }}>

            {selectedTool && <View style={{
                flexDirection: 'row', justifyContent: 'center', gap: 20, marginVertical: 10, paddingHorizontal: 14, ...extraToolContainerStyle
            }}>
                <TouchableOpacity style={{ flex: 1 }} onPress={() => {
                    setActivePage(0);
                    pagerRef.current.setPage(0)
                }}>
                    <Text style={{ fontSize: 16, textAlign: 'center', fontWeight: '500', color: '#000', borderBottomWidth: 4, borderBottomColor: '#000', paddingBottom: 5 }}>{selectedTool}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ flex: 1 }} onPress={() => {
                    setActivePage(1);
                    pagerRef.current.setPage(1)
                }}>
                    <Text style={{ fontSize: 16, textAlign: 'center', fontWeight: '500', color: '#C92F38', borderBottomWidth: 4, borderBottomColor: '#C92F38', paddingBottom: 5 }}>Consultation</Text>
                </TouchableOpacity>
            </View>}

            <PagerView
                key={selectedTool}
                initialPage={activePage}
                ref={pagerRef}
                scrollEnabled={Boolean(selectedTool)}
                onPageSelected={(e) => setActivePage(e.nativeEvent.position)}
                style={{ flex: 1 }}
                orientation="horizontal"
                overScrollMode="never"
                offscreenPageLimit={1}
                pageMargin={0}
            >
                <View key={0} style={{ flex: 1, paddingHorizontal: 12, paddingBottom: 20 }}>
                    {selectedTool === 'Details' && <View style={{ flex: 1 }}>
                        <DetailsJSX _details={details} />
                    </View>}
                    {selectedTool === 'Kundali' && <ToolsWebview
                        uri={`https://vedicmeet.com/tools/kundali?requestFormId=${requestFormId}`}
                    />}
                    {selectedTool === 'Panchang' && <ToolsWebview
                        uri={`https://vedicmeet.com/tools/panchang`}
                    />}
                    {selectedTool === 'Matching' && <ToolsWebview
                        uri={`https://vedicmeet.com/tools/kundali-matchmaking`}
                    />}
                    {selectedTool === 'Name Numerology' && <ToolsWebview
                        uri={`https://vedicmeet.com/tools/name-numerology-calculator`}
                    />}
                    {selectedTool === 'DOB Calculator' && <ToolsWebview
                        uri={`https://vedicmeet.com/tools/numerology-calculator`}
                    />}
                    {selectedTool === 'Tarot Shuffle' && <ToolsWebview
                        uri={`https://vedicmeet.com/tools/yes-or-no-tarot`}
                    />}
                    {selectedTool === 'Lo Shu Grid' && <ToolsWebview
                        uri={`https://vedicmeet.com/tools/lo-shu-grid-calculator`}
                    />}
                </View>
                <View key={1} style={{ flex: 1, position: 'relative' }}>
                    {children}
                </View>
            </PagerView>

            {isToolBoxOpen && <ToolsTabs
                hideTools={hideTools}
                onToolPress={(_tool) => {
                    if (_tool === 'Gallery') {
                        pickMedia()
                        setIsToolBoxOpen(false);
                    } else if (_tool === 'Share') {
                        clickImage()
                        setIsToolBoxOpen(false);
                    } else {
                        setSelectedTool(_tool);
                        setIsToolBoxOpen(false);
                        setActivePage(0)
                        pagerRef.current.setPage(0)
                    }
                }}
            />}
        </View>
    )
}

const _tab_items = [
    {
        label: 'Summaries',
        Icon: Tools.details,
    },
    {
        label: 'Quick Notes',
        Icon: Tools.quickNotes,
    },
    {
        label: 'Gallery',
        Icon: Tools.gallery,
    },
    {
        label: 'Share',
        Icon: Tools.share,
    },
    {
        label: 'Details',
        Icon: Tools.details,
    },
    {
        label: 'Kundali',
        image: IMAGES.KUNDALI_ICON,

    },
    {
        label: 'Matching',
        image: IMAGES.MATCH_MAKING_ICON,
    },
    {
        label: 'Panchang',
        image: IMAGES.PANCHANG_ICON,
    },
    {
        label: 'Name Numerology',
        image: IMAGES.NUMEROLOGY_ICON,
    },
    {
        label: 'DOB Calculator',
        image: IMAGES.DOB_ICON,
    },
    {
        label: 'Tarot Shuffle',
        image: IMAGES.TAROT_SHUFFLE_ICON,
    },
    {
        label: 'Lo Shu Grid',
        image: IMAGES.LO_SHU_GRID_ICON,
    }
];

export function ToolsTabs({ onToolPress, hideTools }) {
    return (
        <View style={styles.container}>
            <ScrollView>
                <View style={styles.grid}>
                    {_tab_items.filter(item => !hideTools.includes(item.label)).map((item, index) => (
                        <TouchableOpacity
                            key={item.label}
                            style={styles.item}
                            activeOpacity={0.7}
                            onPress={() => onToolPress(item.label)}
                        >
                            <View style={styles.iconContainer}>
                                {item.image ? <Image source={item.image} style={{ width: 30, height: 30 }} /> : <item.Icon color="#E4405F" />}
                            </View>
                            <Text style={styles.label}>{item.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
        backgroundColor: '#f8f8f8',
        height: 200
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 16,
    },
    item: {
        width: '30%',
        alignItems: 'center',
        gap: 8,
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#eee',
        justifyContent: 'center',
        alignItems: 'center',
    },
    label: {
        fontSize: 14,
        color: '#222',
        textAlign: 'center',
    }
});

const DetailItem = ({ label, value }) => (
    <View style={detailStyles.detailRow}>
        <Text style={detailStyles.label}>{label} : </Text>
        <Text style={detailStyles.value}>{value}</Text>
    </View>
);

const DetailsJSX = ({ _details }) => {
    if (!_details) return null;
    return (
        <View style={detailStyles.modalContainer}>
            <View style={detailStyles.container}>
                {/* Close Button */}

                {/* Profile Picture with Online Status */}
                <View style={detailStyles.profileContainer}>
                    <Image
                        source={{ uri: _details.profilePicture }}
                        style={detailStyles.profilePicture}
                    />
                    <View style={detailStyles.onlineIndicator} />
                </View>

                {/* Details List */}
                <View style={detailStyles.detailsContainer}>
                    <DetailItem label="Name" value={_details.name} />
                    <DetailItem label="Gender" value={_details.gender} />
                    <DetailItem label="Date of Birth" value={_details.dob} />
                    <DetailItem label="Place of Birth" value={_details.placeOfBirth} />
                    <DetailItem label="Problem Area" value={_details.problemArea} />
                    <DetailItem label="Personality No" value={_details.personalityNo} />
                    <DetailItem label="Destiny No" value={_details.destinyNo} />
                </View>
            </View>
        </View>
    );
};

const detailStyles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff'
    },
    container: {
        padding: calculateWidth(5),
        alignSelf: 'center',
    },
    closeButton: {
        position: 'absolute',
        right: calculateWidth(4),
        top: calculateWidth(4),
        zIndex: 1,
        backgroundColor: '#000',
        borderRadius: 15,
        width: 30,
        height: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeButtonText: {
        fontSize: 18,
        color: '#fff',
        fontWeight: '500',
        lineHeight: 20,
    },
    profileContainer: {
        // alignItems: 'center',
        marginBottom: calculateHeight(4),
        position: 'relative',
    },
    profilePicture: {
        width: calculateWidth(25),
        height: calculateWidth(25),
        borderRadius: calculateWidth(12.5),
        marginTop: calculateHeight(1),
    },
    onlineIndicator: {
        width: calculateWidth(6),
        height: calculateWidth(6),
        backgroundColor: '#4CAF50',
        borderRadius: calculateWidth(3),
        position: 'absolute',
        right: '50%',
        top: calculateHeight(2),
        borderWidth: 1.5,
        borderColor: '#fff',
    },
    detailsContainer: {
        paddingHorizontal: calculateWidth(2),
    },
    detailRow: {
        flexDirection: 'row',
        paddingVertical: calculateHeight(1.2),
    },
    label: {
        fontSize: 15,
        color: '#000',
        fontFamily: FONTS.FONT_REGULAR,
        opacity: 0.9,
    },
    value: {
        fontSize: 15,
        color: '#000',
        fontFamily: FONTS.FONT_MEDIUM,
        marginLeft: calculateWidth(1),
    },
});

export default DetailsJSX;