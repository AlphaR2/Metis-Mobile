/**
 * An on-phone stand-in for the Dig server, used when `EXPO_PUBLIC_DIG_URL` is not set. It runs the same rules
 * (dig-engine) on the simulated feed, with a pretend wallet and pretend vault, so the whole real-money flow
 * (setup, deposit, play, cash out, payout) can be tried without a server or a wallet app. No money is involved.
 */
import {
  GOLD_BOOST,
  GOLD_SPAN,
  LOCK_SECS,
  MINES,
  cellMultiplier,
  colOf,
  colStart,
  goldRow,
  makeGrid,
  settleRow,
  type Grid,
  type Risk,
} from './dig-engine'
import type { DigConfig, SessionOptions, SessionView } from './dig-live'
import { getFeed } from './index'

const MICRO = 1_000_000
const MAX_WIN_MULTIPLE = 10
const FAUCET_USDC = 500
export const MOCK_WALLET = 'demo-wallet'

interface MockCharge {
  id: string
  col: number
  row: number
  stake: number
  multiplier: number
  state: 'armed' | 'hit' | 'miss'
  gold?: boolean
  payout?: number
  missBy?: number
  avg?: number
}

interface MockSession {
  id: string
  token: string
  mine: string
  coin: string
  status: SessionView['status']
  ending: boolean
  durationSecs: number
  deposit: number
  maxPayout: number
  balance: number
  openedAt: number | null
  endsAt: number | null
  grid: Grid | null
  landed: Record<string, number>
  gold: Record<string, number>
  risk: Risk
  goldMode: boolean
  charges: MockCharge[]
  lastCol: number
  payout: number | null
  settleSig: string | null
  seq: number
}

const now = () => Date.now() / 1000
const rid = () => Math.random().toString(36).slice(2, 12)

let walletUsdc = 0
const sessions = new Map<string, MockSession>()
const samples = new Map<string, { t: number; p: number }[]>()
let timer: ReturnType<typeof setInterval> | null = null
let lastSample = 0

function loop() {
  const t = now()
  const feed = getFeed()
  if (t - lastSample >= 0.95) {
    lastSample = t
    feed.tick(t * 1000)
    for (const m of MINES) {
      const list = samples.get(m.coinId) ?? []
      list.push({ t, p: feed.price(m.coinId) })
      if (list.length > 900) list.splice(0, list.length - 900)
      samples.set(m.coinId, list)
    }
  }
  for (const s of sessions.values()) if (s.status === 'live') step(s, t)
}

function ensureLoop() {
  if (!timer) timer = setInterval(loop, 200)
  loop()
}

/** Settle every column whose window has closed, then close the session once time is up and nothing is armed. */
function step(s: MockSession, t: number) {
  const g = s.grid!
  const list = samples.get(s.coin) ?? []
  while (colStart(g, s.lastCol + 1) + 0.3 <= t) {
    s.lastCol += 1
    const { avg, row } = settleRow(g, list, s.lastCol, list.at(-1)?.p ?? g.anchor)
    s.landed[s.lastCol] = row
    const gold = s.goldMode ? goldRow(row, Math.floor(Math.random() * (2 * GOLD_SPAN + 1)) - GOLD_SPAN) : null
    if (gold !== null) s.gold[s.lastCol] = gold
    for (const c of s.charges) {
      if (c.col !== s.lastCol || c.state !== 'armed') continue
      c.avg = avg
      c.missBy = Math.abs(row - c.row)
      if (row === c.row) {
        c.state = 'hit'
        c.gold = gold === c.row
        c.payout = Math.floor(c.stake * c.multiplier * (c.gold ? GOLD_BOOST : 1))
        s.balance += c.payout
      } else c.state = 'miss'
    }
  }
  const armed = s.charges.some((c) => c.state === 'armed')
  if ((s.ending || t >= s.endsAt!) && !armed) {
    s.status = 'settled'
    s.payout = Math.min(s.balance, s.maxPayout)
    walletUsdc += s.payout / MICRO
    s.settleSig = `demo${rid()}`
  }
}

function view(s: MockSession): SessionView {
  return {
    id: s.id,
    wallet: MOCK_WALLET,
    mine: s.mine,
    coin: s.coin,
    status: s.status,
    ending: s.ending,
    durationSecs: s.durationSecs,
    deposit: s.deposit,
    maxPayout: s.maxPayout,
    balance: s.balance,
    openedAt: s.openedAt,
    endsAt: s.endsAt,
    grid: s.grid ? { ...s.grid } : null,
    landed: { ...s.landed },
    gold: { ...s.gold },
    risk: s.risk,
    goldMode: s.goldMode,
    seedHash: null,
    seed: null,
    charges: s.charges.map((c) => ({ ...c })),
    openSig: s.openedAt ? `demo-open-${s.id}` : null,
    settleSig: s.settleSig,
    payout: s.payout,
    error: null,
    serverNow: now(),
  }
}

function get(id: string, token: string): MockSession {
  const s = sessions.get(id)
  if (!s || s.token !== token) throw new Error('Session not found.')
  return s
}

export const mockDigApi = {
  async config(): Promise<DigConfig> {
    ensureLoop()
    const feed = getFeed()
    return {
      net: 'demo',
      programId: '',
      mint: '',
      sponsor: '',
      houseReady: true,
      paused: false,
      minDeposit: 1,
      maxDeposit: 100,
      maxWinMultiple: MAX_WIN_MULTIPLE,
      durations: [30, 60, 120, 300],
      lockSecs: LOCK_SECS,
      priceSource: 'simulated',
      attribution: null,
      mines: MINES.map((m) => ({ ...m, price: feed.price(m.coinId) || null })),
      faucet: true,
      serverNow: now(),
    }
  },
  async prices(coin: string, since: number) {
    ensureLoop()
    return { serverNow: now(), simulated: true, samples: (samples.get(coin) ?? []).filter((x) => x.t > since) }
  },
  async wallet(_address: string) {
    return { sol: 0, usdc: walletUsdc }
  },
  async faucet(_wallet: string) {
    walletUsdc += FAUCET_USDC
    return { signature: `demo${rid()}`, sol: 0, usdc: FAUCET_USDC }
  },
  async create(_wallet: string, mineId: string, durationSecs: number, deposit: number, opts: SessionOptions) {
    ensureLoop()
    const mine = MINES.find((m) => m.id === mineId)
    if (!mine) throw new Error('Unknown token.')
    if (deposit > walletUsdc) throw new Error('Not enough test money in the wallet.')
    const amount = Math.round(deposit * MICRO)
    const s: MockSession = {
      id: rid(),
      token: rid() + rid(),
      mine: mine.id,
      coin: mine.coinId,
      status: 'pending',
      ending: false,
      durationSecs,
      deposit: amount,
      maxPayout: amount * MAX_WIN_MULTIPLE,
      balance: amount,
      openedAt: null,
      endsAt: null,
      grid: null,
      landed: {},
      gold: {},
      risk: opts.risk,
      goldMode: opts.gold,
      charges: [],
      lastCol: 0,
      payout: null,
      settleSig: null,
      seq: 0,
    }
    sessions.set(s.id, s)
    return { id: s.id, token: s.token, tx: '', session: view(s) }
  },
  async submit(id: string, token: string, _tx: string) {
    const s = get(id, token)
    if (s.status !== 'pending') return view(s)
    const t = now()
    const mine = MINES.find((m) => m.id === s.mine)!
    walletUsdc -= s.deposit / MICRO
    s.grid = makeGrid(mine, getFeed().price(mine.coinId), t, { risk: s.risk, gold: s.goldMode })
    s.lastCol = colOf(s.grid, t)
    s.openedAt = t
    s.endsAt = t + s.durationSecs
    s.status = 'live'
    return view(s)
  },
  async session(id: string, token: string) {
    return view(get(id, token))
  },
  async plant(id: string, token: string, col: number, row: number, stakeDollars: number) {
    const s = get(id, token)
    const t = now()
    const g = s.grid!
    const stake = Math.round(stakeDollars * MICRO)
    if (s.status !== 'live' || s.ending) throw new Error('This session is over.')
    if (colStart(g, col) - t < LOCK_SECS) throw new Error('Too late for that column.')
    if (colStart(g, col) >= s.endsAt!) throw new Error('That column is after your time ends.')
    if (stake > s.balance) throw new Error('Not enough left in this session.')
    if (s.charges.some((c) => c.col === col && c.row === row && c.state === 'armed'))
      throw new Error('Already planted there.')
    const mine = MINES.find((m) => m.id === s.mine)!
    const price = samples.get(s.coin)?.at(-1)?.p ?? getFeed().price(s.coin)
    const multiplier = cellMultiplier(mine, g, price, t, col, row)
    const boost = s.goldMode ? GOLD_BOOST : 1
    const armedWins = s.charges
      .filter((c) => c.state === 'armed')
      .reduce((x, c) => x + Math.floor(c.stake * c.multiplier * boost), 0)
    if (s.balance - stake + armedWins + Math.floor(stake * multiplier * boost) > s.maxPayout)
      throw new Error("That would pass this session's win cap.")
    const charge: MockCharge = { id: `c${++s.seq}`, col, row, stake, multiplier, state: 'armed' }
    s.charges.push(charge)
    s.balance -= stake
    return { charge: { ...charge }, session: view(s) }
  },
  async devWallet(): Promise<{ address: string }> {
    throw new Error('No test wallet in the demo.')
  },
  async devSign(_address: string, _tx: string): Promise<{ tx: string }> {
    throw new Error('No test wallet in the demo.')
  },
  async end(id: string, token: string) {
    const s = get(id, token)
    s.ending = true
    step(s, now())
    return view(s)
  },
}
