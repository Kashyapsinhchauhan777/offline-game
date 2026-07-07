module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      // react-native-worklets/plugin MUST be listed last per Reanimated 4 requirements.
      "react-native-worklets/plugin",
    ],
  };
};
