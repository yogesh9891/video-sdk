import { View, Text, TouchableOpacity, FlatList, Image } from 'react-native'
import React, { useState } from 'react'
import { VideoPlayer } from './commons';

export default function TopicScreen({ topic }) {
    const [activeTab, setActiveTab] = useState(0);
    const _bgColor = (idx = 0) => (activeTab == idx) ? '#9376E0' : '#A4907C';
    return <View style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden' }}>
            <TouchableOpacity onPress={() => { setActiveTab(0) }} style={{ flex: 1 }}>
                <Text style={{ textAlign: 'center', backgroundColor: _bgColor(0), color: '#fff', paddingVertical: 10, fontWeight: '600', fontSize: 16 }}>Timeline</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setActiveTab(1) }} style={{ flex: 1 }}>
                <Text style={{ textAlign: 'center', backgroundColor: _bgColor(1), color: '#fff', paddingVertical: 10, fontWeight: '600', fontSize: 16 }}>Doubts</Text>
            </TouchableOpacity>
        </View>
        {activeTab == 0 && <View style={{ marginTop: 12, marginHorizontal: 8 }}>
            <FlatList
                style={{}}
                data={topic.content}
                keyExtractor={({ index, data }) => data}
                ItemSeparatorComponent={() => <View style={{ height: 20 }} />}
                renderItem={({ item, index }) => {
                    if (item.type == 'text') {
                        return <Text>{item.data}</Text>
                    }
                    if (item.type == 'image') {
                        return <Image
                            source={{ uri: item.data }}
                            style={{ height: 180 }}
                        />
                    }
                    if (item.type == 'video') {
                        return <VideoPlayer
                            videoUrl={item.data}
                        />
                    }
                }}
            />
        </View>}
    </View>
}