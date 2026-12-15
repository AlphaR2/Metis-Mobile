import { useEffect, useState } from 'react'
import { Keyboard, Pressable, TextInput, View } from 'react-native'

import { characters, type CharacterId } from '@/art'
import { colors, fonts } from '@/theme'
import { usePlayer } from '@/features/player/store'
import { Body, Card, Cave, Face, Page, Plate, T, goReplace, useIsPortrait } from '@/ui/kit'

const IDS = Object.keys(characters) as CharacterId[]
const field = {
  height: 38,
  borderRadius: 12,
  backgroundColor: colors.plate,
  borderWidth: 1,
  borderColor: colors.lineStrong,
  paddingHorizontal: 12,
  color: colors.text,
  fontFamily: fonts.bold,
  fontSize: 14,
} as const

export default function Create() {
  const create = usePlayer((p) => p.createProfile)
  const [c, setC] = useState<CharacterId>('mole')
  const [name, setName] = useState('')
  const [user, setUser] = useState('')
  const [kb, setKb] = useState(false)
  const portrait = useIsPortrait()
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKb(true))
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(false))
    return () => {
      a.remove()
      b.remove()
    }
  }, [])
  const valid = name.trim().length >= 2 && /^[a-z0-9_]{3,16}$/.test(user)
  return (
    <Cave>
      <Page>
        <View style={{ flex: 1, flexDirection: 'row', gap: 14 }}>
          {kb || portrait ? null : (
            <View
              style={{
                width: 250,
                alignItems: 'center',
                justifyContent: 'flex-end',
                borderRadius: 20,
                borderWidth: 1,
                borderColor: 'rgba(255,0,135,0.45)',
                backgroundColor: 'rgba(255,0,135,0.08)',
                paddingBottom: 6,
              }}
            >
              <Body id={c} height={260} />
              <T v="label" color={colors.pinkLight} style={{ marginVertical: 6, fontSize: 11, letterSpacing: 2 }}>
                {characters[c].name.toUpperCase()} · {characters[c].blurb.toUpperCase()}
              </T>
            </View>
          )}
          <Card style={{ flex: 1, padding: 16, gap: 6 }}>
            {kb ? null : (
              <>
                <T v="h1">Create your trader</T>
                <T v="small">Pick your character. Its face becomes your profile picture.</T>
                <T v="label" style={{ marginTop: 8 }}>
                  YOUR CHARACTER
                </T>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {IDS.map((id) => (
                    <Pressable
                      key={id}
                      onPress={() => setC(id)}
                      style={{
                        width: 78,
                        height: 96,
                        borderRadius: 14,
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        paddingBottom: 4,
                        backgroundColor: id === c ? colors.pinkSoft : 'rgba(255,255,255,0.04)',
                        borderWidth: id === c ? 2 : 1,
                        borderColor: id === c ? colors.pink : colors.line,
                      }}
                    >
                      <Body id={id} height={68} />
                      <T v="small" color={id === c ? '#fff' : colors.muted} style={{ fontSize: 11 }}>
                        {characters[id].name}
                      </T>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
            <View style={{ flexDirection: portrait ? 'column' : 'row', gap: 10 }}>
              <View style={{ flex: portrait ? undefined : 1, gap: 4 }}>
                <T v="label">DISPLAY NAME</T>
                <TextInput
                  disableFullscreenUI
                  value={name}
                  onChangeText={setName}
                  placeholder="Lucky Mole"
                  placeholderTextColor={colors.faint}
                  maxLength={20}
                  style={field}
                />
              </View>
              <View style={{ flex: portrait ? undefined : 1, gap: 4 }}>
                <T v="label">USERNAME</T>
                <TextInput
                  disableFullscreenUI
                  value={user}
                  onChangeText={(v) => setUser(v.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  placeholder="luckymole"
                  placeholderTextColor={colors.faint}
                  autoCapitalize="none"
                  maxLength={16}
                  style={field}
                />
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 'auto' }}>
              <Face id={c} size={32} />
              <T v="small" style={{ flex: 1 }}>
                This is your profile picture
              </T>
              <Plate
                label="Enter Metis"
                disabled={!valid}
                onPress={() => {
                  create({ character: c, displayName: name.trim(), username: user })
                  goReplace('/start')
                }}
                style={{ width: 200 }}
              />
            </View>
          </Card>
        </View>
      </Page>
    </Cave>
  )
}
