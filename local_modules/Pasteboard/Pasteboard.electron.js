'use strict'

const PasteboardInterface = require('./PasteboardInterface')
const electron__clipboard = require('@electron/remote').clipboard

class Pasteboard extends PasteboardInterface {
  constructor (options, context) {
    super(options, context)
  }

  //
  IsHTMLCopyingSupported () {
    return false
  }

  //
  CopyString (string, contentType_orText) {
    const self = this
    const contentTypes = self.CopyContentTypes()
    let contentType
    if (typeof contentType_orText === 'undefined' || !contentType_orText) {
      contentType = contentTypes.Text
    } else {
      contentType = contentType_orText
    }
    if (contentType === contentTypes.Text) {
      electron__clipboard.writeText(string)
    } else if (contentType === contentTypes.HTML) {
      electron__clipboard.writeText(string)
    } else {
      throw 'Unrecognized content type ' + contentType
    }

  }

  CopyValuesByType (valuesByType) {
    electron__clipboard.writeText(valuesByType.text || valuesByType.html || '')
    console.log(`📋  Copied values of types ${Object.keys(valuesByType)}.`)
  }
}
module.exports = Pasteboard
