// @ts-nocheck
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Sparkles, Compass, Layers, BookOpen, MessageCircle,
  Mic, Flame, Star, Heart, Volume2, Search, Plus, X,
  ChevronDown, PanelLeft, Command, Check,
  Cloud, Zap, Play, Sliders, ArrowRight, RotateCcw,
  Award, Square, Lock, Unlock, Loader2, ShieldCheck,
  AlertCircle, Key, HelpCircle, CheckCircle2, XCircle,
  User, LogIn, LogOut, Mail, UserPlus,
  Gift, Shuffle, Moon, Sun, RefreshCw, ChevronRight,
  Smartphone, Share, Home, Globe
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';

// ============================================================================
// 1. FIREBASE & CLOUD HELPERS
// ============================================================================

const APP_ID = typeof __app_id !== 'undefined' ? __app_id : 'tere-estonian-app';
const ALLOWED_EMELIE_EMAILS = ['emelie@aaspere.se', 'emelie@aaspere.com'];

function isAuthorizedEmelie(email) {
  return ALLOWED_EMELIE_EMAILS.includes(String(email || '').trim().toLowerCase());
}

let firebaseAuth = null;
let firebaseDb = null;

try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    const parsedConfig = typeof __firebase_config === 'string'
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
        .map(b => b.toString(16).padStart(2, '0'))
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
      background: `linear-gradient(145deg, rgba(14, 20, 40, ${alpha}) 0%, rgba(8, 12, 26, ${(Number(alpha) + 0.08).toFixed(2)}) 100%)`,
      backdropFilter: `blur(${blurPx}px) saturate(185%)`,
      WebkitBackdropFilter: `blur(${blurPx}px) saturate(185%)`,
      border: '1px solid rgba(255, 255, 255, 0.2)',
      boxShadow: elevated
        ? '0 24px 54px -12px rgba(0, 0, 0, 0.65), inset 0 1px 1px rgba(255, 255, 255, 0.24)'
        : '0 10px 26px -8px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.16)'
    };
  }
  const alpha = (0.56 + (intensity / 100) * 0.24).toFixed(2);
  return {
    background: `linear-gradient(135deg, rgba(13, 23, 50, ${alpha}) 0%, rgba(19, 18, 44, ${(Number(alpha) + 0.06).toFixed(2)}) 52%, rgba(9, 14, 32, ${(Number(alpha) + 0.1).toFixed(2)}) 100%)`,
    backdropFilter: `blur(${blurPx}px) saturate(195%)`,
    WebkitBackdropFilter: `blur(${blurPx}px) saturate(195%)`,
    border: '1px solid rgba(255, 255, 255, 0.22)',
    boxShadow: elevated
      ? '0 22px 52px -12px rgba(2, 6, 23, 0.6), inset 0 1px 1px rgba(255, 255, 255, 0.28)'
      : '0 10px 24px -8px rgba(2, 6, 23, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.18)'
  };
}

function PaasuMascot({ className = 'w-12 h-12', mood = 'happy' }) {
  return (
    <svg viewBox="0 0 80 80" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="paasuBodyGrad" x1="12" y1="10" x2="68" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="55%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="36" fill="url(#paasuBodyGrad)" stroke="rgba(255,255,255,0.35)" strokeWidth="2.5" />
      <path d="M18 54 L10 68 L26 60 Z" fill="#0F172A" />
      <path d="M62 54 L70 68 L54 60 Z" fill="#0F172A" />
      <ellipse cx="40" cy="52" rx="18" ry="15" fill="#F8FAFC" />
      <path d="M27 37 Q40 47 53 37 Q48 49 40 49 Q32 49 27 37 Z" fill="#E11D48" />
      {mood === 'cool' ? (
        <g>
          <rect x="22" y="25" width="15" height="9" rx="3" fill="#090D16" stroke="#38BDF8" strokeWidth="1.5" />
          <rect x="43" y="25" width="15" height="9" rx="3" fill="#090D16" stroke="#FBBF24" strokeWidth="1.5" />
          <line x1="37" y1="28" x2="43" y2="28" stroke="#E2E8F0" strokeWidth="2" />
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
      {mood === 'celebrate' && (
        <circle cx="63" cy="18" r="4" fill="#FBBF24" />
      )}
    </svg>
  );
}

// ============================================================================
// 4. NATURAL ESTONIAN AI VOICE ENGINE + ORTHOEPY LEXICON + BROWSER FALLBACK
// ============================================================================

const VOICE_LOCK_STORAGE_KEY = 'tere_approved_estonian_voice_v4';

const ESTONIAN_ORTHOEPY_LEXICON = {
  tere: { pron: 'TE-re', ipa: 'ˈte.re', note: 'Kort e, betoning på första stavelsen' },
  hommikust: { pron: 'HOM-mi-kust', ipa: 'ˈhom.mi.kust', note: 'Tydligt dubbelt m' },
  õhtust: { pron: 'ÅH-tust', ipa: 'ˈɤh.tust', note: 'Orundat mörkt õ i början' },
  head: { pron: 'HE-ad', ipa: 'ˈhe.ɑd', note: 'Två tydliga vokaler e-a' },
  aega: { pron: 'AE-ga', ipa: 'ˈɑe.ɡɑ', note: 'Diftong a-e' },
  ööd: { pron: 'ÖÖD', ipa: 'ˈøːd', note: 'Långt rundat ö' },
  tänan: { pron: 'TÄ-nan', ipa: 'ˈtæ.nɑn', note: 'Tydligt ä i första stavelsen' },
  aitäh: { pron: 'aj-TÄH', ipa: 'ɑiˈtæh', note: 'Ett av få estniska ord med betoning på andra stavelsen' },
  palun: { pron: 'PA-lun', ipa: 'ˈpɑ.lun', note: 'Kort a och kort u' },
  kuidas: { pron: 'KUI-das', ipa: 'ˈkui.dɑs', note: 'Diftong u-i' },
  läheb: { pron: 'LÄ-heb', ipa: 'ˈlæ.heb', note: 'Tydligt h mellan vokalerna' },
  hästi: { pron: 'HÄS-ti', ipa: 'ˈhæs.ti', note: 'Kort ä och tydligt s-t' },
  kohv: { pron: 'KÅHV', ipa: 'ˈkohv', note: 'Kort o + tydligt h och v på slutet' },
  kohvi: { pron: 'KÅH-vi', ipa: 'ˈkoh.vi', note: 'Partitiv/genitiv av kohv' },
  piim: { pron: 'PIIM', ipa: 'ˈpiːm', note: 'Långt i' },
  piimaga: { pron: 'PII-ma-ga', ipa: 'ˈpiː.mɑ.ɡɑ', note: 'Långt i + mjukt g' },
  vesi: { pron: 'VE-si', ipa: 'ˈve.si', note: 'Kort e och kort i' },
  vett: { pron: 'VETT', ipa: 'ˈvetː', note: 'Långt t på slutet' },
  tee: { pron: 'TEE', ipa: 'ˈteː', note: 'Långt e' },
  teed: { pron: 'TEED', ipa: 'ˈteːd', note: 'Långt e + d' },
  kaneelisai: { pron: 'ka-NEE-li-saj', ipa: 'kɑˈneː.li.sɑi', note: 'Långt e, avslutas med diftong aj' },
  kaneelisaia: { pron: 'ka-NEE-li-saj-a', ipa: 'kɑˈneː.li.sɑi.ɑ', note: 'Partitiv av kaneelisai' },
  üks: { pron: 'YKS', ipa: 'ˈyks', note: 'Ü uttalas exakt som svenskt y' },
  kaks
