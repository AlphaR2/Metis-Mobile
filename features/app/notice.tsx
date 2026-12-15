/**
 * One place for everything the app has to tell the person: errors, confirmations, "working on it" and the demo
 * disclaimer. They show as modals over the screen, never as loose text inside it, one at a time and in order.
 */
import { useEffect, type ReactNode } from 'react'
import { ActivityIndicator, Modal, View } from 'react-native'
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated'
import { create } from 'zustand'

import { colors, radius } from '@/theme'
import { Plate, T } from '@/ui/kit'

export type Tone = 'bad' | 'good' | 'info'

interface Notice {
  id: number
  tone: Tone
  title: string
  body: ReactNode
  /** confirm-style: two buttons, resolves with the choice */
  ok?: string
  cancel?: string
  resolve?: (yes: boolean) => void
}

const useNotices = create<{
  queue: Notice[]
  busy: { id: number; label: string }[]
}>(() => ({ queue: [], busy: [] }))

let seq = 0
const TITLES: Record<Tone, string> = { bad: 'Something went wrong', good: 'Done', info: 'Good to know' }

/** Show a message in a modal. The same message is not queued twice while it is still waiting. */
export function notify(tone: Tone, body: ReactNode, title?: string) {
  const q = useNotices.getState().queue
  if (typeof body === 'string' && q.some((n) => n.body === body)) return
  useNotices.setState({ queue: [...q, { id: ++seq, tone, title: title ?? TITLES[tone], body }] })
}

/** Ask a yes/no question in a modal. */
export function ask(o: { title: string; body: ReactNode; ok: string; cancel: string; tone?: Tone }): Promise<boolean> {
  return new Promise((resolve) => {
    useNotices.setState((s) => ({
      queue: [...s.queue, { id: ++seq, tone: o.tone ?? 'info', title: o.title, body: o.body, ok: o.ok, cancel: o.cancel, resolve }],
    }))
  })
}

/** While `active`, a "working on it" modal with this label covers the screen. */
export function useBusy(active: boolean, label: string) {
  useEffect(() => {
    if (!active) return
    const id = ++seq
    useNotices.setState((s) => ({ busy: [...s.busy, { id, label }] }))
    return () => useNotices.setState((s) => ({ busy: s.busy.filter((b) => b.id !== id) }))
  }, [active, label])
}

/** Raise a notice whenever `message` changes to a new non-empty value (for errors that come from a query or mutation). */
export function useNotify(message: string | null | undefined, tone: Tone = 'bad', title?: string) {
  useEffect(() => {
    if (message) notify(tone, message, title)
  }, [message, tone, title])
}

// ── the demo disclaimer, shown before the first bet of each app launch ─────────────────────────────────────────
let disclaimed = false
export async function demoDisclaimer(): Promise<boolean> {
  if (disclaimed) return true
  const yes = await ask({
    title: 'This is a demo',
    body: (
      <View style={{ gap: 8 }}>
        <T v="body">Everything here runs on Solana devnet, so you can try the whole flow without risk.</T>
        <T v="small">• The money is test eUSDC. It has no value and cannot be withdrawn as real money.</T>
        <T v="small">
          • Real matches are replays of games that have already finished. The real result is held back and released by
          the Metis oracle at the end of the round.
        </T>
        <T v="small">• Practice matches use made-up teams, and the result is labelled mock.</T>
      </View>
    ),
    ok: 'I understand',
    cancel: 'Not now',
  })
  if (yes) disclaimed = true
  return yes
}

const TONE_COLOR: Record<Tone, string> = { bad: colors.loss, good: colors.cyan, info: colors.gold }

/** Mount once at the root. */
export function NoticeHost() {
  const { queue, busy } = useNotices()
  const top = queue[0]
  const label = busy[busy.length - 1]?.label
  if (!top && !label) return null

  const close = (yes: boolean) => {
    top?.resolve?.(yes)
    useNotices.setState((s) => ({ queue: s.queue.slice(1) }))
  }

  return (
    <Modal
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => (top ? close(false) : undefined)}
      supportedOrientations={['portrait', 'landscape']}
    >
      <Animated.View
        entering={FadeIn.duration(150)}
        style={{
          flex: 1,
          backgroundColor: 'rgba(5,3,12,0.82)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        {top ? (
          <Animated.View
            key={top.id}
            entering={ZoomIn.duration(180)}
            style={{
              width: '100%',
              maxWidth: 420,
              backgroundColor: colors.card,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.lineStrong,
              padding: 18,
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: TONE_COLOR[top.tone] }} />
              <T v="h2" style={{ flex: 1 }}>
                {top.title}
              </T>
            </View>
            {typeof top.body === 'string' ? <T v="body">{top.body}</T> : top.body}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              {top.cancel ? <Plate kind="ghost" label={top.cancel} onPress={() => close(false)} style={{ flex: 1 }} /> : null}
              <Plate label={top.ok ?? 'OK'} onPress={() => close(true)} style={{ flex: top.cancel ? 1.3 : 1 }} />
            </View>
          </Animated.View>
        ) : (
          <View
            style={{
              minWidth: 220,
              maxWidth: 320,
              backgroundColor: colors.card,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.lineStrong,
              paddingVertical: 22,
              paddingHorizontal: 20,
              alignItems: 'center',
              gap: 14,
            }}
          >
            <ActivityIndicator color={colors.cyan} size="large" />
            <T v="body" style={{ textAlign: 'center' }}>
              {label}
            </T>
          </View>
        )}
      </Animated.View>
    </Modal>
  )
}
