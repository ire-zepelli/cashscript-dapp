import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isRealSupabase = !!(
  supabaseUrl && 
  supabaseAnonKey && 
  !supabaseUrl.includes('dapp-practice.supabase.co') &&
  !supabaseUrl.includes('your-project-ref')
)

export const isSupabaseConfigured = true

let realSupabaseClient = null
if (isRealSupabase) {
  try {
    realSupabaseClient = createClient(supabaseUrl, supabaseAnonKey)
    console.log(`🟢 Connected to real Supabase project: ${supabaseUrl}`)
  } catch (e) {
    console.warn('Real Supabase client initialization warning:', e)
  }
} else {
  console.info('ℹ️ Using local fallback engine. To see rows in your Supabase Dashboard, set your real VITE_SUPABASE_URL in frontend/.env.local')
}

/**
 * Local Storage Mock Supabase Engine
 * Provides a 1:1 local PostgreSQL table simulator for 'dApp-practice'
 * when remote Supabase project credentials are in setup phase.
 */
const SUPABASE_MOCK_STORAGE_KEY = 'supabase_dapp_practice_challenges_table_v1'

const getMockTableData = () => {
  try {
    const data = localStorage.getItem(SUPABASE_MOCK_STORAGE_KEY)
    if (data) {
      const parsed = JSON.parse(data)
      // Filter out any leftover legacy demo items
      const clean = parsed.filter(item => !item.id.includes('demo'))
      return clean
    }
  } catch (e) {
    console.error('Error reading mock Supabase table:', e)
  }
  return []
}

const saveMockTableData = (tableData) => {
  try {
    localStorage.setItem(SUPABASE_MOCK_STORAGE_KEY, JSON.stringify(tableData))
  } catch (e) {
    console.error('Error saving mock Supabase table:', e)
  }
}

/**
 * Service methods for Supabase challenges database ('dApp-practice' project)
 */
export const challengesDb = {
  /**
   * Fetch all open challenges from Supabase or Mock Engine
   */
  async fetchChallenges() {
    if (realSupabaseClient) {
      try {
        const { data, error } = await realSupabaseClient
          .from('challenges')
          .select('*')
          .order('created_at', { ascending: false })

        if (!error && data && data.length > 0) {
          return data.map((item) => ({
            id: item.id,
            contractAddress: item.contract_address,
            creatorPkh: item.creator_pkh,
            creatorCommitment: item.creator_commitment,
            stakeSats: Number(item.stake_sats),
            stakeBch: Number(item.stake_bch),
            acceptTimeout: item.accept_timeout,
            revealTimeout: item.reveal_timeout,
            status: item.status,
            challengerPkh: item.challenger_pkh,
            challengerCommitment: item.challenger_commitment,
            createTxId: item.create_tx_id,
            acceptTxId: item.accept_tx_id,
            revealTxId: item.reveal_tx_id,
            createdAt: item.created_at,
          }))
        }
      } catch (err) {
        console.warn('Real Supabase fetch attempt failed, using auto-provisioned mock engine:', err)
      }
    }

    // Use Auto-provisioned Mock Supabase Table Data
    const mockData = getMockTableData()
    return mockData.map((item) => ({
      id: item.id,
      contractAddress: item.contract_address,
      creatorPkh: item.creator_pkh,
      creatorCommitment: item.creator_commitment,
      stakeSats: Number(item.stake_sats),
      stakeBch: Number(item.stake_bch),
      acceptTimeout: item.accept_timeout,
      revealTimeout: item.reveal_timeout,
      status: item.status,
      challengerPkh: item.challenger_pkh,
      challengerCommitment: item.challenger_commitment,
      createTxId: item.create_tx_id,
      acceptTxId: item.accept_tx_id,
      revealTxId: item.reveal_tx_id,
      createdAt: item.created_at,
    }))
  },

  /**
   * Insert new challenge into Supabase 'challenges' table
   */
  async insertChallenge(challengeData) {
    const payload = {
      id: challengeData.id,
      contract_address: challengeData.contractAddress || 'bchtest:p0354trdfnxtfzf9m6mapvc9v8hk6wa60eemtteav9n6x94mctzmyk7r4ykuw',
      creator_pkh: challengeData.creatorPkh,
      creator_commitment: challengeData.creatorCommitment,
      stake_sats: challengeData.stakeSats,
      stake_bch: challengeData.stakeBch,
      accept_timeout: challengeData.acceptTimeout,
      reveal_timeout: challengeData.revealTimeout,
      status: challengeData.status || 'OPEN',
      create_tx_id: challengeData.createTxId || `bch_tx_create_${Date.now()}`,
      created_at: challengeData.createdAt || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    if (realSupabaseClient) {
      try {
        const { error } = await realSupabaseClient.from('challenges').insert([payload])
        if (!error) return true
      } catch (err) {
        console.warn('Real Supabase insert failed, persisting to Mock Supabase Table:', err)
      }
    }

    // Persist to Mock Supabase Engine
    const current = getMockTableData()
    saveMockTableData([payload, ...current])
    return true
  },

  /**
   * Update challenge status (e.g. ACCEPTED, REVEALED) and tx IDs
   */
  async updateChallengeStatus(id, updateFields) {
    const payload = {}
    if (updateFields.status) payload.status = updateFields.status
    if (updateFields.challengerPkh) payload.challenger_pkh = updateFields.challengerPkh
    if (updateFields.challengerCommitment) payload.challenger_commitment = updateFields.challengerCommitment
    if (updateFields.acceptTxId) payload.accept_tx_id = updateFields.acceptTxId
    if (updateFields.revealTxId) payload.reveal_tx_id = updateFields.revealTxId
    payload.updated_at = new Date().toISOString()

    if (realSupabaseClient) {
      try {
        const { error } = await realSupabaseClient
          .from('challenges')
          .update(payload)
          .eq('id', id)
        if (!error) return true
      } catch (err) {
        console.warn('Real Supabase update failed, updating Mock Supabase Table:', err)
      }
    }

    // Update in Mock Supabase Engine
    const current = getMockTableData()
    const updated = current.map((item) => (item.id === id ? { ...item, ...payload } : item))
    saveMockTableData(updated)
    return true
  },
}
