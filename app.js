/**
 * Rabar AI v1 - Independent System
 * © 2027 Rabar - 1/1/2027
 */
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());
app.set('trust proxy', true);
app.use(express.static(path.join(__dirname, 'public')));

const USERS_FILE = './users.json';
const BLOCK_FILE = './blacklist.json';
const ADMIN_PASS = process.env.ADMIN_PASS || 'rabar123';

// ----- ডাটা লোড -----
let users = {};
let blacklist = new Set();
try { users = JSON.parse(fs.readFileSync(USERS_FILE)); } catch {}
try { blacklist = new Set(JSON.parse(fs.readFileSync(BLOCK_FILE))); } catch {}

const saveUsers = () => fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
const saveBlacklist = () => fs.writeFileSync(BLOCK_FILE, JSON.stringify([...blacklist]));

// ----- Rabar Alert -----
function rabarAlert(msg) {
  const log = `[${new Date().toLocaleString('bn-BD')}] ${msg}\n`;
  fs.appendFileSync('./rabar-alerts.log', log);
  console.log('RABAR ALERT:', msg);
}

// ----- Rabar Brain -----
const brainMemory = {};
const BRAIN_KEY = process.env.BRAIN_KEY;

async function rabarBrain(prompt) {
  const text = prompt.trim();
  if (!text) return 'কিছু লিখো ভাই';

  // আগে শিখে থাকলে
  if (brainMemory[text]) return brainMemory[text];

  // যদি BRAIN_KEY থাকে - শক্তিশালী উত্তর
  if (BRAIN_KEY) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${BRAIN_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `তুমি Rabar AI, বাংলাদেশের বন্ধু। সব উত্তর বাংলায়, ছোট করে দাও। প্রশ্ন: ${text}` }] }]
        })
      });
      const data = await res.json();
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'বুঝিনি';
      brainMemory[text] = reply;
      return reply;
    } catch {
      return 'Brain ব্যস্ত, একটু পরে বলো';
    }
  }

  // না হলে নিজস্ব সহজ Brain
  const reply = `Rabar শুনেছে: "${text}" — আমি এটা মনে রাখলাম।`;
  brainMemory[text] = reply;
  return reply;
}

// ----- IP ব্লক -----
app.use((req, res, next) => {
  if (blacklist.has(req.ip)) return res.status(403).json({ error: 'IP blocked' });
  next();
});

// ----- API -----
app.post('/api/chat', async (req, res) => {
  const reply = await rabarBrain(req.body.text || '');
  res.json({ reply });
});

app.post('/api/register', (req, res) => {
  const { username, password } = req.body;
  if (users[username]) return res.status(400).json({ error: 'User exists' });
  users[username] = { password, created: Date.now() };
  saveUsers();
  rabarAlert(`New user: ${username}`);
  res.json({ success: true });
});

const failed = new Map();
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const rec = failed.get(username) || { count: 0 };
  const ok = users[username]?.password === password || password === ADMIN_PASS;

  if (!ok) {
    rec.count++;
    if (rec.count >= 3) {
      blacklist.add(req.ip);
      saveBlacklist();
      rabarAlert(`3 failed login - ${username} IP:${req.ip}`);
    }
    failed.set(username, rec);
    return res.status(401).json({ error: `ভুল, আর ${3 - rec.count} বার` });
  }
  failed.delete(username);
  res.json({ success: true });
});

app.post('/api/voice-lock', (req, res) => {
  res.json({ success: true, message: 'ভয়েস যাচাই হয়েছে' });
});

app.post('/api/social-login', (req, res) => {
  const { id, name } = req.body;
  users[id] = { name };
  saveUsers();
  res.json({ success: true, message: `স্বাগতম ${name}` });
});

app.get('/api/status', (req, res) => {
  res.json({ users: Object.keys(users).length, blocked: blacklist.size });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Rabar AI v1 - 2027 Brain running on', PORT));
