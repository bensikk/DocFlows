const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  chooseSaveFolder: () => ipcRenderer.invoke('choose-save-folder'),
  openFilePath: (filePath) => ipcRenderer.invoke('open-file-path', filePath),
})
