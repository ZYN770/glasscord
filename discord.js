// Conexión a Discord con token de BOT: gateway (WebSocket) + API REST.
const WebSocket = require('ws');
const { EventEmitter } = require('events');

const API = 'https://discord.com/api/v10';
const GATEWAY = 'wss://gateway.discord.gg/?v=10&encoding=json';
// GUILDS | GUILD_MESSAGES | GUILD_MESSAGE_REACTIONS | GUILD_MESSAGE_TYPING | DIRECT_MESSAGES | DIRECT_MESSAGE_REACTIONS | MESSAGE_CONTENT
const INTENTS = (1 << 0) | (1 << 9) | (1 << 10) | (1 << 11) | (1 << 12) | (1 << 13) | (1 << 15);

const slimChannel = (c) => ({ id: c.id, name: c.name, type: c.type, parent_id: c.parent_id, position: c.position, topic: c.topic });

class DiscordClient extends EventEmitter {
  constructor() {
    super();
    this.token = null;
    this.ws = null;
    this.seq = null;
    this.hb = null;
    this.sessionId = null;
    this.resumeUrl = null;
    this.user = null;
    this.guilds = new Map();
    this.closedByUser = false;
  }

  async rest(method, path, body) {
    const res = await fetch(API + path, {
      method,
      headers: {
        Authorization: `Bot ${this.token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'DiscordBot (https://github.com, 0.1) Glasscord',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 429) {
      const j = await res.json();
      await new Promise((r) => setTimeout(r, (j.retry_after || 1) * 1000));
      return this.rest(method, path, body);
    }
    if (!res.ok) throw new Error(`Discord ${res.status}: ${await res.text()}`);
    return res.status === 204 ? null : res.json();
  }

  connect(token) {
    this.token = token.trim().replace(/^Bot\s+/i, '');
    this.closedByUser = false;
    this._open(GATEWAY, false);
  }

  disconnect() {
    this.closedByUser = true;
    clearInterval(this.hb);
    if (this.ws) this.ws.close(1000);
    this.ws = null;
    this.guilds.clear();
  }

  _open(url, resume) {
    const ws = new WebSocket(url);
    this.ws = ws;
    ws.on('message', (raw) => this._onPayload(JSON.parse(raw), resume));
    ws.on('close', (code) => {
      clearInterval(this.hb);
      if (this.closedByUser) return;
      if (code === 4004) return this.emit('error', 'Token inválido');
      if (code === 4014) return this.emit('error', 'Activá los intents "Message Content" en el Developer Portal');
      this.emit('status', 'reconnecting');
      const canResume = this.sessionId && ![4007, 4009].includes(code);
      setTimeout(() => this._open(canResume ? this.resumeUrl + '/?v=10&encoding=json' : GATEWAY, canResume), 2000);
    });
    ws.on('error', (e) => this.emit('status', 'error: ' + e.message));
  }

  _send(op, d) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ op, d }));
  }

  _onPayload({ op, d, s, t }, resume) {
    if (s) this.seq = s;
    switch (op) {
      case 10: // HELLO
        clearInterval(this.hb);
        this.hb = setInterval(() => this._send(1, this.seq), d.heartbeat_interval);
        if (resume) this._send(6, { token: this.token, session_id: this.sessionId, seq: this.seq });
        else
          this._send(2, {
            token: this.token,
            intents: INTENTS,
            properties: { os: process.platform, browser: 'glasscord', device: 'glasscord' },
          });
        break;
      case 1: this._send(1, this.seq); break;
      case 7: this.ws.close(4000); break; // reconnect
      case 9: this.sessionId = null; setTimeout(() => this.ws.close(4000), 1500); break;
      case 0: this._dispatch(t, d); break;
    }
  }

  _dispatch(t, d) {
    switch (t) {
      case 'READY':
        this.user = d.user;
        this.sessionId = d.session_id;
        this.resumeUrl = d.resume_gateway_url;
        this.emit('ready', d.user);
        break;
      case 'GUILD_CREATE':
        // solo lo que usamos: el objeto completo trae miembros, roles, emojis, stickers…
        this.guilds.set(d.id, { id: d.id, name: d.name, icon: d.icon, channels: (d.channels || []).map(slimChannel) });
        this.emit('guilds', this.guildList());
        break;
      case 'GUILD_DELETE':
        this.guilds.delete(d.id);
        this.emit('guilds', this.guildList());
        break;
      case 'CHANNEL_CREATE':
      case 'CHANNEL_UPDATE':
      case 'CHANNEL_DELETE': {
        const g = this.guilds.get(d.guild_id);
        if (!g) break;
        g.channels = g.channels.filter((c) => c.id !== d.id);
        if (t !== 'CHANNEL_DELETE') g.channels.push(slimChannel(d));
        this.emit('guilds', this.guildList());
        break;
      }
      case 'MESSAGE_CREATE':
      case 'MESSAGE_UPDATE':
      case 'MESSAGE_DELETE':
      case 'MESSAGE_REACTION_ADD':
      case 'MESSAGE_REACTION_REMOVE':
      case 'TYPING_START':
        this.emit('event', { t, d });
        break;
    }
  }

  guildList() {
    return [...this.guilds.values()].map((g) => ({
      id: g.id,
      name: g.name,
      icon: g.icon,
      channels: (g.channels || [])
        .filter((c) => [0, 2, 4, 5, 15].includes(c.type))
        .map((c) => ({ id: c.id, name: c.name, type: c.type, parent_id: c.parent_id, position: c.position, topic: c.topic }))
        .sort((a, b) => a.position - b.position),
    }));
  }

  messages(channelId, before) {
    return this.rest('GET', `/channels/${channelId}/messages?limit=50${before ? '&before=' + before : ''}`);
  }
  sendMessage(channelId, content, replyTo, nonce) {
    const body = { content };
    if (nonce) body.nonce = String(nonce).slice(0, 25);
    if (replyTo) body.message_reference = { message_id: replyTo };
    return this.rest('POST', `/channels/${channelId}/messages`, body);
  }
  openDM(userId) {
    return this.rest('POST', '/users/@me/channels', { recipient_id: userId });
  }
  fetchUser(userId) {
    return this.rest('GET', `/users/${userId}`);
  }
  // necesita "Server Members Intent" activado en el Developer Portal; si no, devuelve error
  members(guildId) {
    return this.rest('GET', `/guilds/${guildId}/members?limit=1000`);
  }
  typing(channelId) {
    return this.rest('POST', `/channels/${channelId}/typing`);
  }
  react(channelId, messageId, emoji) {
    return this.rest('PUT', `/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}/@me`);
  }
}

module.exports = { DiscordClient };
