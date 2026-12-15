import { Image } from 'expo-image'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { art } from '@/art'
import { colors } from '@/theme'
import { usePlayer } from '@/features/player/store'
import { Cave, Page, Plate, T, goReplace } from '@/ui/kit'

const SLIDES = [
  {
    title: 'Prediction markets, minus the boring',
    body: 'Yes or no questions make you wait days for an answer. Metis turns real markets into games you can feel, with results in seconds.',
  },
  {
    title: 'One app, a suite of games',
    body: 'Every game is a live market in disguise: a price, a fight, a race. You play for fun, and the market does the rest.',
  },
  {
    title: 'Play free, or play for real',
    body: "Start with practice money. When you're ready, deposit USDC. Every result is settled on Solana, so you can check it yourself.",
  },
]

function Visual({ i }: { i: number }) {
  if (i === 0)
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View
          style={{
            width: 150,
            padding: 12,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.line,
            backgroundColor: colors.card,
            opacity: 0.6,
          }}
        >
          <T v="small" style={{ fontSize: 10 }}>
            Will BTC close above $100k this week?
          </T>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
            <View
              style={{
                flex: 1,
                height: 30,
                borderRadius: 8,
                backgroundColor: '#1F3A2C',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <T v="num" color="#5EE29A" style={{ fontSize: 12 }}>
                YES 62c
              </T>
            </View>
            <View
              style={{
                flex: 1,
                height: 30,
                borderRadius: 8,
                backgroundColor: '#3A1F28',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <T v="num" color="#FF7D7D" style={{ fontSize: 12 }}>
                NO 38c
              </T>
            </View>
          </View>
          <T v="small" style={{ fontSize: 9, marginTop: 8 }}>
            Wait 6 days for the answer
          </T>
        </View>
        <T v="h1" color={colors.cyan}>
          ›
        </T>
        <View
          style={{
            width: 190,
            height: 150,
            borderRadius: 14,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: 'rgba(0,247,255,0.4)',
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}
        >
          <Image source={art.bg} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" />
          <Image source={art.cart} style={{ width: 100, height: 76, marginBottom: 10 }} contentFit="contain" />
        </View>
      </View>
    )
  if (i === 1)
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 330, gap: 10 }}>
        {[
          ['Dig', 'Ride a live price and crack the rock.', true],
          ['Liftoff', 'Fly a rocket as far as the price climbs.', false],
          ['Fights', 'Back a fighter and watch it live.', false],
          ['Races', 'Pick a runner and win the pot.', false],
        ].map(([n, d, live]) => (
          <View
            key={n as string}
            style={{
              width: 160,
              height: 90,
              borderRadius: 14,
              padding: 10,
              backgroundColor: colors.card,
              borderWidth: live ? 1.5 : 1,
              borderColor: live ? colors.cyan : colors.line,
              opacity: live ? 1 : 0.7,
            }}
          >
            <T v="h2">{n as string}</T>
            <T v="small" style={{ fontSize: 10, marginTop: 2 }}>
              {d as string}
            </T>
            <T
              v="label"
              color={live ? colors.cyan : colors.faint}
              style={{ position: 'absolute', right: 10, bottom: 8 }}
            >
              {live ? 'PLAYABLE' : 'SOON'}
            </T>
          </View>
        ))}
      </View>
    )
  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <Image source={art.chest} style={{ width: 170, height: 130 }} contentFit="contain" />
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
            REAL USDC
          </T>
        </View>
      </View>
    </View>
  )
}

export default function Story() {
  const [i, setI] = useState(0)
  const finish = usePlayer((p) => p.finishStory)
  const done = () => {
    finish()
    goReplace('/link')
  }
  const slide = SLIDES[i]
  return (
    <Cave image dim={0.7}>
      <Page>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 28 }}>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Visual i={i} />
          </View>
          <View style={{ flex: 1 }}>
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
