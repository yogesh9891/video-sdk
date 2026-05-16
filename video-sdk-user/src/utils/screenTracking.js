import { useRef, useCallback } from 'react';

/**
 * Screen tracking utilities
 * Functions to automatically track screen views using React Navigation
 */

/**
 * Get current route name from navigation state
 * Handles nested navigators recursively
 * @param {Object} state - Navigation state
 * @returns {string|null} - Current route name or null
 */
export const getCurrentRouteName = (state) => {
    if (!state || typeof state.index !== 'number') {
        return null;
    }

    const route = state.routes[state.index];

    // If route has nested state, recurse
    if (route.state) {
        return getCurrentRouteName(route.state);
    }

    return route.name;
};

/**
 * Get full route path (for nested navigators)
 * @param {Object} state - Navigation state
 * @param {Array} path - Current path array (for recursion)
 * @returns {Array} - Array of route names representing the full path
 */
export const getRoutePath = (state, path = []) => {
    if (!state || typeof state.index !== 'number') {
        return path;
    }

    const route = state.routes[state.index];
    const newPath = [...path, route.name];

    if (route.state) {
        return getRoutePath(route.state, newPath);
    }

    return newPath;
};

/**
 * Hook to create screen tracking handlers for NavigationContainer
 * @param {Object} navigationRef - Navigation container ref
 * @param {Function} logScreenView - Function to log screen view
 * @returns {Object} - Object with onReady and onStateChange handlers
 */
export const useScreenTracking = (navigationRef, logScreenView) => {
    const routeNameRef = useRef(null);

    // Handle navigation state changes
    const onStateChange = useCallback((state) => {
        console.log('[Screen Tracking] onStateChange called', { state: !!state });
        try {
            if (!state) {
                console.log('[Screen Tracking] No state provided');
                return;
            }

            const previousRouteName = routeNameRef.current;
            const currentRouteName = getCurrentRouteName(state);
            
            console.log('[Screen Tracking] Route check:', {
                previous: previousRouteName,
                current: currentRouteName,
                willTrack: previousRouteName !== currentRouteName && currentRouteName
            });

            // Only track if route actually changed
            if (previousRouteName !== currentRouteName && currentRouteName) {
                // Get current route params
                const currentRoute = navigationRef?.getCurrentRoute();
                const routeParams = currentRoute?.params || {};

                // Get route path for nested navigators
                const routePath = getRoutePath(state);
                const fullPath = routePath.join('/');

                console.log('[Screen Tracking] Screen changed:', {
                    from: previousRouteName,
                    to: currentRouteName,
                    path: fullPath
                });

                // Log screen view (non-blocking)
                if (logScreenView && typeof logScreenView === 'function') {
                    logScreenView(currentRouteName, {
                        route_path: fullPath,
                        route_params: routeParams,
                        timestamp: new Date().toISOString()
                    }).catch((error) => {
                        // Silently fail - don't block navigation
                        console.debug('[Screen Tracking] Error logging screen view:', error);
                    });
                } else {
                    console.warn('[Screen Tracking] logScreenView is not a function:', typeof logScreenView);
                }

                routeNameRef.current = currentRouteName;
            }
        } catch (error) {
            console.debug('[Screen Tracking] Error in onStateChange:', error);
        }
    }, [navigationRef, logScreenView]);

    // Handle navigation ready
    const onReady = useCallback(() => {
        console.log('[Screen Tracking] onReady called', { 
            hasRef: !!navigationRef,
            isReady: navigationRef?.isReady() 
        });
        try {
            if (!navigationRef?.isReady()) {
                console.log('[Screen Tracking] Navigation not ready yet');
                return;
            }

            const initialState = navigationRef.getRootState();
            if (!initialState) {
                return;
            }

            const initialRouteName = getCurrentRouteName(initialState);
            if (initialRouteName) {
                routeNameRef.current = initialRouteName;
                const initialRoute = navigationRef.getCurrentRoute();
                const initialParams = initialRoute?.params || {};
                
                // Get route path
                const routePath = getRoutePath(initialState);
                const fullPath = routePath.join('/');

                console.log('[Screen Tracking] Initial screen:', {
                    screen: initialRouteName,
                    path: fullPath
                });

                // Track initial screen after a short delay
                setTimeout(() => {
                    if (logScreenView && typeof logScreenView === 'function') {
                        logScreenView(initialRouteName, {
                            route_path: fullPath,
                            route_params: initialParams,
                            timestamp: new Date().toISOString()
                        }).catch(() => {});
                    } else {
                        console.warn('[Screen Tracking] logScreenView is not a function:', typeof logScreenView);
                    }
                }, 100);
            }
        } catch (error) {
            console.debug('[Screen Tracking] Error in onReady:', error);
        }
    }, [navigationRef, logScreenView]);

    return { onReady, onStateChange };
};

