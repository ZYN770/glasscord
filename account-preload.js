// Preload de la ventana "modo cuenta" (discord.com).
// Solo agrega los botones de ventana estilo macOS y el atajo de ajustes.
// No lee nada de la página ni toca tu sesión.
const { ipcRenderer } = require('electron');

const css = `
#gc-lights { position: fixed; top: 9px; left: 12px; z-index: 2147483647; display: flex; gap: 8px; -webkit-app-region: no-drag; }
#gc-lights button { width: 13px; height: 13px; border-radius: 50%; border: 0; padding: 0; cursor: pointer; position: relative;
  box-shadow: inset 0 0 0 .5px rgba(0,0,0,.25); transition: transform .25s cubic-bezier(.34,1.56,.64,1), filter .2s; }
#gc-lights button:hover { transform: scale(1.18); }
#gc-lights button:active { filter: brightness(.8); }
#gc-lights .c { background: #ff5f57; } #gc-lights .m { background: #febc2e; } #gc-lights .x { background: #28c840; }
#gc-lights .g { background: linear-gradient(135deg, #0a84ff, #bf5af2, #ff375f); }
#gc-lights button::after { position: absolute; inset: 0; display: grid; place-items: center; font: 700 9px/1 system-ui; color: rgba(0,0,0,.55); opacity: 0; transition: opacity .15s; }
#gc-lights:hover button::after { opacity: 1; }
#gc-lights .c::after { content: "×"; } #gc-lights .m::after { content: "–"; } #gc-lights .x::after { content: "+"; } #gc-lights .g::after { content: "✦"; color: #fff; }
`;

function mount() {
  if (document.getElementById('gc-lights')) return;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
  const box = document.createElement('div');
  box.id = 'gc-lights';
  for (const [cls, act, title] of [['c', 'close', 'Cerrar'], ['m', 'min', 'Minimizar'], ['x', 'max', 'Maximizar'], ['g', 'settings', 'Ajustes de Glasscord (Ctrl+Shift+G)']]) {
    const b = document.createElement('button');
    b.className = cls;
    b.title = title;
    b.addEventListener('click', () => ipcRenderer.invoke(act === 'settings' ? 'account:settings' : 'win:action', act));
    box.append(b);
  }
  document.body.append(box);
}

if (process.platform !== 'darwin') {
  window.addEventListener('DOMContentLoaded', mount);
  // Discord reemplaza el body a veces: lo volvemos a montar si desaparece
  setInterval(() => document.body && !document.getElementById('gc-lights') && mount(), 2000);
}
