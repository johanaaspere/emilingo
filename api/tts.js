// Vercel Serverless Function: /api/tts
// Låser upp din ElevenLabs API-nyckel (ELEVENLABS_API_KEY i Vercel)
// för emelie@aaspere.se och emelie@aaspere.com.

const ALLOWED_EMAILS = [
  'emelie@aaspere.se',
  'emelie@aaspere.com',
  'emelieaasperese',
  'emelieaasperecom'
];

// Aktiva standardröster i ElevenLabs (fallback om kontot inte har äldre arkiverade röster)
const FALLBACK_VOICE_IDS = [
  'Xb7hH8MSUJpSbSDYk0k2', // Alice
  'cgSgspJ2msm6clMCkdW9', // Jessica
  'pFZP5JQG7iQjIQuC4Bku', // Lily
  'JBFqnCBsd6RMkjVDRZzb'  // George
];

function isAuthorizedEmail(email) {
  return ALLOWED_EMAILS.includes(String(email || '').trim().toLowerCase());
}

function getServerApiKey() {
  return (
    process.env.ELEVENLABS_API_KEY ||
    process.env.VITE_ELEVENLABS_API_KEY ||
    ''
  )
    .trim()
    .replace(/^["']|["']$/g, '');
}

// eleven_v3 kräver diskreta stability-värden: 0.0 (Creative), 0.5 (Natural), 1.0 (Robust)
function normalizeStabilityForModel(stability, modelId) {
  const num = typeof stability === 'number' && !Number.isNaN(stability) ? stability : 0.5;
  if (modelId === 'eleven_v3') {
    if (num < 0.25) return 0.0;
    if (num > 0.75) return 1.0;
    return 0.5;
  }
  return Math.min(1, Math.max(0, num));
}

function extractElevenErrorMessage(rawText, status) {
  try {
    const parsed = JSON.parse(rawText);
    if (typeof parsed?.detail?.message === 'string') return parsed.detail.message;
    if (typeof parsed?.detail === 'string') return parsed.detail;
    if (typeof parsed?.error === 'string') return parsed.error;
  } catch {
    // Ej JSON
  }
  return `ElevenLabs svarade ${status}`;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const apiKey = getServerApiKey();

  if (req.method === 'GET') {
    const urlObj = new URL(req.url || '/api/tts', 'http://localhost');
    const email = req.query?.email || urlObj.searchParams.get('email') || '';
    const isVoicesReq = req.query?.voices === '1' || urlObj.searchParams.get('voices') === '1';
    const authorized = isAuthorizedEmail(email);

    if (isVoicesReq) {
      if (!authorized || !apiKey) {
        return res.status(403).json({ error: 'Ej behörig eller API-nyckel saknas i Vercel.' });
      }
      try {
        const vRes = await fetch('https://api.elevenlabs.io/v1/voices', {
          headers: { 'xi-api-key': apiKey }
        });
        if (!vRes.ok) {
          const errRaw = await vRes.text();
          return res.status(vRes.status).json({ error: extractElevenErrorMessage(errRaw, vRes.status) });
        }
        const vData = await vRes.json();
        return res.status(200).json({ voices: vData.voices || [] });
      } catch (err) {
        return res.status(500).json({ error: err?.message || 'Kunde inte hämta röster.' });
      }
    }

    return res.status(200).json({
      configured: Boolean(apiKey) && authorized,
      hasServerKey: Boolean(apiKey),
      authorized,
      defaultVoiceId: process.env.ELEVENLABS_VOICE_ID || FALLBACK_VOICE_IDS[0],
      defaultModel: process.env.ELEVENLABS_MODEL || 'eleven_v3'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Endast GET och POST stöds.' });
  }

  if (!apiKey) {
    return res.status(503).json({ error: 'SERVER_KEY_MISSING' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    if (!isAuthorizedEmail(body.email)) {
      return res.status(403).json({ error: 'UNAUTHORIZED_EMAIL' });
    }

    const text = (body.text || '').trim();
    if (!text) {
      return res.status(400).json({ error: 'Text saknas.' });
    }

    let voiceId = (body.voiceId || process.env.ELEVENLABS_VOICE_ID || FALLBACK_VOICE_IDS[0]).trim();
    const requestedModel = (body.modelId || process.env.ELEVENLABS_MODEL || 'eleven_v3').trim();
    const rawStability = typeof body.stability === 'number' ? body.stability : 0.5;
    const similarity = typeof body.similarity === 'number' ? body.similarity : 0.78;

    const callEleven = async (targetVoiceId, modelToUse) => {
      const safeStability = normalizeStabilityForModel(rawStability, modelToUse);
      const voiceSettings =
        modelToUse === 'eleven_v3'
          ? { stability: safeStability, similarity_boost: similarity }
          : {
              stability: safeStability,
              similarity_boost: similarity,
              style: 0.2,
              use_speaker_boost: true
            };

      return fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(targetVoiceId)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'xi-api-key': apiKey,
            Accept: 'audio/mpeg'
          },
          body: JSON.stringify({
            text,
            model_id: modelToUse,
            voice_settings: voiceSettings
          })
        }
      );
    };

    // 1. Försök med vald röst och vald modell
    let elevenRes = await callEleven(voiceId, requestedModel);

    // 2. Om vald modell (t.ex. eleven_v3) ger 400/422, prova eleven_multilingual_v2
    if (!elevenRes.ok && requestedModel !== 'eleven_multilingual_v2') {
      elevenRes = await callEleven(voiceId, 'eleven_multilingual_v2');
    }

    // 3. Om Voice ID:t var arkiverat/ogiltigt (400/404), hämta automatiskt första tillgängliga röst på kontot
    if (!elevenRes.ok && (elevenRes.status === 400 || elevenRes.status === 404)) {
      try {
        const voicesRes = await fetch('https://api.elevenlabs.io/v1/voices', {
          headers: { 'xi-api-key': apiKey }
        });
        if (voicesRes.ok) {
          const vJson = await voicesRes.json();
          const available = Array.isArray(vJson.voices) ? vJson.voices : [];
          const picked =
            available.find(v => FALLBACK_VOICE_IDS.includes(v.voice_id)) ||
            available[0];
          if (picked?.voice_id && picked.voice_id !== voiceId) {
            voiceId = picked.voice_id;
            elevenRes = await callEleven(voiceId, requestedModel);
            if (!elevenRes.ok && requestedModel !== 'eleven_multilingual_v2') {
              elevenRes = await callEleven(voiceId, 'eleven_multilingual_v2');
            }
          }
        }
      } catch {
        // Fortsätt till felhantering nedan
      }
    }

    if (!elevenRes.ok) {
      const errText = await elevenRes.text();
      const friendlyMsg = extractElevenErrorMessage(errText, elevenRes.status);
      return res.status(elevenRes.status).json({
        error: friendlyMsg,
        details: errText
      });
    }

    const arrayBuffer = await elevenRes.arrayBuffer();
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.status(200).send(Buffer.from(arrayBuffer));
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Internt serverfel vid TTS.' });
  }
}
