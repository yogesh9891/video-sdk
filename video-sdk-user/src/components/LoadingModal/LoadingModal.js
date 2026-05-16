/**
 * Unified Loading Modal Component
 * 
 * A standardized loading modal component that consolidates all loading state
 * implementations across the app. Supports multiple variants and customization.
 */

import React from 'react';
import {
    View,
    Text,
    Modal,
    ActivityIndicator,
    StyleSheet,
    Platform,
} from 'react-native';
import COLORS from '../../constants/Colors';

/**
 * Loading Modal Component
 * 
 * @param {object} props
 * @param {boolean} props.visible - Whether the modal is visible
 * @param {string} props.message - Loading message text
 * @param {string} props.variant - Loading variant: 'default' | 'overlay' | 'minimal'
 * @param {string} props.size - Spinner size: 'small' | 'large'
 * @param {string} props.color - Spinner color
 * @param {boolean} props.transparent - Whether overlay is transparent
 * @param {object} props.style - Custom container style
 * @param {object} props.contentStyle - Custom content style
 * @param {object} props.textStyle - Custom text style
 * @param {boolean} props.showMessage - Whether to show message text
 * @param {React.ReactNode} props.children - Optional custom content
 */
const LoadingModal = ({
    visible = false,
    message = 'Processing your request...',
    variant = 'default',
    size = 'large',
    color = null,
    transparent = true,
    style = {},
    contentStyle = {},
    textStyle = {},
    showMessage = true,
    children = null,
    ...otherProps
}) => {
    // Determine spinner color based on variant
    const getSpinnerColor = () => {
        if (color) return color;
        
        switch (variant) {
            case 'overlay':
                return '#fff';
            case 'minimal':
                return COLORS.PRIMARY_COLOR || '#D32F2F';
            default:
                return '#0000ff';
        }
    };

    // Get variant-specific styles
    const getVariantStyles = () => {
        switch (variant) {
            case 'overlay':
                return {
                    overlay: styles.overlayDark,
                    content: styles.contentOverlay,
                    text: styles.textLight,
                };
            case 'minimal':
                return {
                    overlay: styles.overlayMinimal,
                    content: styles.contentMinimal,
                    text: styles.textDark,
                };
            default:
                return {
                    overlay: styles.overlayDefault,
                    content: styles.contentDefault,
                    text: styles.textDark,
                };
        }
    };

    const variantStyles = getVariantStyles();
    const spinnerColor = getSpinnerColor();

    if (!visible) return null;

    return (
        <Modal
            transparent={transparent}
            visible={visible}
            animationType="fade"
            statusBarTranslucent={true}
            {...otherProps}
        >
            <View style={[styles.overlay, variantStyles.overlay, style]}>
                <View style={[styles.content, variantStyles.content, contentStyle]}>
                    <ActivityIndicator
                        size={size}
                        color={spinnerColor}
                        style={styles.spinner}
                    />
                    {showMessage && message && (
                        <Text style={[styles.message, variantStyles.text, textStyle]}>
                            {message}
                        </Text>
                    )}
                    {children}
                </View>
            </View>
        </Modal>
    );
};

/**
 * Simple Loading Overlay Component
 * For use when you need a full-screen loading overlay
 */
export const LoadingOverlay = ({
    visible = false,
    message = 'Please Wait',
    ...props
}) => {
    return (
        <LoadingModal
            visible={visible}
            message={message}
            variant="overlay"
            {...props}
        />
    );
};

/**
 * Minimal Loading Modal Component
 * Lightweight loading modal with minimal styling
 */
export const MinimalLoadingModal = ({
    visible = false,
    message = 'Loading...',
    ...props
}) => {
    return (
        <LoadingModal
            visible={visible}
            message={message}
            variant="minimal"
            {...props}
        />
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    overlayDefault: {
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
    },
    overlayDark: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
    },
    overlayMinimal: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    content: {
        padding: 30,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 200,
    },
    contentDefault: {
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
    },
    contentOverlay: {
        backgroundColor: 'transparent',
    },
    contentMinimal: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        padding: 20,
    },
    spinner: {
        marginBottom: 20,
    },
    message: {
        fontSize: 16,
        textAlign: 'center',
        marginTop: 10,
    },
    textDark: {
        color: '#333',
        fontWeight: '600',
    },
    textLight: {
        color: '#fff',
        fontSize: 14,
    },
});

export default LoadingModal;

