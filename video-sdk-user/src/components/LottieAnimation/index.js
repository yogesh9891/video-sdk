import React from 'react';
import LottieView from 'lottie-react-native';
import { View, StyleSheet } from 'react-native';

/**
 * LottieAnimation Component
 * 
 * A reusable wrapper for Lottie animations that replaces GIF usage.
 * 
 * @param {Object} source - Lottie animation source (require() or JSON object)
 * @param {Object} style - Style object for the container
 * @param {boolean} autoPlay - Whether to auto-play the animation (default: true)
 * @param {boolean} loop - Whether to loop the animation (default: true)
 * @param {number} speed - Animation speed multiplier (default: 1)
 * @param {Function} onAnimationFinish - Callback when animation finishes
 * @param {string} resizeMode - Resize mode: 'cover', 'contain', 'center' (default: 'contain')
 */
const LottieAnimation = ({
  source,
  style,
  autoPlay = true,
  loop = true,
  speed = 1,
  onAnimationFinish,
  resizeMode = 'contain',
  ...props
}) => {
  const animationRef = React.useRef(null);

  React.useEffect(() => {
    if (autoPlay && animationRef.current) {
      animationRef.current.play();
    }
  }, [autoPlay]);

  if (!source) {
    return null;
  }

  return (
    <View style={[styles.container, style]}>
      <LottieView
        ref={animationRef}
        source={source}
        autoPlay={autoPlay}
        loop={loop}
        speed={speed}
        style={styles.animation}
        resizeMode={resizeMode}
        onAnimationFinish={onAnimationFinish}
        {...props}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  animation: {
    width: '100%',
    height: '100%',
  },
});

export default LottieAnimation;

