require('dotenv').config();
const express = require('express');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(express.json());
app.set('trust proxy', true);
const BLOCK_FILE = './blacklist.json';
const WA_TOKEN = process.env.WHATSAPP_TOKEN;
const WA_PHONE_ID = process.env.WHATSAPP_PHONE_ID;
const WA_TO = process.env.WHATSAPP_TO;
const BRAIN_URL = process.env.BRAIN_URL;
const ADMIN_PASS = process.env.ADMIN_PASS || "Rabar2026!";
let blacklist = new Set();
try { if (fs.existsSync(BLOCK_FILE)) blacklist = new Set(JSON.parse(fs.readFileSync(BLOCK_FILE, 'utf8'))); } catch {}
const saveBlacklist = () => fs.writeFileSync(BLOCK_FILE, JSON.stringify([...blacklist], null, 2));
async function whatsapp(text){ if (!WA_TOKEN || !WA_PHONE_ID || !WA_TO) return; try{ await fetch(`https://graph.facebook.com/v21.0/${WA_PHONE_ID}/messages`,{method:'POST',headers:{'Authorization':`Bearer ${WA_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',to:WA_TO,type:'text',text:{body:text}})});}catch(e){} }
app.use('/api/', rateLimit({windowMs:60*1000,max:30,message:{error:'Too many requests'}}));
app.use((req,res,next)=>{ if (blacklist.has(req.ip)) return res.status(403).json({error:'IP blocked'}); next(); });
app.use(express.static('public'));
app.post('/api/chat', async (req,res)=>{ const {message}=req.body; if(!message) return res.json({reply:'কিছু লিখুন...'}); if(BRAIN_URL){ try{ const r=await fetch(`${BRAIN_URL}/process`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:message})}); const d=await r.json(); return res.json({reply:d.reply}); }catch(e){} } res.json({reply:`আপনি বললেন: "${message}" — আমি Rabar AI, Guard সক্রিয়।`}); });
app.get('/api/features',(req,res)=>res.json([{id:'voice',name:'ভয়েস'},{id:'dashboard',name:'ড্যাশবোর্ড'},{id:'messenger',name:'মেসেঞ্জার'},{id:'call',name:'কল'},{id:'ai',name:'AI'},{id:'post',name:'পোস্ট'},{id:'market',name:'মার্কেট'},{id:'truth',name:'সত্য'}]));
const failed=new Map();
app.post('/api/login', async (req,res)=>{ const ip=req.ip; const {username,password}=req.body||{}; const rec=failed.get(username)||{count:0,locked:0}; if(rec.locked>Date.now()) return res.status(429).json({error:'Locked'}); if(password!==ADMIN_PASS){ rec.count++; if(rec.count>=3){ rec.locked=Date.now()+10*60*1000; rec.count=0; blacklist.add(ip); saveBlacklist(); await whatsapp(`🚨 Guard Alert User:${username} IP:${ip} BLOCKED`);} failed.set(username,rec); return res.status(401).json({error:`Wrong, ${3-rec.count} left`}); } failed.delete(username); res.json({success:true}); });
app.get('/api/status',(req,res)=>res.json({blocked_ips:blacklist.size,system:'Guard v1.0 + Brain v2'}));
app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
app.listen(process.env.PORT||3000,()=>console.log('Rabar Final running'));
