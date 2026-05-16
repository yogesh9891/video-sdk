import DeviceInfo from 'react-native-device-info';

export const getAppVersion = () => {
    return DeviceInfo.getVersion();
};

export const getDeviceId = () => {
    return DeviceInfo.getUniqueIdSync();
};

export const getDeviceName = () => {
    return DeviceInfo.getDeviceNameSync();
};


