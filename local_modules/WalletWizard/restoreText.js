'use strict'
const uiText = require('../Locale/ui').t

const english = {
  title: uiText('Restore wallet'),
  choose: 'How many words are in your recovery phrase?',
  format: count => count === 13 ? 'Old 13 words' : 'New 25 words',
  prompt: count => `Enter all ${count} words in order.`,
  invalid: 'Check the words, their order and the checksum word.'
}

const russian = {
  title: 'Восстановить кошелёк',
  choose: 'Сколько слов в вашей фразе восстановления?',
  format: count => count === 13 ? 'Старый формат · 13 слов' : 'Новый формат · 25 слов',
  prompt: count => `Введите все ${count} слов по порядку.`,
  invalid: 'Проверьте слова, их порядок и контрольное слово.'
}

exports.restoreText = function (locale = navigator.language) {
  return /^ru(?:-|$)/i.test(locale) ? russian : english
}
