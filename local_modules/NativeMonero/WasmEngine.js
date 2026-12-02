'use strict'
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const monero = require('monero-ts')
const { checkNode } = require('./node')

function transfersFromTxs (txs, firstSeen = new Map()) {
  const groups = { in: [], out: [], pending: [], failed: [], pool: [] }
  for (const tx of txs) {
    const block = tx.getBlock()
    let timestamp = (block && block.getTimestamp()) || tx.getReceivedTimestamp() || tx.getLastRelayedTimestamp()
    if (!timestamp) {
      // WASM does not always supply a pool receive time. Keep the first local
      // observation until a block timestamp arrives, rather than showing 1970.
      if (!firstSeen.has(tx.getHash())) firstSeen.set(tx.getHash(), Math.floor(Date.now() / 1000))
      timestamp = firstSeen.get(tx.getHash())
    }
    const base = { txid: tx.getHash(), fee: String(tx.getFee() || 0n),
      height: block ? block.getHeight() : 0,
      timestamp,
      unlock_time: String(tx.getUnlockTime() || 0n), payment_id: tx.getPaymentId() }
    const outgoing = tx.getOutgoingTransfer()
    if (outgoing && outgoing.getAccountIndex() === 0) {
      const type = tx.getIsFailed() ? 'failed' : tx.getIsConfirmed() ? 'out' : 'pending'
      groups[type].push({ ...base, amount: String(outgoing.getAmount()),
        destinations: (outgoing.getDestinations() || []).map(d => ({ address: d.getAddress(), amount: String(d.getAmount()) })) })
    }
    const incoming = (tx.getIncomingTransfers() || []).filter(t => t.getAccountIndex() === 0)
    if (incoming.length && !tx.getIsFailed()) {
      groups[tx.getIsConfirmed() ? 'in' : 'pool'].push({ ...base,
        amount: incoming.reduce((sum, t) => sum + t.getAmount(), 0n).toString() })
    }
  }
  return groups
}
class WasmEngine {
  constructor () { this.pending = new Map(); this.firstSeen = new Map() }
  async start (o) {
    this.node = o.node
    this.network = o.network
    const height = o.restoreHeight == null ? 0 : o.restoreHeight
    if (!Number.isSafeInteger(height) || height < 0) throw Error('Invalid restore height')
    // Preserve old RPC caches. Encrypted wallet documents remain the source of keys.
    const directory = path.join(o.directory, 'wasm')
    fs.mkdirSync(directory, { recursive: true })
    const filename = crypto.createHash('sha256').update(o.network + ':' + o.address + ':' + o.password).digest('hex')
    const config = { path: path.join(directory, filename), password: o.password, networkType: o.network,
      server: { uri: o.node, rejectUnauthorized: true }, isTrustedDaemon: false, proxyToWorker: false }
    this.wallet = fs.existsSync(config.path + '.keys')
      ? await monero.openWalletFull(config)
      : await monero.createWalletFull({ ...config, primaryAddress: o.address, privateViewKey: o.viewKey,
        privateSpendKey: o.spendKey || undefined, restoreHeight: height })
    const address = await this.wallet.getPrimaryAddress()
    if (address !== o.address) throw Error('Native wallet address mismatch')
    return { address }
  }
  async snapshot () {
    const node = await checkNode(this.node, this.network)
    await this.wallet.sync()
    const transfers = transfersFromTxs(await this.wallet.getTxs(), this.firstSeen)
    const result = { height: await this.wallet.getHeight(), blockchainHeight: node.height,
      balance: String(await this.wallet.getBalance(0)), unlockedBalance: String(await this.wallet.getUnlockedBalance(0)),
      transfers, node: this.node }
    await this.wallet.save()
    return result
  }
  async integratedAddress (address, paymentId) {
    const result = await this.wallet.getIntegratedAddress(address, paymentId)
    return { integrated_address: result.getIntegratedAddress() }
  }
  async prepare (address, amount, sweep, priority = 1) {
    await monero.MoneroUtils.validateAddress(address, this.network)
    priority = Number(priority)
    if (!Number.isInteger(priority) || priority < 0 || priority > 4) throw Error('Invalid priority')
    const config = { accountIndex: 0, address, priority, relay: false }
    if (!sweep) {
      if (!/^[0-9]+$/.test(amount) || BigInt(amount) <= 0n || BigInt(amount) > 18446744073709551615n) throw Error('Invalid amount')
      config.amount = BigInt(amount)
    }
    const txs = sweep ? await this.wallet.sweepUnlocked(config) : await this.wallet.createTxs(config)
    if (!txs.length || txs.some(t => !t.getHash() || !t.getMetadata())) throw Error('Incomplete unsigned transfer response')
    const id = crypto.randomBytes(24).toString('hex')
    this.pending.set(id, { txs, address })
    return { id, address, fee: txs.reduce((sum, t) => sum + t.getFee(), 0n).toString(),
      amount: txs.reduce((sum, t) => sum + t.getOutgoingAmount(), 0n).toString(), hashes: txs.map(t => t.getHash()) }
  }
  discard (id) { this.pending.delete(id) }
  async relay (id) {
    const transfer = this.pending.get(id)
    if (!transfer) throw Error('The transfer has expired or was already submitted. Refresh transaction history.')
    this.pending.delete(id)
    const relayed = []
    for (const tx of transfer.txs) {
      try { await this.wallet.relayTx(tx) } catch (_) {
        throw Error('Submission could not be confirmed. Check transaction history before sending again. Transaction: ' + tx.getHash())
      }
      relayed.push({ hash: tx.getHash(), amount: String(tx.getOutgoingAmount()), fee: String(tx.getFee()), key: tx.getKey(), address: transfer.address })
    }
    await this.wallet.save().catch(() => {})
    return relayed
  }
}
module.exports = { WasmEngine, transfersFromTxs }
