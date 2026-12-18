const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  onMcInventory: (cb) => {
    const listener = (_, data) => cb(data);
    ipcRenderer.on('mc-inventory', listener);
    return () => ipcRenderer.removeListener('mc-inventory', listener);
  }
});