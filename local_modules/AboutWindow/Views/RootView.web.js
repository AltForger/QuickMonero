'use strict'

const View = require('../../Views/View.web')

class RootView extends View {
  constructor (options, context) {
    super(options, context)
    //
    const self = this
    self.setup()
  }

  setup () {
    const self = this
    self.setup_views()
  }

  setup_views () {
    const self = this
    {
      const layer = self.layer
      layer.style.background = '#272527'
      layer.style.position = 'absolute'
      layer.style.width = '100%'
      layer.style.height = '100%'
      layer.style.left = '0px'
      layer.style.top = '0px'
      layer.style.webkitAppRegion = 'drag' // make draggable
      layer.style.webkitUserSelect = 'none'
      layer.style.MozUserSelect = 'none'
      layer.style.msUserSelect = 'none'
      layer.style.cursor = 'default'
    }
    {
      const layer = document.createElement('h1')
      layer.textContent = 'QuickMonero'
      layer.style.cssText = 'text-align:center; color:#fcfbfc; font:600 24px system-ui; margin:24px auto 14px;'
      const icon = document.createElement('img')
      icon.src = '../../../assets/img/quickmonero-qm.png'
      icon.alt = 'QuickMonero'
      icon.style.cssText = 'display:block; width:64px; height:64px; margin:0 auto 12px; border-radius:14px;'
      layer.prepend(icon)
      self.layer.appendChild(layer)
    }
    {
      const layer = document.createElement('div')
      layer.style.width = '100%'
      layer.style.textAlign = 'center'
      layer.style.fontSize = '13px'
      layer.style.fontWeight = '400'
      layer.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif'
      layer.style.color = '#FCFBFC'
      layer.style.webkitFontSmoothing = 'subpixel-antialiased'
      layer.innerHTML = `Version ${self.context.app.getVersion()}`
      self.layer.appendChild(layer)
    }
    {
      const layer = document.createElement('a')
      layer.style.display = 'block' // to get width as 'a' tag
      layer.style.width = '100%'
      layer.style.textAlign = 'center'
      layer.style.textDecoration = 'none'
      layer.style.fontSize = '11px'
      layer.style.fontWeight = '400'
      layer.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif'
      layer.style.marginTop = '3px'
      layer.style.color = '#8D8B8D'
      layer.style.webkitFontSmoothing = 'subpixel-antialiased'
      layer.style.cursor = 'pointer'
      layer.innerHTML = 'AltForger on GitHub'
      layer.href = 'https://github.com/AltForger'
      layer.addEventListener('mouseenter', function (e) {
        layer.style.textDecoration = 'underline'
      })
      layer.addEventListener('mouseleave', function (e) {
        layer.style.textDecoration = 'none'
      })
      layer.addEventListener('click', function (e) {
        e.preventDefault()
        self.context.urlBrowser.OpenURLInSystemBrowser(this.href)
        return false
      })
      self.layer.appendChild(layer)
    }
  }
}
module.exports = RootView
