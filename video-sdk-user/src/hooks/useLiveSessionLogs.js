import { useState, useRef, useCallback } from "react";
import NetInfo from "@react-native-community/netinfo";
import axios from "axios";
import { MICRO_SERVICES_URI } from "../utils/constant";

export const useLiveSessionLogs = () => {
    const intervalRef = useRef(null);
    const [isTracking, setIsTracking] = useState(false);
    const additionalDataRef = useRef({});

    // Lightweight speed test function
    const measureConnectionSpeed = useCallback(async () => {
        try {
            const startTime = Date.now();
            const testEndpoint = `https://httpbin.org/bytes/1024?t=${Date.now()}`;

            const response = await Promise.race([
                fetch(testEndpoint, {
                    method: 'GET',
                    cache: 'no-store',
                    headers: {
                        'Cache-Control': 'no-cache, no-store, must-revalidate',
                    },
                }),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Speed test timeout')), 5000)
                )
            ]);

            const endTime = Date.now();
            const duration = (endTime - startTime) / 1000; // Convert to seconds

            if (response && response.ok) {
                const contentLength = response.headers.get('content-length');
                if (contentLength) {
                    const bytes = parseInt(contentLength);
                    const bits = bytes * 8;
                    const speedKbps = (bits / duration) / 1000; // Convert to Kbps
                    return {
                        speedKbps: Math.round(speedKbps),
                        responseTimeMs: Math.round(duration * 1000),
                    };
                } else {
                    // Fallback: return response time only
                    return {
                        speedKbps: null,
                        responseTimeMs: Math.round(duration * 1000),
                    };
                }
            }
        } catch (error) {
            // Return null values if speed test fails
            return {
                speedKbps: null,
                responseTimeMs: null,
                error: error.message,
            };
        }

        return {
            speedKbps: null,
            responseTimeMs: null,
        };
    }, []);

    const sendLog = useCallback(async (additionalData = {}) => {
        try {
            // Get current internet connection status
            const netInfoState = await NetInfo.fetch();

            // Measure connection speed (non-blocking, with timeout)
            const speedData = await measureConnectionSpeed();

            const logData = {
                isConnected: netInfoState.isConnected,
                isInternetReachable: netInfoState.isInternetReachable,
                type: netInfoState.type,
                speedKbps: speedData.speedKbps,
                responseTimeMs: speedData.responseTimeMs,
                timestamp: new Date().toISOString(),
                ...additionalData,
                ...netInfoState.details || {}
            };

            // Send log to server
            await axios.post(`${MICRO_SERVICES_URI}/api/logs/add`, {
                logType: "user_session_tracking",
                logData: logData,
            }, {
                headers: {
                    'Content-Type': 'application/json',
                },
            });
        } catch (error) {
            // Silently fail - don't interrupt the tracking
            console.debug('Error sending log:', error);
        }
    }, [measureConnectionSpeed]);

    const startTrackNow = useCallback((data = {}) => {
        additionalDataRef.current = data;

        // Clear any existing interval
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
        }

        // Send initial log immediately
        sendLog(data);

        // Set up interval to send logs every 5 seconds
        intervalRef.current = setInterval(() => {
            sendLog(additionalDataRef.current);
        }, 5000);

        setIsTracking(true);
    }, [sendLog]);

    const unmountTrackNow = useCallback(() => {
        try {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            setIsTracking(false);
            additionalDataRef.current = {};
        } catch (error) {
            console.error('Error unmounting track now:', error);
        }
    }, []);

    return [startTrackNow, unmountTrackNow];
};
