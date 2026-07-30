import { useState, useEffect } from 'react'
import { X, Swords, ShieldAlert, Sparkles, Copy, Check, RefreshCw, Lock, Zap, Database, Coins, Wallet, AlertCircle } from 'lucide-react'
import { Contract, ElectrumNetworkProvider } from 'cashscript'
import artifact from '../../contracts/artifacts/AnonymousRPS.json'
import { secretVault } from '../services/secretVault'
import { sendPaytacaTx } from '../services/walletConnectService'

const TOKEN_SYMBOL = 'ARPS'
const TOKEN_CATEGORY = '0x9823044ff30af79ed2c20c967e5c67ec53de3336000000000000000000000000'

const MOVES = [
  { id: 0, name: 'Rock (Guu)', value: '0x00', icon: '✊', color: 'from-amber-500 to-red-600', shadow: 'shadow-amber-500/30' },
  { id: 1, name: 'Paper (Maa)', value: '0x01', icon: '🖐️', color: 'from-blue-500 to-indigo-600', shadow: 'shadow-blue-500/30' },
  { id: 2, name: 'Scissors (Chii)', icon: '✌️', beats: 1, color: 'from-emerald-500 to-teal-600', shadow: 'shadow-emerald-500/30' },
]

// Helper function to calculate SHA-256 hex string in browser
async function computeSha256(hexString) {
  const cleanHex = hexString.replace(/^0x/, '')
  const byteArray = new Uint8Array(cleanHex.match(/.{1,2}/g).map((byte) => parseInt(byte, 16)))
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', byteArray)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return '0x' + hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
}

export default function CreateChallengeModal({ isOpen, onClose, onCreateChallenge, walletName, manager }) {
  const [selectedMove, setSelectedMove] = useState(MOVES[0])
  const [stakeBch, setStakeBch] = useState('0.001')
  const [acceptTimeout, setAcceptTimeout] = useState('10')
  const [revealTimeout, setRevealTimeout] = useState('10')
  const [secretSalt, setSecretSalt] = useState('')
  const [commitmentHash, setCommitmentHash] = useState('')
  const [derivedAddress, setDerivedAddress] = useState('')
  const [derivedTokenAddress, setDerivedTokenAddress] = useState('')
  const [copiedSalt, setCopiedSalt] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [signStatus, setSignStatus] = useState('') // Status message during wallet signing
  const [walletError, setWalletError] = useState(null)
  const [step, setStep] = useState(1) // 1: Setup, 2: Salt & Commitment Backup

  // Generate 32-byte random salt in hex
  const generateNewSalt = () => {
    const randomArray = new Uint8Array(32)
    window.crypto.getRandomValues(randomArray)
    const saltHex = '0x' + Array.from(randomArray).map((b) => b.toString(16).padStart(2, '0')).join('')
    setSecretSalt(saltHex)
  }

  useEffect(() => {
    if (isOpen && !secretSalt) {
      generateNewSalt()
    }
  }, [isOpen])

  // Recalculate commitment & derive CashScript contract P2SH address
  useEffect(() => {
    if (secretSalt && selectedMove !== null) {
      const moveHex = selectedMove.id.toString(16).padStart(2, '0')
      const preimageHex = moveHex + secretSalt.replace(/^0x/, '')
      
      computeSha256(preimageHex).then(async (commitment) => {
        setCommitmentHash(commitment)
        
        try {
          const creatorPkh = '0x' + Array.from(window.crypto.getRandomValues(new Uint8Array(20))).map(b => b.toString(16).padStart(2, '0')).join('')
          const sats = Math.round(parseFloat(stakeBch || '0.001') * 100000000)
          const provider = new ElectrumNetworkProvider('chipnet')
          
          const contract = new Contract(
            artifact,
            [creatorPkh, commitment, BigInt(sats), BigInt(parseInt(acceptTimeout, 10) || 10), BigInt(parseInt(revealTimeout, 10) || 10)],
            { provider }
          )
          
          setDerivedAddress(contract.address)
          if (contract.tokenAddress) {
            setDerivedTokenAddress(contract.tokenAddress)
          }
        } catch (err) {
          console.warn('Error deriving CashScript contract address:', err)
        }
      })
    }
  }, [selectedMove, secretSalt, stakeBch, acceptTimeout, revealTimeout])

  if (!isOpen) return null

  const handleCopySalt = () => {
    navigator.clipboard.writeText(secretSalt)
    setCopiedSalt(true)
    setTimeout(() => setCopiedSalt(false), 2000)
  }

  // Request Transaction Signature from Connected Wallet
  const handleSubmit = async () => {
    setWalletError(null)
    setIsSubmitting(true)
    setSignStatus('Requesting wallet signature approval...')

    const sats = Math.round(parseFloat(stakeBch) * 100000000)
    const gameId = `game_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    const creatorPkh = '0x' + Array.from(window.crypto.getRandomValues(new Uint8Array(20))).map(b => b.toString(16).padStart(2, '0')).join('')

    let contractAddress = derivedAddress
    try {
      const provider = new ElectrumNetworkProvider('chipnet')
      const contract = new Contract(
        artifact,
        [creatorPkh, commitmentHash, BigInt(sats), BigInt(parseInt(acceptTimeout, 10)), BigInt(parseInt(revealTimeout, 10))],
        { provider }
      )
      contractAddress = contract.address
    } catch (e) {
      console.warn('Contract instantiation warning:', e)
    }

    let txId = null

    const activeWalletProvider = window.paytaca || manager || window.bitcoin

    if (!activeWalletProvider) {
      setWalletError('Paytaca Wallet is not connected! Please connect your Paytaca or WalletConnect wallet first.')
      setIsSubmitting(false)
      setSignStatus('')
      return
    }

    // 1. TRIGGER REAL PAYTACA WALLET SIGNATURE REQUEST
    try {
      setSignStatus('Prompting Paytaca Wallet for signature approval...')
      txId = await sendPaytacaTx(activeWalletProvider, {
        to: contractAddress,
        value: sats,
      })
    } catch (err) {
      console.error('Paytaca wallet signature error:', err)
      setWalletError(err?.message || 'Transaction signature request was rejected by Paytaca Wallet.')
      setIsSubmitting(false)
      setSignStatus('')
      return
    }

    // 2. SAVE PRIVATE SECRETS STRICTLY TO BROWSER LOCALSTORAGE
    secretVault.saveSecret(gameId, {
      move: selectedMove.id,
      salt: secretSalt,
      walletDerivationIndex: 0,
    })

    // 3. PREPARE PUBLIC DYNAMIC CHALLENGE METADATA WITH REAL TXID
    const challengeData = {
      id: gameId,
      tokenSymbol: TOKEN_SYMBOL,
      tokenCategory: TOKEN_CATEGORY,
      contractAddress,
      creatorPkh,
      creatorCommitment: commitmentHash,
      stakeSats: sats,
      stakeBch: parseFloat(stakeBch),
      acceptTimeout: parseInt(acceptTimeout, 10),
      revealTimeout: parseInt(revealTimeout, 10),
      status: 'OPEN',
      createTxId: txId,
      createdAt: new Date().toISOString(),
    }

    setIsSubmitting(false)
    setSignStatus('')
    setStep(1)
    onCreateChallenge(challengeData)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Dark Glassmorphic Backdrop */}
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity animate-fade-in"
      />

      {/* Modal Dialog Window */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-slate-900/90 border border-white/15 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] z-10 text-white backdrop-blur-2xl">
        {/* Glow Accents */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="relative z-10 flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-amber-500 to-red-600 text-white shadow-md shadow-amber-500/20">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg tracking-tight">Create Jajanken Challenge</h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
                  {TOKEN_SYMBOL} Token
                </span>
              </div>
              <p className="text-xs text-slate-400">Deploy dynamic CashScript contract on Chipnet</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wallet Connection Status Bar */}
        <div className="px-6 py-2 bg-slate-950/60 border-b border-white/5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Wallet className="w-4 h-4 text-emerald-400" />
            <span>Signing Wallet: <strong className="text-white">{walletName || 'Paytaca / WalletConnect'}</strong></span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
            Signature Required
          </span>
        </div>

        {/* Error Alert */}
        {walletError && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
            <span>{walletError}</span>
          </div>
        )}

        {/* Modal Content */}
        <div className="relative z-10 p-6 space-y-5">
          {step === 1 ? (
            <>
              {/* Move Selection */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 block flex items-center justify-between">
                  <span>1. Choose Secret Move</span>
                  <span className="text-[10px] text-amber-400 font-normal">Encrypted on-chain</span>
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {MOVES.map((move) => {
                    const isSelected = selectedMove.id === move.id
                    return (
                      <button
                        key={move.id}
                        type="button"
                        onClick={() => setSelectedMove(move)}
                        className={`flex flex-col items-center justify-center p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? `bg-gradient-to-b ${move.color} border-white/40 text-white shadow-lg ${move.shadow} scale-105`
                            : 'bg-slate-950/60 border-white/10 hover:border-white/20 text-slate-300 hover:bg-slate-950'
                        }`}
                      >
                        <span className="text-3xl mb-1">{move.icon}</span>
                        <span className="text-xs font-bold">{move.name.split(' ')[0]}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Wager Input */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 block">
                  2. Stake Wager (BCH)
                </label>
                <div className="grid grid-cols-4 gap-2 mb-2">
                  {['0.001', '0.005', '0.01', '0.05'].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setStakeBch(amt)}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        stakeBch === amt
                          ? 'bg-amber-500 border-amber-400 text-white shadow-md shadow-amber-500/20'
                          : 'bg-slate-950/60 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {amt} BCH
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <input
                    type="number"
                    step="0.0001"
                    min="0.00001"
                    value={stakeBch}
                    onChange={(e) => setStakeBch(e.target.value)}
                    className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-amber-500"
                    placeholder="Enter custom BCH stake"
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-slate-500 font-mono">
                    ≈ {Math.round((parseFloat(stakeBch) || 0) * 100000000).toLocaleString()} sats
                  </span>
                </div>
              </div>

              {/* Timeout Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 block">
                    Accept Timeout (Blocks)
                  </label>
                  <input
                    type="number"
                    value={acceptTimeout}
                    onChange={(e) => setAcceptTimeout(e.target.value)}
                    className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 block">
                    Reveal Timeout (Blocks)
                  </label>
                  <input
                    type="number"
                    value={revealTimeout}
                    onChange={(e) => setRevealTimeout(e.target.value)}
                    className="w-full bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Dynamic Derived Address Preview */}
              {derivedAddress && (
                <div className="p-3 rounded-2xl bg-slate-950/80 border border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-semibold text-amber-400 flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" /> CashScript Chipnet P2SH32 Address
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">Auto-Derived</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-300 truncate">
                    {derivedAddress}
                  </div>
                </div>
              )}

              {/* Step 1 Next Button */}
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-white font-bold text-sm shadow-lg shadow-amber-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Continue to Commitment & Wallet Signing</span>
                <Sparkles className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              {/* Step 2: Secret Vault Notice */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                  <ShieldAlert className="w-5 h-5 flex-shrink-0" />
                  <span>Wallet Transaction Authorization Required</span>
                </div>
                <p className="text-xs text-amber-200/90 leading-relaxed">
                  Clicking <strong className="text-white">Sign & Broadcast Transaction</strong> will open your connected wallet (<strong className="text-white">{walletName || 'Paytaca Wallet'}</strong>) to sign and broadcast the initial stake deposit to Chipnet.
                </p>
              </div>

              {/* Salt Copy Box */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Secret Salt (Saved to Local Storage)
                </label>
                <div className="flex gap-2">
                  <div className="flex-1 font-mono text-xs bg-slate-950 p-3 rounded-xl border border-white/10 text-amber-300 overflow-x-auto break-all">
                    {secretSalt}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySalt}
                    className="px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
                    title="Copy Secret Salt"
                  >
                    {copiedSalt ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Computed Commitment Display */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Public SHA-256 Commitment (On-Chain)
                </label>
                <div className="font-mono text-xs bg-slate-950/90 p-3 rounded-xl border border-white/10 text-indigo-300 break-all">
                  {commitmentHash}
                </div>
              </div>

              {/* Status Message while signing */}
              {signStatus && (
                <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin flex-shrink-0 text-indigo-400" />
                  <span>{signStatus}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-semibold text-xs transition-all cursor-pointer"
                >
                  Back
                </button>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-2 py-3 px-6 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-white font-bold text-xs shadow-lg shadow-amber-500/25 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Awaiting Wallet Approval...</span>
                    </>
                  ) : (
                    <>
                      <Wallet className="w-4 h-4" />
                      <span>Sign & Broadcast Transaction</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
