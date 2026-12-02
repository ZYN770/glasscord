// Tema Glasscord para el Discord oficial (modo cuenta).
// No depende del compositor: pintamos nuestro propio fondo detrás de Discord, lo
// desenfocamos y volvemos translúcidos los paneles. Los menús y modales flotantes
// llevan backdrop-filter real porque están encima del contenido.
// Discord usa clases con hash (sidebar_a1b2c3), por eso los selectores son [class*="nombre_"].

const FONTS = {
  system: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI Variable", system-ui, sans-serif',
  rounded: '"SF Pro Rounded", ui-rounded, "Nunito", "Varela Round", system-ui, sans-serif',
  mono: '"SF Mono", ui-monospace, "JetBrains Mono", "Cascadia Code", monospace',
  serif: '"New York", ui-serif, "Iowan Old Style", Georgia, serif',
};

const rgb = (hex) => {
  const n = parseInt(String(hex || '#0a84ff').replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

function buildAccountCss(S, wallpaperData, systemDark = true) {
  const dark = S.theme === 'system' ? systemDark : S.theme !== 'light';
  const [ar, ag, ab] = rgb(S.accent);
  const glass = dark ? '22 22 28' : '250 250 252';
  const a = Math.max(0, Math.min(0.95, S.glassAlpha / 100));
  const speed = Math.max(0.2, S.speed || 1);
  const spring = `cubic-bezier(.34, ${(1 + (S.bounce ?? 6) * 0.1).toFixed(2)}, .64, 1)`;
  const d2 = S.motion ? `${Math.round(320 / speed)}ms` : '0ms';
  const d3 = S.motion ? `${Math.round(520 / speed)}ms` : '0ms';
  const rim = (S.rim ?? 18) / 100;
  const R = `${S.radius ?? 18}px`;
  const panel = (k) => `rgb(${glass} / ${(a * k).toFixed(3)})`;

  // capa de fondo
  let wallpaper;
  if (S.wallpaper === 'none') wallpaper = 'background: transparent;';
  else if (S.wallpaper === 'image' && wallpaperData) wallpaper = `background: url("${wallpaperData}") center / cover no-repeat;`;
  else wallpaper = `background:
      radial-gradient(40vmax 40vmax at 15% 10%, rgb(${ar} ${ag} ${ab} / .9), transparent 70%),
      radial-gradient(45vmax 45vmax at 90% 95%, ${S.blob2 || '#bf5af2'}, transparent 70%),
      radial-gradient(30vmax 30vmax at 55% 50%, ${S.blob3 || '#ff375f'}aa, transparent 70%),
      radial-gradient(28vmax 28vmax at 20% 90%, ${S.blob4 || '#30d158'}88, transparent 70%),
      ${dark ? '#0b0b10' : '#e9ebf2'};
    ${S.motion && S.animateBg && !S.lite ? `animation: gc-drift ${Math.round(30 / speed)}s steps(${Math.round(240 / speed)}) infinite alternate;` : ''}`;

  return `
/* ───── Glasscord: fondo ───── */
html, body, #app-mount, [class*="appMount_"], [class*="app_"], [class*="bg_"], [class*="layers_"], [class*="layer_"]:not([class*="layerContainer"]) {
  background: transparent !important;
}
body::before {
  content: ""; position: fixed; inset: ${S.wallpaper === 'none' ? '0' : S.wallpaper === 'image' ? '-60px' : '-6%'}; z-index: -1; pointer-events: none;
  ${wallpaper}
  filter: ${S.wallpaper === 'image' ? `blur(${S.blur}px) saturate(${S.saturate}%)` : 'none'};
}
@keyframes gc-drift { 0% { transform: translate(-5%, -4%) scale(1.04); } 100% { transform: translate(5%, 4%) scale(1.1); } }
html[data-gc-idle] body::before { animation-play-state: paused !important; }

/* ───── Variables de Discord → vidrio ───── */
:root, .theme-dark, .theme-light, .theme-darker, .theme-midnight, .visual-refresh {
  --background-primary: ${panel(0.55)} !important;
  --background-secondary: ${panel(0.75)} !important;
  --background-secondary-alt: ${panel(0.9)} !important;
  --background-tertiary: ${panel(1)} !important;
  --background-base-lowest: ${panel(1)} !important;
  --background-base-lower: ${panel(0.75)} !important;
  --background-base-low: ${panel(0.6)} !important;
  --background-surface-high: ${panel(0.85)} !important;
  --background-surface-higher: ${panel(0.95)} !important;
  --background-surface-highest: ${panel(1.05)} !important;
  --bg-base-primary: ${panel(0.55)} !important;
  --bg-base-secondary: ${panel(0.75)} !important;
  --bg-base-tertiary: ${panel(1)} !important;
  --chat-background-default: transparent !important;
  --background-floating: rgb(${glass} / ${Math.min(0.9, a + 0.35).toFixed(2)}) !important;
  --background-nested-floating: rgb(${glass} / ${Math.min(0.9, a + 0.3).toFixed(2)}) !important;
  --background-mobile-primary: transparent !important;
  --channeltextarea-background: rgb(${glass} / ${Math.min(0.85, a + 0.15).toFixed(2)}) !important;
  --modal-background: rgb(${glass} / ${Math.min(0.92, a + 0.4).toFixed(2)}) !important;
  --modal-footer-background: transparent !important;
  --background-modifier-hover: rgb(${dark ? '255 255 255' : '0 0 0'} / .06) !important;
  --background-modifier-selected: rgb(${ar} ${ag} ${ab} / .22) !important;
  --background-modifier-active: rgb(${dark ? '255 255 255' : '0 0 0'} / .1) !important;
  --brand-500: rgb(${ar} ${ag} ${ab}) !important;
  --brand-560: rgb(${ar} ${ag} ${ab}) !important;
  --brand-experiment: rgb(${ar} ${ag} ${ab}) !important;
  --brand-experiment-560: rgb(${ar} ${ag} ${ab}) !important;
  --control-brand-foreground: rgb(${ar} ${ag} ${ab}) !important;
  --text-link: rgb(${ar} ${ag} ${ab}) !important;
  --font-primary: ${FONTS[S.font] || FONTS.system} !important;
  --font-display: ${FONTS[S.font] || FONTS.system} !important;
  --radius-md: ${Math.round((S.radius ?? 18) * 0.6)}px !important;
}

/* ───── Paneles ───── */
nav[class*="guilds_"], [class*="sidebar_"], [class*="sidebarList_"], [class*="chat_"], [class*="members_"], [class*="membersWrap_"],
[class*="container_"][class*="themed_"], [class*="content_"][class*="chat"], [class*="panels_"], [class*="privateChannels_"] {
  background-color: transparent;
}
[class*="sidebar_"] { background: ${panel(0.6)} !important; box-shadow: inset 0 1px 0 rgb(255 255 255 / ${rim}); }
nav[class*="guilds_"] { background: ${panel(0.7)} !important; }
[class*="chatContent_"], [class*="chat_"] > [class*="content_"] { background: ${panel(0.45)} !important; }
[class*="membersWrap_"], [class*="members_"] { background: ${panel(0.55)} !important; }
[class*="panels_"] { background: ${panel(0.9)} !important; border-radius: ${R} ${R} 0 0; box-shadow: inset 0 1px 0 rgb(255 255 255 / ${rim}); }
[class*="channelTextArea_"] [class*="scrollableContainer_"], [class*="channelTextArea_"] > [class*="inner_"] {
  border-radius: ${R} !important; box-shadow: inset 0 0 0 1px rgb(255 255 255 / ${rim * 0.6});
  transition: box-shadow ${d2} ease;
}
[class*="channelTextArea_"]:focus-within [class*="scrollableContainer_"] { box-shadow: 0 0 0 3px rgb(${ar} ${ag} ${ab} / .35); }
[class*="title_"][class*="container_"], section[class*="title_"] { background: transparent !important; box-shadow: 0 1px 0 rgb(255 255 255 / .06) !important; }

/* ───── Flotantes: vidrio real con backdrop-filter ───── */
[class*="menu_"], [class*="popout_"], [class*="userPopout"], [class*="tooltip_"], [class*="autocomplete_"],
[class*="contextMenu"], [role="menu"], [class*="emojiPicker"], [class*="expressionPicker"], [class*="contentWrapper_"][class*="picker"],
[class*="quickswitcher_"], [class*="searchResultsWrap_"] {
  background-color: var(--background-floating) !important;
  backdrop-filter: ${S.lite ? 'none' : `blur(${Math.max(16, S.blur)}px) saturate(${S.saturate}%)`} !important;
  border-radius: ${R} !important;
  box-shadow: 0 24px 60px -18px rgb(0 0 0 / .55), inset 0 1px 0 rgb(255 255 255 / ${rim}), inset 0 0 0 1px rgb(255 255 255 / ${(rim * 0.45).toFixed(2)}) !important;
}
/* modales: vidrio sin backdrop-filter (cada blur a pantalla completa gasta mucha memoria de GPU) */
[role="dialog"] > div[class*="root_"]:not(:has(img, video)), [class*="modal_"]:not(:has(img, video)) {
  background-color: var(--modal-background) !important;
  border-radius: ${R} !important;
  box-shadow: 0 24px 60px -18px rgb(0 0 0 / .55), inset 0 1px 0 rgb(255 255 255 / ${rim}) !important;
}
[class*="backdrop_"] { background: rgb(0 0 0 / .6) !important; }

/* ───── Animaciones ───── */
[class*="menu_"], [role="menu"], [class*="popout_"], [class*="userPopout"] { animation: gc-pop ${d3} ${spring} both; transform-origin: top left; }
[role="dialog"] > div[class*="root_"]:not(:has(img, video)), [class*="quickswitcher_"] { animation: gc-sheet ${d3} ${spring} both; }
[class*="tooltip_"] { animation: gc-fade ${d2} ease both; }
@keyframes gc-pop { from { opacity: 0; transform: scale(.92) translateY(-6px); } }
@keyframes gc-sheet { from { opacity: 0; transform: translateY(24px); } }
@keyframes gc-fade { from { opacity: 0; transform: translateY(4px); } }

[class*="wrapper_"][data-list-item-id^="guildsnav"] svg, [class*="blobContainer_"] { transition: transform ${d2} ${spring} !important; }
[class*="blobContainer_"]:hover { transform: translateY(-1px) scale(1.04); }
[class*="blobContainer_"]:active { transform: scale(.92); }
[class*="link_"][data-list-item-id^="channels"], [class*="channel_"] > div { transition: background-color ${d2} ease, transform ${d2} ${spring} !important; }
[class*="channel_"]:active > div { transform: scale(.98); }
li[class*="messageListItem_"]:nth-last-child(-n+3) { animation: gc-msg ${d3} ${spring} both; }
@keyframes gc-msg { from { opacity: 0; transform: translateY(10px); } }
[class*="message_"] { transition: background-color ${d2} ease !important; }
[class*="reaction_"] { transition: transform ${d2} ${spring}, background-color ${d2} !important; }
[class*="reaction_"]:hover { transform: scale(1.08); }
[class*="reaction_"]:active { transform: scale(.9); }
button[class*="button_"] { transition: transform ${d2} ${spring}, filter ${d2}, background-color ${d2} !important; }
button[class*="button_"]:active { transform: scale(.96); }
[class*="avatar_"] img, img[class*="avatar"] { transition: transform ${d2} ${spring}; }
[class*="avatar_"]:hover img { transform: scale(1.06); }
[class*="unread_"], [class*="pill_"] span { transition: height ${d2} ${spring}, transform ${d2} ${spring} !important; }

/* barra de scroll fina */
::-webkit-scrollbar { width: 10px !important; height: 10px !important; }
::-webkit-scrollbar-thumb { background: rgb(${dark ? '255 255 255' : '0 0 0'} / .2) !important; border-radius: 10px !important; border: 3px solid transparent !important; background-clip: padding-box !important; }
::-webkit-scrollbar-track, [class*="scrollerBase_"]::-webkit-scrollbar-track { background: transparent !important; }

/* barra superior arrastrable (ventana sin marco) */
[class*="bar_"][class*="base_"], div[class^="bar_"] { -webkit-app-region: drag; }
[class*="bar_"] button, [class*="bar_"] [role="button"], [class*="bar_"] a, [class*="bar_"] input { -webkit-app-region: no-drag; }

${S.motion ? '' : '*, *::before, *::after { animation: none !important; transition: none !important; }'}

/* ───── CSS propio ───── */
${S.customCss || ''}
`;
}

module.exports = { buildAccountCss };
