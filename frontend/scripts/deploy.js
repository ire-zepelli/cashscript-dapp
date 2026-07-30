import { Contract, ElectrumNetworkProvider } from 'cashscript';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Move definitions: 0x00 = Rock, 0x01 = Paper, 0x02 = Scissors
const MOVES = {
  ROCK: 0x00,
  PAPER: 0x01,
  SCISSORS: 0x02,
};

async function main() {
  console.log('--------------------------------------------------');
  console.log('🚀 AnonymousRPS - CashScript Chipnet Deployment');
  console.log('--------------------------------------------------\n');

  // 1. Load compiled CashScript artifact
  const artifactPath = resolve(__dirname, '../contracts/artifacts/AnonymousRPS.json');
  if (!existsSync(artifactPath)) {
    console.error(`❌ Artifact not found at ${artifactPath}`);
    console.error('Please ensure AnonymousRPS.json artifact exists.');
    process.exit(1);
  }

  const artifact = JSON.parse(readFileSync(artifactPath, 'utf8'));
  console.log(`✅ Loaded contract artifact: ${artifact.contractName}`);

  // 2. Initialize Electrum Network Provider for Chipnet
  const provider = new ElectrumNetworkProvider('chipnet');
  console.log('✅ Connected to BCH Chipnet Electrum Network Provider');

  // 3. Setup Creator Public Key Hash (bytes20)
  // Use environment variable CREATOR_PKH if present, else generate demo PKH
  let creatorPkh = process.env.CREATOR_PKH;
  if (!creatorPkh) {
    creatorPkh = '0x' + crypto.randomBytes(20).toString('hex');
    console.log(`ℹ️  No CREATOR_PKH supplied in env. Generated demo PKH: ${creatorPkh}`);
  } else {
    if (!creatorPkh.startsWith('0x')) creatorPkh = '0x' + creatorPkh;
    console.log(`🔑 Using Creator PKH: ${creatorPkh}`);
  }

  // 4. Secret Move & Commitment Setup
  // Creator move: 0x00 (Rock) by default, or read from env CREATOR_MOVE
  const moveArg = process.env.CREATOR_MOVE !== undefined ? parseInt(process.env.CREATOR_MOVE, 10) : MOVES.ROCK;
  const creatorMoveByte = Buffer.from([moveArg]);

  // 32-byte secret salt
  const creatorSaltHex = process.env.CREATOR_SALT || crypto.randomBytes(32).toString('hex');
  const creatorSaltBuffer = Buffer.from(creatorSaltHex.replace(/^0x/, ''), 'hex');
  const creatorSaltParam = '0x' + creatorSaltBuffer.toString('hex');

  // Commitment calculation: sha256(creatorMove + creatorSalt)
  const preimage = Buffer.concat([creatorMoveByte, creatorSaltBuffer]);
  const commitmentHash = crypto.createHash('sha256').update(preimage).digest('hex');
  const creatorCommitment = '0x' + commitmentHash;

  const moveName = Object.keys(MOVES).find((k) => MOVES[k] === moveArg) || 'CUSTOM';

  console.log('\n--- Secret Game Commitment ---');
  console.log(`- Selected Move: ${moveArg} (${moveName})`);
  console.log(`- Secret Salt: ${creatorSaltParam}`);
  console.log(`- Computed Commitment (SHA256): ${creatorCommitment}`);

  // 5. Contract Parameters
  const stake = BigInt(process.env.STAKE || '10000'); // satoshis
  const acceptTimeout = BigInt(process.env.ACCEPT_TIMEOUT || '10'); // blocks
  const revealTimeout = BigInt(process.env.REVEAL_TIMEOUT || '10'); // blocks

  console.log('\n--- Contract Parameters ---');
  console.log(`- Stake: ${stake} satoshis`);
  console.log(`- Accept Timeout: ${acceptTimeout} blocks`);
  console.log(`- Reveal Timeout: ${revealTimeout} blocks`);

  // 6. Instantiate CashScript Contract
  const contract = new Contract(
    artifact,
    [creatorPkh, creatorCommitment, stake, acceptTimeout, revealTimeout],
    { provider }
  );

  console.log('\n==================================================');
  console.log(`🎮 AnonymousRPS Contract Address (Chipnet):`);
  console.log(`👉 ${contract.address}`);
  if (contract.tokenAddress) {
    console.log(`🏷️ Token Address (Chipnet):`);
    console.log(`👉 ${contract.tokenAddress}`);
  }
  console.log('==================================================\n');

  // 7. Check Chipnet Network Status & UTXOs
  try {
    const balance = await contract.getBalance();
    console.log(`💰 Current Contract Balance: ${balance} satoshis`);

    const utxos = await contract.getUtxos();
    console.log(`📦 Active Contract UTXOs: ${utxos.length}`);
    if (utxos.length > 0) {
      console.log(utxos);
    }
  } catch (err) {
    console.warn('⚠️ Could not query live network status:', err?.message || err);
  }

  // 8. Save deployment details to file for reference / dApp usage
  const deploymentData = {
    contractName: artifact.contractName,
    address: contract.address,
    tokenAddress: contract.tokenAddress || null,
    network: 'chipnet',
    timestamp: new Date().toISOString(),
    constructorArgs: {
      creatorPkh,
      creatorCommitment,
      stake: stake.toString(),
      acceptTimeout: acceptTimeout.toString(),
      revealTimeout: revealTimeout.toString(),
    },
    secretData: {
      creatorMove: moveArg,
      moveName,
      creatorSalt: creatorSaltParam,
      note: 'KEEP THIS SALT SECRET UNTIL REVEAL PHASE!',
    },
  };

  const outputPath = resolve(__dirname, '../contracts/latest-deployment.json');
  writeFileSync(outputPath, JSON.stringify(deploymentData, null, 2));
  console.log(`\n💾 Saved deployment details to: ${outputPath}`);

  console.log('\n--------------------------------------------------');
  console.log('📋 Next Steps to Play on Chipnet:');
  console.log('1. Fund your creator wallet with Chipnet BCH using a faucet:');
  console.log('   - https://chipnet.imaginary.cash');
  console.log('   - https://tbch.cash');
  console.log('2. Mint/transfer a mutable CashToken NFT + stake satoshis to:');
  console.log(`   ${contract.address}`);
  console.log('   (Token NFT commitment: 0x00 for open challenge)');
  console.log('--------------------------------------------------\n');
}

main().catch((err) => {
  console.error('❌ Deployment script error:', err);
  process.exit(1);
});
