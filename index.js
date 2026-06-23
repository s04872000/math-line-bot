import express from 'express';
import * as line from '@line/bot-sdk';
import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';

const app = express();

/* ===== LINE 設定 ===== */
const lineConfig = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.LINE_CHANNEL_SECRET
};

/* ===== Gemini 初始化 ===== */
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

/* ===== LINE client ===== */
const client = new line.messagingApi.MessagingApiClient({
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN
});

/* ===== 基本測試頁 ===== */
app.get('/', (req, res) => {
  res.send('LINE Bot 已啟動 🚀');
});

/* ===== webhook ===== */
app.post('/callback', line.middleware(lineConfig), (req, res) => {
  res.status(200).end();

  Promise.all(req.body.events.map(handleEvent))
    .catch(err => {
      console.error(err);
    });
});

/* ===== 核心邏輯 ===== */
async function handleEvent(event) {
  if (event.type !== 'message' || event.message.type !== 'text') {
    return;
  }

  const userMessage = event.message.text;
  console.log('收到訊息:', userMessage);

  try {
    /* ===== 🔥 timeout 保護（重點）===== */
    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), 10000)
    );

    const aiPromise = ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: userMessage
    });

    const aiResponse = await Promise.race([aiPromise, timeout]);

    const replyText =
      aiResponse?.text ||
      '我剛剛有點忙，請再問一次 🙏';

    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [{ type: 'text', text: replyText }]
    });

} catch (error) {
  console.error('AI error:', error);

  let msg = '系統有點忙，請稍後再試 👍';

  if (error?.status === 503) {
    msg = 'AI目前使用人數較多，請1分鐘後再試 🙏';
  }

  return client.replyMessage({
    replyToken: event.replyToken,
    messages: [{
      type: 'text',
      text: msg
    }]
  });
}
}

/* ===== 啟動伺服器 ===== */
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});