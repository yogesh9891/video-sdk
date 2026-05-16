import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import COLORS from '../../constants/Colors';

const HeaderSkeleton = () => {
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
    <>
      {/* Search Bar and Filter Button */}
      <View style={styles.searchContainer}>
        <Animated.View style={[styles.searchBar, shimmerStyle]} />
        <Animated.View style={[styles.filterButton, shimmerStyle]} />
      </View>

      {/* Category Pills */}
      <View style={styles.categoryContainer}>
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <Animated.View
            key={item}
            style={[styles.categoryPill, shimmerStyle]}
          />
        ))}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    gap: 20,
    marginVertical: 10,
  },
  searchBar: {
    flex: 1,
    height: 50,
    backgroundColor: '#E0E0E0',
    borderRadius: 12,
  },
  filterButton: {
    width: 50,
    height: 50,
    backgroundColor: '#E0E0E0',
    borderRadius: 25,
  },
  categoryContainer: {
    flexDirection: 'row',
    marginVertical: 8,
    marginLeft: 20,
    gap: 10,
  },
  categoryPill: {
    height: 40,
    width: 90,
    backgroundColor: '#E0E0E0',
    borderRadius: 20,
  },
});

export default HeaderSkeleton;