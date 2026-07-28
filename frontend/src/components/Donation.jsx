import { useState } from 'react'
import { HeartHandshake, Send, CheckCircle2, Copy, Check, Coins, ShieldCheck, Heart } from 'lucide-react'

const RECENT_DONATIONS = [
  { id: 1, name: 'SatoshiFan', amount: '0.005 BCH', memo: 'Keep building on BCH! 🚀', time: '2m ago' },
  { id: 2, name: 'Anonymous', amount: '0.010 BCH', memo: 'Great CashScript implementation', time: '15m ago' },
  { id: 3, name: 'PaytacaUser', amount: '0.002 BCH', memo: 'Kudos from Philippines! 🇵🇭', time: '1h ago' }
]

export default function Donation({ walletName }) {
  const [amount, setAmount] = useState('0.005')
  const [donorName, setDonorName] = useState('')
  const [memo, setMemo] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [successTx, setSuccessTx] = useState(null)
  const [copied, setCopied] = useState(false)

  const contractAddress = 'bitcoincash:pp80j9v3q9xkn...dappvault'

  const handleCopyVault = async () => {
    try {
      await navigator.clipboard.writeText(contractAddress)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Copy failed:', err)
    }
  }

  const handleSendDonation = async () => {
    setIsSending(true)
    setSuccessTx(null)

    setTimeout(() => {
      setIsSending(false)
      setSuccessTx(`bch_tx_${Math.random().toString(36).substring(2, 12)}`)
    }, 1800)
  }

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-6">
      {/* Banner */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-slate-900/80 backdrop-blur-2xl border border-white/15 shadow-2xl">
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-pink-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-600 text-white shadow-lg shadow-pink-500/30">
              <HeartHandshake className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-extrabold tracking-tight text-white">Donation Portal</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-pink-500/20 border border-pink-500/30 text-pink-300 text-[10px] font-bold uppercase tracking-wider">
                  Smart Contract Vault
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Support open source Bitcoin Cash & CashScript development.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Donation Form */}
      <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/70 backdrop-blur-2xl border border-white/10 shadow-xl flex flex-col gap-6">
        {successTx ? (
          <div className="py-8 flex flex-col items-center justify-center text-center gap-5">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
              <Heart className="w-8 h-8 fill-emerald-400" />
            </div>

            <div>
              <h3 className="text-2xl font-bold text-white">Thank You for Your Support!</h3>
              <p className="text-xs text-slate-300 mt-1 max-w-sm">
                Your donation of <span className="font-bold text-emerald-400">{amount} BCH</span> was successfully broadcast via {walletName || 'Paytaca Wallet'}.
              </p>
            </div>

            <div className="text-[11px] font-mono bg-slate-950/80 px-4 py-2 rounded-xl border border-white/10 text-slate-400">
              TxID: <span className="text-indigo-300">{successTx}</span>
            </div>

            <button
              onClick={() => setSuccessTx(null)}
              className="py-2.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
            >
              Make Another Donation
            </button>
          </div>
        ) : (
          <>
            {/* Amount Selection */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 block">
                Select Contribution Amount (BCH)
              </label>
              <div className="grid grid-cols-4 gap-2 mb-3">
                {['0.002', '0.005', '0.010', '0.050'].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setAmount(amt)}
                    className={`py-3 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      amount === amt
                        ? 'bg-gradient-to-r from-pink-600 to-purple-600 border-pink-400 text-white shadow-lg shadow-pink-600/30'
                        : 'bg-slate-950/60 border-white/10 text-slate-400 hover:text-white hover:border-white/20'
                    }`}
                  >
                    {amt} BCH
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Memo Input */}
            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-medium text-slate-300 mb-1 block">
                  Donor Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. SatoshiFan"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-950/80 text-white border border-white/10 rounded-xl focus:outline-none focus:border-pink-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 mb-1 block">
                  Support Note / Memo
                </label>
                <input
                  type="text"
                  placeholder="e.g. Keep up the awesome work on CashScript!"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-950/80 text-white border border-white/10 rounded-xl focus:outline-none focus:border-pink-500/50"
                />
              </div>
            </div>

            {/* Send Button */}
            <button
              onClick={handleSendDonation}
              disabled={isSending || !amount}
              className="w-full py-4 px-6 rounded-2xl font-bold text-sm bg-gradient-to-r from-pink-600 via-rose-500 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-xl shadow-pink-600/25 transition-all cursor-pointer flex items-center justify-center gap-2 hover:scale-[1.01] disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <Coins className="w-5 h-5 animate-spin" />
                  <span>Processing Donation via {walletName || 'Paytaca'}...</span>
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  <span>Donate {amount} BCH</span>
                </>
              )}
            </button>
          </>
        )}
      </div>

      {/* Recent Supporters */}
      <div className="p-6 rounded-3xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-lg">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
          <Heart className="w-4 h-4 text-pink-500" /> Recent Supporters
        </h3>
        <div className="flex flex-col gap-3">
          {RECENT_DONATIONS.map((don) => (
            <div key={don.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-950/50 border border-white/5 text-xs">
              <div>
                <div className="font-semibold text-white flex items-center gap-2">
                  <span>{don.name}</span>
                  <span className="text-[11px] font-normal text-slate-400">({don.time})</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 font-italic">{don.memo}</p>
              </div>
              <span className="font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                +{don.amount}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
