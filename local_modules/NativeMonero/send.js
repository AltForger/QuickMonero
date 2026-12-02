'use strict'
const { convertTransfers } = require('./NativePolling')
const JSBigInt = require('@mymonero/mymonero-bigint').BigInteger
const money = require('@mymonero/mymonero-money-format')

function atomicAmount (text) {
  if (!/^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,12})?$/.test(text)) throw Error('Enter a positive XMR amount with at most 12 decimal places.')
  const [whole, fraction = ''] = text.split('.')
  const amount = BigInt(whole) * 1000000000000n + BigInt(fraction.padEnd(12, '0'))
  if (amount <= 0n || amount > 18446744073709551615n) throw Error('Invalid XMR amount')
  return amount.toString()
}

module.exports = async function send (wallet, args) {
  let prepared
  let backend
  try {
    const poller = wallet.hostPollingController
    if (!poller || !wallet.isLoggedIn || wallet.IsScannerCatchingUp()) throw Error('Wait until this wallet has synchronized before sending.')
    backend = poller.backend
    if (!backend) throw Error('The wallet engine is not connected')
    let address = args.hasPickedAContact
      ? (args.contact_hasOpenAliasAddress ? args.cached_OAResolved_address : args.contact_address)
      : (args.resolvedAddress_fieldIsVisible ? args.resolvedAddress : args.enteredAddressValue)
    const paymentId = args.hasPickedAContact ? args.contact_payment_id : (args.resolvedPaymentID_fieldIsVisible ? args.resolvedPaymentID : args.manuallyEnteredPaymentID)
    if (paymentId) {
      if (!/^[a-f0-9]{16}$/i.test(paymentId)) throw Error('Only a 16-character payment ID or an integrated address is supported.')
      address = (await backend.rpc('make_integrated_address', { standard_address: address, payment_id: paymentId })).integrated_address
    }
    const amount = args.is_sweeping ? '0' : atomicAmount(args.sending_amount_double_string)
    if (args.requireAuthentication) {
      const accepted = await new Promise(resolve => args.authenticate_fn(resolve))
      if (!accepted) { args.canceled_fn(); return }
    }
    args.willBeginSending_fn()
    prepared = await backend.prepare(address, amount, args.is_sweeping, args.priority)
    const remote = require('@electron/remote')
    const ru = /^ru/i.test(navigator.language)
    const format = value => money.formatMoney(new JSBigInt(value))
    const answer = await remote.dialog.showMessageBox(remote.getCurrentWindow(), {
      type: 'question', title: 'QuickMonero', buttons: ru ? ['Отмена', 'Отправить'] : ['Cancel', 'Send'], defaultId: 0, cancelId: 0,
      message: ru ? 'Подтвердите перевод' : 'Confirm transfer',
      detail: `${ru ? 'Адрес' : 'Address'}: ${address}\n\n${ru ? 'Сумма' : 'Amount'}: ${format(prepared.amount)} XMR\n${ru ? 'Комиссия' : 'Fee'}: ${format(prepared.fee)} XMR\n${ru ? 'Всего' : 'Total'}: ${format((BigInt(prepared.amount) + BigInt(prepared.fee)).toString())} XMR`
    })
    if (answer.response !== 1) { await backend.discard(prepared.id); args.canceled_fn(); return }
    args.status_update_fn({ code: 6 })
    const transactions = await backend.relay(prepared.id)
    for (const tx of transactions.slice(1)) {
      const row = convertTransfers({ pending: [{ txid: tx.hash, amount: tx.amount, fee: tx.fee, timestamp: Math.floor(Date.now() / 1000), destinations: [{ address: tx.address }] }] })[0]
      row.tx_key = tx.key
      wallet._manuallyInsertTransactionRecord(row)
    }
    const tx = transactions[0]
    args.success_fn({ tx_hash: tx.hash, tx_key: tx.key, target_address: tx.address,
      total_sent: (BigInt(tx.amount) + BigInt(tx.fee)).toString(), used_fee: tx.fee, final_payment_id: paymentId || '' })
    poller.requestFromUI_manualRefresh()
  } catch (error) {
    if (prepared && backend) await backend.discard(prepared.id).catch(() => {})
    args.error_fn({ err_code: 0, err_msg: require('../Locale/ui').t(error.message || String(error)) })
  }
}
module.exports.atomicAmount = atomicAmount
