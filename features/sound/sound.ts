/**
 * Sound effects, background music and haptics, behind the player's settings.
 *
 * Five files in assets/sounds/: plant, hit, miss, end (short effects) and music (a clean loop). To swap in real
 * sounds, replace a file with one of the same name (wav, or change the extension here to mp3/m4a).
 */
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio'
import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** The only sound files: four game moments plus the music loop. */
const FILES = {
  plant: require('@/assets/sounds/plant.wav'),
  hit: require('@/assets/sounds/hit.wav'),
  miss: require('@/assets/sounds/miss.wav'),
  end: require('@/assets/sounds/end.wav'),
} as const
const MUSIC = require('@/assets/sounds/music.wav')

/** Every moment the game reacts to. Moments without a file of their own borrow one, or stay silent (haptic only). */
export type Sfx = keyof typeof FILES | 'tap' | 'gold' | 'coin' | 'start' | 'tick' | 'error'
const SOUND_OF: Record<Sfx, keyof typeof FILES | null> = {
  plant: 'plant',
  hit: 'hit',
  gold: 'hit',
  miss: 'miss',
  end: 'end',
  start: null,
  tap: null,
  coin: null,
  tick: null,
  error: null,
}

/**
 * What each moment does to the hands. On Android these are the system's own haptics (the same ones its keyboard and
 * buttons use): the raw vibration patterns below are a few milliseconds long and many Android phones barely play them.
 */
const A = Haptics.AndroidHaptics
const ANDROID_BUZZ: Partial<Record<Sfx | 'light' | 'medium' | 'heavy', Haptics.AndroidHaptics>> = {
  tap: A.Keyboard_Tap,
  plant: A.Context_Click,
  hit: A.Confirm,
  gold: A.Confirm,
  miss: A.Reject,
  start: A.Long_Press,
  tick: A.Clock_Tick,
  end: A.Gesture_End,
  error: A.Reject,
  light: A.Clock_Tick,
  medium: A.Context_Click,
  heavy: A.Long_Press,
}
const BUZZ: Partial<Record<Sfx, () => Promise<void>>> = {
  tap: () => Haptics.selectionAsync(),
  plant: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  hit: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  gold: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  miss: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
  start: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
  tick: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  end: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
}
const MUSIC_VOLUME = 0.6

export const useAudioPrefs = create<{
  sound: boolean
  music: boolean
  haptics: boolean
  set: (p: Partial<{ sound: boolean; music: boolean; haptics: boolean }>) => void
}>()(
  persist(
    (set) => ({
      sound: true,
      music: true,
      haptics: true,
      set: (p) => set(p),
    }),
    {
      name: 'metis-audio',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ sound, music, haptics }) => ({ sound, music, haptics }),
    },
  ),
)

// A small pool per effect so quick repeats overlap instead of cutting each other off.
const pools = new Map<keyof typeof FILES, { players: AudioPlayer[]; next: number }>()
let ready = false
function init() {
  if (ready) return
  ready = true
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {})
}

function pool(name: keyof typeof FILES) {
  let p = pools.get(name)
  if (!p) {
    const n = name === 'plant' ? 3 : 2
    p = { players: Array.from({ length: n }, () => createAudioPlayer(FILES[name])), next: 0 }
    pools.set(name, p)
  }
  return p
}

function player(name: keyof typeof FILES): AudioPlayer | null {
  try {
    const p = pool(name)
    const x = p.players[p.next]
    p.next = (p.next + 1) % p.players.length
    return x
  } catch {
    return null
  }
}

/** Load every sound once, when the app opens, so the first plant or hit is not lost to a player still loading. */
export function warmUp() {
  if (Platform.OS === 'web') return
  init()
  try {
    for (const name of Object.keys(FILES) as (keyof typeof FILES)[]) pool(name)
    if (!music) {
      music = createAudioPlayer(MUSIC)
      music.loop = true
      music.volume = 0
    }
  } catch {
    // audio is best-effort
  }
}

/** A short sound so a player can check their volume (used on the setup and settings screens). */
export function testSound() {
  sfx('hit')
}

/** Play an effect (and its haptic), if the player has them on. Never throws. */
export function sfx(name: Sfx) {
  init()
  const prefs = useAudioPrefs.getState()
  if (prefs.haptics) haptic(name)
  const file = SOUND_OF[name]
  if (!prefs.sound || !file) return
  const p = player(file)
  if (!p) return
  try {
    // a finished player has to be back at the start before play(), or Android plays nothing: wait for the seek
    if (p.currentTime > 0) p.seekTo(0).then(() => p.play(), () => p.play())
    else p.play()
  } catch {
    // audio is best-effort
  }
}

function haptic(name: Sfx | 'light' | 'medium' | 'heavy') {
  if (Platform.OS === 'web') return
  if (Platform.OS === 'android') {
    const t = ANDROID_BUZZ[name]
    if (t) Haptics.performAndroidHapticsAsync(t).catch(() => {})
    return
  }
  if (name === 'light' || name === 'medium' || name === 'heavy') return
  BUZZ[name]?.().catch(() => {})
}

/** A haptic on its own, for moments with no sound (light touches on the board). */
export function buzz(style: 'light' | 'medium' | 'heavy' = 'light') {
  if (!useAudioPrefs.getState().haptics || Platform.OS === 'web') return
  if (Platform.OS === 'android') return haptic(style)
  const s = {
    light: Haptics.ImpactFeedbackStyle.Light,
    medium: Haptics.ImpactFeedbackStyle.Medium,
    heavy: Haptics.ImpactFeedbackStyle.Heavy,
  }[style]
  Haptics.impactAsync(s).catch(() => {})
}

// ── background music ─────────────────────────────────────────────────────────────────────────────────────
let music: AudioPlayer | null = null
let musicWanted = false
let fade: ReturnType<typeof setInterval> | null = null

function fadeTo(target: number, ms: number, done?: () => void) {
  if (!music) return
  if (fade) clearInterval(fade)
  const m = music
  const from = m.volume
  const steps = Math.max(1, Math.round(ms / 50))
  let i = 0
  fade = setInterval(() => {
    i += 1
    m.volume = from + ((target - from) * i) / steps
    if (i >= steps) {
      if (fade) clearInterval(fade)
      fade = null
      done?.()
    }
  }, 50)
}

/** Start (or keep) the loop. Called by the screens that want music. */
export function startMusic() {
  musicWanted = true
  init()
  if (!useAudioPrefs.getState().music) return
  try {
    if (!music) {
      music = createAudioPlayer(MUSIC)
      music.loop = true
      music.volume = 0
    }
    if (!music.playing) music.play()
    fadeTo(MUSIC_VOLUME, 600)
  } catch {
    music = null
  }
}

export function stopMusic() {
  musicWanted = false
  if (!music) return
  fadeTo(0, 400, () => {
    if (!musicWanted) music?.pause()
  })
}

/** Lower the music for a moment (a big win, the end of a session). */
export function duckMusic(ms = 1200) {
  if (!music || !musicWanted) return
  fadeTo(MUSIC_VOLUME * 0.3, 120, () => setTimeout(() => musicWanted && fadeTo(MUSIC_VOLUME, 500), ms))
}

useAudioPrefs.subscribe((s, prev) => {
  if (s.music === prev.music) return
  if (!s.music) {
    if (fade) clearInterval(fade)
    music?.pause()
  } else if (musicWanted) startMusic()
})
