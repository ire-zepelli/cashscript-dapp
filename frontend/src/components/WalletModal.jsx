import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Copy, Check, X, Wallet, QrCode, Link2, Loader2, RefreshCw } from 'lucide-react'

export default function WalletModal({ 
  isOpen, 
  onClose, 
  uri, 
  qrUri, 
  state, 
  onReconnect 
}) {
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState('qr') // 'qr' | 'uri'

  if (!isOpen) return null

  const displayUri = uri || ''
  // Use qrUri (uppercase WIZ://...) if available for faster scanning in Paytaca
  const qrValue = qrUri || displayUri

  const handleCopy = async () => {
    if (!displayUri) return
    try {
      await navigator.clipboard.writeText(displayUri)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy: ', err)
    }
  }

  const isLoading = state === 'connecting' && !uri

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop with backdrop-blur */}
      <div 
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Glassmorphic Modal Window */}
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl bg-slate-900/85 backdrop-blur-2xl border border-white/15 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.7)] text-white p-6 sm:p-8 transform transition-all">
        {/* Glow Effects inside modal */}
        <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-purple-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-wide">WizardConnect</h2>
              <p className="text-xs text-slate-400">Paytaca Wallet Connection</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus:outline-none"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Toggle */}
        <div className="flex bg-slate-950/50 p-1 rounded-xl my-5 border border-white/5">
          <button
            onClick={() => setActiveTab('qr')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'qr'
                ? 'bg-indigo-600/80 text-white shadow-md backdrop-blur-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <QrCode className="w-4 h-4" />
            QR Code
          </button>
          <button
            onClick={() => setActiveTab('uri')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'uri'
                ? 'bg-indigo-600/80 text-white shadow-md backdrop-blur-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Link2 className="w-4 h-4" />
            wiz:// URI
          </button>
        </div>

        {/* Main Content Area */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-10 h-10 text-indigo-400 animate-spin mb-3" />
            <p className="text-xs text-slate-300 font-medium">Connecting to Nostr relay & generating wiz:// URI...</p>
          </div>
        ) : activeTab === 'qr' ? (
          <div className="flex flex-col items-center justify-center py-2">
            <div className="p-4 bg-white rounded-2xl shadow-xl border border-white/20 mb-4 relative">
              {qrValue ? (
                <QRCodeSVG 
                  value={qrValue} 
                  size={220}
                  level="L"
                  includeMargin={false}
                />
              ) : (
                <div className="w-[220px] h-[220px] bg-slate-100 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
                </div>
              )}
            </div>
            <p className="text-xs text-slate-300 text-center max-w-xs leading-relaxed">
              Scan this QR code with your <span className="font-semibold text-indigo-300">Paytaca</span> wallet.
            </p>
          </div>
        ) : (
          <div className="py-2 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">
                Paytaca Connection URI (<code className="text-indigo-300">wiz://</code>)
              </label>
              {onReconnect && (
                <button
                  onClick={onReconnect}
                  className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-indigo-300 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  Refresh
                </button>
              )}
            </div>
            <div className="relative">
              <textarea 
                readOnly
                value={displayUri}
                rows={3}
                placeholder="Generating wiz:// URI..."
                className="w-full p-3 pr-10 text-xs font-mono bg-slate-950/80 text-slate-300 border border-white/10 rounded-xl focus:outline-none focus:border-indigo-500/50 resize-none selection:bg-indigo-500/30"
              />
            </div>
            <button
              onClick={handleCopy}
              disabled={!displayUri}
              className={`w-full py-3 px-4 rounded-xl font-medium text-xs flex items-center justify-center gap-2 transition-all duration-200 shadow-lg ${
                copied
                  ? 'bg-emerald-600 text-white shadow-emerald-600/25'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30 disabled:opacity-50'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  Copied wiz:// URI to Clipboard!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy wiz:// URI
                </>
              )}
            </button>
          </div>
        )}

        {/* Footer Copy bar for QR tab */}
        {activeTab === 'qr' && displayUri && (
          <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-mono truncate max-w-[210px]">
              {displayUri}
            </span>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 font-medium px-2 py-1 rounded-lg hover:bg-white/5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
