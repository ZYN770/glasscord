// Backend de demostración: imita la API de window.glass sin conectarse a nada.
// Sirve para probar la interfaz y los temas sin token.
(() => {
  const listeners = {};
  const emit = (ch, d) => (listeners[ch] || []).forEach((f) => f(d));
  const on = (ch) => (cb) => { (listeners[ch] ||= []).push(cb); return () => (listeners[ch] = listeners[ch].filter((f) => f !== cb)); };

  const avatar = (a, b, letter) =>
    'data:image/svg+xml,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="80" height="80" fill="url(#g)"/><text x="40" y="52" font-family="-apple-system,Segoe UI,sans-serif" font-size="34" font-weight="600" fill="white" text-anchor="middle">${letter.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text></svg>`);

  const users = {
    me: { id: '1', username: 'vos', global_name: 'Vos', avatarUrl: avatar('#0a84ff', '#5e5ce6', 'V') },
    vale: { id: '2', username: 'vale', global_name: 'Vale', avatarUrl: avatar('#ff375f', '#ff9f0a', 'V') },
    santi: { id: '3', username: 'santi', global_name: 'Santi', avatarUrl: avatar('#30d158', '#64d2ff', 'S') },
    luna: { id: '4', username: 'luna', global_name: 'Luna', avatarUrl: avatar('#bf5af2', '#ff2d55', 'L') },
    bot: { id: '5', username: 'Glassbot', global_name: 'Glassbot', bot: true, avatarUrl: avatar('#1c1c1e', '#636366', '✦') },
  };

  const ch = (id, name, type = 0, parent_id = null, topic = '') => ({ id, name, type, parent_id, topic });
  const guilds = [
    {
      id: 'g1', name: 'Estudio Cristal', iconUrl: avatar('#0a84ff', '#bf5af2', 'EC'),
      channels: [
        ch('c0', 'General', 4), ch('c1', 'general', 0, 'c0', 'Charla de todo un poco ✨'), ch('c2', 'diseño', 0, 'c0', 'Mostrá lo que estás haciendo'),
        ch('c3', 'anuncios', 5, 'c0', 'Novedades del server'),
        ch('c4', 'Voz', 4), ch('c5', 'Lounge', 2, 'c4'), ch('c6', 'Foro de ideas', 15, 'c4'),
      ],
    },
    { id: 'g2', name: 'Gaming Night', iconUrl: avatar('#ff375f', '#ff9f0a', 'GN'), channels: [ch('d0', 'Texto', 4), ch('d1', 'lobby', 0, 'd0', '¿Quién juega hoy?'), ch('d2', 'clips', 0, 'd0')] },
    { id: 'g3', name: 'Código', iconUrl: avatar('#30d158', '#0a84ff', '</>'), channels: [ch('e1', 'js', 0, null, 'JavaScript, Node y Electron'), ch('e2', 'ayuda', 0)] },
  ];

  let t = Date.now() - 1000 * 60 * 90;
  let nid = 100;
  const m = (author, content, extra = {}) => ({
    id: String(nid++), author: users[author], content, timestamp: new Date((t += 1000 * 60 * (1 + Math.random() * 6))).toISOString(),
    attachments: [], embeds: [], reactions: [], ...extra,
  });
  const store = {
    c1: [
      m('vale', 'buenas gente 👋'),
      m('vale', '¿vieron el tema nuevo de **Glasscord**? está re lindo'),
      m('santi', 'sí parce, el blur quedó *impecable*'),
      m('luna', 'probá el preset **Atardecer** desde Ajustes → Apariencia 🌅', { reactions: [{ emoji: { name: '🔥' }, count: 3, me: false }, { emoji: { name: '💜' }, count: 1, me: true }] }),
      m('bot', 'Tip: `Ctrl+K` abre el buscador de canales y `Ctrl+,` los ajustes.', { embeds: [{ title: 'Atajos', description: 'Esc cierra cualquier panel · Enter envía · Shift+Enter nueva línea', color: 0x0a84ff }] }),
      m('santi', 'también podés meter tu propio CSS en Avanzado:\n```css\n.chat { --radius: 4px }\n```'),
      m('vale', 'y el spoiler ||el modo demo no manda nada a Discord||'),
    ],
    c2: [m('luna', 'subí un mockup nuevo'), m('luna', 'qué opinan del radio de 18px?'), m('santi', 'me gusta más 24, se ve más iOS')],
    d1: [m('santi', '¿quién se conecta a las 9?'), m('vale', 'yo!!')],
    e1: [m('bot', '```js\nconst win = new BrowserWindow({ vibrancy: "under-window" })\n```'), m('luna', 'eso activa el blur nativo en mac')],
  };

  const dms = {};
  const dmFor = (u) => {
    if (!dms[u.id]) { dms[u.id] = { id: 'dm' + u.id, type: 1, recipients: [u] }; store[dms[u.id].id] ||= []; }
    return dms[u.id];
  };

  const replies = ['jajaja sí', 'tal cual 🙌', 'eso!', 'me encanta como se ve', 'ahora lo pruebo', 'bro qué lindo quedó 😮‍💨'];

  window.demoBackend = {
    demo: true,
    platform: async () => ({ platform: 'demo', nativeBlur: false }),
    win: async () => {},
    setTheme: async () => {},
    savedToken: async () => null,
    logout: async () => {},
    connect: async () => {
      setTimeout(() => emit('dc:ready', users.me), 250);
      setTimeout(() => emit('dc:guilds', guilds), 400);
      // un amigo le escribe al bot por privado
      setTimeout(() => {
        const dm = dmFor(users.vale);
        const msg = m('vale', 'che, ¿ya probaste los mensajes directos? 👀', { channel_id: dm.id, timestamp: new Date().toISOString() });
        store[dm.id].push(msg);
        emit('dc:event', { t: 'MESSAGE_CREATE', d: msg });
      }, 5000);
    },
    openDM: async (userId) => dmFor(Object.values(users).find((u) => u.id === userId) || { id: userId, username: 'usuario' + userId.slice(-3) }),
    user: async (userId) => Object.values(users).find((u) => u.id === userId) || { id: userId, username: 'usuario' + userId.slice(-3) },
    members: async () => Object.values(users).filter((u) => u.id !== '1').map((user) => ({ user })),
    messages: async (id, before) => {
      await new Promise((r) => setTimeout(r, 350));
      const list = store[id] || [];
      return before ? [] : [...list].reverse(); // Discord devuelve del más nuevo al más viejo
    },
    send: async (id, content, replyTo) => {
      const ref = replyTo && (store[id] || []).find((x) => x.id === replyTo);
      const msg = m('me', content, { channel_id: id, timestamp: new Date().toISOString(), referenced_message: ref || null });
      (store[id] ||= []).push(msg);
      setTimeout(() => emit('dc:event', { t: 'MESSAGE_CREATE', d: msg }), 60);
      // alguien "responde"
      const dmUser = Object.values(dms).find((x) => x.id === id)?.recipients[0];
      const who = dmUser ? Object.keys(users).find((k) => users[k].id === dmUser.id) : ['vale', 'santi', 'luna'][Math.floor(Math.random() * 3)];
      if (!who || who === 'bot') return msg;
      setTimeout(() => emit('dc:event', { t: 'TYPING_START', d: { channel_id: id, user_id: users[who].id, member: { user: users[who] } } }), 900);
      setTimeout(() => {
        const r = m(who, replies[Math.floor(Math.random() * replies.length)], { channel_id: id, timestamp: new Date().toISOString() });
        store[id].push(r);
        emit('dc:event', { t: 'MESSAGE_CREATE', d: r });
      }, 2600);
      return msg;
    },
    typing: async () => {},
    react: async () => {},
    onReady: on('dc:ready'),
    onGuilds: on('dc:guilds'),
    onEvent: on('dc:event'),
    onStatus: on('dc:status'),
    onError: on('dc:error'),
  };
})();
