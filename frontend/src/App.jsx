import { useState, useEffect } from 'react'
import { useWizardConnect } from '@wizardconnect/react'
import { Wallet, LogOut, Database, ShieldCheck, RefreshCw, Sparkles, CheckCircle2, QrCode, Swords, HeartHandshake, ArrowRight, LayoutGrid, ArrowLeft } from 'lucide-react'
import WalletModal from './components/WalletModal'
import Jajanken from './components/Jajanken'
import Donation from './components/Donation'

const LOCAL_STORAGE_SESSION_KEY = 'wizardconnect-session'

function App() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [storedSessionExists, setStoredSessionExists] = useState(false)
  const [activeRoute, setActiveRoute] = useState('hub') // 'hub' | 'jajanken' | 'donation'

  const {
    state,
    uri,
    qrUri,
    walletName,
    manager,
    connect,
    disconnect,
    error
  } = useWizardConnect({
    dappName: 'CashScript dApp',
    persistSession: true,
    sessionKey: LOCAL_STORAGE_SESSION_KEY
  })

  // Synchronize stored session existence
  const checkLocalStorageSession = () => {
    try {
      const savedData = localStorage.getItem(LOCAL_STORAGE_SESSION_KEY)
      setStoredSessionExists(!!savedData)
    } catch {
      setStoredSessionExists(false)
    }
  }

  useEffect(() => {
    checkLocalStorageSession()
  }, [state])

  // Open modal and connect
  const handleOpenModal = () => {
    setIsModalOpen(true)
    if (state === 'idle' || state === 'disconnected') {
      connect()
    }
  }

  // Handle explicit remove connection & purge session from localStorage
  const handleRemoveConnection = async () => {
    try {
      await disconnect()
    } catch (err) {
      console.error('Error during disconnect:', err)
    } finally {
      try {
        localStorage.removeItem(LOCAL_STORAGE_SESSION_KEY)
        localStorage.removeItem('cashscript_dapp_session')
      } catch (e) {
        console.error('Error clearing localStorage:', e)
      }
      setStoredSessionExists(false)
      setIsModalOpen(false)
      setActiveRoute('hub')
    }
  }

  // Start fresh connection (clear previous stale session and open QR modal)
  const handleStartFreshConnection = async () => {
    await handleRemoveConnection()
    setIsModalOpen(true)
    connect()
  }

  // Auto-close modal when connected
  useEffect(() => {
    if (state === 'connected') {
      setIsModalOpen(false)
    }
  }, [state])

  const isConnected = state === 'connected'
  const isReconnecting = (state === 'connecting' || state === 'reconnecting') && storedSessionExists

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-between overflow-x-hidden bg-slate-950 font-sans antialiased text-white selection:bg-indigo-500/30">
      {/* Abstract Background Glow Shapes */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-indigo-600/25 blur-[150px] pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-pink-600/20 blur-[150px] pointer-events-none"></div>
      <div className="absolute top-[25%] right-[15%] w-[40vw] h-[40vw] rounded-full bg-purple-600/20 blur-[160px] pointer-events-none"></div>

      {/* Connected Top Navigation Header */}
      {isConnected && (
        <header className="sticky top-0 z-40 w-full bg-slate-900/80 backdrop-blur-xl border-b border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-lg">
          {/* Logo & Brand */}
          <div 
            onClick={() => setActiveRoute('hub')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="p-2 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-base tracking-tight text-white group-hover:text-indigo-300 transition-colors">
                CashScript dApp
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{walletName || 'Paytaca Connected'}</span>
              </div>
            </div>
          </div>

          {/* Remove Connection Button */}
          <button
            onClick={handleRemoveConnection}
            title="Remove wallet connection and clear stored session"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-semibold transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Remove Connection</span>
          </button>
        </header>
      )}

      {/* Main Container Area */}
      <main className="relative z-10 w-full max-w-5xl px-4 py-8 flex-1 flex flex-col justify-center items-center">
        {isConnected ? (
          activeRoute === 'hub' ? (
            /* 2-Card Selection Screen */
            <div className="w-full max-w-4xl flex flex-col items-center gap-8 py-4">
              <div className="text-center space-y-2 max-w-lg">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Wallet Connected & Ready</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                  Choose a dApp to Continue
                </h2>
                <p className="text-xs sm:text-sm text-slate-400">
                  Select between the <span className="text-amber-400 font-semibold">Jajanken</span> game or the <span className="text-pink-400 font-semibold">Donation</span> smart contract portal.
                </p>
              </div>

              {/* Side-by-side Selection Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
                {/* Jajanken Selection Card */}
                <div
                  onClick={() => setActiveRoute('jajanken')}
                  className="group relative flex flex-col justify-between p-8 rounded-3xl bg-slate-900/80 backdrop-blur-2xl border border-white/15 
                             hover:border-amber-500/60 shadow-[0_15px_35px_-5px_rgba(0,0,0,0.5)] 
                             hover:shadow-[0_20px_40px_-5px_rgba(245,158,11,0.25)] 
                             transition-all duration-300 hover:scale-[1.03] cursor-pointer min-h-[340px] overflow-hidden"
                >
                  <div className="absolute -top-16 -right-16 w-36 h-36 bg-amber-500/15 rounded-full blur-2xl group-hover:bg-amber-500/25 transition-all pointer-events-none" />

                  <div>
                    <div className="p-4 w-fit rounded-2xl bg-gradient-to-tr from-amber-500 to-red-600 text-white shadow-lg shadow-amber-500/30 mb-6 group-hover:scale-110 transition-transform">
                      <Swords className="w-8 h-8" />
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-2xl font-bold text-white group-hover:text-amber-300 transition-colors">
                        Jajanken
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold uppercase">
                        Game
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Play Rock-Paper-Scissors backed by Bitcoin Cash smart contract logic. Commit moves and wager BCH against contract rules.
                    </p>
                  </div>

                  <div className="mt-8 flex items-center justify-between pt-4 border-t border-white/10">
                    <span className="text-xs font-semibold text-amber-400 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                      Launch Jajanken
                    </span>
                    <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 group-hover:bg-amber-500 group-hover:text-white transition-all">
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>

                {/* Donation Selection Card */}
                <div
                  onClick={() => setActiveRoute('donation')}
                  className="group relative flex flex-col justify-between p-8 rounded-3xl bg-slate-900/80 backdrop-blur-2xl border border-white/15 
                             hover:border-pink-500/60 shadow-[0_15px_35px_-5px_rgba(0,0,0,0.5)] 
                             hover:shadow-[0_20px_40px_-5px_rgba(236,72,153,0.25)] 
                             transition-all duration-300 hover:scale-[1.03] cursor-pointer min-h-[340px] overflow-hidden"
                >
                  <div className="absolute -top-16 -right-16 w-36 h-36 bg-pink-500/15 rounded-full blur-2xl group-hover:bg-pink-500/25 transition-all pointer-events-none" />

                  <div>
                    <div className="p-4 w-fit rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 text-white shadow-lg shadow-pink-500/30 mb-6 group-hover:scale-110 transition-transform">
                      <HeartHandshake className="w-8 h-8" />
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-2xl font-bold text-white group-hover:text-pink-300 transition-colors">
                        Donation
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 text-[10px] font-bold uppercase">
                        Vault
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Support open source Bitcoin Cash & CashScript smart contract development by sending tips directly to the donation vault.
                    </p>
                  </div>

                  <div className="mt-8 flex items-center justify-between pt-4 border-t border-white/10">
                    <span className="text-xs font-semibold text-pink-400 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                      Launch Donation
                    </span>
                    <div className="p-2.5 rounded-xl bg-pink-500/20 text-pink-300 group-hover:bg-pink-500 group-hover:text-white transition-all">
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Active Module View with Back Button */
            <div className="w-full flex flex-col items-center gap-4">
              <div className="w-full max-w-2xl flex items-center justify-between mb-2">
                <button
                  onClick={() => setActiveRoute('hub')}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/60 hover:bg-slate-900 text-slate-400 hover:text-white border border-white/10 text-xs font-medium transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to App Selection</span>
                </button>
              </div>

              {activeRoute === 'jajanken' ? (
                <Jajanken walletName={walletName} manager={manager} />
              ) : (
                <Donation walletName={walletName} manager={manager} />
              )}
            </div>
          )
        ) : isReconnecting ? (
          /* Reconnecting State */
          <div className="w-full max-w-md flex flex-col items-center gap-5 p-8 rounded-3xl bg-slate-900/80 backdrop-blur-2xl border border-white/15 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.7)] text-center">
            <div className="p-4 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <RefreshCw className="w-8 h-8 animate-spin" />
            </div>

            <div>
              <h2 className="text-xl font-bold text-white">Restoring Wallet Session...</h2>
              <p className="text-xs text-slate-400 mt-1">
                {walletName ? `Reconnecting to ${walletName}` : 'Connecting to Nostr relay with saved credentials'}
              </p>
            </div>

            <div className="w-full bg-slate-950/60 p-3 rounded-xl border border-white/10 text-xs text-slate-300 flex items-center justify-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Loaded credentials from local storage</span>
            </div>

            <div className="flex flex-col w-full gap-2 mt-2">
              <button
                onClick={handleRemoveConnection}
                className="w-full py-3 px-4 bg-gradient-to-r from-red-500/20 to-pink-500/20 hover:from-red-500/30 hover:to-pink-500/30 text-red-300 border border-red-500/30 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Remove Connection & Clear Session
              </button>

              <button
                onClick={handleStartFreshConnection}
                className="w-full py-2.5 px-4 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-medium rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-indigo-400" />
                Scan New QR Code
              </button>
            </div>
          </div>
        ) : (
          /* Disconnected Landing State */
          <div className="w-full max-w-md flex flex-col items-center gap-6">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md mb-2">
                <Sparkles className="w-6 h-6 text-indigo-400" />
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">
                CashScript dApp
              </h1>
              <p className="text-sm text-slate-400 max-w-xs">
                Connect your Bitcoin Cash wallet to access Jajanken and Donation dApps.
              </p>
            </div>

            <button 
              onClick={handleOpenModal}
              className="w-full relative z-10 flex items-center justify-center gap-3 px-8 py-4 font-semibold text-white rounded-2xl 
                         bg-gradient-to-r from-indigo-600/90 to-purple-600/90 hover:from-indigo-500 hover:to-purple-500
                         border border-white/20 
                         shadow-[0_8px_32px_0_rgba(79,70,229,0.37)] 
                         transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_12px_40px_0_rgba(124,58,237,0.45)]
                         focus:outline-none focus:ring-4 focus:ring-purple-500/50 cursor-pointer"
            >
              <Wallet className="w-5 h-5 text-indigo-200" />
              <span>Sign in to Wallet</span>
            </button>

            <div className="flex items-center gap-2 text-xs text-slate-400/80 bg-slate-900/40 px-4 py-2 rounded-full border border-white/5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sessions are saved in local storage for auto-reconnect</span>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full py-4 text-center text-xs text-slate-500 border-t border-white/5">
        CashScript dApp &bull; Powered by WizardConnect & Bitcoin Cash
      </footer>

      {/* WizardConnect Glassmorphic Modal */}
      <WalletModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        uri={uri}
        qrUri={qrUri}
        state={state}
        onReconnect={() => connect()}
      />
    </div>
  )
}

export default App




