import { View, Text, TouchableOpacity, Platform } from 'react-native'
import React from 'react'
import { BackwardIcon2 } from '../assets/icons/index'
import { SafeAreaView } from 'react-native-safe-area-context'
import { goBack, openDrawer, navigate } from '../screens/_index'
import { useNavigation } from '@react-navigation/native'


export default function SimpleWrapper({
    children, hideElevation = true, rightHeader = null, title = 'Screen',
    icon = { c: '#fff', bg: '#000' }, extraHeaderStyle = {}, extraTitleStyle = {},
    backType = 'smart', onBackPress = null
}) {
    const navigation = useNavigation();
    
    const handleBackPress = () => {
        try {
            // If custom onBackPress is provided, use it
            if (onBackPress) {
                onBackPress();
                return;
            }
            
            if (backType === 'smart') {
                // Check if we can go back in the current stack
                if (navigation.canGoBack()) {
                    // Check if the previous screen is a drawer screen
                    const state = navigation.getState();
                    if (state.index > 0) {
                        const previousRoute = state.routes[state.index - 1];
                        // If previous screen is a drawer screen, go to home instead
                        if (previousRoute.name === 'app') {
                            console.log('Previous screen is drawer, going to home');
                            navigate('app', { screen: 'home' });
                            return;
                        }
                    }
                    navigation.goBack();
                } else {
                    // If no previous screen, go to home
                    navigate('app', { screen: 'home' });
                }
            } else if (backType === 'home') {
                navigate('app', { screen: 'home' });
            } else if (backType === 'drawer') {
                // Smart drawer back navigation - check if we can go back first
                if (navigation.canGoBack()) {
                    console.log('Can go back, going to previous screen instead of opening drawer');
                    const state = navigation.getState();
                    if (state.index > 0) {
                        const previousRoute = state.routes[state.index - 1];
                        console.log('Previous route:', previousRoute.name);
                        
                        // If previous screen is a drawer screen, go to home
                        if (previousRoute.name === 'app') {
                            console.log('Previous screen is drawer, going to home');
                            navigate('app', { screen: 'home' });
                            return;
                        }
                    }
                    
                    try {
                        navigation.goBack();
                    } catch (error) {
                        console.log('goBack error, opening drawer as fallback:', error);
                        openDrawer();
                    }
                } else {
                    console.log('No previous screen, opening drawer');
                    openDrawer();
                }
            } else {
                // Default behavior
                goBack();
            }
        } catch (error) {
            console.log('Back navigation error:', error);
            // Fallback to home if there's any error
            navigate('app', { screen: 'home' });
        }
    };

    return <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, position: 'relative', backgroundColor: '#fff' }}>
            <View style={{
                padding: 20,
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#fff',
                ...(hideElevation ? {
                    ...Platform.select({
                        ios: {
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.25,
                            shadowRadius: 3.84,
                        },
                        android: {
                            elevation: 2,
                        }
                    })
                } : {}),
                ...extraHeaderStyle
            }}>
                <TouchableOpacity 
                    onPress={handleBackPress}
                    style={{
                        padding: 8,
                        minWidth: 44,
                        minHeight: 44,
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderRadius: 8
                    }}
                    activeOpacity={0.7}
                >
                    <BackwardIcon2 c={icon.c} bg={icon.bg} w={32} />
                </TouchableOpacity>
                <Text style={{ flex: 1, color: '#000', fontSize: 20, fontWeight: '500', textAlign: 'center', marginLeft: -12, ...extraTitleStyle }}>{title}</Text>
                {rightHeader}
            </View>
            <View style={{ flex: 1 }}>
                {children}
            </View>
        </View>
    </SafeAreaView>
}