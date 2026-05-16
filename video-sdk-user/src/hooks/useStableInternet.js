import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { AppState, View, Text, StyleSheet } from "react-native";
import COLORS from "../constants/Colors";

const StableInternet = () => {
    const [isStable, setIsStable] = useState(true);
    const intervalRef = useRef(null);

    const clearExistingInterval = () => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
    };

    const checkInternetStability = async () => {
        const startTime = Date.now();
        try {
            const response = await axios.head("https://www.google.com");
            const latency = Date.now() - startTime;
            if (response.status === 200 && latency < 1000) {
                setIsStable(true);
                clearExistingInterval();
                intervalRef.current = setInterval(checkInternetStability, 15000);
            } else {
                setIsStable(false);
                clearExistingInterval();
                intervalRef.current = setInterval(checkInternetStability, 5000);
            }
        } catch (error) {
            setIsStable(false);
            clearExistingInterval();
            intervalRef.current = setInterval(checkInternetStability, 3000);
        }
    };

    useEffect(() => {
        checkInternetStability(); // Initial check

        const appStateListener = AppState.addEventListener("change", (state) => {
            if (state === "active") checkInternetStability();
        });

        return () => {
            clearExistingInterval();
            appStateListener.remove();
        };
    }, []);

    if (!isStable) {
        return (
            <View style={styles.container}>
                <Text style={styles.text}>Your connectivity is poor</Text>
            </View>
        );
    }

    return null;
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: COLORS.PRIMARY_COLOR,
        padding: 4,
        alignItems: 'center'
    },
    text: {
        color: '#ffffff',
        fontSize: 12,
        fontWeight: '600'
    }
});

export default StableInternet;
