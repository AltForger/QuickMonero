'use strict'

const BaseView = require('./BaseView_AWalletWizardScreen.web')
const navigationButtons = require('../../MMAppUICommonComponents/navigationBarButtons.web')
const { restoreText } = require('../restoreText')

class UseExisting_Format_View extends BaseView {
  _setup_views () {
    super._setup_views()
    const panel = document.createElement('div')
    panel.style.margin = '32px 16px'
    panel.style.wordBreak = 'normal'
    this.layer.style.overflowY = 'auto'
    const heading = document.createElement('h3')
    heading.textContent = restoreText().choose
    panel.appendChild(heading)
    for (const count of [13, 25]) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'action-button utility hoverable-cell'
      button.style.cssText = 'display:block; float:none; width:100%; margin:12px 0; min-height:40px; height:auto; padding:8px; line-height:20px; white-space:normal;'
      button.textContent = restoreText().format(count)
      button.addEventListener('click', () => {
        if (this.wizardController.current_wizardTaskMode_stepName !== 'Format') return
        this.wizardController.restoreWordCount = count
        this.wizardController.ProceedToNextStep()
      })
      panel.appendChild(button)
    }
    this.layer.appendChild(panel)
  }

  Navigation_Title () {
    return restoreText().title
  }

  Navigation_New_LeftBarButtonView () {
    if (this.options.wizardController_current_wizardTaskMode_stepIdx !== 0) return null
    const cancel = navigationButtons.New_LeftSide_CancelButtonView(this.context)
    cancel.layer.addEventListener('click', event => {
      event.preventDefault()
      this.wizardController._fromScreen_userPickedCancel()
    })
    return cancel
  }

  navigationView_viewIsBeingPoppedFrom () {
    if (this.options.wizardController_current_wizardTaskMode_stepIdx !== 0) {
      this.wizardController.PatchToDifferentWizardTaskMode_withoutPushingScreen(
        this.wizardController.WizardTask_Mode_PickCreateOrUseExisting(), 0
      )
    }
  }
}

module.exports = UseExisting_Format_View
