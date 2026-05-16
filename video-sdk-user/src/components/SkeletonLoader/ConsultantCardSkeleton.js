import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Platform } from 'react-native';
import { responsiveWidth } from 'react-native-responsive-dimensions';
import COLORS from '../../constants/Colors';

const ConsultantCardSkeleton = () => {
  const shimmerAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shimmer = () => {
      Animated.sequence([
        Animated.timing(shimmerAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnimation, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]).start(() => shimmer());
    };
    shimmer();
  }, [shimmerAnimation]);

  const shimmerStyle = {
    opacity: shimmerAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 0.7],
    }),
  };

  return (
    <View style={styles.container}>
      {/* Profile Image Skeleton */}
      <View style={styles.profileImageContainer}>
        <Animated.View style={[styles.profileImage, shimmerStyle]} />
      </View>

      {/* Content Container */}
      <View style={styles.contentContainer}>
        {/* Header Row */}
        <View style={styles.headerRow}>
          <View style={styles.nameContainer}>
            <Animated.View style={[styles.nameSkeleton, shimmerStyle]} />
            <Animated.View style={[styles.onlineIndicator, shimmerStyle]} />
          </View>
          <Animated.View style={[styles.priceSkeleton, shimmerStyle]} />
        </View>

        {/* Rating Row */}
        <View style={styles.ratingRow}>
          <Animated.View style={[styles.starSkeleton, shimmerStyle]} />
          <Animated.View style={[styles.ratingTextSkeleton, shimmerStyle]} />
        </View>

        {/* Expertise Row */}
        <View style={styles.expertiseRow}>
          <Animated.View style={[styles.expertiseSkeleton, shimmerStyle]} />
          <Animated.View style={[styles.expertiseSkeleton2, shimmerStyle]} />
        </View>

        {/* Language Row */}
        <View style={styles.languageRow}>
          <Animated.View style={[styles.languageSkeleton, shimmerStyle]} />
          <Animated.View style={[styles.languageSkeleton2, shimmerStyle]} />
        </View>

        {/* Bottom Row */}
        <View style={styles.bottomRow}>
          <Animated.View style={[styles.experienceSkeleton, shimmerStyle]} />
          <Animated.View style={[styles.buttonSkeleton, shimmerStyle]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: COLORS.WHITE,
    borderWidth: 0.5,
    borderColor: 'rgba(74, 74, 74, 0.50)',
    minHeight: 120,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  profileImageContainer: {
    width: responsiveWidth(30),
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    overflow: 'hidden',
  },
  profileImage: {
    width: '100%',
    height: 120,
    backgroundColor: '#E0E0E0',
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderLeftWidth: 1,
    borderColor: COLORS.WHITE,
    justifyContent: 'space-between',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  nameSkeleton: {
    height: 18,
    width: 120,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
  },
  onlineIndicator: {
    height: 10,
    width: 10,
    borderRadius: 5,
    backgroundColor: '#E0E0E0',
    marginLeft: 8,
  },
  priceSkeleton: {
    height: 16,
    width: 60,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  starSkeleton: {
    height: 16,
    width: 80,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
  },
  ratingTextSkeleton: {
    height: 12,
    width: 40,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    marginLeft: 8,
  },
  expertiseRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  expertiseSkeleton: {
    height: 14,
    width: 80,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
  },
  expertiseSkeleton2: {
    height: 14,
    width: 60,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    marginLeft: 4,
  },
  languageRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  languageSkeleton: {
    height: 14,
    width: 70,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
  },
  languageSkeleton2: {
    height: 14,
    width: 50,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    marginLeft: 4,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  experienceSkeleton: {
    height: 14,
    width: 100,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
  },
  buttonSkeleton: {
    height: 32,
    width: 80,
    backgroundColor: '#E0E0E0',
    borderRadius: 8,
  },
});

export default ConsultantCardSkeleton;
