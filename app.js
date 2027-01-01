import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

app.post('/api/chat-stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const msg = req.body.message || '';
    if (!process.env.GEMINI_API_KEY) {
      res.write(`data: ${JSON.stringify({text:'API key নেই'})}\n\n`);
      return res.end();
    }

    const stream = await ai.interactions.create({
      model: 'gemini-2.0-flash',
      input: `তুমি Rabar AI, বাংলাদেশের বন্ধু। বাংলায় ছোট করে উত্তর দাও। প্রশ্ন: ${msg}`,
      stream: true
    });

    for await (const ev of stream) {
      const delta = ev?.data?.stepDelta?.delta?.text;
      if (delta) res.write(`data: ${JSON.stringify({text: delta})}\n\n`);
    }
    res.write(`data: ${JSON.stringify({done:true})}\n\n`);
    res.end();
  } catch(e) {
    res.write(`data: ${JSON.stringify({text:'দুঃখিত, সমস্যা'})}\n\n`);
    res.end();
  }
});

app.listen(PORT, () => console.log('Streaming ready'));
