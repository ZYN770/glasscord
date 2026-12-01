# Glasscord

Cliente de escritorio para Discord con vidrio esmerilado, blur, transparencias y animaciones con estética Apple. Está hecho con Electron.

## Arrancar

```bash
npm install
npm start
```

Para generar el instalador (dmg, exe o AppImage):

```bash
npm run dist
```

## Conectarlo a Discord

Glasscord se conecta con un **token de bot** usando la API oficial (gateway + REST), así tu cuenta no corre riesgo de ban.

1. Entrá a https://discord.com/developers/applications y creá una app.
2. En **Bot**: tocá *Reset Token*, copialo y activá **Message Content Intent**.
3. En **OAuth2 → URL Generator**: marcá `bot` con los permisos *View Channels*, *Send Messages*, *Read Message History* y *Add Reactions*. Abrí la URL e invitalo a tu server.
4. Pegá el token en Glasscord. Si marcás "Recordar", se guarda cifrado con el llavero del sistema (`safeStorage`).

¿No tenés token? Tocá **Probar el modo demo**.

## Qué trae

- Blur nativo: vibrancy en macOS y acrylic en Windows 11. En Linux la ventana es transparente y el blur lo hace el CSS.
- Fondo aurora animado, o una imagen tuya, o el escritorio.
- Reflejo especular que sigue al mouse y tilt 3D opcional en los paneles.
- Animaciones con spring en todo: mensajes, reacciones, paneles, toggles, controles segmentados, toasts y hojas.
- Ajustes en vivo: 6 presets, tema claro/oscuro/sistema, color de acento, blur, opacidad, saturación, bordes, separación, brillo del borde, fuente, tamaño, modo compacto, velocidad y rebote de las animaciones.
- CSS propio, y exportar o importar temas en `.json`.
- Chat: markdown (negrita, cursiva, código, spoilers, citas, menciones, emojis custom), imágenes con visor, embeds, respuestas, reacciones en vivo, "escribiendo…", no leídos y menciones con badge, notificaciones, scroll infinito hacia atrás.
- Mensajes directos: tocá un avatar o usá **Nuevo mensaje** para escribirle a alguien por privado. Los DMs que le manden al bot aparecen en Inicio, con badge y notificación. Ojo: el mensaje lo envía tu bot, y la persona tiene que estar en un server donde esté el bot. Para buscar entre todos los miembros activá **Server Members Intent** en el Developer Portal. La lista de amigos de Discord no está disponible para bots.
- Atajos: `Ctrl/⌘+K` paleta, `Ctrl/⌘+,` ajustes, `Alt+↑/↓` cambiar de canal, `Esc` cerrar.

## Estructura

| Archivo | Qué hace |
|---|---|
| `main.js` | ventana con blur nativo, IPC y token cifrado |
| `preload.js` | puente seguro `window.glass` |
| `discord.js` | cliente del gateway y REST de Discord (bot) |
| `renderer/index.html` | layout |
| `renderer/styles.css` | todo el vidrio y las animaciones (variables CSS) |
| `renderer/app.js` | lógica de la interfaz y los ajustes |
| `renderer/demo.js` | backend falso para el modo demo |

Podés probar la interfaz en el navegador abriendo `renderer/index.html?demo`.
