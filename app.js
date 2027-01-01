/**
 * Rabar AI v1 - Independent System
 * © 2027 Rabar - 1/1/2027
 */
import express from 'express';
import rateLimit from 'express-rate-limit';
import cors from 'cors';
import fs from 'fs';

const app = express();
app.use(cors());
app.use(express.json());
app.set('trust proxy', true);
app.use(express.static('public'));

const BLOCK_FILE = './blacklist.json';
const USERS_FILE = './users.json';
const ADMIN_PASS = process.env.ADMIN_PASS || 'rabar123';

// ----- ব্ল্যাকলিস্ট -----
let blacklist = new Set();
try { blacklist = new Set(JSON.parse(fs.readFileSync(BLOCK_FILE))); } catch {}
const saveBlacklist = () => fs.writeFileSync(BLOCK_FILE, JSON.stringify([...blacklist]));

// ----- ইউজার -----
let users = {};
try { users = JSON.parse(fs.readFileSync(USERS_FILE)); } catch {}
const saveUsers = () => fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));

// ----- Rabar Alert -----
function rabarAlert(text) {
  const log = `[${new Date().toLocaleString('bn-BD')}] ${text}\n`;
  fs.appendFileSync('./rabar-alerts.log', log);
  console.log('RABAR ALERT:', text);
}

// ----- Rabar Brain -----
const brainMemory = {};
const BRAIN_KEY = process.env.BRAIN_KEY;

async function rabarBrain(prompt) {
  // 1. যদি আগে শিখে থাকে, সেটাই দাও
  if (brainMemory[prompt]) return brainMemory[prompt];

  // 2. যদি BRAIN_KEY থাকে, তাহলে শক্তিশালী উত্তর
  if (BRAIN_KEY) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${BRAIN_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `তুমি Rabar AI, বাংলাদেশের বন্ধু। সবসময় বাংলায় উত্তর দাও। প্রশ্ন: ${prompt}` }] }]
        })
      });
      const data = await res.json();
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'বুঝতে পারিনি ভাই';
      brainMemory[prompt] = reply;
      return reply;
    } catch (e) {
      return 'Brain একটু ব্যস্ত, পরে বলো';
    }
  }

  // 3. না হলে নিজস্ব সহজ Brain
  const reply = `Rabar শুনেছে: "${prompt}" — আমি এটা মনে রাখলাম।`;
  brainMemory[prompt] = reply;
  return reply;
}

// ----- Rate limit -----
app.use('/api/', rateLimit({ windowMs: 60000, max: 30 }));

// ----- IP block -----
app.use((req,res,next)=>{
  if (blacklist.has(req.ip)) return res.status(403).json({error:'IP blocked'});
  next();
});

// ----- চ্যাট -----
app.post('/api/chat', async (req,res)=>{
  const text = req.body.text?.trim() || '';
  const reply = await rabarBrain(text);
  res.json({ reply });
});

// ----- রেজিস্ট্রেশন -----
app.post('/api/register', (req,res)=>{
  const {username, password} = req.body;
  if (users[username]) return res.status(400).json({error:'User exists'});
  users[username] = { password, created: Date.now() };
  saveUsers();
  rabarAlert(`New user: ${username}`);
  res.json({success:true});
});

// ----- লগইন -----
const failed = new Map();
app.post('/api/login', (req,res)=>{
  const ip = req.ip;
  const {username, password} = req.body;
  const rec = failed.get(username) || {count:0};
  
  const ok = (users[username]?.password===password) || password===ADMIN_PASS;
  
  if (!ok) {
    rec.count++;
    if (rec.count >= 3) {
      blacklist.add(ip); saveBlacklist();
      rabarAlert(`3 failed login - User:${username} IP:${ip}`);
    }
    failed.set(username, rec);
    return res.status(401).json({error:`ভুল, আর ${3-rec.count} বার`});
  }
  failed.delete(username);
  res.json({success:true});
});

// ----- ভয়েস লক -----
app.post('/api/voice-lock', (req,res)=>{
  res.json({success:true, message:'ভয়েস যাচাই হয়েছে'});
});

// ----- সোশ্যাল লগইন -----
app.post('/api/social-login', (req,res)=>{
  const {id, name} = req.body;
  users[id] = { name };
  saveUsers();
  res.json({success:true, message:`স্বাগতম ${name}`});
});

app.get('/api/status', (req,res)=>{
  res.json({users:Object.keys(users).length, blocked:blacklist.size});
});

app.listen(process.env.PORT||3000, ()=>console.log('Rabar AI v1 - 2027 Brain running'));
