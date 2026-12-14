const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname)

// Cache transforms per project; the machine-wide Metro cache can serve stale transforms from other projects.
config.cacheStores = ({ FileStore }) => [
  new FileStore({ root: path.join(__dirname, 'node_modules', '.cache', 'metro') }),
]

// Browser preview: stub the Seeker native wallet module.
const upstream = config.resolver.resolveRequest
config.resolver.resolveRequest = (context, name, platform) => {
  if (platform === 'web' && name === '@solana-mobile/seeker-connect-react-native') {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'web-stubs', 'seeker-connect.js') }
  }
  if (platform === 'web' && /^react-native-quick-(base64|crypto)$/.test(name)) {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'web-stubs', 'empty.js') }
  }
  return (upstream ?? context.resolveRequest)(context, name, platform)
}

module.exports = config
