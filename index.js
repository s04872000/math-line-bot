import express from 'express';
import * as line from '@line/bot-sdk';
import { GoogleGenAI } from '@google/genai';
import 'dotenv/config'; // 讀取環境變數

const app = express();

// LINE 機器人的安全設定（這兩組密鑰等一下要設定在網路伺服器上）
const lineConfig = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.LINE_CHANNEL_SECRET
};

// 初始化 Google AI (Gemini)
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// 建立 LINE 用戶端物件
const client = new line.messagingApi.MessagingApiClient({
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN
});

// 當 LINE 伺服器把訊息傳到你的網址時，會觸發這個路由
app.get('/', (req, res) => {
  res.send('<h1>LINE Bot 伺服器已成功啟動！</h1><p>作業繳交測試正常，目前處於 Public 狀態。</p>');
});

app.post('/callback', line.middleware(lineConfig), (req, res) => {
  Promise
    .all(req.body.events.map(handleEvent))
    .then((result) => res.json(result))
    .catch((err) => {
      console.error(err);
      res.status(500).end();
    });
});

// 處理訊息的核心邏輯
async function handleEvent(event) {
  // 如果收到的不是「文字訊息」，我們就先不理它（例如貼圖或圖片）
  if (event.type !== 'message' || event.message.type !== 'text') {
    return Promise.resolve(null);
  }

  const userMessage = event.message.text;
  console.log(`收到使用者訊息: ${userMessage}`);

  try {
    // 把使用者的話丟給 Gemini 2.5 Flash 模型
    const aiResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: userMessage,
    });

    const replyText = aiResponse.text || "抱歉，我暫時無法回答這個問題。";

    // 把 Gemini 的回答回傳給 LINE 使用者
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [{ type: 'text', text: replyText }]
    });

  } catch (error) {
    console.error("Gemini AI 發生錯誤:", error);
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [{ type: 'text', text: "哎呀，我的大腦好像打結了，請稍後再試！" }]
    });
  }
}

// 讓伺服器監聽指定的連接埠
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`機器人伺服器正在運行，連接埠： ${port}`);
});
