'use strict'
const uiText = require('../../Locale/ui').t

const View = require('../../Views/View.web')
const commonComponents_emptyScreens = require('../../MMAppUICommonComponents/emptyScreens.web')

class RequestsDownloadAppEmptyScreenView extends View {
  constructor (options, context) {
    super(options, context)
    //
    const self = this
    self.layer.style.width = '100%'
    self.layer.style.height = '100%'
    //
    const view = new View({}, self.context)
    const layer = view.layer
    layer.style.marginTop = '56px'
    layer.style.marginLeft = '16px'
    layer.style.width = 'calc(100% - 32px)'
    layer.style.height = 'calc(100% - 56px - 15px)'
    //
    const emptyStateMessageContainerView = commonComponents_emptyScreens.New_EmptyStateMessageContainerView(
      '👇',
      'Open QuickMonero desktop to create payment requests.',
      self.context,
      0,
      0
    )
    view.addSubview(emptyStateMessageContainerView)
    self.addSubview(view)
  }

  //
  // Runtime - Accessors - Navigation
  Navigation_Title () {
    return uiText('Receive Monero')
  }
}
module.exports = RequestsDownloadAppEmptyScreenView
