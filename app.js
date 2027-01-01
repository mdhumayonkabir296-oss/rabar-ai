/**
 * Rabar AI v2.0 - Guard + Chat + Facebook + Voice Lock
 * © 2026 Rabar
 */
require('dotenv').config();
const express = require('express');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
app.use(cors());
app.use(express.json());
app.set('trust proxy', true);
app.use(express.static('public'));

const BLOCK_FILE = './blacklist.json';
const USERS_FILE = './users.json';
const WA_TOKEN = process.env.WHATSAPP_TOKEN;
const WA_PHONE_ID = process.env.WHATSAPP_PHONE_ID;
const WA_TO = process.env.WHATSAPP_TO;
const ADMIN_PASS = process.env.ADMIN_PASS || 'rabar123';
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ----- ব্ল্যাকলিস্ট -----
let blacklist = new Set();
try { blacklist = new Set(JSON.parse(fs.readFileSync(BLOCK_FILE))); } catch {}
const saveBlacklist = () => fs.writeFileSync(BLOCK_FILE, JSON.stringify([...blacklist]));

// ----- ইউজার ডাটা -----
let users = {};
try { users = JSON.parse(fs.readFileSync(USERS_FILE)); } catch {}
const saveUsers = () => fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));

// ----- WhatsApp -----
async function whatsapp(text) {
  if (!WA_TOKEN) return;
  fetch(`https://graph.facebook.com/v21.0/${WA_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${WA_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: WA_TO, type: 'text', text: { body: text } })
  }).catch(()=>{});
}

// ----- Rate limit -----
app.use('/api/', rateLimit({ windowMs: 60000, max: 30 }));

// ----- IP block -----
app.use((req,res,next)=>{
  if (blacklist.has(req.ip)) return res.status(403).json({error:'IP blocked by Rabar Guard'});
  next();
});

// ----- 1. চ্যাট (তোমার আগের সিস্টেম) -----
app.post('/api/chat', async (req,res)=>{
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(`তুমি Rabar, বাংলাদেশের বন্ধু। বাংলায় উত্তর দাও: ${req.body.text}`);
    res.json({ reply: result.response.text() });
  } catch(e){ res.json({ reply: 'দুঃখিত, এখন সমস্যা হচ্ছে' }); }
});

// ----- 2. রেজিস্ট্রেশন -----
app.post('/api/register', (req,res)=>{
  const {username, password, voiceHash} = req.body;
  if (users[username]) return res.status(400).json({error:'User exists'});
  users[username] = { password, voiceHash, created: Date.now() };
  saveUsers();
  whatsapp(`✅ New Rabar user: ${username}`);
  res.json({success:true});
});

// ----- 3. লগইন + 3 বার ভুলে ব্লক -----
const failed = new Map();
app.post('/api/login', async (req,res)=>{
  const ip = req.ip;
  const {username, password} = req.body;
  const rec = failed.get(username) || {count:0, locked:0};
  
  if (rec.locked > Date.now()) return res.status(429).json({error:'10 মিনিট লক'});
  
  const user = users[username];
  const ok = (user && user.password===password) || password===ADMIN_PASS;
  
  if (!ok) {
    rec.count++;
    if (rec.count >= 3) {
      rec.locked = Date.now() + 10*60*1000;
      blacklist.add(ip); saveBlacklist();
      await whatsapp(`🚨 3 বার ভুল পাসওয়ার্ড\nUser: ${username}\nIP: ${ip}\nTime: ${new Date().toLocaleString('bn-BD')}`);
    }
    failed.set(username, rec);
    return res.status(401).json({error:`ভুল, আর ${3-rec.count} বার`});
  }
  failed.delete(username);
  res.json({success:true, token:'rabar-'+Date.now()});
});

// ----- 4. ভয়েস লক -----
app.post('/api/voice-lock', (req,res)=>{
  const {username, voiceHash} = req.body;
  if (users[username] && users[username].voiceHash === voiceHash) {
    res.json({success:true, message:'ভয়েস মিলেছে'});
  } else {
    res.status(401).json({error:'ভয়েস মিলেনি'});
  }
});

// ----- 5. Facebook লগইন (নতুন) -----
app.post('/api/facebook-login', (req,res)=>{
  // এখানে তুমি পরে Facebook token verify করবে
  const {fbId, name} = req.body;
  users[fbId] = { name, fb:true };
  saveUsers();
  res.json({success:true, message:`স্বাগতম ${name}`});
});

// ----- 6. স্ট্যাটাস -----
app.get('/api/status', (req,res)=>{
  res.json({users:Object.keys(users).length, blocked:blacklist.size, guard:'active'});
});

app.listen(process.env.PORT||3000, ()=>console.log('Rabar AI v2 running'));
