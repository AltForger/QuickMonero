'use strict'
const fs = require('fs')
const path = require('path')

module.exports = function loadCore () {
  const directory = path.dirname(require.resolve('@mymonero/mymonero-app-bridge'))
  const factory = require('@mymonero/mymonero-app-bridge/MyMoneroLibAppCpp_WASM')
  const Bridge = require('@mymonero/mymonero-app-bridge/MyMoneroLibAppBridgeClass')
  // Supply the local binary directly and an ASCII executable label to the legacy
  // loader. This handles current Node fetch behavior and Cyrillic profile paths
  // without changing process.argv or the application's global fetch function.
  return factory({
    thisProgram: 'QuickMonero',
    wasmBinary: fs.readFileSync(path.join(directory, 'MyMoneroLibAppCpp_WASM.wasm')),
    locateFile: name => path.join(directory, name)
  }).then(module => {
    const bridge = new Bridge(module)
    // The WASM returns `seed`, whereas the upstream JS adapter reads `sec_seed`.
    // Map its stable public fields here instead of modifying installed dependencies.
    bridge.seed_and_keys_from_mnemonic = (phrase, nettype) => {
      const network = require('@mymonero/mymonero-nettype').nettype_to_API_string(nettype)
      const ret = JSON.parse(module.seed_and_keys_from_mnemonic(phrase, network))
      if (ret.err_msg) throw Error(ret.err_msg)
      const seed = ret.seed || ret.sec_seed
      if (!/^(?:[a-f0-9]{32}|[a-f0-9]{64})$/i.test(seed || '')) throw Error('Invalid recovered seed')
      return {sec_seed_string:seed, mnemonic_language:ret.mnemonicLanguage,
        address_string:ret.address, pub_viewKey_string:ret.publicViewKey, sec_viewKey_string:ret.privateViewKey,
        pub_spendKey_string:ret.publicSpendKey, sec_spendKey_string:ret.privateSpendKey}
    }
    return bridge
  })
}
