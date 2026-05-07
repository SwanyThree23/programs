const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sqlite3 = require('sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { WebSocketServer } = require('ws');
const path = require('path');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// simple request logger for debugging
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.url);
  next();
});

const DB_PATH = path.join(__dirname, 'data.db');
const db = new sqlite3.Database(DB_PATH);

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

function jsonResponse(res, status, obj) {
  res.status(status).json(obj);
}

function signJWT(payload, expiresInSeconds = 3600) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: expiresInSeconds });
}

// WebSocket server and simple room map
const wss = new WebSocketServer({ noServer: true });
const wsClientsByRoom = new Map();

function broadcastToRoom(roomId, message) {
  const clients = wsClientsByRoom.get(roomId);
  if (!clients) return;
  for (const ws of clients) {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message));
  }
}

app.get('/ping', (req, res) => {
  console.log('ping received');
  res.send('pong');
});

app.post('/api/auth/register', (req, res) => {
  const { username, password } = req.body || {};
  console.log('auth/register called', { username: username && username.substring(0, 32) });
  if (!username || !password) return jsonResponse(res, 400, { success: false, error: 'username & password required' });
  const id = 'user_' + Date.now();
  const hashed = bcrypt.hashSync(password, 8);
  db.run('INSERT INTO users (id, username, password) VALUES (?, ?, ?)', [id, username, hashed], function (err) {
    if (err) return jsonResponse(res, 400, { success: false, error: err.message });
    db.get('SELECT id, username, avatar, followers, subscribers, balance, monthlyRevenue, tier, verified FROM users WHERE id = ?', [id], (e, user) => {
      const token = signJWT({ sub: id });
      jsonResponse(res, 200, { success: true, user, token });
    });
  });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  console.log('auth/login called', { username: username && username.substring(0, 32) });
  if (!username) return jsonResponse(res, 400, { success: false, error: 'username required' });
  db.get('SELECT * FROM users WHERE username = ?', [username], (err, row) => {
    if (err) return jsonResponse(res, 500, { success: false, error: err.message });
    if (!row) {
      // create demo user if not found
      const id = 'user_' + Date.now();
      const user = { id, username, avatar: '🎭', followers: 12340, subscribers: 856, balance: 1250.75, monthlyRevenue: 3420.5, tier: 'pro', verified: 1 };
      db.run('INSERT OR REPLACE INTO users (id, username, avatar, followers, subscribers, balance, monthlyRevenue, tier, verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [user.id, user.username, user.avatar, user.followers, user.subscribers, user.balance, user.monthlyRevenue, user.tier, user.verified], () => {
        const token = signJWT({ sub: user.id });
        return jsonResponse(res, 200, { success: true, user, token });
      });
    } else {
      // if password exists validate, otherwise allow login for demo
      if (row.password) {
        if (!password || !bcrypt.compareSync(password, row.password)) return jsonResponse(res, 401, { success: false, error: 'invalid credentials' });
      }
      const user = { id: row.id, username: row.username, avatar: row.avatar, followers: row.followers, subscribers: row.subscribers, balance: row.balance, monthlyRevenue: row.monthlyRevenue, tier: row.tier, verified: row.verified };
      const token = signJWT({ sub: user.id });
      return jsonResponse(res, 200, { success: true, user, token });
    }
  });
});

app.post('/api/stream/vdo', (req, res) => {
  const { viewerId, quality, bitrate } = req.body || {};
  console.log('stream/vdo', { viewerId, quality, bitrate });
  const roomId = 'seewhy_' + Math.random().toString(36).substr(2, 9);
  db.run('INSERT INTO rooms (id, type, owner, config, created_at) VALUES (?, ?, ?, ?, ?)', [roomId, 'vdo', viewerId, JSON.stringify({ quality, bitrate }), Date.now()], () => { });
  const ev = { type: 'vdo_room_created', roomId, viewerId, ts: Date.now() };
  db.run('INSERT INTO events (type, payload, created_at) VALUES (?, ?, ?)', [ev.type, JSON.stringify(ev), Date.now()], () => { });
  broadcastToRoom('lobby', ev);
  return jsonResponse(res, 200, { success: true, roomId, hostUrl: `https://vdo.ninja/?push=${roomId}&view=${viewerId}`, guestUrl: `https://vdo.ninja/?view=${roomId}&scene`, embedUrl: `https://vdo.ninja/?scene&room=${roomId}&grid`, config: { quality: quality || 'auto', codec: 'vp9', bitrate: bitrate || 2500 } });
});

app.post('/api/stream/obs', (req, res) => {
  console.log('stream/obs called');
  return jsonResponse(res, 200, { success: true, streamKey: 'live_' + Date.now(), rtmpUrl: 'rtmp://stream.seewhy.app/live' });
});

app.post('/api/prism/init', (req, res) => {
  const { userId } = req.body || {};
  console.log('prism/init', { userId });
  return jsonResponse(res, 200, { success: true, prismId: 'prism_' + (userId || 'unknown'), effects: ['beauty', 'ar_mask', 'background'] });
});

app.post('/api/audio/create', (req, res) => {
  const roomId = 'audio_' + Date.now();
  console.log('audio/create ->', { roomId });
  const ev = { type: 'audio_room_created', roomId, ts: Date.now() };
  db.run('INSERT INTO events (type, payload, created_at) VALUES (?, ?, ?)', [ev.type, JSON.stringify(ev), Date.now()], () => { });
  broadcastToRoom('lobby', ev);
  return jsonResponse(res, 200, { success: true, roomId, maxListeners: 10000, maxSpeakers: 20 });
});

app.post('/api/share', (req, res) => {
  const { contentId, platform } = req.body || {};
  console.log('share', { platform, contentId });
  const ev = { type: 'shared', platform, contentId, ts: Date.now() };
  db.run('INSERT INTO events (type, payload, created_at) VALUES (?, ?, ?)', [ev.type, JSON.stringify(ev), Date.now()], () => { });
  broadcastToRoom('lobby', ev);
  return jsonResponse(res, 200, { success: true, shareUrl: `https://${platform}.com/shared/${contentId}` });
});

// ─── STAGE: per-guest destination streaming ──────────────────────────────────
const stageGuests = new Map([
  [1, { id: 1, name: "SwanyThree",   role: "HOST",  muted: false, camOff: false, viewers: 247, destinations: { youtube: true,  twitch: true,  rtmp: false } }],
  [2, { id: 2, name: "CaliBones_23", role: "GUEST", muted: false, camOff: false, viewers: 89,  destinations: { youtube: true,  twitch: false, rtmp: false } }],
  [3, { id: 3, name: "DominoKing",   role: "GUEST", muted: true,  camOff: false, viewers: 134, destinations: { youtube: false, twitch: true,  rtmp: true  } }],
]);

app.get('/api/stage/guests', (req, res) => {
  jsonResponse(res, 200, { success: true, guests: Array.from(stageGuests.values()) });
});

app.patch('/api/stage/guests/:id/destination', (req, res) => {
  const id = Number(req.params.id);
  const { platform } = req.body || {};
  const g = stageGuests.get(id);
  if (!g) return jsonResponse(res, 404, { success: false, error: 'guest not found' });
  if (!(platform in g.destinations)) return jsonResponse(res, 400, { success: false, error: 'unknown platform' });
  g.destinations[platform] = !g.destinations[platform];
  broadcastToRoom('lobby', { type: 'stage_destination_changed', guestId: id, platform, enabled: g.destinations[platform], ts: Date.now() });
  jsonResponse(res, 200, { success: true, guest: g });
});

app.patch('/api/stage/guests/:id', (req, res) => {
  const id = Number(req.params.id);
  const g = stageGuests.get(id);
  if (!g) return jsonResponse(res, 404, { success: false, error: 'guest not found' });
  const { muted, camOff } = req.body || {};
  if (typeof muted  === 'boolean') g.muted  = muted;
  if (typeof camOff === 'boolean') g.camOff = camOff;
  broadcastToRoom('lobby', { type: 'stage_guest_updated', guest: g, ts: Date.now() });
  jsonResponse(res, 200, { success: true, guest: g });
});

// ─── PK BATTLE state ─────────────────────────────────────────────────────────
const pkState = {
  active: false,
  startedAt: null,
  durationMs: 180000,
  streamerA: { name: "SwanyThree",   score: 0, viewers: 1247, color: "#EF4444" },
  streamerB: { name: "CaliBones_23", score: 0, viewers: 982,  color: "#38BDF8" },
  gifts: [],
  winner: null,
};

function pkSnapshot() {
  const remainingMs = pkState.active && pkState.startedAt
    ? Math.max(0, pkState.durationMs - (Date.now() - pkState.startedAt))
    : pkState.durationMs;
  return { ...pkState, remainingMs };
}

app.get('/api/pk/state', (req, res) => {
  jsonResponse(res, 200, { success: true, state: pkSnapshot() });
});

app.post('/api/pk/start', (req, res) => {
  const { nameA, nameB } = req.body || {};
  if (nameA) pkState.streamerA.name = nameA;
  if (nameB) pkState.streamerB.name = nameB;
  pkState.active = true;
  pkState.startedAt = Date.now();
  pkState.streamerA.score = 0;
  pkState.streamerB.score = 0;
  pkState.gifts = [];
  pkState.winner = null;
  broadcastToRoom('lobby', { type: 'pk_started', state: pkSnapshot(), ts: Date.now() });
  jsonResponse(res, 200, { success: true, state: pkSnapshot() });
});

app.post('/api/pk/end', (req, res) => {
  pkState.active = false;
  if (pkState.streamerA.score > pkState.streamerB.score) pkState.winner = 'A';
  else if (pkState.streamerB.score > pkState.streamerA.score) pkState.winner = 'B';
  else pkState.winner = 'DRAW';
  broadcastToRoom('lobby', { type: 'pk_ended', state: pkSnapshot(), ts: Date.now() });
  jsonResponse(res, 200, { success: true, state: pkSnapshot() });
});

app.post('/api/pk/gift', (req, res) => {
  const { side, gift } = req.body || {};
  if (!pkState.active) return jsonResponse(res, 409, { success: false, error: 'no battle active' });
  if (!['A', 'B'].includes(side)) return jsonResponse(res, 400, { success: false, error: 'side must be A or B' });
  if (!gift || typeof gift.value !== 'number') return jsonResponse(res, 400, { success: false, error: 'gift.value required' });
  const target = side === 'A' ? pkState.streamerA : pkState.streamerB;
  target.score += gift.value;
  const event = { id: Date.now() + Math.random(), side, gift, ts: Date.now() };
  pkState.gifts.push(event);
  if (pkState.gifts.length > 50) pkState.gifts.shift();
  broadcastToRoom('lobby', { type: 'pk_gift', event, scores: { A: pkState.streamerA.score, B: pkState.streamerB.score }, ts: Date.now() });
  jsonResponse(res, 200, { success: true, event, state: pkSnapshot() });
});

// ─── WEBHOOKS health ─────────────────────────────────────────────────────────
const webhookStatuses = [
  { id: 'stripe', name: 'Stripe Payments', code: 200, lastDeliveryAt: Date.now() - 14000 },
  { id: 'ghl',    name: 'GoHighLevel CRM', code: 200, lastDeliveryAt: Date.now() - 53000 },
  { id: 'n8n',    name: 'n8n Automation',  code: 200, lastDeliveryAt: Date.now() - 8000  },
  { id: 'lk',     name: 'LiveKit Events',  code: 200, lastDeliveryAt: Date.now() - 22000 },
];

app.get('/api/webhooks/status', (req, res) => {
  // simulate occasional 5xx for realism
  const hooks = webhookStatuses.map(h => ({
    ...h,
    code: Math.random() > 0.97 ? 502 : 200,
    lastDeliveryAt: Date.now() - Math.floor(Math.random() * 60000),
  }));
  jsonResponse(res, 200, { success: true, hooks });
});

// attach raw server for WebSocket upgrade
const server = require('http').createServer(app);

server.on('upgrade', (request, socket, head) => {
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request);
  });
});

wss.on('connection', (ws, req) => {
  ws.on('message', (msg) => {
    try {
      const data = JSON.parse(msg.toString());
      if (data.type === 'join') {
        const room = data.room || 'lobby';
        if (!wsClientsByRoom.has(room)) wsClientsByRoom.set(room, new Set());
        wsClientsByRoom.get(room).add(ws);
        ws.room = room;
        ws.send(JSON.stringify({ type: 'joined', room }));
      } else if (data.type === 'signal') {
        const room = ws.room || 'lobby';
        broadcastToRoom(room, { type: 'signal', from: data.from, payload: data.payload });
      }
    } catch (e) {
      console.error('ws message parse error', e);
    }
  });
  ws.on('close', () => { if (ws.room && wsClientsByRoom.has(ws.room)) wsClientsByRoom.get(ws.room).delete(ws); });
});

const PORT = process.env.PORT || 4001;
server.listen(PORT, () => {
  console.log(`SeeWhy full backend running on http://localhost:${PORT}`);
  // periodic heartbeat for external verification
  setInterval(() => console.log(new Date().toISOString(), 'heartbeat: server running'), 10000);
});
