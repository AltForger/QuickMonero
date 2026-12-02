'use strict'
const uiText = require('../Locale/ui').t

const URLOpeningController_Abstract = require('./URLOpeningController_Abstract')

class URLOpeningController extends URLOpeningController_Abstract {
  constructor (options, context) {
    super(options, context)
  }

  _override_startObserving () {
    const self = this
    const app = self.context.app
    app.on('will-finish-launching', function () { // ^ we might not need to do this
      setTimeout(function () { // it might be necessary to give everything a moment to get established
        app.on('open-url', function (event, url) {
          event.preventDefault() // "should call this" since we want to handle it
          self.__didReceivePossibleURIToOpen(
            url,
            function () {
              event.preventDefault()
            }
          )
        })
        app.on('launched-duplicatively', function (argv) { // main window listens for this too - and brings itself to forefont…
          // we need to listen for this here for Windows (not MacOS)
          self._didLaunchOrReOpenWithArgv(argv)
        })
        //
        function do_setAsDefaultProtocolClient () {
          if (app.isPackaged && !process.env.PORTABLE_EXECUTABLE_DIR) app.setAsDefaultProtocolClient(self.PROTOCOL_PREFIX()) // this seems to be mainly necessary for Windows
        }
        // unsure if this 'ready' check is necessary - but probably can't hurt
        if (self.context.app.isReady()) {
          do_setAsDefaultProtocolClient()
        } else {
          self.context.app.on('ready', function () { do_setAsDefaultProtocolClient() })
        }
      })
    })
    setTimeout(function () {
      self._didLaunchOrReOpenWithArgv(process.argv)
    })
  }

  //
  // Delegation - Override implementations
  _override_didReceiveInvalidURL () {
    const self = this
    function do_dialog () {
      const { dialog } = require('electron')
      dialog.showMessageBox({
        buttons: ['OK'],
        message: uiText('Sorry, that does not appear to be a valid Monero URL.')
      })
    }
    if (self.context.app.isReady()) {
      do_dialog()
    } else {
      self.context.app.on('ready', function () { do_dialog() })
    }
  }

  //
  // Delegation - Electron-specific
  _didLaunchOrReOpenWithArgv (argv) {
    const self = this
    const isMacOS = process.platform === 'darwin'
    if (isMacOS == true) { // as we handle this with open-url
      return
    }
    if (!Array.isArray(argv)) return
    const possibleURI = argv.find(value => typeof value === 'string' && /^monero:/i.test(value))
    if (possibleURI) self.__didReceivePossibleURIToOpen(possibleURI)

  }
}
module.exports = URLOpeningController
