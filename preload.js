const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    // Window controls
    moveWindow: (delta) => ipcRenderer.send('move-window', delta),
    minimizeWindow: () => ipcRenderer.send('minimize-window'),
    closeWindow: () => ipcRenderer.send('close-window'),
    setOpacity: (opacity) => ipcRenderer.send('set-opacity', opacity),
    setStealthMode: (isStealth) => ipcRenderer.send('set-stealth-mode', isStealth),

    // Listen for main process events
    onToggleListening: (callback) => ipcRenderer.on('toggle-listening', callback),
    onGetAnswer: (callback) => ipcRenderer.on('get-answer', callback),
    onClearAll: (callback) => ipcRenderer.on('clear-all', callback),
    onToggleOpacity: (callback) => ipcRenderer.on('toggle-opacity', callback),
});
