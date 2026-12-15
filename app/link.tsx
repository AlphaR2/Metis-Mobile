import { useState } from 'react'
import { View } from 'react-native'

import { colors } from '@/theme'
import { useSigner } from '@/data/signer'
import { usePlayer } from '@/features/player/store'
import { Cave, Card, Page, Plate, T, goReplace } from '@/ui/kit'

export default function Link() {
  const signer = useSigner()
  const connectWallet = usePlayer((p) => p.connectWallet)
  const onboarded = usePlayer((p) => p.onboarded)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const next = () => goReplace(onboarded ? '/markets' : '/create')
  const connect = async () => {
    setBusy(true)
    setErr(null)
    try {
      await signer.connect()
      connectWallet(signer.label)
      next()
    } catch (e) {
      console.warn('wallet connect failed', e)
      setErr('Could not reach the wallet. Try again, or start with practice mode.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Cave>
      <Page>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Card style={{ width: '100%', maxWidth: 420, padding: 20, gap: 10 }}>
            <T v="h1">Connect your wallet</T>
            <T v="small">Your wallet signs real plays on devnet with test USDC. Metis never holds your keys.</T>
            <Plate
              label={busy ? 'Connecting…' : 'Connect wallet'}
              onPress={connect}
              disabled={busy}
              style={{ marginTop: 6 }}
            />
            <Plate
              label="Try practice first"
              kind="ghost"
              onPress={() => {
                connectWallet('Practice only')
                next()
              }}
            />
            {err ? (
              <T v="small" color={colors.loss}>
                {err}
              </T>
            ) : null}
          </Card>
        </View>
      </Page>
    </Cave>
  )
}
