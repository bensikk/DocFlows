const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron')
const path = require('path')
const isDev = require('electron-is-dev')

function createWindow(){
  const win = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'electron-preload.cjs'),
    }
  })
  if (isDev) {
    win.loadURL('http://localhost:5173')
  } else {
    win.loadFile(path.join(process.cwd(), 'dist', 'index.html'))
  }
}

ipcMain.handle('choose-save-folder', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] })
  if (result.canceled || !result.filePaths.length) return null
  return result.filePaths[0]
})

ipcMain.handle('open-file-path', async (_event, filePath) => {
  if (!filePath) return { ok: false }
  const result = await shell.openPath(filePath)
  return { ok: !result, message: result || '' }
})

app.whenReady().then(createWindow)
app.on('window-all-closed', ()=>{ if (process.platform !== 'darwin') app.quit() })
