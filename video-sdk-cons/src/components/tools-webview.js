import { View, Text, Dimensions } from 'react-native'
import React from 'react'
import WebView from 'react-native-webview'

const { height } = Dimensions.get('window');

export default function ToolsWebview({ uri }) {
    const [loading, setLoading] = React.useState(true);

    return (
        <View style={{ flex: 1, height: height * 0.5 }}>
            {loading && (
                <View style={{ position: 'absolute', gap: 12, top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', zIndex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#000', marginBottom: 70 }}>Loading...</Text>
                    <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#000' }}>Preparing the tool...</Text>
                    <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#000' }}>Please wait...</Text>
                </View>
            )}
            <WebView
                key={'web-link-tools'}
                source={{ uri: uri }}
                style={{ flex: 1 }}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                cacheEnabled={true}
                scrollEnabled={true}
                nestedScrollEnabled={true}
                onLoadStart={() => setLoading(true)}
                onLoadEnd={() => setLoading(false)}
                onError={(error) => {
                    console.log('WebView error:', error);
                    setLoading(false);
                }}
            />
        </View>
    )
}