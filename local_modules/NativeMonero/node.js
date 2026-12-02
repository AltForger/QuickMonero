'use strict'
const http = require('http')
const https = require('https')
const JSONbig = require('json-bigint')({ storeAsString: true, protoAction: 'error', constructorAction: 'error' })
const DEFAULT_NODE = 'https://xmr-node.cakewallet.com:18081'
function nodeURL (value) {
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw Error('Enter an HTTP(S) Monero node URL without a password or query.')
  return url.href.replace(/\/$/, '')
}

function request (url, body, headers = {}, timeout = 20000) {
  return new Promise((resolve, reject) => {
    const payload = Buffer.from(body)
    const req = (url.startsWith('https:') ? https : http).request(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': payload.length, ...headers }
    }, res => {
      let size = 0
      const chunks = []
      res.on('data', chunk => { size += chunk.length; if (size > 32 * 1024 * 1024) req.destroy(Error('Response too large')); else chunks.push(chunk) })
      res.on('aborted', () => reject(Error('Connection interrupted')))
      res.on('error', reject)
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }))
    })
    req.setTimeout(timeout, () => req.destroy(Error('Connection timed out')))
    req.on('error', reject)
    req.end(payload)
  })
}

async function checkNode (value, network = 0) {
  const response = await request(nodeURL(value) + '/get_info', '{}')
  if (response.status !== 200) throw Error('Node HTTP ' + response.status)
  const info = JSONbig.parse(response.body)
  if (info.status !== 'OK' || info.nettype !== ['mainnet', 'testnet', 'stagenet'][network] || !Number.isSafeInteger(info.height) || info.height <= 0) throw Error('The node returned an invalid response or a different Monero network.')
  return { height: info.height, synchronized: info.synchronized !== false, network: info.nettype }
}

module.exports = { nodeURL, checkNode, DEFAULT_NODE }
