'use strict'
const uiText = require('../Locale/ui').t

const { Menu, shell, ipcMain } = require('electron')
const isMacOS = process.platform === 'darwin'
const MenuController_Abstract = require('./MenuController_Abstract')

class MenuController extends MenuController_Abstract {
  constructor (options, context) {
    super(options, context) // must call before accessing `this`
  }

  setup () {
    const self = this
    super.setup()
    self.setup_menu()
    self.startObserving_ipc()
  }

  setup_menu () {
    const self = this
    const menuSpecs = self._new_menuSpecs()
    const menu = Menu.buildFromTemplate(menuSpecs)
    self.menu = menu
    {
      const app = self.context.app
      function _setMenu () {
        Menu.setApplicationMenu(menu)
      }
      if (app.isReady()) {
        _setMenu()
      } else {
        app.on('ready', _setMenu)
      }
    }
  }

  startObserving_ipc () {
    const self = this
    ipcMain.on(
      self.IPCMethod__MenuController_SetItemNamedEnabled(),
      function (event, params) {
        self.SetItemNamedEnabled(
          params.itemName,
          params.isEnabled
        )
      }
    )
  }

  IPCMethod__MenuController_SetItemNamedEnabled () {
    return 'IPCMethod__MenuController_SetItemNamedEnabled'
  }

  MenuItemName_ChangePassword () {
    return uiText('Change Password')
  }

  MenuItemName_Preferences () {
    return uiText('Preferences')
  }

  _new_menuSpecs () {
    const self = this
    const appName = self.context.app.name
    //
    const menuSpecs = []
    { // QuickMonero menu
      const submenu =
			[
			  {
			    label: uiText('About QuickMonero'),
			    click: function (menuItem, browserWindow, event) {
			      self.context.aboutWindowController.MakeKeyAndVisible()
			    }
			  },
			  {
			    type: 'separator'
			  },
			  {
			    label: self.MenuItemName_Preferences(),
			    accelerator: 'CmdOrCtrl+,',
			    click: function (menuItem, browserWindow, event) {
			      self.emit(self.EventName_menuItemSelected_Preferences())
			    }
			  },
			  {
			    label: self.MenuItemName_ChangePassword(),
			    enabled: false, // wait for first PW entry to enable
			    click: function (menuItem, browserWindow, event) {
			      self.emit(self.EventName_menuItemSelected_ChangePassword())
			    }
			  },
			  {
			    label: uiText('Check for Updates'),
			    click: function (menuItem, browserWindow, event) {
			      const isLinux = /linux/.test(process.platform)
			      if (isLinux) { // linux has no support for updates in the app afaik so this is redirected to the downloads page - the user is advised to update via their pkg mgmt system - can that be integrated?
			        const shell = require('electron').shell
			        shell.openExternal( // maybe share this constant with AppUpdatesController.electron.main and anything else that may need it in the future but file it under 'releases' and not 'release notes' despite its usage in AppUpdatesC
			          'https://github.com/AltForger/QuickMonero/releases'
			        )
			        return
			      }
			      // Figure it's overcomplicating things to toggle the menu item interactivity
			      //
			      self.context.appUpdatesController.manually_checkForUpdates()
			    }
			  },
			  {
			    type: 'separator'
			  }
			]
      if (isMacOS) {
        submenu.push({
          role: 'services',
          submenu: []
        })
        submenu.push({
          type: 'separator'
        })
        submenu.push({
          role: 'hide'
        })
        submenu.push({
          role: 'hideothers'
        })
        submenu.push({
          role: 'unhide'
        })
        submenu.push({
          type: 'separator'
        })
      }
      // and finally, for all platforms…
      submenu.push({
        role: 'quit'
      })
      menuSpecs.push({
        label: appName,
        submenu: submenu
      })
    }
    { // Edit
      const submenu =
			[
			  {
			    role: 'undo'
			  },
			  {
			    role: 'redo'
			  },
			  {
			    type: 'separator'
			  },
			  {
			    role: 'cut'
			  },
			  {
			    role: 'copy'
			  },
			  {
			    role: 'paste'
			  },
			  {
			    role: 'pasteandmatchstyle'
			  },
			  {
			    role: 'delete'
			  },
			  {
			    role: 'selectall'
			  }
			]
      if (isMacOS === true) {
        submenu.push(
          {
            type: 'separator'
          },
          {
            label: uiText('Speech'),
            submenu: [
              {
                role: 'startspeaking'
              },
              {
                role: 'stopspeaking'
              }
            ]
          }
        )
      }
      //
      const menuSpec =
			{
			  label: uiText('Edit'),
			  submenu: submenu
			}
      menuSpecs.push(menuSpec)
    }
    // menuSpecs.push({
    // 	label: 'View',
    // 	submenu: [
    // 		{
    // 			role: 'reload'
    // 		},
    // 		{
    // 			type: 'separator'
    // 		},
    // 	]
    // })

    { // Window menu
      const menuSpec =
			{
			  label: uiText('Window'), role: 'window'
			}
      if (isMacOS === true) {
        menuSpec.submenu =
				[
				  {
				    label: uiText('Close'),
				    accelerator: 'CmdOrCtrl+W',
				    role: 'close'
				  },
				  {
				    label: uiText('Minimize'),
				    accelerator: 'CmdOrCtrl+M',
				    role: 'minimize'
				  },
				  {
				    label: uiText('Zoom'),
				    role: 'zoom'
				  },
				  {
				    type: 'separator'
				  },
				  {
				    label: uiText('Bring All to Front'),
				    role: 'front'
				  }
				]
      } else {
        menuSpec.submenu =
				[
				  {
				    role: 'minimize'
				  },
				  {
				    role: 'close'
				  }
				]
      }
      menuSpecs.push(menuSpec)
    }
    { // Help
      const submenu =
			[
        { label: uiText('Monero documentation'), click: () => shell.openExternal('https://docs.getmonero.org/') },
        { label: 'AltForger on GitHub', click: () => shell.openExternal('https://github.com/AltForger') },
        { type: 'separator' },
        { label: uiText('Open User Data Folder…'), click: () => shell.openPath(self.context.app.getPath('userData')) }
			]
      menuSpecs.push({
        label: uiText('Help'), role: 'help',
        submenu: submenu
      })
    }
    //
    return menuSpecs
  }

  _firstMenuItemNamed (itemName) {
    const self = this
    const menuItems = self.menu.items
    for (const menuItem of menuItems) {
      const menuItemItems = menuItem.submenu.items
      for (const menuItemItem of menuItemItems) {
        const role = menuItemItem.role
        if (typeof role !== 'undefined') {
          if (itemName.toLowerCase == role) {
            return menuItemItem
          }
        }
        //
        const label = menuItemItem.label
        if (label === itemName) {
          return menuItemItem
        }
      }
    }
    //
    return null
  }

  override_setItemNamedEnabled (itemName, isEnabled) {
    const self = this
    const menuItem = self._firstMenuItemNamed(itemName)
    if (menuItem === null) {
      throw Error('Menu item not found')
    }
    menuItem.enabled = isEnabled
  }

}
module.exports = MenuController
