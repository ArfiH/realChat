require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Pusher = require('pusher');

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors({ origin: 'http://localhost:4200' }));
app.use(express.json());

let pusher = null;
if (process.env.PUSHER_APP_ID && process.env.PUSHER_KEY && process.env.PUSHER_SECRET && process.env.PUSHER_CLUSTER) {
  pusher = new Pusher({
    appId: process.env.PUSHER_APP_ID,
    key: process.env.PUSHER_KEY,
    secret: process.env.PUSHER_SECRET,
    cluster: process.env.PUSHER_CLUSTER,
    useTLS: true
  });
  console.log('Pusher configured. Real-time messages enabled.');
} else {
  console.warn('Pusher not configured. Set PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER in .env for real-time chat.');
}

const messagesStore = [];
const MAX_MESSAGES = 500;

app.get('/api/messages', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 100, MAX_MESSAGES);
  const from = Math.max(0, messagesStore.length - limit);
  res.json(messagesStore.slice(from));
});

app.post('/api/messages', (req, res) => {
  const { username, message } = req.body || {};
  const user = (username && String(username).trim()) || 'Anonymous';
  const text = (message && String(message).trim()) || '';

  if (!text) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const data = { username: user, message: text, createdAt: new Date().toISOString() };
  messagesStore.push(data);
  if (messagesStore.length > MAX_MESSAGES) {
    messagesStore.shift();
  }

  if (pusher) {
    pusher.trigger('chat', 'message', data).catch((err) => {
      console.error('Pusher trigger error:', err);
    });
  }

  res.status(201).json(data);
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'Backend is running' });
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
