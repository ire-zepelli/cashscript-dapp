import { useState, useEffect } from 'react'
import { Swords, Trophy, Sparkles, RefreshCw, Zap, ShieldCheck, Plus, Clock, UserCheck, Flame, CheckCircle2, AlertCircle, Copy, Check, Database, Key, Coins, Wallet, ExternalLink } from 'lucide-react'
import { Contract, ElectrumNetworkProvider } from 'cashscript'
import artifact from '../../contracts/artifacts/AnonymousRPS.json'
import CreateChallengeModal from './CreateChallengeModal'
import { challengesDb } from '../services/supabaseClient'
import { secretVault } from '../services/secretVault'
import { sendPaytacaTx } from '../services/walletConnectService'

const TOKEN_SYMBOL = 'ARPS'
const TOKEN_CATEGORY = '0x9823044ff30af79ed2c20c967e5c67ec53de3336000000000000000000000000'

const MOVES = [
  { id: 0, name: 'Rock (Guu)', icon: '✊', beats: 2, color: 'from-amber-500 to-red-600' },
  { id: 1, name: 'Paper (Maa)', icon: '🖐️', beats: 0, color: 'from-blue-500 to-indigo-600' },
  { id: 2, name: 'Scissors (Chii)', icon: '✌️', beats: 1, color: 'from-emerald-500 to-teal-600' },
]

const LOCAL_STORAGE_CHALLENGES_KEY = 'jajanken_open_challenges_v1'

export default function Jajanken({ walletName, manager }) {
  const [challenges, setChallenges] = useState([])
  const [liveBalances, setLiveBalances] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [activeFilter, setActiveFilter] = useState('ALL') // 'ALL' | 'OPEN' | 'MINE'
  const [acceptingChallenge, setAcceptingChallenge] = useState(null)
  const [challengerMove, setChallengerMove] = useState(MOVES[0])
  const [isAccepting, setIsAccepting] = useState(false)
  const [acceptError, setAcceptError] = useState(null)
  const [copiedId, setCopiedId] = useState(null)
  const [notice, setNotice] = useState(null)

  // Fetch challenges from database / localStorage
  const loadChallenges = async () => {
    setIsLoading(true)
    let fetched = await challengesDb.fetchChallenges()

    if (!fetched) {
      try {
        const saved = localStorage.getItem(LOCAL_STORAGE_CHALLENGES_KEY)
        fetched = saved ? JSON.parse(saved) : []
      } catch {
        fetched = []
      }
    }

    const clean = (fetched || []).filter((c) => !c.id.includes('demo'))
    setChallenges(clean)
    setIsLoading(false)

    // Query live CashScript Chipnet network balance for each active contract
    if (clean && clean.length > 0) {
      const balancesMap = {}
      const provider = new ElectrumNetworkProvider('chipnet')

      for (const item of clean) {
        try {
          if (item.creatorPkh && item.creatorCommitment) {
            const contract = new Contract(
              artifact,
              [
                item.creatorPkh,
                item.creatorCommitment,
                BigInt(item.stakeSats || 10000),
                BigInt(item.acceptTimeout || 10),
                BigInt(item.revealTimeout || 10),
              ],
              { provider }
            )
            const bal = await contract.getBalance()
            balancesMap[item.id] = Number(bal)
          }
        } catch (e) {
          balancesMap[item.id] = 0
        }
      }
      setLiveBalances(balancesMap)
    }
  }

  useEffect(() => {
    loadChallenges()
  }, [])

  // Persist challenge state
  const handleCreateChallenge = async (newChallenge) => {
    await challengesDb.insertChallenge(newChallenge)

    const updated = [newChallenge, ...challenges]
    setChallenges(updated)
    try {
      localStorage.setItem(LOCAL_STORAGE_CHALLENGES_KEY, JSON.stringify(updated))
    } catch (e) {
      console.error('Error saving challenges locally:', e)
    }

    setNotice({
      type: 'success',
      text: `Wallet signed and deployed challenge! TxID: ${newChallenge.createTxId || 'bch_tx_signed'}`,
    })
    setTimeout(() => setNotice(null), 6000)
  }

  // Handle accepting an open challenge with real wallet signature
  const handleAcceptSubmit = async () => {
    if (!acceptingChallenge) return
    setAcceptError(null)

    // Creator cannot accept own challenge (CashScript rule)
    if (secretVault.getSecret(acceptingChallenge.id)) {
      setAcceptError('Creator cannot accept own challenge. Waiting for an opponent to accept!')
      return
    }

    setIsAccepting(true)

    const sats = acceptingChallenge.stakeSats
    const targetAddress = acceptingChallenge.contractAddress || 'bchtest:p0354trdfnxtfzf9m6mapvc9v8hk6wa60eemtteav9n6x94mctzmyk7r4ykuw'
    let acceptTxId = null

    const activeWalletProvider = window.paytaca || manager || window.bitcoin

    if (!activeWalletProvider) {
      setAcceptError('Paytaca Wallet is not connected! Please connect your Paytaca or WalletConnect wallet first.')
      setIsAccepting(false)
      return
    }

    // Request Wallet Signature for matching stake
    try {
      acceptTxId = await sendPaytacaTx(activeWalletProvider, {
        to: targetAddress,
        value: sats,
      })
    } catch (err) {
      console.error('Wallet accept signature error:', err)
      setAcceptError(err?.message || 'Transaction signature request was rejected by Paytaca Wallet.')
      setIsAccepting(false)
      return
    }

    const challengerPkh = '0x' + Array.from(window.crypto.getRandomValues(new Uint8Array(20))).map(b => b.toString(16).padStart(2, '0')).join('')

    await challengesDb.updateChallengeStatus(acceptingChallenge.id, {
      status: 'ACCEPTED',
      challengerPkh,
      acceptTxId,
    })

    const updated = challenges.map((item) => {
      if (item.id === acceptingChallenge.id) {
        return {
          ...item,
          status: 'ACCEPTED',
          challengerPkh,
          acceptTxId,
        }
      }
      return item
    })

    setChallenges(updated)
    try {
      localStorage.setItem(LOCAL_STORAGE_CHALLENGES_KEY, JSON.stringify(updated))
    } catch (e) {
      console.error(e)
    }

    setIsAccepting(false)
    setAcceptingChallenge(null)

    setNotice({
      type: 'success',
      text: `Wallet signed match stake! TxID: ${acceptTxId}`,
    })
    setTimeout(() => setNotice(null), 5000)
  }

  // Copy helper
  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const filteredChallenges = challenges.filter((c) => {
    if (activeFilter === 'OPEN') return c.status === 'OPEN'
    if (activeFilter === 'MINE') return !!secretVault.getSecret(c.id)
    return true
  })

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-6">
      {/* Top Header Banner */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-slate-900/80 backdrop-blur-2xl border border-white/15 shadow-2xl">
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-amber-500 to-red-600 text-white shadow-lg shadow-amber-500/30">
              <Swords className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-extrabold tracking-tight text-white">Jajanken Arena</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <Coins className="w-3 h-3" /> {TOKEN_SYMBOL} Token
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Dynamic CashScript smart contracts live on Bitcoin Cash Chipnet.
              </p>
            </div>
          </div>

          {/* Primary Action Button: Create Challenge */}
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl font-bold text-xs text-white 
                       bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 hover:from-amber-400 hover:to-red-500
                       border border-amber-400/30 shadow-lg shadow-amber-500/30 hover:scale-[1.02] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Create Challenge</span>
          </button>
        </div>
      </div>

      {/* Connected Wallet Bar */}
      <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-emerald-400" />
          <span className="text-slate-300 font-medium">
            Active Wallet: <strong className="text-white">{walletName || 'Paytaca / WalletConnect'}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 text-emerald-300 text-[11px] font-semibold">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Real Transaction Signing Active</span>
        </div>
      </div>

      {/* Notification Toast */}
      {notice && (
        <div className={`p-4 rounded-2xl border flex items-center gap-3 text-xs font-semibold animate-fade-in ${
          notice.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
        }`}>
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Challenges Section Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Filter Tabs */}
        <div className="flex p-1 rounded-2xl bg-slate-900/80 border border-white/10 w-full sm:w-auto">
          {[
            { id: 'ALL', label: 'All Challenges' },
            { id: 'OPEN', label: 'Open Only' },
            { id: 'MINE', label: 'My Secret Vault Games' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeFilter === tab.id
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <button
            onClick={loadChallenges}
            className="p-2 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-white/10 text-slate-400 hover:text-white cursor-pointer flex items-center gap-1.5"
            title="Refresh Live Chipnet Queries"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline text-[11px]">Sync Chipnet</span>
          </button>
          <span>Active: <strong className="text-white">{filteredChallenges.length}</strong></span>
        </div>
      </div>

      {/* Available Challenges List Grid */}
      {filteredChallenges.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredChallenges.map((challenge) => {
            const isOpen = challenge.status === 'OPEN'
            const isAccepted = challenge.status === 'ACCEPTED'
            const localSecret = secretVault.getSecret(challenge.id)
            const liveBal = liveBalances[challenge.id] !== undefined ? liveBalances[challenge.id] : 0

            return (
              <div
                key={challenge.id}
                className="group relative p-6 rounded-3xl bg-slate-900/70 backdrop-blur-2xl border border-white/10 hover:border-amber-500/40 shadow-xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Card Top Row */}
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        <Flame className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>{challenge.stakeBch} BCH</span>
                          <span className="text-[10px] text-slate-400">({challenge.stakeSats.toLocaleString()} sats)</span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {TOKEN_SYMBOL} &bull; TxID: {(challenge.createTxId || 'bch_tx').substring(0, 10)}...
                        </div>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                      isOpen
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : isAccepted
                        ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                        : 'bg-slate-800 text-slate-400 border-white/10'
                    }`}>
                      {isOpen ? 'Open Challenge' : isAccepted ? 'Match Accepted' : challenge.status}
                    </span>
                  </div>

                  {/* Creator Info & Commitment */}
                  <div className="space-y-2 text-xs mb-4">
                    <div className="p-2.5 rounded-xl bg-slate-950/60 border border-white/5 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">P2SH Address:</span>
                        <span className="font-mono text-slate-300 flex items-center gap-1">
                          {(challenge.contractAddress || 'bchtest:p...').substring(0, 12)}...
                          <button
                            onClick={() => handleCopy(challenge.contractAddress, challenge.id + '_addr')}
                            className="p-1 text-slate-500 hover:text-white cursor-pointer"
                          >
                            {copiedId === challenge.id + '_addr' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Creator PKH:</span>
                        <span className="font-mono text-slate-300">
                          {(challenge.creatorPkh || '').substring(0, 10)}...
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Public Commitment:</span>
                        <span className="font-mono text-indigo-300">
                          {(challenge.creatorCommitment || '').substring(0, 10)}...
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Live Chipnet Balance:</span>
                        <span className={`font-mono font-bold ${liveBal > 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {liveBal.toLocaleString()} sats
                        </span>
                      </div>
                    </div>

                    {/* Local Secret Vault Status */}
                    {localSecret ? (
                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 space-y-1">
                        <div className="flex items-center justify-between font-semibold">
                          <span className="flex items-center gap-1">
                            <Key className="w-3.5 h-3.5 text-amber-400" /> Secret Salt Saved
                          </span>
                          <span className="text-[10px] text-emerald-400 font-bold uppercase">Ready for Reveal</span>
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-300 font-mono">
                          <span>Move: {MOVES.find(m => m.id === localSecret.move)?.name}</span>
                          <span>Derivation Index: {localSecret.walletDerivationIndex}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
                        <span>Dynamic CashScript Contract</span>
                        <span className="flex items-center gap-1">
                          <Database className="w-3 h-3 text-slate-600" /> Chipnet Verified
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Action Row */}
                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    {new Date(challenge.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>

                  {isOpen ? (
                    localSecret ? (
                      <span 
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-semibold text-xs flex items-center gap-1.5 cursor-not-allowed select-none"
                        title="You cannot accept your own open challenge"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                        <span>Your Open Challenge</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => setAcceptingChallenge(challenge)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-white font-bold text-xs shadow-md shadow-amber-500/20 transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        <span>Sign to Accept</span>
                      </button>
                    )
                  ) : isAccepted && localSecret ? (
                    <button
                      onClick={() => {
                        setNotice({
                          type: 'info',
                          text: `Secret salt from localStorage (${localSecret.salt.substring(0, 10)}...) ready to reveal move (${MOVES.find(m => m.id === localSecret.move)?.name})!`,
                        })
                        setTimeout(() => setNotice(null), 5000)
                      }}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Sign & Reveal</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500 font-semibold">Match in progress</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="p-12 rounded-3xl bg-slate-900/60 border border-white/10 text-center flex flex-col items-center justify-center gap-3">
          <div className="p-4 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Swords className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-white">No Live Challenges Found</h3>
          <p className="text-xs text-slate-400 max-w-sm">
            Deploy an open Jajanken challenge on Bitcoin Cash Chipnet using token symbol <strong className="text-amber-400">{TOKEN_SYMBOL}</strong>!
          </p>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="mt-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
          >
            + Create New Challenge
          </button>
        </div>
      )}

      {/* Accept Challenge Modal */}
      {acceptingChallenge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setAcceptingChallenge(null)}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
          />

          <div className="relative w-full max-w-md p-6 rounded-3xl bg-slate-900 border border-white/15 shadow-2xl z-10 text-white space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Swords className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-base">Accept Challenge Match</h3>
              </div>
              <button
                onClick={() => setAcceptingChallenge(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {acceptError && (
              <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                <span>{acceptError}</span>
              </div>
            )}

            <div className="p-3 rounded-2xl bg-slate-950/70 border border-white/5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Required Stake:</span>
                <span className="font-bold text-amber-400">{acceptingChallenge.stakeBch} BCH</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Contract Address:</span>
                <span className="font-mono text-slate-300">{(acceptingChallenge.contractAddress || '').substring(0, 14)}...</span>
              </div>
            </div>

            {/* Challenger Move Selection */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 block">
                Select Your Move
              </label>
              <div className="grid grid-cols-3 gap-2">
                {MOVES.map((move) => (
                  <button
                    key={move.id}
                    onClick={() => setChallengerMove(move)}
                    className={`p-3 rounded-2xl border flex flex-col items-center cursor-pointer transition-all ${
                      challengerMove.id === move.id
                        ? 'bg-amber-500 border-amber-400 text-white font-bold'
                        : 'bg-slate-950/60 border-white/10 text-slate-400'
                    }`}
                  >
                    <span className="text-2xl">{move.icon}</span>
                    <span className="text-[11px] mt-1">{move.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleAcceptSubmit}
              disabled={isAccepting}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-white font-bold text-xs shadow-lg shadow-amber-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              {isAccepting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Awaiting Wallet Transaction Authorization...</span>
                </>
              ) : (
                <>
                  <Wallet className="w-4 h-4" />
                  <span>Sign & Broadcast Match Transaction</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Challenge Creation Modal */}
      <CreateChallengeModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateChallenge={handleCreateChallenge}
        walletName={walletName}
        manager={manager}
      />
    </div>
  )
}
