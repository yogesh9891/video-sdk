import {Dimensions} from 'react-native';

const {width, height} = Dimensions.get('window');

const calculateWidth = (value: number) => {
  return (value / 100) * width;
};

const calculateHeight = (value: number) => {
  return (value / 100) * height;
};

export {calculateWidth, calculateHeight};
