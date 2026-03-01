const electron = require('electron');
const path = require('path');

const app = electron.app;
const BrowserWindow = electron.BrowserWindow;
const globalShortcut = electron.globalShortcut;
const ipcMain = electron.ipcMain;

// Safety check
if (!app) {
  console.error('ERROR: Not running in Electron runtime.');
  console.error('Use start.bat to launch the app.');
  process.exit(1);
}

// Enable Web Speech API in Electron (fixes "network" errors)
app.commandLine.appendSwitch('enable-speech-dispatcher');
app.commandLine.appendSwitch('enable-features', 'WebSpeechAPI');

let mainWindow;
let isVisible = true;

function createWindow() {
  const screen = electron.screen;
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  mainWindow = new BrowserWindow({
    width: 440,
    height: 640,
    x: width - 460,
    y: height - 660,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: true,
    hasShadow: false,
    focusable: true,
    fullscreenable: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  // Stealth: prevent screen capture
  try {
    mainWindow.setContentProtection(true);
  } catch (e) {
    console.warn('Could not set content protection:', e.message);
  }

  // Set always on top
  mainWindow.setAlwaysOnTop(true, 'screen-saver');

  // Register global shortcuts
  try {
    globalShortcut.register('CommandOrControl+Shift+H', () => {
      toggleVisibility();
    });

    globalShortcut.register('CommandOrControl+Shift+L', () => {
      if (mainWindow) mainWindow.webContents.send('toggle-listening');
    });

    globalShortcut.register('CommandOrControl+Shift+G', () => {
      if (mainWindow) mainWindow.webContents.send('get-answer');
    });

    globalShortcut.register('CommandOrControl+Shift+X', () => {
      if (mainWindow) mainWindow.webContents.send('clear-all');
    });

    globalShortcut.register('CommandOrControl+Shift+O', () => {
      if (mainWindow) mainWindow.webContents.send('toggle-opacity');
    });
  } catch (e) {
    console.warn('Could not register some shortcuts:', e.message);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Open DevTools in dev mode
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }

  console.log('Aura window created successfully!');
}

function toggleVisibility() {
  if (!mainWindow) return;
  if (isVisible) {
    mainWindow.hide();
    isVisible = false;
  } else {
    mainWindow.show();
    isVisible = true;
  }
}

app.whenReady().then(() => {
  console.log('Electron app ready, creating window...');
  createWindow();
}).catch(err => {
  console.error('Failed to start:', err);
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  app.quit();
});

// IPC handlers
ipcMain.on('move-window', (event, { deltaX, deltaY }) => {
  if (!mainWindow) return;
  const [x, y] = mainWindow.getPosition();
  mainWindow.setPosition(x + deltaX, y + deltaY);
});

ipcMain.on('minimize-window', () => {
  if (mainWindow) mainWindow.hide();
  isVisible = false;
});

ipcMain.on('close-window', () => {
  app.quit();
});

ipcMain.on('set-opacity', (event, opacity) => {
  if (mainWindow) mainWindow.setOpacity(opacity);
});

// IPC: Toggle Stealth Mode (Eye-Level Bar)
ipcMain.on('set-stealth-mode', (event, isStealth) => {
  if (!mainWindow) return;
  const screen = electron.screen;
  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

  if (isStealth) {
    // Top-center strip for eye contact (near webcam)
    const barWidth = 600;
    const barHeight = 80;
    mainWindow.setBounds({
      x: Math.floor((screenWidth - barWidth) / 2),
      y: 0,
      width: barWidth,
      height: barHeight
    });
    mainWindow.setResizable(false);
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
  } else {
    // Restore sidebar layout
    mainWindow.setBounds({
      width: 440,
      height: 640,
      x: screenWidth - 460,
      y: screenHeight - 660
    });
    mainWindow.setResizable(true);
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
  }
});
