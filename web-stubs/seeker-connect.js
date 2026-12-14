// Web preview only: the Seeker native module does not exist in a browser.
const { View } = require('react-native')
module.exports = {
  SeekerConnectButton: View,
  SeekerConnect: { isAvailable: async () => false },
}
