module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    'react-native-reanimated/plugin',
    // Remove console statements in production builds
    // ['transform-remove-console', { exclude: ['error', 'warn'] }],
  ],
};
