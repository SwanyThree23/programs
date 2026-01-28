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
