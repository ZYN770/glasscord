const { app, BrowserWindow, ipcMain, safeStorage, nativeTheme, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { DiscordClient } = require('./discord');

const isMac = process.platform === 'darwin';
const isWin = process.platform === 'win32';
const tokenFile = () => path.join(app.getPath('userData'), 'token.bin');
const client = new DiscordClient();
let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 560,
    frame: isMac, // en mac dejamos los semáforos nativos
    titleBarStyle: isMac ? 'hiddenInset' : undefined,
    trafficLightPosition: { x: 18, y: 18 },
    transparent: !isWin && !isMac, // linux: transparencia real (blur lo hace el CSS)
    backgroundColor: '#00000000',
    vibrancy: isMac ? 'under-window' : undefined, // blur nativo de macOS
    visualEffectState: 'active',
    backgroundMaterial: isWin ? 'acrylic' : undefined, // blur nativo de Windows 11
    roundedCorners: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

const send = (ch, data) => win && !win.isDestroyed() && win.webContents.send(ch, data);
client.on('ready', (u) => send('dc:ready', u));
client.on('guilds', (g) => send('dc:guilds', g));
client.on('event', (e) => send('dc:event', e));
client.on('status', (s) => send('dc:status', s));
client.on('error', (e) => send('dc:error', e));

ipcMain.handle('app:platform', () => ({ platform: process.platform, nativeBlur: isMac || isWin }));
ipcMain.handle('win:action', (_e, a) => {
  if (a === 'min') win.minimize();
  if (a === 'max') win.isMaximized() ? win.unmaximize() : win.maximize();
  if (a === 'close') win.close();
});
ipcMain.handle('theme:set', (_e, mode) => { nativeTheme.themeSource = mode; });

ipcMain.handle('dc:savedToken', () => {
  try {
    const buf = fs.readFileSync(tokenFile());
    return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : buf.toString();
  } catch { return null; }
});
ipcMain.handle('dc:connect', (_e, token, remember) => {
  if (remember) {
    const data = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(token) : Buffer.from(token);
    fs.writeFileSync(tokenFile(), data, { mode: 0o600 });
  }
  client.connect(token);
});
ipcMain.handle('dc:logout', () => {
  client.disconnect();
  try { fs.unlinkSync(tokenFile()); } catch {}
});
ipcMain.handle('dc:messages', (_e, id, before) => client.messages(id, before));
ipcMain.handle('dc:send', (_e, id, content, replyTo, nonce) => client.sendMessage(id, content, replyTo, nonce));
ipcMain.handle('dc:openDM', (_e, userId) => client.openDM(userId));
ipcMain.handle('dc:user', (_e, userId) => client.fetchUser(userId));
ipcMain.handle('dc:members', (_e, guildId) => client.members(guildId));
ipcMain.handle('dc:typing', (_e, id) => client.typing(id));
ipcMain.handle('dc:react', (_e, c, m, emoji) => client.react(c, m, emoji));

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { client.disconnect(); if (!isMac) app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
