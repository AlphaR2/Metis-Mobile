import { useEffect, useState } from 'react'
import { ActivityIndicator, Modal, View } from 'react-native'

import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { colors, radius } from '@/theme'
import { Card, Chip, Plate, T } from '@/ui/kit'

import { prepare, useFaucet, useFunds, usePositions, useSend, useWalletAddress, type Action } from './hooks'
import { usd } from './money'
import { demoDisclaimer, notify, useBusy } from './notice'
import type { BuildResponse, Position } from './schemas'

export const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

/**
 * A message for the person. Errors and confirmations open as a modal (see notice.tsx); `inline` keeps one in place,
 * for text that is already inside a modal. Muted notes describe the screen's state and stay where they are.
 */
export function Note({
  children,
  tone = 'muted',
  inline,
}: {
  children: React.ReactNode
  tone?: 'muted' | 'bad' | 'good'
  inline?: boolean
}) {
  const modal = !inline && tone !== 'muted' && typeof children === 'string'
  useEffect(() => {
    if (modal) notify(tone === 'bad' ? 'bad' : 'good', children as string)
  }, [modal, tone, children])
  if (modal) return null
  const color = tone === 'bad' ? colors.loss : tone === 'good' ? colors.cyan : colors.muted
  return (
    <T v="small" color={color}>
      {children}
    </T>
  )
}

/** Wallet, balances and the test-money button. */
export function FundsCard() {
  const w = useSeekerWallet()
  const wallet = useWalletAddress()
  const funds = useFunds(wallet)
  const faucet = useFaucet(wallet)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  useBusy(busy, 'Opening your wallet…')
  useBusy(faucet.isPending, 'Sending test money to your wallet…')

  if (!wallet) {
    return (
      <Card style={{ gap: 8 }}>
        <T v="label">WALLET</T>
        <T v="body">Connect your Solana wallet to back a side.</T>
        {err ? <Note tone="bad">{err}</Note> : null}
        <Plate
          label={busy ? 'Connecting' : 'Connect wallet'}
          disabled={busy}
          onPress={async () => {
            setBusy(true)
            setErr(null)
            try {
              await w.connect()
            } catch (e) {
              setErr(errText(e))
            } finally {
              setBusy(false)
            }
          }}
        />
      </Card>
    )
  }
  return (
    <Card style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T v="label" style={{ flex: 1 }}>
          DEVNET WALLET {wallet.slice(0, 4)}…{wallet.slice(-4)}
        </T>
        <Chip color={colors.gold}>TEST MONEY</Chip>
      </View>
      <View style={{ flexDirection: 'row', gap: 20 }}>
        <View>
          <T v="num" style={{ fontSize: 20 }}>
            {funds.data ? usd(funds.data.usdc) : '...'}
          </T>
          <T v="small">eUSDC</T>
        </View>
        <View>
          <T v="num" style={{ fontSize: 20 }}>
            {funds.data ? funds.data.sol.toFixed(3) : '...'}
          </T>
          <T v="small">SOL for fees</T>
        </View>
      </View>
      {faucet.error ? <Note tone="bad">{errText(faucet.error)}</Note> : null}
      {faucet.isSuccess ? <Note tone="good">Test money sent. It arrives in a few seconds.</Note> : null}
      <Plate
        kind="ghost"
        label={faucet.isPending ? 'Sending' : 'Get test money'}
        disabled={faucet.isPending}
        onPress={() => faucet.mutate()}
        style={{ minHeight: 38 }}
      />
    </Card>
  )
}

/** Review, then sign. Nothing is signed until the person taps the button inside the sheet. */
export function useAction(onDone?: () => void) {
  const wallet = useWalletAddress()
  const send = useSend(wallet)
  const [open, setOpen] = useState<{ action: Action; build: BuildResponse; programs: string[] } | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useBusy(preparing, 'Getting a price from the market…')

  const start = async (action: Action) => {
    if (!wallet) return setErr('Connect your wallet first.')
    if (action.kind === 'buy' && !(await demoDisclaimer())) return
    setErr(null)
    setPreparing(true)
    try {
      const { build, programs } = await prepare(action, wallet)
      send.reset()
      setOpen({ action, build, programs })
    } catch (e) {
      setErr(errText(e))
    } finally {
      setPreparing(false)
    }
  }

  const close = () => {
    if (send.isSuccess) onDone?.()
    setOpen(null)
  }

  const sheet = open ? (
    <Modal transparent animationType="fade" onRequestClose={close} supportedOrientations={['portrait', 'landscape']}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(5,3,12,0.8)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 440,
            backgroundColor: colors.card,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.lineStrong,
            padding: 16,
            gap: 8,
          }}
        >
          <T v="label">REVIEW</T>
          <T v="h2">{open.action.label}</T>
          {open.build.cost.lines.map((l, i) => (
            <View key={i} style={{ flexDirection: 'row' }}>
              <T v="small" style={{ flex: 1 }}>
                {l.label}
              </T>
              <T v="body">{usd(l.amount_usdc)}</T>
            </View>
          ))}
          <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: colors.line, paddingTop: 6 }}>
            <T v="body" style={{ flex: 1 }}>
              You pay
            </T>
            <T v="num">{usd(open.build.cost.total_usdc)}</T>
          </View>
          {open.build.preview?.payout_if_win_usdc ? (
            <T v="small" color={colors.cyan}>
              Pays {usd(open.build.preview.payout_if_win_usdc)} if you are right.
            </T>
          ) : null}
          <T v="small">
            Checked on this phone: your wallet pays the fee, and it only calls {open.programs.join(', ')}.
          </T>
          {send.error ? (
            <Note tone="bad" inline>
              {errText(send.error)}
            </Note>
          ) : null}
          {send.isSuccess ? (
            <Note tone={send.data.status === 'failed' ? 'bad' : 'good'} inline>
              {send.data.status === 'confirmed'
                ? 'Done. It is on the chain.'
                : send.data.status === 'failed'
                  ? (send.data.message ?? 'It did not go through.')
                  : 'Sent. It will show up in a moment.'}
            </Note>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <Plate
              kind="ghost"
              label={send.isSuccess ? 'Close' : 'Cancel'}
              onPress={close}
              style={{ flex: 1 }}
              disabled={send.isPending}
            />
            {send.isSuccess ? null : (
              <Plate
                label={send.isPending ? 'Waiting for wallet' : 'Sign in wallet'}
                onPress={() => send.mutate(open.build)}
                disabled={send.isPending}
                style={{ flex: 1.4 }}
              />
            )}
          </View>
          {send.isPending ? <ActivityIndicator color={colors.cyan} /> : null}
        </View>
      </View>
    </Modal>
  ) : null

  return { start, preparing, err, sheet }
}

/** The bets this wallet holds, with claim and lock-in. `market` narrows the list to one match. */
export function BetsCard({ market }: { market?: string | null }) {
  const wallet = useWalletAddress()
  const positions = usePositions(wallet)
  const act = useAction(() => positions.refetch())
  if (!wallet) return null
  const all = positions.data?.positions ?? []
  const mine = market ? all.filter((p) => p.venue_market_id === market) : all.filter((p) => p.state !== 'claimed')
  const row = (p: Position, i: number) => {
    const title = p.title ?? p.event_title ?? 'Match'
    const claimable = (p.state === 'claimable' || p.state === 'cancelled') && p.claim_ref
    const live = p.venue_position_id?.startsWith('inplay:')
    const canLock = p.state === 'open' && !live
    return (
      <View
        key={`${p.venue_market_id}-${p.side}-${i}`}
        style={{ gap: 4, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderColor: colors.line }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T v="body" style={{ flex: 1 }} numberOfLines={1}>
            {p.side.toUpperCase()} · {title}
          </T>
          <Chip color={p.state === 'claimable' ? colors.cyan : p.state === 'lost' ? colors.loss : colors.muted}>
            {p.state.toUpperCase()}
          </Chip>
        </View>
        <T v="small">
          {p.cost_usdc ? `Staked ${usd(p.cost_usdc)}` : ''}
          {p.payout_usdc && p.state === 'open' ? ` · pays ${usd(p.payout_usdc)} if right` : ''}
          {p.state === 'claimable' && p.payout_usdc ? ` · won ${usd(p.payout_usdc)}` : ''}
        </T>
        {claimable ? (
          <Plate
            label="Claim winnings"
            style={{ minHeight: 38 }}
            onPress={() => act.start({ kind: 'claim', ref: p.claim_ref as string, label: `Claim winnings: ${title}` })}
          />
        ) : canLock ? (
          <Plate
            kind="ghost"
            label="Lock in profit"
            style={{ minHeight: 38 }}
            onPress={() =>
              act.start({
                kind: 'sell',
                ref: p.venue_position_id ?? p.venue_market_id,
                label: `Lock in profit: ${title}`,
              })
            }
          />
        ) : null}
      </View>
    )
  }
  return (
    <Card style={{ gap: 2 }}>
      <T v="label">YOUR BETS</T>
      {positions.isPending ? <T v="small">Looking up your bets…</T> : null}
      {positions.isSuccess && mine.length === 0 ? <T v="small">No bets yet.</T> : null}
      {positions.error ? <Note tone="bad">{errText(positions.error)}</Note> : null}
      {mine.map(row)}
      {act.err ? <Note tone="bad">{act.err}</Note> : null}
      {act.preparing ? <T v="small">Getting your transaction…</T> : null}
      {act.sheet}
    </Card>
  )
}
