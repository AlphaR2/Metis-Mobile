import { Image } from 'expo-image'
import { ScrollView, View } from 'react-native'

import { art } from '@/art'
import { colors } from '@/theme'
import { rewardFor, titleFor, xpToNext, TIERS } from '@/features/player/progression'
import { usePlayer } from '@/features/player/store'
import { Bar, Body, Card, Gold, T, go } from '@/ui/kit'

export default function Progress() {
  const p = usePlayer()
  const need = xpToNext(p.level)
  const levels = Array.from({ length: 8 }, (_, i) => p.level - 1 + i).filter((l) => l >= 1 && l <= 50)
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
      <Card style={{ width: 240, alignItems: 'center', gap: 4 }}>
        <Body id={p.equipped.character} height={120} />
        <T v="label" color={colors.pinkLight}>
          {titleFor(p.level).toUpperCase()}
        </T>
        <T v="title" style={{ fontSize: 34, lineHeight: 36 }}>
          LEVEL {p.level}
        </T>
        <View style={{ alignSelf: 'stretch' }}>
          <Bar value={p.xp / need} height={10} />
        </View>
        <T v="num" style={{ fontSize: 12 }}>
          {p.xp.toLocaleString()} / {need.toLocaleString()} XP
        </T>
        <T v="small">
          {(need - p.xp).toLocaleString()} to Level {p.level + 1}
        </T>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <Gold />
          <T v="num">{p.gold.toLocaleString()}</T>
        </View>
      </Card>
      <View style={{ flex: 1, gap: 8 }}>
        <Card>
          <View style={{ flexDirection: 'row' }}>
            <T v="label" style={{ flex: 1 }}>
              LEVEL REWARDS
            </T>
            <T v="small" color={colors.cyan} onPress={() => go('/currencies')}>
              What are Gold and XP?
            </T>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
            {levels.map((l) => {
              const r = rewardFor(l)
              const done = l <= p.level
              const cur = l === p.level + 1
              return (
                <View
                  key={l}
                  style={{
                    width: 92,
                    height: 100,
                    marginRight: 8,
                    borderRadius: 14,
                    alignItems: 'center',
                    paddingTop: 8,
                    backgroundColor: cur ? colors.pinkSoft : done ? colors.cyanSoft : 'rgba(255,255,255,0.03)',
                    borderWidth: cur ? 2 : 1,
                    borderColor: cur ? colors.pink : done ? colors.cyan : colors.line,
                    opacity: !done && !cur ? 0.7 : 1,
                  }}
                >
                  <T v="label" color={cur ? '#fff' : colors.muted}>
                    LV {l}
                    {done ? ' ✓' : ''}
                  </T>
                  <View style={{ height: 36, justifyContent: 'center' }}>
                    {r.unlock ? (
                      <Image source={art.chest} style={{ width: 30, height: 30 }} contentFit="contain" />
                    ) : r.charges ? (
                      <Image source={art.dynamite} style={{ width: 30, height: 30 }} contentFit="contain" />
                    ) : (
                      <Gold size={30} />
                    )}
                  </View>
                  <T v="small" style={{ fontSize: 10, textAlign: 'center' }}>
                    {r.unlock ?? (r.charges ? `${r.gold} Gold + ${r.charges} charges` : `${r.gold} Gold`)}
                  </T>
                </View>
              )
            })}
          </ScrollView>
        </Card>
        <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
          <Card style={{ flex: 1 }}>
            <T v="label">HOW YOU EARN XP</T>
            {[
              ['Plant a charge', '+5'],
              ['Find coins', '+10'],
              ['Find an emerald', `+${TIERS.emerald.xp}`],
              ['Find a diamond', `+${TIERS.diamond.xp}`],
              ['Find a relic chest', `+${TIERS.relic.xp}`],
              ['Finish a daily job', '+100'],
            ].map(([a, b]) => (
              <View key={a} style={{ flexDirection: 'row', height: 22, alignItems: 'center' }}>
                <T v="small" color="#C8C6E6" style={{ flex: 1 }}>
                  {a}
                </T>
                <T v="num" color={colors.cyan} style={{ fontSize: 12 }}>
                  {b} XP
                </T>
              </View>
            ))}
          </Card>
          <Card style={{ flex: 1 }}>
            <T v="label">GOOD TO KNOW</T>
            <T v="small" color="#C8C6E6" style={{ marginTop: 4 }}>
              XP comes from playing, never from how much you stake. Practice rounds earn half XP. Titles: Rookie 1,
              Digger 10, Prospector 20, Foreman 30, Tunnel Boss 40, Mine Baron 50.
            </T>
            <T v="small" color={colors.cyan} style={{ marginTop: 8 }} onPress={() => go('/workshop')}>
              Spend Gold in the Workshop ›
            </T>
          </Card>
        </View>
      </View>
    </View>
  )
}
