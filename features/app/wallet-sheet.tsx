/**
 * The wallet button in the header. Before a wallet is linked it reads "Connect wallet"; after, it shows the address.
 * Either way it opens a bottom sheet: connect, or balances, test money and disconnect.
 */
import { useState } from 'react'
import { Modal, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { colors } from '@/theme'
import { Plate, T, go } from '@/ui/kit'

import { useFaucet, useFunds, useWalletAddress } from './hooks'
import { usd } from './money'
import { Note, errText } from './parts'

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`

export function WalletButton() {
  const wallet = useWalletAddress()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityLabel={wallet ? 'Wallet' : 'Connect wallet'}
        style={[chip, !wallet && { backgroundColor: colors.primary, borderColor: colors.primary }]}
      >
        {wallet ? (
          <>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.cyan }} />
            <T v="body">{short(wallet)}</T>
          </>
        ) : (
          <T v="h2" color={colors.onPrimary} style={{ fontSize: 14 }}>
            Connect wallet
          </T>
        )}
      </Pressable>
      <WalletSheet visible={open} onClose={() => setOpen(false)} />
    </>
  )
}

function WalletSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const w = useSeekerWallet()
  const wallet = useWalletAddress()
  const funds = useFunds(visible ? wallet : undefined)
  const faucet = useFaucet(wallet)
  const inset = useSafeAreaInsets()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setErr(null)
    try {
      await fn()
    } catch (e) {
      setErr(errText(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable style={scrim} onPress={onClose} />
      <View style={[sheet, { paddingBottom: Math.max(inset.bottom, 16) + 12 }]}>
        <View style={grab} />
        {wallet ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <T v="h1">Your wallet</T>
                <T v="small">{short(wallet)} · Solana devnet</T>
              </View>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.cyan }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={tile}>
                <T v="small">Test eUSDC</T>
                <T v="num" style={{ fontSize: 22 }}>
                  {funds.data ? usd(funds.data.usdc) : '…'}
                </T>
              </View>
              <View style={tile}>
                <T v="small">SOL for fees</T>
                <T v="num" style={{ fontSize: 22 }}>
                  {funds.data ? funds.data.sol.toFixed(3) : '…'}
                </T>
              </View>
            </View>
            {/* this sheet is already a modal: its messages stay inside it */}
            {faucet.isSuccess ? (
              <Note tone="good" inline>
                Test money sent. It lands in a few seconds.
              </Note>
            ) : null}
            {faucet.error ? (
              <Note tone="bad" inline>
                {errText(faucet.error)}
              </Note>
            ) : null}
            {err ? (
              <Note tone="bad" inline>
                {err}
              </Note>
            ) : null}
            <Plate
              label={faucet.isPending ? 'Sending' : 'Get test money'}
              disabled={faucet.isPending}
              onPress={() => faucet.mutate()}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Plate
                kind="ghost"
                label="Wallet and vault"
                onPress={() => {
                  onClose()
                  go('/wallet')
                }}
                style={{ flex: 1 }}
              />
              <Plate
                kind="ghost"
                label={busy ? 'Disconnecting' : 'Disconnect'}
                disabled={busy}
                onPress={() => run(async () => w.disconnect())}
                style={{ flex: 1 }}
              />
            </View>
          </>
        ) : (
          <>
            <T v="h1">Connect your wallet</T>
            <T v="body" color={colors.soft}>
              Metis runs on Solana devnet with test money. Your wallet signs every bet, and nothing moves without your
              approval.
            </T>
            {err ? (
              <Note tone="bad" inline>
                {err}
              </Note>
            ) : null}
            <Plate label={busy ? 'Connecting' : 'Connect wallet'} disabled={busy} onPress={() => run(w.connect)} />
            <T v="small" style={{ textAlign: 'center' }}>
              Once connected, get free test eUSDC and SOL from here.
            </T>
          </>
        )}
      </View>
    </Modal>
  )
}

const chip = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 8,
  height: 40,
  paddingHorizontal: 14,
  borderRadius: 20,
  backgroundColor: '#150F2B',
  borderWidth: 1,
  borderColor: colors.lineStrong,
}
const scrim = { flex: 1, backgroundColor: 'rgba(5,3,12,0.7)' }
const sheet = {
  position: 'absolute' as const,
  left: 0,
  right: 0,
  bottom: 0,
  gap: 14,
  paddingTop: 10,
  paddingHorizontal: 20,
  borderTopLeftRadius: 28,
  borderTopRightRadius: 28,
  backgroundColor: colors.sheet,
  borderTopWidth: 1,
  borderColor: colors.lineStrong,
}
const grab = {
  alignSelf: 'center' as const,
  width: 40,
  height: 4,
  borderRadius: 2,
  backgroundColor: 'rgba(255,255,255,0.25)',
  marginBottom: 4,
}
const tile = {
  flex: 1,
  padding: 14,
  borderRadius: 16,
  backgroundColor: colors.card,
  borderWidth: 1,
  borderColor: colors.line,
  gap: 4,
}
