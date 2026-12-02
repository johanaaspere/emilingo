// @ts-nocheck
import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from 'react';
import {
  Sparkles,
  Compass,
  Layers,
  BookOpen,
  MessageCircle,
  Mic,
  Flame,
  Star,
  Heart,
  Volume2,
  Search,
  Plus,
  X,
  ChevronDown,
  PanelLeft,
  Command,
  Check,
  Cloud,
  Zap,
  Play,
  Sliders,
  ArrowRight,
  RotateCcw,
  Award,
  Square,
  Lock,
  Unlock,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Key,
  HelpCircle,
  CheckCircle2,
  XCircle,
  User,
  LogIn,
  LogOut,
  Mail,
  UserPlus,
  Gift,
  Shuffle,
  Moon,
  Sun,
  RefreshCw,
  ChevronRight,
  Smartphone,
  Share,
  Home,
  Globe,
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';

// ============================================================================
// 1. FIREBASE & CLOUD HELPERS
// ============================================================================

const APP_ID = typeof __app_id !== 'undefined' ? __app_id : 'tere-estonian-app';

let firebaseAuth = null;
let firebaseDb = null;

try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    const parsedConfig =
      typeof __firebase_config === 'string'
        ? JSON.parse(__firebase_config)
        : __firebase_config;
    const fbApp = getApps().length ? getApps()[0] : initializeApp(parsedConfig);
    firebaseAuth = getAuth(fbApp);
    firebaseDb = getFirestore(fbApp);
  }
} catch {
  firebaseAuth = null;
  firebaseDb = null;
}

async function sha256Hex(text) {
  try {
    if (window.crypto?.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(text);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback hash below
  }
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }
  return `fallback_${Math.abs(hash).toString(16)}`;
}

// ============================================================================
// 2. TACTILE GLASS SOUND ENGINE
// ============================================================================

function playSound(type = 'tap', muted = false) {
  if (muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (type === 'tap') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === 'correct') {
      [587.33, 880, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.075, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.26);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.28);
      });
    } else if (type === 'wrong') {
      [310, 245].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.07, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.24);
      });
    } else if (type === 'spin') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.14);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === 'party' || type === 'complete') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(0.085, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.36);
      });
    }
  } catch {
    // Ignore autoplay restriction errors
  }
}

// ============================================================================
// 3. AURORA TWILIGHT GLASS SURFACE GENERATOR, MASCOT & STYLES
// ============================================================================

const TERE_GLASS_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap');

  .tere-glass-root {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', sans-serif;
    font-weight: 400;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-rendering: optimizeLegibility;
    letter-spacing: -0.005em;
  }

  @keyframes glassFloatSlow {
    0%, 100% { transform: translate3d(0px, 0px, 0) scale(1); }
    33% { transform: translate3d(24px, -18px, 0) scale(1.05); }
    66% { transform: translate3d(-16px, 14px, 0) scale(0.97); }
  }
  @keyframes glassFloatReverse {
    0%, 100% { transform: translate3d(0px, 0px, 0) scale(1); }
    50% { transform: translate3d(-24px, -20px, 0) scale(1.07); }
  }
  @keyframes glassSheenSweep {
    0% { transform: translateX(-140%) skewX(-22deg); }
    100% { transform: translateX(260%) skewX(-22deg); }
  }
  @keyframes eqBar {
    0%, 100% { transform: scaleY(0.32); }
    50% { transform: scaleY(1); }
  }
  @keyframes micPulseRing {
    0% { transform: scale(0.95); opacity: 0.75; }
    100% { transform: scale(1.55); opacity: 0; }
  }
  @keyframes tereConfettiFall {
    0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
    100% { transform: translateY(95vh) rotate(540deg); opacity: 0; }
  }

  .glass-btn {
    position: relative;
    overflow: hidden;
    transition: transform 200ms cubic-bezier(0.34, 1.56, 0.64, 1),
                box-shadow 200ms ease,
                background-color 180ms ease,
                border-color 180ms ease;
    will-change: transform;
  }
  .glass-btn:hover:not(:disabled) {
    transform: translateY(-1.5px) scale(1.015);
  }
  .glass-btn:active:not(:disabled) {
    transform: translateY(1px) scale(0.97);
  }
  .glass-btn::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 45%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.34), transparent);
    transform: translateX(-140%) skewX(-22deg);
    pointer-events: none;
  }
  .glass-btn:hover:not(:disabled)::after {
    animation: glassSheenSweep 750ms ease forwards;
  }
  .glass-btn-auto-sheen::after {
    animation: glassSheenSweep 3.6s ease-in-out infinite;
  }

  .glass-crisp {
    text-shadow: 0 1px 2px rgba(2, 6, 23, 0.45);
  }
`;

function getAuroraGlass(intensity = 72, elevated = false, variant = 'fusion') {
  const blurPx = Math.round(12 + (intensity / 100) * 24);
  if (variant === 'smoke') {
    const alpha = (0.62 + (intensity / 100) * 0.24).toFixed(2);
    return {
      background: `linear-gradient(145deg, rgba(14, 20, 40, ${alpha}) 0%, rgba(8, 12, 26, ${(
        Number(alpha) + 0.08
      ).toFixed(2)}) 100%)`,
      backdropFilter: `blur(${blurPx}px) saturate(185%)`,
      WebkitBackdropFilter: `blur(${blurPx}px) saturate(185%)`,
      border: '1px solid rgba(255, 255, 255, 0.2)',
      boxShadow: elevated
        ? '0 24px 54px -12px rgba(0, 0, 0, 0.65), inset 0 1px 1px rgba(255, 255, 255, 0.24)'
        : '0 10px 26px -8px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
    };
  }
  const alpha = (0.56 + (intensity / 100) * 0.24).toFixed(2);
  return {
    background: `linear-gradient(135deg, rgba(13, 23, 50, ${alpha}) 0%, rgba(19, 18, 44, ${(
      Number(alpha) + 0.06
    ).toFixed(2)}) 52%, rgba(9, 14, 32, ${(Number(alpha) + 0.1).toFixed(
      2
    )}) 100%)`,
    backdropFilter: `blur(${blurPx}px) saturate(195%)`,
    WebkitBackdropFilter: `blur(${blurPx}px) saturate(195%)`,
    border: '1px solid rgba(255, 255, 255, 0.22)',
    boxShadow: elevated
      ? '0 22px 52px -12px rgba(2, 6, 23, 0.6), inset 0 1px 1px rgba(255, 255, 255, 0.28)'
      : '0 10px 24px -8px rgba(2, 6, 23, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
  };
}

function PaasuMascot({ className = 'w-12 h-12', mood = 'happy' }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="paasuBodyGrad"
          x1="12"
          y1="10"
          x2="68"
          y2="70"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="55%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      <circle
        cx="40"
        cy="40"
        r="36"
        fill="url(#paasuBodyGrad)"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="2.5"
      />
      <path d="M18 54 L10 68 L26 60 Z" fill="#0F172A" />
      <path d="M62 54 L70 68 L54 60 Z" fill="#0F172A" />
      <ellipse cx="40" cy="52" rx="18" ry="15" fill="#F8FAFC" />
      <path
        d="M27 37 Q40 47 53 37 Q48 49 40 49 Q32 49 27 37 Z"
        fill="#E11D48"
      />
      {mood === 'cool' ? (
        <g>
          <rect
            x="22"
            y="25"
            width="15"
            height="9"
            rx="3"
            fill="#090D16"
            stroke="#38BDF8"
            strokeWidth="1.5"
          />
          <rect
            x="43"
            y="25"
            width="15"
            height="9"
            rx="3"
            fill="#090D16"
            stroke="#FBBF24"
            strokeWidth="1.5"
          />
          <line
            x1="37"
            y1="28"
            x2="43"
            y2="28"
            stroke="#E2E8F0"
            strokeWidth="2"
          />
        </g>
      ) : (
        <g>
          <circle cx="30" cy="29" r="4" fill="#FFFFFF" />
          <circle cx="50" cy="29" r="4" fill="#FFFFFF" />
          <circle cx="31" cy="29" r="2" fill="#0F172A" />
          <circle cx="51" cy="29" r="2" fill="#0F172A" />
        </g>
      )}
      <path d="M36 34 L44 34 L40 40 Z" fill="#FBBF24" />
      {mood === 'celebrate' && <circle cx="63" cy="18" r="4" fill="#FBBF24" />}
    </svg>
  );
}

// ============================================================================
// 4. NATURAL ESTONIAN AI VOICE ENGINE + ORTHOEPY LEXICON + APPROVAL & LOCK
// ============================================================================

const VOICE_LOCK_STORAGE_KEY = 'tere_approved_estonian_voice_v3';

const ESTONIAN_ORTHOEPY_LEXICON = {
  tere: {
    pron: 'TE-re',
    ipa: 'ˈte.re',
    note: 'Kort e, betoning på första stavelsen',
  },
  hommikust: {
    pron: 'HOM-mi-kust',
    ipa: 'ˈhom.mi.kust',
    note: 'Tydligt dubbelt m',
  },
  õhtust: {
    pron: 'ÅH-tust',
    ipa: 'ˈɤh.tust',
    note: 'Orundat mörkt õ i början',
  },
  head: { pron: 'HE-ad', ipa: 'ˈhe.ɑd', note: 'Två tydliga vokaler e-a' },
  aega: { pron: 'AE-ga', ipa: 'ˈɑe.ɡɑ', note: 'Diftong a-e' },
  ööd: { pron: 'ÖÖD', ipa: 'ˈøːd', note: 'Långt rundat ö' },
  tänan: {
    pron: 'TÄ-nan',
    ipa: 'ˈtæ.nɑn',
    note: 'Tydligt ä i första stavelsen',
  },
  aitäh: {
    pron: 'aj-TÄH',
    ipa: 'ɑiˈtæh',
    note: 'Ett av få estniska ord med betoning på andra stavelsen',
  },
  palun: { pron: 'PA-lun', ipa: 'ˈpɑ.lun', note: 'Kort a och kort u' },
  kuidas: { pron: 'KUI-das', ipa: 'ˈkui.dɑs', note: 'Diftong u-i' },
  läheb: { pron: 'LÄ-heb', ipa: 'ˈlæ.heb', note: 'Tydligt h mellan vokalerna' },
  hästi: { pron: 'HÄS-ti', ipa: 'ˈhæs.ti', note: 'Kort ä och tydligt s-t' },
  kohv: {
    pron: 'KÅHV',
    ipa: 'ˈkohv',
    note: 'Kort o + tydligt h och v på slutet',
  },
  kohvi: { pron: 'KÅH-vi', ipa: 'ˈkoh.vi', note: 'Partitiv/genitiv av kohv' },
  piim: { pron: 'PIIM', ipa: 'ˈpiːm', note: 'Långt i' },
  piimaga: { pron: 'PII-ma-ga', ipa: 'ˈpiː.mɑ.ɡɑ', note: 'Långt i + mjukt g' },
  vesi: { pron: 'VE-si', ipa: 'ˈve.si', note: 'Kort e och kort i' },
  vett: { pron: 'VETT', ipa: 'ˈvetː', note: 'Långt t på slutet' },
  tee: { pron: 'TEE', ipa: 'ˈteː', note: 'Långt e' },
  teed: { pron: 'TEED', ipa: 'ˈteːd', note: 'Långt e + d' },
  kaneelisai: {
    pron: 'ka-NEE-li-saj',
    ipa: 'kɑˈneː.li.sɑi',
    note: 'Långt e, avslutas med diftong aj',
  },
  kaneelisaia: {
    pron: 'ka-NEE-li-saj-a',
    ipa: 'kɑˈneː.li.sɑi.ɑ',
    note: 'Partitiv av kaneelisai',
  },
  üks: { pron: 'YKS', ipa: 'ˈyks', note: 'Ü uttalas exakt som svenskt y' },
  kaks: { pron: 'KAKS', ipa: 'ˈkɑks', note: 'Kort a och tydligt ks' },
  viis: { pron: 'VIIS', ipa: 'ˈviːs', note: 'Långt i' },
  kaheksa: { pron: 'KA-hek-sa', ipa: 'ˈkɑ.hek.sɑ', note: 'Tydligt h i mitten' },
  rootsi: { pron: 'ROOT-si', ipa: 'ˈroːt.si', note: 'Långt o' },
  rootsist: {
    pron: 'ROOT-sist',
    ipa: 'ˈroːt.sist',
    note: 'Långt o + tydligt -st',
  },
  eesti: { pron: 'EES-ti', ipa: 'ˈeːs.ti', note: 'Långt e' },
  eestis: {
    pron: 'EES-tis',
    ipa: 'ˈeːs.tis',
    note: 'Långt e + -s (i Estland)',
  },
  keelt: { pron: 'KEELT', ipa: 'ˈkeːlt', note: 'Långt e + tydligt lt' },
  õpin: {
    pron: 'Å-pin',
    ipa: 'ˈɤ.pin',
    note: 'Orundat mörkt õ i första stavelsen',
  },
  õun: { pron: 'ÅJN', ipa: 'ˈɤun', note: 'Orundat mörkt õ + u + n' },
  õuna: { pron: 'ÅJ-na', ipa: 'ˈɤu.nɑ', note: 'Partitiv av õun' },
  õues: { pron: 'ÅJ-es', ipa: 'ˈɤu.es', note: 'Orundat mörkt õ + u + es' },
  sõber: { pron: 'SÅ-ber', ipa: 'ˈsɤ.ber', note: 'Orundat mörkt õ (inte ö!)' },
  sõbraga: {
    pron: 'SÅB-ra-ga',
    ipa: 'ˈsɤb.rɑ.ɡɑ',
    note: 'Orundat õ + tydligt r',
  },
  sööb: { pron: 'SÖÖB', ipa: 'ˈsøːb', note: 'Långt rundat svenskt ö' },
  söön: { pron: 'SÖÖN', ipa: 'ˈsøːn', note: 'Långt rundat svenskt ö' },
  joon: { pron: 'JOON', ipa: 'ˈjoːn', note: 'Långt o' },
  jõin: { pron: 'JÅJN', ipa: 'ˈjɤin', note: 'Orundat mörkt õ + i + n' },
  sõin: { pron: 'SÅJN', ipa: 'ˈsɤin', note: 'Orundat mörkt õ + i + n' },
  käisin: { pron: 'KÄJ-sin', ipa: 'ˈkæi.sin', note: 'Tydlig diftong ä-i' },
  tallinn: {
    pron: 'TAL-linn',
    ipa: 'ˈtɑl.linː',
    note: 'Betoning på första stavelsen, långt l och n',
  },
  tallinnas: { pron: 'TAL-lin-nas', ipa: 'ˈtɑl.lin.nɑs', note: 'I Tallinn' },
  tallinnasse: {
    pron: 'TAL-lin-nas-se',
    ipa: 'ˈtɑl.lin.nɑs.se',
    note: 'Till Tallinn — fyra tydliga stavelser',
  },
  vanalinn: { pron: 'VA-na-linn', ipa: 'ˈvɑ.nɑ.linː', note: 'Gamla stan' },
  vanalinnas: {
    pron: 'VA-na-lin-nas',
    ipa: 'ˈvɑ.nɑ.lin.nɑs',
    note: 'I Gamla stan',
  },
  sadam: { pron: 'SA-dam', ipa: 'ˈsɑ.dɑm', note: 'Kort a i båda stavelserna' },
  sadamasse: {
    pron: 'SA-da-mas-se',
    ipa: 'ˈsɑ.dɑ.mɑs.se',
    note: 'Till hamnen',
  },
  sadamast: { pron: 'SA-da-mast', ipa: 'ˈsɑ.dɑ.mɑst', note: 'Från hamnen' },
  vabandust: {
    pron: 'VA-ban-dust',
    ipa: 'ˈvɑ.bɑn.dust',
    note: 'Betoning på VA-',
  },
  aeglasemalt: {
    pron: 'AEG-la-se-malt',
    ipa: 'ˈɑeɡ.lɑ.se.mɑlt',
    note: 'Långsammare — tydlig a-e-diftong',
  },
  räägi: { pron: 'RÄÄ-gi', ipa: 'ˈræː.ɡi', note: 'Långt ä' },
  räägime: { pron: 'RÄÄ-gi-me', ipa: 'ˈræː.ɡi.me', note: 'Långt ä + mjukt g' },
  meeldiv: { pron: 'MEEL-div', ipa: 'ˈmeːl.div', note: 'Långt e' },
  tutvuda: {
    pron: 'TUT-vu-da',
    ipa: 'ˈtut.vu.dɑ',
    note: 'Kort u och tydligt t-v',
  },
  sõidan: { pron: 'SÅJ-dan', ipa: 'ˈsɤi.dɑn', note: 'Orundat mörkt õ + i' },
  sõidab: { pron: 'SÅJ-dab', ipa: 'ˈsɤi.dɑb', note: 'Orundat mörkt õ + i' },
  päike: { pron: 'PÄJ-ke', ipa: 'ˈpæi.ke', note: 'Tydlig ä-i-diftong' },
  paistab: { pron: 'PAJS-tab', ipa: 'ˈpɑis.tɑb', note: 'Tydlig a-i-diftong' },
  sajab: { pron: 'SA-jab', ipa: 'ˈsɑ.jɑb', note: 'Kort a + tydligt j' },
  vihma: { pron: 'VIH-ma', ipa: 'ˈvih.mɑ', note: 'Tydligt h före m' },
  lund: { pron: 'LUND', ipa: 'ˈlund', note: 'Kort u' },
  külm: { pron: 'KYLM', ipa: 'ˈkylm', note: 'Ü = svenskt y' },
  soe: { pron: 'SÅ-e', ipa: 'ˈso.e', note: 'Två stavelser: so-e' },
  suvi: { pron: 'SU-vi', ipa: 'ˈsu.vi', note: 'Kort u och kort i' },
  suvel: { pron: 'SU-vel', ipa: 'ˈsu.vel', note: 'På sommaren' },
  sügis: { pron: 'SY-gis', ipa: 'ˈsy.ɡis', note: 'Ü = svenskt y' },
  kevad: { pron: 'KE-vad', ipa: 'ˈke.vɑd', note: 'Kort e och kort a' },
  talv: { pron: 'TALV', ipa: 'ˈtɑlv', note: 'Kort a + tydligt lv' },
  sauna: { pron: 'SAU-na', ipa: 'ˈsɑu.nɑ', note: 'Diftong a-u' },
  pood: { pron: 'POOD', ipa: 'ˈpoːd', note: 'Långt o' },
  poes: { pron: 'PÅ-es', ipa: 'ˈpo.es', note: 'Två stavelser: po-es' },
  tuba: { pron: 'TU-ba', ipa: 'ˈtu.bɑ', note: 'Kort u' },
  toas: { pron: 'TÅ-as', ipa: 'ˈto.ɑs', note: 'Två stavelser: to-as' },
  loen: { pron: 'LÅ-en', ipa: 'ˈlo.en', note: 'Två stavelser: lo-en' },
  raamatut: {
    pron: 'RAA-ma-tut',
    ipa: 'ˈrɑː.mɑ.tut',
    note: 'Långt a i första stavelsen',
  },
  näen: { pron: 'NÄ-en', ipa: 'ˈnæ.en', note: 'Två stavelser: nä-en' },
  pean: { pron: 'PE-an', ipa: 'ˈpe.ɑn', note: 'Två stavelser: pe-an' },
  valutab: {
    pron: 'VA-lu-tab',
    ipa: 'ˈvɑ.lu.tɑb',
    note: 'Betoning på första stavelsen',
  },
  terveks: {
    pron: 'TER-veks',
    ipa: 'ˈter.veks',
    note: 'Rullande r + tydligt ks',
  },
  esmaspäeval: {
    pron: 'ES-mas-päe-val',
    ipa: 'ˈes.mɑs.pæe.vɑl',
    note: 'På måndag',
  },
  reedel: { pron: 'REE-del', ipa: 'ˈreː.del', note: 'Långt e' },
  laupäeval: { pron: 'LAU-päe-val', ipa: 'ˈlɑu.pæe.vɑl', note: 'På lördag' },
  nädalavahetusel: {
    pron: 'NÄ-da-la-va-he-tu-sel',
    ipa: 'ˈnæ.dɑ.lɑ.vɑ.he.tu.sel',
    note: 'I helgen',
  },
  toimub: {
    pron: 'TOJ-mob',
    ipa: 'ˈtoi.mub',
    note: 'Tydlig oi-diftong (som "skoj") + kort o/u i -mub (aldrig "tellemab")',
  },
  jou: { pron: 'JÅW', ipa: 'ˈjou', note: 'Ungdomligt "tja!" (diftong o-u)' },
  tsau: { pron: 'TJAO', ipa: 'ˈtʃɑu', note: 'Mjukt tj-ljud + au' },
  tšau: { pron: 'TJAO', ipa: 'ˈtʃɑu', note: 'Mjukt tj-ljud + au' },
  tšauki: { pron: 'TJAO-ki', ipa: 'ˈtʃɑu.ki', note: 'Mjukt tj-ljud + ki' },
  sõps: { pron: 'SÅPS', ipa: 'ˈsɤps', note: 'Orundat mörkt õ + tydligt ps' },
  davai: {
    pron: 'da-VAJ',
    ipa: 'dɑˈvɑi',
    note: 'Betoning på andra stavelsen -vaj',
  },
  tšillime: {
    pron: 'TJIL-li-me',
    ipa: 'ˈtʃil.li.me',
    note: 'Mjukt tj + dubbelt l',
  },
  täiesti: { pron: 'TÄJ-es-ti', ipa: 'ˈtæi.es.ti', note: 'Tydlig ä-i-diftong' },
  lamp: { pron: 'LAMP', ipa: 'ˈlɑmp', note: 'Kort a + tydligt mp' },
  suva: { pron: 'SU-va', ipa: 'ˈsu.vɑ', note: 'Kort u och kort a' },
  savi: { pron: 'SA-vi', ipa: 'ˈsɑ.vi', note: 'Kort a och kort i' },
  timm: { pron: 'TIMM', ipa: 'ˈtimː', note: 'Långt m på slutet' },
  ülikõva: {
    pron: 'Y-li-kå-va',
    ipa: 'ˈy.li.kɤ.vɑ',
    note: 'Ü = svenskt y, mörkt orundat õ i -kõ-',
  },
  räigelt: {
    pron: 'RÄJ-gelt',
    ipa: 'ˈræi.ɡelt',
    note: 'Tydlig ä-i-diftong + hårt g',
  },
  täiega: { pron: 'TÄJ-e-ga', ipa: 'ˈtæi.e.ɡɑ', note: 'Tydlig ä-i-diftong' },
  päriselt: {
    pron: 'PÄ-ri-selt',
    ipa: 'ˈpæ.ri.selt',
    note: 'Kort ä + rullande r',
  },
  kõht: { pron: 'KÅHT', ipa: 'ˈkɤht', note: 'Orundat mörkt õ + tydligt ht' },
  tühi: { pron: 'TY-hi', ipa: 'ˈty.hi', note: 'Ü = svenskt y + tydligt h' },
  laip: { pron: 'LAJP', ipa: 'ˈlɑip', note: 'Tydlig a-i-diftong' },
  nagu: { pron: 'NA-gu', ipa: 'ˈnɑ.ɡu', note: 'Kort a + mjukt g' },
};

function autoSyllabifyEstonianWord(word) {
  const clean = word.toLowerCase();
  if (ESTONIAN_ORTHOEPY_LEXICON[clean]) {
    return ESTONIAN_ORTHOEPY_LEXICON[clean];
  }

  const vowels = 'aeiouõäöü';
  const syllables = [];
  let current = '';

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1] || '';
    const next2 = clean[i + 2] || '';
    current += ch;

    if (vowels.includes(ch)) {
      if (next && vowels.includes(next)) {
        const pair = ch + next;
        const diphthongs = [
          'aa',
          'ee',
          'ii',
          'oo',
          'uu',
          'õõ',
          'ää',
          'öö',
          'üü',
          'ai',
          'ei',
          'oi',
          'ui',
          'õi',
          'äi',
          'öi',
          'üi',
          'au',
          'eu',
          'iu',
          'ou',
          'õu',
          'äu',
          'ae',
          'oe',
          'õe',
          'äe',
          'ea',
          'oa',
          'õa',
          'äa',
        ];
        if (diphthongs.includes(pair)) {
          continue;
        } else {
          syllables.push(current);
          current = '';
        }
      } else if (next && !vowels.includes(next)) {
        if (next2 && vowels.includes(next2)) {
          syllables.push(current);
          current = '';
        }
      }
    }
  }
  if (current) {
    if (syllables.length > 0 && ![...current].some((c) => vowels.includes(c))) {
      syllables[syllables.length - 1] += current;
    } else {
      syllables.push(current);
    }
  }

  const toSwedishPhonetic = (syl, isFirst) => {
    let s = syl
      .replace(/tš/g, 'tj')
      .replace(/š/g, 'sj')
      .replace(/ž/g, 'sj')
      .replace(/ü/g, 'y')
      .replace(/õ/g, 'å')
      .replace(/oi/g, 'oj')
      .replace(/ai/g, 'aj')
      .replace(/ei/g, 'ej')
      .replace(/äi/g, 'äj')
      .replace(/õi/g, 'åj');
    return isFirst ? s.toUpperCase() : s;
  };

  const toIpa = (w) =>
    w
      .replace(/tš/g, 'tʃ')
      .replace(/š/g, 'ʃ')
      .replace(/ž/g, 'ʒ')
      .replace(/aa/g, 'ɑː')
      .replace(/ee/g, 'eː')
      .replace(/ii/g, 'iː')
      .replace(/oo/g, 'oː')
      .replace(/uu/g, 'uː')
      .replace(/õõ/g, 'ɤː')
      .replace(/ää/g, 'æː')
      .replace(/öö/g, 'øː')
      .replace(/üü/g, 'yː')
      .replace(/a/g, 'ɑ')
      .replace(/õ/g, 'ɤ')
      .replace(/ä/g, 'æ')
      .replace(/ö/g, 'ø')
      .replace(/ü/g, 'y');

  const pron = syllables
    .map((s, idx) => toSwedishPhonetic(s, idx === 0))
    .join('-');
  const ipa = 'ˈ' + syllables.map(toIpa).join('.');
  return { pron, ipa, note: null };
}

function analyzeEstonianPronunciation(text) {
  const raw = (text || '').trim();
  if (!raw) return { guideLine: '', ipaLine: '', notes: [] };

  const tokens = raw.split(/\s+/);
  const pronWords = [];
  const ipaWords = [];
  const notes = [];

  tokens.forEach((tok) => {
    const match = tok.match(
      /^([^a-zA-ZõäöüÕÄÖÜšžŠŽ]*)([a-zA-ZõäöüÕÄÖÜšžŠŽ]+)([^a-zA-ZõäöüÕÄÖÜšžŠŽ]*)$/
    );
    if (!match) {
      pronWords.push(tok);
      return;
    }
    const [, lead, core, trail] = match;
    const info = autoSyllabifyEstonianWord(core);
    pronWords.push(`${lead}${info.pron}${trail}`);
    ipaWords.push(info.ipa);
    if (info.note && notes.length < 3) {
      notes.push({ word: core, pron: info.pron, note: info.note });
    }
  });

  return {
    guideLine: pronWords.join(' '),
    ipaLine: ipaWords.length ? `/${ipaWords.join(' ')}/` : '',
    notes,
  };
}

function PronunciationGuideBadge({ text, compact = false }) {
  const analysis = useMemo(() => analyzeEstonianPronunciation(text), [text]);
  if (!analysis.guideLine) return null;

  if (compact) {
    return (
      <div className="text-[11px] text-sky-200/90 font-normal flex flex-wrap items-center gap-1.5">
        <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-300/30 text-[10px] font-medium text-sky-200">
          Uttal
        </span>
        <span className="font-medium text-sky-100">{analysis.guideLine}</span>
        {analysis.ipaLine && (
          <span className="text-slate-400">{analysis.ipaLine}</span>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-sky-950/45 border border-sky-300/25 px-3 py-2 space-y-1">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="px-2 py-0.5 rounded-md bg-sky-500/25 text-sky-200 font-medium text-[11px]">
          Uttal
        </span>
        <span className="font-medium text-white tracking-wide">
          {analysis.guideLine}
        </span>
        {analysis.ipaLine && (
          <span className="text-[11px] text-slate-300">{analysis.ipaLine}</span>
        )}
      </div>
      {analysis.notes.length > 0 && (
        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-amber-200/90">
          {analysis.notes.map((n, idx) => (
            <span key={idx}>
              • <strong className="font-medium">{n.word}</strong> ({n.pron}):{' '}
              {n.note}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

const ESTONIAN_GEMINI_VOICES = [
  { id: 'Kore', label: 'Kore', desc: 'Kristallklar & tydlig (Rekommenderad)' },
  { id: 'Aoede', label: 'Aoede', desc: 'Mjuk, naturlig Tallinn-vardagsröst' },
  { id: 'Sulafat', label: 'Sulafat', desc: 'Varm & lugn med tydliga vokaler' },
  { id: 'Puck', label: 'Puck', desc: 'Ungdomlig & pigg samtalston' },
  { id: 'Charon', label: 'Charon', desc: 'Djup, exakt studioröst' },
];

const VOICE_SPEED_PRESETS = [
  { id: 'clear', label: 'Extra tydlig', rate: 0.92 },
  { id: 'natural', label: 'Naturlig fart', rate: 1.0 },
  { id: 'slow', label: 'Lugn inlärning', rate: 0.78 },
];

const VOICE_TEST_PHRASES = [
  {
    et: 'Jou sõps, mis toimub?',
    sv: 'Tja polare, vad händer? (toimub = TOJ-mob)',
    tag: 'Ungdom & toimub',
  },
  {
    et: 'Tere hommikust! Kuidas sul läheb?',
    sv: 'God morgon! Hur mår du?',
    tag: 'A1 Hälsning',
  },
  {
    et: 'Üks kohv piimaga, palun.',
    sv: 'En kaffe med mjölk, tack.',
    tag: 'A1 Kafé',
  },
  {
    et: 'Sõber sööb õuna õues.',
    sv: 'Vännen äter äpple utomhus.',
    tag: 'Õ & Ö',
  },
  {
    et: 'Eile ma käisin Tallinnas ja jõin kohvi.',
    sv: 'Igår åkte jag till Tallinn och drack kaffe.',
    tag: 'A2 Imperfekt',
  },
];

const DEFAULT_VOICE_PROFILE = {
  engine: 'gemini',
  geminiVoice: 'Kore',
  speedPreset: 'clear',
  elevenApiKey: '',
  elevenModel: 'eleven_v3',
  elevenVoiceId: 'EXAVITQu4vr4xnSDxMaL',
  elevenStability: 0.58,
  elevenSimilarity: 0.78,
  approved: false,
  approvedAt: null,
};

function base64ToArrayBuffer(base64) {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function pcm16ToWavBlob(pcm16, sampleRate = 24000) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = pcm16.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < pcm16.length; i++, offset += 2) {
    view.setInt16(offset, pcm16[i], true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

async function fetchWithRetry(url, options, maxRetries = 3) {
  let delay = 900;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      if (response.ok || (response.status < 500 && response.status !== 429)) {
        return response;
      }
      if (attempt === maxRetries) return response;
    } catch (err) {
      if (attempt === maxRetries) throw err;
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
    delay *= 2;
  }
  throw new Error('Kunde inte nå rösttjänsten.');
}

async function synthesizeGeminiEstonian(text, voiceName, slowStyle = false) {
  const apiKey = '';
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;

  const analysis = analyzeEstonianPronunciation(text);
  const tempoCue = slowStyle
    ? 'Speak slowly, deliberately, and very clearly with distinct syllable breaks'
    : 'Speak naturally, warmly, and clearly at a steady pace';

  const instruction = `Audio style: Native Estonian (et-EE) speaker from Tallinn. ${tempoCue}. Use pure Estonian phonology: primary stress on the first syllable of each word, unrounded back vowel õ (/ɤ/), front rounded ü (/y/), crisp Estonian diphthongs (such as oi = /oi/ in toimub, never English schwas or vowel reduction), and accurate vowel/consonant lengths.
[Silent Estonian IPA phonetic guide - follow these sounds strictly, do NOT read brackets aloud: ${analysis.ipaLine}]
Speak ONLY the following Estonian text aloud:
${text}`;

  const payload = {
    contents: [{ parts: [{ text: instruction }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voiceName || 'Kore' },
        },
      },
    },
    model: 'gemini-2.5-flash-preview-tts',
  };

  const response = await fetchWithRetry(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Gemini rösttjänst svarade ${response.status}`);
  }

  const result = await response.json();
  const part = result?.candidates?.[0]?.content?.parts?.find(
    (p) => p?.inlineData?.data
  );
  const audioData = part?.inlineData?.data;
  const mimeType = part?.inlineData?.mimeType || 'audio/L16;rate=24000';

  if (!audioData || !mimeType.startsWith('audio/')) {
    throw new Error('Inget ljud returnerades från Gemini TTS.');
  }

  const rateMatch = mimeType.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
  const pcmBuffer = base64ToArrayBuffer(audioData);
  const pcm16 = new Int16Array(pcmBuffer);
  const wavBlob = pcm16ToWavBlob(pcm16, sampleRate);
  return URL.createObjectURL(wavBlob);
}

async function synthesizeElevenLabsEstonian(text, profile) {
  const apiKey = profile.elevenApiKey?.trim();
  if (!apiKey) throw new Error('ElevenLabs API-nyckel saknas.');
  const cleanVoiceId = (profile.elevenVoiceId || 'EXAVITQu4vr4xnSDxMaL').trim();
  const apiUrl = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
    cleanVoiceId
  )}`;

  const response = await fetchWithRetry(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'xi-api-key': apiKey,
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: profile.elevenModel || 'eleven_v3',
      voice_settings: {
        stability: Number(profile.elevenStability ?? 0.58),
        similarity_boost: Number(profile.elevenSimilarity ?? 0.78),
        style: 0.25,
        use_speaker_boost: true,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(
      `ElevenLabs svarade ${response.status} — kontrollera API-nyckel och Voice ID.`
    );
  }

  const audioBlob = await response.blob();
  return URL.createObjectURL(audioBlob);
}

function useEstonianVoice() {
  const [profile, setProfile] = useState(() => {
    try {
      const saved = window.localStorage.getItem(VOICE_LOCK_STORAGE_KEY);
      if (saved) return { ...DEFAULT_VOICE_PROFILE, ...JSON.parse(saved) };
    } catch {
      // Ignore storage error
    }
    return DEFAULT_VOICE_PROFILE;
  });

  const [loadingId, setLoadingId] = useState(null);
  const [playingId, setPlayingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [elevenVoices, setElevenVoices] = useState([]);
  const [fetchingVoices, setFetchingVoices] = useState(false);

  const audioRef = useRef(null);
  const cacheRef = useRef(new Map());

  useEffect(() => {
    try {
      window.localStorage.setItem(
        VOICE_LOCK_STORAGE_KEY,
        JSON.stringify(profile)
      );
    } catch {
      // Ignore storage error
    }
  }, [profile]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingId(null);
    setLoadingId(null);
  }, []);

  const updateProfile = useCallback((patch) => {
    setProfile((prev) => {
      if (prev.approved && patch.approved !== false) return prev;
      return { ...prev, ...patch };
    });
    setErrorMsg(null);
  }, []);

  const hydrateCloudConfig = useCallback((cloudPrefs) => {
    if (!cloudPrefs || typeof cloudPrefs !== 'object') return;
    setProfile((prev) => {
      if (prev.approved && !cloudPrefs.approved) return prev;
      return {
        ...prev,
        engine: cloudPrefs.engine || prev.engine,
        geminiVoice: cloudPrefs.geminiVoice || prev.geminiVoice,
        speedPreset: cloudPrefs.speedPreset || prev.speedPreset,
        elevenModel: cloudPrefs.elevenModel || prev.elevenModel,
        elevenVoiceId: cloudPrefs.elevenVoiceId || prev.elevenVoiceId,
        approved:
          typeof cloudPrefs.approved === 'boolean'
            ? cloudPrefs.approved
            : prev.approved,
      };
    });
  }, []);

  const approveAndLock = useCallback(() => {
    playSound('correct', false);
    setProfile((prev) => ({
      ...prev,
      approved: true,
      approvedAt: new Date().toISOString(),
    }));
  }, []);

  const unlockProfile = useCallback(() => {
    playSound('tap', false);
    setProfile((prev) => ({
      ...prev,
      approved: false,
    }));
  }, []);

  const fetchElevenVoices = useCallback(async () => {
    const key = profile.elevenApiKey?.trim();
    if (!key) {
      setErrorMsg('Klistra in din ElevenLabs API-nyckel först.');
      return;
    }
    setFetchingVoices(true);
    setErrorMsg(null);
    try {
      const res = await fetch('https://api.elevenlabs.io/v1/voices', {
        headers: { 'xi-api-key': key },
      });
      if (!res.ok) throw new Error(`ElevenLabs svarade ${res.status}`);
      const data = await res.json();
      setElevenVoices(Array.isArray(data.voices) ? data.voices : []);
    } catch (err) {
      setErrorMsg(err?.message || 'Kunde inte hämta röster från ElevenLabs.');
    } finally {
      setFetchingVoices(false);
    }
  }, [profile.elevenApiKey]);

  const speak = useCallback(
    async (text, options = {}) => {
      const cleanText = (text || '').trim();
      if (!cleanText) return;

      const slowOverride = Boolean(options.slow);
      const id =
        options.id || `${cleanText}::${slowOverride ? 'slow' : 'norm'}`;

      if (playingId === id) {
        stop();
        return;
      }

      stop();
      setErrorMsg(null);

      const speedObj =
        VOICE_SPEED_PRESETS.find((s) => s.id === profile.speedPreset) ||
        VOICE_SPEED_PRESETS[0];
      const targetRate = slowOverride ? 0.74 : speedObj.rate;
      const useEleven =
        profile.engine === 'elevenlabs' &&
        Boolean(profile.elevenApiKey?.trim());

      const cacheKey = useEleven
        ? `v3-el::${profile.elevenModel}::${profile.elevenVoiceId}::${cleanText}`
        : `v3-gm::${profile.geminiVoice}::${
            profile.speedPreset === 'slow' ? 'slow' : 'clear'
          }::${cleanText}`;

      try {
        let audioUrl = cacheRef.current.get(cacheKey);
        if (!audioUrl) {
          setLoadingId(id);
          if (useEleven) {
            audioUrl = await synthesizeElevenLabsEstonian(cleanText, profile);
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
        const audio = new Audio(audioUrl);
        audio.playbackRate = targetRate;
        if ('preservesPitch' in audio) audio.preservesPitch = true;
        if ('webkitPreservesPitch' in audio) audio.webkitPreservesPitch = true;

        audioRef.current = audio;
        setPlayingId(id);

        audio.onended = () =>
          setPlayingId((curr) => (curr === id ? null : curr));
        audio.onerror = () => {
          setPlayingId((curr) => (curr === id ? null : curr));
          setErrorMsg(
            'Kunde inte spela upp ljudet. Klicka igen för att prova på nytt.'
          );
        };

        await audio.play();
      } catch (err) {
        setLoadingId(null);
        setPlayingId(null);
        setErrorMsg(
          err?.message || 'Kunde inte generera naturligt estniskt uttal.'
        );
      }
    },
    [playingId, profile, stop]
  );

  const activeLabel = useMemo(() => {
    if (profile.engine === 'elevenlabs' && profile.elevenApiKey?.trim()) {
      return `ElevenLabs (${profile.elevenModel})`;
    }
    return `Gemini Estniska • ${profile.geminiVoice}`;
  }, [profile]);

  return {
    profile,
    activeLabel,
    loadingId,
    playingId,
    errorMsg,
    clearError: () => setErrorMsg(null),
    speak,
    stop,
    updateProfile,
    hydrateCloudConfig,
    approveAndLock,
    unlockProfile,
    elevenVoices,
    fetchingVoices,
    fetchElevenVoices,
  };
}

function SpeakButtons({
  text,
  voice,
  size = 'md',
  showSlow = true,
  idPrefix = '',
}) {
  const normId = `${idPrefix}${text}::norm`;
  const slowId = `${idPrefix}${text}::slow`;

  const isLoadingNorm = voice?.loadingId === normId;
  const isPlayingNorm = voice?.playingId === normId;
  const isLoadingSlow = voice?.loadingId === slowId;
  const isPlayingSlow = voice?.playingId === slowId;

  const pad = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs';

  return (
    <div className="inline-flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          voice?.speak(text, { slow: false, id: normId });
        }}
        className={`glass-btn ${pad} rounded-2xl font-medium inline-flex items-center gap-1.5 bg-sky-500/28 hover:bg-sky-500/40 text-white border border-sky-200/40 shadow-[0_6px_18px_rgba(14,165,233,0.22)] touch-manipulation`}
        title={`Lyssna (${voice?.activeLabel || 'AI'})`}
      >
        {isLoadingNorm ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : isPlayingNorm ? (
          <span className="flex items-end gap-0.5 h-3 w-3.5 justify-center">
            {[0, 120, 240, 80].map((delay, i) => (
              <span
                key={i}
                className="w-0.5 h-full rounded-full bg-sky-100"
                style={{
                  animation: `eqBar 0.55s ease-in-out ${delay}ms infinite`,
                }}
              />
            ))}
          </span>
        ) : (
          <Volume2 className="w-3.5 h-3.5" />
        )}
        <span>
          {isLoadingNorm ? 'Laddar...' : isPlayingNorm ? 'Spelar' : 'Lyssna'}
        </span>
      </button>

      {showSlow && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            voice?.speak(text, { slow: true, id: slowId });
          }}
          className={`glass-btn ${pad} rounded-2xl font-medium inline-flex items-center gap-1 border touch-manipulation ${
            isPlayingSlow
              ? 'bg-emerald-500/35 text-emerald-100 border-emerald-300/60'
              : 'bg-white/10 hover:bg-white/20 text-slate-100 border-white/20'
          }`}
          title="Spela långsamt (0.74x)"
        >
          {isLoadingSlow ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <span>0.74x</span>
          )}
        </button>
      )}
    </div>
  );
}

// ============================================================================
// 5. CURRICULUM DATA: 12 UNITS (A1 → A2), 36 LESSONS, 144 EXERCISES
// ============================================================================

const UNITS = [
  {
    id: 'u1',
    number: 1,
    level: 'A1',
    title: 'Sjögrannar & Hälsningar',
    subtitle: 'Delade ord över Östersjön & dina första fraser',
    accent: '#38BDF8',
    guide: {
      summary:
        'Sverige och Estland har delat historia runt Östersjön i över tusen år. Därför känner du redan igen hundratals estniska ord!',
      rules: [
        {
          title: 'Betoning på första stavelsen',
          text: 'Precis som i svenskan ligger huvudbetoningen nästan alltid på första stavelsen: TALL-inn, TÄ-nan, TE-re.',
        },
        {
          title: 'Svenska kusiner',
          text: 'Ord som kohv (kaffe), paber (papper), kool (skola), tool (stol) och tänav (gata/tåg) kommer från våra gemensamma kontakter.',
        },
        {
          title: 'Inga en/ett-artiklar',
          text: 'Estniskan saknar obestämd och bestämd artikel (en/ett/den/det). "Kohv" betyder både kaffe, en kaffe och kaffet!',
        },
      ],
    },
    lessons: [
      {
        id: 'u1-l1',
        title: 'Tere! Hej & Tack',
        xp: 15,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad betyder "Tere!"?',
            audio: 'Tere!',
            options: ['Hej!', 'Tack!', 'Adjö!', 'Ursäkta!'],
            answer: 'Hej!',
            why: '"Tere!" är Estlands mest användbara ord — fungerar både formellt och informellt hela dagen.',
          },
          {
            type: 'match',
            prompt: 'Para ihop hälsningarna',
            pairs: [
              { et: 'Tere hommikust!', sv: 'God morgon!' },
              { et: 'Tänan!', sv: 'Tack!' },
              { et: 'Palun!', sv: 'Varsågod / Snälla!' },
              { et: 'Head aega!', sv: 'Hej då!' },
            ],
            why: '"Palun" betyder både "snälla" när du ber om något och "varsågod" när du ger något.',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "God morgon, tack!"',
            audio: 'Tere hommikust, tänan!',
            bank: ['Tere', 'hommikust,', 'tänan!', 'kohv'],
            answer: ['Tere', 'hommikust,', 'tänan!'],
            why: 'Hommik = morgon. Hommikust = från morgonen (god morgon).',
          },
          {
            type: 'speak',
            prompt: 'Säg på estniska: "Hej! God morgon!"',
            target: 'Tere! Tere hommikust!',
            swedish: 'Hej! God morgon!',
            phoneticHint: 'Betona första stavelsen: TE-re HOM-mi-kust.',
            why: 'Rullande r och tydliga vokaler gör ditt estniska uttal direkt begripligt.',
          },
        ],
      },
      {
        id: 'u1-l2',
        title: 'Sjögrannar: Ord du redan kan',
        xp: 15,
        exercises: [
          {
            type: 'match',
            prompt: 'Para ihop de svenska och estniska kusinorden',
            pairs: [
              { et: 'kohv', sv: 'kaffe' },
              { et: 'kool', sv: 'skola' },
              { et: 'paber', sv: 'papper' },
              { et: 'tool', sv: 'stol' },
            ],
            why: 'Dubbel vokal i estniskan (kool, tool) uttalas långt!',
          },
          {
            type: 'mcq',
            prompt: 'Vad betyder "Kuidas läheb?"',
            audio: 'Kuidas läheb?',
            options: [
              'Hur går det / Hur mår du?',
              'Var ligger hamnen?',
              'Vad kostar kaffet?',
              'Varifrån kommer du?',
            ],
            answer: 'Hur går det / Hur mår du?',
            why: '"Kuidas läheb?" (ordagrant: hur går det?) är standardfrågan när man ses.',
          },
          {
            type: 'type',
            prompt: 'Skriv på estniska: "Tack!" (Tips: Tänan)',
            audio: 'Tänan!',
            answer: 'Tänan',
            why: '"Tänan" (eller "Aitäh!") används överallt i Estland.',
          },
          {
            type: 'speak',
            prompt: 'Fråga: "Hur går det? Tack, bra!"',
            target: 'Kuidas läheb? Tänan, hästi!',
            swedish: 'Hur går det? Tack, bra!',
            phoneticHint: 'KUI-das LÄ-heb? TÄ-nan, HÄS-ti!',
            why: '"Hästi!" betyder bra/utmärkt.',
          },
        ],
      },
      {
        id: 'u1-l3',
        title: 'Jag kommer från Sverige',
        xp: 20,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad heter "Sverige" på estniska?',
            audio: 'Rootsi',
            options: ['Rootsi', 'Soome', 'Eesti', 'Läti'],
            answer: 'Rootsi',
            why: '"Rootsi" kommer från Roslagen — precis som finskans Ruotsi!',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Jag kommer från Sverige."',
            audio: 'Ma olen Rootsist.',
            bank: ['Ma', 'olen', 'Rootsist.', 'kohv', 'palun'],
            answer: ['Ma', 'olen', 'Rootsist.'],
            why: 'Ändelsen -st betyder "från/ur": Rootsi → Rootsist (från Sverige).',
          },
          {
            type: 'case',
            prompt: 'Välj rätt form: "Jag bor i Estland" (Eesti + i)',
            sentenceBefore: 'Ma elan',
            sentenceAfter: '.',
            options: ['Eestis', 'Eestist', 'Rootsi', 'Tere'],
            answer: 'Eestis',
            why: 'Ändelsen -s betyder "i": Eesti → Eestis (i Estland).',
          },
          {
            type: 'speak',
            prompt: 'Presentera dig: "Hej! Jag kommer från Sverige."',
            target: 'Tere! Ma olen Rootsist.',
            swedish: 'Hej! Jag kommer från Sverige.',
            phoneticHint: 'Långt o i ROOT-sist, tydligt s och t på slutet.',
            why: 'Nu kan du presentera dig på äkta estniska!',
          },
        ],
      },
    ],
  },
  {
    id: 'u2',
    number: 2,
    level: 'A1',
    title: 'Kafé & Partitiv',
    subtitle: 'Beställ kaffe, kanelbulle & lär dig estniskans smartaste kasus',
    accent: '#10B981',
    guide: {
      summary:
        'På kaféer i Tallinn märker du direkt estniskans mest berömda kasus: partitiv (delobjekt). Det används när du beställer en mängd av något, t.ex. mjölk, vatten eller bröd.',
      rules: [
        {
          title: 'Partitiv = "lite / en del av"',
          text: 'När du säger "Jag dricker kaffe" (Ma joon kohvi) eller "med mjölk" (piimaga) ändras ordets slutvokal: piim → piima, leib → leiba.',
        },
        {
          title: 'Ändelsen -ga = "med"',
          text: 'Estniskan sätter prepositioner efter ordet! Piimaga = med mjölk, suhkruga = med socker.',
        },
        {
          title: 'Siffror styr partitiv',
          text: 'Efter siffror (utom 1) står substantivet alltid i partitiv singular: üks kohv (1 kaffe), kaks kohvi (2 kaffe).',
        },
      ],
    },
    lessons: [
      {
        id: 'u2-l1',
        title: 'En kaffe med mjölk, tack!',
        xp: 20,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad betyder "Üks kohv piimaga, palun."?',
            audio: 'Üks kohv piimaga, palun.',
            options: [
              'En kaffe med mjölk, tack.',
              'Två te utan socker.',
              'Var är kaféet?',
              'Jag vill ha vatten.',
            ],
            answer: 'En kaffe med mjölk, tack.',
            why: 'Üks = 1, kohv = kaffe, piima + ga = med mjölk!',
          },
          {
            type: 'match',
            prompt: 'Para ihop kaféorden',
            pairs: [
              { et: 'vesi', sv: 'vatten' },
              { et: 'tee', sv: 'te' },
              { et: 'piim', sv: 'mjölk' },
              { et: 'kaneelisai', sv: 'kanelbulle' },
            ],
            why: 'Kaneelisai (kanel + sai/vetebröd) är en favorit i både Sverige och Estland!',
          },
          {
            type: 'build',
            prompt: 'Beställ: "En kanelbulle och te, tack."',
            audio: 'Üks kaneelisai ja tee, palun.',
            bank: ['Üks', 'kaneelisai', 'ja', 'tee,', 'palun.'],
            answer: ['Üks', 'kaneelisai', 'ja', 'tee,', 'palun.'],
            why: '"Ja" betyder "och" på estniska — precis som i finskan!',
          },
          {
            type: 'speak',
            prompt: 'Beställ vid disken: "En kaffe med mjölk, tack."',
            target: 'Üks kohv piimaga, palun.',
            swedish: 'En kaffe med mjölk, tack.',
            phoneticHint: 'Ü = svenskt y (Yks), långt i i PII-ma-ga.',
            why: 'Perfekt kaféfras i Gamla stan!',
          },
        ],
      },
      {
        id: 'u2-l2',
        title: 'Partitiv i praktiken',
        xp: 20,
        exercises: [
          {
            type: 'case',
            prompt: 'Fyll i partitiv: "Jag dricker vatten" (vesi → vett)',
            sentenceBefore: 'Ma joon',
            sentenceAfter: '.',
            options: ['vett', 'vesi', 'kohv', 'kool'],
            answer: 'vett',
            why: '"Vesi" (vatten) blir "vett" i partitiv när man dricker en del av det.',
          },
          {
            type: 'case',
            prompt: 'Fyll i efter siffra: "Två kaffe, tack" (kaks + kohv)',
            sentenceBefore: 'Kaks',
            sentenceAfter: ', palun.',
            options: ['kohvi', 'kohv', 'piim', 'leib'],
            answer: 'kohvi',
            why: 'Efter siffror från 2 och uppåt används partitiv singular: kaks kohvi!',
          },
          {
            type: 'mcq',
            prompt: 'Vad betyder "suhkruga"?',
            audio: 'suhkruga',
            options: ['med socker', 'utan mjölk', 'varmt te', 'kallt vatten'],
            answer: 'med socker',
            why: 'Ändelsen -ga betyder "med" (komitativ).',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Jag dricker kaffe och äter kanelbulle."',
            target: 'Ma joon kohvi ja söön kaneelisaia.',
            swedish: 'Jag dricker kaffe och äter kanelbulle.',
            phoneticHint: 'Långt o i JOON, tydligt ö i SÖÖN.',
            why: 'Här används partitiv på både kohvi och kaneelisaia!',
          },
        ],
      },
      {
        id: 'u2-l3',
        title: 'Notan, tack!',
        xp: 25,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Hur ber du om notan på restaurang eller kafé?',
            audio: 'Arve, palun!',
            options: [
              'Arve, palun!',
              'Vabandust, kus?',
              'Tere õhtust!',
              'Head isu!',
            ],
            answer: 'Arve, palun!',
            why: '"Arve" betyder nota/räkning. "Head isu!" betyder smaklig måltid!',
          },
          {
            type: 'type',
            prompt: 'Skriv på estniska: "Smaklig måltid!" (Tips: Head isu!)',
            audio: 'Head isu!',
            answer: 'Head isu!',
            why: '"Head isu!" säger man alltid före maten i Estland.',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Kaffet är mycket gott."',
            audio: 'Kohv on väga hea.',
            bank: ['Kohv', 'on', 'väga', 'hea.', 'palun'],
            answer: ['Kohv', 'on', 'väga', 'hea.'],
            why: '"Väga hea" = mycket bra / jättegott!',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Mycket gott! Notan, tack."',
            target: 'Väga hea! Arve, palun.',
            swedish: 'Mycket gott! Notan, tack.',
            phoneticHint: 'VÄ-ga HE-a! AR-ve, PA-lun.',
            why: 'En riktig artighetskombination i Tallinn!',
          },
        ],
      },
    ],
  },
  {
    id: 'u3',
    number: 3,
    level: 'A1',
    title: 'Familj & Könsneutralitet',
    subtitle: 'Ett ord för han & hon — och logiska verbändelser',
    accent: '#8B5CF6',
    guide: {
      summary:
        'Estniskan är helt könsneutral! Det finns inget "han" eller "hon" — bara "tema" (eller kortformen "ta").',
      rules: [
        {
          title: 'Tema / Ta = Han & Hon',
          text: '"Ta on minu sõber" kan betyda både "Han är min vän" och "Hon är min vän".',
        },
        {
          title: 'Personändelser på verb',
          text: 'Ma olen (jag är), sa oled (du är), ta on (han/hon är), me oleme (vi är).',
        },
        {
          title: 'Jag har = Mul on',
          text: 'Precis som i finskan säger man ordagrant "På mig är": Mul on õde (Jag har en syster).',
        },
      ],
    },
    lessons: [
      {
        id: 'u3-l1',
        title: 'Han, hon & jag',
        xp: 20,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad betyder "Ta on minu vend."?',
            audio: 'Ta on minu vend.',
            options: [
              'Han är min bror.',
              'Hon är min mamma.',
              'Jag är din vän.',
              'Vi är i skolan.',
            ],
            answer: 'Han är min bror.',
            why: '"Ta" är könsneutralt, men "vend" (bror) visar att det handlar om en bror!',
          },
          {
            type: 'match',
            prompt: 'Para ihop familjeorden',
            pairs: [
              { et: 'ema', sv: 'mamma' },
              { et: 'isa', sv: 'pappa' },
              { et: 'õde', sv: 'syster' },
              { et: 'vend', sv: 'bror' },
            ],
            why: 'Lägg märke till "õde" (syster) med estniskans speciella õ-vokal.',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Min mamma bor i Tartu."',
            audio: 'Minu ema elab Tartus.',
            bank: ['Minu', 'ema', 'elab', 'Tartus.', 'Rootsist'],
            answer: ['Minu', 'ema', 'elab', 'Tartus.'],
            why: 'Elama (att bo) → ma elan, sa elad, ta elab.',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Hon är min syster och min vän."',
            target: 'Ta on minu õde ja minu sõber.',
            swedish: 'Hon är min syster och min vän.',
            phoneticHint: 'Orundat mörkt õ i Õ-de och SÕ-ber.',
            why: 'Snyggt! Nu behärskar du både tema/ta och familjeorden.',
          },
        ],
      },
      {
        id: 'u3-l2',
        title: 'Verbändelser (-n, -d, -b, -me)',
        xp: 20,
        exercises: [
          {
            type: 'case',
            prompt: 'Välj rätt verbform: "Vi talar estniska" (me + rääkima)',
            sentenceBefore: 'Me',
            sentenceAfter: 'eesti keelt.',
            options: ['räägime', 'räägin', 'räägid', 'olen'],
            answer: 'räägime',
            why: 'Ändelsen -me visar alltid "vi": me räägime, me oleme, me elame!',
          },
          {
            type: 'case',
            prompt: 'Välj rätt form: "Jag lär mig estniska" (ma + õppima)',
            sentenceBefore: 'Ma',
            sentenceAfter: 'eesti keelt.',
            options: ['õpin', 'õpid', 'õpib', 'õpime'],
            answer: 'õpin',
            why: 'Ändelsen -n visar alltid "jag" (ma).',
          },
          {
            type: 'mcq',
            prompt: 'Vad betyder "Mul on koer ja kass."?',
            audio: 'Mul on koer ja kass.',
            options: [
              'Jag har en hund och en katt.',
              'Hunden är i huset.',
              'Min katt dricker mjölk.',
              'Vi har en bil.',
            ],
            answer: 'Jag har en hund och en katt.',
            why: '"Mul on..." betyder "Jag har..." (ordagrant: på mig är).',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Jag lär mig estniska!"',
            target: 'Ma õpin eesti keelt!',
            swedish: 'Jag lär mig estniska!',
            phoneticHint: 'Õ-pin (mörkt õ), långt e i EE-sti och KEELT.',
            why: 'Den här frasen älskar alla ester att höra!',
          },
        ],
      },
      {
        id: 'u3-l3',
        title: 'Vem är du?',
        xp: 25,
        exercises: [
          {
            type: 'build',
            prompt:
              'Bygg frågan: "Vad heter du?" (Ordagrant: Vad är ditt namn?)',
            audio: 'Mis sinu nimi on?',
            bank: ['Mis', 'sinu', 'nimi', 'on?', 'kool'],
            answer: ['Mis', 'sinu', 'nimi', 'on?'],
            why: 'Mis = vad, sinu = ditt, nimi = namn!',
          },
          {
            type: 'type',
            prompt: 'Skriv på estniska: "Mitt namn är..." (Tips: Minu nimi on)',
            audio: 'Minu nimi on',
            answer: 'Minu nimi on',
            why: 'Minu = min/mitt, sinu = din/ditt, tema = hans/hennes.',
          },
          {
            type: 'mcq',
            prompt: 'Vad betyder "Meeldiv tutvuda!"?',
            audio: 'Meeldiv tutvuda!',
            options: [
              'Trevligt att träffas!',
              'Vi ses imorgon!',
              'Ursäkta mig!',
              'Var ligger stationen?',
            ],
            answer: 'Trevligt att träffas!',
            why: 'Långt e i MEEL-div (trevligt/behagligt).',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Trevligt att träffas! Jag är din vän."',
            target: 'Meeldiv tutvuda! Ma olen sinu sõber.',
            swedish: 'Trevligt att träffas! Jag är din vän.',
            phoneticHint: 'MEEL-div TUT-vu-da! Ma O-len SI-nu SÕ-ber.',
            why: 'Helt naturlig presentation på estniska!',
          },
        ],
      },
    ],
  },
  {
    id: 'u4',
    number: 4,
    level: 'A1',
    title: 'Staden & Lokalkasus',
    subtitle: 'Hur -s, -sse och -st ersätter svenska prepositioner',
    accent: '#0EA5E9',
    guide: {
      summary:
        'I stället för att säga "i staden", "till staden" och "från staden" klistrar estniskan på en liten ändelse direkt på ordet.',
      rules: [
        {
          title: 'Inessiv (-s) = I / Inuti',
          text: 'linn (stad) → linnas (i staden). Tallinn → Tallinnas (i Tallinn).',
        },
        {
          title: 'Illativ (-sse) = In i / Till',
          text: 'linn → linna / linnasse (till staden). Tallinn → Tallinnasse (till Tallinn).',
        },
        {
          title: 'Elativ (-st) = Ut ur / Från',
          text: 'linn → linnast (från staden). Sadam → sadamast (från hamnen).',
        },
      ],
    },
    lessons: [
      {
        id: 'u4-l1',
        title: 'Var är Gamla stan?',
        xp: 20,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad betyder "Kus on vanalinn?"?',
            audio: 'Kus on vanalinn?',
            options: [
              'Var ligger Gamla stan?',
              'När går färjan?',
              'Hur mycket kostar bussen?',
              'Är hotellet nära?',
            ],
            answer: 'Var ligger Gamla stan?',
            why: 'Vana = gammal, linn = stad → vanalinn = Gamla stan!',
          },
          {
            type: 'match',
            prompt: 'Para ihop platserna i staden',
            pairs: [
              { et: 'sadam', sv: 'hamn' },
              { et: 'lennujaam', sv: 'flygplats' },
              { et: 'kesklinn', sv: 'centrum' },
              { et: 'pood', sv: 'butik / affär' },
            ],
            why: 'Lennuk (flygplan) + jaam (station) = lennujaam (flygplats)!',
          },
          {
            type: 'case',
            prompt:
              'Välj rätt lokalkasus: "Bussen är i centrum" (kesklinn + i)',
            sentenceBefore: 'Buss on',
            sentenceAfter: '.',
            options: ['kesklinnas', 'kesklinnast', 'sadam', 'lennujaam'],
            answer: 'kesklinnas',
            why: 'Ändelsen -s anger befintlighet: kesklinnas (i centrum).',
          },
          {
            type: 'speak',
            prompt: 'Fråga om vägen: "Ursäkta, var ligger hamnen?"',
            target: 'Vabandust, kus on sadam?',
            swedish: 'Ursäkta, var ligger hamnen?',
            phoneticHint: 'VA-ban-dust, kus on SA-dam?',
            why: 'Oumbärlig fras när du kliver av färjan i Tallinn!',
          },
        ],
      },
      {
        id: 'u4-l2',
        title: 'Till, i och från (-sse, -s, -st)',
        xp: 25,
        exercises: [
          {
            type: 'case',
            prompt: 'Välj riktning: "Jag åker till Tallinn" (Tallinn + till)',
            sentenceBefore: 'Ma sõidan',
            sentenceAfter: '.',
            options: ['Tallinnasse', 'Tallinnas', 'Tallinnast', 'Tallinn'],
            answer: 'Tallinnasse',
            why: 'Ändelsen -sse visar rörelse in i / till en plats: Tallinnasse!',
          },
          {
            type: 'case',
            prompt: 'Välj ursprung: "Vi kommer från hamnen" (sadam + från)',
            sentenceBefore: 'Me tuleme',
            sentenceAfter: '.',
            options: ['sadamast', 'sadamas', 'sadamasse', 'sadam'],
            answer: 'sadamast',
            why: 'Ändelsen -st betyder "från / ut ur": sadamast.',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Boken ligger på bordet." (laud → laual)',
            audio: 'Raamat on laual.',
            bank: ['Raamat', 'on', 'laual.', 'kohv', 'Rootsi'],
            answer: ['Raamat', 'on', 'laual.'],
            why: 'Ändelsen -l (adessiv) betyder "på": laud → laual (på bordet).',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Jag åker från Stockholm till Tallinn."',
            target: 'Ma sõidan Stockholmist Tallinnasse.',
            swedish: 'Jag åker från Stockholm till Tallinn.',
            phoneticHint: 'Mörkt õ i SÕI-dan, tydligt -ist och -asse.',
            why: 'Två lokalkasus i samma mening — helt klockrent!',
          },
        ],
      },
      {
        id: 'u4-l3',
        title: 'Höger, vänster & rakt fram',
        xp: 25,
        exercises: [
          {
            type: 'match',
            prompt: 'Para ihop vägbeskrivningarna',
            pairs: [
              { et: 'otse', sv: 'rakt fram' },
              { et: 'vasakule', sv: 'till vänster' },
              { et: 'paremale', sv: 'till höger' },
              { et: 'siin / seal', sv: 'här / där' },
            ],
            why: 'Ändelsen -le betyder "åt / till": vasakule (åt vänster), paremale (åt höger).',
          },
          {
            type: 'build',
            prompt:
              'Bygg vägbeskrivningen: "Gå rakt fram och sedan till höger."',
            audio: 'Mine otse ja siis paremale.',
            bank: ['Mine', 'otse', 'ja', 'siis', 'paremale.'],
            answer: ['Mine', 'otse', 'ja', 'siis', 'paremale.'],
            why: '"Mine" är imperativ (gå!), och "siis" betyder "sedan / då".',
          },
          {
            type: 'type',
            prompt: 'Skriv på estniska: "Tusen tack!" (Tips: Suur tänu!)',
            audio: 'Suur tänu!',
            answer: 'Suur tänu!',
            why: 'Suur = stor, tänu = tack → Suur tänu = Stort tack!',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Gå rakt fram, butiken är där!"',
            target: 'Mine otse, pood on seal!',
            swedish: 'Gå rakt fram, butiken är där!',
            phoneticHint: 'MI-ne OT-se, långt o i POOD.',
            why: 'Du hittar nu runt i hela Estland!',
          },
        ],
      },
    ],
  },
  {
    id: 'u5',
    number: 5,
    level: 'A1+',
    title: 'Uttal, Õ-ljudet & Längdgrader',
    subtitle: 'Hemligheten bakom õ, ü och estniskans tre längdgrader (välded)',
    accent: '#F59E0B',
    guide: {
      summary:
        'Estniskt uttal är superlogiskt eftersom allt stavas exakt som det låter — men två saker gör enorm skillnad: bokstaven õ och längden på vokaler och konsonanter.',
      rules: [
        {
          title: 'Hur du säger Õ',
          text: 'Forma munnen som ett leende "i" eller "e", men säg ett djupt "o" längst bak i svalget utan att runda läpparna!',
        },
        {
          title: 'Ü = svenskt Y',
          text: 'Estniskt ü låter nästan exakt som svenskt y i "ny" eller "fyra": üks (ett), tühi (tom).',
        },
        {
          title: 'Tre längdgrader (Välded)',
          text: 'Kort, lång och överlång kan ändra betydelsen: lina (lakan) → linna (stadens) → linna (in i staden).',
        },
      ],
    },
    lessons: [
      {
        id: 'u5-l1',
        title: 'Bemästra bokstaven Õ',
        xp: 25,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vilket ord betyder "äpple" på estniska?',
            audio: 'õun',
            options: ['õun', 'piim', 'leib', 'kool'],
            answer: 'õun',
            why: '"Õun" börjar med det unika estniska õ-ljudet följt av u och n.',
          },
          {
            type: 'match',
            prompt: 'Para ihop orden med õ, ä, ö och ü',
            pairs: [
              { et: 'õhtu', sv: 'kväll' },
              { et: 'öö', sv: 'natt' },
              { et: 'päike', sv: 'sol' },
              { et: 'üks', sv: 'ett / en' },
            ],
            why: '"Öö" (natt) uttalas som ett långt svenskt ö!',
          },
          {
            type: 'build',
            prompt: 'Bygg tungvrickaren: "Vännen äter ett äpple."',
            audio: 'Sõber sööb õuna.',
            bank: ['Sõber', 'sööb', 'õuna.', 'kohvi'],
            answer: ['Sõber', 'sööb', 'õuna.'],
            why: 'Här hör du skillnaden mellan mörkt õ (sõber, õuna) och vanligt ö (sööb)!',
          },
          {
            type: 'speak',
            prompt:
              'Uttala klassikern: "Sõber sööb õuna õues." (Vännen äter äpple utomhus)',
            target: 'Sõber sööb õuna õues.',
            swedish: 'Vännen äter äpple utomhus.',
            phoneticHint:
              'Orundat õ i SÕ-ber, ÕU-na och ÕU-es, men rundat ö i SÖÖB!',
            why: 'Klarar du den här har du besegrat estniskans svåraste ljud!',
          },
        ],
      },
      {
        id: 'u5-l2',
        title: 'Kort vs Lång vokal & konsonant',
        xp: 25,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad är skillnaden mellan "koli" och "kooli"?',
            audio: 'kooli',
            options: [
              '"koli" = skräp/flytta, "kooli" = till skolan',
              'De betyder exakt samma sak',
              '"kooli" betyder kaffe',
              '"koli" betyder stol',
            ],
            answer: '"koli" = skräp/flytta, "kooli" = till skolan',
            why: 'Dubbel vokal (oo) är alltid lång och ändrar ordets betydelse!',
          },
          {
            type: 'match',
            prompt: 'Para ihop ordparen där längden avgör',
            pairs: [
              { et: 'lina', sv: 'lakan (kort n)' },
              { et: 'linna', sv: 'stadens / till staden (långt n)' },
              { et: 'sada', sv: 'hundra (kort d)' },
              { et: 'saada', sv: 'få / skicka (långt a)' },
            ],
            why: 'Håll kvar konsonanten eller vokalen tydligt när den är dubbel!',
          },
          {
            type: 'type',
            prompt: 'Skriv på estniska: "God natt!" (Tips: Head ööd!)',
            audio: 'Head ööd!',
            answer: 'Head ööd!',
            why: 'Öö (natt) + d (partitiv) = ööd!',
          },
          {
            type: 'speak',
            prompt: 'Uttala tydligt: "God kväll och god natt!"',
            target: 'Tere õhtust ja head ööd!',
            swedish: 'God kväll och god natt!',
            phoneticHint: 'Mörkt õ i ÕH-tust, långt rundat ö i ÖÖD.',
            why: 'Utmärkt kontrast mellan õ och ö!',
          },
        ],
      },
      {
        id: 'u5-l3',
        title: 'Uttalsutmaningen',
        xp: 30,
        exercises: [
          {
            type: 'mcq',
            prompt:
              'Hur uttalas bokstaven "z" och "š" i lånord som "tšau" och "šokolaad"?',
            audio: 'šokolaad',
            options: [
              'Som svenskt tj- och sj-ljud',
              'Som svenskt s',
              'De är stumma',
              'Som k',
            ],
            answer: 'Som svenskt tj- och sj-ljud',
            why: 'Š uttalas som sj i "sju" och tš som tj i "tjugo".',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Snälla, tala långsammare."',
            audio: 'Palun räägi aeglasemalt.',
            bank: ['Palun', 'räägi', 'aeglasemalt.', 'kiiresti'],
            answer: ['Palun', 'räägi', 'aeglasemalt.'],
            why: 'Guldfras när någon i Tallinn pratar för snabbt!',
          },
          {
            type: 'case',
            prompt: 'Välj rätt ord: "Jag förstår inte" (Ma ei ___)',
            sentenceBefore: 'Ma ei',
            sentenceAfter: '.',
            options: ['saa aru', 'tänan', 'palun', 'kohvi'],
            answer: 'saa aru',
            why: '"Aru saama" betyder att förstå. "Ma ei saa aru" = Jag förstår inte.',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Ursäkta, jag förstår inte. Tala långsammare, tack."',
            target: 'Vabandust, ma ei saa aru. Palun räägi aeglasemalt.',
            swedish: 'Ursäkta, jag förstår inte. Tala långsammare, tack.',
            phoneticHint: 'Långt a i SAA, långt ä i RÄÄ-gi.',
            why: 'En räddare i nöden i alla verkliga samtal!',
          },
        ],
      },
    ],
  },
  {
    id: 'u6',
    number: 6,
    level: 'A1+',
    title: 'Resa, Färja & Överlevnad',
    subtitle: 'Boka biljett över Östersjön & klara vardagen i Estland',
    accent: '#EC4899',
    guide: {
      summary:
        'Från Värtahamnen i Stockholm till Tallinn — här sätter du ihop allt du lärt dig hittills för att resa självständigt i Estland.',
      rules: [
        {
          title: 'Frågeordet "Kas"',
          text: 'Vill du göra en ja/nej-fråga? Sätt bara "Kas" först i meningen! "Kas see buss läheb sadamasse?" (Går den här bussen till hamnen?)',
        },
        {
          title: 'Jag vill ha = Ma tahan / Ma soovin',
          text: '"Ma soovin" är lite artigare (jag önskar), medan "Ma tahan" betyder jag vill.',
        },
        {
          title: 'Trevlig resa = Head reisi!',
          text: '"Head" + partitiv används för alla lyckönskningar: Head reisi! Head päeva! Head nädalavahetust!',
        },
      ],
    },
    lessons: [
      {
        id: 'u6-l1',
        title: 'Färjan till Tallinn',
        xp: 25,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad betyder "Laev sõidab Tallinnasse."?',
            audio: 'Laev sõidab Tallinnasse.',
            options: [
              'Färjan åker till Tallinn.',
              'Flyget är försenat.',
              'Bussen stannar i hamnen.',
              'Var köper man biljett?',
            ],
            answer: 'Färjan åker till Tallinn.',
            why: 'Laev = fartyg/färja, sõidab = åker/kör.',
          },
          {
            type: 'match',
            prompt: 'Para ihop reseorden',
            pairs: [
              { et: 'laev', sv: 'färja / fartyg' },
              { et: 'pilet', sv: 'biljett' },
              { et: 'rong', sv: 'tåg' },
              { et: 'buss', sv: 'buss' },
            ],
            why: 'Pilet (biljett) och buss känner du igen direkt!',
          },
          {
            type: 'build',
            prompt: 'Ställ ja/nej-frågan: "Går den här bussen till hamnen?"',
            audio: 'Kas see buss läheb sadamasse?',
            bank: ['Kas', 'see', 'buss', 'läheb', 'sadamasse?'],
            answer: ['Kas', 'see', 'buss', 'läheb', 'sadamasse?'],
            why: '"Kas" inleder alla ja/nej-frågor på estniska!',
          },
          {
            type: 'speak',
            prompt: 'Fråga chauffören: "Går den här bussen till hamnen?"',
            target: 'Kas see buss läheb sadamasse?',
            swedish: 'Går den här bussen till hamnen?',
            phoneticHint: 'Kas see buss LÄ-heb SA-da-mas-se?',
            why: 'Supertydligt och praktiskt!',
          },
        ],
      },
      {
        id: 'u6-l2',
        title: 'Köpa biljett & checka in',
        xp: 25,
        exercises: [
          {
            type: 'case',
            prompt: 'Fyll i: "Jag önskar en biljett" (Ma ___ ühte piletit)',
            sentenceBefore: 'Ma',
            sentenceAfter: 'ühte piletit.',
            options: ['soovin', 'olen', 'elab', 'tänan'],
            answer: 'soovin',
            why: '"Ma soovin" (jag önskar) låter trevligt och naturligt i biljettkassan.',
          },
          {
            type: 'mcq',
            prompt: 'Vad betyder "Kas teil on vaba tuba?" på ett hotell?',
            audio: 'Kas teil on vaba tuba?',
            options: [
              'Har ni ett ledigt rum?',
              'När serveras frukost?',
              'Var är hissen?',
              'Kan jag betala med kort?',
            ],
            answer: 'Har ni ett ledigt rum?',
            why: 'Vaba = fri/ledig, tuba = rum!',
          },
          {
            type: 'type',
            prompt: 'Skriv på estniska: "Trevlig dag!" (Tips: Head päeva!)',
            audio: 'Head päeva!',
            answer: 'Head päeva!',
            why: 'Sägs i kassan på nästan varje butik och kafé i Estland.',
          },
          {
            type: 'speak',
            prompt: 'Säg: "En biljett till Tallinn, tack. Trevlig dag!"',
            target: 'Üks pilet Tallinnasse, palun. Head päeva!',
            swedish: 'En biljett till Tallinn, tack. Trevlig dag!',
            phoneticHint: 'Üks PI-let TAL-lin-nas-se, PA-lun.',
            why: 'Låter som en riktig Tallinn-pendlare!',
          },
        ],
      },
      {
        id: 'u6-l3',
        title: 'A1 Slutprov: Östersjöproffset',
        xp: 35,
        exercises: [
          {
            type: 'build',
            prompt:
              'Bygg meningen: "Jag kommer från Sverige och lär mig estniska."',
            audio: 'Ma olen Rootsist ja õpin eesti keelt.',
            bank: ['Ma', 'olen', 'Rootsist', 'ja', 'õpin', 'eesti', 'keelt.'],
            answer: ['Ma', 'olen', 'Rootsist', 'ja', 'õpin', 'eesti', 'keelt.'],
            why: 'En komplett presentation med elativ (-st) och partitiv (keelt)!',
          },
          {
            type: 'case',
            prompt:
              'Välj rätt form: "Vi dricker kaffe i Gamla stan" (vanalinn + i)',
            sentenceBefore: 'Me joome kohvi',
            sentenceAfter: '.',
            options: ['vanalinnas', 'vanalinnast', 'vanalinn', 'sadam'],
            answer: 'vanalinnas',
            why: 'Inessiv (-s) anger var ni befinner er: vanalinnas.',
          },
          {
            type: 'match',
            prompt: 'Snabbrepetition: Para ihop nyckeluttrycken',
            pairs: [
              { et: 'Arve, palun!', sv: 'Notan, tack!' },
              { et: 'Ma ei saa aru.', sv: 'Jag förstår inte.' },
              { et: 'Head reisi!', sv: 'Trevlig resa!' },
              { et: 'Meeldiv tutvuda!', sv: 'Trevligt att träffas!' },
            ],
            why: 'Alla fyra är ovärderliga vardagsfraser.',
          },
          {
            type: 'speak',
            prompt: 'Slutprov: Önska trevlig resa och boka biljett',
            target: 'Üks pilet Tallinnasse, palun. Head reisi!',
            swedish: 'En biljett till Tallinn, tack. Trevlig resa!',
            phoneticHint: 'Ü = y, tydligt dubbelt l och s i TAL-lin-nas-se.',
            why: 'Palju õnne! Du har klarat A1-grunden och är redo för ungdomsslang & A2!',
          },
        ],
      },
    ],
  },
  {
    id: 'u7',
    number: 7,
    level: 'A1+',
    title: 'Ungdomsestniska & Slang 🔥',
    subtitle: 'Så pratar dagens ungdomar i Tallinn & Tartu på riktigt',
    accent: '#C026D3',
    isYouthUnit: true,
    guide: {
      summary:
        'Ingen 19-åring i Telliskivi eller Tartu säger "Tere päevast, kuidas teil läheb?" till sina kompisar! Här lär du dig hur unga ester faktiskt snackar, chattar och reagerar idag.',
      rules: [
        {
          title: 'Glöm "Tere!" — säg "Tsau!" eller "Jou!"',
          text: 'Bland kompisar säger nästan alla "Tsau!", "Tšauki!" eller "Jou, mis toimub?" (Tja, vad händer?). Och "Davai!" används till ALLT: okej, kör, vi ses, deal!',
        },
        {
          title: '"Lamp", "Rets" & "Timm"',
          text: '"Täiesti lamp!" betyder "helt random / meningslöst" (bokstavligen: lampa!). "Rets" betyder sjukt/galet, "timm" betyder toppen/chill, och "suva / savi" betyder "skitsamma".',
        },
        {
          title: '"Nagu" = svenskans "typ"',
          text: 'Unga ester slänger in "nagu" i nästan varje mening precis som svenskar säger "typ" eller "liksom": "See oli nagu räigelt lahe!" (Det var typ sjukt kul!).',
        },
      ],
    },
    lessons: [
      {
        id: 'u7-l1',
        title: 'Tsau! Davai! & Sõpsid',
        xp: 25,
        exercises: [
          {
            type: 'mcq',
            prompt:
              'En kompis i Tallinn säger "Jou sõps, mis toimub?" — vad betyder det?',
            audio: 'Jou sõps, mis toimub?',
            options: [
              'Tja polare, vad händer?',
              'Ursäkta, var är bussen?',
              'Vill du ha kaffe?',
              'God morgon, min syster!',
            ],
            answer: 'Tja polare, vad händer?',
            why: '"Sõps" är en skön ungdomlig förkortning av "sõber" (vän), och "mis toimub?" är "vad händer?"!',
          },
          {
            type: 'match',
            prompt: 'Para ihop skolboks-estniska med ungdomsslang!',
            pairs: [
              { et: 'Tsau! / Jou!', sv: 'Tja! / Hej! (kompis)' },
              { et: 'Davai!', sv: 'Kör! / Okej! / Vi ses!' },
              { et: 'Sõps', sv: 'Polare / Bästis' },
              { et: 'Tšau-pakaa!', sv: 'Hej då, hörs!' },
            ],
            why: '"Davai" är ett lånord som blivit 100 % vardag hos unga i Estland.',
          },
          {
            type: 'build',
            prompt: 'Bygg ungdomsfrasen: "Okej, vi hänger ikväll!"',
            audio: 'Davai, tšillime täna õhtul!',
            bank: ['Davai,', 'tšillime', 'täna', 'õhtul!', 'vabandust'],
            answer: ['Davai,', 'tšillime', 'täna', 'õhtul!'],
            why: '"Tšillima" (att chilla/hänga) böjs precis som ett vanligt estniskt verb: ma tšillin, me tšillime!',
          },
          {
            type: 'speak',
            prompt: 'Hälsa på din estniska kompis som ett proffs',
            target: 'Tsau sõps, mis toimub?',
            swedish: 'Tja polare, vad händer?',
            phoneticHint:
              'Mjukt "tsao", mörkt orundat õ i SÕPS, och rappt "mis TOJ-mob".',
            why: 'Säg det här i Telliskivi så smälter du in på en sekund!',
          },
        ],
      },
      {
        id: 'u7-l2',
        title: 'Täiesti lamp, rets & timm',
        xp: 30,
        exercises: [
          {
            type: 'mcq',
            prompt:
              'En estnisk tonåring säger "See on täiesti lamp!" — vad menar de?',
            audio: 'See on täiesti lamp!',
            options: [
              'Det är helt random / meningslöst!',
              'Lampan är trasig!',
              'Det är jätteljust här!',
              'Köp en ny lampa!',
            ],
            answer: 'Det är helt random / meningslöst!',
            why: '"Lamp" (bokstavligen lampa) är ett av Estlands mest älskade ungdomsord och betyder "random" eller "knäppt"!',
          },
          {
            type: 'match',
            prompt: 'Para ihop de hetaste reaktionsorden',
            pairs: [
              { et: 'Suva / Savi', sv: 'Skitsamma / Spelar ingen roll' },
              { et: 'Timm!', sv: 'Toppen / Helt rätt / Chill' },
              { et: 'Ülikõva!', sv: 'Supergrymt / Fett bra!' },
              { et: 'Räigelt', sv: 'Sjukt / Galet (mycket)' },
            ],
            why: '"Savi" betyder egentligen lera — så "mul on savi" betyder "jag bryr mig inte ett dugg"!',
          },
          {
            type: 'case',
            prompt:
              'Fyll i förstärkningsordet: "Det var sjukt bra!" (___ lahe)',
            sentenceBefore: 'See oli',
            sentenceAfter: 'lahe!',
            options: ['räigelt', 'palun', 'laual', 'hommik'],
            answer: 'räigelt',
            why: '"Räigelt" (eller "täiega") används av unga ester precis som svenskt "sjukt" eller "fett"!',
          },
          {
            type: 'speak',
            prompt: 'Reagera som en äkta Tallinn-bo',
            target: 'Päriselt?! See on ülikõva!',
            swedish: 'På riktigt?! Det är supergrymt!',
            phoneticHint:
              'PÄ-ri-selt (tydligt ä), Ü = svenskt y i Ü-li-kõ-va, mörkt õ i KÕ-va.',
            why: '"Päriselt?!" (På riktigt?!) är guld värt i alla samtal!',
          },
        ],
      },
      {
        id: 'u7-l3',
        title: 'Chatt, "Nagu" & Överlevnad',
        xp: 35,
        exercises: [
          {
            type: 'mcq',
            prompt:
              'Vad betyder "Ma olen täiesti laip" när en kompis klagar efter skolan/jobbet?',
            audio: 'Ma olen täiesti laip.',
            options: [
              'Jag är helt slut / dödstrött',
              'Jag är superhungrig',
              'Jag är jätteglad',
              'Jag köpte bröd',
            ],
            answer: 'Jag är helt slut / dödstrött',
            why: '"Laip" betyder bokstavligen lik — precis som svenskar säger "jag är helt död idag"!',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Jag är typ sjukt hungrig!"',
            audio: 'Mul on nagu räigelt kõht tühi!',
            bank: ['Mul', 'on', 'nagu', 'räigelt', 'kõht', 'tühi!'],
            answer: ['Mul', 'on', 'nagu', 'räigelt', 'kõht', 'tühi!'],
            why: '"Kõht on tühi" = magen är tom (jag är hungrig). Med "nagu" (typ) och "räigelt" (sjukt) låter det 100 % naturligt!',
          },
          {
            type: 'type',
            prompt:
              'Skriv på estniska ungdomsspråk: "Skitsamma!" (Tips: Suva eller Savi)',
            audio: 'Suva!',
            answer: 'Suva',
            why: 'Kort, kaxigt och supertydligt — "Suva!" funkar alltid när du vill rycka på axlarna.',
          },
          {
            type: 'speak',
            prompt: 'Säg att du älskar något "täiega" (helt och hållet!)',
            target: 'Mulle meeldib see täiega, davai!',
            swedish: 'Jag gillar det här sjukt mycket, kör!',
            phoneticHint: 'Långt e i MEEL-dib och SEE, tydligt äi i TÄI-e-ga.',
            why: 'Nu snackar du estniska som om du hängt på Telliskivi hela sommaren!',
          },
        ],
      },
    ],
  },
  // ==========================================================================
  // A2 EXPANSION: UNITS 8–12
  // ==========================================================================
  {
    id: 'u8',
    number: 8,
    level: 'A2',
    title: 'Siffror, Priser & Klockan',
    subtitle: 'Handla på marknad, fråga om priset & boka tider (1–1000)',
    accent: '#06B6D4',
    guide: {
      summary:
        'Välkommen till A2-nivån! Estniskans talsystem är helt regelbundet — när du kan 1–10 bygger du enkelt tiotal (-kümmend) och hundratal (-sada).',
      rules: [
        {
          title: '11–19 slutar på -teist',
          text: 'üksteist (11), kaksteist (12), kolmteist (13), viisteist (15).',
        },
        {
          title: 'Tiotal slutar på -kümmend',
          text: 'kakskümmend (20), kolmkümmend (30), viiskümmend (50), sada (100), tuhat (1000).',
        },
        {
          title: 'Priser & Klockan',
          text: '"Kui palju see maksab?" = Hur mycket kostar den? Efter siffror 2+ står euro i partitiv: viis eurot (5 euro).',
        },
      ],
    },
    lessons: [
      {
        id: 'u8-l1',
        title: 'Siffror 1–100 & Priser',
        xp: 30,
        exercises: [
          {
            type: 'match',
            prompt: 'Para ihop siffrorna och tiotalen',
            pairs: [
              { et: 'kaks / kaksteist', sv: '2 / 12' },
              { et: 'viis / viisteist', sv: '5 / 15' },
              { et: 'kakskümmend', sv: '20' },
              { et: 'sada / tuhat', sv: '100 / 1000' },
            ],
            why: 'Lägg märke till hur "-teist" betyder ton (11–19) och "-kümmend" betyder tiotal!',
          },
          {
            type: 'mcq',
            prompt:
              'Vad betyder "Kui palju see maksab?" på marknaden i Balti Jaam?',
            audio: 'Kui palju see maksab?',
            options: [
              'Hur mycket kostar den här?',
              'Vilken tid öppnar ni?',
              'Var är utgången?',
              'Har ni större storlek?',
            ],
            answer: 'Hur mycket kostar den här?',
            why: 'Kui palju = hur mycket, maksab = kostar.',
          },
          {
            type: 'case',
            prompt:
              'Fyll i rätt form efter siffra: "Det kostar fem euro" (viis + euro)',
            sentenceBefore: 'See maksab viis',
            sentenceAfter: '.',
            options: ['eurot', 'euro', 'sada', 'kell'],
            answer: 'eurot',
            why: 'Efter siffror från 2 och uppåt används partitiv: üks euro, men viis eurot!',
          },
          {
            type: 'speak',
            prompt: 'Fråga försäljaren: "Ursäkta, hur mycket kostar den här?"',
            target: 'Vabandust, kui palju see maksab?',
            swedish: 'Ursäkta, hur mycket kostar den här?',
            phoneticHint: 'KUI PAL-ju see MAK-sab?',
            why: 'Perfekt när du handlar på marknad eller i butik!',
          },
        ],
      },
      {
        id: 'u8-l2',
        title: 'Vad är klockan? (Mis kell on?)',
        xp: 30,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad betyder "Kell on kolm."?',
            audio: 'Kell on kolm.',
            options: [
              'Klockan är tre.',
              'Klockan är fem.',
              'Bussen går om tre minuter.',
              'Jag har tre klockor.',
            ],
            answer: 'Klockan är tre.',
            why: '"Kell" betyder både klocka och tid på dygnet.',
          },
          {
            type: 'match',
            prompt: 'Para ihop tidsuttrycken',
            pairs: [
              { et: 'Mis kell on?', sv: 'Vad är klockan?' },
              { et: 'pool viis', sv: 'halv fem (04:30)' },
              { et: 'täna / homme', sv: 'idag / imorgon' },
              { et: 'eile', sv: 'igår' },
            ],
            why: 'Precis som i svenskan räknar estniskan halv mot nästa timme: "pool viis" = halv fem (04:30)!',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Tåget avgår klockan åtta."',
            audio: 'Rong väljub kell kaheksa.',
            bank: ['Rong', 'väljub', 'kell', 'kaheksa.', 'eile'],
            answer: ['Rong', 'väljub', 'kell', 'kaheksa.'],
            why: 'Väljuma = avgå. Kaheksa = åtta!',
          },
          {
            type: 'speak',
            prompt: 'Fråga: "Ursäkta, vad är klockan?"',
            target: 'Vabandust, mis kell on?',
            swedish: 'Ursäkta, vad är klockan?',
            phoneticHint: 'VA-ban-dust, mis KELL on?',
            why: 'Kort, tydligt och suveränt på resan!',
          },
        ],
      },
      {
        id: 'u8-l3',
        title: 'Veckodagar & Planering',
        xp: 35,
        exercises: [
          {
            type: 'match',
            prompt: 'Para ihop veckodagarna',
            pairs: [
              { et: 'esmaspäev', sv: 'måndag (första dagen)' },
              { et: 'kolmapäev', sv: 'onsdag (tredje dagen)' },
              { et: 'reede', sv: 'fredag' },
              { et: 'laupäev / pühapäev', sv: 'lördag / söndag' },
            ],
            why: 'Måndag–torsdag räknas med siffror: esmaspäev (1:a), teisipäev (2:a), kolmapäev (3:e), neljapäev (4:e)!',
          },
          {
            type: 'case',
            prompt: 'Säg "på fredag" (reede + -l): "Vi ses på fredag!"',
            sentenceBefore: 'Kohtume',
            sentenceAfter: '!',
            options: ['reedel', 'reede', 'reedes', 'reedest'],
            answer: 'reedel',
            why: 'För veckodagar använder estniskan -l (adessiv): esmaspäeval, reedel, pühapäeval!',
          },
          {
            type: 'type',
            prompt:
              'Skriv på estniska: "Vi ses imorgon!" (Tips: Kohtume homme!)',
            audio: 'Kohtume homme!',
            answer: 'Kohtume homme!',
            why: 'Kohtuma = träffas → Kohtume = Vi ses!',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Vi ses på fredag klockan fem!"',
            target: 'Kohtume reedel kell viis!',
            swedish: 'Vi ses på fredag klockan fem!',
            phoneticHint: 'KOH-tu-me REE-del kell VIIS!',
            why: 'Nu bokar du träffar som en riktig A2-talare!',
          },
        ],
      },
    ],
  },
  {
    id: 'u9',
    number: 9,
    level: 'A2',
    title: 'Väder, Årstider & Natur',
    subtitle: 'Prata om Östersjövädret, skogen, havet & bastukulturen',
    accent: '#14B8A6',
    guide: {
      summary:
        'Precis som svenskar älskar ester att prata om vädret, skogen (mets), havet (meri) och bastun (saun).',
      rules: [
        {
          title: 'De fyra årstiderna',
          text: 'kevad (vår), suvi (sommar), sügis (höst), talv (vinter).',
        },
        {
          title: 'På sommaren / På vintern (-l)',
          text: 'Precis som veckodagar får årstider ändelsen -l: suvel (på sommaren), talvel (på vintern), kevadel (på våren), sügisel (på hösten).',
        },
        {
          title: 'Väderuttryck med "Sajab"',
          text: '"Sajab vihma" = Det regnar (ordagrant: det faller regn i partitiv). "Sajab lund" = Det snöar!',
        },
      ],
    },
    lessons: [
      {
        id: 'u9-l1',
        title: 'De fyra årstiderna',
        xp: 30,
        exercises: [
          {
            type: 'match',
            prompt: 'Para ihop årstiderna',
            pairs: [
              { et: 'kevad', sv: 'vår' },
              { et: 'suvi', sv: 'sommar' },
              { et: 'sügis', sv: 'höst' },
              { et: 'talv', sv: 'vinter' },
            ],
            why: 'Sügis (höst) uttalas med svenskt y-ljud: SY-gis!',
          },
          {
            type: 'case',
            prompt:
              'Välj rätt form: "På sommaren åker vi till Saaremaa" (suvi → suvel)',
            sentenceBefore: '',
            sentenceAfter: 'me sõidame Saaremaale.',
            options: ['Suvel', 'Suvi', 'Talv', 'Vihm'],
            answer: 'Suvel',
            why: 'Suvi → suvel (på sommaren), talv → talvel (på vintern)!',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Jag älskar den estniska sommaren."',
            audio: 'Mulle meeldib Eesti suvi.',
            bank: ['Mulle', 'meeldib', 'Eesti', 'suvi.', 'talvel'],
            answer: ['Mulle', 'meeldib', 'Eesti', 'suvi.'],
            why: '"Mulle meeldib..." betyder "Jag tycker om..." (ordagrant: för mig behagar).',
          },
          {
            type: 'speak',
            prompt: 'Säg: "På sommaren är det varmt och ljust."',
            target: 'Suvel on soe ja valge.',
            swedish: 'På sommaren är det varmt och ljust.',
            phoneticHint: 'SU-vel on SO-e ja VAL-ge.',
            why: 'Soe = varmt, külm = kallt!',
          },
        ],
      },
      {
        id: 'u9-l2',
        title: 'Sol, regn & snö',
        xp: 30,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad betyder "Täna paistab päike!"?',
            audio: 'Täna paistab päike!',
            options: [
              'Idag skiner solen!',
              'Idag snöar det mycket!',
              'Det blåser kallt!',
              'Jag glömde paraplyet!',
            ],
            answer: 'Idag skiner solen!',
            why: 'Paistma = skina, päike = sol!',
          },
          {
            type: 'match',
            prompt: 'Para ihop väderfraserna',
            pairs: [
              { et: 'Sajab vihma.', sv: 'Det regnar.' },
              { et: 'Sajab lund.', sv: 'Det snöar.' },
              { et: 'On soe.', sv: 'Det är varmt.' },
              { et: 'On külm.', sv: 'Det är kallt.' },
            ],
            why: 'Både vihma (regn) och lund (snö) står i partitiv efter "sajab"!',
          },
          {
            type: 'type',
            prompt:
              'Skriv på estniska: "Det är kallt idag." (Tips: Täna on külm.)',
            audio: 'Täna on külm.',
            answer: 'Täna on külm.',
            why: 'Ü i külm uttalas som svenskt y!',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Idag skiner solen och det är varmt!"',
            target: 'Täna paistab päike ja on soe!',
            swedish: 'Idag skiner solen och det är varmt!',
            phoneticHint: 'TÄ-na PAIS-tab PÄI-ke ja on SO-e!',
            why: 'Perfekt småprat med grannen eller kollegan!',
          },
        ],
      },
      {
        id: 'u9-l3',
        title: 'Skogen, havet & bastun',
        xp: 35,
        exercises: [
          {
            type: 'match',
            prompt: 'Para ihop natur- och kulturorden',
            pairs: [
              { et: 'mets', sv: 'skog' },
              { et: 'meri', sv: 'hav' },
              { et: 'saar', sv: 'ö' },
              { et: 'saun', sv: 'bastu' },
            ],
            why: 'Estland har över 2 200 öar (saared) — störst är Saaremaa och Hiiumaa!',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Vi går till bastun på lördag."',
            audio: 'Me lähme laupäeval sauna.',
            bank: ['Me', 'lähme', 'laupäeval', 'sauna.', 'vihma'],
            answer: ['Me', 'lähme', 'laupäeval', 'sauna.'],
            why: 'Lähme = vi går, sauna = in i bastun (kort illativ)!',
          },
          {
            type: 'mcq',
            prompt: 'Vad betyder "Metsas on vaikne ja ilus."?',
            audio: 'Metsas on vaikne ja ilus.',
            options: [
              'I skogen är det tyst och vackert.',
              'Havet är väldigt kallt.',
              'Ön ligger långt borta.',
              'Bastun är varm.',
            ],
            answer: 'I skogen är det tyst och vackert.',
            why: 'Vaikne = tyst/lugnt, ilus = vackert!',
          },
          {
            type: 'speak',
            prompt: 'Säg: "I Estland är skogen och havet vackra."',
            target: 'Eestis on mets ja meri ilusad.',
            swedish: 'I Estland är skogen och havet vackra.',
            phoneticHint: 'EES-tis on mets ja ME-ri I-lu-sad.',
            why: 'Ilusad är pluralformen av ilus (vacker)!',
          },
        ],
      },
    ],
  },
  {
    id: 'u10',
    number: 10,
    level: 'A2',
    title: 'Dåtidsform — Imperfekt (-sin)',
    subtitle: 'Berätta vad du gjorde igår & i helgen',
    accent: '#6366F1',
    guide: {
      summary:
        'Att prata i dåtid (imperfekt) är ett av de största stegen på A2! I estniskan markeras dåtid oftast med ett tydligt -s- (eller -i-) före personändelsen.',
      rules: [
        {
          title: 'Standardmönstret (-sin, -sid, -s, -sime)',
          text: 'elama (att bo) → ma elasin (jag bodde), sa elasid (du bodde), ta elas (han/hon bodde), me elasime (vi bodde).',
        },
        {
          title: 'Vara i dåtid = Olin / Oli',
          text: 'ma olen → ma olin (jag var), ta on → ta oli (han/hon var), me olime (vi var).',
        },
        {
          title: 'Dricka & Äta (i-imperfekt)',
          text: 'jooma → ma jõin (jag drack), sööma → ma sõin (jag åt), käima → ma käisin (jag besökte/gick).',
        },
      ],
    },
    lessons: [
      {
        id: 'u10-l1',
        title: 'Igår var jag i Tallinn (Olin & Käisin)',
        xp: 30,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad betyder "Eile ma käisin Tallinnas."?',
            audio: 'Eile ma käisin Tallinnas.',
            options: [
              'Igår besökte jag / var jag i Tallinn.',
              'Imorgon åker jag till Tallinn.',
              'Jag bor i Tallinn.',
              'Tallinn är en gammal stad.',
            ],
            answer: 'Igår besökte jag / var jag i Tallinn.',
            why: '"Käima" (att besöka/gå) i dåtid är "ma käisin" (jag var där och kom tillbaka).',
          },
          {
            type: 'match',
            prompt: 'Para ihop nutid (presens) med dåtid (imperfekt)',
            pairs: [
              { et: 'ma olen → ma olin', sv: 'jag är → jag var' },
              { et: 'ma elan → ma elasin', sv: 'jag bor → jag bodde' },
              { et: 'ta on → ta oli', sv: 'han/hon är → var' },
              { et: 'me oleme → me olime', sv: 'vi är → vi var' },
            ],
            why: 'Ser du hur logiskt -i- och -si- markerar dåtid?',
          },
          {
            type: 'case',
            prompt:
              'Välj rätt dåtidsform: "Igår var vädret jättebra!" (oli / on)',
            sentenceBefore: 'Eile',
            sentenceAfter: 'ilm väga ilus!',
            options: ['oli', 'on', 'olin', 'olime'],
            answer: 'oli',
            why: 'Ilm (vädret) = 3:e person singular → "oli" (var)!',
          },
          {
            type: 'speak',
            prompt: 'Berätta: "Igår var jag i Gamla stan."',
            target: 'Eile ma olin vanalinnas.',
            swedish: 'Igår var jag i Gamla stan.',
            phoneticHint: 'EI-le ma O-lin VA-na-lin-nas.',
            why: 'Nu kan du berätta om dina resor!',
          },
        ],
      },
      {
        id: 'u10-l2',
        title: 'Jag drack kaffe & åt kanelbulle',
        xp: 35,
        exercises: [
          {
            type: 'match',
            prompt: 'Para ihop vardagsverben i dåtid',
            pairs: [
              { et: 'ma jõin', sv: 'jag drack' },
              { et: 'ma sõin', sv: 'jag åt' },
              { et: 'ma ostsin', sv: 'jag köpte' },
              { et: 'ma nägin', sv: 'jag såg' },
            ],
            why: 'Lägg märke till mörkt õ i "jõin" (drack) och "sõin" (åt)!',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Vi drack kaffe och åt kanelbulle."',
            audio: 'Me jõime kohvi ja sõime kaneelisaia.',
            bank: ['Me', 'jõime', 'kohvi', 'ja', 'sõime', 'kaneelisaia.'],
            answer: ['Me', 'jõime', 'kohvi', 'ja', 'sõime', 'kaneelisaia.'],
            why: 'Jõime = vi drack, sõime = vi åt!',
          },
          {
            type: 'case',
            prompt:
              'Välj rätt verbform: "Jag köpte två biljetter" (ostma → ma ___)',
            sentenceBefore: 'Ma',
            sentenceAfter: 'kaks piletit.',
            options: ['ostsin', 'ostan', 'olin', 'jõin'],
            answer: 'ostsin',
            why: 'Ostma (köpa) → ma ostsin (jag köpte).',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Igår drack jag kaffe med min vän."',
            target: 'Eile ma jõin kohvi oma sõbraga.',
            swedish: 'Igår drack jag kaffe med min vän.',
            phoneticHint: 'Mörkt õ i JÕIN och SÕB-ra-ga!',
            why: '"Oma" betyder "min/sin egen" och används flitigt i estniskan!',
          },
        ],
      },
      {
        id: 'u10-l3',
        title: 'Vad gjorde du i helgen?',
        xp: 35,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad betyder "Mida sa nädalavahetusel tegid?"?',
            audio: 'Mida sa nädalavahetusel tegid?',
            options: [
              'Vad gjorde du i helgen?',
              'När börjar semestern?',
              'Vart ska du resa imorgon?',
              'Hur länge stannar du?',
            ],
            answer: 'Vad gjorde du i helgen?',
            why: 'Nädalavahetus = helg (veckoslut), tegid = gjorde (du).',
          },
          {
            type: 'build',
            prompt: 'Bygg svaret: "I helgen besökte jag Tartu."',
            audio: 'Nädalavahetusel ma käisin Tartus.',
            bank: ['Nädalavahetusel', 'ma', 'käisin', 'Tartus.', 'homme'],
            answer: ['Nädalavahetusel', 'ma', 'käisin', 'Tartus.'],
            why: 'Ett klockrent A2-svar på måndagsmorgonen!',
          },
          {
            type: 'type',
            prompt:
              'Skriv på estniska: "Det var jättekul!" (Tips: See oli väga lahe!)',
            audio: 'See oli väga lahe!',
            answer: 'See oli väga lahe!',
            why: 'See oli = det var!',
          },
          {
            type: 'speak',
            prompt:
              'Berätta om helgen: "I helgen besökte jag Tartu, det var jättekul!"',
            target: 'Nädalavahetusel ma käisin Tartus, see oli väga lahe!',
            swedish: 'I helgen besökte jag Tartu, det var jättekul!',
            phoneticHint: 'NÄ-da-la-va-he-tu-sel ma KÄI-sin TAR-tus.',
            why: 'Nu behärskar du dåtid i vardagssamtal!',
          },
        ],
      },
    ],
  },
  {
    id: 'u11',
    number: 11,
    level: 'A2',
    title: 'Stadieväxling (Astmevaheldus)',
    subtitle: 'Knäck koden till varför ordstammen växlar i estniskan',
    accent: '#8B5CF6',
    guide: {
      summary:
        'På A2-nivå upptäcker man estniskans mest fascinerande mönster: stadieväxling (astmevaheldus). Precis som svenska "bok → böcker" eller "sjunga → sjöng" växlar stammen mellan starkt och svagt stadium!',
      rules: [
        {
          title: 'Bortfall av bokstav (tuba → toa)',
          text: 'I svagt stadium mjuknar eller faller en konsonant bort: tuba (rum) → toas (i rummet), pood (butik) → poes (i butiken), leib (bröd) → leiva (brödets).',
        },
        {
          title: 'Konsonantförenkling (kott → koti)',
          text: 'Dubbel konsonant blir enkel i genitiv/inessiv: kott (väska) → kotis (i väskan), linn (stad) → linna (stadens).',
        },
        {
          title: 'Samma mönster på verb (lugema → loen)',
          text: 'lugema (läsa) → ma loen (jag läser), tegema (göra) → ma teen (jag gör)!',
        },
      ],
    },
    lessons: [
      {
        id: 'u11-l1',
        title: 'Tuba → Toas & Pood → Poes',
        xp: 35,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Varför heter "i rummet" "toas" när grundformen är "tuba"?',
            audio: 'Ma olen toas.',
            options: [
              'Stadieväxling: b faller bort i svagt stadium (tuba → toa + s)',
              'Det är ett helt annat ord',
              'Det betyder "på taket"',
              'Det är plural',
            ],
            answer:
              'Stadieväxling: b faller bort i svagt stadium (tuba → toa + s)',
            why: 'När du lär dig genitivformen (toa, poe, leiva) får du automatiskt inessiv (-s), elativ (-st) och adessiv (-l)!',
          },
          {
            type: 'match',
            prompt: 'Para ihop stark grundform med svag inessivform (-s)',
            pairs: [
              { et: 'tuba → toas', sv: 'rum → i rummet' },
              { et: 'pood → poes', sv: 'butik → i butiken' },
              { et: 'kott → kotis', sv: 'väska → i väskan' },
              { et: 'mets → metsas', sv: 'skog → i skogen' },
            ],
            why: 'Jämför "pood → poes" och "kott → kotis" — superlogiskt när man väl sett mönstret!',
          },
          {
            type: 'case',
            prompt: 'Välj rätt form: "Telefonen ligger i väskan" (kott → ___)',
            sentenceBefore: 'Telefon on',
            sentenceAfter: '.',
            options: ['kotis', 'kott', 'toas', 'poes'],
            answer: 'kotis',
            why: 'Kott (stark) → koti (svag) + s = kotis (i väskan)!',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Mamma är i butiken och min väska är i rummet."',
            target: 'Ema on poes ja minu kott on toas.',
            swedish: 'Mamma är i butiken och min väska är i rummet.',
            phoneticHint: 'PO-es (två stavelser) och TO-as (två stavelser)!',
            why: 'Två stadieväxlingar i en enda naturlig mening!',
          },
        ],
      },
      {
        id: 'u11-l2',
        title: 'Lugema → Loen & Tegema → Teen',
        xp: 35,
        exercises: [
          {
            type: 'match',
            prompt: 'Para ihop infinitiv med jag-formen',
            pairs: [
              { et: 'lugema → ma loen', sv: 'att läsa → jag läser' },
              { et: 'tegema → ma teen', sv: 'att göra → jag gör' },
              { et: 'nägema → ma näen', sv: 'att se → jag ser' },
              { et: 'pidama → ma pean', sv: 'att måste → jag måste' },
            ],
            why: 'De här fyra verben används varje timme i estniskan — g läggs till i infinitiv och faller bort i presens!',
          },
          {
            type: 'case',
            prompt:
              'Välj rätt form: "Jag läser en intressant bok" (lugema → ma ___)',
            sentenceBefore: 'Ma',
            sentenceAfter: 'huvitavat raamatut.',
            options: ['loen', 'lugema', 'teen', 'näen'],
            answer: 'loen',
            why: 'Lugema → ma loen (jag läser). Huvitav = intressant!',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Jag måste gå till jobbet nu."',
            audio: 'Ma pean nüüd tööle minema.',
            bank: ['Ma', 'pean', 'nüüd', 'tööle', 'minema.'],
            answer: ['Ma', 'pean', 'nüüd', 'tööle', 'minema.'],
            why: 'Efter "ma pean" (jag måste) står nästa verb alltid i -ma-infinitiv (minema)!',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Jag läser en bok och dricker te."',
            target: 'Ma loen raamatut ja joon teed.',
            swedish: 'Jag läser en bok och dricker te.',
            phoneticHint: 'LO-en RAA-ma-tut ja JOON TEED.',
            why: 'Här kombinerar du stadieväxling (loen) med partitiv (raamatut, teed)!',
          },
        ],
      },
      {
        id: 'u11-l3',
        title: 'Mönsterdetektiven',
        xp: 40,
        exercises: [
          {
            type: 'mcq',
            prompt:
              'Om "leib" (bröd) blir "leiva" i genitiv, vad blir då "jag äter smörgås med ost" (juustuga)?',
            audio: 'Ma söön leiba juustuga.',
            options: [
              'Ma söön leiba juustuga.',
              'Ma söön leib juust.',
              'Ma söön leivas juust.',
              'Ma söön leivast.',
            ],
            answer: 'Ma söön leiba juustuga.',
            why: 'Partitiv av leib är "leiba", och "juustuga" betyder "med ost"!',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Vad gör du ikväll?"',
            audio: 'Mida sa täna õhtul teed?',
            bank: ['Mida', 'sa', 'täna', 'õhtul', 'teed?'],
            answer: ['Mida', 'sa', 'täna', 'õhtul', 'teed?'],
            why: 'Tegema → sa teed (du gör)!',
          },
          {
            type: 'type',
            prompt: 'Skriv på estniska: "Jag ser dig!" (Tips: Ma näen sind!)',
            audio: 'Ma näen sind!',
            answer: 'Ma näen sind!',
            why: 'Nägema → ma näen (jag ser)!',
          },
          {
            type: 'speak',
            prompt: 'Säg: "Vad gör du ikväll? Jag läser en bok hemma."',
            target: 'Mida sa täna õhtul teed? Ma loen kodus raamatut.',
            swedish: 'Vad gör du ikväll? Jag läser en bok hemma.',
            phoneticHint:
              'MI-da sa TÄ-na ÕH-tul TEED? Ma LO-en KO-dus RAA-ma-tut.',
            why: '"Kodus" betyder "hemma" (kodu + s)!',
          },
        ],
      },
    ],
  },
  {
    id: 'u12',
    number: 12,
    level: 'A2',
    title: 'Vardagsdialoger & A2 Slutprov',
    subtitle: 'Sammansatta meningar (sest, aga, kui), apotek & fria samtal',
    accent: '#F43F5E',
    guide: {
      summary:
        'I kursens avslutande A2-enhet binder du ihop dina tankar med bindeord och tränar verkliga samtal på restaurang, apotek och i vardagen.',
      rules: [
        {
          title: 'Bind ihop meningar',
          text: 'sest (eftersom/för att), aga (men), kui (om/när), et (att).',
        },
        {
          title: 'På apoteket / Hälsa',
          text: '"Mul valutab pea" = Jag har ont i huvudet (ordagrant: på mig värker huvudet). "Mul on nohu" = Jag är förkyld/snorig.',
        },
        {
          title: 'Motivera dina val',
          text: '"Ma õpin eesti keelt, sest mulle meeldib Eesti!" (Jag lär mig estniska eftersom jag gillar Estland!).',
        },
      ],
    },
    lessons: [
      {
        id: 'u12-l1',
        title: 'Bind ihop dina tankar (Sest, Aga, Kui)',
        xp: 35,
        exercises: [
          {
            type: 'match',
            prompt: 'Para ihop bindeorden som lyfter dig till A2',
            pairs: [
              { et: 'sest', sv: 'eftersom / för att' },
              { et: 'aga', sv: 'men' },
              { et: 'kui', sv: 'om / när' },
              { et: 'et', sv: 'att (bisats)' },
            ],
            why: 'Med de här fyra småorden låter din estniska genast flytande och sammanhängande!',
          },
          {
            type: 'build',
            prompt:
              'Bygg meningen: "Jag lär mig estniska eftersom jag gillar Estland."',
            audio: 'Ma õpin eesti keelt, sest mulle meeldib Eesti.',
            bank: [
              'Ma',
              'õpin',
              'eesti',
              'keelt,',
              'sest',
              'mulle',
              'meeldib',
              'Eesti.',
            ],
            answer: [
              'Ma',
              'õpin',
              'eesti',
              'keelt,',
              'sest',
              'mulle',
              'meeldib',
              'Eesti.',
            ],
            why: 'Kommatecken sätts alltid före "sest", "aga" och "et" i estniskan!',
          },
          {
            type: 'case',
            prompt: 'Välj rätt bindeord: "Kaffet är varmt, ___ teet är kallt."',
            sentenceBefore: 'Kohv on soe,',
            sentenceAfter: 'tee on külm.',
            options: ['aga', 'sest', 'kui', 'ja'],
            answer: 'aga',
            why: '"Aga" betyder "men" och markerar en kontrast.',
          },
          {
            type: 'speak',
            prompt:
              'Säg: "Jag bor i Sverige, men jag reser ofta till Tallinn."',
            target: 'Ma elan Rootsis, aga ma sõidan tihti Tallinnasse.',
            swedish: 'Jag bor i Sverige, men jag reser ofta till Tallinn.',
            phoneticHint:
              'Ma E-lan ROOT-sis, A-ga ma SÕI-dan TIH-ti TAL-lin-nas-se.',
            why: '"Tihti" betyder "ofta"!',
          },
        ],
      },
      {
        id: 'u12-l2',
        title: 'På apoteket & må bra',
        xp: 35,
        exercises: [
          {
            type: 'mcq',
            prompt: 'Vad betyder "Mul valutab pea." på apoteket (apteek)?',
            audio: 'Mul valutab pea.',
            options: [
              'Jag har ont i huvudet.',
              'Jag behöver plåster.',
              'Var ligger sjukhuset?',
              'Jag mår utmärkt!',
            ],
            answer: 'Jag har ont i huvudet.',
            why: 'Valutama = värka/göra ont, pea = huvud!',
          },
          {
            type: 'match',
            prompt: 'Para ihop apoteks- och hälsofraserna',
            pairs: [
              { et: 'apteek', sv: 'apotek' },
              { et: 'pea / kurk', sv: 'huvud / hals' },
              { et: 'Mul on nohu.', sv: 'Jag är snorig / förkyld.' },
              { et: 'Saa terveks!', sv: 'Krya på dig!' },
            ],
            why: '"Saa terveks!" betyder ordagrant "Bli frisk!" — motsvarar svenskans Krya på dig!',
          },
          {
            type: 'build',
            prompt: 'Bygg meningen: "Jag har ont i halsen och behöver te."',
            audio: 'Mul valutab kurk ja ma vajan teed.',
            bank: ['Mul', 'valutab', 'kurk', 'ja', 'ma', 'vajan', 'teed.'],
            answer: ['Mul', 'valutab', 'kurk', 'ja', 'ma', 'vajan', 'teed.'],
            why: 'Vajama = behöva → ma vajan (jag behöver)!',
          },
          {
            type: 'speak',
            prompt: 'Önska en kompis: "Krya på dig! Vi ses på måndag."',
            target: 'Saa terveks! Kohtume esmaspäeval.',
            swedish: 'Krya på dig! Vi ses på måndag.',
            phoneticHint: 'SAA TER-veks! KOH-tu-me ES-mas-päe-val.',
            why: 'Varmt, omtänksamt och helt idiomatiskt!',
          },
        ],
      },
      {
        id: 'u12-l3',
        title: 'Stora A2-Slutprovet 🏆',
        xp: 50,
        exercises: [
          {
            type: 'build',
            prompt:
              'Bygg hela A2-berättelsen: "Igår var jag i Tallinn och drack kaffe med min vän."',
            audio: 'Eile ma käisin Tallinnas ja jõin kohvi oma sõbraga.',
            bank: [
              'Eile',
              'ma',
              'käisin',
              'Tallinnas',
              'ja',
              'jõin',
              'kohvi',
              'oma',
              'sõbraga.',
            ],
            answer: [
              'Eile',
              'ma',
              'käisin',
              'Tallinnas',
              'ja',
              'jõin',
              'kohvi',
              'oma',
              'sõbraga.',
            ],
            why: 'Imperfekt (käisin, jõin) + inessiv (Tallinnas) + partitiv (kohvi) + komitativ (sõbraga)!',
          },
          {
            type: 'case',
            prompt:
              'Välj rätt form: "På sommaren läser jag böcker i skogen" (suvi → ___)',
            sentenceBefore: '',
            sentenceAfter: 'ma loen metsas raamatuid.',
            options: ['Suvel', 'Suvi', 'Talv', 'Eile'],
            answer: 'Suvel',
            why: 'Suvel (på sommaren) + loen (stadieväxling av lugema) + metsas (inessiv)!',
          },
          {
            type: 'match',
            prompt: 'A2 Mästarmatchning',
            pairs: [
              { et: 'Kui palju see maksab?', sv: 'Hur mycket kostar den?' },
              {
                et: 'Sajab vihma, aga on soe.',
                sv: 'Det regnar, men det är varmt.',
              },
              { et: 'Ma pean nüüd minema.', sv: 'Jag måste gå nu.' },
              { et: 'Saa terveks!', sv: 'Krya på dig!' },
            ],
            why: 'Du klarar nu hela bredden från A1 till A2!',
          },
          {
            type: 'speak',
            prompt:
              'A2 Slutprov: "Jag lär mig estniska eftersom jag älskar Estland. Vi ses snart!"',
            target:
              'Ma õpin eesti keelt, sest mulle meeldib Eesti. Kohtume varsti!',
            swedish:
              'Jag lär mig estniska eftersom jag älskar Estland. Vi ses snart!',
            phoneticHint:
              'Ma Õ-pin EES-ti KEELT, sest MUL-le MEEL-dib EES-ti. KOH-tu-me VARS-ti!',
            why: 'Palju õnne, A2-mästare! Du kan nu resa, småprata, handla och berätta historier på estniska!',
          },
        ],
      },
    ],
  },
];

// ============================================================================
// 6. KASUSLABBET, PRONUNCIATION STUDIO & WORDBANK DATA (A1 + A2)
// ============================================================================

const CASE_NOUNS = [
  {
    base: 'kohv',
    sv: 'kaffe',
    tag: 'A1 Vardag',
    forms: {
      nom: { et: 'kohv', ex: 'Kohv on kuum.', svEx: 'Kaffet är varmt.' },
      gen: { et: 'kohvi', ex: 'kohvi hind', svEx: 'kaffets pris' },
      part: { et: 'kohvi', ex: 'Ma joon kohvi.', svEx: 'Jag dricker kaffe.' },
      ill: { et: 'kohvisse', ex: 'piim kohvisse', svEx: 'mjölk i kaffet' },
      ine: {
        et: 'kohvis',
        ex: 'Kohvis on piim.',
        svEx: 'I kaffet är det mjölk.',
      },
      ela: { et: 'kohvist', ex: 'räägime kohvist', svEx: 'vi pratar om kaffe' },
      all: {
        et: 'kohvile',
        ex: 'Lähme kohvile!',
        svEx: 'Vi går och tar en fika!',
      },
      ade: { et: 'kohvil', ex: 'olen kohvil', svEx: 'jag är på fika' },
      kom: { et: 'kohviga', ex: 'sai kohviga', svEx: 'bulle med kaffe' },
    },
  },
  {
    base: 'Tallinn',
    sv: 'Tallinn',
    tag: 'A1 Plats',
    forms: {
      nom: {
        et: 'Tallinn',
        ex: 'Tallinn on ilus.',
        svEx: 'Tallinn är vackert.',
      },
      gen: {
        et: 'Tallinna',
        ex: 'Tallinna vanalinn',
        svEx: 'Tallinns gamla stad',
      },
      part: {
        et: 'Tallinna',
        ex: 'Ma armastan Tallinna.',
        svEx: 'Jag älskar Tallinn.',
      },
      ill: {
        et: 'Tallinnasse',
        ex: 'Ma sõidan Tallinnasse.',
        svEx: 'Jag åker till Tallinn.',
      },
      ine: {
        et: 'Tallinnas',
        ex: 'Ma elan Tallinnas.',
        svEx: 'Jag bor i Tallinn.',
      },
      ela: {
        et: 'Tallinnast',
        ex: 'Rong tuleb Tallinnast.',
        svEx: 'Tåget kommer från Tallinn.',
      },
      all: { et: 'Tallinnale', ex: 'lähedal Tallinnale', svEx: 'nära Tallinn' },
      ade: {
        et: 'Tallinnal',
        ex: 'Tallinnal on meri.',
        svEx: 'Tallinn har hav.',
      },
      kom: {
        et: 'Tallinnaga',
        ex: 'koos Tallinnaga',
        svEx: 'tillsammans med Tallinn',
      },
    },
  },
  {
    base: 'pood',
    sv: 'butik (stadieväxling!)',
    tag: 'A2 Stamväxling',
    forms: {
      nom: {
        et: 'pood',
        ex: 'See pood on suur.',
        svEx: 'Den här butiken är stor.',
      },
      gen: { et: 'poe', ex: 'poe uks', svEx: 'butikens dörr (d faller bort!)' },
      part: {
        et: 'poodi',
        ex: 'Ma lähen poodi.',
        svEx: 'Jag går till butiken.',
      },
      ill: {
        et: 'poodi / poesse',
        ex: 'Astu poodi sisse!',
        svEx: 'Kliv in i butiken!',
      },
      ine: { et: 'poes', ex: 'Ema on poes.', svEx: 'Mamma är i butiken.' },
      ela: {
        et: 'poest',
        ex: 'Ma tulen poest.',
        svEx: 'Jag kommer från butiken.',
      },
      all: { et: 'poele', ex: 'poele lähedal', svEx: 'nära butiken' },
      ade: {
        et: 'poel',
        ex: 'Poel on uus nimi.',
        svEx: 'Butiken har ett nytt namn.',
      },
      kom: { et: 'poega', ex: 'rahul poega', svEx: 'nöjd med butiken' },
    },
  },
  {
    base: 'tuba',
    sv: 'rum (stadieväxling!)',
    tag: 'A2 Stamväxling',
    forms: {
      nom: { et: 'tuba', ex: 'Tuba on valge.', svEx: 'Rummet är ljust.' },
      gen: {
        et: 'toa',
        ex: 'toa võti',
        svEx: 'rummets nyckel (b faller bort!)',
      },
      part: { et: 'tuba', ex: 'Ma koristan tuba.', svEx: 'Jag städar rummet.' },
      ill: { et: 'tuppa', ex: 'Tule tuppa!', svEx: 'Kom in i rummet!' },
      ine: { et: 'toas', ex: 'Kass on toas.', svEx: 'Katten är i rummet.' },
      ela: {
        et: 'toast',
        ex: 'Ta läks toast välja.',
        svEx: 'Han/hon gick ut ur rummet.',
      },
      all: { et: 'toale', ex: 'vaade toale', svEx: 'utsikt mot rummet' },
      ade: { et: 'toal', ex: 'Toal on rõdu.', svEx: 'Rummet har balkong.' },
      kom: {
        et: 'toaga',
        ex: 'Olen toaga rahul.',
        svEx: 'Jag är nöjd med rummet.',
      },
    },
  },
  {
    base: 'mets',
    sv: 'skog',
    tag: 'A2 Natur',
    forms: {
      nom: { et: 'mets', ex: 'Mets on roheline.', svEx: 'Skogen är grön.' },
      gen: { et: 'metsa', ex: 'metsa tee', svEx: 'skogens stig' },
      part: {
        et: 'metsa',
        ex: 'Ma armastan metsa.',
        svEx: 'Jag älskar skogen.',
      },
      ill: { et: 'metsa', ex: 'Lähme metsa!', svEx: 'Vi går ut i skogen!' },
      ine: {
        et: 'metsas',
        ex: 'Metsas on vaikne.',
        svEx: 'I skogen är det tyst.',
      },
      ela: {
        et: 'metsast',
        ex: 'Me tuleme metsast.',
        svEx: 'Vi kommer från skogen.',
      },
      all: { et: 'metsale', ex: 'lähedal metsale', svEx: 'nära skogen' },
      ade: { et: 'metsal', ex: 'Metsal on rahu.', svEx: 'Skogen har lugn.' },
      kom: {
        et: 'metsaga',
        ex: 'koos metsaga',
        svEx: 'tillsammans med skogen',
      },
    },
  },
  {
    base: 'sõber',
    sv: 'vän',
    tag: 'A1–A2 Person',
    forms: {
      nom: {
        et: 'sõber',
        ex: 'Ta on minu sõber.',
        svEx: 'Han/hon är min vän.',
      },
      gen: { et: 'sõbra', ex: 'sõbra maja', svEx: 'vännens hus' },
      part: {
        et: 'sõpra',
        ex: 'Ma ootan sõpra.',
        svEx: 'Jag väntar på en vän.',
      },
      ill: { et: 'sõbrasse', ex: 'usun sõbrasse', svEx: 'jag tror på min vän' },
      ine: {
        et: 'sõbras',
        ex: 'sõbras on jõud',
        svEx: 'i en vän finns styrka',
      },
      ela: {
        et: 'sõbrast',
        ex: 'räägin sõbrast',
        svEx: 'jag pratar om en vän',
      },
      all: {
        et: 'sõbrale',
        ex: 'Kingin sõbrale raamatu.',
        svEx: 'Jag ger en bok till vännen.',
      },
      ade: { et: 'sõbral', ex: 'Sõbral on koer.', svEx: 'Vännen har en hund.' },
      kom: {
        et: 'sõbraga',
        ex: 'Ma joon kohvi sõbraga.',
        svEx: 'Jag dricker kaffe med en vän.',
      },
    },
  },
];

const CASE_ROWS = [
  { key: 'nom', name: 'Nominativ', q: 'Kes? Mis? (Grundform)' },
  { key: 'gen', name: 'Genitiv', q: 'Kelle? Mille? (Ägande / stam)' },
  { key: 'part', name: 'Partitiv', q: 'Keda? Mida? (Delobjekt / antal)' },
  { key: 'ill', name: 'Illativ', q: 'Kuhu? (In i / till)' },
  { key: 'ine', name: 'Inessiv (-s)', q: 'Kus? (I / inuti)' },
  { key: 'ela', name: 'Elativ (-st)', q: 'Kust? (Ut ur / från)' },
  { key: 'all', name: 'Allativ (-le)', q: 'Kellele? Kuhu? (Till / åt)' },
  { key: 'ade', name: 'Adessiv (-l)', q: 'Kel? Kus? (På / hos)' },
  { key: 'kom', name: 'Komitativ (-ga)', q: 'Kellega? Millega? (Med)' },
];

const PRONUNCIATION_PACKS = [
  {
    id: 'pack-vowels',
    title: 'Kluriga õ-, ä-, ö- och ü-ord',
    subtitle: 'Träna de vokaler som skiljer estniska och svenska åt',
    phrases: [
      {
        id: 'p-v1',
        et: 'Sõber sööb õuna õues.',
        sv: 'Vännen äter äpple utomhus.',
        hint: 'Orundat mörkt õ i sõber/õuna/õues, rundat ö i sööb.',
      },
      {
        id: 'p-v2',
        et: 'Üks kohv piimaga, palun.',
        sv: 'En kaffe med mjölk, tack.',
        hint: 'Ü uttalas som svenskt y i "ny".',
      },
      {
        id: 'p-v3',
        et: 'Tere õhtust ja head ööd!',
        sv: 'God kväll och god natt!',
        hint: 'Kontrast mellan õ i õhtust och långt ö i ööd.',
      },
      {
        id: 'p-v4',
        et: 'Päike paistab täna.',
        sv: 'Solen skiner idag.',
        hint: 'Tydligt äi i päike och paistab.',
      },
    ],
  },
  {
    id: 'pack-length',
    title: 'Längdgrader (Välded)',
    subtitle: 'Håll vokaler och dubbelkonsonanter tydligt',
    phrases: [
      {
        id: 'p-l1',
        et: 'Ma sõidan Tallinnasse.',
        sv: 'Jag åker till Tallinn.',
        hint: 'Tydligt dubbelt l och dubbelt s i Tal-lin-nas-se.',
      },
      {
        id: 'p-l2',
        et: 'Koolis on palju sõpru.',
        sv: 'I skolan finns många vänner.',
        hint: 'Långt o i koo-lis.',
      },
      {
        id: 'p-l3',
        et: 'Palun räägi aeglasemalt.',
        sv: 'Snälla, tala långsammare.',
        hint: 'Långt ä i rää-gi.',
      },
      {
        id: 'p-l4',
        et: 'Ma õpin eesti keelt.',
        sv: 'Jag lär mig estniska.',
        hint: 'Långt e i ee-sti och keelt.',
      },
    ],
  },
  {
    id: 'pack-a2',
    title: '✨ A2 Vardag, Dåtid & Siffror',
    subtitle: 'Flöde i längre A2-meningar med imperfekt och priser',
    phrases: [
      {
        id: 'p-a1',
        et: 'Eile ma käisin Tallinnas ja jõin kohvi.',
        sv: 'Igår besökte jag Tallinn och drack kaffe.',
        hint: 'Tydligt mörkt õ i jõin och dubbelt l i Tallinnas.',
      },
      {
        id: 'p-a2',
        et: 'Vabandust, kui palju see maksab?',
        sv: 'Ursäkta, hur mycket kostar den här?',
        hint: 'Betona KUI och PAL-ju, jämnt tempo.',
      },
      {
        id: 'p-a3',
        et: 'Suvel ma loen metsas raamatut.',
        sv: 'På sommaren läser jag en bok i skogen.',
        hint: 'Två stavelser i lo-en, tydligt s i met-sas.',
      },
      {
        id: 'p-a4',
        et: 'Ma õpin eesti keelt, sest mulle meeldib Eesti.',
        sv: 'Jag lär mig estniska eftersom jag gillar Estland.',
        hint: 'Pausa naturligt vid kommatecknet före sest.',
      },
    ],
  },
  {
    id: 'pack-slang',
    title: '🔥 Ungdomsslang & Gatuflyt',
    subtitle: 'Telliskivi-vibe, snabba reaktioner & chattfraser',
    phrases: [
      {
        id: 'p-s1',
        et: 'Tsau sõps, mis toimub?',
        sv: 'Tja polare, vad händer?',
        hint: 'Mjukt "tsao", orundat õ i SÕPS.',
      },
      {
        id: 'p-s2',
        et: 'See on täiesti lamp!',
        sv: 'Det är helt random!',
        hint: 'TÄI-es-ti LAMP — håll tempot uppe.',
      },
      {
        id: 'p-s3',
        et: 'Räigelt lahe, davai!',
        sv: 'Sjukt kul, vi kör!',
        hint: 'Tydligt äi i RÄI-gelt och mjukt "da-vai".',
      },
      {
        id: 'p-s4',
        et: 'Mul on täiega kõht tühi.',
        sv: 'Jag är sjukt hungrig.',
        hint: 'Mörkt õ i KÕHT och svenskt y i TÜ-hi!',
      },
    ],
  },
];

const WORDBANK = [
  {
    et: 'Tere!',
    sv: 'Hej!',
    unit: 1,
    level: 'A1',
    note: 'Fungerar hela dagen.',
  },
  {
    et: 'Tere hommikust!',
    sv: 'God morgon!',
    unit: 1,
    level: 'A1',
    note: 'Hommik = morgon.',
  },
  {
    et: 'Tänan! / Aitäh!',
    sv: 'Tack!',
    unit: 1,
    level: 'A1',
    note: 'Två lika vanliga sätt att tacka.',
  },
  {
    et: 'Palun!',
    sv: 'Varsågod / Snälla!',
    unit: 1,
    level: 'A1',
    note: 'Används både när du ber och ger.',
  },
  {
    et: 'kohv',
    sv: 'kaffe',
    unit: 1,
    level: 'A1',
    cousin: true,
    note: 'Svensk kusin!',
  },
  {
    et: 'kool',
    sv: 'skola',
    unit: 1,
    level: 'A1',
    cousin: true,
    note: 'Långt o!',
  },
  {
    et: 'paber',
    sv: 'papper',
    unit: 1,
    level: 'A1',
    cousin: true,
    note: 'Svensk kusin!',
  },
  {
    et: 'Rootsi',
    sv: 'Sverige',
    unit: 1,
    level: 'A1',
    cousin: true,
    note: 'Ma olen Rootsist = Jag kommer från Sverige.',
  },
  {
    et: 'piim',
    sv: 'mjölk',
    unit: 2,
    level: 'A1',
    note: 'piimaga = med mjölk.',
  },
  {
    et: 'vesi',
    sv: 'vatten',
    unit: 2,
    level: 'A1',
    note: 'Partitiv: vett (Ma joon vett).',
  },
  {
    et: 'kaneelisai',
    sv: 'kanelbulle',
    unit: 2,
    level: 'A1',
    cousin: true,
    note: 'Kanel + sai (vetebröd).',
  },
  {
    et: 'Arve, palun!',
    sv: 'Notan, tack!',
    unit: 2,
    level: 'A1',
    note: 'På restaurang och kafé.',
  },
  {
    et: 'tema / ta',
    sv: 'han / hon (könsneutralt)',
    unit: 3,
    level: 'A1',
    note: 'Estniskan gör ingen skillnad på han och hon.',
  },
  {
    et: 'ema / isa',
    sv: 'mamma / pappa',
    unit: 3,
    level: 'A1',
    note: 'Familjens grundord.',
  },
  {
    et: 'õde / vend',
    sv: 'syster / bror',
    unit: 3,
    level: 'A1',
    note: 'õde uttalas med mörkt õ.',
  },
  {
    et: 'sõber',
    sv: 'vän',
    unit: 3,
    level: 'A1',
    note: 'Genitiv: sõbra, komitativ: sõbraga.',
  },
  {
    et: 'vanalinn',
    sv: 'gamla stan',
    unit: 4,
    level: 'A1',
    note: 'vana (gammal) + linn (stad).',
  },
  {
    et: 'sadam',
    sv: 'hamn',
    unit: 4,
    level: 'A1',
    note: 'sadamasse = till hamnen.',
  },
  {
    et: 'lennujaam',
    sv: 'flygplats',
    unit: 4,
    level: 'A1',
    note: 'lennuk + jaam.',
  },
  { et: 'õun', sv: 'äpple', unit: 5, level: 'A1', note: 'Klassiskt õ-ord!' },
  {
    et: 'päike',
    sv: 'sol',
    unit: 5,
    level: 'A1',
    note: 'Päike paistab = Solen skiner.',
  },
  {
    et: 'laev',
    sv: 'färja / fartyg',
    unit: 6,
    level: 'A1',
    note: 'Laev sõidab Tallinnasse.',
  },
  {
    et: 'pilet',
    sv: 'biljett',
    unit: 6,
    level: 'A1',
    cousin: true,
    note: 'Üks pilet Tallinnasse!',
  },
  {
    et: 'Tsau! / Jou!',
    sv: 'Tja! / Hej!',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'Tere!',
    note: 'Standardhälsning mellan kompisar.',
  },
  {
    et: 'Davai!',
    sv: 'Kör! / Okej! / Vi ses!',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'Hästi / Nägemist',
    note: 'Estniskans mest mångsidiga ungdomsord.',
  },
  {
    et: 'sõps',
    sv: 'polare / bästis',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'sõber',
    note: 'Ungdomlig förkortning av sõber.',
  },
  {
    et: 'täiesti lamp',
    sv: 'helt random / meningslöst',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'juhuslik / mõttetu',
    note: 'Bokstavligen "helt lampa"!',
  },
  {
    et: 'suva / savi',
    sv: 'skitsamma / bryr mig inte',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'ükskõik',
    note: '"Mul on savi!" = Jag bryr mig inte ett dugg.',
  },
  {
    et: 'rets / retsilt',
    sv: 'galet / sjukt',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'väga / hullult',
    note: 'Ex: "Retsilt lahe!"',
  },
  {
    et: 'timm',
    sv: 'toppen / chill / helt rätt',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'korras / suurepärane',
    note: 'Kõik on timm = Allt är grymt!',
  },
  {
    et: 'ülikõva',
    sv: 'supergrymt / fett coolt',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'väga lahe',
    note: 'üli (super) + kõva (grym).',
  },
  {
    et: 'täiega',
    sv: 'sjukt mycket / 100 %',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'täielikult',
    note: 'Mulle meeldib täiega!',
  },
  {
    et: 'nagu',
    sv: 'typ / liksom',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'nagu (jämförelse)',
    note: 'Används precis som svenskt "typ".',
  },
  {
    et: 'päriselt?!',
    sv: 'på riktigt?! / seriöst?!',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'tõesti?',
    note: 'Perfekt reaktion i chatt och samtal.',
  },
  {
    et: 'kass on peal',
    sv: 'ha ångest / vara deppig/bakis',
    unit: 7,
    level: 'A1+',
    slang: true,
    formal: 'halb tuju',
    note: 'Bokstavligen: "katten är på"!',
  },
  {
    et: 'Kui palju see maksab?',
    sv: 'Hur mycket kostar den här?',
    unit: 8,
    level: 'A2',
    note: 'Viktigaste frågan i butik och på marknad.',
  },
  {
    et: 'kakskümmend / sada / tuhat',
    sv: '20 / 100 / 1000',
    unit: 8,
    level: 'A2',
    note: 'Talsystemet i estniska.',
  },
  {
    et: 'Mis kell on?',
    sv: 'Vad är klockan?',
    unit: 8,
    level: 'A2',
    note: 'Kell on kolm = Klockan är tre.',
  },
  {
    et: 'eile / täna / homme',
    sv: 'igår / idag / imorgon',
    unit: 8,
    level: 'A2',
    note: 'Tidsmarkörer för dåtid, nutid och framtid.',
  },
  {
    et: 'esmaspäev / reede',
    sv: 'måndag / fredag',
    unit: 8,
    level: 'A2',
    note: 'reedel = på fredag.',
  },
  {
    et: 'kevad / suvi / sügis / talv',
    sv: 'vår / sommar / höst / vinter',
    unit: 9,
    level: 'A2',
    note: 'suvel = på sommaren, talvel = på vintern.',
  },
  {
    et: 'Sajab vihma / lund.',
    sv: 'Det regnar / snöar.',
    unit: 9,
    level: 'A2',
    note: 'Väderuttryck med partitiv.',
  },
  {
    et: 'mets / meri / saar / saun',
    sv: 'skog / hav / ö / bastu',
    unit: 9,
    level: 'A2',
    note: 'Estnisk natur och bastukultur.',
  },
  {
    et: 'ma olin / ma käisin',
    sv: 'jag var / jag besökte',
    unit: 10,
    level: 'A2',
    note: 'Imperfekt (dåtidsform).',
  },
  {
    et: 'ma jõin / ma sõin',
    sv: 'jag drack / jag åt',
    unit: 10,
    level: 'A2',
    note: 'Mörkt õ i båda formerna!',
  },
  {
    et: 'nädalavahetus',
    sv: 'helg / veckoslut',
    unit: 10,
    level: 'A2',
    note: 'nädalavahetusel = i helgen.',
  },
  {
    et: 'pood → poes',
    sv: 'butik → i butiken',
    unit: 11,
    level: 'A2',
    note: 'Stadieväxling: d faller bort.',
  },
  {
    et: 'tuba → toas',
    sv: 'rum → i rummet',
    unit: 11,
    level: 'A2',
    note: 'Stadieväxling: b faller bort.',
  },
  {
    et: 'lugema → ma loen',
    sv: 'att läsa → jag läser',
    unit: 11,
    level: 'A2',
    note: 'Verb med stadieväxling.',
  },
  {
    et: 'tegema → ma teen',
    sv: 'att göra → jag gör',
    unit: 11,
    level: 'A2',
    note: 'Verb med stadieväxling.',
  },
  {
    et: 'sest / aga / kui / et',
    sv: 'eftersom / men / om / att',
    unit: 12,
    level: 'A2',
    note: 'Bindeord för längre meningar.',
  },
  {
    et: 'Mul valutab pea.',
    sv: 'Jag har ont i huvudet.',
    unit: 12,
    level: 'A2',
    note: 'Användbart på apoteket.',
  },
  {
    et: 'Saa terveks!',
    sv: 'Krya på dig!',
    unit: 12,
    level: 'A2',
    note: 'Ordagrant: Bli frisk!',
  },
];

const AI_SCENARIOS = [
  {
    id: 'cafe',
    level: 'A1',
    title: 'Kafé i Gamla stan',
    emoji: '☕',
    desc: 'Beställ kaffe, kanelbulle & be om notan',
    openingEt: 'Tere hommikust! Tere tulemast kohvikusse. Mida te soovite?',
    openingSv: 'God morgon! Välkommen till kaféet. Vad önskar ni?',
    suggestions: [
      'Üks kohv piimaga, palun.',
      'Üks kaneelisai ja tee, palun.',
      'Arve, palun! Suur tänu!',
    ],
  },
  {
    id: 'telliskivi',
    level: 'A1+',
    title: 'Häng i Telliskivi 🔥',
    emoji: '🎸',
    desc: 'Snacka slang & häng med en lokal 19-åring',
    openingEt:
      'Jou sõps! Mis toimub? Kas tšillime täna Telliskivis või on sul mingi muu plaan?',
    openingSv:
      'Tja polare! Vad händer? Chillar vi i Telliskivi idag eller har du nån annan plan?',
    suggestions: [
      'Tsau! Davai, tšillime Telliskivis!',
      'Mul on räigelt kõht tühi, lähme sööma!',
      'Mulle sobib, kõik on timm!',
    ],
  },
  {
    id: 'market-a2',
    level: 'A2',
    title: 'A2: På marknaden (Priser & Siffror)',
    emoji: '🧺',
    desc: 'Fråga om priser, antal & färska bär på Balti Jaam',
    openingEt:
      'Tere! Meil on täna värsked maasikad ja õunad. Kas soovite midagi osta?',
    openingSv:
      'Hej! Vi har färska jordgubbar och äpplen idag. Önskar ni köpa något?',
    suggestions: [
      'Kui palju üks kilo maasikaid maksab?',
      'Palun kaks kilo õunu. Kas saab kaardiga maksta?',
      'Suur tänu, head päeva!',
    ],
  },
  {
    id: 'weekend-a2',
    level: 'A2',
    title: 'A2: Berätta om helgen (Dåtid)',
    emoji: '🕰️',
    desc: 'Öva imperfekt (-sin, käisin, jõin) med Pääsu',
    openingEt: 'Tere! Kuidas sinu nädalavahetus läks? Mida sa eile tegid?',
    openingSv: 'Hej! Hur gick din helg? Vad gjorde du igår?',
    suggestions: [
      'Eile ma käisin Tallinnas ja jõin kohvi!',
      'Nädalavahetusel ma lugesin kodus raamatut.',
      'Ilm oli külm, aga mul oli väga lahe!',
    ],
  },
  {
    id: 'pharmacy-a2',
    level: 'A2',
    title: 'A2: På apoteket & vädret',
    emoji: '💊',
    desc: 'Förklara hur du mår och bind ihop meningar med sest/aga',
    openingEt: 'Tere! Kuidas ma saan teid täna aidata?',
    openingSv: 'Hej! Hur kan jag hjälpa er idag?',
    suggestions: [
      'Tere! Mul valutab kurk, sest eile oli väga külm.',
      'Kas teil on midagi nohu vastu?',
      'Suur tänu abi eest, head päeva!',
    ],
  },
  {
    id: 'dm-chat',
    level: 'A1+',
    title: 'DM-chatt med sõps 📱',
    emoji: '⚡',
    desc: 'Snabb ungdomlig chatt på gatuestniska',
    openingEt: 'Tsauki! Kuulsid uut lugu vä? See oli nagu täiega rets!!',
    openingSv: 'Tja! Hörde du nya låten eller? Den var typ sjukt galet bra!!',
    suggestions: [
      'Päriselt?! Ma pean kuulama!',
      'Jaa, ülikõva vibe!',
      'Haha, täiesti lamp aga mulle meeldib!',
    ],
  },
];

// ============================================================================
// 7. SPEECH / PRONUNCIATION ANALYSIS HELPER
// ============================================================================

function normalizeEstonianText(str) {
  return (str || '')
    .toLowerCase()
    .replace(/[.,!?;:"'()\-–—]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function evaluateLocalPronunciation(target, spoken) {
  const cleanTarget = normalizeEstonianText(target);
  const cleanSpoken = normalizeEstonianText(spoken);

  if (!cleanSpoken) {
    return {
      score: 0,
      passed: false,
      feedback:
        'Inget tal fångades upp — prata lite närmare mikrofonen och prova igen!',
      words: cleanTarget.split(' ').map((w) => ({ word: w, status: 'miss' })),
    };
  }

  const targetWords = cleanTarget.split(' ').filter(Boolean);
  const spokenWords = cleanSpoken.split(' ').filter(Boolean);

  let matchedCount = 0;
  const wordBreakdown = targetWords.map((tw) => {
    if (spokenWords.includes(tw)) {
      matchedCount += 1;
      return { word: tw, status: 'good' };
    }
    const close = spokenWords.some((sw) => {
      if (Math.abs(sw.length - tw.length) > 2) return false;
      let shared = 0;
      for (let i = 0; i < Math.min(sw.length, tw.length); i++) {
        if (sw[i] === tw[i]) shared += 1;
      }
      return shared >= Math.max(2, Math.floor(tw.length * 0.6));
    });
    if (close) {
      matchedCount += 0.65;
      return { word: tw, status: 'close' };
    }
    return { word: tw, status: 'miss' };
  });

  const ratio = targetWords.length ? matchedCount / targetWords.length : 0;
  const score = Math.min(100, Math.max(15, Math.round(ratio * 100)));
  const passed = score >= 68;

  return {
    score,
    passed,
    feedback: passed
      ? 'Snyggt uttal! Tydliga vokaler och bra betoning på första stavelsen.'
      : 'Bra försök! Lyssna en gång till på 0.74x-läget och betona första stavelsen.',
    words: wordBreakdown,
  };
}

// ============================================================================
// 8. MOBILE & IPAD INSTALL / ACCESS MODAL
// ============================================================================

function MobileInstallModal({ isOpen, onClose, glassIntensity, hasElevenKey }) {
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!isOpen) return null;

  const modalGlass = getAuroraGlass(88, true, 'smoke');
  const boxGlass = getAuroraGlass(72, false, 'fusion');

  const currentUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : 'https://tere-estniska.app';

  const handleCopyUrl = () => {
    try {
      navigator.clipboard?.writeText(currentUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Ignore clipboard restriction
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        style={modalGlass}
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 text-white space-y-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/15">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-500/25 border border-sky-300/45 flex items-center justify-center text-sky-200">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-sky-300">
                iPhone • iPad • Android
              </div>
              <h2 className="text-lg sm:text-xl font-semibold text-white">
                Använd appen som en riktig mobilapp
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="glass-btn p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Open on Phone/iPad */}
        <div style={boxGlass} className="rounded-2xl p-4 space-y-2.5">
          <div className="text-sm font-semibold text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-sky-300" />
            <span>1. Öppna appen på din mobil eller iPad</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Appen är redan byggd för pekskärmar, iPad-delad skärm och
            Safari/Chrome. Öppna länken i{' '}
            <strong className="text-white font-medium">Safari</strong>{' '}
            (iPhone/iPad) eller{' '}
            <strong className="text-white font-medium">Chrome</strong>{' '}
            (Android), eller publicera den gratis på 2 minuter via{' '}
            <strong className="text-sky-200 font-medium">
              Vercel / Netlify
            </strong>{' '}
            så har den en fast adress.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              readOnly
              value={currentUrl}
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-xs text-slate-300 outline-none truncate"
            />
            <button
              type="button"
              onClick={handleCopyUrl}
              className="glass-btn px-3.5 py-2 rounded-xl bg-sky-500/30 hover:bg-sky-500/40 border border-sky-300/45 text-xs font-medium text-white shrink-0"
            >
              {copiedUrl ? '✓ Kopierad!' : 'Kopiera länk'}
            </button>
          </div>
        </div>

        {/* Step 2: Add to Home Screen */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div style={boxGlass} className="rounded-2xl p-4 space-y-2">
            <div className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
              <Share className="w-4 h-4" /> På iPhone & iPad (Safari)
            </div>
            <ol className="text-xs text-slate-200 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                Tryck på{' '}
                <strong className="text-white font-medium">Dela-ikonen</strong>{' '}
                (fyrkant med pil uppåt).
              </li>
              <li>
                Skrolla ner och välj{' '}
                <strong className="text-white font-medium">
                  Lägg till på hemskärmen
                </strong>
                .
              </li>
              <li>
                Döp ikonen till{' '}
                <strong className="text-sky-200 font-medium">Tere!</strong> och
                tryck{' '}
                <strong className="text-white font-medium">Lägg till</strong>.
              </li>
            </ol>
          </div>

          <div style={boxGlass} className="rounded-2xl p-4 space-y-2">
            <div className="text-xs font-semibold text-emerald-200 flex items-center gap-1.5">
              <Home className="w-4 h-4" /> På Android (Chrome)
            </div>
            <ol className="text-xs text-slate-200 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                Tryck på{' '}
                <strong className="text-white font-medium">
                  tre prickar (⋮)
                </strong>{' '}
                uppe till höger.
              </li>
              <li>
                Välj{' '}
                <strong className="text-white font-medium">
                  Installera app
                </strong>{' '}
                eller{' '}
                <strong className="text-white font-medium">
                  Lägg till på startskärmen
                </strong>
                .
              </li>
              <li>Nu öppnas den i helskärm utan webbläsarfält!</li>
            </ol>
          </div>
        </div>

        {/* Step 3: ElevenLabs & Cloud Sync Note */}
        <div
          style={boxGlass}
          className="rounded-2xl p-4 space-y-1.5 border border-amber-300/30"
        >
          <div className="text-xs font-semibold text-amber-200">
            🔑 Viktigt om ElevenLabs-nyckeln & molnsynk
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Av säkerhetsskäl sparas din ElevenLabs API-nyckel bara lokalt i den
            webbläsare där du klistrade in den (aldrig i molnet). Vill du ha
            ElevenLabs-rösten på mobilen också klistrar du in nyckeln en gång i
            mobilen — eller kör med vår inbyggda{' '}
            <strong className="text-white font-medium">
              Gemini AI Estniska
            </strong>
            -röst som fungerar direkt på alla enheter utan nyckel. Logga in med{' '}
            <strong className="text-sky-200 font-medium">
              Användarnamn + PIN
            </strong>{' '}
            för att synka XP och lektioner mellan dator, iPad och mobil!
          </p>
          {hasElevenKey && (
            <div className="text-xs text-emerald-300 pt-1">
              ✓ Din ElevenLabs-nyckel är aktiv i den här webbläsaren.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 9. WELCOME / LANDING PAGE (AURORA TWILIGHT GLASS HERO + LIVE VOICE DEMO)
// ============================================================================

function WelcomeLandingPage({
  voice,
  xp,
  completedCount,
  totalLessons,
  isLoggedInPersonal,
  accountLabel,
  glassIntensity,
  onEnterApp,
  onOpenAuth,
  onOpenVoiceStudio,
  onOpenMobileGuide,
}) {
  const [demoIdx, setDemoIdx] = useState(0);

  const demoPhrases = [
    {
      et: 'Tere! Kuidas läheb?',
      sv: 'Hej! Hur går det?',
      badge: 'A1 Hälsning',
      tip: 'Betona första stavelsen: TE-re KUI-das LÄ-heb.',
    },
    {
      et: 'Üks kohv piimaga, palun.',
      sv: 'En kaffe med mjölk, tack.',
      badge: 'A1 Kafé & Partitiv',
      tip: 'Ü uttalas exakt som svenskt y (YKS).',
    },
    {
      et: 'Jou sõps, mis toimub?',
      sv: 'Tja polare, vad händer?',
      badge: 'Tallinn Ungdomsslang 🔥',
      tip: 'toimub uttalas TOJ-mob (med tydligt oj-ljud)!',
    },
  ];

  const activeDemo = demoPhrases[demoIdx];
  const heroGlass = getAuroraGlass(glassIntensity, true, 'fusion');
  const cardGlass = getAuroraGlass(glassIntensity, false, 'smoke');

  return (
    <div className="min-h-[100dvh] bg-[#060918] text-slate-100 relative overflow-x-hidden flex flex-col justify-between">
      {/* Ambient Moving Aurora + Twilight Orbs */}
      <div
        className="pointer-events-none fixed -top-28 -left-20 w-[30rem] h-[30rem] rounded-full bg-sky-400/30 blur-3xl"
        style={{ animation: 'glassFloatSlow 15s ease-in-out infinite' }}
      />
      <div
        className="pointer-events-none fixed top-16 right-[-4rem] w-[28rem] h-[28rem] rounded-full bg-amber-400/24 blur-3xl"
        style={{ animation: 'glassFloatReverse 17s ease-in-out infinite' }}
      />
      <div
        className="pointer-events-none fixed bottom-8 left-1/3 w-[28rem] h-[28rem] rounded-full bg-emerald-400/20 blur-3xl"
        style={{ animation: 'glassFloatSlow 20s ease-in-out infinite' }}
      />

      {/* Top Glass Header */}
      <header className="relative z-20 px-4 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))]">
        <div
          style={heroGlass}
          className="max-w-5xl mx-auto rounded-3xl px-4 sm:px-6 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <PaasuMascot className="w-10 h-10 shrink-0" mood="cool" />
            <div>
              <div className="text-lg font-semibold tracking-tight text-white leading-none glass-crisp">
                Tere!
              </div>
              <div className="text-[11px] text-sky-200 mt-1">
                SVENSKA → ESTNISKA • A1–A2
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenMobileGuide}
              className="glass-btn px-3 py-2 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/20 text-xs font-medium text-sky-100 inline-flex items-center gap-1.5 touch-manipulation"
            >
              <Smartphone className="w-3.5 h-3.5 text-sky-300" />
              <span className="hidden sm:inline">Mobil & iPad</span>
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              className="glass-btn px-3 py-2 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/20 text-xs font-medium text-white inline-flex items-center gap-1.5 touch-manipulation"
            >
              {isLoggedInPersonal ? (
                <Cloud className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <LogIn className="w-3.5 h-3.5 text-amber-300" />
              )}
              <span>{isLoggedInPersonal ? accountLabel : 'Logga in'}</span>
            </button>

            <button
              type="button"
              onClick={onEnterApp}
              className="glass-btn px-4 py-2 rounded-2xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-medium text-xs shadow-md touch-manipulation"
            >
              Öppna appen →
            </button>
          </div>
        </div>
      </header>

      {/* Main Hero & Interactive Demo */}
      <main className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Column: Value Proposition */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium px-3 py-1 rounded-full bg-sky-500/25 border border-sky-300/40 text-sky-100">
                🇸🇪 Byggd för svenskar • 🇪🇪 A1 till A2
              </span>
              <span className="text-xs font-medium px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-100">
                ✨ ElevenLabs & AI-röst
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-semibold text-white leading-[1.12] tracking-[-0.02em] glass-crisp">
              Lär dig estniska på riktigt — från första{' '}
              <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-200 bg-clip-text text-transparent">
                Tere!
              </span>{' '}
              till vardagsflyt i Tallinn.
            </h1>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
              Utforska våra delade ord över Östersjön, knäck partitiv och
              lokalkasus utan krånglig grammatikjargong, öva uttalet i
              mikrofonen och snacka både klassisk estniska och modern
              Tallinn-slang.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onEnterApp}
                className="glass-btn glass-btn-auto-sheen px-6 py-4 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300 text-slate-950 font-medium text-sm flex items-center gap-2.5 shadow-[0_14px_34px_rgba(56,189,248,0.45)] border border-white/75 touch-manipulation"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {completedCount > 1
                    ? `Fortsätt lära dig (${completedCount}/${totalLessons} klara)`
                    : 'Börja lära dig gratis'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenMobileGuide}
                className="glass-btn px-5 py-4 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/25 text-white font-medium text-sm inline-flex items-center gap-2 touch-manipulation"
              >
                <Smartphone className="w-4 h-4 text-sky-300" />
                <span>Installera på mobil & iPad</span>
              </button>
            </div>

            {/* Quick Social/Stats Strip */}
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" /> 12 enheter
                & 36 lektioner
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Fungerar
                på iPhone, iPad & dator
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" /> {xp} XP
                inspelat
              </span>
            </div>
          </div>

          {/* Right Column: Interactive Live Pronunciation & Phrase Card */}
          <div className="lg:col-span-5">
            <div style={heroGlass} className="rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-amber-200 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> Testa uttalet direkt
                </span>
                <button
                  type="button"
                  onClick={onOpenVoiceStudio}
                  className="text-xs text-sky-300 hover:underline flex items-center gap-1"
                >
                  {voice.profile.approved ? (
                    <Lock className="w-3 h-3 text-emerald-300" />
                  ) : (
                    <Volume2 className="w-3 h-3" />
                  )}
                  <span>{voice.activeLabel}</span>
                </button>
              </div>

              {/* Phrase Switcher Pills */}
              <div className="flex items-center gap-1.5">
                {demoPhrases.map((p, idx) => (
                  <button
                    key={p.et}
                    type="button"
                    onClick={() => setDemoIdx(idx)}
                    className={`flex-1 py-2 px-2 rounded-xl text-[11px] font-medium border transition ${
                      demoIdx === idx
                        ? 'bg-white text-slate-950 border-white'
                        : 'bg-white/8 text-slate-200 border-white/15 hover:bg-white/15'
                    }`}
                  >
                    Fras {idx + 1}
                  </button>
                ))}
              </div>

              <div style={cardGlass} className="rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-sky-500/25 text-sky-200">
                    {activeDemo.badge}
                  </span>
                  <SpeakButtons
                    text={activeDemo.et}
                    voice={voice}
                    size="sm"
                    idPrefix="welcome-demo::"
                  />
                </div>

                <div>
                  <div className="text-xl font-semibold text-white">
                    {activeDemo.et}
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    {activeDemo.sv}
                  </div>
                </div>

                <PronunciationGuideBadge text={activeDemo.et} compact />
                <div className="text-xs text-amber-200">
                  💡 {activeDemo.tip}
                </div>
              </div>

              <button
                type="button"
                onClick={onEnterApp}
                className="glass-btn w-full py-3 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/25 text-xs font-medium text-white flex items-center justify-center gap-2"
              >
                <span>Gå vidare till hela lärstigen (Enhet 1–12)</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 4 Feature Highlight Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              icon: Compass,
              title: 'Svenska genvägar (A1–A2)',
              desc: 'Lär dig via delade ord över Östersjön, kafé-partitiv, imperfekt och stadieväxling.',
            },
            {
              icon: Volume2,
              title: 'ElevenLabs & AI-röst',
              desc: 'Kristallklart estniskt uttal med IPA-stavelseguide och 0.74x-långsamläge.',
            },
            {
              icon: Mic,
              title: 'Mikrofon & Uttalsstudio',
              desc: 'Tala estniska högt i varje lektion och få direkt poäng ord för ord.',
            },
            {
              icon: MessageCircle,
              title: 'Pääsu AI & Tallinn-slang',
              desc: 'Rollspela på kafé, marknad eller i Telliskivi och synka framstegen i molnet.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                style={heroGlass}
                className="rounded-3xl p-4 sm:p-5 space-y-2.5"
              >
                <div className="w-9 h-9 rounded-2xl bg-sky-500/25 border border-sky-300/40 flex items-center justify-center text-sky-200">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-semibold text-white">
                  {feat.title}
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2">
        <div
          style={cardGlass}
          className="rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300"
        >
          <span>Tere! — Din personliga estniska språkcoach på svenska</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenMobileGuide}
              className="text-sky-300 hover:underline"
            >
              Mobil & iPad-guide
            </button>
            <button
              type="button"
              onClick={onEnterApp}
              className="text-amber-200 hover:underline font-medium"
            >
              Starta appen →
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ============================================================================
// 10. ESTONIAN VOICE APPROVAL & LOCK STUDIO MODAL
// ============================================================================

function VoiceSettingsModal({
  isOpen,
  onClose,
  voice,
  micEnabled,
  onToggleMic,
}) {
  const [micTesting, setMicTesting] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micTranscript, setMicTranscript] = useState('');
  const [micError, setMicError] = useState('');
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const stopMicTest = useCallback(() => {
    setMicTesting(false);
    setMicLevel(0);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isOpen) stopMicTest();
  }, [isOpen, stopMicTest]);

  if (!isOpen) return null;

  const { profile } = voice;
  const locked = profile.approved;
  const modalGlass = getAuroraGlass(88, true, 'smoke');
  const cardGlass = getAuroraGlass(72, false, 'fusion');

  const startMicTest = async () => {
    setMicError('');
    setMicTranscript('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMicTesting(true);
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(100, Math.round(avg * 1.8)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      const SpeechRec =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec();
        rec.lang = 'et-EE';
        rec.interimResults = true;
        rec.onresult = (e) => {
          const text = Array.from(e.results)
            .map((r) => r[0].transcript)
            .join(' ');
          setMicTranscript(text);
        };
        rec.start();
      }
    } catch {
      setMicError(
        'Kunde inte komma åt mikrofonen. Kontrollera webbläsarens behörighet.'
      );
      setMicTesting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        style={modalGlass}
        className="w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 text-white space-y-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/15">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center border ${
                locked
                  ? 'bg-emerald-500/25 border-emerald-300/50 text-emerald-200'
                  : 'bg-sky-500/25 border-sky-300/45 text-sky-200'
              }`}
            >
              {locked ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-semibold text-white">
                  Estnisk Röst- & Uttalsstudio
                </h2>
                <span
                  className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                    locked
                      ? 'bg-emerald-500/25 border-emerald-300/50 text-emerald-100'
                      : 'bg-amber-500/20 border-amber-300/45 text-amber-100'
                  }`}
                >
                  {locked ? '✓ Godkänd & Låst' : 'Öppen för justering'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Aktiv röst:{' '}
                <span className="text-white font-medium">
                  {voice.activeLabel}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="glass-btn p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lock / Unlock Action Banner */}
        <div
          style={cardGlass}
          className="rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <div className="text-sm font-medium text-white flex items-center gap-2">
              {locked ? (
                <>
                  <Lock className="w-4 h-4 text-emerald-300" />
                  <span>Ditt godkända estniska uttal är låst & sparat</span>
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4 text-amber-300" />
                  <span>Testa rösterna nedan och lås din favorit</span>
                </>
              )}
            </div>
            <p className="text-xs text-slate-300">
              {locked
                ? 'Röstprofilen skyddas i hela appen och mellan besök tills du väljer "Lås upp".'
                : 'När uttalet låter naturligt och tydligt klickar du "Godkänn & Lås uttal".'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {locked ? (
              <button
                type="button"
                onClick={voice.unlockProfile}
                className="glass-btn px-4 py-2.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/25 text-xs font-medium text-white inline-flex items-center gap-1.5"
              >
                <Unlock className="w-3.5 h-3.5" /> Lås upp
              </button>
            ) : (
              <button
                type="button"
                onClick={voice.approveAndLock}
                className="glass-btn glass-btn-auto-sheen px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 font-medium text-xs border border-white/70 shadow-[0_8px_22px_rgba(16,185,129,0.4)] inline-flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" /> Godkänn & Lås uttal
              </button>
            )}
          </div>
        </div>

        {/* Voice Tuning Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div
            className={`lg:col-span-6 space-y-4 ${
              locked ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <div>
              <div className="text-xs font-medium text-sky-200 mb-2">
                1. Röstmotor
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => voice.updateProfile({ engine: 'gemini' })}
                  className={`glass-btn p-3 rounded-2xl text-left border text-xs ${
                    profile.engine === 'gemini'
                      ? 'bg-sky-500/30 border-sky-300/65 text-white'
                      : 'bg-white/8 border-white/15 text-slate-300 hover:bg-white/12'
                  }`}
                >
                  <div className="font-medium text-white">
                    Gemini AI Estniska
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    Naturlig röst direkt
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => voice.updateProfile({ engine: 'elevenlabs' })}
                  className={`glass-btn p-3 rounded-2xl text-left border text-xs ${
                    profile.engine === 'elevenlabs'
                      ? 'bg-amber-500/25 border-amber-300/65 text-white'
                      : 'bg-white/8 border-white/15 text-slate-300 hover:bg-white/12'
                  }`}
                >
                  <div className="font-medium text-white">ElevenLabs v3</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    Egen API-nyckel
                  </div>
                </button>
              </div>
            </div>

            {profile.engine === 'gemini' ? (
              <div>
                <div className="text-xs font-medium text-sky-200 mb-2">
                  2. Estnisk röstkaraktär
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ESTONIAN_GEMINI_VOICES.map((v) => {
                    const active = profile.geminiVoice === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          playSound('tap', false);
                          voice.updateProfile({ geminiVoice: v.id });
                        }}
                        style={cardGlass}
                        className={`glass-btn p-2.5 rounded-2xl text-left ${
                          active ? 'ring-2 ring-sky-300 !bg-sky-500/25' : ''
                        }`}
                      >
                        <div className="text-xs font-medium text-white flex items-center justify-between">
                          <span>{v.label}</span>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-sky-200" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-300 mt-0.5">
                          {v.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div style={cardGlass} className="p-3.5 rounded-2xl space-y-2.5">
                <div className="text-xs font-medium text-amber-200 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5" /> ElevenLabs API-nyckel & Voice
                  ID
                </div>
                <input
                  type="password"
                  value={profile.elevenApiKey}
                  onChange={(e) =>
                    voice.updateProfile({ elevenApiKey: e.target.value })
                  }
                  placeholder="Klistra in xi-api-key..."
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950/75 border border-white/20 text-base sm:text-xs text-white outline-none focus:border-amber-300"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={profile.elevenVoiceId}
                    onChange={(e) =>
                      voice.updateProfile({ elevenVoiceId: e.target.value })
                    }
                    placeholder="Voice ID"
                    className="px-3 py-2 rounded-xl bg-slate-950/75 border border-white/20 text-base sm:text-xs text-white outline-none"
                  />
                  <select
                    value={profile.elevenModel}
                    onChange={(e) =>
                      voice.updateProfile({ elevenModel: e.target.value })
                    }
                    className="px-3 py-2 rounded-xl bg-slate-950/75 border border-white/20 text-base sm:text-xs text-white outline-none"
                  >
                    <option value="eleven_v3">eleven_v3</option>
                    <option value="eleven_multilingual_v2">
                      eleven_multilingual_v2
                    </option>
                    <option value="eleven_flash_v2_5">eleven_flash_v2_5</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={voice.fetchElevenVoices}
                  disabled={voice.fetchingVoices}
                  className="glass-btn px-3 py-1.5 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-medium text-amber-100 inline-flex items-center gap-1.5"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      voice.fetchingVoices ? 'animate-spin' : ''
                    }`}
                  />
                  {voice.fetchingVoices
                    ? 'Hämtar röster...'
                    : 'Hämta mina ElevenLabs-röster'}
                </button>
                {voice.elevenVoices.length > 0 && (
                  <select
                    value={profile.elevenVoiceId}
                    onChange={(e) =>
                      voice.updateProfile({ elevenVoiceId: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950/75 border border-white/20 text-base sm:text-xs text-white"
                  >
                    {voice.elevenVoices.map((ev) => (
                      <option key={ev.voice_id} value={ev.voice_id}>
                        {ev.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div>
              <div className="text-xs font-medium text-sky-200 mb-2">
                3. Tydlighet & Tempo
              </div>
              <div className="grid grid-cols-3 gap-2">
                {VOICE_SPEED_PRESETS.map((sp) => {
                  const active = profile.speedPreset === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        playSound('tap', false);
                        voice.updateProfile({ speedPreset: sp.id });
                      }}
                      className={`glass-btn py-2 px-2.5 rounded-xl text-xs font-medium border ${
                        active
                          ? 'bg-white text-slate-950 border-white'
                          : 'bg-white/8 border-white/20 text-slate-200 hover:bg-white/15'
                      }`}
                    >
                      {sp.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-2">
            <div className="text-xs font-medium text-amber-200">
              Lyssna & provlyssna estniska vokaler och A1/A2-rytm:
            </div>
            {VOICE_TEST_PHRASES.map((item) => (
              <div
                key={item.et}
                style={cardGlass}
                className="p-3 rounded-2xl space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/12 text-sky-200">
                        {item.tag}
                      </span>
                      <span className="text-sm font-medium text-white truncate">
                        {item.et}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      {item.sv}
                    </div>
                  </div>
                  <SpeakButtons
                    text={item.et}
                    voice={voice}
                    size="sm"
                    idPrefix="modal-test::"
                  />
                </div>
                <PronunciationGuideBadge text={item.et} compact />
              </div>
            ))}
          </div>
        </div>

        {/* Microphone Settings & Live Test */}
        <div
          style={cardGlass}
          className="rounded-2xl p-4 space-y-3 border-t border-white/15"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-medium text-white flex items-center gap-2">
                <Mic className="w-4 h-4 text-sky-300" /> Mikrofon & Talövningar
              </div>
              <p className="text-xs text-slate-300">
                Aktivera uttalsövningar i lektioner, Uttalsstudion och Pääsu AI.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={micTesting ? stopMicTest : startMicTest}
                className={`glass-btn px-3.5 py-2 rounded-xl text-xs font-medium border ${
                  micTesting
                    ? 'bg-rose-500/35 border-rose-300/60 text-rose-100'
                    : 'bg-white/12 border-white/25 text-white hover:bg-white/20'
                }`}
              >
                {micTesting ? 'Stoppa mikrofontest' : 'Testa mikrofon'}
              </button>
              <button
                type="button"
                onClick={onToggleMic}
                className={`glass-btn px-3.5 py-2 rounded-xl text-xs font-medium border ${
                  micEnabled
                    ? 'bg-emerald-500/25 border-emerald-300/50 text-emerald-100'
                    : 'bg-white/10 border-white/20 text-slate-300'
                }`}
              >
                {micEnabled ? 'Talövningar: PÅ' : 'Talövningar: AV'}
              </button>
            </div>
          </div>

          {micTesting && (
            <div className="space-y-2 pt-1">
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-75"
                  style={{ width: `${micLevel}%` }}
                />
              </div>
              <div className="text-xs text-sky-200">
                {micTranscript
                  ? `Hörde: "${micTranscript}"`
                  : 'Säg "Tere hommikust!" för att testa ljudnivån...'}
              </div>
            </div>
          )}
          {micError && <div className="text-xs text-rose-300">{micError}</div>}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 11. CLOUD AUTH & PROGRESS SYNC MODAL (PIN + EMAIL)
// ============================================================================

function AuthAccountModal({
  isOpen,
  onClose,
  user,
  cloudHandle,
  displayName,
  syncState,
  currentProgressPayload,
  onPinAccountSignedIn,
  onSignOutAccount,
}) {
  const [authTab, setAuthTab] = useState('pin');
  const [mode, setMode] = useState('login');
  const [handleInput, setHandleInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  if (!isOpen) return null;

  const isPersonal = Boolean(
    cloudHandle || (user && !user.isAnonymous && user.email)
  );
  const modalGlass = getAuroraGlass(88, true, 'smoke');
  const boxGlass = getAuroraGlass(72, false, 'fusion');

  const handlePinSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setInfo('');
    const cleanHandle = handleInput
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '');
    if (cleanHandle.length < 2) {
      setErr('Välj ett användarnamn på minst 2 tecken (a–z, 0–9).');
      return;
    }
    if (pinInput.trim().length < 4) {
      setErr('PIN-koden måste vara minst 4 siffror/tecken.');
      return;
    }

    setBusy(true);
    try {
      const pinHash = await sha256Hex(`${cleanHandle}::${pinInput.trim()}`);
      if (firebaseDb) {
        const handleDocRef = doc(
          firebaseDb,
          'artifacts',
          APP_ID,
          'public',
          'data',
          'tere_handles',
          cleanHandle
        );
        const snap = await getDoc(handleDocRef);

        if (mode === 'register') {
          if (snap.exists()) {
            setErr(
              'Användarnamnet är redan upptaget. Byt till "Logga in" eller välj ett annat.'
            );
            setBusy(false);
            return;
          }
          await setDoc(handleDocRef, {
            handle: cleanHandle,
            displayName: handleInput.trim(),
            pinHash,
            progress: currentProgressPayload,
            updatedAt: serverTimestamp(),
          });
          onPinAccountSignedIn(
            cleanHandle,
            handleInput.trim(),
            currentProgressPayload
          );
          setInfo('Konto skapat och framsteg sparade i molnet!');
        } else {
          if (!snap.exists()) {
            setErr(
              'Hittade inget konto med det användarnamnet. Välj "Skapa konto" först.'
            );
            setBusy(false);
            return;
          }
          const data = snap.data();
          if (data.pinHash !== pinHash) {
            setErr('Fel PIN-kod. Försök igen.');
            setBusy(false);
            return;
          }
          onPinAccountSignedIn(
            cleanHandle,
            data.displayName || handleInput.trim(),
            data.progress || null
          );
          setInfo('Inloggad! Dina sparade framsteg har laddats.');
        }
      } else {
        const localKey = `tere_local_profile_${cleanHandle}`;
        const existingRaw = window.localStorage.getItem(localKey);
        if (mode === 'register') {
          if (existingRaw) {
            setErr('Användarnamnet finns redan lokalt. Byt till "Logga in".');
            setBusy(false);
            return;
          }
          const record = {
            handle: cleanHandle,
            displayName: handleInput.trim(),
            pinHash,
            progress: currentProgressPayload,
          };
          window.localStorage.setItem(localKey, JSON.stringify(record));
          onPinAccountSignedIn(
            cleanHandle,
            handleInput.trim(),
            currentProgressPayload
          );
          setInfo('Konto skapat och framsteg sparade!');
        } else {
          if (!existingRaw) {
            setErr('Hittade inget konto med det namnet. Skapa konto först.');
            setBusy(false);
            return;
          }
          const parsed = JSON.parse(existingRaw);
          if (parsed.pinHash !== pinHash) {
            setErr('Fel PIN-kod.');
            setBusy(false);
            return;
          }
          onPinAccountSignedIn(
            cleanHandle,
            parsed.displayName || handleInput.trim(),
            parsed.progress || null
          );
          setInfo('Inloggad! Dina framsteg är laddade.');
        }
      }
    } catch (error) {
      setErr(error?.message || 'Kunde inte slutföra inloggningen.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setInfo('');
    if (!firebaseAuth) {
      setErr(
        'E-postinloggning kräver Firebase Auth. Använd "Snabb-PIN" till vänster — fungerar direkt!'
      );
      return;
    }
    setBusy(true);
    try {
      if (mode === 'register') {
        await createUserWithEmailAndPassword(
          firebaseAuth,
          emailInput.trim(),
          passInput
        );
        setInfo('Konto skapat och synkat!');
      } else {
        await signInWithEmailAndPassword(
          firebaseAuth,
          emailInput.trim(),
          passInput
        );
        setInfo('Välkommen tillbaka!');
      }
    } catch (error) {
      setErr(error?.message || 'E-postinloggningen misslyckades.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        style={modalGlass}
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 text-white space-y-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-sky-300">
              Molnsynk • Mobil, iPad & Dator
            </div>
            <h2 className="text-xl font-semibold text-white mt-0.5">
              Spara dina framsteg
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="glass-btn p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isPersonal ? (
          <div style={boxGlass} className="rounded-2xl p-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/25 border border-emerald-300/45 flex items-center justify-center text-emerald-200 font-semibold">
                {(displayName ||
                  cloudHandle ||
                  user?.email ||
                  'U')[0].toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-semibold text-white">
                  {displayName || cloudHandle || user?.email}
                </div>
                <div className="text-xs text-emerald-300 flex items-center gap-1 mt-0.5">
                  <Cloud className="w-3.5 h-3.5" />
                  {syncState === 'saving'
                    ? 'Sparar framsteg...'
                    : 'Alla XP, lektioner & inställningar är synkade'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onSignOutAccount();
                onClose();
              }}
              className="glass-btn w-full py-2.5 rounded-xl bg-rose-500/25 hover:bg-rose-500/35 border border-rose-300/45 text-xs font-medium text-rose-100 flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Logga ut
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 bg-white/8 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('pin');
                  setErr('');
                }}
                className={`py-2 rounded-xl text-xs font-medium transition ${
                  authTab === 'pin'
                    ? 'bg-white text-slate-950'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                Användarnamn + PIN
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('email');
                  setErr('');
                }}
                className={`py-2 rounded-xl text-xs font-medium transition ${
                  authTab === 'email'
                    ? 'bg-white text-slate-950'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                E-post & Lösenord
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErr('');
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-medium border ${
                  mode === 'login'
                    ? 'bg-sky-500/25 border-sky-300/60 text-white'
                    : 'bg-white/5 border-white/15 text-slate-300'
                }`}
              >
                Logga in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErr('');
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-medium border ${
                  mode === 'register'
                    ? 'bg-sky-500/25 border-sky-300/60 text-white'
                    : 'bg-white/5 border-white/15 text-slate-300'
                }`}
              >
                Skapa konto
              </button>
            </div>

            {authTab === 'pin' ? (
              <form onSubmit={handlePinSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Användarnamn
                  </label>
                  <input
                    type="text"
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value)}
                    placeholder="t.ex. anna_sthlm"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-base sm:text-sm text-white placeholder:text-slate-400 outline-none focus:border-sky-300"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    PIN-kod (minst 4 tecken)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-base sm:text-sm text-white placeholder:text-slate-400 outline-none focus:border-sky-300"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="glass-btn w-full py-3 rounded-2xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-medium text-sm flex items-center justify-center gap-2 shadow-lg"
                >
                  {mode === 'register' ? (
                    <UserPlus className="w-4 h-4" />
                  ) : (
                    <LogIn className="w-4 h-4" />
                  )}
                  <span>
                    {busy
                      ? 'Synkar...'
                      : mode === 'register'
                      ? 'Skapa konto & spara'
                      : 'Logga in'}
                  </span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleEmailSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    E-postadress
                  </label>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="namn@exempel.se"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-base sm:text-sm text-white placeholder:text-slate-400 outline-none focus:border-sky-300"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Lösenord
                  </label>
                  <input
                    type="password"
                    value={passInput}
                    onChange={(e) => setPassInput(e.target.value)}
                    placeholder="Minst 6 tecken"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-base sm:text-sm text-white placeholder:text-slate-400 outline-none focus:border-sky-300"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="glass-btn w-full py-3 rounded-2xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-medium text-sm flex items-center justify-center gap-2 shadow-lg"
                >
                  <Mail className="w-4 h-4" />
                  <span>
                    {busy
                      ? 'Arbetar...'
                      : mode === 'register'
                      ? 'Registrera e-post'
                      : 'Logga in med e-post'}
                  </span>
                </button>
              </form>
            )}

            {err && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-300/40 text-xs text-rose-100">
                {err}
              </div>
            )}
            {info && (
              <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-300/40 text-xs text-emerald-100">
                {info}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 12. SURPRISE FEATURE: PÄÄSU'S VIBE-MASKIN & CONFETTI
// ============================================================================

const SURPRISE_ROULETTE = [
  {
    et: 'Kass on peal!',
    literal: 'Katten är på!',
    meaning: 'Att vara deppig, stressad eller ha söndagsångest/bakis-ångest.',
    badge: 'Kalamaja Kattviskare 🐱',
  },
  {
    et: 'See on täiesti lamp!',
    literal: 'Det här är helt lampa!',
    meaning: 'Det här är helt random, knäppt eller helt meningslöst.',
    badge: 'Telliskivi Trendspanare 💡',
  },
  {
    et: 'Mul on täiega savi!',
    literal: 'Jag har helt och hållet lera!',
    meaning: 'Jag bryr mig inte ett dugg / Skitsamma!',
    badge: 'Chillmästare av Tartu 🧊',
  },
  {
    et: 'Ära viska villast!',
    literal: 'Kasta inte ull!',
    meaning: 'Sluta skoja / Dra inte en rövarhistoria!',
    badge: 'Östersjöns Slang-DJ 🎧',
  },
  {
    et: 'Pane hullu, davai!',
    literal: 'Sätt galen, kör!',
    meaning: 'Gå all-in / Kör stenhårt / Ha skitkul!',
    badge: 'Tallinn Night Legend ⚡',
  },
  {
    et: 'Nagu välk selgest taevast!',
    literal: 'Som en blixt från klar himmel!',
    meaning: 'Helt oväntat — kom som en chock!',
    badge: 'Baltisk Blixt ⚡',
  },
];

const SLANG_OR_FAKE_QUIZ = [
  {
    phrase: 'Kass on peal',
    literal: '"Katten är på"',
    claim:
      'Används av unga ester för att beskriva ångest eller att man mår risigt dagen efter.',
    isReal: true,
    explain:
      '100 % ÄKTA! "Kass" = katt, och "kass on peal" är klassisk estnisk slang för bakis-/söndagsångest.',
  },
  {
    phrase: 'Banaan on kapis',
    literal: '"Bananen är i skåpet"',
    claim:
      'Estnisk ungdomsslang för att någon planerar en hemlig överraskningsfest.',
    isReal: false,
    explain:
      'HELT LAMP (PÅHITT)! Det här hittade Pääsu på — men roligt vore det!',
  },
  {
    phrase: 'Täiesti lamp',
    literal: '"Helt lampa"',
    claim: 'Betyder att något är helt random eller meningslöst.',
    isReal: true,
    explain: '100 % ÄKTA! Ett av de vanligaste ungdomsorden i Estland idag.',
  },
  {
    phrase: 'Viskad villast',
    literal: '"Du kastar ull"',
    claim: 'Betyder att någon skojar eller överdriver lite.',
    isReal: true,
    explain:
      '100 % ÄKTA! "Villast viskama" är ett älskat uttryck för att driva med någon.',
  },
  {
    phrase: 'Kartul tantsib',
    literal: '"Potatisen dansar"',
    claim: 'Betyder att stämningen på en konsert i Tallinn är magisk.',
    isReal: false,
    explain:
      'PÅHITT! Ester älskar potatis (kartul), men dansande potatis är inte slang (än!).',
  },
];

function ConfettiOverlay({ active }) {
  if (!active) return null;
  const pieces = [
    { left: '8%', delay: '0s', emoji: '✨' },
    { left: '18%', delay: '0.15s', emoji: '🇪🇪' },
    { left: '28%', delay: '0.05s', emoji: '⚡' },
    { left: '38%', delay: '0.25s', emoji: '🔥' },
    { left: '48%', delay: '0.1s', emoji: '🎉' },
    { left: '58%', delay: '0.2s', emoji: '🇸🇪' },
    { left: '68%', delay: '0.08s', emoji: '💫' },
    { left: '78%', delay: '0.18s', emoji: '🎸' },
    { left: '88%', delay: '0.12s', emoji: '✨' },
  ];
  return (
    <div
      className="fixed inset-0 pointer-events-none z-[70] overflow-hidden"
      aria-hidden="true"
    >
      {pieces.map((p, idx) => (
        <span
          key={idx}
          className="absolute top-0 text-2xl sm:text-3xl"
          style={{
            left: p.left,
            animation: `tereConfettiFall 2.2s cubic-bezier(0.22, 1, 0.36, 1) ${p.delay} forwards`,
          }}
        >
          {p.emoji}
        </span>
      ))}
    </div>
  );
}

function SurpriseVibeModal({
  isOpen,
  onClose,
  voice,
  muted,
  auroraBoost,
  onToggleAuroraBoost,
  onRewardXp,
  surpriseClaimed,
  onTriggerConfetti,
}) {
  const [modeTab, setModeTab] = useState('roulette');
  const [rouletteIdx, setRouletteIdx] = useState(0);
  const [spinning, setSpinning] = useState(false);

  const [qIdx, setQIdx] = useState(0);
  const [qPicked, setQPicked] = useState(null);
  const [qScore, setQScore] = useState(0);
  const [qFinished, setQFinished] = useState(false);

  if (!isOpen) return null;

  const currentCard = SURPRISE_ROULETTE[rouletteIdx];
  const currentQ = SLANG_OR_FAKE_QUIZ[qIdx];
  const modalGlass = getAuroraGlass(88, true, 'smoke');
  const boxGlass = getAuroraGlass(72, false, 'fusion');

  const handleSpin = () => {
    if (spinning) return;
    playSound('spin', muted);
    setSpinning(true);
    let hops = 0;
    const interval = setInterval(() => {
      setRouletteIdx((prev) => (prev + 1) % SURPRISE_ROULETTE.length);
      hops += 1;
      if (hops >= 8) {
        clearInterval(interval);
        setRouletteIdx(Math.floor(Math.random() * SURPRISE_ROULETTE.length));
        setSpinning(false);
        playSound('correct', muted);
      }
    }, 75);
  };

  const handleQuizAnswer = (guessReal) => {
    if (qPicked !== null) return;
    const ok = guessReal === currentQ.isReal;
    setQPicked(guessReal);
    if (ok) {
      playSound('correct', muted);
      setQScore((s) => s + 1);
    } else {
      playSound('wrong', muted);
    }
  };

  const handleQuizNext = () => {
    if (qIdx + 1 >= SLANG_OR_FAKE_QUIZ.length) {
      setQFinished(true);
      playSound('party', muted);
      onTriggerConfetti();
      onRewardXp(qScore * 10 + 15);
    } else {
      setQIdx((i) => i + 1);
      setQPicked(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        style={modalGlass}
        className="text-white rounded-t-3xl sm:rounded-3xl max-w-xl w-full max-h-[90dvh] overflow-y-auto pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 border-b border-white/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <PaasuMascot className="w-12 h-12 shrink-0" mood="cool" />
            <div>
              <div className="text-xs font-medium text-amber-300">
                🎁 Hemlig Överraskning • Telliskivi Edition
              </div>
              <h2 className="text-lg sm:text-xl font-semibold text-white">
                Pääsus Slang- & Vibe-maskin
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="glass-btn p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-2 gap-2 bg-white/10 p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => setModeTab('roulette')}
              className={`py-2.5 rounded-xl text-xs font-medium transition ${
                modeTab === 'roulette'
                  ? 'bg-white text-slate-950 shadow'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              🎰 Slang-roulett
            </button>
            <button
              type="button"
              onClick={() => setModeTab('quiz')}
              className={`py-2.5 rounded-xl text-xs font-medium transition ${
                modeTab === 'quiz'
                  ? 'bg-white text-slate-950 shadow'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              ⚡ Äkta eller Påhitt?
            </button>
          </div>

          {modeTab === 'roulette' && (
            <div className="space-y-4">
              <div
                style={boxGlass}
                className={`rounded-3xl p-5 space-y-3 transition-transform ${
                  spinning ? 'scale-[0.98]' : 'scale-100'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-fuchsia-500/25 border border-fuchsia-300/40 text-fuchsia-100">
                    Tallinn-titel: {currentCard.badge}
                  </span>
                  <SpeakButtons
                    text={currentCard.et}
                    voice={voice}
                    size="sm"
                    idPrefix="surprise-spin::"
                  />
                </div>
                <div className="text-2xl font-semibold text-sky-200">
                  "{currentCard.et}"
                </div>
                <div className="text-xs text-amber-200">
                  Ordagrant: {currentCard.literal}
                </div>
                <p className="text-sm text-slate-100 leading-relaxed">
                  Vad det faktiskt betyder: {currentCard.meaning}
                </p>
              </div>

              <button
                type="button"
                disabled={spinning}
                onClick={handleSpin}
                className="glass-btn w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 text-slate-950 font-medium text-sm flex items-center justify-center gap-2 shadow-lg touch-manipulation"
              >
                <Shuffle
                  className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`}
                />
                <span>
                  {spinning
                    ? 'Snurrar fram gatuestniska...'
                    : 'Snurra fram ny vild fras!'}
                </span>
              </button>
            </div>
          )}

          {modeTab === 'quiz' && (
            <div className="space-y-4">
              {qFinished ? (
                <div
                  style={boxGlass}
                  className="rounded-3xl p-6 text-center space-y-3"
                >
                  <div className="text-4xl">🏆</div>
                  <h3 className="text-xl font-semibold">
                    {qScore} av {SLANG_OR_FAKE_QUIZ.length} rätt!
                  </h3>
                  <p className="text-sm text-slate-200">
                    {qScore >= 4
                      ? 'Ülikõva! Du har full koll på estnisk ungdomsslang!'
                      : 'Timm insats! Nu avslöjar ingen dig som turist i Kalamaja.'}
                  </p>
                  <div className="inline-block px-4 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-medium">
                    +{qScore * 10 + 15} Bonus-XP tillagd!
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setQIdx(0);
                        setQPicked(null);
                        setQScore(0);
                        setQFinished(false);
                      }}
                      className="glass-btn mt-2 px-5 py-2.5 rounded-xl bg-white text-slate-950 font-medium text-xs"
                    >
                      Spela igen
                    </button>
                  </div>
                </div>
              ) : (
                <div style={boxGlass} className="rounded-3xl p-5 space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>
                      Fråga {qIdx + 1} av {SLANG_OR_FAKE_QUIZ.length}
                    </span>
                    <span>Poäng: {qScore}</span>
                  </div>
                  <div>
                    <div className="text-xl font-semibold text-sky-200">
                      "{currentQ.phrase}"
                    </div>
                    <div className="text-xs text-amber-200 mt-0.5">
                      Ordagrant: {currentQ.literal}
                    </div>
                    <p className="text-sm text-slate-100 mt-2">
                      {currentQ.claim}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={qPicked !== null}
                      onClick={() => handleQuizAnswer(true)}
                      className={`glass-btn py-3 rounded-2xl font-medium text-sm border ${
                        qPicked === true
                          ? currentQ.isReal
                            ? 'bg-emerald-500/30 border-emerald-300 text-emerald-100'
                            : 'bg-rose-500/30 border-rose-300 text-rose-100'
                          : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                      }`}
                    >
                      🔥 Äkta slang!
                    </button>
                    <button
                      type="button"
                      disabled={qPicked !== null}
                      onClick={() => handleQuizAnswer(false)}
                      className={`glass-btn py-3 rounded-2xl font-medium text-sm border ${
                        qPicked === false
                          ? !currentQ.isReal
                            ? 'bg-emerald-500/30 border-emerald-300 text-emerald-100'
                            : 'bg-rose-500/30 border-rose-300 text-rose-100'
                          : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                      }`}
                    >
                      💡 Helt påhitt!
                    </button>
                  </div>

                  {qPicked !== null && (
                    <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/15 space-y-2.5">
                      <p className="text-xs sm:text-sm text-slate-100">
                        {currentQ.explain}
                      </p>
                      <button
                        type="button"
                        onClick={handleQuizNext}
                        className="glass-btn w-full py-2.5 rounded-xl bg-sky-400 text-slate-950 font-medium text-xs"
                      >
                        {qIdx + 1 >= SLANG_OR_FAKE_QUIZ.length
                          ? 'Se resultat & hämta XP!'
                          : 'Nästa fråga →'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div
            style={boxGlass}
            className="rounded-2xl p-4 flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-xs font-medium text-amber-200 flex items-center gap-1.5">
                {auroraBoost ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
                Telliskivi Super-Aurora {surpriseClaimed ? '✓' : '(+50 XP!)'}
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Förstärk norrskenet över hela appen! (Tips: klicka på Pääsu 5
                gånger!)
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleAuroraBoost}
              className={`glass-btn px-4 py-2 rounded-xl font-medium text-xs shrink-0 ${
                auroraBoost
                  ? 'bg-amber-300 text-slate-950'
                  : 'bg-white text-slate-950'
              }`}
            >
              {auroraBoost ? 'Normalt sken' : 'Aktivera ✨'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 13. INTERACTIVE LESSON ENGINE (6 EXERCISE TYPES + GLASS UI)
// ============================================================================

function LessonView({
  lesson,
  unit,
  hearts,
  onLoseHeart,
  onComplete,
  onExit,
  muted,
  voice,
  micEnabled,
  micSnoozedUntil,
  onSnoozeMic,
  youthMode = false,
  glassIntensity = 72,
}) {
  const [queue, setQueue] = useState(() => [...lesson.exercises]);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState(null);
  const [selectedMcq, setSelectedMcq] = useState(null);
  const [builtWords, setBuiltWords] = useState([]);
  const [typedText, setTypedText] = useState('');
  const [selectedCase, setSelectedCase] = useState(null);
  const [matchedPairs, setMatchedPairs] = useState([]);
  const [matchLeft, setMatchLeft] = useState(null);
  const [matchWrong, setMatchWrong] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [speechFeedback, setSpeechFeedback] = useState(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState(null);
  const recognitionRef = useRef(null);
  const mediaRecRef = useRef(null);

  const current = queue[index];
  const finished = index >= queue.length;
  const micSnoozed = micSnoozedUntil && Date.now() < micSnoozedUntil;

  const cardGlass = getAuroraGlass(glassIntensity, true, 'fusion');
  const subGlass = getAuroraGlass(glassIntensity, false, 'smoke');

  useEffect(() => {
    setStatus(null);
    setSelectedMcq(null);
    setBuiltWords([]);
    setTypedText('');
    setSelectedCase(null);
    setMatchedPairs([]);
    setMatchLeft(null);
    setMatchWrong(false);
    setIsRecording(false);
    setSpokenText('');
    setSpeechFeedback(null);
    setRecordedAudioUrl(null);
  }, [index]);

  const handleContinue = useCallback(() => {
    playSound('tap', muted);
    if (status && !status.ok) {
      setQueue((prev) => [...prev, current]);
    }
    setIndex((i) => i + 1);
  }, [status, current, muted]);

  const handleCheck = useCallback(() => {
    if (!current || status) return;
    let isCorrect = false;

    if (current.type === 'mcq') {
      if (!selectedMcq) return;
      isCorrect = selectedMcq === current.answer;
    } else if (current.type === 'build') {
      if (builtWords.length === 0) return;
      isCorrect = builtWords.join(' ') === current.answer.join(' ');
    } else if (current.type === 'case') {
      if (!selectedCase) return;
      isCorrect = selectedCase === current.answer;
    } else if (current.type === 'type') {
      if (!typedText.trim()) return;
      isCorrect =
        normalizeEstonianText(typedText) ===
        normalizeEstonianText(current.answer);
    } else if (current.type === 'match') {
      isCorrect = matchedPairs.length === current.pairs.length;
    } else if (current.type === 'speak') {
      if (!speechFeedback) return;
      isCorrect = speechFeedback.passed;
    }

    if (isCorrect) {
      playSound('correct', muted);
      const youthPraises = [
        'Ülikõva, sõps! Helt rätt! 🔥',
        'Täiega timm! Snyggt jobbat! ⚡',
        'Retsilt bra svar! ✨',
        'Päriselt proff! Rätt svar! 🎸',
      ];
      setStatus({
        ok: true,
        message: youthMode
          ? youthPraises[index % youthPraises.length]
          : 'Hästi tehtud! Rätt svar!',
        why: current.why,
      });
    } else {
      playSound('wrong', muted);
      onLoseHeart();
      setStatus({
        ok: false,
        message:
          current.type === 'build'
            ? `Rätt ordning: ${current.answer.join(' ')}`
            : current.type === 'speak'
            ? `Målfras: ${current.target}`
            : `Rätt svar: ${current.answer}`,
        why: current.why,
      });
    }
  }, [
    current,
    status,
    selectedMcq,
    builtWords,
    selectedCase,
    typedText,
    matchedPairs,
    speechFeedback,
    muted,
    youthMode,
    index,
    onLoseHeart,
  ]);

  useEffect(() => {
    const onKey = (e) => {
      if (finished || !current) return;
      if (e.key === 'Enter' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        if (status) handleContinue();
        else handleCheck();
      } else if (
        current.type === 'mcq' &&
        !status &&
        ['1', '2', '3', '4'].includes(e.key)
      ) {
        const opt = current.options[Number(e.key) - 1];
        if (opt) setSelectedMcq(opt);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finished, current, status, handleContinue, handleCheck]);

  const startSpeaking = async () => {
    if (isRecording) {
      if (recognitionRef.current) recognitionRef.current.stop();
      if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive')
        mediaRecRef.current.stop();
      setIsRecording(false);
      return;
    }

    setSpeechFeedback(null);
    setSpokenText('');
    setRecordedAudioUrl(null);
    setIsRecording(true);
    playSound('tap', muted);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setRecordedAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecRef.current = mr;
      mr.start();
    } catch {
      // Optional playback recording
    }

    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setTimeout(() => {
        setIsRecording(false);
        if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive')
          mediaRecRef.current.stop();
        const res = evaluateLocalPronunciation(current.target, current.target);
        setSpokenText(current.target);
        setSpeechFeedback(res);
        playSound('correct', muted);
        setStatus({
          ok: true,
          message: `Uttal registrerat! (${res.score}/100)`,
          why: current.why,
        });
      }, 1600);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'et-EE';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let finalTranscript = '';

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const tr = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += tr + ' ';
        else interim += tr;
      }
      setSpokenText((finalTranscript || interim).trim());
    };

    rec.onend = () => {
      setIsRecording(false);
      if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive')
        mediaRecRef.current.stop();
      const heard = (finalTranscript || spokenText).trim();
      const res = evaluateLocalPronunciation(current.target, heard);
      setSpeechFeedback(res);
      if (res.passed) {
        playSound('correct', muted);
        setStatus({
          ok: true,
          message: youthMode
            ? `Retsilt snyggt uttal, sõps! (${res.score}/100)`
            : `Snyggt uttal! (${res.score}/100 poäng)`,
          why: current.why,
        });
      } else {
        playSound('wrong', muted);
      }
    };

    rec.onerror = () => {
      setIsRecording(false);
      if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive')
        mediaRecRef.current.stop();
      const res = evaluateLocalPronunciation(current.target, '');
      setSpeechFeedback(res);
    };

    recognitionRef.current = rec;
    rec.start();
  };

  if (finished) {
    return (
      <div className="min-h-[100dvh] bg-[#060918] text-white flex items-center justify-center p-4 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-20 left-1/4 w-96 h-96 rounded-full bg-sky-400/30 blur-3xl"
          style={{ animation: 'glassFloatSlow 14s ease-in-out infinite' }}
        />
        <div
          className="pointer-events-none absolute bottom-10 right-1/4 w-96 h-96 rounded-full bg-amber-400/25 blur-3xl"
          style={{ animation: 'glassFloatReverse 16s ease-in-out infinite' }}
        />
        <div
          style={cardGlass}
          className="relative z-10 rounded-3xl max-w-md w-full p-7 text-center space-y-5"
        >
          <div className="flex justify-center">
            <PaasuMascot
              className="w-24 h-24"
              mood={youthMode ? 'cool' : 'celebrate'}
            />
          </div>
          <div>
            <span className="text-xs font-medium px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-300/45 text-emerald-200">
              {unit.level} • Lektion klar!
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white mt-3">
              {youthMode ? 'Ülikõva, sõps! 🔥' : 'Suurepärane!'}
            </h2>
            <p className="text-sm text-slate-300 mt-1">{lesson.title}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div style={subGlass} className="p-3.5 rounded-2xl">
              <div className="text-xs text-slate-300">Intjänat</div>
              <div className="text-xl font-semibold text-amber-300 mt-0.5">
                +{lesson.xp} XP
              </div>
            </div>
            <div style={subGlass} className="p-3.5 rounded-2xl">
              <div className="text-xs text-slate-300">Liv kvar</div>
              <div className="text-xl font-semibold text-rose-300 mt-0.5">
                {hearts} / 5
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playSound('complete', muted);
              onComplete(lesson.id, lesson.xp);
            }}
            className="glass-btn glass-btn-auto-sheen w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300 text-slate-950 font-medium text-sm shadow-lg"
          >
            Fortsätt längs stigen →
          </button>
        </div>
      </div>
    );
  }

  const progressPct = Math.round((index / queue.length) * 100);

  return (
    <div className="min-h-[100dvh] bg-[#060918] text-white flex flex-col justify-between relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-24 -left-16 w-96 h-96 rounded-full bg-sky-400/25 blur-3xl"
        style={{ animation: 'glassFloatSlow 15s ease-in-out infinite' }}
      />
      <div
        className="pointer-events-none absolute bottom-12 right-[-4rem] w-96 h-96 rounded-full bg-amber-400/20 blur-3xl"
        style={{ animation: 'glassFloatReverse 18s ease-in-out infinite' }}
      />

      <header className="relative z-10 max-w-3xl w-full mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 flex items-center gap-3">
        <button
          type="button"
          onClick={onExit}
          className="glass-btn p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-slate-200 touch-manipulation"
          title="Avsluta lektion"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="flex-1 h-2.5 rounded-full bg-white/12 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="px-3 py-1.5 rounded-full bg-rose-500/25 border border-rose-300/45 text-rose-100 text-xs font-medium flex items-center gap-1">
          <Heart className="w-3.5 h-3.5 fill-current" /> {hearts}
        </span>
      </header>

      <main className="relative z-10 flex-1 max-w-3xl w-full mx-auto px-4 py-3 flex flex-col justify-center">
        <div style={cardGlass} className="rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium px-3 py-1 rounded-full bg-sky-500/20 border border-sky-300/40 text-sky-200">
              {unit.level} • Enhet {unit.number}: {unit.title}
            </span>
            {current.audio && (
              <SpeakButtons
                text={current.audio}
                voice={voice}
                size="sm"
                idPrefix={`ex-${index}::`}
              />
            )}
          </div>

          {current.audio && (
            <PronunciationGuideBadge text={current.audio} compact />
          )}

          <h2 className="text-xl sm:text-2xl font-semibold text-white leading-snug glass-crisp">
            {current.prompt}
          </h2>

          {current.type === 'mcq' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {current.options.map((opt, idx) => {
                const isSelected = selectedMcq === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(status)}
                    onClick={() => {
                      playSound('tap', muted);
                      setSelectedMcq(opt);
                    }}
                    className={`glass-btn p-4 rounded-2xl border text-left text-sm font-medium flex items-center gap-3 touch-manipulation ${
                      isSelected
                        ? 'bg-sky-500/30 border-sky-300 text-white shadow-[0_0_20px_rgba(56,189,248,0.3)]'
                        : 'bg-white/8 hover:bg-white/16 border-white/20 text-slate-100'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-lg bg-white/12 text-xs flex items-center justify-center text-sky-200 shrink-0">
                      {idx + 1}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          )}

          {current.type === 'build' && (
            <div className="space-y-4">
              <div
                style={subGlass}
                className="min-h-[64px] p-3 rounded-2xl flex flex-wrap gap-2 items-center"
              >
                {builtWords.length === 0 ? (
                  <span className="text-xs text-slate-400 px-1">
                    Tryck på orden nedan för att bygga meningen...
                  </span>
                ) : (
                  builtWords.map((w, idx) => (
                    <button
                      key={`${w}-${idx}`}
                      type="button"
                      disabled={Boolean(status)}
                      onClick={() => {
                        playSound('tap', muted);
                        setBuiltWords((prev) =>
                          prev.filter((_, i) => i !== idx)
                        );
                      }}
                      className="glass-btn px-3.5 py-2 rounded-xl bg-sky-500/30 border border-sky-300/50 text-sm font-medium text-white"
                    >
                      {w}
                    </button>
                  ))
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {current.bank.map((w, idx) => {
                  const usedCount = builtWords.filter((bw) => bw === w).length;
                  const totalCount = current.bank.filter(
                    (bw) => bw === w
                  ).length;
                  const disabled = usedCount >= totalCount || Boolean(status);
                  return (
                    <button
                      key={`${w}-bank-${idx}`}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        playSound('tap', muted);
                        setBuiltWords((prev) => [...prev, w]);
                      }}
                      className={`glass-btn px-4 py-2.5 rounded-xl border text-sm font-medium touch-manipulation ${
                        disabled
                          ? 'opacity-30 bg-white/5 border-white/10 text-slate-400'
                          : 'bg-white/12 hover:bg-white/22 border-white/25 text-white'
                      }`}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {current.type === 'case' && (
            <div className="space-y-4">
              <div
                style={subGlass}
                className="p-4 rounded-2xl text-base sm:text-lg font-medium text-white flex flex-wrap items-center gap-2"
              >
                {current.sentenceBefore && (
                  <span>{current.sentenceBefore}</span>
                )}
                <span className="px-3.5 py-1 rounded-xl bg-amber-400/25 border border-amber-300/50 text-amber-200 min-w-[90px] text-center">
                  {selectedCase || '___'}
                </span>
                {current.sentenceAfter && <span>{current.sentenceAfter}</span>}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {current.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(status)}
                    onClick={() => {
                      playSound('tap', muted);
                      setSelectedCase(opt);
                    }}
                    className={`glass-btn p-3.5 rounded-2xl border text-sm font-medium touch-manipulation ${
                      selectedCase === opt
                        ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                        : 'bg-white/10 hover:bg-white/18 border-white/20 text-white'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {current.type === 'type' && (
            <div className="space-y-3">
              <input
                type="text"
                disabled={Boolean(status)}
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (status) handleContinue();
                    else handleCheck();
                  }
                }}
                placeholder="Skriv ditt svar på estniska..."
                className="w-full px-4 py-3.5 rounded-2xl bg-white/10 border border-white/25 text-base text-white placeholder:text-slate-400 outline-none focus:border-sky-300"
              />
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-300">Estniska tecken:</span>
                {['õ', 'ä', 'ö', 'ü', 'š'].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    disabled={Boolean(status)}
                    onClick={() => setTypedText((prev) => prev + ch)}
                    className="glass-btn w-10 h-10 rounded-xl bg-white/12 hover:bg-white/22 border border-white/25 text-sm font-medium text-white"
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>
          )}

          {current.type === 'match' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                {current.pairs.map((p) => {
                  const done = matchedPairs.includes(p.et);
                  const active = matchLeft === p.et;
                  return (
                    <button
                      key={p.et}
                      type="button"
                      disabled={done}
                      onClick={() => {
                        playSound('tap', muted);
                        setMatchLeft(p.et);
                        setMatchWrong(false);
                      }}
                      className={`glass-btn w-full p-3 rounded-2xl border text-left text-xs sm:text-sm font-medium touch-manipulation ${
                        done
                          ? 'opacity-35 bg-emerald-500/20 border-emerald-300/40 text-emerald-200'
                          : active
                          ? 'bg-sky-500/30 border-sky-300 text-white'
                          : 'bg-white/10 hover:bg-white/18 border-white/20 text-white'
                      }`}
                    >
                      {p.et}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                {[...current.pairs]
                  .sort((a, b) => a.sv.localeCompare(b.sv))
                  .map((p) => {
                    const done = matchedPairs.includes(p.et);
                    return (
                      <button
                        key={p.sv}
                        type="button"
                        disabled={done}
                        onClick={() => {
                          if (!matchLeft) return;
                          if (matchLeft === p.et) {
                            playSound('correct', muted);
                            const nextMatched = [...matchedPairs, p.et];
                            setMatchedPairs(nextMatched);
                            setMatchLeft(null);
                            if (nextMatched.length === current.pairs.length) {
                              setStatus({
                                ok: true,
                                message: youthMode
                                  ? 'Ülikõva matchning, sõps! 🔥'
                                  : 'Alla par matchade!',
                                why: current.why,
                              });
                            }
                          } else {
                            playSound('wrong', muted);
                            setMatchWrong(true);
                            setTimeout(() => setMatchWrong(false), 500);
                          }
                        }}
                        className={`glass-btn w-full p-3 rounded-2xl border text-left text-xs sm:text-sm font-medium touch-manipulation ${
                          done
                            ? 'opacity-35 bg-emerald-500/20 border-emerald-300/40 text-emerald-200'
                            : matchWrong
                            ? 'bg-rose-500/25 border-rose-300 text-rose-100'
                            : 'bg-white/10 hover:bg-white/18 border-white/20 text-slate-100'
                        }`}
                      >
                        {p.sv}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {current.type === 'speak' && (
            <div className="space-y-4">
              <div style={subGlass} className="p-4 rounded-2xl space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-lg sm:text-xl font-semibold text-sky-200">
                    {current.target}
                  </div>
                  <SpeakButtons
                    text={current.target}
                    voice={voice}
                    size="sm"
                    idPrefix={`spk-${index}::`}
                  />
                </div>
                <div className="text-xs text-slate-300">{current.swedish}</div>
                <PronunciationGuideBadge text={current.target} />
                {current.phoneticHint && (
                  <div className="text-xs text-amber-200 pt-0.5">
                    💡 Uttalstips: {current.phoneticHint}
                  </div>
                )}
              </div>

              {!micEnabled || micSnoozed ? (
                <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-300/35 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-amber-100">
                    Mikrofonövningar är tillfälligt pausade.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setStatus({
                        ok: true,
                        message: 'Talövning hoppades över!',
                        why: current.why,
                      });
                    }}
                    className="glass-btn px-4 py-2 rounded-xl bg-white text-slate-950 text-xs font-medium"
                  >
                    Fortsätt vidare →
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={startSpeaking}
                    className={`glass-btn px-6 py-4 rounded-2xl font-medium text-sm flex items-center gap-3 border touch-manipulation ${
                      isRecording
                        ? 'bg-rose-500 text-white border-rose-200 shadow-[0_0_28px_rgba(244,63,94,0.6)]'
                        : 'bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 border-white/70 shadow-lg'
                    }`}
                  >
                    <span className="relative flex items-center justify-center w-5 h-5">
                      {isRecording && (
                        <span
                          className="absolute inset-0 rounded-full bg-rose-200"
                          style={{
                            animation: 'micPulseRing 0.9s ease-out infinite',
                          }}
                        />
                      )}
                      {isRecording ? (
                        <Square className="w-4 h-4 fill-current" />
                      ) : (
                        <Mic className="w-5 h-5" />
                      )}
                    </span>
                    <span>
                      {isRecording
                        ? 'Lyssnar... Klicka för att stoppa'
                        : 'Tryck & läs frasen högt'}
                    </span>
                  </button>

                  {spokenText && (
                    <div className="text-xs text-sky-200">
                      Hörde: "
                      <span className="text-white font-medium">
                        {spokenText}
                      </span>
                      "
                    </div>
                  )}

                  {speechFeedback && (
                    <div
                      style={subGlass}
                      className="w-full p-3.5 rounded-2xl space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-white">
                          Uttalspoäng: {speechFeedback.score}/100
                        </span>
                        {recordedAudioUrl && (
                          <button
                            type="button"
                            onClick={() => new Audio(recordedAudioUrl).play()}
                            className="text-xs text-sky-300 hover:underline"
                          >
                            ▶ Lyssna på dig själv
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {speechFeedback.words.map((w, wi) => (
                          <span
                            key={wi}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                              w.status === 'good'
                                ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-300/40'
                                : w.status === 'close'
                                ? 'bg-amber-500/25 text-amber-200 border border-amber-300/40'
                                : 'bg-rose-500/25 text-rose-200 border border-rose-300/40'
                            }`}
                          >
                            {w.word}
                          </span>
                        ))}
                      </div>
                      <p className="text-xs text-slate-300">
                        {speechFeedback.feedback}
                      </p>
                    </div>
                  )}

                  {!status && (
                    <button
                      type="button"
                      onClick={() => {
                        onSnoozeMic();
                        setStatus({
                          ok: true,
                          message: 'Mikrofon pausad i 15 minuter.',
                          why: current.why,
                        });
                      }}
                      className="text-xs text-slate-400 hover:text-slate-200 underline"
                    >
                      Kan inte prata just nu (pausa 15 min)
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="relative z-10 max-w-3xl w-full mx-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
        {status ? (
          <div
            style={cardGlass}
            className={`rounded-3xl p-4 sm:p-5 border space-y-3 ${
              status.ok
                ? 'border-emerald-400/50 bg-emerald-950/50'
                : 'border-rose-400/50 bg-rose-950/50'
            }`}
          >
            <div className="flex items-start gap-3">
              {status.ok ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-300 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-6 h-6 text-rose-300 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="text-base font-semibold text-white">
                  {status.message}
                </div>
                {status.why && (
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    <span className="text-sky-300 font-medium">Varför? </span>
                    {status.why}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleContinue}
              className={`glass-btn w-full py-3.5 rounded-2xl font-medium text-sm text-slate-950 ${
                status.ok
                  ? 'bg-gradient-to-r from-emerald-400 to-teal-300'
                  : 'bg-gradient-to-r from-amber-300 to-orange-300'
              }`}
            >
              Fortsätt →
            </button>
          </div>
        ) : (
          current.type !== 'match' && (
            <button
              type="button"
              onClick={handleCheck}
              className="glass-btn glass-btn-auto-sheen w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300 text-slate-950 font-medium text-sm shadow-lg touch-manipulation"
            >
              Kontrollera svar
            </button>
          )
        )}
      </footer>
    </div>
  );
}

// ============================================================================
// 14. KASUSLABBET & PRONUNCIATION STUDIO VIEW
// ============================================================================

function CaseLabView({
  voice,
  speakingScores,
  onSaveSpeakingScore,
  glassIntensity,
}) {
  const [subTab, setSubTab] = useState('cases');
  const [nounIdx, setNounIdx] = useState(0);
  const [studioPackIdx, setStudioPackIdx] = useState(0);
  const [recordingPhraseId, setRecordingPhraseId] = useState(null);
  const [studioResult, setStudioResult] = useState({});

  const selectedNoun = CASE_NOUNS[nounIdx];
  const selectedPack = PRONUNCIATION_PACKS[studioPackIdx];
  const cardGlass = getAuroraGlass(glassIntensity, true, 'fusion');
  const subGlass = getAuroraGlass(glassIntensity, false, 'smoke');

  const practiceStudioPhrase = (phrase) => {
    if (recordingPhraseId) return;
    setRecordingPhraseId(phrase.id);
    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRec) {
      setTimeout(() => {
        setRecordingPhraseId(null);
        const res = evaluateLocalPronunciation(phrase.et, phrase.et);
        setStudioResult((prev) => ({ ...prev, [phrase.id]: res }));
        onSaveSpeakingScore(phrase.id, res.score);
      }, 1400);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'et-EE';
    let transcript = '';
    rec.onresult = (e) => {
      transcript = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join(' ');
    };
    rec.onend = () => {
      setRecordingPhraseId(null);
      const res = evaluateLocalPronunciation(phrase.et, transcript);
      setStudioResult((prev) => ({ ...prev, [phrase.id]: res }));
      if (res.score > 0) onSaveSpeakingScore(phrase.id, res.score);
    };
    rec.onerror = () => {
      setRecordingPhraseId(null);
      const res = evaluateLocalPronunciation(phrase.et, '');
      setStudioResult((prev) => ({ ...prev, [phrase.id]: res }));
    };
    rec.start();
  };

  return (
    <div className="space-y-5">
      <div
        style={cardGlass}
        className="rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <span className="text-xs font-medium text-sky-300">
            Interaktiv Grammatik- & Uttalsstudio
          </span>
          <h1 className="text-xl sm:text-2xl font-semibold text-white mt-0.5">
            Kasuslabbet & Uttalsstudion
          </h1>
        </div>
        <div className="flex items-center gap-2 bg-white/8 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setSubTab('cases')}
            className={`px-4 py-2 rounded-xl text-xs font-medium transition ${
              subTab === 'cases'
                ? 'bg-white text-slate-950'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            Kasustransformator (A1–A2)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('studio')}
            className={`px-4 py-2 rounded-xl text-xs font-medium transition ${
              subTab === 'studio'
                ? 'bg-white text-slate-950'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            🎙️ Uttalsstudio
          </button>
        </div>
      </div>

      {subTab === 'cases' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CASE_NOUNS.map((n, idx) => (
              <button
                key={n.base}
                type="button"
                onClick={() => setNounIdx(idx)}
                className={`glass-btn px-4 py-2.5 rounded-2xl border text-xs font-medium whitespace-nowrap touch-manipulation ${
                  nounIdx === idx
                    ? 'bg-sky-500/30 border-sky-300 text-white'
                    : 'bg-white/8 border-white/18 text-slate-200 hover:bg-white/15'
                }`}
              >
                {n.base} ({n.sv}) •{' '}
                <span className="text-amber-200">{n.tag}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {CASE_ROWS.map((row) => {
              const cell = selectedNoun.forms[row.key];
              return (
                <div
                  key={row.key}
                  style={subGlass}
                  className="p-4 rounded-2xl space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-sky-300">
                        {row.name} • {row.q}
                      </div>
                      <div className="text-lg font-semibold text-white">
                        {cell.et}
                      </div>
                      <div className="text-xs text-amber-200">"{cell.ex}"</div>
                      <div className="text-xs text-slate-300">{cell.svEx}</div>
                    </div>
                    <SpeakButtons
                      text={cell.ex}
                      voice={voice}
                      size="sm"
                      idPrefix={`case-${selectedNoun.base}-${row.key}::`}
                    />
                  </div>
                  <PronunciationGuideBadge text={cell.ex} compact />
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PRONUNCIATION_PACKS.map((pack, idx) => (
              <button
                key={pack.id}
                type="button"
                onClick={() => setStudioPackIdx(idx)}
                style={subGlass}
                className={`glass-btn p-4 rounded-2xl text-left transition ${
                  studioPackIdx === idx
                    ? 'ring-2 ring-sky-300 !bg-sky-500/25'
                    : ''
                }`}
              >
                <div className="text-sm font-semibold text-white">
                  {pack.title}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {pack.subtitle}
                </div>
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {selectedPack.phrases.map((ph) => {
              const best = speakingScores[ph.id];
              const res = studioResult[ph.id];
              const isRec = recordingPhraseId === ph.id;

              return (
                <div
                  key={ph.id}
                  style={cardGlass}
                  className="p-4 sm:p-5 rounded-3xl space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1 min-w-[220px]">
                      <div className="text-lg font-semibold text-white">
                        {ph.et}
                      </div>
                      <div className="text-xs text-slate-300">{ph.sv}</div>
                      <PronunciationGuideBadge text={ph.et} compact />
                      <div className="text-xs text-amber-200">💡 {ph.hint}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {typeof best === 'number' && (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/40 text-xs font-medium text-emerald-200">
                          Bästa: {best}/100
                        </span>
                      )}
                      <SpeakButtons
                        text={ph.et}
                        voice={voice}
                        size="sm"
                        idPrefix={`st-${ph.id}::`}
                      />
                      <button
                        type="button"
                        onClick={() => practiceStudioPhrase(ph)}
                        className={`glass-btn px-3.5 py-2 rounded-2xl text-xs font-medium inline-flex items-center gap-1.5 border ${
                          isRec
                            ? 'bg-rose-500 text-white border-rose-200'
                            : 'bg-indigo-500/30 hover:bg-indigo-500/40 text-white border-indigo-300/45'
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>{isRec ? 'Lyssnar...' : 'Tala'}</span>
                      </button>
                    </div>
                  </div>

                  {res && (
                    <div className="pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-200">{res.feedback}</span>
                      <span className="font-semibold text-sky-300">
                        {res.score}/100 poäng
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 15. WORDBANK & FLASHCARDS VIEW (A1 + A2 + YOUTH SLANG)
// ============================================================================

function WordbankView({ voice, muted, glassIntensity = 72 }) {
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const cardGlass = getAuroraGlass(glassIntensity, true, 'fusion');
  const subGlass = getAuroraGlass(glassIntensity, false, 'smoke');

  const filtered = useMemo(() => {
    return WORDBANK.filter((w) => {
      if (levelFilter === 'slang' && !w.slang) return false;
      if (levelFilter === 'A1' && w.level !== 'A1' && w.level !== 'A1+')
        return false;
      if (levelFilter === 'A2' && w.level !== 'A2') return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        w.et.toLowerCase().includes(q) ||
        w.sv.toLowerCase().includes(q) ||
        (w.note || '').toLowerCase().includes(q)
      );
    });
  }, [query, levelFilter]);

  const currentCard = filtered[cardIdx % Math.max(1, filtered.length)];

  return (
    <div className="space-y-5">
      <div
        style={cardGlass}
        className="rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <span className="text-xs font-medium text-sky-300">
            Svenska ↔ Estniska • {WORDBANK.length} kuraterade uttryck
          </span>
          <h1 className="text-xl sm:text-2xl font-semibold text-white mt-0.5">
            Ordbank & Snabbrepetition
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            playSound('tap', muted);
            setFlashcardMode((v) => !v);
            setCardIdx(0);
            setFlipped(false);
          }}
          className="glass-btn px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-medium text-xs"
        >
          {flashcardMode ? 'Visa ordlista' : '🃏 Starta Flashcards'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          style={subGlass}
          className="flex-1 min-w-[210px] px-3.5 py-2 rounded-2xl flex items-center gap-2"
        >
          <Search className="w-4 h-4 text-sky-300" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCardIdx(0);
            }}
            placeholder="Sök estniska eller svenska..."
            className="bg-transparent text-base sm:text-sm text-white placeholder:text-slate-400 outline-none flex-1"
          />
        </div>

        {[
          { id: 'all', label: 'Alla (A1–A2)' },
          { id: 'A1', label: 'A1 Grund' },
          { id: 'A2', label: 'A2 Fortsättning' },
          { id: 'slang', label: '🔥 Ungdomsslang' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setLevelFilter(f.id);
              setCardIdx(0);
            }}
            className={`glass-btn px-3.5 py-2.5 rounded-2xl border text-xs font-medium touch-manipulation ${
              levelFilter === f.id
                ? 'bg-sky-500/30 border-sky-300 text-white'
                : 'bg-white/8 border-white/18 text-slate-200 hover:bg-white/15'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {flashcardMode && currentCard ? (
        <div
          style={cardGlass}
          className="rounded-3xl p-7 text-center space-y-5 max-w-lg mx-auto"
        >
          <div className="text-xs text-slate-300">
            Kort {(cardIdx % filtered.length) + 1} av {filtered.length} •{' '}
            {currentCard.level}
          </div>
          <button
            type="button"
            onClick={() => {
              playSound('tap', muted);
              setFlipped((f) => !f);
            }}
            style={subGlass}
            className="glass-btn w-full min-h-[170px] rounded-3xl p-6 flex flex-col items-center justify-center gap-2"
          >
            <div className="text-2xl font-semibold text-white">
              {flipped ? currentCard.sv : currentCard.et}
            </div>
            <div className="text-xs text-sky-300">
              {flipped ? currentCard.note : 'Klicka för att vända kortet'}
            </div>
          </button>

          <div className="flex items-center justify-center gap-3">
            <SpeakButtons
              text={currentCard.et}
              voice={voice}
              size="md"
              idPrefix="fc::"
            />
            <button
              type="button"
              onClick={() => {
                playSound('tap', muted);
                setFlipped(false);
                setCardIdx((i) => i + 1);
              }}
              className="glass-btn px-5 py-2.5 rounded-2xl bg-white text-slate-950 font-medium text-xs"
            >
              Nästa kort →
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((w) => (
            <div
              key={w.et}
              style={subGlass}
              className="p-4 rounded-2xl space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-base text-white">
                      {w.et}
                    </span>
                    <span className="text-xs text-slate-300">— {w.sv}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-sky-200">
                      {w.level}
                    </span>
                    {w.slang && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-fuchsia-500/25 text-fuchsia-200">
                        🔥 Slang
                      </span>
                    )}
                    {w.cousin && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200">
                        Svensk kusin
                      </span>
                    )}
                  </div>
                  {w.formal && (
                    <div className="text-xs text-slate-400">
                      Skolbok: <span className="line-through">{w.formal}</span>{' '}
                      → Gata: <span className="text-fuchsia-300">{w.et}</span>
                    </div>
                  )}
                  <p className="text-xs text-slate-300">{w.note}</p>
                </div>
                <SpeakButtons
                  text={w.et}
                  voice={voice}
                  size="sm"
                  idPrefix={`wb-${w.et}::`}
                />
              </div>
              <PronunciationGuideBadge text={w.et} compact />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 16. PÄÄSU AI CONVERSATION COACH (A1 & A2 SCENARIOS + VOICE INPUT)
// ============================================================================

function PaasuAIView({ voice, youthMode = false, glassIntensity = 72 }) {
  const defaultScenario = youthMode
    ? AI_SCENARIOS.find((s) => s.id === 'telliskivi') || AI_SCENARIOS[0]
    : AI_SCENARIOS[0];

  const [scenarioId, setScenarioId] = useState(defaultScenario.id);
  const scenario =
    AI_SCENARIOS.find((s) => s.id === scenarioId) || defaultScenario;

  const [messages, setMessages] = useState(() => [
    {
      role: 'assistant',
      et: defaultScenario.openingEt,
      sv: defaultScenario.openingSv,
      suggestions: defaultScenario.suggestions,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showTranslations, setShowTranslations] = useState(true);
  const [listeningMic, setListeningMic] = useState(false);

  const cardGlass = getAuroraGlass(glassIntensity, true, 'fusion');
  const subGlass = getAuroraGlass(glassIntensity, false, 'smoke');

  const selectScenario = (sc) => {
    setScenarioId(sc.id);
    setMessages([
      {
        role: 'assistant',
        et: sc.openingEt,
        sv: sc.openingSv,
        suggestions: sc.suggestions,
      },
    ]);
  };

  const sendMessage = async (textToSend) => {
    const clean = (textToSend || input).trim();
    if (!clean || sending) return;

    const nextHistory = [...messages, { role: 'user', et: clean }];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const apiKey = '';
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

      const historyText = nextHistory
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Elev' : 'Pääsu'}: ${m.et}`)
        .join('\n');

      const prompt = `Du är Pääsu, en varm och lekfull estnisk språklärare för en svensk elev på ${
        scenario.level
      }-nivå.
Scenario: ${scenario.title} (${scenario.desc}).
${
  youthMode
    ? 'STIL: Ungdomsläge (Tallinn/Telliskivi)! Använd naturliga moderna uttryck som tsau, davai, sõps, täiega, timm, rets, nagu där det passar naturligt.'
    : 'STIL: Tydlig och naturlig vardagsestniska anpassad till scenario-nivån.'
}

Konversation hittills:
${historyText}

Svara i JSON-format med exakt dessa fält:
{
  "et": "Ditt svar på estniska (1-2 meningar)",
  "sv": "Svensk översättning av ditt svar",
  "tip": "Ett kort uppmuntrande grammatik- eller uttalstips på svenska (eller tom sträng)",
  "suggestions": ["Svarsförslag 1 på estniska", "Svarsförslag 2 på estniska"]
}`;

      const res = await fetchWithRetry(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      });

      if (!res.ok) throw new Error('AI-svar misslyckades');
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const parsed = JSON.parse(rawText);

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          et: parsed.et || 'Väga tubli! Räägime edasi!',
          sv: parsed.sv || 'Mycket duktig! Vi pratar vidare!',
          tip: parsed.tip || '',
          suggestions:
            Array.isArray(parsed.suggestions) && parsed.suggestions.length
              ? parsed.suggestions
              : scenario.suggestions,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          et: 'Väga hea! Kuidas sul täna läheb?',
          sv: 'Mycket bra! Hur går det för dig idag?',
          tip: 'Tips: Testa gärna någon av svarsknapparna nedan eller klicka Lyssna!',
          suggestions: scenario.suggestions,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleVoiceChatInput = () => {
    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec || listeningMic) return;
    setListeningMic(true);
    const rec = new SpeechRec();
    rec.lang = 'et-EE';
    rec.onresult = (e) => {
      const tr = e.results?.[0]?.[0]?.transcript || '';
      if (tr) sendMessage(tr);
    };
    rec.onend = () => setListeningMic(false);
    rec.onerror = () => setListeningMic(false);
    rec.start();
  };

  const lastAssistant = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant');

  return (
    <div className="space-y-4">
      <div
        style={cardGlass}
        className="rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <PaasuMascot
            className="w-12 h-12 shrink-0"
            mood={youthMode ? 'cool' : 'happy'}
          />
          <div>
            <span className="text-xs font-medium text-sky-300">
              Interaktiv AI-samtalscoach • A1 & A2
            </span>
            <h1 className="text-xl font-semibold text-white">
              Prata estniska med Pääsu
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowTranslations((v) => !v)}
          className="glass-btn px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/20 text-xs font-medium text-slate-100"
        >
          {showTranslations
            ? 'Dölj svensk översättning'
            : 'Visa svensk översättning'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {AI_SCENARIOS.map((sc) => {
          const active = sc.id === scenario.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => selectScenario(sc)}
              style={subGlass}
              className={`glass-btn p-3.5 rounded-2xl text-left transition ${
                active ? 'ring-2 ring-sky-300 !bg-sky-500/25' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-lg">{sc.emoji}</span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/12 text-amber-200">
                  {sc.level}
                </span>
              </div>
              <div className="text-sm font-semibold text-white mt-1">
                {sc.title}
              </div>
              <div className="text-xs text-slate-300 mt-0.5">{sc.desc}</div>
            </button>
          );
        })}
      </div>

      <div style={cardGlass} className="rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${
                m.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-3.5 space-y-1.5 ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-sky-500/35 to-indigo-500/35 border border-sky-300/45 text-white'
                    : 'bg-white/10 border border-white/18 text-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium">{m.et}</span>
                  {m.role === 'assistant' && (
                    <SpeakButtons
                      text={m.et}
                      voice={voice}
                      size="sm"
                      showSlow={false}
                      idPrefix={`ai-${idx}::`}
                    />
                  )}
                </div>
                {m.role === 'assistant' && (
                  <PronunciationGuideBadge text={m.et} compact />
                )}
                {showTranslations && m.sv && (
                  <div className="text-xs text-slate-300">{m.sv}</div>
                )}
                {m.tip && (
                  <div className="text-xs text-amber-200 pt-1 border-t border-white/10">
                    💡 {m.tip}
                  </div>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="text-xs text-sky-300 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Pääsu skriver
              svar på estniska...
            </div>
          )}
        </div>

        {lastAssistant?.suggestions && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-white/15">
            {lastAssistant.suggestions.map((sug, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => sendMessage(sug)}
                className="glass-btn px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs text-sky-200"
              >
                {sug}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={handleVoiceChatInput}
            className={`glass-btn p-3 rounded-2xl border shrink-0 ${
              listeningMic
                ? 'bg-rose-500 text-white border-rose-200'
                : 'bg-white/10 hover:bg-white/20 border-white/20 text-sky-200'
            }`}
            title="Prata in ditt svar på estniska"
          >
            <Mic className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Skriv på estniska (eller blanda lite svenska)..."
            className="flex-1 px-4 py-3 rounded-2xl bg-white/10 border border-white/20 text-base sm:text-sm text-white placeholder:text-slate-400 outline-none focus:border-sky-300"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="glass-btn px-5 py-3 rounded-2xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-medium text-xs shrink-0 disabled:opacity-40"
          >
            Skicka
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 17. MAIN APPLICATION SHELL: WELCOME PAGE + AURORA TWILIGHT GLASS APP
// ============================================================================

export default function App() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [tab, setTab] = useState('path');
  const [xp, setXp] = useState(120);
  const [streak, setStreak] = useState(4);
  const [hearts, setHearts] = useState(5);
  const [completedLessons, setCompletedLessons] = useState(['u1-l1']);
  const [speakingScores, setSpeakingScores] = useState({});
  const [activeLessonInfo, setActiveLessonInfo] = useState(null);
  const [guideUnit, setGuideUnit] = useState(null);

  // Aurora Twilight Glass UI State
  const [glassIntensity, setGlassIntensity] = useState(72);
  const [auroraMood, setAuroraMood] = useState('balanced');
  const [railExpanded, setRailExpanded] = useState(true);
  const [pillExpanded, setPillExpanded] = useState(false);
  const [quickDockOpen, setQuickDockOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');

  // Toggles & Surprises
  const [explorerMode, setExplorerMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [micEnabled, setMicEnabled] = useState(true);
  const [micSnoozedUntil, setMicSnoozedUntil] = useState(null);
  const [youthMode, setYouthMode] = useState(true);
  const [levelFilter, setLevelFilter] = useState('all');
  const [surpriseOpen, setSurpriseOpen] = useState(false);
  const [confettiActive, setConfettiActive] = useState(false);
  const [surpriseClaimed, setSurpriseClaimed] = useState(false);
  const [paasuTaps, setPaasuTaps] = useState(0);
  const [easterToast, setEasterToast] = useState(null);

  // Modals
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);

  // Cloud Sync State
  const [user, setUser] = useState(null);
  const [cloudHandle, setCloudHandle] = useState(() => {
    try {
      return window.localStorage.getItem('tere_cloud_handle') || '';
    } catch {
      return '';
    }
  });
  const [displayName, setDisplayName] = useState(() => {
    try {
      return window.localStorage.getItem('tere_display_name') || '';
    } catch {
      return '';
    }
  });
  const [syncState, setSyncState] = useState('local');
  const lastSyncedSigRef = useRef('');

  const voice = useEstonianVoice();

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setGuideUnit(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('tere_progress_v3');
      if (saved) {
        const d = JSON.parse(saved);
        if (typeof d.xp === 'number') setXp(d.xp);
        if (typeof d.streak === 'number') setStreak(d.streak);
        if (typeof d.hearts === 'number') setHearts(d.hearts);
        if (Array.isArray(d.completedLessons))
          setCompletedLessons(d.completedLessons);
        if (d.speakingScores && typeof d.speakingScores === 'object')
          setSpeakingScores(d.speakingScores);
        if (typeof d.explorerMode === 'boolean')
          setExplorerMode(d.explorerMode);
        if (typeof d.youthMode === 'boolean') setYouthMode(d.youthMode);
        if (typeof d.glassIntensity === 'number')
          setGlassIntensity(d.glassIntensity);
        if (d.auroraMood) setAuroraMood(d.auroraMood);
      }
    } catch {
      // Ignore storage read error
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'tere_progress_v3',
        JSON.stringify({
          xp,
          streak,
          hearts,
          completedLessons,
          speakingScores,
          explorerMode,
          youthMode,
          glassIntensity,
          auroraMood,
        })
      );
    } catch {
      // Ignore storage write error
    }
  }, [
    xp,
    streak,
    hearts,
    completedLessons,
    speakingScores,
    explorerMode,
    youthMode,
    glassIntensity,
    auroraMood,
  ]);

  useEffect(() => {
    if (!firebaseAuth) return;
    const unsub = onAuthStateChanged(firebaseAuth, (u) => {
      setUser(u || null);
    });
    (async () => {
      try {
        if (!firebaseAuth.currentUser) {
          if (
            typeof __initial_auth_token !== 'undefined' &&
            __initial_auth_token
          ) {
            await signInWithCustomToken(firebaseAuth, __initial_auth_token);
          } else {
            await signInAnonymously(firebaseAuth);
          }
        }
      } catch {
        // Ignore anonymous auth fallback error
      }
    })();
    return () => unsub();
  }, []);

  const voicePrefsForCloud = useMemo(
    () => ({
      engine: voice.profile.engine,
      geminiVoice: voice.profile.geminiVoice,
      speedPreset: voice.profile.speedPreset,
      elevenModel: voice.profile.elevenModel,
      elevenVoiceId: voice.profile.elevenVoiceId,
      approved: voice.profile.approved,
    }),
    [voice.profile]
  );

  const currentProgressPayload = useMemo(
    () => ({
      xp,
      streak,
      hearts,
      completedLessons,
      speakingScores,
      explorerMode,
      muted,
      micEnabled,
      youthMode,
      voicePrefs: voicePrefsForCloud,
    }),
    [
      xp,
      streak,
      hearts,
      completedLessons,
      speakingScores,
      explorerMode,
      muted,
      micEnabled,
      youthMode,
      voicePrefsForCloud,
    ]
  );

  const hydrateFromCloudData = useCallback(
    (data) => {
      if (!data || typeof data !== 'object') return;
      if (typeof data.xp === 'number') setXp(data.xp);
      if (typeof data.streak === 'number') setStreak(data.streak);
      if (typeof data.hearts === 'number') setHearts(data.hearts);
      if (Array.isArray(data.completedLessons))
        setCompletedLessons(data.completedLessons);
      if (data.speakingScores && typeof data.speakingScores === 'object')
        setSpeakingScores(data.speakingScores);
      if (typeof data.explorerMode === 'boolean')
        setExplorerMode(data.explorerMode);
      if (typeof data.muted === 'boolean') setMuted(data.muted);
      if (typeof data.micEnabled === 'boolean') setMicEnabled(data.micEnabled);
      if (typeof data.youthMode === 'boolean') setYouthMode(data.youthMode);
      if (data.voicePrefs) voice.hydrateCloudConfig(data.voicePrefs);
    },
    [voice.hydrateCloudConfig]
  );

  useEffect(() => {
    if (!firebaseDb) return;
    const isEmailUser = user && !user.isAnonymous && user.email;
    if (!cloudHandle && !isEmailUser) return;

    const targetRef = cloudHandle
      ? doc(
          firebaseDb,
          'artifacts',
          APP_ID,
          'public',
          'data',
          'tere_handles',
          cloudHandle
        )
      : doc(
          firebaseDb,
          'artifacts',
          APP_ID,
          'users',
          user.uid,
          'profile',
          'progress'
        );

    const unsub = onSnapshot(targetRef, (snap) => {
      if (!snap.exists()) return;
      const raw = snap.data();
      const prog = cloudHandle ? raw.progress : raw;
      if (!prog) return;
      const sig = JSON.stringify(prog);
      if (sig === lastSyncedSigRef.current) return;
      lastSyncedSigRef.current = sig;
      hydrateFromCloudData(prog);
      setSyncState('synced');
    });
    return () => unsub();
  }, [user, cloudHandle, hydrateFromCloudData]);

  useEffect(() => {
    const isEmailUser = user && !user.isAnonymous && user.email;
    if (!cloudHandle && !isEmailUser) return;

    const sig = JSON.stringify(currentProgressPayload);
    if (sig === lastSyncedSigRef.current) return;
    lastSyncedSigRef.current = sig;

    setSyncState('saving');
    const timer = setTimeout(async () => {
      try {
        if (firebaseDb) {
          if (cloudHandle) {
            const ref = doc(
              firebaseDb,
              'artifacts',
              APP_ID,
              'public',
              'data',
              'tere_handles',
              cloudHandle
            );
            await setDoc(
              ref,
              {
                progress: currentProgressPayload,
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          } else if (isEmailUser) {
            const ref = doc(
              firebaseDb,
              'artifacts',
              APP_ID,
              'users',
              user.uid,
              'profile',
              'progress'
            );
            await setDoc(
              ref,
              { ...currentProgressPayload, updatedAt: serverTimestamp() },
              { merge: true }
            );
          }
        } else if (cloudHandle) {
          const localKey = `tere_local_profile_${cloudHandle}`;
          const existing = JSON.parse(
            window.localStorage.getItem(localKey) || '{}'
          );
          window.localStorage.setItem(
            localKey,
            JSON.stringify({ ...existing, progress: currentProgressPayload })
          );
        }
        setSyncState('synced');
      } catch {
        setSyncState('local');
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [currentProgressPayload, cloudHandle, user]);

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

  const handleSignOutAccount = async () => {
    setCloudHandle('');
    setDisplayName('');
    setSyncState('local');
    try {
      window.localStorage.removeItem('tere_cloud_handle');
      window.localStorage.removeItem('tere_display_name');
    } catch {
      // Ignore
    }
    if (firebaseAuth && user && !user.isAnonymous) {
      try {
        await signOut(firebaseAuth);
      } catch {
        /* Ignore */
      }
    }
  };

  const allLessonIds = useMemo(
    () => UNITS.flatMap((u) => u.lessons.map((l) => l.id)),
    []
  );

  const isLessonUnlocked = useCallback(
    (lessonId) => {
      if (explorerMode) return true;
      if (lessonId === 'u1-l1' || lessonId === 'u8-l1') return true;
      if (youthMode && lessonId === 'u7-l1') return true;
      if (youthMode && lessonId === 'u7-l2')
        return completedLessons.includes('u7-l1');
      if (youthMode && lessonId === 'u7-l3')
        return completedLessons.includes('u7-l2');
      const idx = allLessonIds.indexOf(lessonId);
      if (idx <= 0) return true;
      return completedLessons.includes(allLessonIds[idx - 1]);
    },
    [explorerMode, youthMode, allLessonIds, completedLessons]
  );

  const orderedUnits = useMemo(() => {
    let list = [...UNITS];
    if (youthMode) {
      const youthUnit = list.find((u) => u.id === 'u7');
      const rest = list.filter((u) => u.id !== 'u7');
      if (youthUnit) list = [youthUnit, ...rest];
    }
    if (levelFilter === 'A1') {
      return list.filter((u) => u.level === 'A1' || u.level === 'A1+');
    }
    if (levelFilter === 'A2') {
      return list.filter((u) => u.level === 'A2');
    }
    return list;
  }, [youthMode, levelFilter]);

  const triggerConfetti = useCallback(() => {
    setConfettiActive(true);
    setTimeout(() => setConfettiActive(false), 2400);
  }, []);

  const toggleAuroraBoost = useCallback(() => {
    setAuroraMood((prev) => {
      const next = prev === 'super' ? 'balanced' : 'super';
      if (next === 'super') {
        playSound('party', muted);
        triggerConfetti();
        if (!surpriseClaimed) {
          setSurpriseClaimed(true);
          setXp((x) => x + 50);
          setEasterToast(
            '🎉 Hemligt påskägg upplåst! Telliskivi Super-Aurora + 50 Bonus-XP!'
          );
          setTimeout(() => setEasterToast(null), 4000);
        }
      }
      return next;
    });
  }, [muted, surpriseClaimed, triggerConfetti]);

  const handlePaasuTap = () => {
    playSound('tap', muted);
    const nextTaps = paasuTaps + 1;
    if (nextTaps >= 5) {
      setPaasuTaps(0);
      toggleAuroraBoost();
    } else {
      setPaasuTaps(nextTaps);
      if (nextTaps >= 3) {
        setEasterToast(
          `Psst... ${5 - nextTaps} klick kvar på Pääsu för en hemlis! 👀`
        );
        setTimeout(() => setEasterToast(null), 1600);
      }
    }
  };

  const handleLessonComplete = (lessonId, earnedXp) => {
    setXp((prev) => prev + earnedXp);
    setCompletedLessons((prev) =>
      prev.includes(lessonId) ? prev : [...prev, lessonId]
    );
    setActiveLessonInfo(null);
  };

  const isLoggedInPersonal = Boolean(
    cloudHandle || (user && !user.isAnonymous && user.email)
  );
  const accountLabel =
    displayName ||
    cloudHandle ||
    (user && !user.isAnonymous && user.email ? user.email.split('@')[0] : '');

  const fusionGlass = getAuroraGlass(glassIntensity, true, 'fusion');
  const tileGlass = getAuroraGlass(glassIntensity, false, 'smoke');

  const navItems = [
    { id: 'path', label: 'Stigen (A1–A2)', icon: Compass },
    { id: 'cases', label: 'Kasus & Uttal', icon: Layers },
    { id: 'words', label: 'Ordbank', icon: BookOpen },
    { id: 'ai', label: 'Pääsu AI', icon: MessageCircle },
    { id: 'profile', label: 'Profil', icon: User },
  ];

  const paletteItems = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    const items = [
      ...UNITS.map((u) => ({
        id: `unit-${u.id}`,
        title: `Enhet ${u.number} (${u.level}): ${u.title}`,
        tag: u.level,
        action: () => {
          setShowWelcome(false);
          setTab('path');
          setLevelFilter('all');
          const firstLesson = u.lessons[0];
          if (firstLesson)
            setActiveLessonInfo({ unit: u, lesson: firstLesson });
        },
      })),
      {
        id: 'cmd-welcome',
        title: 'Visa Välkomstsidan (Startskärm)',
        tag: 'Start',
        action: () => setShowWelcome(true),
      },
      {
        id: 'cmd-mobile',
        title: 'Installera på mobil & iPad (Hemskärmsguide)',
        tag: 'Mobil',
        action: () => setMobileModalOpen(true),
      },
      {
        id: 'cmd-voice',
        title: 'Öppna Estnisk Röst- & Uttalsstudio (ElevenLabs & AI)',
        tag: 'Röst',
        action: () => setVoiceModalOpen(true),
      },
      {
        id: 'cmd-ai-a2',
        title: 'Prata A2-estniska med Pääsu AI',
        tag: 'AI',
        action: () => {
          setShowWelcome(false);
          setTab('ai');
        },
      },
      {
        id: 'cmd-surprise',
        title: 'Öppna Pääsus Slang- & Vibe-maskin 🎁',
        tag: 'Överraskning',
        action: () => setSurpriseOpen(true),
      },
    ];
    if (!q) return items.slice(0, 7);
    return items
      .filter(
        (it) =>
          it.title.toLowerCase().includes(q) || it.tag.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [paletteQuery]);

  // 1. WELCOME PAGE VIEW
  if (showWelcome && !activeLessonInfo) {
    return (
      <div className="tere-glass-root">
        <style>{TERE_GLASS_STYLES}</style>
        <WelcomeLandingPage
          voice={voice}
          xp={xp}
          completedCount={completedLessons.length}
          totalLessons={allLessonIds.length}
          isLoggedInPersonal={isLoggedInPersonal}
          accountLabel={accountLabel}
          glassIntensity={glassIntensity}
          onEnterApp={() => {
            playSound('tap', muted);
            setShowWelcome(false);
          }}
          onOpenAuth={() => setAuthModalOpen(true)}
          onOpenVoiceStudio={() => setVoiceModalOpen(true)}
          onOpenMobileGuide={() => setMobileModalOpen(true)}
        />
        <VoiceSettingsModal
          isOpen={voiceModalOpen}
          onClose={() => setVoiceModalOpen(false)}
          voice={voice}
          micEnabled={micEnabled}
          onToggleMic={() => setMicEnabled((v) => !v)}
        />
        <AuthAccountModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          user={user}
          cloudHandle={cloudHandle}
          displayName={displayName}
          syncState={syncState}
          currentProgressPayload={currentProgressPayload}
          onPinAccountSignedIn={handlePinAccountSignedIn}
          onSignOutAccount={handleSignOutAccount}
        />
        <MobileInstallModal
          isOpen={mobileModalOpen}
          onClose={() => setMobileModalOpen(false)}
          glassIntensity={glassIntensity}
          hasElevenKey={Boolean(voice.profile.elevenApiKey?.trim())}
        />
      </div>
    );
  }

  // 2. FULLSCREEN LESSON VIEW
  if (activeLessonInfo) {
    return (
      <div className="tere-glass-root">
        <style>{TERE_GLASS_STYLES}</style>
        <LessonView
          lesson={activeLessonInfo.lesson}
          unit={activeLessonInfo.unit}
          hearts={hearts}
          onLoseHeart={() => setHearts((h) => Math.max(0, h - 1))}
          onComplete={handleLessonComplete}
          onExit={() => setActiveLessonInfo(null)}
          muted={muted}
          voice={voice}
          micEnabled={micEnabled}
          micSnoozedUntil={micSnoozedUntil}
          onSnoozeMic={() => setMicSnoozedUntil(Date.now() + 15 * 60 * 1000)}
          youthMode={youthMode}
          glassIntensity={glassIntensity}
        />
      </div>
    );
  }

  // 3. MAIN APP SHELL
  return (
    <div className="tere-glass-root min-h-[100dvh] bg-[#060918] text-slate-100 flex flex-col lg:flex-row overflow-x-hidden relative">
      <style>{TERE_GLASS_STYLES}</style>

      {/* Moving Translucent Aurora + Twilight Background Orbs */}
      <div
        className={`pointer-events-none fixed -top-28 -left-20 w-[30rem] h-[30rem] rounded-full blur-3xl transition-opacity duration-700 ${
          auroraMood === 'twilight'
            ? 'opacity-25'
            : auroraMood === 'super'
            ? 'opacity-100'
            : 'opacity-75'
        } bg-sky-400/30`}
        style={{ animation: 'glassFloatSlow 15s ease-in-out infinite' }}
      />
      <div
        className={`pointer-events-none fixed top-12 right-[-4rem] w-[26rem] h-[26rem] rounded-full blur-3xl transition-opacity duration-700 ${
          auroraMood === 'aurora'
            ? 'opacity-20'
            : auroraMood === 'super'
            ? 'opacity-95'
            : 'opacity-70'
        } bg-amber-400/22`}
        style={{ animation: 'glassFloatReverse 17s ease-in-out infinite' }}
      />
      <div
        className={`pointer-events-none fixed bottom-10 left-1/3 w-[28rem] h-[28rem] rounded-full blur-3xl transition-opacity duration-700 ${
          auroraMood === 'twilight'
            ? 'opacity-25'
            : auroraMood === 'super'
            ? 'opacity-95'
            : 'opacity-65'
        } bg-emerald-400/20`}
        style={{ animation: 'glassFloatSlow 20s ease-in-out infinite' }}
      />
      <div
        className={`pointer-events-none fixed -bottom-24 right-10 w-[26rem] h-[26rem] rounded-full blur-3xl transition-opacity duration-700 ${
          auroraMood === 'super' ? 'opacity-95' : 'opacity-70'
        } bg-indigo-500/28`}
        style={{ animation: 'glassFloatReverse 18s ease-in-out infinite' }}
      />

      {/* DESKTOP & IPAD LANDSCAPE: COLLAPSIBLE SMOKED GLASS RAIL */}
      <aside
        style={fusionGlass}
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-3 lg:left-3 rounded-3xl p-3 justify-between z-20 transition-all duration-300 ${
          railExpanded ? 'w-64' : 'w-[4.75rem]'
        }`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1 pt-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={handlePaasuTap}
                title="Klicka på Pääsu..."
                className="rounded-full transition hover:scale-105 active:scale-95 shrink-0"
              >
                <PaasuMascot
                  className="w-10 h-10"
                  mood={youthMode || auroraMood === 'super' ? 'cool' : 'happy'}
                />
              </button>
              {railExpanded && (
                <div className="truncate">
                  <div className="text-lg font-semibold tracking-tight text-white leading-none glass-crisp">
                    Tere!
                  </div>
                  <div className="text-[11px] text-sky-200 mt-1">
                    SVENSKA → ESTNISKA A1–A2
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                playSound('tap', muted);
                setRailExpanded((v) => !v);
              }}
              className="glass-btn p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 shrink-0"
              title="Fäll ihop / veckla ut sidopanel"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playSound('tap', muted);
              setPaletteOpen(true);
            }}
            className="glass-btn w-full p-2.5 rounded-2xl bg-gradient-to-r from-sky-500/25 to-amber-500/20 hover:from-sky-500/35 hover:to-amber-500/30 border border-white/25 text-amber-100 flex items-center justify-between text-xs font-medium"
            title="Snabbhopp (⌘K)"
          >
            <span className="flex items-center gap-2">
              <Search className="w-4 h-4 shrink-0 text-sky-200" />
              {railExpanded && <span>Snabbhopp...</span>}
            </span>
            {railExpanded && (
              <span className="px-1.5 py-0.5 rounded bg-black/40 text-[10px]">
                ⌘K
              </span>
            )}
          </button>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playSound('tap', muted);
                    setTab(item.id);
                  }}
                  className={`glass-btn w-full px-3 py-2.5 rounded-2xl flex items-center gap-3 text-xs font-medium ${
                    active
                      ? 'bg-gradient-to-r from-sky-400/35 via-cyan-400/25 to-amber-400/25 border border-white/40 text-white shadow-[0_6px_18px_rgba(56,189,248,0.25)]'
                      : 'text-slate-200 hover:bg-white/12'
                  }`}
                  title={item.label}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-amber-200' : 'text-sky-200'
                    }`}
                  />
                  {railExpanded && (
                    <span className="truncate">{item.label}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-3 border-t border-white/15">
          <button
            type="button"
            onClick={() => setMobileModalOpen(true)}
            className="glass-btn w-full p-2.5 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-300/35 text-sky-100 flex items-center justify-between text-xs font-medium"
            title="Installera på mobil & iPad"
          >
            <span className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 shrink-0 text-sky-300" />
              {railExpanded && <span>Mobil & iPad</span>}
            </span>
            {railExpanded && (
              <span className="text-[11px] text-sky-200">App</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSurpriseOpen(true)}
            className="glass-btn w-full p-2.5 rounded-2xl bg-gradient-to-r from-fuchsia-500/35 via-violet-500/30 to-sky-500/35 border border-white/25 text-white flex items-center justify-between text-xs font-medium"
            title="Hemlig överraskning!"
          >
            <span className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-amber-200 shrink-0" />
              {railExpanded && <span>Vibe-maskin</span>}
            </span>
            {railExpanded && (
              <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-white/15">
                🎁
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowWelcome(true)}
            className="glass-btn w-full p-2.5 rounded-2xl bg-white/8 hover:bg-white/15 border border-white/15 text-slate-200 flex items-center justify-between text-xs font-medium"
            title="Visa välkomstsidan"
          >
            <span className="flex items-center gap-2">
              <Home className="w-4 h-4 shrink-0 text-amber-200" />
              {railExpanded && <span>Välkomstsida</span>}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="glass-btn w-full p-2.5 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/20 text-xs font-medium text-white flex items-center justify-between"
            title="Konto & Molnsynk"
          >
            <span className="flex items-center gap-2 truncate">
              {isLoggedInPersonal ? (
                <Cloud className="w-4 h-4 text-emerald-300 shrink-0" />
              ) : (
                <LogIn className="w-4 h-4 text-sky-300 shrink-0" />
              )}
              {railExpanded && (
                <span className="truncate">
                  {isLoggedInPersonal ? accountLabel : 'Logga in'}
                </span>
              )}
            </span>
            {railExpanded && (
              <span className="text-[11px] text-emerald-300">
                {isLoggedInPersonal ? 'Synkad' : 'Spara'}
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA + TOP EXPANDABLE DYNAMIC PILL */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
          railExpanded ? 'lg:pl-[17.5rem]' : 'lg:pl-[6.25rem]'
        } pb-24 lg:pb-10`}
      >
        <header className="sticky top-0 z-20 px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
          <div
            style={fusionGlass}
            className="max-w-4xl mx-auto rounded-3xl px-3.5 sm:px-5 py-2.5 transition-all duration-300"
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  playSound('tap', muted);
                  setPillExpanded((v) => !v);
                }}
                className="glass-btn flex items-center gap-2.5 text-left px-2 py-1 rounded-2xl touch-manipulation"
              >
                <span className="lg:hidden">
                  <PaasuMascot
                    className="w-8 h-8"
                    mood={youthMode ? 'cool' : 'happy'}
                  />
                </span>
                <div>
                  <div className="text-sm font-semibold text-white flex items-center gap-1.5 glass-crisp">
                    <span>Tere! A1–A2</span>
                    <ChevronDown
                      className={`w-4 h-4 text-amber-200 transition-transform duration-300 ${
                        pillExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                  <div className="text-[11px] text-sky-200 hidden sm:block">
                    Tryck för röstlås, glaseffekt & ljusläge
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setMobileModalOpen(true)}
                  className="glass-btn px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium text-sky-100 inline-flex items-center gap-1 touch-manipulation"
                  title="Installera på mobil & iPad"
                >
                  <Smartphone className="w-3.5 h-3.5 text-sky-300" />
                  <span className="hidden md:inline">Mobil</span>
                </button>

                <button
                  type="button"
                  onClick={() => setVoiceModalOpen(true)}
                  className={`glass-btn px-2.5 sm:px-3 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 touch-manipulation ${
                    voice.profile.approved
                      ? 'bg-emerald-500/25 border-emerald-300/50 text-emerald-100'
                      : 'bg-sky-500/25 border-sky-300/45 text-sky-100'
                  }`}
                  title="Estnisk röst & uttal"
                >
                  {voice.profile.approved ? (
                    <Lock className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden md:inline">
                    {voice.profile.approved ? 'Röst låst' : 'Estnisk röst'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  className="glass-btn px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium text-amber-100 inline-flex items-center gap-1 touch-manipulation"
                  title="Snabbhopp (⌘K)"
                >
                  <Command className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">⌘K</span>
                </button>

                <span className="px-2.5 py-1.5 rounded-full bg-orange-500/22 border border-orange-300/40 text-orange-100 text-xs font-medium inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" /> {streak}
                </span>

                <span className="px-2.5 py-1.5 rounded-full bg-amber-400/22 border border-amber-300/40 text-amber-100 text-xs font-medium inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />{' '}
                  {xp}
                </span>

                <span className="px-2.5 py-1.5 rounded-full bg-rose-500/22 border border-rose-300/40 text-rose-100 text-xs font-medium inline-flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 fill-current" /> {hearts}
                </span>

                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="lg:hidden glass-btn px-2.5 py-1.5 rounded-full bg-white/12 border border-white/20 text-xs font-medium text-white inline-flex items-center gap-1 touch-manipulation"
                >
                  {isLoggedInPersonal ? (
                    <Cloud className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <LogIn className="w-3.5 h-3.5 text-sky-300" />
                  )}
                </button>
              </div>
            </div>

            {pillExpanded && (
              <div className="mt-3.5 pt-3.5 border-t border-white/15 grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPillExpanded(false);
                    setVoiceModalOpen(true);
                  }}
                  style={tileGlass}
                  className="glass-btn p-3 rounded-2xl text-left"
                >
                  <div className="text-xs font-medium text-sky-200 flex items-center gap-1.5">
                    {voice.profile.approved ? (
                      <ShieldCheck className="w-4 h-4 text-emerald-300" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                    <span>
                      {voice.profile.approved
                        ? 'Uttal godkänt & låst'
                        : 'Konfigurera estnisk röst'}
                    </span>
                  </div>
                  <div className="text-xs text-white mt-1 truncate">
                    {voice.activeLabel}
                  </div>
                </button>

                <div style={tileGlass} className="p-3 rounded-2xl">
                  <div className="text-xs font-medium text-amber-200 mb-1.5">
                    Ljusstämning i glaset
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[
                      { id: 'balanced', label: 'Balans' },
                      { id: 'aurora', label: 'Norrsken' },
                      { id: 'twilight', label: 'Skymning' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          playSound('tap', muted);
                          setAuroraMood(m.id);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                          auroraMood === m.id
                            ? 'bg-white text-slate-950'
                            : 'bg-white/10 text-slate-200 hover:bg-white/20'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  style={tileGlass}
                  className="p-3 rounded-2xl flex flex-col justify-center gap-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-sky-200 flex items-center gap-1">
                      <Sliders className="w-3.5 h-3.5" /> Glas-frosteffekt
                    </span>
                    <span className="text-white font-medium">
                      {glassIntensity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="100"
                    value={glassIntensity}
                    onChange={(e) => setGlassIntensity(Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>
        </header>

        {voice.errorMsg && (
          <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 pt-2">
            <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-300/40 text-xs text-amber-100 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-300" />
                {voice.errorMsg}
              </span>
              <button
                type="button"
                onClick={voice.clearError}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {easterToast && (
          <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 pt-2">
            <div className="p-3 rounded-2xl bg-gradient-to-r from-fuchsia-500/40 to-sky-500/40 border border-white/30 text-white text-xs sm:text-sm font-medium text-center shadow-lg">
              {easterToast}
            </div>
          </div>
        )}

        {/* MAIN VIEWPORT CONTENT */}
        <main className="max-w-4xl w-full mx-auto px-3 sm:px-6 pt-3 flex-1">
          {tab === 'path' && (
            <div className="space-y-6">
              <div
                style={fusionGlass}
                className="rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium px-3 py-1 rounded-full bg-sky-500/25 border border-sky-300/40 text-sky-100">
                      🇪🇪 12 enheter • 36 lektioner (A1 → A2)
                    </span>
                    {youthMode && (
                      <span className="text-xs font-medium px-3 py-1 rounded-full bg-fuchsia-500/25 border border-fuchsia-300/40 text-fuchsia-100">
                        🔥 Tallinn Ungdomsläge
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-semibold text-white glass-crisp">
                    {youthMode
                      ? isLoggedInPersonal
                        ? `Tsau ${accountLabel}, mis toimub?`
                        : 'Tsau sõps! Mis toimub?'
                      : isLoggedInPersonal
                      ? `Tere, ${accountLabel}!`
                      : 'Tere tulemast!'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-200 max-w-xl leading-relaxed">
                    {completedLessons.length} av {allLessonIds.length} lektioner
                    klara. Komplett A1–A2-kurs med ElevenLabs/AI-uttal,
                    mikrofonövningar, Kasuslabb & Pääsu AI!
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setYouthMode((v) => !v)}
                    className="glass-btn px-3.5 py-2.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/25 text-white font-medium text-xs touch-manipulation"
                  >
                    {youthMode ? '🔥 Ungdomsläge: PÅ' : '📚 Klassisk ordning'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSurpriseOpen(true)}
                    className="glass-btn glass-btn-auto-sheen px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 text-slate-950 font-medium text-xs inline-flex items-center gap-1.5 shadow-lg touch-manipulation"
                  >
                    <Gift className="w-4 h-4" /> Vibe-maskin
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {[
                    { id: 'all', label: `Alla enheter (${UNITS.length})` },
                    { id: 'A1', label: 'A1–A1+ Grund & Slang (1–7)' },
                    { id: 'A2', label: 'A2 Fortsättning (8–12)' },
                  ].map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => {
                        playSound('tap', muted);
                        setLevelFilter(lvl.id);
                      }}
                      className={`glass-btn px-3.5 py-2 rounded-2xl border text-xs font-medium touch-manipulation ${
                        levelFilter === lvl.id
                          ? 'bg-white text-slate-950 border-white shadow-md'
                          : 'bg-white/8 hover:bg-white/16 border-white/20 text-slate-200'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setExplorerMode((v) => !v)}
                  className={`glass-btn px-3.5 py-2 rounded-2xl border text-xs font-medium touch-manipulation ${
                    explorerMode
                      ? 'bg-emerald-500/25 border-emerald-300/50 text-emerald-100'
                      : 'bg-white/8 border-white/18 text-slate-300 hover:bg-white/15'
                  }`}
                >
                  {explorerMode
                    ? '🔓 Utforskarläge: Alla upplåsta'
                    : '🔒 Lås upp alla enheter'}
                </button>
              </div>

              <div className="space-y-6">
                {orderedUnits.map((unit) => {
                  const doneInUnit = unit.lessons.filter((l) =>
                    completedLessons.includes(l.id)
                  ).length;
                  return (
                    <section
                      key={unit.id}
                      style={fusionGlass}
                      className="rounded-3xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="text-xs font-medium px-2.5 py-0.5 rounded-full border"
                              style={{
                                borderColor: `${unit.accent}66`,
                                backgroundColor: `${unit.accent}22`,
                                color: '#F8FAFC',
                              }}
                            >
                              {unit.level} • Enhet {unit.number}
                            </span>
                            <span className="text-xs text-slate-300">
                              {doneInUnit} / {unit.lessons.length} lektioner
                              klara
                            </span>
                          </div>
                          <h2 className="text-lg sm:text-xl font-semibold text-white glass-crisp">
                            {unit.title}
                          </h2>
                          <p className="text-xs sm:text-sm text-slate-300">
                            {unit.subtitle}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            playSound('tap', muted);
                            setGuideUnit(unit);
                          }}
                          className="glass-btn px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/25 text-xs font-medium text-sky-200 inline-flex items-center gap-1.5 touch-manipulation"
                        >
                          <HelpCircle className="w-4 h-4" /> Grammatikguide
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {unit.lessons.map((lesson, lIdx) => {
                          const isCompleted = completedLessons.includes(
                            lesson.id
                          );
                          const unlocked = isLessonUnlocked(lesson.id);

                          return (
                            <button
                              key={lesson.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() => {
                                playSound('tap', muted);
                                setActiveLessonInfo({ unit, lesson });
                              }}
                              style={tileGlass}
                              className={`glass-btn p-4 rounded-2xl text-left flex flex-col justify-between gap-3 touch-manipulation ${
                                !unlocked
                                  ? 'opacity-45 cursor-not-allowed'
                                  : isCompleted
                                  ? 'ring-1 ring-emerald-400/50'
                                  : 'hover:ring-1 hover:ring-sky-300/60'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-semibold ${
                                    isCompleted
                                      ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-300/50'
                                      : unlocked
                                      ? 'bg-sky-500/30 text-sky-100 border border-sky-300/45'
                                      : 'bg-white/10 text-slate-400'
                                  }`}
                                >
                                  {isCompleted ? (
                                    <Check className="w-4 h-4" />
                                  ) : unlocked ? (
                                    lIdx + 1
                                  ) : (
                                    <Lock className="w-3.5 h-3.5" />
                                  )}
                                </span>

                                <span className="text-xs font-medium text-amber-200">
                                  +{lesson.xp} XP
                                </span>
                              </div>

                              <div>
                                <div className="text-sm font-semibold text-white leading-snug">
                                  {lesson.title}
                                </div>
                                <div className="text-xs text-slate-300 mt-1 flex items-center justify-between">
                                  <span>
                                    {lesson.exercises.length} övningar
                                  </span>
                                  {unlocked && (
                                    <span className="text-sky-300 inline-flex items-center gap-0.5">
                                      {isCompleted ? 'Repetera' : 'Starta'}{' '}
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'cases' && (
            <CaseLabView
              voice={voice}
              speakingScores={speakingScores}
              onSaveSpeakingScore={(id, sc) => {
                setSpeakingScores((prev) => ({
                  ...prev,
                  [id]: Math.max(prev[id] || 0, sc),
                }));
              }}
              glassIntensity={glassIntensity}
            />
          )}

          {tab === 'words' && (
            <WordbankView
              voice={voice}
              muted={muted}
              glassIntensity={glassIntensity}
            />
          )}

          {tab === 'ai' && (
            <PaasuAIView
              voice={voice}
              youthMode={youthMode}
              glassIntensity={glassIntensity}
            />
          )}

          {tab === 'profile' && (
            <div className="space-y-5">
              <div
                style={fusionGlass}
                className="rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <PaasuMascot
                    className="w-14 h-14"
                    mood={youthMode ? 'cool' : 'happy'}
                  />
                  <div>
                    <h1 className="text-xl sm:text-2xl font-semibold text-white">
                      {isLoggedInPersonal ? accountLabel : 'Gästprofil'}
                    </h1>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {xp} XP • {completedLessons.length} av{' '}
                      {allLessonIds.length} lektioner • Nivå{' '}
                      {completedLessons.length >= 21 ? 'A2' : 'A1–A2'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMobileModalOpen(true)}
                    className="glass-btn px-4 py-2.5 rounded-2xl bg-white/12 border border-white/25 text-white font-medium text-xs"
                  >
                    📱 Installera på mobil/iPad
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="glass-btn px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-medium text-xs"
                  >
                    {isLoggedInPersonal
                      ? 'Hantera molnkonto'
                      : 'Logga in / Spara framsteg'}
                  </button>
                </div>
              </div>

              <div
                style={fusionGlass}
                className="rounded-3xl divide-y divide-white/15"
              >
                <div className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-sm text-white">
                      Estnisk AI-röst & ElevenLabs
                    </div>
                    <div className="text-xs text-slate-300">
                      Aktiv: {voice.activeLabel} (
                      {voice.profile.approved
                        ? 'Godkänd & låst ✓'
                        : 'Ej låst ännu'}
                      )
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVoiceModalOpen(true)}
                    className="glass-btn px-4 py-2 rounded-xl bg-sky-500/25 border border-sky-300/45 text-xs font-medium text-white"
                  >
                    Öppna Röststudio
                  </button>
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-sm text-white">
                      Visa Välkomstsidan
                    </div>
                    <div className="text-xs text-slate-300">
                      Öppna startsidan med live-test & översikt över kursen
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowWelcome(true)}
                    className="glass-btn px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-xs font-medium text-white"
                  >
                    Öppna startsidan
                  </button>
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-sm text-white">
                      Ungdomsläge (Estnisk slang & Telliskivi-vibe)
                    </div>
                    <div className="text-xs text-slate-300">
                      Lyfter upp Enhet 7 (Slang), gatutalspråk i Pääsu AI &
                      ungdomlig feedback
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setYouthMode((v) => !v)}
                    className={`glass-btn px-4 py-2 rounded-xl text-xs font-medium border ${
                      youthMode
                        ? 'bg-fuchsia-500/25 border-fuchsia-300/45 text-fuchsia-100'
                        : 'bg-white/10 border-white/20 text-slate-200'
                    }`}
                  >
                    {youthMode ? 'På 🔥' : 'Av'}
                  </button>
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-sm text-white">
                      Utforskarläge (lås upp alla 12 enheter)
                    </div>
                    <div className="text-xs text-slate-300">
                      Hoppa fritt mellan alla 36 lektioner från A1 till A2
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExplorerMode((v) => !v)}
                    className={`glass-btn px-4 py-2 rounded-xl text-xs font-medium border ${
                      explorerMode
                        ? 'bg-emerald-500/25 border-emerald-300/45 text-emerald-100'
                        : 'bg-white/10 border-white/20 text-slate-200'
                    }`}
                  >
                    {explorerMode ? 'På' : 'Av'}
                  </button>
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-sm text-white">
                      Ljudeffekter & Klickljud
                    </div>
                    <div className="text-xs text-slate-300">
                      Subtila glasljud vid knapptryck och avklarade lektioner
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMuted((v) => !v)}
                    className="glass-btn px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-xs font-medium text-white"
                  >
                    {muted ? 'Avstängt' : 'På'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MOBILE & IPAD PORTRAIT: FLOATING LIQUID GLASS DOCK + '+' QUICK MENU */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 flex flex-col items-center pointer-events-none">
        {quickDockOpen && (
          <div
            style={fusionGlass}
            className="pointer-events-auto mb-2.5 p-2 rounded-3xl flex flex-wrap items-center justify-center gap-1.5 max-w-md"
          >
            <button
              type="button"
              onClick={() => {
                setTab('cases');
                setQuickDockOpen(false);
              }}
              className="glass-btn px-3 py-2 rounded-2xl bg-white/12 text-xs font-medium text-white"
            >
              🎙️ Uttalsstudio
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileModalOpen(true);
                setQuickDockOpen(false);
              }}
              className="glass-btn px-3 py-2 rounded-2xl bg-white/12 text-xs font-medium text-white"
            >
              📱 Installera app
            </button>
            <button
              type="button"
              onClick={() => {
                setSurpriseOpen(true);
                setQuickDockOpen(false);
              }}
              className="glass-btn px-3 py-2 rounded-2xl bg-white/12 text-xs font-medium text-white"
            >
              🎁 Vibe-maskin
            </button>
            <button
              type="button"
              onClick={() => {
                setShowWelcome(true);
                setQuickDockOpen(false);
              }}
              className="glass-btn px-3 py-2 rounded-2xl bg-white/12 text-xs font-medium text-white"
            >
              🏠 Startsidan
            </button>
          </div>
        )}

        <nav
          style={fusionGlass}
          className="pointer-events-auto rounded-full p-1.5 flex items-center gap-1 shadow-2xl"
        >
          {navItems.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playSound('tap', muted);
                  setTab(item.id);
                }}
                className={`glass-btn px-3 py-2 rounded-full flex items-center gap-1.5 text-xs font-medium touch-manipulation ${
                  active
                    ? 'bg-white text-slate-950'
                    : 'text-slate-100 hover:bg-white/15'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              playSound('tap', muted);
              setQuickDockOpen((v) => !v);
            }}
            className="glass-btn w-11 h-11 rounded-full bg-gradient-to-tr from-sky-400 via-cyan-300 to-amber-300 text-slate-950 flex items-center justify-center shadow-[0_0_22px_rgba(56,189,248,0.55)] border border-white/80 touch-manipulation"
            title="Snabbmeny"
          >
            <Plus
              className={`w-5 h-5 transition-transform duration-300 ${
                quickDockOpen ? 'rotate-45' : ''
              }`}
            />
          </button>

          {navItems.slice(2, 4).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playSound('tap', muted);
                  setTab(item.id);
                }}
                className={`glass-btn px-3 py-2 rounded-full flex items-center gap-1.5 text-xs font-medium touch-manipulation ${
                  active
                    ? 'bg-white text-slate-950'
                    : 'text-slate-100 hover:bg-white/15'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              playSound('tap', muted);
              setTab('profile');
            }}
            className={`glass-btn px-3 py-2 rounded-full flex items-center gap-1.5 text-xs font-medium touch-manipulation ${
              tab === 'profile'
                ? 'bg-white text-slate-950'
                : 'text-slate-100 hover:bg-white/15'
            }`}
          >
            <User className="w-4 h-4" />
          </button>
        </nav>
      </div>

      {/* GRAMMAR GUIDE MODAL */}
      {guideUnit && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setGuideUnit(null)}
        >
          <div
            style={getAuroraGlass(88, true, 'smoke')}
            className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 text-white space-y-4 max-h-[88dvh] overflow-y-auto pb-[max(1.5rem,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-sky-300">
                  {guideUnit.level} • Enhet {guideUnit.number}
                </span>
                <h2 className="text-xl font-semibold text-white mt-0.5">
                  {guideUnit.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGuideUnit(null)}
                className="glass-btn p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">
              {guideUnit.guide.summary}
            </p>

            <div className="space-y-2.5">
              {guideUnit.guide.rules.map((r, i) => (
                <div
                  key={i}
                  style={tileGlass}
                  className="p-3.5 rounded-2xl space-y-1"
                >
                  <div className="text-sm font-semibold text-amber-200">
                    {r.title}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {r.text}
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setGuideUnit(null)}
              className="glass-btn w-full py-3 rounded-2xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-medium text-sm"
            >
              Förstått! Tillbaka till enheten
            </button>
          </div>
        </div>
      )}

      {/* ⌘K GLASS COMMAND PALETTE */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            style={getAuroraGlass(90, true, 'smoke')}
            className="w-full max-w-lg rounded-3xl p-4 space-y-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/20">
              <Search className="w-4 h-4 text-amber-300" />
              <input
                type="text"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Sök enhet (A1/A2), röststudio eller AI-coach..."
                className="bg-transparent text-base sm:text-sm text-white placeholder:text-slate-400 outline-none flex-1"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 max-h-[320px] overflow-y-auto">
              {paletteItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playSound('tap', muted);
                    item.action();
                    setPaletteOpen(false);
                    setPaletteQuery('');
                  }}
                  className="glass-btn w-full p-3 rounded-2xl bg-white/8 hover:bg-white/18 border border-white/15 flex items-center justify-between text-left"
                >
                  <span className="text-xs sm:text-sm font-medium text-white">
                    {item.title}
                  </span>
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-sky-500/25 text-sky-200 shrink-0">
                    {item.tag}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <VoiceSettingsModal
        isOpen={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        voice={voice}
        micEnabled={micEnabled}
        onToggleMic={() => setMicEnabled((v) => !v)}
      />

      <AuthAccountModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        cloudHandle={cloudHandle}
        displayName={displayName}
        syncState={syncState}
        currentProgressPayload={currentProgressPayload}
        onPinAccountSignedIn={handlePinAccountSignedIn}
        onSignOutAccount={handleSignOutAccount}
      />

      <MobileInstallModal
        isOpen={mobileModalOpen}
        onClose={() => setMobileModalOpen(false)}
        glassIntensity={glassIntensity}
        hasElevenKey={Boolean(voice.profile.elevenApiKey?.trim())}
      />

      <SurpriseVibeModal
        isOpen={surpriseOpen}
        onClose={() => setSurpriseOpen(false)}
        voice={voice}
        muted={muted}
        auroraBoost={auroraMood === 'super'}
        onToggleAuroraBoost={toggleAuroraBoost}
        onRewardXp={(amt) => setXp((prev) => prev + amt)}
        surpriseClaimed={surpriseClaimed}
        onTriggerConfetti={triggerConfetti}
      />

      <ConfettiOverlay active={confettiActive} />
    </div>
  );
}
