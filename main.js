const { app, BrowserWindow, ipcMain, safeStorage, nativeTheme, shell, session, net } = require('electron');
const path = require('path');
const fs = require('fs');
const { DiscordClient } = require('./discord');
const { buildAccountCss } = require('./account-theme');

const isMac = process.platform === 'darwin';
const isWin = process.platform === 'win32';
const isLinux = !isMac && !isWin;
const userFile = (f) => path.join(app.getPath('userData'), f);
const tokenFile = () => userFile('token.bin');
const client = new DiscordClient();
let win = null; // ventana Glasscord (modo bot / login)
let accountWin = null; // discord.com con el tema (modo cuenta)
let settingsWin = null; // ajustes flotantes del modo cuenta
let settings = {};
let accountCssKey = null;
const wallpaperCache = new Map();

if (isLinux) {
  app.commandLine.appendSwitch('enable-transparent-visuals');
  // En muchas distros Electron cae en dibujo por software y quema CPU. Esto usa la GPU.
  // Si ves la ventana en negro o con glitches, abrí con: GLASSCORD_NO_GPU=1 electron .
  if (!process.env.GLASSCORD_NO_GPU) {
    app.commandLine.appendSwitch('ignore-gpu-blocklist');
    app.commandLine.appendSwitch('enable-gpu-rasterization');
    app.commandLine.appendSwitch('enable-zero-copy');
    // más margen de memoria de GPU para tiles: evita "tile memory limits exceeded" con imágenes grandes
    app.commandLine.appendSwitch('force-gpu-mem-available-mb', '1024');
  }
  // Wayland nativo cuando hay (Hyprland, KDE, GNOME): menos CPU que pasar por XWayland
  app.commandLine.appendSwitch('ozone-platform-hint', 'auto');
}
if (process.env.GLASSCORD_NO_GPU) app.disableHardwareAcceleration();

// ───────────── archivos ─────────────
const readJson = (f, def) => { try { return JSON.parse(fs.readFileSync(userFile(f), 'utf8')); } catch { return def; } };
const writeJson = (f, v) => { try { fs.writeFileSync(userFile(f), JSON.stringify(v, null, 2)); } catch {} };
const getMode = () => readJson('mode.json', { mode: 'bot' }).mode;
const setMode = (mode) => writeJson('mode.json', { mode });

// opciones de vidrio comunes a todas las ventanas
const glassWindow = (extra) => ({
  frame: isMac,
  titleBarStyle: isMac ? 'hiddenInset' : undefined,
  trafficLightPosition: { x: 18, y: 18 },
  transparent: isLinux, // linux: transparencia real (el blur lo hace el CSS o el compositor)
  backgroundColor: '#00000000',
  vibrancy: isMac ? 'under-window' : undefined, // blur nativo de macOS
  visualEffectState: 'active',
  backgroundMaterial: isWin ? 'acrylic' : undefined, // blur nativo de Windows 11
  roundedCorners: true,
  ...extra,
});

// ───────────── ventana Glasscord (bot) ─────────────
function createWindow() {
  win = new BrowserWindow(glassWindow({
    width: 1280, height: 820, minWidth: 900, minHeight: 560,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: true },
  }));
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.on('closed', () => { win = null; });
}

// ───────────── modo cuenta: discord.com con el tema ─────────────
const isDiscordHost = (u) => { try { return /(^|\.)discord(app)?\.com$/.test(new URL(u).hostname); } catch { return false; } };

// ───────────── cuentas guardadas (cada una con su propia sesión aislada) ─────────────
const loadAccounts = () => {
  const a = readJson('accounts.json', null);
  if (a && Array.isArray(a.list) && a.list.length) return a;
  return { list: [{ id: 'main', name: 'Cuenta 1', avatar: null, partition: 'persist:discord' }], current: 'main' };
};
let accounts = null;
const saveAccounts = () => writeJson('accounts.json', accounts);
const currentAccount = () => accounts.list.find((x) => x.id === accounts.current) || accounts.list[0];
const isSafeAvatar = (u) => typeof u === 'string' && /^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\//.test(u);
const fromAccountWin = (e) => accountWin && !accountWin.isDestroyed() && e.sender === accountWin.webContents;

function setupDiscordSession(partition = 'persist:discord') {
  const ses = session.fromPartition(partition);
  if (ses.__glasscord) return ses;
  ses.__glasscord = true;
  // user agent de Chrome normal (sin "Electron" ni "glasscord")
  const os = isMac ? 'Macintosh; Intel Mac OS X 10_15_7' : isWin ? 'Windows NT 10.0; Win64; x64' : 'X11; Linux x86_64';
  ses.setUserAgent(`Mozilla/5.0 (${os}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`);
  // micrófono, cámara, notificaciones y portapapeles solo para Discord
  const allowed = new Set(['media', 'notifications', 'clipboard-read', 'clipboard-sanitized-write', 'fullscreen', 'pointerLock']);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(allowed.has(perm) && isDiscordHost(wc.getURL())));
  ses.setPermissionCheckHandler((wc, perm) => allowed.has(perm) && (!wc || isDiscordHost(wc.getURL())));
  // permitimos imágenes data: en la CSP para que funcione el fondo de imagen del tema
  ses.webRequest.onHeadersReceived({ urls: ['https://discord.com/*', 'https://*.discord.com/*'] }, (details, cb) => {
    const headers = details.responseHeaders || {};
    for (const k of Object.keys(headers)) {
      if (k.toLowerCase() !== 'content-security-policy') continue;
      headers[k] = headers[k].map((v) => v.replace(/img-src([^;]*)/, (m, rest) => (/\sdata:/.test(rest) ? m : `img-src${rest} data:`)));
    }
    cb({ responseHeaders: headers });
  });
  return ses;
}

async function wallpaperData(url) {
  if (!url) return null;
  if (url.startsWith('data:')) return url;
  if (wallpaperCache.has(url)) return wallpaperCache.get(url);
  try {
    const res = await net.fetch(url);
    if (!res.ok) throw new Error(res.status);
    const type = res.headers.get('content-type') || 'image/jpeg';
    const data = `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
    wallpaperCache.set(url, data);
    return data;
  } catch { return null; }
}

async function applyAccountCss() {
  if (!accountWin || accountWin.isDestroyed()) return;
  const wc = accountWin.webContents;
  const css = buildAccountCss(
    { ...DEFAULTS, ...settings },
    settings.wallpaper === 'image' ? await wallpaperData(settings.wallpaperUrl) : null,
    nativeTheme.shouldUseDarkColors,
  );
  try {
    const key = await wc.insertCSS(css);
    if (accountCssKey) await wc.removeInsertedCSS(accountCssKey).catch(() => {});
    accountCssKey = key;
  } catch {}
}

function createAccountWindow(bounds) {
  const acc = currentAccount();
  const ses = setupDiscordSession(acc.partition);
  accountWin = new BrowserWindow(glassWindow({
    width: 1320, height: 860, minWidth: 940, minHeight: 560,
    ...(bounds || {}),
    title: 'Glasscord',
    webPreferences: { session: ses, preload: path.join(__dirname, 'account-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true },
  }));
  accountCssKey = null;
  accountWin.loadURL('https://discord.com/app');
  accountWin.webContents.on('dom-ready', () => { accountCssKey = null; applyAccountCss(); });
  accountWin.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown' || !(input.control || input.meta) || !input.shift) return;
    if (input.key.toLowerCase() === 'g') { e.preventDefault(); openSettingsWindow(); }
    // Ctrl+Shift+1..9: cambiar de cuenta · Ctrl+Shift+0: modo bot
    const n = /^Digit(\d)$/.exec(input.code || '')?.[1];
    if (n === '0') { e.preventDefault(); exitToBot(); }
    else if (n && accounts.list[+n - 1]) { e.preventDefault(); switchAccount(accounts.list[+n - 1].id); }
  });
  accountWin.webContents.setWindowOpenHandler(({ url }) => {
    if (isDiscordHost(url)) return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, webPreferences: { session: ses } } };
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  accountWin.webContents.on('will-navigate', (e, url) => {
    if (!isDiscordHost(url) && !/hcaptcha\.com|recaptcha/.test(url)) { e.preventDefault(); shell.openExternal(url); }
  });
  accountWin.on('page-title-updated', (e) => e.preventDefault());
  accountWin.on('closed', () => { if (!accountWin || accountWin.isDestroyed()) accountWin = null; });
}

function switchAccount(id) {
  if (!accounts.list.some((x) => x.id === id)) return;
  accounts.current = id;
  saveAccounts();
  setMode('account');
  const old = accountWin && !accountWin.isDestroyed() ? accountWin : null;
  const bounds = old ? old.getBounds() : undefined;
  createAccountWindow(bounds); // la nueva primero, así la app no se cierra
  if (old) old.destroy();
  if (win && !win.isDestroyed()) win.close();
}

function exitToBot() {
  setMode('bot');
  if (!win || win.isDestroyed()) createWindow();
  if (accountWin && !accountWin.isDestroyed()) { const w = accountWin; accountWin = null; w.destroy(); }
  if (settingsWin && !settingsWin.isDestroyed()) settingsWin.close();
}

function openSettingsWindow() {
  if (settingsWin && !settingsWin.isDestroyed()) return settingsWin.focus();
  settingsWin = new BrowserWindow(glassWindow({
    width: 700, height: 720, minWidth: 560, minHeight: 520,
    parent: accountWin || undefined,
    title: 'Ajustes de Glasscord',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: true },
  }));
  settingsWin.loadFile(path.join(__dirname, 'renderer', 'index.html'), { query: { settings: '1' } });
  settingsWin.on('closed', () => { settingsWin = null; });
}

// valores por defecto (los mismos que renderer/app.js)
const DEFAULTS = {
  theme: 'dark', accent: '#0a84ff', font: 'system', blur: 40, glassAlpha: 42, saturate: 180, radius: 18, rim: 18,
  wallpaper: 'blobs', wallpaperUrl: '', blob2: '#bf5af2', blob3: '#ff375f', blob4: '#30d158',
  motion: true, speed: 1, bounce: 6, animateBg: true, customCss: '',
};

// ───────────── eventos del bot ─────────────
const send = (ch, data) => win && !win.isDestroyed() && win.webContents.send(ch, data);
client.on('ready', (u) => send('dc:ready', u));
client.on('guilds', (g) => send('dc:guilds', g));
client.on('event', (e) => send('dc:event', e));
client.on('status', (s) => send('dc:status', s));
client.on('error', (e) => send('dc:error', e));

// ───────────── IPC ─────────────
ipcMain.handle('app:platform', () => ({ platform: process.platform, nativeBlur: isMac || isWin }));
ipcMain.handle('app:mode', () => getMode());
ipcMain.handle('win:action', (e, a) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (!w) return;
  if (a === 'min') w.minimize();
  if (a === 'max') w.isMaximized() ? w.unmaximize() : w.maximize();
  if (a === 'close') w.close();
});
ipcMain.handle('theme:set', (_e, mode) => { nativeTheme.themeSource = mode; });
nativeTheme.on('updated', () => settings.theme === 'system' && applyAccountCss());

ipcMain.handle('settings:sync', (_e, s) => {
  if (!s || typeof s !== 'object') return;
  settings = s;
  writeJson('settings.json', s);
  applyAccountCss();
});
ipcMain.handle('account:open', (_e, id) => {
  client.disconnect();
  switchAccount(typeof id === 'string' && accounts.list.some((x) => x.id === id) ? id : currentAccount().id);
});
ipcMain.handle('account:exit', () => exitToBot());
ipcMain.handle('account:logout', async () => {
  await session.fromPartition(currentAccount().partition).clearStorageData();
  if (accountWin && !accountWin.isDestroyed()) accountWin.loadURL('https://discord.com/login');
});
ipcMain.handle('accounts:list', () => ({
  list: accounts.list.map(({ id, name, avatar }) => ({ id, name, avatar })),
  current: accounts.current,
  bot: { saved: fs.existsSync(tokenFile()) },
}));
ipcMain.handle('accounts:switch', (_e, id) => switchAccount(id));
ipcMain.handle('accounts:add', () => {
  const id = 'a' + Date.now().toString(36);
  accounts.list.push({ id, name: 'Cuenta ' + (accounts.list.length + 1), avatar: null, partition: 'persist:discord-' + id });
  saveAccounts();
  switchAccount(id);
});
ipcMain.handle('accounts:remove', async (_e, id) => {
  const acc = accounts.list.find((x) => x.id === id);
  if (!acc) return;
  await session.fromPartition(acc.partition).clearStorageData().catch(() => {});
  accounts.list = accounts.list.filter((x) => x.id !== id);
  if (!accounts.list.length) accounts.list.push({ id: 'main', name: 'Cuenta 1', avatar: null, partition: 'persist:discord' });
  const wasCurrent = accounts.current === id;
  if (wasCurrent) accounts.current = accounts.list[0].id;
  saveAccounts();
  if (wasCurrent && accountWin && !accountWin.isDestroyed()) switchAccount(accounts.current);
});
// la ventana de Discord nos avisa el nombre y avatar de la cuenta abierta (solo para mostrarlos en el selector)
ipcMain.handle('accounts:profile', (e, p) => {
  if (!fromAccountWin(e) || !p) return;
  const acc = currentAccount();
  const name = typeof p.name === 'string' ? p.name.trim().slice(0, 40) : '';
  const avatar = isSafeAvatar(p.avatar) ? p.avatar : acc.avatar;
  if ((name && name !== acc.name) || avatar !== acc.avatar) { if (name) acc.name = name; acc.avatar = avatar; saveAccounts(); }
});
ipcMain.handle('account:settings', () => openSettingsWindow());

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

// ───────────── arranque ─────────────
app.whenReady().then(() => {
  settings = readJson('settings.json', {});
  accounts = loadAccounts();
  if (settings.theme) nativeTheme.themeSource = settings.theme === 'system' ? 'system' : settings.theme;
  if (getMode() === 'account') createAccountWindow();
  else createWindow();
});
app.on('window-all-closed', () => { client.disconnect(); if (!isMac) app.quit(); });
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length) return;
  getMode() === 'account' ? createAccountWindow() : createWindow();
});
