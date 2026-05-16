module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    'react-native-reanimated/plugin',
    ['@babel/plugin-transform-runtime', {
      helpers: true,
      regenerator: true
    }]
  ],
};
