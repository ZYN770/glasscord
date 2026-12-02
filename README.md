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

## Modo cuenta (tu Discord de siempre, con vidrio)

En la pantalla de inicio tocá **Entrar con mi cuenta de Discord**. Se abre el Discord oficial (discord.com) dentro de Glasscord con el tema aplicado: vidrio, fondo aurora o imagen, animaciones con spring, tu color de acento y tu fuente.

- Iniciás sesión en la página de Discord: Glasscord nunca ve tu contraseña ni tu token.
- Los ajustes se abren con el botón ✦ (al lado de los semáforos) o con **Ctrl+Shift+G**, y se aplican en vivo.
- La próxima vez que abras Glasscord arranca directo en modo cuenta. Para volver: Ajustes → Avanzado → *Volver al modo bot*.
- Llamadas de voz y video, notificaciones y todo lo demás funcionan igual que en discord.com.

### Varias cuentas y el bot

Tocá el **avatar** que está al lado de los semáforos y se abre el selector de cuentas:

- **Cambiar de cuenta** con un clic, o con **Ctrl+Shift+1…9**.
- **Agregar otra cuenta**: abre el login de Discord en una sesión aparte; cada cuenta queda logueada por separado.
- **Modo bot** (Ctrl+Shift+0) para pasar a tu bot; desde el bot volvés a tu cuenta con el botón **⇄**.
- Pasá el mouse sobre una cuenta y tocá **✕** para quitarla (cierra su sesión en Glasscord).
- En la pantalla de inicio también aparecen tus cuentas como chips para entrar directo.

> Igual que Vesktop o BetterDiscord, esto es un cliente modificado: técnicamente va contra los términos de Discord, aunque en la práctica no banean por temas. Glasscord no automatiza nada de tu cuenta.

### ¿Por qué acá sí funciona el vidrio?

El CSS no puede desenfocar lo que hay **detrás** de la ventana (tu escritorio); eso solo lo hace el compositor. Por eso los temas "transparentes" de Vesktop casi nunca andan en Linux. Glasscord pinta su propio fondo detrás de Discord (aurora o tu imagen), lo desenfoca y vuelve translúcidos los paneles, así que funciona en cualquier sistema.

Si querés ver el escritorio de verdad detrás (fondo **Escritorio** en Ajustes → Vidrio), activá el blur en tu compositor:

- **Hyprland**: `decoration { blur { enabled = true } }`, que ya desenfoca las ventanas transparentes. Si querés solo esta: `windowrulev2 = opacity 0.99 0.99, class:^(glasscord)$`
- **KDE Plasma**: instalá el script de KWin *Force Blur* y agregá la clase `glasscord`.
- **GNOME**: necesita la extensión *Blur my Shell* (opción "Applications").

## Conectarlo a Discord (modo bot)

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

## Rendimiento

- La aurora se dibuja en un canvas chiquito, estirado a toda la ventana, a 8 fps. Los paneles no usan `backdrop-filter` porque el fondo ya viene desenfocado, y el look queda igual.
- Sin foco, o con la ventana minimizada, se pausan todas las animaciones decorativas.
- **Modo ahorro** (Ajustes → Movimiento): apaga el fondo animado, los reflejos y el blur de los menús.
- **Blur real en paneles** (Ajustes → Vidrio): vuelve al `backdrop-filter` de verdad, si tenés GPU de sobra.
- En Linux Glasscord intenta usar la GPU y Wayland nativo. Si ves la ventana negra o con glitches:

```bash
GLASSCORD_NO_GPU=1 electron .
```

## Estructura

| Archivo | Qué hace |
|---|---|
| `main.js` | ventanas con blur nativo, modo cuenta, IPC y token cifrado |
| `account-theme.js` | genera el tema de vidrio para el Discord oficial |
| `account-preload.js` | botones de ventana del modo cuenta |
| `preload.js` | puente seguro `window.glass` |
| `discord.js` | cliente del gateway y REST de Discord (bot) |
| `renderer/index.html` | layout |
| `renderer/styles.css` | todo el vidrio y las animaciones (variables CSS) |
| `renderer/app.js` | lógica de la interfaz y los ajustes |
| `renderer/demo.js` | backend falso para el modo demo |

Podés probar la interfaz en el navegador abriendo `renderer/index.html?demo`.
