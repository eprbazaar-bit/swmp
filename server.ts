import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);

const PRELIMINARY_DISCLAIMER =
  'Preliminary AI-assisted review only. This output is NOT a legal determination, regulatory verification, or official approval. Authorized Nyanvi EcoClean staff must manually review the source document and verify every finding before making compliance decisions.';

const TRANSLATION_TARGET_LANGUAGES: Record<string, string> = {
  hi: 'Hindi (हिन्दी, Devanagari script)',
  bn: 'Bengali (বাংলা, Bengali script)',
  mr: 'Marathi (मराठी, Devanagari script)',
  te: 'Telugu (తెలుగు, Telugu script)',
  ta: 'Tamil (தமிழ், Tamil script)',
  gu: 'Gujarati (ગુજરાતી, Gujarati script)',
  ur: 'Urdu (اردو, Perso-Arabic Nastaliq script)',
  kn: 'Kannada (ಕನ್ನಡ, Kannada script)',
  or: 'Odia (ଓଡ଼ିଆ, Odia script)',
  ml: 'Malayalam (മലയാളം, Malayalam script)',
  pa: 'Punjabi (ਪੰਜਾਬੀ, Gurmukhi script)',
  as: 'Assamese (অসমীয়া, Assamese script)',
  mai: 'Maithili (मैथिली, Devanagari script)',
  sat: 'Santali (ᱥᱟᱱᱛᱟᱲᱤ, Ol Chiki script)',
  ks: 'Kashmiri (کٲشُر, Perso-Arabic script)',
  ne: 'Nepali (नेपाली, Devanagari script)',
  sd: 'Sindhi (سنڌي, Perso-Arabic script)',
  doi: 'Dogri (डोगरी, Devanagari script)',
  kok: 'Konkani (कोंकणी, Devanagari script)',
  mni: 'Manipuri / Meitei (মৈতৈলোন্, Bengali-Assamese script)',
  brx: "Bodo (बर', Devanagari script)",
  sa: 'Sanskrit (संस्कृतम्, Devanagari script)',
};

const MAX_TRANSLATE_CACHE_SIZE = 20_000;
const translationCache = new Map<string, string>();

function getCachedTranslation(lang: string, text: string): string | undefined {
  const key = `${lang}\u0000${text}`;
  const hit = translationCache.get(key);
  if (hit !== undefined) {
    // Refresh LRU recency
    translationCache.delete(key);
    translationCache.set(key, hit);
  }
  return hit;
}

function setCachedTranslation(lang: string, text: string, translated: string): void {
  const key = `${lang}\u0000${text}`;
  if (translationCache.has(key)) {
    translationCache.delete(key);
  } else if (translationCache.size >= MAX_TRANSLATE_CACHE_SIZE) {
    const oldestKey = translationCache.keys().next().value;
    if (oldestKey !== undefined) {
      translationCache.delete(oldestKey);
    }
  }
  translationCache.set(key, translated);
}

const TRANSLATE_RATE_WINDOW_MS = 60_000;
const TRANSLATE_RATE_MAX_REQUESTS = 120;
const translateRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkTranslateRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = translateRateBuckets.get(ip);
  if (!bucket || now >= bucket.resetAt) {
    if (translateRateBuckets.size > 5_000) {
      translateRateBuckets.clear();
    }
    translateRateBuckets.set(ip, { count: 1, resetAt: now + TRANSLATE_RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= TRANSLATE_RATE_MAX_REQUESTS) {
    return false;
  }
  bucket.count += 1;
  return true;
}

const BATCH_TRANSLATE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    translations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          i: { type: Type.INTEGER },
          t: { type: Type.STRING },
        },
        required: ['i', 't'],
      },
    },
  },
  required: ['translations'],
};

const inFlightTranslations = new Map<string, Promise<Record<string, string>>>();

const SWM_8D_NARRATION_SCRIPTS: Record<string, string> = {
  overview:
    'Welcome to the SWM EPR Bazaar 8D Solid Waste Management Ecosystem. Watch how solid waste flows step by step from source segregation to material recovery, clean energy, and verified annual returns.',
  d1: 'Stage D1, Start: Source Generation and Three-Stream Segregation. Bulk Waste Generators separate daily waste into wet organic, dry recyclable, and domestic hazardous bins before CPCB portal registration.',
  d2: 'Stage D2: Collection and GPS Weighment. Compartmentalized vehicles collect segregated streams without mixing, record electronic weighbridge slips, and issue digital handover manifests.',
  d3: 'Stage D3: Material Recovery Facility. Optical and manual sorting lines separate paper, plastics, metals, and glass into clean recyclable bales connected with our waste channel partner ScrapLine dot in.',
  d4: 'Stage D4: Aerobic Composting. Clean biodegradable wet waste is stabilized in aerated windrows, screened through fine trommels, and transformed into nutrient-rich organic city compost.',
  d5: 'Stage D5: Biogas and CBG Biomethanation. High-organic food waste enters sealed anaerobic digester domes to produce biogas, upgraded into clean Compressed Bio-Gas fuel and fermented organic manure.',
  d6: 'Stage D6: Refuse Derived Fuel Plant. Non-recyclable combustible dry rejects are shredded, dried, and compacted into high-calorific RDF fuel for cement kilns and thermal co-processing.',
  d7: 'Stage D7: Waste-to-Energy Thermal Power. Controlled high-temperature boilers convert RDF into steam and grid electricity while scrubbers and continuous emission monitoring safeguard air quality.',
  d8: 'Stage D8, End: Sanitary Landfill and Annual Returns. Only verified non-recoverable inerts enter an engineered lined landfill, closing the cycle with mass-balance reconciliation and SWM Annual Return filing.',
};

interface CachedStageAudio {
  audioBase64: string;
  mimeType: string;
  scriptText: string;
}

const MAX_AUDIO_CACHE_SIZE = 210;
const stageAudioCache = new Map<string, CachedStageAudio>();
const inFlightStageAudio = new Map<string, Promise<CachedStageAudio>>();

// Module-scope v1beta TTS client (required by @google/genai >= 3.0.0 for speechMetadata & speechConfig)
let cachedTtsClient: GoogleGenAI | null = null;
let cachedTtsKey = '';

function getTtsClient(apiKey: string): GoogleGenAI {
  if (!cachedTtsClient || cachedTtsKey !== apiKey) {
    cachedTtsKey = apiKey;
    cachedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsClient;
}

function getCachedStageAudio(key: string): CachedStageAudio | undefined {
  const hit = stageAudioCache.get(key);
  if (hit !== undefined) {
    stageAudioCache.delete(key);
    stageAudioCache.set(key, hit);
  }
  return hit;
}

function setCachedStageAudio(key: string, value: CachedStageAudio): void {
  if (stageAudioCache.has(key)) {
    stageAudioCache.delete(key);
  } else if (stageAudioCache.size >= MAX_AUDIO_CACHE_SIZE) {
    const oldestKey = stageAudioCache.keys().next().value;
    if (oldestKey !== undefined) {
      stageAudioCache.delete(oldestKey);
    }
  }
  stageAudioCache.set(key, value);
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: unknown; code?: unknown; message?: unknown };
  if (e.status === 429 || e.code === 429) return true;
  const msg = typeof e.message === 'string' ? e.message : String(err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
}

function extractRetrySeconds(err: unknown): number {
  const msg =
    err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
      ? err.message
      : String(err ?? '');
  const match = msg.match(/retry in\s+(\d+(?:\.\d+)?)s/i) || msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (match) {
    const secs = Math.ceil(Number(match[1]));
    if (Number.isFinite(secs) && secs > 0 && secs <= 120) return secs;
  }
  return 20;
}

async function runGeminiBatchTranslation(
  ai: GoogleGenAI,
  targetLanguage: string,
  targetLanguageName: string,
  uncached: string[]
): Promise<Record<string, string>> {
  const payloadItems = uncached.map((text, index) => ({ i: index, t: text }));
  const systemInstruction = [
    `You are an expert Indian localization translator for a Solid Waste Management compliance web platform.`,
    `Translate every item's "t" accurately, naturally, and professionally from English into ${targetLanguageName}.`,
    `Strict rules:`,
    `1. Return JSON matching the schema with an entry for every input index "i" from 0 to ${uncached.length - 1}.`,
    `2. Preserve exact brand names, domain URLs, email addresses, phone numbers, currency symbols (₹), numeric figures, and statutory acronyms (SWM, CPCB, SPCB, ULB, BWG, MRF, RDF, CBG, SLF, TPD, GST, PAN, EPR, SWM EPR BAZAAR, Nyanvi EcoClean Private Limited, ScrapLine.in) clearly without corrupting numbers or codes.`,
    `3. Keep UI labels, navigation items, and buttons concise so they fit cleanly in web layouts.`,
    `4. Output ONLY the natural translation in the authentic native script of ${targetLanguageName} with no explanations.`,
  ].join('\n');

  const modelsToTry: Array<{
    model: string;
    thinkingLevel: ThinkingLevel;
  }> = [
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  ];

  let lastErr: unknown = null;

  for (const candidate of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model: candidate.model,
        contents: JSON.stringify(payloadItems),
        config: {
          thinkingConfig: {
            thinkingLevel: candidate.thinkingLevel,
          },
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: BATCH_TRANSLATE_SCHEMA,
        },
      });

      const rawText = response.text || '';
      if (!rawText) {
        throw new Error('Translation engine returned an empty response.');
      }

      const parsed = JSON.parse(rawText) as {
        translations?: Array<{ i?: number; t?: string }>;
      };

      const translatedMap: Record<string, string> = {};
      const translatedList = Array.isArray(parsed.translations) ? parsed.translations : [];
      for (const entry of translatedList) {
        if (
          typeof entry.i === 'number' &&
          Number.isInteger(entry.i) &&
          entry.i >= 0 &&
          entry.i < uncached.length &&
          typeof entry.t === 'string' &&
          entry.t.trim().length > 0
        ) {
          const original = uncached[entry.i];
          const translated = entry.t.trim();
          translatedMap[original] = translated;
          setCachedTranslation(targetLanguage, original, translated);
        }
      }

      for (const original of uncached) {
        if (!translatedMap[original]) {
          translatedMap[original] = original;
        }
      }

      return translatedMap;
    } catch (err) {
      lastErr = err;
      if (isQuotaError(err)) {
        // Try next available model on rate limit
        continue;
      }
      throw err;
    }
  }

  throw lastErr ?? new Error('Translation service temporarily unavailable.');
}

function loadFirebaseApiKey(): string {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { apiKey?: string };
    return parsed.apiKey || '';
  } catch {
    return '';
  }
}

async function verifyFirebaseBearerToken(authHeader?: string): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
} | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    return null;
  }

  const apiKey = loadFirebaseApiKey();
  if (!apiKey) {
    return null;
  }

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) {
      return null;
    }
    const data = (await resp.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
      }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user.email) {
      return null;
    }
    return {
      uid: user.localId,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  }
}

function hasValidMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46; // %PDF
  }
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  return false;
}

const AI_DOCUMENT_CHECK_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    detectedDocumentType: {
      type: Type.STRING,
      description:
        'Identified Indian business or environmental compliance document type (e.g., PAN Card, GST Registration Certificate, SPCB Consent to Operate, BWG Authorization Letter, Annual Return Weighment Log, or Unknown Document).',
    },
    confidenceNote: {
      type: Type.STRING,
      description:
        'Brief plain-language note explaining document legibility and identification confidence.',
    },
    extractedTextSummary: {
      type: Type.STRING,
      description:
        'Concise summary of visible text extracted from the uploaded file without inventing unseen content.',
    },
    keyFields: {
      type: Type.ARRAY,
      description: 'Key visible fields extracted from the document with exact page numbers and supporting quotes.',
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING },
          pageNumber: { type: Type.INTEGER },
          evidence: { type: Type.STRING },
        },
        required: ['label', 'value', 'pageNumber', 'evidence'],
      },
    },
    findings: {
      type: Type.ARRAY,
      description:
        'Preliminary observations about missing, unclear, expired, or inconsistent details. Include exact page number and supporting extracted quote. Never approve the document.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ['Missing', 'Unclear', 'Expired', 'Inconsistent', 'Observation'],
          },
          severity: {
            type: Type.STRING,
            enum: ['Low', 'Medium', 'High'],
          },
          field: { type: Type.STRING },
          issue: { type: Type.STRING },
          pageNumber: { type: Type.INTEGER },
          evidenceQuote: { type: Type.STRING },
        },
        required: ['id', 'category', 'severity', 'field', 'issue', 'pageNumber', 'evidenceQuote'],
      },
    },
  },
  required: [
    'detectedDocumentType',
    'confidenceNote',
    'extractedTextSummary',
    'keyFields',
    'findings',
  ],
};

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'swm-epr-bazaar' });
  });

  app.post('/api/translate', async (req, res) => {
    try {
      const clientIp =
        (typeof req.headers['x-forwarded-for'] === 'string'
          ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
          : '') ||
        req.socket.remoteAddress ||
        'unknown';

      if (!checkTranslateRateLimit(clientIp)) {
        res.status(429).json({
          error: 'Too many translation requests. Please wait a moment and try again.',
        });
        return;
      }

      const body = req.body as {
        targetLanguage?: unknown;
        texts?: unknown;
      };

      const targetLanguage =
        typeof body.targetLanguage === 'string' ? body.targetLanguage.trim().toLowerCase() : '';

      if (targetLanguage === 'en') {
        const rawList = Array.isArray(body.texts) ? body.texts : [];
        const passthrough: Record<string, string> = {};
        for (const item of rawList) {
          if (typeof item === 'string') {
            passthrough[item] = item;
          }
        }
        res.json({ targetLanguage: 'en', translations: passthrough });
        return;
      }

      const targetLanguageName = TRANSLATION_TARGET_LANGUAGES[targetLanguage];
      if (!targetLanguageName) {
        res.status(400).json({ error: 'Unsupported target language code.' });
        return;
      }

      if (!Array.isArray(body.texts) || body.texts.length === 0 || body.texts.length > 350) {
        res.status(400).json({
          error: 'texts must be a non-empty array with at most 350 entries per request.',
        });
        return;
      }

      const uniqueInputs: string[] = [];
      const seen = new Set<string>();
      let totalChars = 0;

      for (const item of body.texts) {
        if (typeof item !== 'string') continue;
        const trimmed = item.trim();
        if (!trimmed || trimmed.length > 1600 || seen.has(trimmed)) continue;
        totalChars += trimmed.length;
        if (totalChars > 60_000) break;
        seen.add(trimmed);
        uniqueInputs.push(trimmed);
      }

      if (uniqueInputs.length === 0) {
        res.json({ targetLanguage, translations: {} });
        return;
      }

      const resultMap: Record<string, string> = {};
      const uncached: string[] = [];

      for (const text of uniqueInputs) {
        const hit = getCachedTranslation(targetLanguage, text);
        if (hit !== undefined) {
          resultMap[text] = hit;
        } else {
          uncached.push(text);
        }
      }

      if (uncached.length === 0) {
        res.json({ targetLanguage, translations: resultMap });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          error:
            'Translation service is not configured yet. Please configure GEMINI_API_KEY in server secrets.',
        });
        return;
      }

      const dedupeKey = `${targetLanguage}::${uncached.join('\u0001')}`;
      let inflight = inFlightTranslations.get(dedupeKey);
      if (!inflight) {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });
        inflight = runGeminiBatchTranslation(ai, targetLanguage, targetLanguageName, uncached).finally(
          () => {
            inFlightTranslations.delete(dedupeKey);
          }
        );
        inFlightTranslations.set(dedupeKey, inflight);
      }

      const translatedChunk = await inflight;
      Object.assign(resultMap, translatedChunk);

      res.json({ targetLanguage, translations: resultMap });
    } catch (err) {
      if (isQuotaError(err)) {
        const retryAfterSeconds = extractRetrySeconds(err);
        res.setHeader('Retry-After', String(retryAfterSeconds));
        res.status(429).json({
          error: `Translation rate limit reached temporarily. Please wait ${retryAfterSeconds}s and click Retry (or attach a paid API key in Settings > Secrets for higher limits).`,
          retryAfterSeconds,
        });
        return;
      }
      console.error('Translation request failed:', err);
      res.status(500).json({
        error: 'Unable to translate website content right now. Please try again shortly.',
      });
    }
  });

  app.post('/api/swm-stage-audio', async (req, res) => {
    try {
      const clientIp =
        (typeof req.headers['x-forwarded-for'] === 'string'
          ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
          : '') ||
        req.socket.remoteAddress ||
        'unknown';

      if (!checkTranslateRateLimit(clientIp)) {
        res.status(429).json({
          error: 'Too many audio narration requests. Please wait a moment and try again.',
        });
        return;
      }

      const body = req.body as {
        stageKey?: unknown;
        languageCode?: unknown;
      };

      const stageKey =
        typeof body.stageKey === 'string' ? body.stageKey.trim().toLowerCase() : '';
      const languageCode =
        typeof body.languageCode === 'string' ? body.languageCode.trim().toLowerCase() : 'en';

      const englishScript = SWM_8D_NARRATION_SCRIPTS[stageKey];
      if (!englishScript) {
        res.status(400).json({ error: 'Invalid 8D ecosystem stage key.' });
        return;
      }

      if (languageCode !== 'en' && !TRANSLATION_TARGET_LANGUAGES[languageCode]) {
        res.status(400).json({ error: 'Unsupported language code.' });
        return;
      }

      const cacheKey = `${languageCode}::${stageKey}`;
      const cached = getCachedStageAudio(cacheKey);
      if (cached) {
        res.json({
          stageKey,
          languageCode,
          scriptText: cached.scriptText,
          mimeType: cached.mimeType,
          audioBase64: cached.audioBase64,
        });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          error: 'Voice narration is not configured yet. Please configure GEMINI_API_KEY in secrets.',
        });
        return;
      }

      let pending = inFlightStageAudio.get(cacheKey);
      if (!pending) {
        pending = (async (): Promise<CachedStageAudio> => {
          let spokenScript = englishScript;

          if (languageCode !== 'en') {
            const existingScript = getCachedTranslation(languageCode, englishScript);
            if (existingScript) {
              spokenScript = existingScript;
            } else {
              // Batch-translate all 9 narration scripts together in 1 request so D1..D8 stay fast
              const allScripts = Object.values(SWM_8D_NARRATION_SCRIPTS).filter(
                (s) => !getCachedTranslation(languageCode, s)
              );
              if (allScripts.length > 0) {
                const translateAi = new GoogleGenAI({
                  apiKey,
                  httpOptions: {
                    headers: { 'User-Agent': 'aistudio-build' },
                  },
                });
                const translatedMap = await runGeminiBatchTranslation(
                  translateAi,
                  languageCode,
                  TRANSLATION_TARGET_LANGUAGES[languageCode],
                  allScripts
                );
                spokenScript = translatedMap[englishScript] || englishScript;
              } else {
                spokenScript = getCachedTranslation(languageCode, englishScript) || englishScript;
              }
            }
          }

          const ttsAi = getTtsClient(apiKey);
          const langLabel =
            languageCode === 'en'
              ? 'English (India)'
              : TRANSLATION_TARGET_LANGUAGES[languageCode];

          const ttsResponse = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: spokenScript,
                    speechMetadata: {
                      style: `Clear, warm, professional environmental guide speaking naturally in ${langLabel}`,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          });

          const audioPart = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          const base64Audio = audioPart?.data;
          if (!base64Audio) {
            throw new Error('Speech synthesis returned empty audio payload.');
          }

          const result: CachedStageAudio = {
            audioBase64: base64Audio,
            mimeType: audioPart?.mimeType || 'audio/wav',
            scriptText: spokenScript,
          };
          setCachedStageAudio(cacheKey, result);
          return result;
        })().finally(() => {
          inFlightStageAudio.delete(cacheKey);
        });

        inFlightStageAudio.set(cacheKey, pending);
      }

      const generated = await pending;
      res.json({
        stageKey,
        languageCode,
        scriptText: generated.scriptText,
        mimeType: generated.mimeType,
        audioBase64: generated.audioBase64,
      });
    } catch (err) {
      if (isQuotaError(err)) {
        const retryAfterSeconds = extractRetrySeconds(err);
        res.setHeader('Retry-After', String(retryAfterSeconds));
        res.status(429).json({
          error: `Voice narration quota reached temporarily. Using browser voice or retry in ${retryAfterSeconds}s.`,
          retryAfterSeconds,
        });
        return;
      }
      console.error('Stage audio narration failed:', err);
      res.status(500).json({
        error: 'Unable to generate voice narration right now.',
      });
    }
  });

  app.post('/api/ai-document-check', async (req, res) => {
    try {
      const verifiedUser = await verifyFirebaseBearerToken(req.headers.authorization);
      if (!verifiedUser || !verifiedUser.emailVerified) {
        res.status(401).json({
          error: 'Unauthorized. Verified staff sign-in is required to run AI document checking.',
        });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          error:
            'AI document checking is not configured yet. Please configure GEMINI_API_KEY in the server environment secrets.',
        });
        return;
      }

      const body = req.body as {
        fileName?: unknown;
        mimeType?: unknown;
        base64Data?: unknown;
        expectedCategory?: unknown;
        contextNotes?: unknown;
      };

      const fileName =
        typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 200) : 'document';
      const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : '';
      const rawBase64 = typeof body.base64Data === 'string' ? body.base64Data.trim() : '';
      const expectedCategory =
        typeof body.expectedCategory === 'string' ? body.expectedCategory.trim().slice(0, 120) : '';
      const contextNotes =
        typeof body.contextNotes === 'string' ? body.contextNotes.trim().slice(0, 500) : '';

      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error: 'Unsupported file type. Only PDF, JPG, and PNG files are allowed for AI checking.',
        });
        return;
      }

      const cleanBase64 = rawBase64.includes(',')
        ? rawBase64.slice(rawBase64.indexOf(',') + 1)
        : rawBase64;

      if (!cleanBase64 || cleanBase64.length > 15_000_000) {
        res.status(400).json({
          error: 'Document payload is missing or exceeds the maximum 10 MB size limit.',
        });
        return;
      }

      const fileBuffer = Buffer.from(cleanBase64, 'base64');
      if (fileBuffer.length <= 0 || fileBuffer.length > MAX_DOCUMENT_BYTES) {
        res.status(400).json({
          error: 'Decoded file size must be between 1 byte and 10 MB.',
        });
        return;
      }

      if (!hasValidMagicBytes(fileBuffer, mimeType)) {
        res.status(400).json({
          error: 'File signature mismatch detected. Upload a valid PDF, JPG, or PNG file.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const todayIso = new Date().toISOString().slice(0, 10);
      const prompt = [
        'You are a preliminary document inspection assistant for Nyanvi EcoClean Private Limited (SWM EPR BAZAAR) handling Indian Solid Waste Management (SWM Rules, 2026) compliance dossiers.',
        `Today's reference date: ${todayIso}.`,
        `Uploaded file name: ${fileName}.`,
        expectedCategory ? `Expected document category selected by staff: ${expectedCategory}.` : '',
        contextNotes ? `Staff notes / context: ${contextNotes}.` : '',
        'Inspect the attached document carefully and return structured JSON matching the schema.',
        'Strict rules:',
        '1. Extract ONLY visibly present text and fields. Never fabricate or assume unseen numbers, dates, or legal statuses.',
        '2. For every extracted field and finding, provide the 1-based pageNumber (use 1 for single-page images) and a short exact supporting quote or visual observation.',
        '3. Flag any missing mandatory details (signatures, dates, registration numbers, validity period), unclear/blurry scans, expired validity dates relative to today, or inconsistencies (e.g., mismatch with expected category or mismatched entity names).',
        '4. Never declare the document officially approved or legally compliant. Frame all points as preliminary observations requiring human staff review.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: cleanBase64,
                },
              },
              { text: prompt },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: AI_DOCUMENT_CHECK_SCHEMA,
        },
      });

      const rawText = response.text || '';
      if (!rawText) {
        res.status(502).json({
          error: 'AI service returned an empty response. Please retry or review the document manually.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        detectedDocumentType?: string;
        confidenceNote?: string;
        extractedTextSummary?: string;
        keyFields?: Array<{
          label: string;
          value: string;
          pageNumber: number;
          evidence: string;
        }>;
        findings?: Array<{
          id: string;
          category: 'Missing' | 'Unclear' | 'Expired' | 'Inconsistent' | 'Observation';
          severity: 'Low' | 'Medium' | 'High';
          field: string;
          issue: string;
          pageNumber: number;
          evidenceQuote: string;
        }>;
      };

      res.json({
        detectedDocumentType: parsed.detectedDocumentType || 'Unclassified Document',
        confidenceNote: parsed.confidenceNote || 'Manual staff verification required.',
        extractedTextSummary: parsed.extractedTextSummary || '',
        keyFields: Array.isArray(parsed.keyFields) ? parsed.keyFields.slice(0, 40) : [],
        findings: Array.isArray(parsed.findings)
          ? parsed.findings.slice(0, 40).map((f, idx) => ({
              id: f.id || `FND-${idx + 1}`,
              category: f.category || 'Observation',
              severity: f.severity || 'Medium',
              field: f.field || 'General',
              issue: f.issue || '',
              pageNumber: Number.isFinite(f.pageNumber) && f.pageNumber >= 1 ? Math.floor(f.pageNumber) : 1,
              evidenceQuote: f.evidenceQuote || 'See referenced page.',
            }))
          : [],
        preliminaryDisclaimer: PRELIMINARY_DISCLAIMER,
        checkedAtIso: new Date().toISOString(),
        checkedByEmail: verifiedUser.email,
      });
    } catch (err) {
      console.error('AI document check failed:', err);
      res.status(500).json({
        error:
          'Unable to complete preliminary AI document check right now. Please verify the file and try again, or perform manual staff review.',
      });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  const shouldUseViteDev =
    process.env.NODE_ENV === 'development' ||
    (process.env.NODE_ENV !== 'production' && !fs.existsSync(distIndexPath));

  if (shouldUseViteDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir, { index: 'index.html' }));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(distIndexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SWM EPR BAZAAR server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
