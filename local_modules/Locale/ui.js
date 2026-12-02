'use strict'
const ru = require('./ru.json')
function language () {
  try { const {app} = require('electron'); const explicit = app && app.commandLine.getSwitchValue('lang'); if (explicit) return explicit } catch (_) {}
  if (typeof navigator !== 'undefined' && navigator.language) return navigator.language
  try { const { app } = require('electron'); if (app && app.isReady()) return app.getLocale() } catch (_) {}
  return Intl.DateTimeFormat().resolvedOptions().locale
}
function t (text, locale = language()) {
  return /^ru/i.test(locale) && Object.prototype.hasOwnProperty.call(ru, text) ? ru[text] : text
}
module.exports = { t, language }
