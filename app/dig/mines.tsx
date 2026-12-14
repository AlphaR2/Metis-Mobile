import { Pressable, View } from 'react-native'

import { colors } from '@/theme'
import { MINES } from '@/data/dig-engine'
import { useDigUi } from '@/features/dig/ui-store'
import { usePlayer } from '@/features/player/store'
import { getFeed } from '@/data'
import { Cave, Hud, Page, Plate, T, fmt, goReplace } from '@/ui/kit'

export default function Mines() {
  const { mineId, setMine } = useDigUi()
  const level = usePlayer((p) => p.level)
  const feed = getFeed()
  const lock = (i: number) => (i === 0 ? 1 : i === 1 ? 1 : i === 2 ? 15 : 25)
  return (
    <Cave dim={0.8}>
      <Page>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Hud onPress={() => goReplace('/dig')} style={{ width: 32, paddingHorizontal: 0, justifyContent: 'center' }}>
            <T v="h2">‹</T>
          </Hud>
          <T v="h1" style={{ fontSize: 20 }}>
            Pick a mine
          </T>
        </View>
        <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
          {MINES.map((m, i) => {
            const locked = level < lock(i)
            const on = m.id === mineId
            return (
              <Pressable
                key={m.id}
                disabled={locked}
                onPress={() => setMine(m.id)}
                style={{
                  flex: 1,
                  borderRadius: 16,
                  padding: 12,
                  gap: 4,
                  backgroundColor: on ? colors.pinkSoft : colors.card,
                  borderWidth: on ? 2 : 1,
                  borderColor: on ? colors.pink : colors.line,
                  opacity: locked ? 0.5 : 1,
                }}
              >
                <T v="h2">{m.name}</T>
                <T v="num" color={colors.cyan}>
                  {m.symbol} $
                  {feed.price(m.coinId) >= 1 ? fmt(feed.price(m.coinId)) : feed.price(m.coinId).toPrecision(3)}
                </T>
                <T v="small">{m.blurb}</T>
                <T v="small">
                  Column {m.colSecs}s · swing {['low', 'medium', 'high', 'wild'][i]}
                </T>
                <T v="label" color={locked ? colors.gold : colors.cyan} style={{ marginTop: 'auto' }}>
                  {locked ? `LEVEL ${lock(i)}` : on ? 'SELECTED' : 'OPEN'}
                </T>
              </Pressable>
            )
          })}
        </View>
        <Plate
          label="Dig here"
          onPress={() => goReplace('/dig/play')}
          style={{ marginTop: 8, alignSelf: 'center', width: 260 }}
        />
      </Page>
    </Cave>
  )
}
