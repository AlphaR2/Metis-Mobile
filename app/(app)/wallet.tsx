import { useState } from 'react'
import { ScrollView, View } from 'react-native'

import { colors } from '@/theme'
import { useSigner } from '@/data/signer'
import { usePlayer } from '@/features/player/store'
import { Card, Gold, Plate, T, fmt } from '@/ui/kit'

export default function Wallet() {
  const p = usePlayer()
  const signer = useSigner()
  const [amt, setAmt] = useState(25)
  const [msg, setMsg] = useState<string | null>(null)
  const act = async (kind: 'deposit' | 'withdraw') => {
    if (kind === 'withdraw' && amt > p.usdc) return setMsg('Not enough USDC.')
    try {
      const sig = await signer.sign({
        ref: `${kind}-${Date.now()}`,
        kind,
        label: `${kind === 'deposit' ? 'Deposit' : 'Withdraw'} ${amt} test USDC`,
        transaction: '',
        expiresAt: 0,
        totalUsdc: String(amt),
        lines: [],
      })
      if (kind === 'deposit') p.deposit(amt)
      else p.withdraw(amt)
      setMsg(`${kind === 'deposit' ? 'Deposited' : 'Withdrew'} $${amt}. Signed ${String(sig).slice(0, 10)}…`)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Cancelled.')
    }
  }
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <Card style={{ gap: 8 }}>
        <T v="label">REAL BALANCE · DEVNET TEST USDC</T>
        <T v="title" color={colors.cyan}>
          ${fmt(p.usdc)}
        </T>
        <T v="label" style={{ marginTop: 6 }}>
          PRACTICE MONEY
        </T>
        <T v="h1">{fmt(p.practice, 0)}</T>
        <Plate label="Top up practice" kind="ghost" onPress={p.topUpPractice} style={{ minHeight: 38 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
          <Gold />
          <T v="num">{p.gold.toLocaleString()} Gold</T>
        </View>
      </Card>
      <Card style={{ gap: 8 }}>
        <T v="h2">Move test USDC</T>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[10, 25, 50, 100].map((n) => (
            <Plate
              key={n}
              label={`$${n}`}
              kind={amt === n ? 'pink' : 'ghost'}
              onPress={() => setAmt(n)}
              style={{ flex: 1, minHeight: 36, paddingHorizontal: 4 }}
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Plate label="Deposit" onPress={() => act('deposit')} style={{ flex: 1 }} />
          <Plate label="Withdraw" kind="ghost" onPress={() => act('withdraw')} style={{ flex: 1 }} />
        </View>
        {msg ? (
          <T v="small" color={colors.cyan}>
            {msg}
          </T>
        ) : null}
        <T v="small">Devnet test money only. The wallet prompt appears for each move.</T>
      </Card>
    </ScrollView>
  )
}
