const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

app.post('/api/chat', async (req, res) => {
  try {
    const userMsg = req.body.message || '';
    if (!process.env.GEMINI_API_KEY) {
      return res.json({ reply: 'API key নেই। Render এ GEMINI_API_KEY যোগ করো।' });
    }
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `তুমি Rabar AI, বাংলাদেশের বন্ধু। সবসময় বাংলায় সহজ করে উত্তর দাও। ব্যবহারকারী: ${userMsg}`;
    const result = await model.generateContent(prompt);
    const reply = result.response.text();
    res.json({ reply });
  } catch (e) {
    console.error(e);
    res.json({ reply: 'দুঃখিত, একটু সমস্যা হয়েছে। আবার চেষ্টা করো।' });
  }
});

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

app.listen(PORT, () => console.log('Rabar AI running'));
