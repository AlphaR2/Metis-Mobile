import { Alert, ScrollView, Switch, View } from 'react-native'

import { colors } from '@/theme'
import { useSigner } from '@/data/signer'
import { usePlayer } from '@/features/player/store'
import { testSound, useAudioPrefs } from '@/features/sound/sound'
import { Card, Plate, T, goReplace, go, useIsPortrait } from '@/ui/kit'

export default function Settings() {
  const p = usePlayer()
  const signer = useSigner()
  const audio = useAudioPrefs()
  const portrait = useIsPortrait()
  const row = (label: string, right: React.ReactNode) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 38 }}>
      <T v="body" style={{ flex: 1 }}>
        {label}
      </T>
      {right}
    </View>
  )
  return (
    <Wrap portrait={portrait}>
      <Card style={{ flex: portrait ? undefined : 1 }}>
        <T v="label">PLAY</T>
        {row(
          'Real money mode (devnet test USDC)',
          <Switch
            value={p.mode === 'real'}
            onValueChange={(v) => p.setMode(v ? 'real' : 'practice')}
            trackColor={{ true: colors.cyan }}
          />,
        )}
        {row(
          'Sound effects',
          <Switch
            value={audio.sound}
            onValueChange={(v) => audio.set({ sound: v })}
            trackColor={{ true: colors.cyan }}
          />,
        )}
        {row(
          'Music',
          <Switch
            value={audio.music}
            onValueChange={(v) => audio.set({ music: v })}
            trackColor={{ true: colors.cyan }}
          />,
        )}
        {row(
          'Haptics',
          <Switch
            value={audio.haptics}
            onValueChange={(v) => audio.set({ haptics: v })}
            trackColor={{ true: colors.cyan }}
          />,
        )}
        {row(
          'Test the sound',
          <T v="small" color={colors.cyan} onPress={testSound}>
            Play
          </T>,
        )}
        <T v="label" style={{ marginTop: 6 }}>
          HELP
        </T>
        {row(
          'Coins, Gold and XP',
          <T v="small" color={colors.cyan} onPress={() => go('/currencies')}>
            Open
          </T>,
        )}
        {row(
          'How Dig works',
          <T v="small" color={colors.cyan} onPress={() => go('/dig/how')}>
            Replay
          </T>,
        )}
      </Card>
      <Card style={{ flex: portrait ? undefined : 1, gap: 8 }}>
        <T v="label">ACCOUNT</T>
        <T v="body">
          {p.walletName ?? 'No wallet'}
          {signer.connected ? ` · ${signer.wallet.slice(0, 4)}…${signer.wallet.slice(-4)}` : ''}
        </T>
        <Plate label="Wallet tools" kind="ghost" onPress={() => go('/connect')} style={{ minHeight: 38 }} />
        <Plate
          label="Reset this device"
          kind="ghost"
          onPress={() =>
            Alert.alert('Reset everything?', 'This clears your profile, progress and play money on this phone.', [
              { text: 'Cancel' },
              {
                text: 'Reset',
                style: 'destructive',
                onPress: () => {
                  p.resetAll()
                  goReplace('/')
                },
              },
            ])
          }
          style={{ minHeight: 38 }}
        />
        <T v="small">Metis 1.0 · devnet build · Solana devnet test money only.</T>
      </Card>
    </Wrap>
  )
}

/** Two columns in landscape; one scrolling column in portrait. */
function Wrap({ portrait, children }: { portrait: boolean; children: React.ReactNode }) {
  return portrait ? (
    <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  ) : (
    <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>{children}</View>
  )
}
