const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  saveImage: (data, defaultName) => ipcRenderer.invoke('save-image', { data, defaultName }),
  openImage: () => ipcRenderer.invoke('open-image'),
  onMenuOpen: (cb) => ipcRenderer.on('menu-open', () => cb()),
  onMenuSave: (cb) => ipcRenderer.on('menu-save', () => cb()),
  quit: () => ipcRenderer.send('quit')
});
