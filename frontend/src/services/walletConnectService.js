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
 * Creates a real WalletConnect session and returns the actual URI
 * for scanning with Paytaca / WalletConnect compatible BCH wallets.
 */
export async function createWalletConnectSession() {
  const client = await getSignClient()

  // Required namespaces for Bitcoin Cash (bch:mainnet / bch:chipnet) or eip155/bch
  const { uri, approval } = await client.connect({
    requiredNamespaces: {
      bch: {
        methods: [
          'bch_signTransaction',
          'bch_signMessage',
          'bch_getAddresses'
        ],
        chains: ['bch:mainnet'],
        events: ['addressesChanged']
      }
    }
  })

  return {
    uri,
    approvalPromise: approval()
  }
}
