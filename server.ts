import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  FEMALE_VOICES,
  LANGUAGES,
  SPEAKING_STYLES,
  describeTempoForPrompt,
} from './src/data/voices.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Dedicated module-scope TTS client using v1beta as required by speechMetadata & speechConfig
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface TtsRequestBody {
  text?: string;
  voiceId?: string;
  languageCode?: string;
  styleId?: string;
  tempo?: number;
  customStyle?: string;
  modelMode?: 'quality' | 'fast';
}

function getErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const e = err as Record<string, unknown>;
    if (typeof e.status === 'number') return e.status;
    if (typeof e.code === 'number') return e.code;
  }
  return 500;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

async function generateSpeechWithVoice(params: {
  model: string;
  text: string;
  stylePrompt: string;
  voiceName: string;
}) {
  return await ttsAi.models.generateContent({
    model: params.model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: params.text,
            speechMetadata: {
              style: params.stylePrompt,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: params.voiceName,
          },
        },
      },
    },
  });
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/tts', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error:
            'Kunci API Gemini belum dikonfigurasi. Periksa panel Settings > Secrets untuk memastikan GEMINI_API_KEY tersedia.',
        });
      }

      const body = (req.body || {}) as TtsRequestBody;
      const rawText = typeof body.text === 'string' ? body.text.trim() : '';

      if (!rawText) {
        return res.status(400).json({
          error: 'Teks naskah tidak boleh kosong.',
        });
      }

      if (rawText.length > 4000) {
        return res.status(400).json({
          error: 'Panjang teks maksimal 4.000 karakter per generasi.',
        });
      }

      const character =
        FEMALE_VOICES.find((v) => v.id === body.voiceId) || FEMALE_VOICES[0];
      const language =
        LANGUAGES.find((l) => l.code === body.languageCode) || LANGUAGES[0];
      const speakingStyle =
        SPEAKING_STYLES.find((s) => s.id === body.styleId) || SPEAKING_STYLES[0];

      const rawTempo = typeof body.tempo === 'number' ? body.tempo : 1.0;
      const tempo = Math.min(1.4, Math.max(0.7, Number(rawTempo.toFixed(2))));
      const customStyle =
        typeof body.customStyle === 'string'
          ? body.customStyle.trim().slice(0, 240)
          : '';

      const model =
        body.modelMode === 'fast'
          ? 'gemini-3.8-flash-lite-tts'
          : 'gemini-3.8-flash-tts';

      const stylePromptParts = [
        `Voice Persona: ${character.voiceDesignPrompt}`,
        `Language & Accent: Speak in natural, native-sounding ${language.englishName} (${language.code}).`,
        `Speaking Style: ${speakingStyle.englishInstruction}`,
        `Tempo & Pacing: ${describeTempoForPrompt(tempo)}`,
        customStyle ? `Extra Vocal Direction: ${customStyle}` : '',
      ].filter(Boolean);

      const stylePrompt = stylePromptParts.join(' ');

      let activeVoiceName = character.voiceName;
      let response;

      try {
        response = await generateSpeechWithVoice({
          model,
          text: rawText,
          stylePrompt,
          voiceName: activeVoiceName,
        });
      } catch (primaryErr: unknown) {
        const msg = getErrorMessage(primaryErr).toLowerCase();
        const status = getErrorStatus(primaryErr);

        // If a specific voiceName is rejected as invalid argument, fall back cleanly to Kore/Zephyr
        if (
          activeVoiceName !== character.fallbackVoiceName &&
          (status === 400 || msg.includes('voice') || msg.includes('invalid_argument'))
        ) {
          activeVoiceName = character.fallbackVoiceName;
          response = await generateSpeechWithVoice({
            model,
            text: rawText,
            stylePrompt,
            voiceName: activeVoiceName,
          });
        } else if (status === 429 || status === 503) {
          await new Promise((r) => setTimeout(r, 900));
          response = await generateSpeechWithVoice({
            model,
            text: rawText,
            stylePrompt,
            voiceName: activeVoiceName,
          });
        } else {
          throw primaryErr;
        }
      }

      const inlineData =
        response?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineData?.data;
      const mimeType = inlineData?.mimeType || 'audio/wav';

      if (!base64Audio) {
        return res.status(502).json({
          error:
            'Model AI tidak mengembalikan data audio. Silakan coba sesuaikan naskah Anda dan ulangi kembali.',
        });
      }

      return res.json({
        audioBase64: base64Audio,
        mimeType,
        modelUsed: model,
        voiceUsed: activeVoiceName,
        characterId: character.id,
        languageCode: language.code,
        styleId: speakingStyle.id,
        tempo,
      });
    } catch (err: unknown) {
      const status = getErrorStatus(err);
      const message = getErrorMessage(err);
      console.error('[TTS Error]', status, message);

      if (status === 403 || status === 401 || message.includes('API_KEY_INVALID')) {
        return res.status(status).json({
          error:
            'Kunci API Gemini tidak valid atau belum memiliki izin. Periksa panel Settings > Secrets.',
        });
      }

      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error:
            'Batas permintaan API tercapai sementara. Tunggu beberapa saat sebelum mencoba lagi.',
        });
      }

      return res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `Gagal menghasilkan suara: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SwaraStudio server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
