import { Pressable, Switch, View } from 'react-native'

import { digEnabled } from '@/data/dig-live'
import { usePlayer, type Mode } from '@/features/player/store'
import { testSound, useAudioPrefs } from '@/features/sound/sound'
import { colors } from '@/theme'
import { Card, Cave, Page, Plate, T, goReplace, useIsPortrait } from '@/ui/kit'

const MODES: { id: Mode; name: string; tag: string; blurb: string; line: string; soft: string }[] = [
  {
    id: 'practice',
    name: 'PRACTICE',
    tag: 'Play money',
    blurb: 'No wallet. Live prices, nothing at stake. The easy way to learn the board.',
    line: colors.cyan,
    soft: 'rgba(0,247,255,0.10)',
  },
  {
    id: 'real',
    name: 'REAL',
    tag: 'Devnet test USDC',
    blurb: 'Connect a wallet and dig with test USDC. Wins are paid back to you on Solana devnet.',
    line: colors.pink,
    soft: 'rgba(255,0,135,0.12)',
  },
]

/** Shown once, right after the player picks a username: how they want to play, and sound. */
export default function Start() {
  const mode = usePlayer((p) => p.mode)
  const setMode = usePlayer((p) => p.setMode)
  const finish = usePlayer((p) => p.finishStart)
  const audio = useAudioPrefs()
  const server = digEnabled()
  const portrait = useIsPortrait()

  const row = (label: string, value: boolean, key: 'sound' | 'music' | 'haptics') => (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 40 }}>
      <T v="body" style={{ flex: 1 }}>
        {label}
      </T>
      <Switch value={value} onValueChange={(v) => audio.set({ [key]: v })} trackColor={{ true: colors.pink }} />
    </View>
  )

  return (
    <Cave>
      <Page>
        <View style={{ flex: 1, flexDirection: portrait ? 'column' : 'row', gap: 14 }}>
          <Card style={{ flex: portrait ? undefined : 1.5, padding: 16, gap: 8 }}>
            <T v="h1">How do you want to play?</T>
            <T v="small">Pick a mode to start with. You can change it any time in Settings.</T>
            <View
              style={{
                flex: portrait ? undefined : 1,
                flexDirection: portrait ? 'column' : 'row',
                gap: 12,
                marginTop: 6,
              }}
            >
              {MODES.map((m) => {
                const on = mode === m.id
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => setMode(m.id)}
                    style={{
                      flex: portrait ? undefined : 1,
                      borderRadius: 16,
                      padding: 14,
                      gap: 6,
                      borderWidth: on ? 2 : 1,
                      borderColor: on ? m.line : colors.line,
                      backgroundColor: on ? m.soft : 'rgba(255,255,255,0.03)',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <T v="title" color={on ? m.line : colors.text} style={{ fontSize: 20, letterSpacing: 3 }}>
                        {m.name}
                      </T>
                      {m.id === 'real' && server ? (
                        <T v="label" color={colors.gold} style={{ fontSize: 10, letterSpacing: 2 }}>
                          LIVE
                        </T>
                      ) : null}
                    </View>
                    <T v="label" color={on ? m.line : colors.muted}>
                      {m.tag.toUpperCase()}
                    </T>
                    <T v="small">{m.blurb}</T>
                  </Pressable>
                )
              })}
            </View>
          </Card>
          <Card style={{ flex: 1, padding: 16, gap: 2 }}>
            <T v="label">SOUND</T>
            {row('Sound effects', audio.sound, 'sound')}
            {row('Music', audio.music, 'music')}
            {row('Haptics', audio.haptics, 'haptics')}
            <Pressable onPress={testSound} style={{ paddingVertical: 6 }}>
              <T v="small" color={colors.cyan}>
                Play a test sound
              </T>
            </Pressable>
            <View style={{ marginTop: 'auto' }}>
              <Plate
                label="Start digging"
                onPress={() => {
                  finish()
                  goReplace('/markets')
                }}
              />
            </View>
          </Card>
        </View>
      </Page>
    </Cave>
  )
}
