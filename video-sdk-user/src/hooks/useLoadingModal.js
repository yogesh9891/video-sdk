/**
 * useLoadingModal Hook
 * 
 * A hook that provides a simple API for managing loading modal state.
 * Consolidates the useLoader hook pattern with the unified LoadingModal.
 */

import { useState, useCallback } from 'react';
import LoadingModal from '../components/LoadingModal/LoadingModal';

/**
 * useLoadingModal Hook
 * 
 * @param {object} options - Initial options
 * @param {string} options.message - Default loading message
 * @param {string} options.variant - Default variant
 * @returns {[boolean, function, function, React.Component]} - [isVisible, show, hide, ModalComponent]
 */
export const useLoadingModal = ({
    message = 'Processing your request...',
    variant = 'default',
} = {}) => {
    const [isVisible, setIsVisible] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState(message);
    const [loadingVariant, setLoadingVariant] = useState(variant);

    const show = useCallback((options = {}) => {
        if (options.message) {
            setLoadingMessage(options.message);
        }
        if (options.variant) {
            setLoadingVariant(options.variant);
        }
        setIsVisible(true);
    }, []);

    const hide = useCallback(() => {
        setIsVisible(false);
    }, []);

    const ModalComponent = useCallback(({ children, ...props }) => {
        return (
            <LoadingModal
                visible={isVisible}
                message={loadingMessage}
                variant={loadingVariant}
                {...props}
            >
                {children}
            </LoadingModal>
        );
    }, [isVisible, loadingMessage, loadingVariant]);

    return [isVisible, show, hide, ModalComponent];
};

export default useLoadingModal;

