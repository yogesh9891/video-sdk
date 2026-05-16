import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { View, Text, StyleSheet, Vibration } from 'react-native'
import NetInfo from "@react-native-community/netinfo";
import Sound from 'react-native-sound';

// Constants for better maintainability
const CONNECTION_STATUS = {
    STABLE: 'stable',
    BELOW_NORMAL: 'below_normal',
    NO_INTERNET: 'no_internet'
};

const SPEED_CATEGORIES = {
    FAST: 'Fast',
    GOOD: 'Good',
    SLOW: 'Slow',
    VERY_SLOW: 'Very Slow',
    NO_INTERNET: 'No Internet'
};

const ALERT_TYPES = {
    NO_INTERNET: 'no_internet',
    BELOW_NORMAL: 'below_normal'
};

const TIMEOUTS = {
    CONNECTIVITY_TEST: 8000,
    SPEED_TEST: 12000,
    RETRY_INTERVAL: 3000,
    ALERT_INTERVAL: 5000,
    ALERT_THROTTLE: 3000
};

const SPEED_THRESHOLDS = {
    FAST: 1000,
    GOOD: 500,
    SLOW: 100
};

const RESPONSE_TIME_THRESHOLDS = {
    FAST: 1,
    GOOD: 2,
    SLOW: 5
};

const TEST_ENDPOINTS = {
    CONNECTIVITY: [
        'https://www.google.com/generate_204',
        'https://httpbin.org/status/200',
        'https://www.cloudflare.com/cdn-cgi/trace'
    ],
    SPEED: [
        'https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_272x92dp.png',
        'https://httpbin.org/bytes/1024',
        'https://www.cloudflare.com/cdn-cgi/trace'
    ]
};

const VIBRATION_PATTERNS = {
    [ALERT_TYPES.NO_INTERNET]: [0, 500, 200, 500],
    [ALERT_TYPES.BELOW_NORMAL]: [0, 300, 100, 300]
};

const COLORS = {
    FAST: '#00FF00',
    GOOD: '#90EE90',
    SLOW: '#FFA500',
    VERY_SLOW: '#FF6347',
    NO_INTERNET: '#FF0000',
    BELOW_NORMAL: '#FFA500'
};

export default function InternetConnectionJSX() {
    // State management
    const [connectionStatus, setConnectionStatus] = useState(CONNECTION_STATUS.STABLE);
    const [isConnected, setIsConnected] = useState(true);
    const [isInternetReachable, setIsInternetReachable] = useState(true);
    const [internetSpeed, setInternetSpeed] = useState(null);
    const [isTestingSpeed, setIsTestingSpeed] = useState(false);

    // Refs for timers and state management
    const timeoutRef = useRef(null);
    const retryTimeoutRef = useRef(null);
    const speedTestTimeoutRef = useRef(null);
    const lastAlertTimeRef = useRef(0);
    const alertSoundRef = useRef(null);
    const continuousAlertIntervalRef = useRef(null);
    const isAlertingRef = useRef(false);
    const isMountedRef = useRef(true);
    const lastConnectionStateRef = useRef(null);

    // Utility function for safe state updates
    const safeSetState = useCallback((setter, value) => {
        if (isMountedRef.current) {
            setter(value);
        }
    }, []);

    // Enhanced logging function
    const log = useCallback((level, message, data = null) => {
        if (__DEV__) {
            const timestamp = new Date().toISOString();
            const logMessage = `[InternetConnection] ${timestamp} [${level}] ${message}`;

            switch (level) {
                case 'ERROR':
                    // console.error(logMessage, data);
                    break;
                case 'WARN':
                    // console.warn(logMessage, data);
                    break;
                case 'INFO':
                    // console.log(logMessage, data);
                    break;
                default:
                // console.log(logMessage, data);
            }
        }
    }, []);

    // Initialize sound for alerts
    useEffect(() => {
        try {
            // Enable sound in silent mode for alerts
            Sound.setCategory('Playback');
            log('INFO', 'Sound system initialized');
        } catch (error) {
            log('ERROR', 'Failed to initialize sound system', error);
        }

        return () => {
            try {
                if (alertSoundRef.current) {
                    alertSoundRef.current.release();
                }
                // Stop any continuous alerts on cleanup
                stopContinuousAlert();
                isMountedRef.current = false;
                log('INFO', 'Component cleanup completed');
            } catch (error) {
                log('ERROR', 'Error during cleanup', error);
            }
        };
    }, [log]);

    // Stop continuous alert with enhanced error handling
    const stopContinuousAlert = useCallback(() => {
        try {
            if (continuousAlertIntervalRef.current) {
                clearInterval(continuousAlertIntervalRef.current);
                continuousAlertIntervalRef.current = null;
                log('INFO', 'Continuous alert stopped');
            }
            isAlertingRef.current = false;
        } catch (error) {
            log('ERROR', 'Error stopping continuous alert', error);
        }
    }, [log]);

    // Start continuous alert for persistent connection issues
    const startContinuousAlert = useCallback((alertType) => {
        try {
            // Don't start if already alerting or component unmounted
            if (isAlertingRef.current || !isMountedRef.current) {
                return;
            }

            isAlertingRef.current = true;
            log('INFO', `Starting continuous alert for: ${alertType}`);

            // Play initial alert immediately
            playSingleAlert(alertType);

            // Set up continuous alerts
            continuousAlertIntervalRef.current = setInterval(() => {
                if (isMountedRef.current) {
                    playSingleAlert(alertType);
                } else {
                    stopContinuousAlert();
                }
            }, TIMEOUTS.ALERT_INTERVAL);
        } catch (error) {
            log('ERROR', 'Error starting continuous alert', error);
            isAlertingRef.current = false;
        }
    }, [log]);

    // Play a single alert (sound + vibration) with enhanced error handling
    const playSingleAlert = useCallback((alertType) => {
        try {
            // Vibration patterns based on alert type
            const vibrationPattern = VIBRATION_PATTERNS[alertType];
            if (vibrationPattern) {
                Vibration.vibrate(vibrationPattern);
                log('INFO', `Vibration played for: ${alertType}`);
            }

            // Play system beep sound with better error handling
            const playSound = (soundFile, isRetry = false) => {
                try {
                    const sound = new Sound(soundFile, Sound.MAIN_BUNDLE, (error) => {
                        if (error) {
                            log('WARN', `Failed to load sound: ${soundFile}`, error);
                            if (!isRetry) {
                                // Try fallback sound
                                playSound('intenet_loose.mp3', true);
                            }
                        } else {
                            sound.play((success) => {
                                if (success) {
                                    log('INFO', `Sound played successfully: ${soundFile}`);
                                } else {
                                    log('WARN', `Sound playback failed: ${soundFile}`);
                                }
                                try {
                                    sound.release();
                                } catch (releaseError) {
                                    log('ERROR', 'Error releasing sound', releaseError);
                                }
                            });
                        }
                    });
                } catch (soundError) {
                    log('ERROR', 'Sound creation failed', soundError);
                }
            };

            playSound('intenet_loose.mp3');
        } catch (error) {
            log('ERROR', 'Error in playSingleAlert', error);
        }
    }, [log]);

    // Play alert sound and vibration for connection issues (legacy function for single alerts)
    const playConnectionAlert = useCallback((alertType) => {
        try {
            const now = Date.now();
            const timeSinceLastAlert = now - lastAlertTimeRef.current;

            // Throttle alerts to prevent spam
            if (timeSinceLastAlert < TIMEOUTS.ALERT_THROTTLE) {
                return;
            }

            lastAlertTimeRef.current = now;
            playSingleAlert(alertType);
        } catch (error) {
            log('ERROR', 'Error in playConnectionAlert', error);
        }
    }, [playSingleAlert, log]);

    // Categorize speed based on Kbps
    const categorizeSpeed = useCallback((speedKbps) => {
        if (speedKbps > SPEED_THRESHOLDS.FAST) {
            return SPEED_CATEGORIES.FAST;
        } else if (speedKbps > SPEED_THRESHOLDS.GOOD) {
            return SPEED_CATEGORIES.GOOD;
        } else if (speedKbps > SPEED_THRESHOLDS.SLOW) {
            return SPEED_CATEGORIES.SLOW;
        } else {
            return SPEED_CATEGORIES.VERY_SLOW;
        }
    }, []);

    // Categorize speed based on response time
    const categorizeSpeedByTime = useCallback((duration) => {
        if (duration < RESPONSE_TIME_THRESHOLDS.FAST) {
            return SPEED_CATEGORIES.FAST;
        } else if (duration < RESPONSE_TIME_THRESHOLDS.GOOD) {
            return SPEED_CATEGORIES.GOOD;
        } else if (duration < RESPONSE_TIME_THRESHOLDS.SLOW) {
            return SPEED_CATEGORIES.SLOW;
        } else {
            return SPEED_CATEGORIES.VERY_SLOW;
        }
    }, []);

    // Test internet speed with better connectivity validation
    const testInternetSpeed = useCallback(async () => {
        if (!isMountedRef.current) return;

        safeSetState(setIsTestingSpeed, true);
        log('INFO', 'Starting internet speed test');

        try {
            // First verify we have real internet connectivity
            const hasRealInternet = await testInternetConnectivity();
            if (!hasRealInternet) {
                safeSetState(setInternetSpeed, {
                    kbps: null,
                    category: SPEED_CATEGORIES.NO_INTERNET,
                    error: true
                });
                safeSetState(setIsTestingSpeed, false);
                return;
            }

            // Clear any existing speed test timeout
            if (speedTestTimeoutRef.current) {
                clearTimeout(speedTestTimeoutRef.current);
            }

            const startTime = Date.now();

            // Create a timeout promise for speed test
            const timeoutPromise = new Promise((_, reject) => {
                speedTestTimeoutRef.current = setTimeout(() => {
                    reject(new Error('Speed test timeout'));
                }, TIMEOUTS.SPEED_TEST);
            });

            let successfulTest = null;

            // Test with multiple endpoints for better accuracy
            for (const endpoint of TEST_ENDPOINTS.SPEED) {
                try {
                    const cacheBuster = `?t=${Date.now()}&r=${Math.random()}`;
                    const fetchPromise = fetch(`${endpoint}${cacheBuster}`, {
                        method: 'GET',
                        cache: 'no-store',
                        headers: {
                            'Cache-Control': 'no-cache, no-store, must-revalidate',
                            'Pragma': 'no-cache',
                            'Expires': '0'
                        },
                    });

                    const response = await Promise.race([fetchPromise, timeoutPromise]);

                    if (response && response.ok) {
                        successfulTest = response;
                        break; // Use first successful test
                    }
                } catch (endpointError) {
                    log('WARN', `Speed test endpoint failed: ${endpoint}`, endpointError);
                    continue; // Try next endpoint
                }
            }

            // Clear timeout if any test succeeded
            if (speedTestTimeoutRef.current) {
                clearTimeout(speedTestTimeoutRef.current);
                speedTestTimeoutRef.current = null;
            }

            if (successfulTest && isMountedRef.current) {
                const endTime = Date.now();
                const duration = (endTime - startTime) / 1000; // Convert to seconds

                // Get content length from response headers
                const contentLength = successfulTest.headers.get('content-length');
                if (contentLength) {
                    const bytes = parseInt(contentLength);
                    const bits = bytes * 8;
                    const speedKbps = (bits / duration) / 1000; // Convert to Kbps
                    const category = categorizeSpeed(speedKbps);

                    safeSetState(setInternetSpeed, {
                        kbps: Math.round(speedKbps),
                        category: category
                    });

                    log('INFO', `Speed test completed: ${Math.round(speedKbps)} Kbps (${category})`);
                } else {
                    // Fallback speed estimation based on response time
                    const category = categorizeSpeedByTime(duration);

                    safeSetState(setInternetSpeed, {
                        kbps: null,
                        category: category,
                        responseTime: Math.round(duration * 1000) // ms
                    });

                    log('INFO', `Speed test completed (time-based): ${category} (${Math.round(duration * 1000)}ms)`);
                }
            } else {
                // All speed tests failed
                safeSetState(setInternetSpeed, {
                    kbps: null,
                    category: SPEED_CATEGORIES.NO_INTERNET,
                    error: true
                });
                log('WARN', 'All speed tests failed');
            }
        } catch (error) {
            log('ERROR', 'Speed test error', error);
            // Clear timeout on error
            if (speedTestTimeoutRef.current) {
                clearTimeout(speedTestTimeoutRef.current);
                speedTestTimeoutRef.current = null;
            }
            safeSetState(setInternetSpeed, {
                kbps: null,
                category: SPEED_CATEGORIES.NO_INTERNET,
                error: true
            });
        } finally {
            safeSetState(setIsTestingSpeed, false);
        }
    }, [testInternetConnectivity, safeSetState, log, categorizeSpeed, categorizeSpeedByTime]);

    // Test actual internet connectivity with multiple endpoints
    const testInternetConnectivity = useCallback(async () => {
        try {
            // Clear any existing timeout
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }

            // Create a timeout promise
            const timeoutPromise = new Promise((_, reject) => {
                timeoutRef.current = setTimeout(() => {
                    reject(new Error('Connectivity test timeout'));
                }, TIMEOUTS.CONNECTIVITY_TEST);
            });

            // Try each endpoint with cache busting
            for (const endpoint of TEST_ENDPOINTS.CONNECTIVITY) {
                try {
                    const cacheBuster = `?t=${Date.now()}&r=${Math.random()}`;
                    const fetchPromise = fetch(`${endpoint}${cacheBuster}`, {
                        method: 'GET',
                        cache: 'no-store',
                        headers: {
                            'Cache-Control': 'no-cache, no-store, must-revalidate',
                            'Pragma': 'no-cache',
                            'Expires': '0'
                        },
                        timeout: TIMEOUTS.CONNECTIVITY_TEST,
                    });

                    const response = await Promise.race([fetchPromise, timeoutPromise]);

                    if (response && response.ok) {
                        // Clear timeout if any test succeeded
                        if (timeoutRef.current) {
                            clearTimeout(timeoutRef.current);
                            timeoutRef.current = null;
                        }
                        log('INFO', `Connectivity test successful: ${endpoint}`);
                        return true;
                    }
                } catch (endpointError) {
                    log('WARN', `Connectivity test endpoint failed: ${endpoint}`, endpointError);
                    continue; // Continue to next endpoint
                }
            }

            // If all endpoints failed
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
                timeoutRef.current = null;
            }
            log('WARN', 'All connectivity tests failed');
            return false;
        } catch (error) {
            log('ERROR', 'Connectivity test error', error);
            // Clear timeout on error
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
                timeoutRef.current = null;
            }
            return false;
        }
    }, [log]);

    // Check connection quality and internet reachability with enhanced state management
    const checkConnectionStatus = useCallback(async (netInfoState) => {
        if (!isMountedRef.current) return;

        try {
            const currentState = JSON.stringify({
                isConnected: netInfoState.isConnected,
                type: netInfoState.type,
                generation: netInfoState.details?.cellularGeneration
            });

            // Skip if state hasn't changed
            if (lastConnectionStateRef.current === currentState) {
                return;
            }
            lastConnectionStateRef.current = currentState;

            safeSetState(setIsConnected, netInfoState.isConnected);
            log('INFO', `Connection state changed: ${netInfoState.type} - ${netInfoState.isConnected ? 'Connected' : 'Disconnected'}`);

            if (!netInfoState.isConnected) {
                safeSetState(setConnectionStatus, CONNECTION_STATUS.NO_INTERNET);
                safeSetState(setIsInternetReachable, false);
                // Start continuous alert for no connection
                startContinuousAlert(ALERT_TYPES.NO_INTERNET);
                return;
            }

            // Test actual internet connectivity
            const hasInternet = await testInternetConnectivity();
            safeSetState(setIsInternetReachable, hasInternet);

            if (!hasInternet) {
                safeSetState(setConnectionStatus, CONNECTION_STATUS.NO_INTERNET);
                // Start continuous alert for no internet
                startContinuousAlert(ALERT_TYPES.NO_INTERNET);
                return;
            }

            // Determine connection quality based on connection details
            if (netInfoState.type === 'wifi') {
                safeSetState(setConnectionStatus, CONNECTION_STATUS.STABLE);
                // Stop any continuous alerts since connection is stable
                stopContinuousAlert();
                // Test speed for stable connections
                await testInternetSpeed();
            } else if (netInfoState.type === 'cellular') {
                // Check cellular connection strength if available
                if (netInfoState.details && netInfoState.details.cellularGeneration) {
                    const generation = netInfoState.details.cellularGeneration;
                    if (generation === '4g' || generation === '5g') {
                        safeSetState(setConnectionStatus, CONNECTION_STATUS.STABLE);
                        // Stop any continuous alerts since connection is stable
                        stopContinuousAlert();
                        // Test speed for stable cellular connections
                        await testInternetSpeed();
                    } else {
                        safeSetState(setConnectionStatus, CONNECTION_STATUS.BELOW_NORMAL);
                        // Start continuous alert for poor connection
                        startContinuousAlert(ALERT_TYPES.BELOW_NORMAL);
                    }
                } else {
                    // Default to below normal for cellular without generation info
                    safeSetState(setConnectionStatus, CONNECTION_STATUS.BELOW_NORMAL);
                    // Start continuous alert for poor connection
                    startContinuousAlert(ALERT_TYPES.BELOW_NORMAL);
                }
            } else {
                // Other connection types (ethernet, etc.)
                safeSetState(setConnectionStatus, CONNECTION_STATUS.STABLE);
                // Stop any continuous alerts since connection is stable
                stopContinuousAlert();
                // Test speed for stable connections
                await testInternetSpeed();
            }
        } catch (error) {
            log('ERROR', 'Error in checkConnectionStatus', error);
        }
    }, [testInternetConnectivity, testInternetSpeed, startContinuousAlert, stopContinuousAlert, safeSetState, log]);

    // Retry internet connectivity test with enhanced error handling
    const retryConnectivityTest = useCallback(() => {
        try {
            if (retryTimeoutRef.current) {
                clearTimeout(retryTimeoutRef.current);
            }

            retryTimeoutRef.current = setTimeout(async () => {
                if (!isMountedRef.current) return;

                try {
                    const hasInternet = await testInternetConnectivity();
                    safeSetState(setIsInternetReachable, hasInternet);

                    if (!hasInternet && isConnected) {
                        safeSetState(setConnectionStatus, CONNECTION_STATUS.NO_INTERNET);
                        // Start continuous alert for no internet during retry
                        startContinuousAlert(ALERT_TYPES.NO_INTERNET);
                    } else if (hasInternet && isConnected) {
                        // Re-check connection quality
                        const netInfoState = await NetInfo.fetch();
                        await checkConnectionStatus(netInfoState);
                    }
                } catch (error) {
                    log('ERROR', 'Error in retry connectivity test', error);
                }
            }, TIMEOUTS.RETRY_INTERVAL);
        } catch (error) {
            log('ERROR', 'Error setting up retry connectivity test', error);
        }
    }, [testInternetConnectivity, checkConnectionStatus, startContinuousAlert, safeSetState, log]);

    useEffect(() => {
        let unsubscribe;

        try {
            // Subscribe to network state changes
            unsubscribe = NetInfo.addEventListener(async (state) => {
                try {
                    await checkConnectionStatus(state);

                    // If connected but no internet, start retry mechanism
                    if (state.isConnected && !isInternetReachable) {
                        retryConnectivityTest();
                    }
                } catch (error) {
                    log('ERROR', 'Error in network state listener', error);
                }
            });

            // Get initial network state and test connectivity
            const initializeConnection = async () => {
                try {
                    const netInfoState = await NetInfo.fetch();
                    await checkConnectionStatus(netInfoState);
                    log('INFO', 'Initial connection check completed');
                } catch (error) {
                    log('ERROR', 'Error during initial connection check', error);
                }
            };

            initializeConnection();
        } catch (error) {
            log('ERROR', 'Error setting up network listener', error);
        }

        return () => {
            try {
                if (unsubscribe) {
                    unsubscribe();
                }
                if (timeoutRef.current) {
                    clearTimeout(timeoutRef.current);
                }
                if (retryTimeoutRef.current) {
                    clearTimeout(retryTimeoutRef.current);
                }
                if (speedTestTimeoutRef.current) {
                    clearTimeout(speedTestTimeoutRef.current);
                }
                // Stop continuous alerts on cleanup
                stopContinuousAlert();
                log('INFO', 'Network listener cleanup completed');
            } catch (error) {
                log('ERROR', 'Error during cleanup', error);
            }
        };
    }, [checkConnectionStatus, retryConnectivityTest, stopContinuousAlert, log]);

    // Memoized background color calculation
    const backgroundColor = useMemo(() => {
        switch (connectionStatus) {
            case CONNECTION_STATUS.STABLE:
                // Color based on speed for stable connections
                if (internetSpeed) {
                    if (internetSpeed.error) {
                        return COLORS.NO_INTERNET;
                    }
                    switch (internetSpeed.category) {
                        case SPEED_CATEGORIES.FAST:
                            return COLORS.FAST;
                        case SPEED_CATEGORIES.GOOD:
                            return COLORS.GOOD;
                        case SPEED_CATEGORIES.SLOW:
                            return COLORS.SLOW;
                        case SPEED_CATEGORIES.VERY_SLOW:
                            return COLORS.VERY_SLOW;
                        case SPEED_CATEGORIES.NO_INTERNET:
                            return COLORS.NO_INTERNET;
                        default:
                            return COLORS.FAST;
                    }
                }
                return COLORS.FAST;
            case CONNECTION_STATUS.BELOW_NORMAL:
                return COLORS.BELOW_NORMAL;
            case CONNECTION_STATUS.NO_INTERNET:
                return COLORS.NO_INTERNET;
            default:
                return COLORS.FAST;
        }
    }, [connectionStatus, internetSpeed]);

    // Memoized status text calculation
    const statusText = useMemo(() => {
        switch (connectionStatus) {
            case CONNECTION_STATUS.STABLE:
                if (isTestingSpeed) {
                    return 'Testing Speed...';
                }
                if (internetSpeed) {
                    if (internetSpeed.error) {
                        return 'No Internet Connection';
                    }
                    if (internetSpeed.kbps) {
                        return `Internet Speed: ${internetSpeed.kbps} Kbps (${internetSpeed.category})`;
                    } else if (internetSpeed.responseTime) {
                        return `Internet Speed: ${internetSpeed.category} (${internetSpeed.responseTime}ms)`;
                    } else {
                        return `Internet Speed: ${internetSpeed.category}`;
                    }
                }
                return 'Internet Connected';
            case CONNECTION_STATUS.BELOW_NORMAL:
                return 'Unstable Internet Connection (Try to reconnect/restart the app)';
            case CONNECTION_STATUS.NO_INTERNET:
                return 'Unstable Internet Connection (Try to reconnect/restart the app)';
            default:
                return 'Unstable Internet Connection (Try to reconnect/restart the app)';
        }
    }, [connectionStatus, isTestingSpeed, internetSpeed]);

    // Early return for stable connections
    if (connectionStatus === CONNECTION_STATUS.STABLE) {
        return null;
    }

    return (
        <View style={[styles.slimContainer, { backgroundColor }]}>
            <Text style={styles.slimStatusText}>{statusText}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    slimContainer: {
        position: 'absolute',
        top: 40,
        left: 16,
        right: 16,
        zIndex: 1000,
        borderRadius: 20,
        paddingVertical: 6,
        paddingHorizontal: 14,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 5,
        elevation: 4,
        minHeight: 36,
    },
    slimStatusText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
        letterSpacing: 0.2,
    },
});