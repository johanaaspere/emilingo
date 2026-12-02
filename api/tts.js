// Vercel Serverless Function: /api/tts
// VIKTIGT: Denna fil måste ligga i roten av ditt GitHub-repo: api/tts.js (bredvid package.json, INTE i src/)

const ALLOWED_EMAILS = [
  'emelie@aaspere.se',
  'emelie@aaspere.com',
  'emelieaasperese',
  'emelieaasperecom'
];

function isAuthorizedEmail(email) {
  return ALLOWED_EMAILS.includes(String(email || '').trim().toLowerCase());
}

function getServerApiKey() {
  return (
    process.env.ELEVENLABS_API_KEY ||
    process.env.VITE_ELEVENLABS_API_KEY ||
    ''
  ).trim();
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
          return res.status(vRes.status).json({ error: `ElevenLabs svarade ${vRes.status}` });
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
      defaultVoiceId: process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL',
      defaultModel: process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2'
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

    const voiceId = (body.voiceId || process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL').trim();
    const requestedModel = (body.modelId || process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2').trim();
    const stability = typeof body.stability === 'number' ? body.stability : 0.58;
    const similarity = typeof body.similarity === 'number' ? body.similarity : 0.78;

    const callEleven = async (modelToUse) => {
      return fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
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
            voice_settings: {
              stability,
              similarity_boost: similarity,
              style: 0.25,
              use_speaker_boost: true
            }
          })
        }
      );
    };

    let elevenRes = await callEleven(requestedModel);
    if (!elevenRes.ok && requestedModel !== 'eleven_multilingual_v2') {
      elevenRes = await callEleven('eleven_multilingual_v2');
    }

    if (!elevenRes.ok) {
      const errText = await elevenRes.text();
      return res.status(elevenRes.status).json({
        error: `ElevenLabs svarade ${elevenRes.status}`,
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
