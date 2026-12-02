'use strict'
const path = require('path')
const { Worker } = require('worker_threads')
const { nodeURL, checkNode, DEFAULT_NODE } = require('./node')
const active = new Set()

// Full Monero runs in an isolated JS/WASM worker, without a wallet RPC executable.
class NativeWallet {
  constructor (options) {
    this.options = options
    this.node = nodeURL(options.node || DEFAULT_NODE)
    this.network = options.network || 0
    this.closed = false
    this.ready = null
    this.queue = Promise.resolve()
    this.calls = new Map()
    this.sequence = 0
    active.add(this)
  }
  async start () {
    if (this.closed) throw Error('Wallet is locked or closed')
    if (this.ready) return this.ready
    const worker = new Worker(path.join(__dirname, 'wallet.worker.cjs'))
    this.worker = worker
    worker.on('message', message => {
      const call = this.calls.get(message.id)
      if (!call) return
      this.calls.delete(message.id)
      clearTimeout(call.timer)
      if (message.error) call.reject(Error(message.error))
      else call.resolve(message.result)
    })
    worker.on('error', error => { if (this.worker === worker) this.stop(error) })
    worker.on('exit', () => { if (this.worker === worker) this.stop(Error('Monero wallet engine exited')) })
    this.ready = this.call('start', [{ ...this.options, node: this.node, network: this.network }], 120000)
      .catch(error => { if (this.worker === worker) this.stop(error); throw error })
    return this.ready
  }
  call (method, args, timeout = 120000) {
    if (this.closed || !this.worker) return Promise.reject(Error('Wallet is locked or closed'))
    const id = ++this.sequence
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.stop(Error('Connection timed out')), timeout)
      this.calls.set(id, { resolve, reject, timer })
      try { this.worker.postMessage({ id, method, args }) } catch (error) { this.stop(error) }
    })
  }
  exclusive (method, args = [], timeout) {
    const operation = this.queue.then(async () => { await this.start(); return this.call(method, args, timeout) })
    this.queue = operation.catch(() => {})
    return operation
  }
  snapshot () { return this.exclusive('snapshot', [], 30 * 60 * 1000) }
  prepare (address, amount, sweep, priority = 1) { return this.exclusive('prepare', [address, amount, sweep, priority]) }
  relay (id) {
    // A worker crash or timeout may happen AFTER broadcast. Never retry a send.
    return this.exclusive('relay', [id]).catch(error => {
      if (/expired|could not be confirmed/.test(error.message)) throw error
      throw Error('Submission could not be confirmed. Check transaction history before sending again.')
    })
  }
  discard (id) { return this.exclusive('discard', [id]) }
  rpc (method, params) {
    if (method !== 'make_integrated_address') return Promise.reject(Error('Unsupported wallet operation'))
    return this.exclusive('integratedAddress', [params.standard_address, params.payment_id])
  }
  stop (error = Error('Wallet is locked or closed')) {
    const worker = this.worker
    this.worker = null
    this.ready = null
    for (const call of this.calls.values()) { clearTimeout(call.timer); call.reject(error) }
    this.calls.clear()
    if (worker) worker.terminate().catch(() => {})
  }
  close () { this.closed = true; this.stop(); this.options = {}; active.delete(this) }
}
function closeAll () { for (const wallet of active) wallet.close() }
process.once('exit', closeAll)
module.exports = { NativeWallet, checkNode, nodeURL, DEFAULT_NODE, closeAll }
