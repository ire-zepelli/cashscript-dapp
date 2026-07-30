import { SignClient } from '@walletconnect/sign-client'

// Use project ID from environment variables or a fallback demo project ID for testing
const DEFAULT_PROJECT_ID = '3a8170812b534d0ff9d794f19a901d64'

let signClientInstance = null

export async function getSignClient() {
  if (signClientInstance) return signClientInstance

  const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || DEFAULT_PROJECT_ID

  signClientInstance = await SignClient.init({
    projectId,
    metadata: {
      name: 'CashScript dApp',
      description: 'Bitcoin Cash dApp built with CashScript',
      url: window.location.origin,
      icons: ['https://avatars.githubusercontent.com/u/37784886']
    }
  })

  return signClientInstance
}

/**
 * Creates a real WalletConnect session for Paytaca & BCH wallets
 */
export async function createWalletConnectSession() {
  const client = await getSignClient()

  // Required and Optional namespaces for Paytaca / Bitcoin Cash (bch:mainnet / bch:chipnet)
  const { uri, approval } = await client.connect({
    optionalNamespaces: {
      bch: {
        methods: [
          'bch_sendTransaction',
          'bch_signTransaction',
          'bch_signMessage',
          'bch_getAddresses',
          'paytaca_sendTransaction',
          'paytaca_signTransaction'
        ],
        chains: ['bch:mainnet', 'bch:chipnet'],
        events: ['addressesChanged']
      }
    }
  })

  return {
    uri,
    approvalPromise: approval()
  }
}

/**
 * Universal dispatcher for sending/signing transactions with Paytaca & WalletConnect providers
 */
export async function sendPaytacaTx(provider, { to, value }) {
  console.log('🔍 Inspecting Paytaca Wallet Provider:', provider)

  const injected = window.paytaca || window.bitcoin || window.WalletConnect
  const activeProvider = provider || injected

  if (!activeProvider) {
    throw new Error('Paytaca Wallet is not connected! Please connect your wallet first.')
  }

  const valueSats = typeof value === 'bigint' ? Number(value) : Number(value)
  const payload = {
    to,
    value: valueSats,
    satoshis: valueSats,
    amount: valueSats,
  }

  // Path 1: Direct provider.sendTransaction or provider.signTransaction methods
  const directMethods = ['sendTransaction', 'signTransaction', 'sendBchTransaction', 'signBchTransaction']
  for (const fnName of directMethods) {
    if (typeof activeProvider[fnName] === 'function') {
      try {
        console.log(`Executing provider.${fnName}...`)
        const res = await activeProvider[fnName](payload)
        const txId = res?.txId || res?.hash || (typeof res === 'string' ? res : null)
        if (txId) return txId
      } catch (e) {
        console.warn(`provider.${fnName} failed:`, e?.message || e)
      }
    }
  }

  // Path 2: activeProvider.request method over Paytaca RPC methods
  if (typeof activeProvider.request === 'function') {
    const methodsToTry = [
      'bch_sendTransaction',
      'bch_signTransaction',
      'paytaca_sendTransaction',
      'paytaca_signTransaction'
    ]

    for (const method of methodsToTry) {
      try {
        console.log(`Executing activeProvider.request({ method: '${method}' })...`)
        const res = await activeProvider.request({
          method,
          params: [payload]
        })
        const txId = res?.txId || res?.hash || (typeof res === 'string' ? res : null)
        if (txId) return txId
      } catch (err) {
        console.warn(`RPC method ${method} failed:`, err?.message || err)
      }
    }
  }

  // Path 3: WalletConnect SignClient session request
  const sc = activeProvider.client || activeProvider.signClient || signClientInstance
  const session = activeProvider.session || activeProvider.currentSession
  if (sc && session?.topic) {
    const methodsToTry = ['bch_signTransaction', 'bch_sendTransaction', 'paytaca_signTransaction']
    const chainId = session.namespaces?.bch?.chains?.[0] || 'bch:mainnet'

    for (const method of methodsToTry) {
      try {
        console.log(`Executing SignClient.request({ topic: '${session.topic}', method: '${method}' })...`)
        const res = await sc.request({
          topic: session.topic,
          chainId,
          request: {
            method,
            params: [payload]
          }
        })
        const txId = res?.txId || res?.hash || (typeof res === 'string' ? res : null)
        if (txId) return txId
      } catch (e) {
        console.warn(`SignClient request ${method} failed:`, e?.message || e)
      }
    }
  }

  // Path 4: Check if window.paytaca exists as injected extension
  if (window.paytaca && window.paytaca !== activeProvider) {
    try {
      console.log('Executing window.paytaca.sendTransaction...')
      const res = await window.paytaca.sendTransaction(payload)
      const txId = res?.txId || res?.hash || (typeof res === 'string' ? res : null)
      if (txId) return txId
    } catch (e) {
      console.warn('window.paytaca.sendTransaction failed:', e)
    }
  }

  throw new Error('Paytaca Wallet connected, but could not execute transaction. Please check your Paytaca wallet permissions or reconnect.')
}
