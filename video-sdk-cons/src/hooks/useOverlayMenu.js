import React, { useCallback, useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Dimensions } from "react-native"
import Animated, {
    useAnimatedStyle,
    withSpring,
    useSharedValue,
    withTiming
} from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const useOverlayMenu = (position = 'top') => {
    const [isOpen, setIsOpen] = useState(false);
    const translateValue = useSharedValue(0);
    const opacity = useSharedValue(0);

    // Mark as worklet to run on UI thread
    const getTransformStyle = useCallback((position, value) => {
        'worklet';
        switch (position) {
            case 'top':
                return { translateY: -value };
            case 'bottom':
                return { translateY: value };
            case 'left':
                return { translateX: -value };
            case 'right':
                return { translateX: value };
            default:
                return { translateY: -value };
        }
    }, []);

    const toggleMenu = useCallback(() => {
        setIsOpen(!isOpen);
        translateValue.value = withSpring(isOpen ? 0 : 50, {
            damping: 15,
            stiffness: 100
        });
        opacity.value = withTiming(isOpen ? 0 : 1, {
            duration: 300
        });
    }, [isOpen]);

    const menuStyle = useAnimatedStyle(() => {
        return {
            transform: [getTransformStyle(position, translateValue.value)],
            opacity: opacity.value
        };
    });

    const MenuComponent = ({ children, customButton }) => (
        <View style={overlayStyles.container}>
            {customButton ? (
                <TouchableOpacity onPress={toggleMenu}>
                    {customButton}
                </TouchableOpacity>
            ) : (
                <TouchableOpacity
                    style={overlayStyles.menuButton}
                    onPress={toggleMenu}
                >
                    <Text style={overlayStyles.menuButtonText}>☰</Text>
                </TouchableOpacity>
            )}

            {isOpen && (
                <Animated.View style={[
                    overlayStyles.menuContent,
                    overlayStyles[position],
                    menuStyle
                ]}>
                    {children}
                </Animated.View>
            )}
        </View>
    );

    return [
        isOpen,
        toggleMenu,
        MenuComponent
    ]
};

const overlayStyles = StyleSheet.create({
    container: {
        position: 'relative',
        zIndex: 100,
    },
    menuButton: {
        padding: 10,
        backgroundColor: '#000',
        borderRadius: 25,
        zIndex: 101,
    },
    menuButtonText: {
        color: '#fff',
        fontSize: 24,
    },
    menuContent: {
        position: 'absolute',
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 15,
        minWidth: width * 0.5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 4,
    },
    top: {
        bottom: '20%',
        left: 0,
    },
    bottom: {
        top: '120%',
        left: 0,
    },
    left: {
        top: 0,
        right: '120%',
    },
    right: {
        top: 0,
        left: '120%',
    }
});

export { useOverlayMenu };
