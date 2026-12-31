/\**
 * Rabar AI Final - Guard + Brain + Chat
 * © 2026 Rabar. All rights reserved.
 */
require('dotenv').config();
const express = require('express');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.set('trust proxy', true);
app.use(express.static('public'));

const BLOCK_FILE = './blacklist.json';
const WA_TOKEN = process.env.WHATSAPP_TOKEN;
const WA_PHONE_ID = process.env.WHATSAPP_PHONE_ID;
const WA_TO = process.env.WHATSAPP_TO;
const BRAIN_URL = process.env.BRAIN_URL || '';

// ----- ব্ল্যাকলিস্ট -----
let blacklist = new Set();
try { blacklist = new Set(JSON.parse(fs.readFileSync(BLOCK_FILE, 'utf8'))); } catch {}
const saveBlacklist = () => fs.writeFileSync(BLOCK_FILE, JSON.stringify([...blacklist], null, 2));

// ----- WhatsApp -----
async function whatsapp(text){
  if(!WA_TOKEN || !WA_PHONE_ID || !WA_TO) return;
  try{
    await fetch(`https://graph.facebook.com/v21.0/${WA_PHONE_ID}/messages`,{
      method:'POST',
      headers:{'Authorization':`Bearer ${WA_TOKEN}`,'Content-Type':'application/json'},
      body:JSON.stringify({messaging_product:'whatsapp',to:WA_TO,type:'text',text:{body:text}})
    });
  }catch(e){}
}

// ----- Rate limit -----
app.use('/api/', rateLimit({windowMs:60*1000,max:30,message:{error:'Too many requests'}}));

// ----- IP block -----
app.use((req,res,next)=>{
  const ip = req.ip;
  if(blacklist.has(ip)) return res.status(403).json({error:'IP permanently blocked',copyright:'Rabar Guard'});
  next();
});

// ----- Chat API - পাঠান বাটন গরম -----
app.post('/api/chat', async (req,res)=>{
  const {message} = req.body;
  if(!message) return res.json({reply:'কিছু লিখুন...'});
  
  // যদি BRAIN_URL থাকে, Python brain এ পাঠাও
  if(BRAIN_URL){
    try{
      const r = await fetch(`${BRAIN_URL}/process`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:message})});
      const data = await r.json();
      return res.json({reply:data.reply || data.text});
    }catch(e){}
  }
  
  // না হলে লোকাল বাংলা উত্তর
  const replies = [
    `আপনি বললেন: "${message}" — আমি Rabar AI, আপনার সহকারী।`,
    `বুঝেছি! "${message}" নিয়ে কাজ করছি।`,
    `ধন্যবাদ! Rabar Guard সক্রিয়, আপনার মেসেজ নিরাপদ।`
  ];
  const reply = replies[Math.floor(Math.random()*replies.length)];
  res.json({reply, system:'Rabar AI v3'});
});

// ----- Login -----
const failed = new Map();
app.post('/api/login', async (req,res)=>{
  const ip=req.ip; const {username,password}=req.body||{};
  const rec = failed.get(username)||{count:0,locked:0};
  if(rec.locked>Date.now()) return res.status(429).json({error:'Account locked'});
  const ok = password===process.env.ADMIN_PASS;
  if(!ok){
    rec.count++; if(rec.count>=3){rec.locked=Date.now()+10*60*1000;rec.count=0;blacklist.add(ip);saveBlacklist();await whatsapp(`🚨 Rabar Guard Alert\n3 failed login\nUser: ${username}\nIP: ${ip}\nTime: ${new Date().toLocaleString('bn-BD')}\nStatus: PERMANENT BLOCK`);}
    failed.set(username,rec); return res.status(401).json({error:`Wrong password, ${3-rec.count} tries left`});
  }
  failed.delete(username); res.json({success:true,message:'Welcome to Rabar System'});
});

app.get('/api/status',(req,res)=>res.json({blocked_ips:blacklist.size,system:'Rabar Guard v1.0 + AI',copyright:'© 2026'}));

// ----- UI -----
app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));

const PORT = process.env.PORT||3000;
app.listen(PORT,()=>console.log(`Rabar AI running on ${PORT}`));
