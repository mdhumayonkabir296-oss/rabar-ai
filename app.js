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

    const stream = await ai.models.generateContentStream({
      model: 'gemini-2.0-flash',
      contents: [{ role: 'user', parts: [{ text: `তুমি Rabar AI, বাংলাদেশের বন্ধু। ছোট করে বাংলায় উত্তর দাও। প্রশ্ন: ${msg}` }]}]
    });

    for await (const chunk of stream) {
      const delta = chunk.text;
      if (delta) res.write(`data: ${JSON.stringify({text: delta})}\n\n`);
    }
    res.write(`data: ${JSON.stringify({done:true})}\n\n`);
    res.end();
  } catch (e) {
    console.error(e);
    res.write(`data: ${JSON.stringify({text:'সার্ভার এরর: '+ e.message})}\n\n`);
    res.end();
  }
});

app.listen(PORT, () => console.log('Streaming ready'));
