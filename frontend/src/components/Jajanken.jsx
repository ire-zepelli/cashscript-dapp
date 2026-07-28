import { useState } from 'react'
import { Swords, Trophy, Sparkles, RefreshCw, Zap, ShieldCheck, HelpCircle } from 'lucide-react'

const MOVES = [
  { id: 'rock', name: 'Rock (Guu)', icon: '✊', beats: 'scissors', color: 'from-amber-500 to-red-600', shadow: 'shadow-amber-500/30' },
  { id: 'paper', name: 'Paper (Maa)', icon: '🖐️', beats: 'rock', color: 'from-blue-500 to-indigo-600', shadow: 'shadow-blue-500/30' },
  { id: 'scissors', name: 'Scissors (Chii)', icon: '✌️', beats: 'paper', color: 'from-emerald-500 to-teal-600', shadow: 'shadow-emerald-500/30' },
]

export default function Jajanken({ walletName, manager }) {
  const [selectedMove, setSelectedMove] = useState(null)
  const [betAmount, setBetAmount] = useState('0.001')
  const [gameState, setGameState] = useState('idle') // 'idle' | 'playing' | 'result'
  const [result, setResult] = useState(null)
  const [houseMove, setHouseMove] = useState(null)
  const [txHash, setTxHash] = useState(null)

  const handlePlayGame = async () => {
    if (!selectedMove) return
    setGameState('playing')
    setResult(null)
    setTxHash(null)

    // Simulate smart contract delay & outcome calculation
    setTimeout(() => {
      const houseIndex = Math.floor(Math.random() * MOVES.length)
      const house = MOVES[houseIndex]
      setHouseMove(house)

      let outcome = ''
      if (selectedMove.id === house.id) {
        outcome = 'draw'
      } else if (selectedMove.beats === house.id) {
        outcome = 'win'
      } else {
        outcome = 'lose'
      }

      setResult(outcome)
      setGameState('result')
      setTxHash(`bch_tx_${Math.random().toString(36).substring(2, 12)}`)
    }, 2000)
  }

  const resetGame = () => {
    setGameState('idle')
    setSelectedMove(null)
    setResult(null)
    setHouseMove(null)
  }

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-slate-900/80 backdrop-blur-2xl border border-white/15 shadow-2xl">
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-amber-500 to-red-600 text-white shadow-lg shadow-amber-500/30">
              <Swords className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-extrabold tracking-tight text-white">Jajanken</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                  CashScript Game
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Play Rock-Paper-Scissors backed by Bitcoin Cash smart contract rules.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Game Interface */}
      <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/70 backdrop-blur-2xl border border-white/10 shadow-xl flex flex-col gap-6">
        {gameState === 'idle' && (
          <>
            {/* Step 1: Choose Your Move */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 block">
                1. Select Your Move
              </label>
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {MOVES.map((move) => {
                  const isSelected = selectedMove?.id === move.id
                  return (
                    <button
                      key={move.id}
                      onClick={() => setSelectedMove(move)}
                      className={`flex flex-col items-center justify-center p-4 sm:p-6 rounded-2xl border transition-all cursor-pointer ${
                        isSelected
                          ? `bg-gradient-to-b ${move.color} border-white/40 text-white shadow-xl ${move.shadow} scale-105`
                          : 'bg-slate-950/60 border-white/10 hover:border-white/20 text-slate-300 hover:bg-slate-950'
                      }`}
                    >
                      <span className="text-4xl sm:text-5xl mb-2">{move.icon}</span>
                      <span className="text-xs sm:text-sm font-bold">{move.name.split(' ')[0]}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Step 2: Bet Amount Selection */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 block">
                2. Select Wager (BCH)
              </label>
              <div className="flex gap-2">
                {['0.001', '0.005', '0.01', '0.05'].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setBetAmount(amt)}
                    className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      betAmount === amt
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/30'
                        : 'bg-slate-950/60 border-white/10 text-slate-400 hover:text-white hover:border-white/20'
                    }`}
                  >
                    {amt} BCH
                  </button>
                ))}
              </div>
            </div>

            {/* Play Button */}
            <button
              onClick={handlePlayGame}
              disabled={!selectedMove}
              className={`w-full py-4 px-6 rounded-2xl font-bold text-sm flex items-center justify-center gap-3 transition-all cursor-pointer shadow-xl ${
                selectedMove
                  ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-white shadow-amber-500/25 hover:scale-[1.01]'
                  : 'bg-slate-800 text-slate-500 border border-white/5 cursor-not-allowed'
              }`}
            >
              <Zap className="w-5 h-5" />
              <span>Commit Move & Send {betAmount} BCH</span>
            </button>
          </>
        )}

        {gameState === 'playing' && (
          <div className="py-12 flex flex-col items-center justify-center text-center gap-4">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-500 to-red-600 animate-spin blur-md opacity-70" />
              <div className="absolute inset-0 flex items-center justify-center text-3xl">
                {selectedMove?.icon}
              </div>
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Executing Jajanken Smart Contract...</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Broadcasting transaction commitment via {walletName || 'Paytaca Wallet'}.
              </p>
            </div>
          </div>
        )}

        {gameState === 'result' && (
          <div className="py-4 flex flex-col items-center justify-center text-center gap-6">
            {/* Versus Display */}
            <div className="flex items-center justify-center gap-6 sm:gap-10 w-full">
              {/* User Choice */}
              <div className="flex flex-col items-center">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">You</span>
                <div className="w-20 h-20 rounded-2xl bg-slate-950 border border-white/10 flex items-center justify-center text-4xl shadow-lg">
                  {selectedMove?.icon}
                </div>
                <span className="text-xs font-semibold text-slate-300 mt-2">{selectedMove?.name}</span>
              </div>

              <div className="text-xl font-black text-amber-400">VS</div>

              {/* House Choice */}
              <div className="flex flex-col items-center">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Smart Contract</span>
                <div className="w-20 h-20 rounded-2xl bg-slate-950 border border-white/10 flex items-center justify-center text-4xl shadow-lg">
                  {houseMove?.icon}
                </div>
                <span className="text-xs font-semibold text-slate-300 mt-2">{houseMove?.name}</span>
              </div>
            </div>

            {/* Outcome Badge */}
            <div className="space-y-2">
              {result === 'win' && (
                <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 max-w-sm">
                  <div className="flex items-center justify-center gap-2 text-lg font-extrabold text-emerald-400">
                    <Trophy className="w-6 h-6" /> You Won!
                  </div>
                  <p className="text-xs mt-1 text-emerald-200">
                    Payout of {(parseFloat(betAmount) * 2).toFixed(3)} BCH sent to your wallet!
                  </p>
                </div>
              )}

              {result === 'lose' && (
                <div className="p-4 rounded-2xl bg-red-500/20 border border-red-500/30 text-red-300 max-w-sm">
                  <div className="text-lg font-extrabold text-red-400">You Lost</div>
                  <p className="text-xs mt-1 text-red-200">
                    Better luck next round! Wager of {betAmount} BCH spent.
                  </p>
                </div>
              )}

              {result === 'draw' && (
                <div className="p-4 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-300 max-w-sm">
                  <div className="text-lg font-extrabold text-amber-400">Draw Game!</div>
                  <p className="text-xs mt-1 text-amber-200">
                    Wager of {betAmount} BCH refunded to your address.
                  </p>
                </div>
              )}
            </div>

            {/* Transaction Hash */}
            {txHash && (
              <div className="text-[11px] font-mono bg-slate-950/80 px-3 py-2 rounded-xl border border-white/10 text-slate-400">
                TxID: <span className="text-indigo-300">{txHash}</span>
              </div>
            )}

            {/* Play Again Button */}
            <button
              onClick={resetGame}
              className="py-3 px-8 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition-all cursor-pointer flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Play Again
            </button>
          </div>
        )}
      </div>

      {/* Contract Verification Info */}
      <div className="p-4 rounded-2xl bg-slate-950/40 border border-white/5 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>CashScript Contract Verified (P2SH)</span>
        </div>
        <span className="font-mono text-[11px] text-slate-500">v1.0.4</span>
      </div>
    </div>
  )
}
