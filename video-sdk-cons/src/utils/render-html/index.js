// import React from 'react';
// import { ScrollView, StyleSheet } from 'react-native';
// import RenderHTML from 'react-native-render-html';
// import { useWindowDimensions } from 'react-native';

// import { _blog } from './data';

// const BlogPage = () => {
//     const { width } = useWindowDimensions();
//     const htmlContent = _blog.content.content;
//     return (
// <ScrollView style={styles.container}>
//     <RenderHTML
//         contentWidth={width}
//         source={{ html: htmlContent }}
//     />
// </ScrollView>
//     );
// };

// const styles = StyleSheet.create({
//     container: {
//         flex: 1,
//         padding: 12
//     },
// });

// export default BlogPage;



// for webview
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

const App = () => {
    return (
        <View style={styles.container}>
            <Text>Hey Dalle</Text>
            <WebView
                source={{ uri: 'https://vedicmeet.com' }}
                style={styles.webview}
                scrollEnabled={true}
                nestedScrollEnabled={true} // For Android nested scrolling
                javaScriptEnabled={true} // Ensure JavaScript is enabled
            />
            <Text>Hi Mom</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    webview: {
        flex: 1,
    },
});

export default App;
