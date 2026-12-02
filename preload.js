const { contextBridge, ipcRenderer } = require('electron');

const on = (ch) => (cb) => {
  const fn = (_e, d) => cb(d);
  ipcRenderer.on(ch, fn);
  return () => ipcRenderer.removeListener(ch, fn);
};

contextBridge.exposeInMainWorld('glass', {
  platform: () => ipcRenderer.invoke('app:platform'),
  win: (a) => ipcRenderer.invoke('win:action', a),
  setTheme: (m) => ipcRenderer.invoke('theme:set', m),
  mode: () => ipcRenderer.invoke('app:mode'),
  syncSettings: (s) => ipcRenderer.invoke('settings:sync', s),
  openAccount: (id) => ipcRenderer.invoke('account:open', id),
  accounts: () => ipcRenderer.invoke('accounts:list'),
  addAccount: () => ipcRenderer.invoke('accounts:add'),
  exitAccount: () => ipcRenderer.invoke('account:exit'),
  accountLogout: () => ipcRenderer.invoke('account:logout'),
  savedToken: () => ipcRenderer.invoke('dc:savedToken'),
  connect: (t, remember) => ipcRenderer.invoke('dc:connect', t, remember),
  logout: () => ipcRenderer.invoke('dc:logout'),
  messages: (id, before) => ipcRenderer.invoke('dc:messages', id, before),
  send: (id, content, replyTo, nonce) => ipcRenderer.invoke('dc:send', id, content, replyTo, nonce),
  openDM: (userId) => ipcRenderer.invoke('dc:openDM', userId),
  user: (userId) => ipcRenderer.invoke('dc:user', userId),
  members: (guildId) => ipcRenderer.invoke('dc:members', guildId),
  typing: (id) => ipcRenderer.invoke('dc:typing', id),
  react: (c, m, e) => ipcRenderer.invoke('dc:react', c, m, e),
  onReady: on('dc:ready'),
  onGuilds: on('dc:guilds'),
  onEvent: on('dc:event'),
  onStatus: on('dc:status'),
  onError: on('dc:error'),
});
