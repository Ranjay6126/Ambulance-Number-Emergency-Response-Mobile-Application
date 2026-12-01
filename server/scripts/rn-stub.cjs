/**
 * A stand-in for `react-native` used only while exporting the directory data.
 *
 * The directory module reaches into `lib/links.ts`, which imports `Alert` and
 * `Linking` from `react-native`. Nothing in that import chain touches either at
 * module scope, so a no-op pair is all the bundler needs to resolve the graph
 * outside a React Native runtime.
 */
const noop = () => {};

module.exports = {
  Alert: {
    alert: noop,
  },
  Linking: {
    openURL: () => Promise.resolve(),
    canOpenURL: () => Promise.resolve(true),
  },
};
