import { Image } from 'expo-image'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { art } from '@/art'
import { colors } from '@/theme'
import { usePlayer } from '@/features/player/store'
import { Cave, Page, Plate, T, goReplace, useIsPortrait } from '@/ui/kit'

const SLIDES = [
  {
    title: 'Every room has a caller',
    body: 'Wherever a game is on, someone shouts a call. Metis takes that call, locks it, and carries it from kickoff to payout on Solana.',
  },
  {
    title: 'Two ways in: App and Game',
    body: 'In the App you back a side on a live match. In the Game, markets become something you play: a live price, a rail, a charge of dynamite.',
  },
  {
    title: 'Play free, or play for real',
    body: "Start with practice money. When you're ready, use devnet test USDC. Every result is settled on Solana, so you can check it yourself.",
  },
]

const card = {
  borderRadius: 14,
  borderWidth: 1,
  borderColor: colors.line,
  backgroundColor: colors.card,
} as const

function Visual({ i }: { i: number }) {
  if (i === 0)
    return (
      <View style={[card, { width: '100%', maxWidth: 320, padding: 14, gap: 10 }]}>
        <T v="label" color={colors.cyan}>
          LIVE · FULL TIME IN 40 MIN
        </T>
        <T v="h2">Red Lions v Blue Kites</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            ['HOME', '2.4x', colors.pink],
            ['DRAW', '3.1x', colors.lineStrong],
            ['AWAY', '3.6x', colors.lineStrong],
          ].map(([n, x, c]) => (
            <View
              key={n}
              style={{
                flex: 1,
                height: 52,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1.5,
                borderColor: c,
                backgroundColor: n === 'HOME' ? colors.pinkSoft : colors.plate,
              }}
            >
              <T v="label">{n}</T>
              <T v="num">{x}</T>
            </View>
          ))}
        </View>
        <T v="small">Your call, signed in your wallet.</T>
      </View>
    )
  if (i === 1)
    return (
      <View style={{ flexDirection: 'row', gap: 10, width: '100%', maxWidth: 340 }}>
        {[
          ['APP', 'Back a side on a live match.', colors.pink],
          ['GAME', 'Dig: ride a live price, crack the rock.', colors.cyan],
        ].map(([n, d, c]) => (
          <View key={n} style={[card, { flex: 1, minHeight: 120, padding: 12, borderColor: c, borderWidth: 1.5 }]}>
            <T v="h2" color={c}>
              {n}
            </T>
            <T v="small" style={{ marginTop: 4 }}>
              {d}
            </T>
          </View>
        ))}
      </View>
    )
  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <Image source={art.chest} style={{ width: 150, height: 112 }} contentFit="contain" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View
          style={{
            paddingHorizontal: 14,
            height: 34,
            borderRadius: 12,
            backgroundColor: colors.plate,
            borderWidth: 1,
            borderColor: colors.lineStrong,
            justifyContent: 'center',
          }}
        >
          <T v="num" style={{ fontSize: 12 }}>
            PRACTICE MONEY
          </T>
        </View>
        <View
          style={{
            paddingHorizontal: 14,
            height: 34,
            borderRadius: 12,
            backgroundColor: colors.pink,
            justifyContent: 'center',
          }}
        >
          <T v="num" style={{ fontSize: 12 }}>
            TEST USDC
          </T>
        </View>
      </View>
    </View>
  )
}

export default function Story() {
  const [i, setI] = useState(0)
  const portrait = useIsPortrait()
  const finish = usePlayer((p) => p.finishStory)
  const done = () => {
    finish()
    goReplace('/link')
  }
  const slide = SLIDES[i]
  return (
    <Cave>
      <Page>
        <View
          style={{
            flex: 1,
            flexDirection: portrait ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: portrait ? 24 : 28,
          }}
        >
          <View style={{ flex: portrait ? undefined : 1, alignItems: 'center', alignSelf: 'stretch' }}>
            <Visual i={i} />
          </View>
          <View style={{ flex: portrait ? undefined : 1, alignSelf: 'stretch' }}>
            <T v="label" color={colors.pinkLight}>
              THE METIS STORY · {i + 1} OF 3
            </T>
            <T v="h1" style={{ fontSize: 28, lineHeight: 33, marginTop: 6 }}>
              {slide.title}
            </T>
            <T v="body" color="#C8C6E6" style={{ marginTop: 8 }}>
              {slide.body}
            </T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 20 }}>
              <View style={{ flexDirection: 'row', gap: 5 }}>
                {SLIDES.map((_, k) => (
                  <View
                    key={k}
                    style={{
                      width: k === i ? 20 : 7,
                      height: 7,
                      borderRadius: 4,
                      backgroundColor: k === i ? colors.pink : 'rgba(255,255,255,0.25)',
                    }}
                  />
                ))}
              </View>
              <Pressable onPress={done}>
                <T v="small">Skip</T>
              </Pressable>
              <Plate
                label={i === 2 ? 'Get started' : 'Next'}
                onPress={() => (i === 2 ? done() : setI(i + 1))}
                style={{ flex: 1, maxWidth: 220 }}
              />
            </View>
          </View>
        </View>
      </Page>
    </Cave>
  )
}
