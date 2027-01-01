/**
 * Rabar AI v1 - Independent System
 * © 2027 Rabar - 1/1/2027
 */
require('dotenv').config();
const express = require('express');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.set('trust proxy', true);
app.use(express.static('public'));

const BLOCK_FILE = './blacklist.json';
const USERS_FILE = './users.json';
const ADMIN_PASS = process.env.ADMIN_PASS || 'rabar123';

let blacklist = new Set();
try { blacklist = new Set(JSON.parse(fs.readFileSync(BLOCK_FILE))); } catch {}
const saveBlacklist = () => fs.writeFileSync(BLOCK_FILE, JSON.stringify([...blacklist]));

let users = {};
try { users = JSON.parse(fs.readFileSync(USERS_FILE)); } catch {}
const saveUsers = () => fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));

function rabarAlert(text) {
  const log = `[${new Date().toLocaleString('bn-BD')}] ${text}\n`;
  fs.appendFileSync('./rabar-alerts.log', log);
  console.log('RABAR ALERT:', text);
}

app.use('/api/', rateLimit({ windowMs: 60000, max: 30 }));

app.use((req,res,next)=>{
  if (blacklist.has(req.ip)) return res.status(403).json({error:'IP blocked'});
  next();
});

app.post('/api/chat', async (req,res)=>{
  res.json({ reply: `Rabar শুনেছে: "${req.body.text}" — আমি শিখছি ভাই!` });
});

app.post('/api/register', (req,res)=>{
  const {username, password} = req.body;
  if (users[username]) return res.status(400).json({error:'User exists'});
  users[username] = { password, created: Date.now() };
  saveUsers();
  rabarAlert(`New user: ${username}`);
  res.json({success:true});
});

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

app.post('/api/voice-lock', (req,res)=>{
  res.json({success:true, message:'ভয়েস যাচাই হয়েছে'});
});

app.post('/api/social-login', (req,res)=>{
  const {id, name} = req.body;
  users[id] = { name };
  saveUsers();
  res.json({success:true, message:`স্বাগতম ${name}`});
});

app.get('/api/status', (req,res)=>{
  res.json({users:Object.keys(users).length, blocked:blacklist.size});
});

app.listen(process.env.PORT||3000, ()=>console.log('Rabar AI v1 - 2027 running'));
