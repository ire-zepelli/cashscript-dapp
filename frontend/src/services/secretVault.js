const SECRET_VAULT_KEY = 'jajanken_secret_vault_v1'

/**
 * Secret Vault Service for storing private game secrets strictly inside browser localStorage.
 * Keeps secret move, 32-byte salt, and HD wallet derivation index safe from public network DBs.
 */
export const secretVault = {
  /**
   * Save game secrets for a specific challenge ID
   * @param {string} gameId
   * @param {Object} secretData
   * @param {number} secretData.move - 0: Rock, 1: Paper, 2: Scissors
   * @param {string} secretData.salt - 32-byte hex salt
   * @param {number} secretData.walletDerivationIndex - HD key derivation index
   */
  saveSecret(gameId, { move, salt, walletDerivationIndex = 0 }) {
    try {
      const vault = this.getAllSecrets()
      vault[gameId] = {
        gameId,
        move,
        salt,
        walletDerivationIndex,
        createdAt: new Date().toISOString(),
      }
      localStorage.setItem(SECRET_VAULT_KEY, JSON.stringify(vault))
      return vault[gameId]
    } catch (err) {
      console.error('Failed to save secret to localStorage vault:', err)
      return null
    }
  },

  /**
   * Retrieve secret details for a specific gameId
   */
  getSecret(gameId) {
    try {
      const vault = this.getAllSecrets()
      return vault[gameId] || null
    } catch (err) {
      console.error('Failed to read secret from vault:', err)
      return null
    }
  },

  /**
   * Retrieve all saved local secrets dictionary
   */
  getAllSecrets() {
    try {
      const saved = localStorage.getItem(SECRET_VAULT_KEY)
      return saved ? JSON.parse(saved) : {}
    } catch {
      return {}
    }
  },

  /**
   * Delete secret for a game after reveal/completion
   */
  removeSecret(gameId) {
    try {
      const vault = this.getAllSecrets()
      delete vault[gameId]
      localStorage.setItem(SECRET_VAULT_KEY, JSON.stringify(vault))
    } catch (err) {
      console.error('Failed to remove secret from vault:', err)
    }
  },
}
