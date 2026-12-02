'use strict'
const { parentPort } = require('worker_threads')
const { WasmEngine } = require('./WasmEngine')
const engine = new WasmEngine()
const allowed = new Set(['start', 'snapshot', 'prepare', 'relay', 'discard', 'integratedAddress'])
let queue = Promise.resolve()
parentPort.on('message', ({ id, method, args }) => {
  queue = queue.then(async () => {
    try {
      if (!allowed.has(method)) throw Error('Unsupported wallet operation')
      const result = await engine[method](...args)
      parentPort.postMessage({ id, result })
    } catch (error) {
      parentPort.postMessage({ id, error: error.message || 'Monero wallet operation failed' })
    }
  })
})
