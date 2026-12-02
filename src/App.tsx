// @ts-nocheck
tere_app.jsx
```react
// ... existing code ...
async function synthesizeElevenLabsEstonian(text, profile, useServerProxy = false, userEmail = '') {
  const apiKey = profile.elevenApiKey?.trim();
  const cleanVoiceId = (profile.elevenVoiceId || 'EXAVITQu4vr4xnSDxMaL').trim();
  const payload = {
    text,
    email: userEmail,
    voiceId: cleanVoiceId,
    modelId: profile.elevenModel || 'eleven_v3',
    stability: Number(profile.elevenStability ?? 0.58),
    similarity: Number(profile.elevenSimilarity ?? 0.78)
  };

  // 1. Om användaren klistrat in en egen nyckel lokalt kör vi direkt mot ElevenLabs
  if (apiKey) {
    const apiUrl = `[https://api.elevenlabs.io/v1/text-to-speech/$](https://api.elevenlabs.io/v1/text-to-speech/$){encodeURIComponent(cleanVoiceId)}`;
    const response = await fetchWithRetry(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': apiKey,
        Accept: 'audio/mpeg'
      },
      body: JSON.stringify({
        text: payload.text,
        model_id: payload.modelId,
        voice_settings: {
          stability: payload.stability,
          similarity_boost: payload.similarity,
          style: 0.25,
          use_speaker_boost: true
        }
      })
    });

    if (!response.ok) {
      throw new Error(`ElevenLabs svarade ${response.status} — kontrollera API-nyckel och Voice ID.`);
    }

    const audioBlob = await response.blob();
    return URL.createObjectURL(audioBlob);
  }

  // 2. Annars använder vi Vercels säkra /api/tts-endpoint när emelie@aaspere.com är inloggad
  if (useServerProxy) {
    const proxyRes = await fetchWithRetry('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!proxyRes.ok) {
      throw new Error(`ElevenLabs-rösten svarade ${proxyRes.status}`);
    }

    const audioBlob = await proxyRes.blob();
    return URL.createObjectURL(audioBlob);
  }

  throw new Error('ElevenLabs API-nyckel saknas.');
}

function useEstonianVoice(userEmail = '') {
  const [profile, setProfile] = useState(() => {
// ... existing code ...
  const [loadingId, setLoadingId] = useState(null);
  const [playingId, setPlayingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [elevenVoices, setElevenVoices] = useState([]);
  const [fetchingVoices, setFetchingVoices] = useState(false);
  const [serverElevenReady, setServerElevenReady] = useState(false);

  const audioRef = useRef(null);
  const cacheRef = useRef(new Map());
  const normalizedEmail = (userEmail || '').trim().toLowerCase();

  // Aktivera Vercels ELEVENLABS_API_KEY automatiskt när emelie@aaspere.com loggar in
  useEffect(() => {
    if (normalizedEmail !== 'emelie@aaspere.com') {
      setServerElevenReady(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/tts?check=1&email=${encodeURIComponent(normalizedEmail)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.configured) {
          setServerElevenReady(true);
          setProfile(prev => {
            if (prev.approved) return prev;
            return {
              ...prev,
              engine: 'elevenlabs',
              elevenVoiceId: prev.elevenVoiceId || data.defaultVoiceId || 'EXAVITQu4vr4xnSDxMaL',
              elevenModel: prev.elevenModel || data.defaultModel || 'eleven_v3'
            };
          });
        }
      } catch {
        // Kör vidare med lokal konfiguration eller Gemini TTS
      }
    })();
    return () => { cancelled = true; };
  }, [normalizedEmail]);

  useEffect(() => {
// ... existing code ...
  const fetchElevenVoices = useCallback(async () => {
    const key = profile.elevenApiKey?.trim();
    if (!key && !serverElevenReady) {
      setErrorMsg('Klistra in din ElevenLabs API-nyckel först.');
      return;
    }
    setFetchingVoices(true);
    setErrorMsg(null);
    try {
      const res = key
        ? await fetch('[https://api.elevenlabs.io/v1/voices](https://api.elevenlabs.io/v1/voices)', { headers: { 'xi-api-key': key } })
        : await fetch(`/api/tts?voices=1&email=${encodeURIComponent(normalizedEmail)}`);
      if (!res.ok) throw new Error(`ElevenLabs svarade ${res.status}`);
      const data = await res.json();
      setElevenVoices(Array.isArray(data.voices) ? data.voices : []);
    } catch (err) {
      setErrorMsg(err?.message || 'Kunde inte hämta röster från ElevenLabs.');
    } finally {
      setFetchingVoices(false);
    }
  }, [profile.elevenApiKey, serverElevenReady, normalizedEmail]);

  const speak = useCallback(async (text, options = {}) => {
    const cleanText = (text || '').trim();
    if (!cleanText) return;

    const slowOverride = Boolean(options.slow);
    const id = options.id || `${cleanText}::${slowOverride ? 'slow' : 'norm'}`;

    if (playingId === id) {
      stop();
      return;
    }

    stop();
    setErrorMsg(null);

    const speedObj = VOICE_SPEED_PRESETS.find(s => s.id === profile.speedPreset) || VOICE_SPEED_PRESETS[0];
    const targetRate = slowOverride ? 0.74 : speedObj.rate;
    const hasElevenAccess = Boolean(profile.elevenApiKey?.trim()) || serverElevenReady;
    const useEleven = profile.engine === 'elevenlabs' && hasElevenAccess;

    const cacheKey = useEleven
      ? `v3-el::${profile.elevenModel}::${profile.elevenVoiceId}::${cleanText}`
      : `v3-gm::${profile.geminiVoice}::${profile.speedPreset === 'slow' ? 'slow' : 'clear'}::${cleanText}`;

    try {
      let audioUrl = cacheRef.current.get(cacheKey);
      if (!audioUrl) {
        setLoadingId(id);
        if (useEleven) {
          try {
            audioUrl = await synthesizeElevenLabsEstonian(cleanText, profile, serverElevenReady, normalizedEmail);
          } catch {
            // Om gratiskrediterna i ElevenLabs tar slut faller vi automatiskt tillbaka till Gemini Estniska!
            audioUrl = await synthesizeGeminiEstonian(
              cleanText,
              profile.geminiVoice,
              profile.speedPreset === 'slow'
            );
          }
        } else {
          audioUrl = await synthesizeGeminiEstonian(
            cleanText,
            profile.geminiVoice,
            profile.speedPreset === 'slow'
          );
        }
        cacheRef.current.set(cacheKey, audioUrl);
      }

      setLoadingId(null);
// ... existing code ...
    } catch (err) {
      setLoadingId(null);
      setPlayingId(null);
      setErrorMsg(err?.message || 'Kunde inte generera naturligt estniskt uttal.');
    }
  }, [playingId, profile, serverElevenReady, normalizedEmail, stop]);

  const activeLabel = useMemo(() => {
    if (profile.engine === 'elevenlabs' && (profile.elevenApiKey?.trim() || serverElevenReady)) {
      return `ElevenLabs (${profile.elevenModel})`;
    }
    return `Gemini Estniska • ${profile.geminiVoice}`;
  }, [profile, serverElevenReady]);

  return {
    profile,
    activeLabel,
    serverElevenReady,
    loadingId,
// ... existing code ...
            ) : (
              <div style={cardGlass} className="p-3.5 rounded-2xl space-y-2.5">
                <div className="text-xs font-medium text-amber-200 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5"/> ElevenLabs-koppling
                </div>
                {voice.serverElevenReady && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-300/40 text-[11px] text-emerald-100">
                    ✓ Inloggad som emelie@aaspere.com — din ElevenLabs-nyckel är aktiv automatiskt!
                  </div>
                )}
                <input
                  type="password"
                  value={profile.elevenApiKey}
                  onChange={(e) => voice.updateProfile({ elevenApiKey: e.target.value })}
                  placeholder={voice.serverElevenReady ? 'Valfritt: klistra in egen xi-api-key...' : 'Klistra in xi-api-key...'}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950/75 border border-white/20 text-base sm:text-xs text-white outline-none focus:border-amber-300"
                />
// ... existing code ...
function AuthAccountModal({
  isOpen,
  onClose,
  user,
  cloudHandle,
  loggedInEmail,
  displayName,
  syncState,
  currentProgressPayload,
  onPinAccountSignedIn,
  onEmailAccountSignedIn,
  onSignOutAccount
}) {
  const [authTab, setAuthTab] = useState('email');
  const [mode, setMode] = useState('login');
  const [handleInput, setHandleInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  if (!isOpen) return null;

  const isPersonal = Boolean(cloudHandle || loggedInEmail || (user && !user.isAnonymous && user.email));
  const modalGlass = getAuroraGlass(88, true, 'smoke');
  const boxGlass = getAuroraGlass(72, false, 'fusion');
// ... existing code ...
  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setInfo('');
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErr('Ange en giltig e-postadress.');
      return;
    }
    if (passInput.trim().length < 4) {
      setErr('Lösenordet måste vara minst 4 tecken.');
      return;
    }

    setBusy(true);
    try {
      if (firebaseAuth) {
        if (mode === 'register') {
          await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, passInput);
          setInfo('Konto skapat och synkat!');
        } else {
          await signInWithEmailAndPassword(firebaseAuth, cleanEmail, passInput);
          setInfo('Välkommen tillbaka!');
        }
        onEmailAccountSignedIn(cleanEmail, null);
      } else {
        const passHash = await sha256Hex(`${cleanEmail}::${passInput.trim()}`);
        const localKey = `tere_local_email_${cleanEmail}`;
        const existingRaw = window.localStorage.getItem(localKey);

        if (mode === 'register') {
          if (existingRaw) {
            setErr('E-postadressen finns redan registrerad. Byt till "Logga in".');
            setBusy(false);
            return;
          }
          window.localStorage.setItem(localKey, JSON.stringify({
            email: cleanEmail,
            passHash,
            progress: currentProgressPayload
          }));
          onEmailAccountSignedIn(cleanEmail, currentProgressPayload);
          setInfo(
            cleanEmail === 'emelie@aaspere.com'
              ? 'Konto skapat! ElevenLabs-rösten är nu upplåst för emelie@aaspere.com.'
              : 'Konto skapat och framsteg sparade!'
          );
        } else {
          if (!existingRaw) {
            // Första gången emelie@aaspere.com loggar in direkt utan att klicka Skapa konto
            window.localStorage.setItem(localKey, JSON.stringify({
              email: cleanEmail,
              passHash,
              progress: currentProgressPayload
            }));
            onEmailAccountSignedIn(cleanEmail, currentProgressPayload);
            setInfo(
              cleanEmail === 'emelie@aaspere.com'
                ? 'Inloggad som emelie@aaspere.com! Din ElevenLabs-röst är nu aktiv.'
                : 'Inloggad och sparad!'
            );
          } else {
            const parsed = JSON.parse(existingRaw);
            if (parsed.passHash !== passHash) {
              setErr('Fel lösenord. Försök igen.');
              setBusy(false);
              return;
            }
            onEmailAccountSignedIn(cleanEmail, parsed.progress || null);
            setInfo(
              cleanEmail === 'emelie@aaspere.com'
                ? 'Välkommen Emelie! Din ElevenLabs-röst är nu aktiv.'
                : 'Inloggad! Dina framsteg har laddats.'
            );
          }
        }
      }
    } catch (error) {
      setErr(error?.message || 'E-postinloggningen misslyckades.');
    } finally {
      setBusy(false);
    }
  };

  return (
// ... existing code ...
        {isPersonal ? (
          <div style={boxGlass} className="rounded-2xl p-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/25 border border-emerald-300/45 flex items-center justify-center text-emerald-200 font-semibold">
                {(displayName || loggedInEmail || cloudHandle || user?.email || 'U')[0].toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-semibold text-white">
                  {displayName || loggedInEmail || cloudHandle || user?.email}
                </div>
                <div className="text-xs text-emerald-300 flex items-center gap-1 mt-0.5">
                  <Cloud className="w-3.5 h-3.5"/>
                  {(loggedInEmail || user?.email || '').toLowerCase() === 'emelie@aaspere.com'
                    ? 'ElevenLabs-röst upplåst & framsteg sparade'
                    : syncState === 'saving'
                    ? 'Sparar framsteg...'
                    : 'Alla XP, lektioner & inställningar är synkade'}
                </div>
              </div>
            </div>
// ... existing code ...
            <div className="grid grid-cols-2 gap-2 bg-white/8 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => { setAuthTab('email'); setErr(''); }}
                className={`py-2 rounded-xl text-xs font-medium transition ${
                  authTab === 'email' ? 'bg-white text-slate-950' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                E-post & Lösenord
              </button>
              <button
                type="button"
                onClick={() => { setAuthTab('pin'); setErr(''); }}
                className={`py-2 rounded-xl text-xs font-medium transition ${
                  authTab === 'pin' ? 'bg-white text-slate-950' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                Användarnamn + PIN
              </button>
            </div>
// ... existing code ...
  const [user, setUser] = useState(null);
  const [cloudHandle, setCloudHandle] = useState(() => {
    try { return window.localStorage.getItem('tere_cloud_handle') || ''; } catch { return ''; }
  });
  const [loggedInEmail, setLoggedInEmail] = useState(() => {
    try { return window.localStorage.getItem('tere_user_email') || ''; } catch { return ''; }
  });
  const [displayName, setDisplayName] = useState(() => {
    try { return window.localStorage.getItem('tere_display_name') || ''; } catch { return ''; }
  });
  const [syncState, setSyncState] = useState('local');
  const lastSyncedSigRef = useRef('');

  const activeUserEmail = (user && !user.isAnonymous && user.email) || loggedInEmail || '';
  const voice = useEstonianVoice(activeUserEmail);

  useEffect(() => {
// ... existing code ...
  const handlePinAccountSignedIn = (handle, name, loadedProgress) => {
    setCloudHandle(handle);
    setDisplayName(name);
    try {
      window.localStorage.setItem('tere_cloud_handle', handle);
      window.localStorage.setItem('tere_display_name', name);
    } catch {
      // Ignore
    }
    if (loadedProgress) hydrateFromCloudData(loadedProgress);
    setSyncState('synced');
  };

  const handleEmailAccountSignedIn = (email, loadedProgress) => {
    const clean = (email || '').trim().toLowerCase();
    const prettyName = clean.split('@')[0];
    setLoggedInEmail(clean);
    setDisplayName(prettyName);
    try {
      window.localStorage.setItem('tere_user_email', clean);
      window.localStorage.setItem('tere_display_name', prettyName);
    } catch {
      // Ignore
    }
    if (loadedProgress) hydrateFromCloudData(loadedProgress);
    setSyncState('synced');
  };

  const handleSignOutAccount = async () => {
    setCloudHandle('');
    setLoggedInEmail('');
    setDisplayName('');
    setSyncState('local');
    try {
      window.localStorage.removeItem('tere_cloud_handle');
      window.localStorage.removeItem('tere_user_email');
      window.localStorage.removeItem('tere_display_name');
    } catch {
      // Ignore
    }
    if (firebaseAuth && user && !user.isAnonymous) {
      try { await signOut(firebaseAuth); } catch { /* Ignore */ }
    }
  };
// ... existing code ...
  const isLoggedInPersonal = Boolean(cloudHandle || loggedInEmail || (user && !user.isAnonymous && user.email));
  const accountLabel = displayName || (loggedInEmail ? loggedInEmail.split('@')[0] : '') || cloudHandle || (user && !user.isAnonymous && user.email ? user.email.split('@')[0] : '');

  const fusionGlass = getAuroraGlass(glassIntensity, true, 'fusion');
// ... existing code ...
      <AuthAccountModal isOpen="{authModalOpen}" onClose="{()"> setAuthModalOpen(false)}
        user={user}
        cloudHandle={cloudHandle}
        loggedInEmail={loggedInEmail}
        displayName={displayName}
        syncState={syncState}
        currentProgressPayload={currentProgressPayload}
        onPinAccountSignedIn={handlePinAccountSignedIn}
        onEmailAccountSignedIn={handleEmailAccountSignedIn}
        onSignOutAccount={handleSignOutAccount}
      />
// ... existing code ...
      <AuthAccountModal isOpen="{authModalOpen}" onClose="{()"> setAuthModalOpen(false)}
        user={user}
        cloudHandle={cloudHandle}
        loggedInEmail={loggedInEmail}
        displayName={displayName}
        syncState={syncState}
        currentProgressPayload={currentProgressPayload}
        onPinAccountSignedIn={handlePinAccountSignedIn}
        onEmailAccountSignedIn={handleEmailAccountSignedIn}
        onSignOutAccount={handleSignOutAccount}
      />
// ... existing code ...
