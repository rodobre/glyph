const { app, BrowserWindow, session } = require('electron')
const path = require('node:path')
let win
function openEditor() {
  win = new BrowserWindow({
    width: 980,
    height: 940,
    show: !process.argv.includes('--glyph-test'),
    backgroundColor: '#f7f7f2',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler(
    (_contents, _permission, done) => done(false),
  )
  openEditor()
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) openEditor()
  })
})
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
