// Glasscord · lógica de la interfaz
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  // ───────────── Ajustes ─────────────
  const DEFAULTS = {
    preset: 'aurora', theme: 'dark', accent: '#0a84ff', fontSize: 14, font: 'system', compact: false, avatars: true,
    blur: 40, glassAlpha: 42, saturate: 180, radius: 18, gap: 10, rim: 18,
    wallpaper: 'blobs', wallpaperUrl: '', blob2: '#bf5af2', blob3: '#ff375f', blob4: '#30d158',
    motion: true, speed: 1, bounce: 6, animateBg: true, tilt: false, customCss: '',
  };
  const PRESETS = {
    aurora: { name: 'Aurora', bg: 'linear-gradient(135deg,#0a84ff,#bf5af2 60%,#ff375f)', s: { theme: 'dark', accent: '#0a84ff', blob2: '#bf5af2', blob3: '#ff375f', blob4: '#30d158', blur: 40, glassAlpha: 42, rim: 18, radius: 18 } },
    atardecer: { name: 'Atardecer', bg: 'linear-gradient(135deg,#ff9f0a,#ff375f 55%,#5e5ce6)', s: { theme: 'dark', accent: '#ff9f0a', blob2: '#ff375f', blob3: '#ff2d55', blob4: '#5e5ce6', blur: 50, glassAlpha: 38, rim: 20, radius: 20 } },
    hielo: { name: 'Hielo', bg: 'linear-gradient(135deg,#e0f2ff,#64d2ff 50%,#a5b4fc)', s: { theme: 'light', accent: '#0a84ff', blob2: '#64d2ff', blob3: '#a5b4fc', blob4: '#5ac8fa', blur: 44, glassAlpha: 50, rim: 30, radius: 18 } },
    medianoche: { name: 'Medianoche', bg: 'linear-gradient(135deg,#0b0b1a,#1e1b4b 50%,#5e5ce6)', s: { theme: 'dark', accent: '#5e5ce6', blob2: '#312e81', blob3: '#1e3a8a', blob4: '#4c1d95', blur: 60, glassAlpha: 62, rim: 12, radius: 16 } },
    menta: { name: 'Menta', bg: 'linear-gradient(135deg,#30d158,#64d2ff 60%,#0a84ff)', s: { theme: 'dark', accent: '#30d158', blob2: '#64d2ff', blob3: '#00c7be', blob4: '#0a84ff', blur: 36, glassAlpha: 40, rim: 18, radius: 22 } },
    cristal: { name: 'Cristal puro', bg: 'linear-gradient(135deg,rgba(255,255,255,.5),rgba(255,255,255,.1)),linear-gradient(135deg,#ff375f,#0a84ff)', s: { theme: 'dark', accent: '#ffffff', blob2: '#ff375f', blob3: '#ff9f0a', blob4: '#0a84ff', blur: 22, glassAlpha: 12, rim: 40, radius: 26, saturate: 220 } },
  };
  const SWATCHES = ['#0a84ff', '#5e5ce6', '#bf5af2', '#ff2d55', '#ff375f', '#ff9f0a', '#ffd60a', '#30d158', '#00c7be', '#64d2ff', '#ffffff'];

  let S = { ...DEFAULTS };
  try { Object.assign(S, JSON.parse(localStorage.getItem('glasscord.settings') || '{}')); } catch {}
  const save = () => { try { localStorage.setItem('glasscord.settings', JSON.stringify(S)); } catch {} };
  const hexRgb = (hex) => { const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16); return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`; };
  const darkMQ = matchMedia('(prefers-color-scheme: dark)');

  function apply() {
    const v = (k, val) => root.style.setProperty(k, val);
    const theme = S.theme === 'system' ? (darkMQ.matches ? 'dark' : 'light') : S.theme;
    root.dataset.theme = theme;
    v('--accent', S.accent);
    v('--accent-rgb', hexRgb(S.accent));
    v('--blur', S.blur + 'px');
    v('--glass-alpha', S.glassAlpha / 100);
    v('--saturate', S.saturate + '%');
    v('--radius', S.radius + 'px');
    v('--gap', S.gap + 'px');
    v('--rim', S.rim / 100);
    v('--font-size', S.fontSize + 'px');
    v('--speed', S.speed);
    v('--spring', `cubic-bezier(.34, ${(1 + S.bounce * 0.1).toFixed(2)}, .64, 1)`);
    $('.b2').style.background = `radial-gradient(circle, ${S.blob2} 0%, transparent 65%)`;
    $('.b3').style.background = `radial-gradient(circle, ${S.blob3} 0%, transparent 65%)`;
    $('.b4').style.background = `radial-gradient(circle, ${S.blob4} 0%, transparent 65%)`;
    root.dataset.font = S.font;
    root.dataset.compact = S.compact ? 'on' : 'off';
    root.dataset.avatars = S.avatars ? 'on' : 'off';
    root.dataset.motion = S.motion ? 'on' : 'off';
    root.dataset.animateBg = S.animateBg ? 'on' : 'off';
    root.dataset.tilt = S.tilt ? 'on' : 'off';
    root.dataset.wallpaper = S.wallpaper;
    $('#wallpaper').style.backgroundImage = S.wallpaper === 'image' && /^(https?:|data:)/.test(S.wallpaperUrl) ? `url("${S.wallpaperUrl.replace(/"/g, '%22')}")` : '';
    $('#custom-css').textContent = S.customCss || '';
    api && api.setTheme && api.setTheme(S.theme === 'system' ? 'system' : theme);
    if (!S.tilt) $$('#app > .glass').forEach((p) => p.style.removeProperty('transform'));
  }
  darkMQ.addEventListener('change', () => S.theme === 'system' && apply());

  // ───────────── Backend ─────────────
  let api = window.glass || null;
  let platform = { platform: 'web', nativeBlur: false };
  let unsub = [];

  // ───────────── Estado ─────────────
  const state = {
    me: null, guilds: [], guild: null, channel: null,
    msgs: new Map(), // channelId -> array (viejo → nuevo)
    unread: new Set(), mentions: new Map(), collapsed: new Set(), recent: [],
    replyTo: null, typing: new Map(), loadingOlder: false, noMore: new Set(),
  };

  // ───────────── Utilidades Discord ─────────────
  const CDN = 'https://cdn.discordapp.com';
  const userName = (u) => (u && (u.global_name || u.username)) || 'desconocido';
  const avatarUrl = (u) => {
    if (!u) return '';
    if (u.avatarUrl) return u.avatarUrl;
    if (u.avatar) return `${CDN}/avatars/${u.id}/${u.avatar}.${u.avatar.startsWith('a_') ? 'gif' : 'png'}?size=80`;
    let idx = 0; try { idx = Number((BigInt(u.id) >> 22n) % 6n); } catch {}
    return `${CDN}/embed/avatars/${idx}.png`;
  };
  const guildIcon = (g) => g.iconUrl || (g.icon ? `${CDN}/icons/${g.id}/${g.icon}.png?size=96` : null);
  const initials = (name) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 3);
  const fmtTime = (d) => new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit' }).format(d);
  const fmtDay = (d) => {
    const today = new Date(); const y = new Date(); y.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return 'Hoy';
    if (d.toDateString() === y.toDateString()) return 'Ayer';
    return new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  };
  const chanById = (id) => { for (const g of state.guilds) { const c = g.channels.find((x) => x.id === id); if (c) return { g, c }; } return null; };

  function markdown(text, msg) {
    let s = esc(text);
    const keep = [];
    const stash = (html) => `\u0000${keep.push(html) - 1}\u0000`;
    s = s.replace(/```(?:[\w+-]*\n)?([\s\S]*?)```/g, (_, code) => stash(`<pre><code>${code.replace(/^\n|\n$/g, '')}</code></pre>`));
    s = s.replace(/`([^`\n]+)`/g, (_, c) => stash(`<code>${c}</code>`));
    s = s.replace(/https?:\/\/[^\s<]+[^\s<.,:;"')\]]/g, (u) => stash(`<a href="${u}" target="_blank" rel="noreferrer">${u}</a>`));
    s = s.replace(/&lt;@!?(\d+)&gt;/g, (_, id) => {
      const u = (msg?.mentions || []).find((x) => x.id === id);
      return stash(`<span class="mention">@${esc(u ? userName(u) : 'usuario')}</span>`);
    });
    s = s.replace(/&lt;#(\d+)&gt;/g, (_, id) => stash(`<span class="mention">#${esc(chanById(id)?.c.name || 'canal')}</span>`));
    s = s.replace(/&lt;a?:(\w+):(\d+)&gt;/g, (_, n, id) => stash(`<img src="${CDN}/emojis/${id}.webp?size=44" alt=":${n}:" title=":${n}:" style="width:1.4em;height:1.4em;vertical-align:-.3em">`));
    s = s.replace(/@(everyone|here)/g, (_, n) => stash(`<span class="mention">@${n}</span>`));
    s = s.replace(/\*\*([\s\S]+?)\*\*/g, '<b>$1</b>')
      .replace(/__([\s\S]+?)__/g, '<u>$1</u>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/(^|\W)_([^_\n]+)_(?=\W|$)/g, '$1<i>$2</i>')
      .replace(/~~([\s\S]+?)~~/g, '<s>$1</s>')
      .replace(/\|\|([\s\S]+?)\|\|/g, '<span class="spoiler">$1</span>')
      .replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>');
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[i]);
  }

  // ───────────── Toasts ─────────────
  function toast(text, err) {
    const el = h(`<div class="toast glass ${err ? 'err' : ''}">${esc(text)}</div>`);
    $('#toasts').append(el);
    setTimeout(() => { el.classList.add('out'); el.addEventListener('animationend', () => el.remove(), { once: true }); }, 3200);
  }

  // ───────────── Login ─────────────
  function showScreen(id) {
    $$('.screen').forEach((s) => s.classList.add('hidden'));
    const el = $('#' + id);
    el.classList.remove('hidden', 'enter');
    void el.offsetWidth;
    el.classList.add('enter');
  }
  function loginError(msg) {
    const e = $('#login-error');
    e.textContent = msg;
    e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake');
  }

  function bind(backend) {
    unsub.forEach((f) => f()); unsub = [];
    api = backend;
    unsub.push(
      api.onReady((u) => {
        state.me = u;
        $('#me-name').textContent = userName(u);
        $('#me-avatar').src = avatarUrl(u);
        $('#tb-title').textContent = 'Glasscord' + (api.demo ? ' · demo' : '');
        setStatus('en línea');
        showScreen('app');
      }),
      api.onGuilds((g) => { state.guilds = g; renderGuilds(); if (!state.guild && g.length) selectGuild(g[0].id); else if (state.guild) renderChannels(); }),
      api.onEvent(onEvent),
      api.onStatus((s) => setStatus(s === 'reconnecting' ? 'reconectando…' : s, true)),
      api.onError((e) => { toast(e, true); if (!state.me) { showScreen('login'); loginError(e); } }),
    );
  }
  function setStatus(text, warn) { const el = $('#me-status'); el.textContent = text; el.classList.toggle('warn', !!warn); }

  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = $('#token').value.trim();
    if (!window.glass) return loginError('Para conectarte a Discord abrí la app de escritorio (npm start). Acá podés usar el modo demo.');
    if (token.length < 50) return loginError('Ese token no parece válido.');
    loginError('');
    bind(window.glass);
    $('#login-form .primary').textContent = 'Conectando…';
    await api.connect(token, $('#remember').checked);
    setTimeout(() => ($('#login-form .primary').textContent = 'Conectar'), 4000);
  });
  $('#demo-btn').addEventListener('click', () => { bind(window.demoBackend); api.connect('demo'); });
  $('#logout-btn').addEventListener('click', async () => {
    await api.logout();
    Object.assign(state, { me: null, guilds: [], guild: null, channel: null, msgs: new Map(), recent: [] });
    state.unread.clear(); state.mentions.clear();
    $('#guilds').innerHTML = ''; $('#channels').innerHTML = '';
    resetChat();
    showScreen('login');
  });

  // ───────────── Servidores ─────────────
  function renderGuilds() {
    const box = $('#guilds');
    box.innerHTML = '';
    state.guilds.forEach((g, i) => {
      const icon = guildIcon(g);
      const el = h(`<button class="rail-item" data-id="${g.id}" title="${esc(g.name)}" style="--i:${i}"><span class="pill"></span><div class="gicon">${icon ? '' : esc(initials(g.name))}</div></button>`);
      if (icon) el.querySelector('.gicon').style.backgroundImage = `url("${icon}")`;
      el.addEventListener('click', () => selectGuild(g.id));
      box.append(el);
    });
    updateBadges();
  }
  function updateBadges() {
    $$('#guilds .rail-item').forEach((el) => {
      const g = state.guilds.find((x) => x.id === el.dataset.id);
      el.classList.toggle('on', state.guild?.id === g?.id);
      el.querySelector('.badge')?.remove();
      const n = g ? g.channels.reduce((a, c) => a + (state.mentions.get(c.id) || 0), 0) : 0;
      const unread = g && g.channels.some((c) => state.unread.has(c.id));
      if (n) el.append(h(`<span class="badge">${n > 99 ? '99+' : n}</span>`));
      el.querySelector('.pill').style.cssText = unread && !el.classList.contains('on') ? 'transform:translateY(-50%) scaleY(1);height:8px' : '';
    });
    $('#home-btn').classList.toggle('on', !state.guild);
  }
  function selectGuild(id) {
    state.guild = state.guilds.find((g) => g.id === id) || null;
    $('#guild-name').textContent = state.guild ? state.guild.name : 'Recientes';
    $('#chan-filter').value = '';
    renderChannels();
    updateBadges();
    const first = state.guild?.channels.find((c) => c.type === 0 || c.type === 5);
    if (first && (!state.channel || !state.guild.channels.includes(state.channel))) selectChannel(first.id);
  }
  $('#home-btn').addEventListener('click', () => selectGuild(null));

  // ───────────── Canales ─────────────
  const ICONS = { 0: '#', 5: '📣', 2: '🔊', 15: '💬' };
  function renderChannels() {
    const box = $('#channels');
    const q = $('#chan-filter').value.toLowerCase();
    box.innerHTML = '';
    let i = 0;
    const btn = (c) => {
      const readable = c.type === 0 || c.type === 5;
      const el = h(`<button class="chan ${readable ? '' : 'voice'} ${state.channel?.id === c.id ? 'on' : ''} ${state.unread.has(c.id) ? 'unread' : ''}" data-id="${c.id}" style="--i:${i++}" ${readable ? '' : 'title="Este tipo de canal no se puede abrir"'}><span class="ico">${ICONS[c.type] || '#'}</span><span class="n">${esc(c.name)}</span></button>`);
      if (readable) el.addEventListener('click', () => selectChannel(c.id));
      return el;
    };
    if (!state.guild) {
      if (!state.recent.length) box.append(h('<p class="muted tiny" style="padding:12px">Los canales que visites aparecen acá.</p>'));
      state.recent.forEach((id) => { const r = chanById(id); if (r) box.append(btn(r.c)); });
      return;
    }
    const chans = state.guild.channels.filter((c) => c.type !== 4 && (!q || c.name.toLowerCase().includes(q)));
    const cats = state.guild.channels.filter((c) => c.type === 4);
    chans.filter((c) => !c.parent_id || !cats.some((k) => k.id === c.parent_id)).forEach((c) => box.append(btn(c)));
    cats.forEach((cat) => {
      const kids = chans.filter((c) => c.parent_id === cat.id);
      if (!kids.length) return;
      const head = h(`<div class="cat ${state.collapsed.has(cat.id) ? 'collapsed' : ''}">${esc(cat.name)}</div>`);
      head.addEventListener('click', () => { state.collapsed.has(cat.id) ? state.collapsed.delete(cat.id) : state.collapsed.add(cat.id); renderChannels(); });
      box.append(head);
      kids.forEach((c) => { if (!state.collapsed.has(cat.id) || state.channel?.id === c.id) box.append(btn(c)); });
    });
  }
  $('#chan-filter').addEventListener('input', renderChannels);

  async function selectChannel(id) {
    const r = chanById(id);
    if (!r) return;
    state.channel = r.c;
    state.unread.delete(id); state.mentions.delete(id);
    state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 12);
    state.replyTo = null; $('#reply-bar').classList.add('hidden');
    $$('#channels .chan').forEach((el) => { el.classList.toggle('on', el.dataset.id === id); if (el.dataset.id === id) el.classList.remove('unread'); });
    updateBadges();
    $('#chan-name').textContent = r.c.name;
    $('#chan-topic').textContent = r.c.topic || '';
    $('.chat-head .hash').textContent = ICONS[r.c.type] || '#';
    const input = $('#input');
    input.disabled = false;
    input.placeholder = `Escribí en #${r.c.name}`;
    input.focus();
    renderTyping();

    const box = $('#messages');
    if (!state.msgs.has(id)) {
      box.innerHTML = '<div class="skeleton"><i></i><i style="width:30%;height:12px"></i><i style="width:70%;height:12px"></i></div>'.repeat(5);
      try {
        const list = await api.messages(id);
        state.msgs.set(id, (list || []).reverse());
        if ((list || []).length < 50) state.noMore.add(id);
      } catch (e) {
        state.msgs.set(id, []);
        toast(String(e.message || e).includes('403') || String(e).includes('50001') ? 'No tengo permiso para leer este canal' : 'No se pudieron cargar los mensajes', true);
      }
      if (state.channel?.id !== id) return;
    }
    renderMessages(true);
  }

  // ───────────── Mensajes ─────────────
  function resetChat() {
    $('#messages').innerHTML = '<div class="empty"><div class="logo-orb small"><span></span></div><p>Elegí un canal para empezar.</p></div>';
    $('#chan-name').textContent = 'elegí un canal'; $('#chan-topic').textContent = '';
    $('#input').disabled = true;
  }
  const grouped = (prev, m) => prev && !m.referenced_message && prev.author?.id === m.author?.id && new Date(m.timestamp) - new Date(prev.timestamp) < 7 * 60e3 && new Date(prev.timestamp).toDateString() === new Date(m.timestamp).toDateString();

  function msgEl(m, prev, isNew) {
    const d = new Date(m.timestamp);
    const head = !grouped(prev, m);
    const mentioned = state.me && ((m.mentions || []).some((u) => u.id === state.me.id) || m.mention_everyone);
    const el = h(`<div class="msg ${head ? 'head' : ''} ${isNew ? 'new' : ''} ${mentioned ? 'mentioned' : ''}" data-id="${m.id}"></div>`);
    if (m.nonce) el.dataset.nonce = m.nonce;
    let html = '';
    if (m.referenced_message) html += `<div class="reply-ref"><b>${esc(userName(m.referenced_message.author))}</b> ${esc((m.referenced_message.content || '…').slice(0, 120))}</div>`;
    html += `<img class="av" src="${esc(avatarUrl(m.author))}" alt="" loading="lazy">`;
    html += `<div class="meta"><span class="author">${esc(userName(m.author))}</span>${m.author?.bot ? '<span class="bot-tag">BOT</span>' : ''}<span class="time" title="${d.toLocaleString('es')}">${fmtDay(d) === 'Hoy' ? fmtTime(d) : fmtDay(d) + ' ' + fmtTime(d)}</span></div>`;
    html += `<span class="hover-time">${fmtTime(d)}</span>`;
    html += `<div class="body">${markdown(m.content, m)}${m.edited_timestamp ? '<span class="edited">(editado)</span>' : ''}`;
    for (const a of m.attachments || []) {
      if ((a.content_type || '').startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(a.filename || '')) html += `<img class="attach" src="${esc(a.proxy_url || a.url)}" alt="${esc(a.filename)}" loading="lazy">`;
      else html += `<a class="file" href="${esc(a.url)}" target="_blank">📄 ${esc(a.filename)}</a>`;
    }
    for (const e of m.embeds || []) {
      if (!e.title && !e.description) continue;
      html += `<div class="embed" style="--c:${e.color != null ? '#' + e.color.toString(16).padStart(6, '0') : 'var(--fg3)'}">${e.title ? `<b>${esc(e.title)}</b>` : ''}${e.description ? markdown(e.description, m) : ''}</div>`;
    }
    html += '</div>';
    if (m.reactions?.length) html += `<div class="reactions">${m.reactions.map((r) => `<button class="reaction ${r.me ? 'me' : ''}" data-emoji="${esc(r.emoji.id ? `${r.emoji.name}:${r.emoji.id}` : r.emoji.name)}">${r.emoji.id ? `<img src="${CDN}/emojis/${r.emoji.id}.webp?size=32" style="width:16px;height:16px">` : esc(r.emoji.name)} <span>${r.count}</span></button>`).join('')}</div>`;
    html += '<div class="msg-tools glass"><button data-act="reply" title="Responder">↩︎</button><button data-act="react" data-e="👍" title="👍">👍</button><button data-act="react" data-e="❤️" title="❤️">❤️</button><button data-act="react" data-e="😂" title="😂">😂</button><button data-act="copy" title="Copiar">⧉</button></div>';
    el.innerHTML = html;
    return el;
  }

  function renderMessages(toBottom) {
    const box = $('#messages');
    const list = state.msgs.get(state.channel.id) || [];
    box.innerHTML = '';
    if (!list.length) { box.innerHTML = `<div class="empty"><div class="logo-orb small"><span></span></div><p>Este es el comienzo de <b>#${esc(state.channel.name)}</b>.</p></div>`; return; }
    if (!state.noMore.has(state.channel.id)) box.append(h('<button class="load-more">Cargar mensajes anteriores</button>'));
    let prev = null;
    for (const m of list) {
      const d = new Date(m.timestamp);
      if (!prev || new Date(prev.timestamp).toDateString() !== d.toDateString()) box.append(h(`<div class="day">${fmtDay(d)}</div>`));
      box.append(msgEl(m, prev, false));
      prev = m;
    }
    if (toBottom) { box.style.scrollBehavior = 'auto'; box.scrollTop = box.scrollHeight; box.style.scrollBehavior = ''; }
  }

  function appendMessage(m) {
    const box = $('#messages');
    const list = state.msgs.get(m.channel_id);
    const prev = list[list.length - 2];
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
    box.querySelector('.empty')?.remove();
    if (!prev || new Date(prev.timestamp).toDateString() !== new Date(m.timestamp).toDateString()) box.append(h(`<div class="day">${fmtDay(new Date(m.timestamp))}</div>`));
    const pending = m.nonce && box.querySelector(`.msg.pending[data-nonce="${CSS.escape(String(m.nonce))}"]`);
    const el = msgEl(m, prev, !pending);
    if (pending) pending.replaceWith(el); else box.append(el);
    if (nearBottom || m.author?.id === state.me?.id) box.scrollTo({ top: box.scrollHeight, behavior: S.motion ? 'smooth' : 'auto' });
  }

  async function loadOlder() {
    const id = state.channel?.id;
    const list = state.msgs.get(id);
    if (!id || !list?.length || state.loadingOlder || state.noMore.has(id)) return;
    state.loadingOlder = true;
    try {
      const older = (await api.messages(id, list[0].id)) || [];
      if (older.length < 50) state.noMore.add(id);
      if (older.length) {
        list.unshift(...older.reverse());
        const box = $('#messages');
        const fromBottom = box.scrollHeight - box.scrollTop;
        renderMessages(false);
        box.style.scrollBehavior = 'auto'; box.scrollTop = box.scrollHeight - fromBottom; box.style.scrollBehavior = '';
      } else $('.load-more')?.remove();
    } catch { toast('No se pudieron cargar más mensajes', true); }
    state.loadingOlder = false;
  }
  $('#messages').addEventListener('scroll', (e) => { if (e.target.scrollTop < 60) loadOlder(); });

  // clicks dentro de los mensajes
  $('#messages').addEventListener('click', async (e) => {
    const t = e.target;
    if (t.closest('.load-more')) return loadOlder();
    if (t.classList.contains('spoiler')) return t.classList.toggle('shown');
    if (t.classList.contains('attach')) {
      const lb = h(`<div class="lightbox"><img src="${esc(t.src)}" alt=""></div>`);
      lb.addEventListener('click', () => lb.remove());
      return document.body.append(lb);
    }
    const msgNode = t.closest('.msg');
    if (!msgNode) return;
    const m = (state.msgs.get(state.channel.id) || []).find((x) => x.id === msgNode.dataset.id);
    if (!m) return;
    const reactBtn = t.closest('.reaction');
    const tool = t.closest('[data-act]');
    if (reactBtn) return react(m, reactBtn.dataset.emoji, msgNode);
    if (!tool) return;
    if (tool.dataset.act === 'reply') {
      state.replyTo = m;
      $('#reply-text').innerHTML = `Respondiendo a <b>${esc(userName(m.author))}</b>`;
      $('#reply-bar').classList.remove('hidden');
      $('#input').focus();
    }
    if (tool.dataset.act === 'react') react(m, tool.dataset.e, msgNode);
    if (tool.dataset.act === 'copy') { navigator.clipboard.writeText(m.content || ''); toast('Copiado'); }
  });
  $('#reply-cancel').addEventListener('click', () => { state.replyTo = null; $('#reply-bar').classList.add('hidden'); });

  async function react(m, emoji, node) {
    m.reactions ||= [];
    const key = (r) => (r.emoji.id ? `${r.emoji.name}:${r.emoji.id}` : r.emoji.name);
    let r = m.reactions.find((x) => key(x) === emoji);
    if (r?.me) return;
    if (r) { r.count++; r.me = true; } else m.reactions.push((r = { emoji: { name: emoji.split(':')[0], id: emoji.split(':')[1] || null }, count: 1, me: true }));
    rerenderMsg(m, node);
    node = $(`.msg[data-id="${m.id}"]`);
    node?.querySelector(`.reaction[data-emoji="${CSS.escape(emoji)}"]`)?.classList.add('bump');
    try { await api.react(m.channel_id || state.channel.id, m.id, emoji); } catch { toast('No se pudo reaccionar', true); }
  }
  function rerenderMsg(m, node) {
    node ||= $(`.msg[data-id="${m.id}"]`);
    if (!node) return;
    const list = state.msgs.get(state.channel.id);
    const i = list.indexOf(m);
    node.replaceWith(msgEl(m, list[i - 1], false));
  }

  // ───────────── Eventos del gateway ─────────────
  function onEvent({ t, d }) {
    const cid = d.channel_id;
    if (t === 'MESSAGE_CREATE') {
      const list = state.msgs.get(cid);
      if (list) { if (list.some((x) => x.id === d.id)) return; list.push(d); }
      state.typing.get(cid)?.delete(d.author?.id); renderTyping();
      if (state.channel?.id === cid && list) return appendMessage(d);
      if (d.author?.id === state.me?.id) return;
      state.unread.add(cid);
      const mentioned = (d.mentions || []).some((u) => u.id === state.me?.id);
      if (mentioned) {
        state.mentions.set(cid, (state.mentions.get(cid) || 0) + 1);
        if (document.hidden && 'Notification' in window) new Notification(userName(d.author), { body: d.content, icon: avatarUrl(d.author), silent: false });
      }
      $(`#channels .chan[data-id="${cid}"]`)?.classList.add('unread');
      updateBadges();
    } else if (t === 'MESSAGE_UPDATE') {
      const m = state.msgs.get(cid)?.find((x) => x.id === d.id);
      if (!m) return;
      Object.assign(m, d);
      if (state.channel?.id === cid) rerenderMsg(m);
    } else if (t === 'MESSAGE_DELETE') {
      const list = state.msgs.get(cid);
      if (!list) return;
      const i = list.findIndex((x) => x.id === d.id);
      if (i < 0) return;
      list.splice(i, 1);
      const node = state.channel?.id === cid && $(`.msg[data-id="${d.id}"]`);
      if (node) { node.classList.add('deleting'); setTimeout(() => renderMessages(false), 300); }
    } else if (t === 'MESSAGE_REACTION_ADD' || t === 'MESSAGE_REACTION_REMOVE') {
      const m = state.msgs.get(cid)?.find((x) => x.id === d.message_id);
      if (!m || (d.user_id === state.me?.id && t === 'MESSAGE_REACTION_ADD')) return;
      m.reactions ||= [];
      const key = d.emoji.id ? d.emoji.id : d.emoji.name;
      let r = m.reactions.find((x) => (x.emoji.id || x.emoji.name) === key);
      if (t === 'MESSAGE_REACTION_ADD') { if (r) r.count++; else m.reactions.push({ emoji: d.emoji, count: 1, me: false }); }
      else if (r) { r.count--; if (d.user_id === state.me?.id) r.me = false; if (r.count <= 0) m.reactions.splice(m.reactions.indexOf(r), 1); }
      if (state.channel?.id === cid) rerenderMsg(m);
    } else if (t === 'TYPING_START') {
      if (d.user_id === state.me?.id) return;
      const name = userName(d.member?.user) || 'Alguien';
      const map = state.typing.get(cid) || new Map();
      clearTimeout(map.get(d.user_id)?.timer);
      map.set(d.user_id, { name, timer: setTimeout(() => { map.delete(d.user_id); renderTyping(); }, 9000) });
      state.typing.set(cid, map);
      renderTyping();
    }
  }
  function renderTyping() {
    const el = $('#typing');
    const names = [...(state.typing.get(state.channel?.id)?.values() || [])].map((x) => x.name);
    el.classList.toggle('on', names.length > 0);
    if (!names.length) return;
    const who = names.length > 3 ? 'Varias personas están' : names.join(', ') + (names.length > 1 ? ' están' : ' está');
    el.innerHTML = `<span class="dots"><i></i><i></i><i></i></span><span><b>${esc(who)}</b> escribiendo…</span>`;
  }

  // ───────────── Composer ─────────────
  const input = $('#input');
  let lastTyping = 0;
  function autosize() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 200) + 'px'; $('#composer').classList.toggle('has-text', input.value.trim().length > 0); }
  input.addEventListener('input', () => {
    autosize();
    if (state.channel && Date.now() - lastTyping > 8000 && input.value) { lastTyping = Date.now(); api.typing(state.channel.id).catch(() => {}); }
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#composer').requestSubmit(); }
    if (e.key === 'Escape' && state.replyTo) $('#reply-cancel').click();
  });
  $('#composer').addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = input.value.trim();
    if (!content || !state.channel) return;
    const ch = state.channel;
    const reply = state.replyTo;
    const nonce = String(Date.now()) + Math.floor(Math.random() * 1000);
    input.value = ''; autosize(); lastTyping = 0;
    state.replyTo = null; $('#reply-bar').classList.add('hidden');
    // mensaje optimista
    const fake = { id: 'p' + nonce, nonce, channel_id: ch.id, author: state.me, content, timestamp: new Date().toISOString(), referenced_message: reply };
    const list = state.msgs.get(ch.id) || [];
    const box = $('#messages');
    box.querySelector('.empty')?.remove();
    const el = msgEl(fake, list[list.length - 1], true);
    el.classList.add('pending');
    box.append(el);
    box.scrollTo({ top: box.scrollHeight, behavior: S.motion ? 'smooth' : 'auto' });
    try {
      const sent = await api.send(ch.id, content, reply?.id, nonce);
      // si el gateway todavía no lo trajo, lo ponemos nosotros
      if (sent && !list.some((x) => x.id === sent.id)) { sent.nonce = nonce; list.push(sent); if (state.channel?.id === ch.id) appendMessage(sent); }
      box.querySelector(`.msg.pending[data-nonce="${nonce}"]`)?.remove();
    } catch (err) {
      el.classList.remove('pending'); el.classList.add('failed');
      toast('No se pudo enviar: ' + (err.message || err), true);
    }
  });

  // ───────────── Hoja de ajustes ─────────────
  function openLayer(id) { const el = $('#' + id); el.classList.remove('hidden', 'closing'); }
  function closeLayer(id) {
    const el = $('#' + id);
    if (el.classList.contains('hidden')) return;
    el.classList.add('closing');
    setTimeout(() => el.classList.add('hidden'), S.motion ? 240 / S.speed : 0);
  }
  function placeThumb(seg) {
    const on = seg.querySelector('button.on');
    let th = seg.querySelector('.seg-thumb, .thumb');
    if (!th) { th = h('<span class="thumb"></span>'); seg.prepend(th); }
    if (!on) { th.style.width = '0'; return; }
    th.style.left = on.offsetLeft + 'px';
    th.style.width = on.offsetWidth + 'px';
  }
  const placeAllThumbs = () => $$('.seg').forEach(placeThumb);

  function syncControls() {
    $$('[data-setting]').forEach((el) => {
      const k = el.dataset.setting;
      if (el.classList.contains('seg')) $$('button', el).forEach((b) => b.classList.toggle('on', b.dataset.v === String(S[k])));
      else if (el.type === 'checkbox') el.checked = !!S[k];
      else el.value = S[k];
      if (el.type === 'range') updateRange(el);
    });
    $('#custom-css-input').value = S.customCss;
    $$('.swatch').forEach((s) => s.classList.toggle('on', s.dataset.c.toLowerCase() === S.accent.toLowerCase()));
    $$('.preset').forEach((p) => p.classList.toggle('on', p.dataset.p === S.preset));
    requestAnimationFrame(placeAllThumbs);
  }
  function updateRange(el) {
    const p = ((el.value - el.min) / (el.max - el.min)) * 100;
    el.style.setProperty('--p', p + '%');
    const out = el.parentElement.querySelector('output');
    const k = el.dataset.setting;
    if (out) out.textContent = { blur: 'px', radius: 'px', gap: 'px', fontSize: 'px', glassAlpha: '%', saturate: '%', rim: '%', speed: '×' }[k] ? el.value + { blur: 'px', radius: 'px', gap: 'px', fontSize: 'px', glassAlpha: '%', saturate: '%', rim: '%', speed: '×' }[k] : el.value;
  }
  function set(k, v) { S[k] = v; if (k !== 'preset' && k in (PRESETS[S.preset]?.s || {})) S.preset = 'custom'; apply(); save(); syncControls(); }

  // construir presets y swatches
  for (const [id, p] of Object.entries(PRESETS)) {
    const b = h(`<button class="preset" data-p="${id}">${esc(p.name)}</button>`);
    b.style.background = p.bg;
    b.addEventListener('click', () => { Object.assign(S, p.s, { preset: id }); apply(); save(); syncControls(); });
    $('#presets').append(b);
  }
  SWATCHES.forEach((c) => {
    const b = h(`<button class="swatch" data-c="${c}" style="background:${c};--c:${c}" aria-label="${c}"></button>`);
    b.addEventListener('click', () => set('accent', c));
    $('#swatches').append(b);
  });

  $$('[data-setting]').forEach((el) => {
    const k = el.dataset.setting;
    if (el.classList.contains('seg')) {
      el.addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (b) set(k, b.dataset.v); });
    } else if (el.type === 'checkbox') el.addEventListener('change', () => set(k, el.checked));
    else if (el.type === 'range') el.addEventListener('input', () => { updateRange(el); set(k, Number(el.value)); });
    else el.addEventListener(el.tagName === 'SELECT' || el.type === 'color' ? 'input' : 'change', () => set(k, el.value));
  });
  let cssTimer;
  $('#custom-css-input').addEventListener('input', (e) => { clearTimeout(cssTimer); cssTimer = setTimeout(() => set('customCss', e.target.value), 250); });

  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (!b) return;
    $$('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
    $$('.tab').forEach((p) => p.classList.toggle('on', p.dataset.pane === b.dataset.tab));
    placeAllThumbs();
  });
  const openSettings = () => { openLayer('settings'); syncControls(); };
  $('#settings-btn').addEventListener('click', openSettings);
  $('#settings-close').addEventListener('click', () => closeLayer('settings'));
  $('#settings').addEventListener('click', (e) => { if (e.target.id === 'settings') closeLayer('settings'); });

  $('#export-btn').addEventListener('click', () => {
    const data = JSON.stringify({ glasscord: 1, ...S }, null, 2);
    navigator.clipboard.writeText(data).then(() => toast('Tema copiado al portapapeles'));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = 'glasscord-tema.json'; a.click();
  });
  $('#import-btn').addEventListener('click', () => {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
    f.onchange = async () => {
      try {
        const data = JSON.parse(await f.files[0].text());
        for (const k of Object.keys(DEFAULTS)) if (k in data && typeof data[k] === typeof DEFAULTS[k]) S[k] = data[k];
        apply(); save(); syncControls(); toast('Tema importado ✨');
      } catch { toast('Ese archivo no es un tema válido', true); }
    };
    f.click();
  });
  $('#reset-btn').addEventListener('click', () => { S = { ...DEFAULTS }; apply(); save(); syncControls(); toast('Ajustes restablecidos'); });

  // ───────────── Paleta de comandos ─────────────
  let palIdx = 0, palItems = [];
  function renderPalette() {
    const q = $('#palette-input').value.toLowerCase().trim();
    const items = [];
    for (const g of state.guilds) {
      if (!q || g.name.toLowerCase().includes(q)) items.push({ label: g.name, sub: 'servidor', icon: '◉', run: () => selectGuild(g.id) });
      for (const c of g.channels) if ((c.type === 0 || c.type === 5) && (!q || c.name.toLowerCase().includes(q))) items.push({ label: c.name, sub: g.name, icon: ICONS[c.type], run: () => { if (state.guild?.id !== g.id) selectGuild(g.id); selectChannel(c.id); } });
    }
    for (const [id, p] of Object.entries(PRESETS)) if (q && ('tema ' + p.name).toLowerCase().includes(q)) items.push({ label: 'Tema: ' + p.name, sub: 'preset', icon: '✦', run: () => $(`.preset[data-p="${id}"]`).click() });
    if (!q || 'ajustes'.includes(q)) items.push({ label: 'Ajustes', sub: 'Ctrl+,', icon: '⚙︎', run: openSettings });
    palItems = items.slice(0, 40);
    palIdx = Math.min(palIdx, Math.max(0, palItems.length - 1));
    $('#palette-list').innerHTML = palItems.map((it, i) => `<button class="pal-item ${i === palIdx ? 'on' : ''}" data-i="${i}"><span style="width:18px;text-align:center">${it.icon}</span>${esc(it.label)}<small>${esc(it.sub)}</small></button>`).join('') || '<p class="muted tiny" style="padding:12px">Sin resultados</p>';
    $('#palette-list .on')?.scrollIntoView({ block: 'nearest' });
  }
  function openPalette() { if ($('#app').classList.contains('hidden')) return; openLayer('palette'); $('#palette-input').value = ''; palIdx = 0; renderPalette(); $('#palette-input').focus(); }
  function runPal(i) { const it = palItems[i]; closeLayer('palette'); it && it.run(); }
  $('#palette-btn').addEventListener('click', openPalette);
  $('#palette-input').addEventListener('input', () => { palIdx = 0; renderPalette(); });
  $('#palette-input').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { palIdx = (palIdx + 1) % Math.max(1, palItems.length); renderPalette(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { palIdx = (palIdx - 1 + palItems.length) % Math.max(1, palItems.length); renderPalette(); e.preventDefault(); }
    if (e.key === 'Enter') { e.preventDefault(); runPal(palIdx); }
  });
  $('#palette-list').addEventListener('click', (e) => { const b = e.target.closest('.pal-item'); if (b) runPal(+b.dataset.i); });
  $('#palette').addEventListener('click', (e) => { if (e.target.id === 'palette') closeLayer('palette'); });

  // ───────────── Atajos ─────────────
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
    if (mod && e.key === ',') { e.preventDefault(); if (!$('#app').classList.contains('hidden')) openSettings(); }
    if (e.key === 'Escape') { closeLayer('palette'); closeLayer('settings'); $('.lightbox')?.remove(); }
    if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && state.guild) {
      const chans = state.guild.channels.filter((c) => c.type === 0 || c.type === 5);
      const i = chans.indexOf(state.channel);
      const n = chans[(i + (e.key === 'ArrowDown' ? 1 : -1) + chans.length) % chans.length];
      if (n) selectChannel(n.id);
    }
  });

  // ───────────── Ventana ─────────────
  $$('[data-win]').forEach((b) => b.addEventListener('click', () => api?.win(b.dataset.win)));
  $('#tb-title').addEventListener('dblclick', () => api?.win('max'));

  // reflejo especular + tilt 3D
  let raf = 0, mx = 0, my = 0;
  document.addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      for (const g of $$('.glass')) {
        const r = g.getBoundingClientRect();
        if (!r.width) continue;
        g.style.setProperty('--mx', mx - r.left + 'px');
        g.style.setProperty('--my', my - r.top + 'px');
        if (S.tilt && g.parentElement?.id === 'app') {
          const dx = (mx - (r.left + r.width / 2)) / r.width, dy = (my - (r.top + r.height / 2)) / r.height;
          g.style.setProperty('--ry', (dx * 2.2).toFixed(2) + 'deg');
          g.style.setProperty('--rx', (-dy * 2.2).toFixed(2) + 'deg');
        }
      }
    });
  });
  addEventListener('resize', placeAllThumbs);

  // ───────────── Arranque ─────────────
  (async () => {
    if (window.glass) {
      platform = await window.glass.platform();
      api = window.glass;
    }
    root.dataset.platform = platform.platform;
    $('#native-note').textContent = platform.nativeBlur
      ? 'Tu sistema tiene blur nativo: en "Escritorio" ves lo que está detrás de la ventana.'
      : 'En Linux y en el navegador el blur se aplica sobre el fondo de la app; "Escritorio" depende de tu compositor.';
    apply();
    syncControls();
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    if (window.glass) {
      const saved = await window.glass.savedToken();
      if (saved) { bind(window.glass); window.glass.connect(saved, false); $('#login-form .primary').textContent = 'Conectando…'; }
    }
    if (new URLSearchParams(location.search).has('demo')) $('#demo-btn').click();
  })();
})();
