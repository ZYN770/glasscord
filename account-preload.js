// Preload de la ventana "modo cuenta" (discord.com).
// Agrega los botones de ventana estilo macOS y el selector de cuentas.
// Lo único que lee de la página es el nombre y avatar del panel de usuario,
// para mostrarlos en el selector. No toca tu sesión ni tu token.
const { ipcRenderer } = require('electron');

const css = `
#gc-bar { position: fixed; top: 9px; left: 12px; z-index: 2147483646; display: flex; align-items: center; gap: 8px; -webkit-app-region: no-drag; font: 500 13px/1.3 -apple-system, "SF Pro Text", Inter, system-ui, sans-serif; }
#gc-bar .light { width: 13px; height: 13px; border-radius: 50%; border: 0; padding: 0; cursor: pointer; position: relative;
  box-shadow: inset 0 0 0 .5px rgba(0,0,0,.25); transition: transform .25s cubic-bezier(.34,1.56,.64,1), filter .2s; }
#gc-bar .light:hover { transform: scale(1.18); }
#gc-bar .light:active { filter: brightness(.8); }
#gc-bar .c { background: #ff5f57; } #gc-bar .m { background: #febc2e; } #gc-bar .x { background: #28c840; }
#gc-bar .g { background: linear-gradient(135deg, #0a84ff, #bf5af2, #ff375f); }
#gc-bar .light::after { position: absolute; inset: 0; display: grid; place-items: center; font: 700 9px/1 system-ui; color: rgba(0,0,0,.55); opacity: 0; transition: opacity .15s; }
#gc-bar:hover .light::after { opacity: 1; }
#gc-bar .c::after { content: "×"; } #gc-bar .m::after { content: "–"; } #gc-bar .x::after { content: "+"; } #gc-bar .g::after { content: "✦"; color: #fff; }
#gc-acc { width: 18px; height: 18px; border-radius: 50%; border: 0; padding: 0; cursor: pointer; background: #5865f2 center/cover; color: #fff; font: 700 9px/18px system-ui;
  box-shadow: 0 0 0 1.5px rgba(255,255,255,.35); transition: transform .3s cubic-bezier(.34,1.56,.64,1), box-shadow .2s; }
#gc-acc:hover { transform: scale(1.15); box-shadow: 0 0 0 2px #0a84ff; }
#gc-menu { position: fixed; top: 34px; left: 10px; z-index: 2147483647; width: 270px; padding: 6px; border-radius: 16px; color: #f5f5f7;
  background: rgba(28,28,34,.72); backdrop-filter: blur(40px) saturate(180%);
  box-shadow: 0 24px 60px -18px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.18), inset 0 0 0 1px rgba(255,255,255,.08);
  transform-origin: 30px 0; animation: gc-in .42s cubic-bezier(.34,1.56,.64,1) both; font: 500 13px/1.3 -apple-system, "SF Pro Text", Inter, system-ui, sans-serif; }
#gc-menu.out { animation: gc-out .18s ease forwards; }
@keyframes gc-in { from { opacity: 0; transform: scale(.85) translateY(-8px); } }
@keyframes gc-out { to { opacity: 0; transform: scale(.94) translateY(-4px); } }
#gc-menu .h { padding: 8px 10px 6px; font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: rgba(235,235,245,.45); }
#gc-menu .it { display: flex; align-items: center; gap: 10px; width: 100%; padding: 7px 10px; border: 0; border-radius: 10px; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer;
  transition: background .15s, transform .25s cubic-bezier(.34,1.56,.64,1); animation: gc-row .4s cubic-bezier(.22,1,.36,1) both; }
#gc-menu .it:hover { background: rgba(255,255,255,.08); }
#gc-menu .it:active { transform: scale(.97); }
#gc-menu .it.on { background: rgba(10,132,255,.25); }
#gc-menu .av { width: 30px; height: 30px; border-radius: 50%; flex: none; background: #5865f2 center/cover; display: grid; place-items: center; font-weight: 700; font-size: 12px; color: #fff; }
#gc-menu .av.bot { background: linear-gradient(135deg, #0a84ff, #bf5af2); }
#gc-menu .av.add { background: rgba(255,255,255,.1); color: #30d158; font-size: 18px; font-weight: 400; }
#gc-menu .n { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#gc-menu .n small { display: block; color: rgba(235,235,245,.5); font-size: 11px; }
#gc-menu .k { color: rgba(235,235,245,.35); font-size: 11px; }
#gc-menu .del { opacity: 0; border: 0; background: none; color: #ff6961; cursor: pointer; font-size: 14px; padding: 2px 4px; border-radius: 6px; }
#gc-menu .it:hover .del { opacity: .8; }
#gc-menu .del:hover { opacity: 1; background: rgba(255,105,97,.15); }
#gc-menu hr { border: 0; height: 1px; background: rgba(255,255,255,.08); margin: 5px 6px; }
@keyframes gc-row { from { opacity: 0; transform: translateX(-6px); } }
`;

const isMac = process.platform === 'darwin';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initial = (n) => esc((n || '?').trim().charAt(0).toUpperCase());
let state = { list: [], current: null };

async function refresh() {
  state = await ipcRenderer.invoke('accounts:list');
  const cur = state.list.find((a) => a.id === state.current);
  const btn = document.getElementById('gc-acc');
  if (!btn || !cur) return;
  btn.style.backgroundImage = cur.avatar ? `url("${cur.avatar}")` : '';
  btn.textContent = cur.avatar ? '' : (cur.name || '?').charAt(0).toUpperCase();
  btn.title = `${cur.name} · cambiar de cuenta (Ctrl+Shift+1…9)`;
}

function closeMenu() {
  const m = document.getElementById('gc-menu');
  if (!m) return;
  m.classList.add('out');
  setTimeout(() => m.remove(), 180);
}

async function openMenu() {
  if (document.getElementById('gc-menu')) return closeMenu();
  await refresh();
  const m = document.createElement('div');
  m.id = 'gc-menu';
  let i = 0;
  const row = (html, cls = '') => `<button class="it ${cls}" style="animation-delay:${i++ * 30}ms" ${html}`;
  m.innerHTML =
    '<div class="h">Cuentas de Discord</div>' +
    state.list.map((a, n) => row(`data-act="switch" data-id="${esc(a.id)}">
      <span class="av" style="${a.avatar ? `background-image:url('${esc(a.avatar)}')` : ''}">${a.avatar ? '' : initial(a.name)}</span>
      <span class="n">${esc(a.name)}${a.id === state.current ? '<small>abierta ahora</small>' : ''}</span>
      ${n < 9 ? `<span class="k">⌃⇧${n + 1}</span>` : ''}
      ${state.list.length > 1 ? `<span class="del" data-act="remove" data-id="${esc(a.id)}" title="Quitar esta cuenta">✕</span>` : ''}
    </button>`, a.id === state.current ? 'on' : '')).join('') +
    row('data-act="add"><span class="av add">＋</span><span class="n">Agregar otra cuenta<small>se abre el login de Discord</small></span></button>') +
    '<hr>' +
    row(`data-act="bot"><span class="av bot">✦</span><span class="n">Modo bot de Glasscord<small>${state.bot?.saved ? 'tu bot guardado' : 'conectar un bot'}</small></span><span class="k">⌃⇧0</span></button>`) +
    row('data-act="settings"><span class="av" style="background:rgba(255,255,255,.1)">⚙︎</span><span class="n">Ajustes de Glasscord</span><span class="k">⌃⇧G</span></button>');
  m.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-act]');
    if (!t) return;
    e.stopPropagation();
    const { act, id } = t.dataset;
    if (act === 'remove') {
      const a = state.list.find((x) => x.id === id);
      if (confirm(`¿Quitar "${a?.name}" de Glasscord? Se cierra su sesión en esta app.`)) { await ipcRenderer.invoke('accounts:remove', id); closeMenu(); }
      return;
    }
    closeMenu();
    if (act === 'switch' && id !== state.current) ipcRenderer.invoke('accounts:switch', id);
    if (act === 'add') ipcRenderer.invoke('accounts:add');
    if (act === 'bot') ipcRenderer.invoke('account:exit');
    if (act === 'settings') ipcRenderer.invoke('account:settings');
  });
  if (isMac) m.style.left = '80px';
  document.body.append(m);
}

function mount() {
  if (document.getElementById('gc-bar')) return;
  const style = document.createElement('style');
  style.id = 'gc-style';
  style.textContent = css;
  document.head.append(style);
  const bar = document.createElement('div');
  bar.id = 'gc-bar';
  if (isMac) bar.style.left = '80px'; // en mac los semáforos son los nativos
  const lights = isMac ? [] : [['c', 'close', 'Cerrar'], ['m', 'min', 'Minimizar'], ['x', 'max', 'Maximizar']];
  for (const [cls, act, title] of [...lights, ['g', 'settings', 'Ajustes de Glasscord (Ctrl+Shift+G)']]) {
    const b = document.createElement('button');
    b.className = 'light ' + cls;
    b.title = title;
    b.addEventListener('click', () => ipcRenderer.invoke(act === 'settings' ? 'account:settings' : 'win:action', act));
    bar.append(b);
  }
  const acc = document.createElement('button');
  acc.id = 'gc-acc';
  acc.addEventListener('click', (e) => { e.stopPropagation(); openMenu(); });
  bar.append(acc);
  document.body.append(bar);
  refresh();
}

// nombre y avatar de la cuenta abierta, leídos del panel de usuario de abajo a la izquierda
let lastProfile = '';
function readProfile() {
  const panel = document.querySelector('section[class*="panels_"]');
  if (!panel) return;
  const img = panel.querySelector('img[class*="avatar"], [class*="avatar_"] img, [class*="avatarWrapper_"] img');
  const nameEl = panel.querySelector('[class*="panelTitleContainer_"], [class*="nameTag_"] [class*="title_"], [class*="nameTag_"] > div');
  const name = (nameEl?.textContent || '').trim();
  const avatar = (img?.src || '').replace(/\?size=\d+/, '?size=80');
  const key = name + '|' + avatar;
  if (!name || key === lastProfile) return;
  lastProfile = key;
  ipcRenderer.invoke('accounts:profile', { name, avatar }).then(refresh);
}

window.addEventListener('DOMContentLoaded', mount);
const setIdle = () => document.documentElement.toggleAttribute('data-gc-idle', document.hidden || !document.hasFocus());
window.addEventListener('blur', setIdle);
window.addEventListener('focus', setIdle);
document.addEventListener('visibilitychange', setIdle);
document.addEventListener('click', (e) => { if (!e.target.closest('#gc-menu, #gc-acc')) closeMenu(); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); }, true);
// Discord reemplaza el body a veces: lo volvemos a montar si desaparece
let ticks = 0;
setInterval(() => {
  if (document.hidden) return;
  if (document.body && !document.getElementById('gc-bar')) mount();
  if (!lastProfile || ++ticks % 15 === 0) readProfile(); // cada 2 s hasta encontrarlo, después cada 30 s
}, 2000);
