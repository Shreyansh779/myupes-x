module.exports = function (api) {
  api.cache(true);
  return {
    // babel-preset-expo (SDK 54+) wires up expo-router and the
    // react-native-worklets/reanimated plugin automatically.
    presets: ['babel-preset-expo'],
  };
};
