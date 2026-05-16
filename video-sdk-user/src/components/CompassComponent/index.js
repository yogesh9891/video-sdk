import React, { useEffect, useState } from "react";
import CompassHeading from "react-native-compass-heading";
import { View, Text, StyleSheet, Image, Animated, ImageBackground } from "react-native";
import IMAGES from "../../constants/Images";
import FONTS from "../../constants/Fonts";
import { responsiveHeight, responsiveWidth } from "react-native-responsive-dimensions";
 
const Compass = ({setValue,setDegree}) => {
    const [heading, setHeading] = useState(0);
    const rotateValue = new Animated.Value(0);
 
    useEffect(() => {
        const degreeUpdateRate = 1;
 
        CompassHeading.start(degreeUpdateRate, ({ heading, accuracy }) => {
            console.log("CompassHeading: ", heading, accuracy);
            setHeading(heading);
            setDegree(heading);
            // Rotate the compass image
            Animated.timing(rotateValue, {
                toValue: heading,
                duration: 100,
                useNativeDriver: false,
            }).start();
        });
 
        return () => {
            CompassHeading.stop();
        };
    }, []);
 
    const rotateStyle = {
        transform: [{ rotate: `${-heading}deg` }],
    };
 
    const getCardinalDirection = () => {
        const directions = ["N","NNE", "NE","ENE", "E","ESE", "ESE","SE", "SSE","S","SSW", "SW","WSW", "W","WNW", "NW","NNW"];
        const index = Math.round(heading / 22.5) % 16;
        setValue(directions[index]);
        return directions[index];
    };
 
    return (
        <View style={styles.container}>
           
            <View style={styles.compassContainer}>
            {/* <ImageBackground source={IMAGES.VA}> */}
                <Animated.Image
                    source={IMAGES.VASTU_COMPASS_IMAGE1}
                    style={[styles.compassImage, rotateStyle]}
                    resizeMode={'contain'}
                />
                {/* </ImageBackground> */}
            </View>
            <Text style={styles.headingValue}>{`${heading.toFixed(0)}`}&deg;{` ${getCardinalDirection()}`}</Text>
            <Text
                style={styles.cardinalDirection}
            ></Text>
        </View>
    );
};
 
const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        // backgroundColor: "#f5f5f5",
    },
    appName: {
        fontSize: 24,
        fontWeight: "bold",
        marginBottom: 10,
        color: "#333",
    },
    compassContainer: {
        // flex:1,
        marginTop:70,
        width: responsiveWidth(30),
        height: responsiveHeight(30),
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#020202",
        borderRadius: 200,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
        elevation: 5,
        paddingBottom:20
    },
    compassImage: {
        width: responsiveWidth(75),
        height: responsiveHeight(75),
        
    },
    headingValue: {
        marginTop:40,
        
        fontFamily:FONTS.FONT_REGULAR,
        fontSize:36,
        color:'#FFF'
        // fontSize: 18,
        // color: "#555",
    },
    cardinalDirection: {
        fontSize: 18,
        marginTop: 10,
        color: "#555",
    },
});
 
export default Compass;