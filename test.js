// 1. 引入剛剛安裝的 Google 官方工具
import { GoogleGenAI } from '@google/genai';

// 2. 把你剛剛複製的那串 API Key 貼在下面雙引號裡面
const apiKey = "這裡請換成你剛剛複製的AIzaSy開頭那串金鑰";
const ai = new GoogleGenAI({ apiKey: apiKey });

async function testAI() {
  try {
    console.log("正在詢問 Gemini AI...");
    
    // 3. 呼叫免費又厲害的 Gemini 2.5 Flash 模型
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: '你好！請用一句話跟我打招呼，並告訴我你準備好幫我做 LINE 機器人了。',
    });

    // 4. 把 AI 回傳的答案印在終端機上
    console.log("\n🤖 AI 的回答：");
    console.log(response.text);

  } catch (error) {
    console.error("出錯了，請檢查金鑰有沒有貼對：", error);
  }
}

// 執行測試
testAI();