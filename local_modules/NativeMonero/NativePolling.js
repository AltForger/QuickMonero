'use strict'
const crypto = require('crypto')
const path = require('path')
const JSBigInt = require('@mymonero/mymonero-bigint').BigInteger
const money = require('@mymonero/mymonero-money-format')

function convertTransfers (groups) {
  const result = []
  const byHash = new Map()
  for (const type of ['in', 'out', 'pool', 'pending', 'failed']) {
    for (const item of groups[type] || []) {
      const outgoing = ['out', 'pending', 'failed'].includes(type)
      const amount = BigInt(item.amount) + (outgoing ? BigInt(item.fee || 0) : 0n)
      const signed = outgoing ? -amount : amount
      const row = { hash: item.txid, timestamp: new Date(Number(item.timestamp) * 1000), height: Number(item.height || 0),
        unlock_time: Number(item.unlock_time || 0), mempool: ['pool', 'pending'].includes(type), isFailed: type === 'failed',
        amount: new JSBigInt(signed.toString()), total_sent: new JSBigInt(outgoing ? amount.toString() : '0'),
        total_received: new JSBigInt(outgoing ? '0' : amount.toString()), approx_float_amount: Number(money.formatMoney(new JSBigInt(signed.toString()))),
        payment_id: item.payment_id, tx_fee: new JSBigInt(String(item.fee || 0)),
        target_address: outgoing && item.destinations && item.destinations[0] ? item.destinations[0].address : undefined }
      // A self-payment has incoming and outgoing parts, but the UI stores one
      // record per hash. Merge both parts to display the net amount correctly.
      const previous = byHash.get(row.hash)
      if (previous) {
        row.total_sent = previous.total_sent.add(row.total_sent)
        row.total_received = previous.total_received.add(row.total_received)
        row.amount = row.total_received.subtract(row.total_sent)
        row.approx_float_amount = Number(money.formatMoney(row.amount))
        row.target_address = row.target_address || previous.target_address
        Object.assign(previous, row)
      } else {
        result.push(row)
        byHash.set(row.hash, row)
      }
    }
  }
  return result
}

class NativePolling {
  constructor (wallet, context) {
    this.wallet = wallet
    this.context = context
    this.closed = false
    this.busy = false
    this.timer = setInterval(() => this.refresh(), 30000)
    this.refresh()
  }

  async initialize () {
    const w = this.wallet
    if (!w.nativeCachePassword) {
      w.nativeCachePassword = crypto.randomBytes(32).toString('hex')
      await w.saveToDisk()
    }
    if (this.closed) return
    const node = this.context.settingsController.specificAPIAddressURLAuthority
    if (!node) throw Error('Select a Monero node in Settings')
    if (w.nativeRestoreHeight == null) {
      if (w.local_wasAGeneratedWallet) {
        // Derive from creation time, not from the first successful connection:
        // a wallet created offline may already have received funds meanwhile.
        const info = await this.context.nativeMonero.checkNode(node, this.context.nettype)
        const age = Math.max(0, Date.now() - new Date(w.dateWalletFirstSavedLocally || Date.now()).getTime())
        w.nativeRestoreHeight = Math.max(0, info.height - Math.ceil(age / 120000) - 1440)
      } else w.nativeRestoreHeight = 0
      await w.saveToDisk()
    }
    if (this.closed) return
    this.backend = new this.context.nativeMonero.NativeWallet({
      address: w.public_address, viewKey: w.private_keys.view, spendKey: w.private_keys.spend,
      password: w.nativeCachePassword, restoreHeight: w.nativeRestoreHeight,
      network: this.context.nettype, node,
      directory: path.join(this.context.userDataAbsoluteFilepath, 'native-wallets')
    })
    await this.backend.start()
  }

  async refresh () {
    if (this.closed || this.busy) return
    this.busy = true
    const w = this.wallet
    w.syncError = null
    w.emit(w.EventName_isFetchingUpdatesChanged())
    try {
      if (!this.backend) await this.initialize()
      if (this.closed) return
      const snapshot = await this.backend.snapshot()
      if (this.closed || w.hasBeenTornDown) return
      w.isLoggedIn = true
      const transactions = convertTransfers(snapshot.transfers)
      const spent = transactions.filter(tx => !tx.isFailed).reduce((sum, tx) => sum + BigInt(tx.total_sent.toString()), 0n)
      // Preserve the existing model's balance = total_received - total_sent invariant.
      const balance = BigInt(snapshot.balance)
      const height = snapshot.height
      w._nativePolling_didFetch_accountInfo(
        new JSBigInt((balance + spent).toString()), new JSBigInt((balance - BigInt(snapshot.unlockedBalance)).toString()),
        new JSBigInt(spent.toString()), [], height, height, w.nativeRestoreHeight, height, snapshot.blockchainHeight, {})
      w._nativePolling_didFetch_transactionHistory(height, height, w.nativeRestoreHeight, height, snapshot.blockchainHeight, transactions)
    } catch (error) {
      if (!this.closed) { w.isLoggedIn = false; w.syncError = require('../Locale/ui').t(error.message || String(error)) }
    } finally {
      this.busy = false
      if (!this.closed) w.emit(w.EventName_isFetchingUpdatesChanged())
    }
  }

  IsFetchingAnyUpdates () { return this.busy }
  requestFromUI_manualRefresh () { return this.refresh() }
  TearDown () { this.closed = true; clearInterval(this.timer); if (this.backend) this.backend.close() }
}
module.exports = { NativePolling, convertTransfers }
