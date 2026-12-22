const { getDefaultConfig } = require('expo/metro-config')
const config = getDefaultConfig(__dirname)
// Demo data and profile images must never enter a release bundle.
if (process.env.EXPO_PUBLIC_MODE !== 'demo') {
  config.resolver.resolveRequest = (context, name, platform) =>
    name === './demo' && context.originModulePath.startsWith(__dirname + '/src/')
      ? { type: 'empty' }
      : context.resolveRequest(context, name, platform)
}
module.exports = config
