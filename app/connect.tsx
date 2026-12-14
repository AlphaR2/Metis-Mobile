import { SafeAreaView } from 'react-native-safe-area-context'
import { Text, View } from 'react-native'

import { AppConfig } from '@/constants/app-config'
import { appStyles } from '@/constants/app-styles'
import { AccountFeatureIndex } from '@/features/account/account-feature-index'
import { NetworkFeatureIndex } from '@/features/network/network-feature-index'

/** The template's wallet tools (connect, sign-in, sign a message, sign a transaction). Kept for testing on the Seeker. */
export default function WalletTools() {
  return (
    <SafeAreaView style={appStyles.screen}>
      <View style={appStyles.stack}>
        <Text style={appStyles.title}>Wallet tools</Text>
        <View style={appStyles.card}>
          <Text>
            Name <Text style={{ fontWeight: 'bold' }}>{AppConfig.identity.name}</Text>
          </Text>
          <Text>
            URL <Text style={{ fontWeight: 'bold' }}>{AppConfig.identity.uri}</Text>
          </Text>
        </View>
        <AccountFeatureIndex />
        <NetworkFeatureIndex />
      </View>
    </SafeAreaView>
  )
}
