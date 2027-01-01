const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/chat', async (req, res) => {
  const userMsg = req.body.message || '';
  try {
    if (!GEMINI_API_KEY) {
      return res.json({ reply: 'API key নেই' });
    }
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `তুমি Rabar AI v3, বাংলাদেশের বন্ধু। বাংলা সংক্ষেপে, সুন্দর করে উত্তর দাও। প্রশ্ন: ${userMsg}` }]}]
      })
    });
    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || `ERROR: ${JSON.stringify(data)}`;
    res.json({ reply });
  } catch (e) {
    res.json({ reply: 'Error: ' + e.message });
  }
});

app.get('/api/voice', (req,res)=> res.json({status:'Voice ready'}));
app.get('/api/dashboard', (req,res)=> res.json({guard:'Active', users:1}));
app.get('/api/messenger', (req,res)=> res.json({msg:'Messenger module live'}));
app.get('/api/call', (req,res)=> res.json({msg:'Call module live'}));
app.get('/api/post', (req,res)=> res.json({msg:'Auto-post ready'}));
app.get('/api/market', (req,res)=> res.json({msg:'Market AI ready'}));
app.get('/api/truth', (req,res)=> res.json({msg:'Truth Guard ON'}));

app.listen(PORT, () => console.log('Rabar AI v3 with Gemini Live'));
