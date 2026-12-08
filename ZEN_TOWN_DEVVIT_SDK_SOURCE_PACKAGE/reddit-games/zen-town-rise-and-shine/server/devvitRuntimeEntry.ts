import { createServer, getServerPort, reddit, redis, context, settings } from '@devvit/web/server';
import { GoogleGenAI } from '@google/genai';
import { createDevvitZenTownApp } from './devvitEntry';

let cachedKey = '';
let cachedClient: GoogleGenAI | null = null;

async function getDevvitGemini(): Promise<GoogleGenAI | null> {
  let apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    try {
      const secretVal = await settings.get<string>('geminiApiKey');
      if (typeof secretVal === 'string') {
        apiKey = secretVal.trim();
      }
    } catch {
      apiKey = '';
    }
  }
  if (!apiKey) return null;
  if (cachedClient && cachedKey === apiKey) {
    return cachedClient;
  }
  cachedKey = apiKey;
  cachedClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedClient;
}

const { app } = createDevvitZenTownApp({
  redis,
  reddit,
  context,
  getGemini: getDevvitGemini,
});

const server = createServer(app);
const port = getServerPort();
server.listen(port, () => {
  console.log(`[Zen Town Devvit] Listening cleanly on port ${port}`);
});
