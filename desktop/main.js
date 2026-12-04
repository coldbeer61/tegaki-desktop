const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs/promises');

let mainWindow = null;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 640,
    minHeight: 480,
    frame: true,
    resizable: true,
    minimizable: true,
    maximizable: true,
    closable: true,
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  mainWindow = win;
  win.on('closed', () => { mainWindow = null; });

  // The app is a single local page: block navigation and new windows.
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  // tegaki.js registers a beforeunload guard (meant for browser tabs). In Electron
  // that silently blocks closing the window, so answer it with a native prompt instead.
  win.webContents.on('will-prevent-unload', (event) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question',
      buttons: ['Cancel', 'Quit'],
      defaultId: 0,
      cancelId: 0,
      title: 'Quit Tegaki',
      message: 'Quit Tegaki?',
      detail: 'Anything you have not saved will be lost.'
    });
    if (choice === 1) event.preventDefault(); // preventDefault = ignore the guard and close
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

function send(channel) {
  if (mainWindow) mainWindow.webContents.send(channel);
}

function buildMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'Open Image...', accelerator: 'CmdOrCtrl+O', click: () => send('menu-open') },
        { label: 'Save as PNG...', accelerator: 'CmdOrCtrl+S', click: () => send('menu-save') },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'togglefullscreen' },
        { role: 'close' }
      ]
    }
  ];
  if (!app.isPackaged) {
    template.push({ label: 'Dev', submenu: [{ role: 'toggleDevTools' }, { role: 'reload' }] });
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.handle('save-image', async (event, { data, defaultName }) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: defaultName || 'drawing.png',
    filters: [{ name: 'PNG image', extensions: ['png'] }]
  });
  if (canceled || !filePath) return { saved: false };
  await fs.writeFile(filePath, Buffer.from(data));
  return { saved: true, filePath };
});

ipcMain.handle('open-image', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg'] }]
  });
  if (canceled || !filePaths[0]) return null;
  const data = await fs.readFile(filePaths[0]);
  return { name: path.basename(filePaths[0]), data };
});

ipcMain.on('quit', () => app.quit());

app.whenReady().then(() => {
  buildMenu();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
