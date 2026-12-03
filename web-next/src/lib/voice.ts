/* TE ESCUCHO · Sam — Motor de voz, sonido y vibración
   Orden de preferencia:
   1. Android (Cordova): plugins nativos  cordova-plugin-tts  (window.TTS)
      y  cordova-plugin-speech-recognition  (window.plugins.speechRecognition).
      Hablan y escuchan sin que el usuario toque la pantalla.
   2. Navegador / PWA: Web Speech API. Algunos navegadores bloquean la voz hasta
      el primer toque: en ese caso se avisa con onBlocked para pedir UN toque. */

interface SRResultItem { transcript: string }
interface SRResult extends ArrayLike<SRResultItem> { isFinal: boolean }
interface SREvent { resultIndex: number; results: ArrayLike<SRResult> }
interface SRErrorEvent { error: string }
interface SpeechRecognitionLike {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: SRErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort?: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

/* Plugins nativos de Cordova (tipado mínimo) */
interface NativeTTS {
  speak: (opts: { text: string; locale?: string; rate?: number }, ok?: () => void, fail?: (e: unknown) => void) => unknown;
  stop?: () => unknown;
}
interface NativeSR {
  startListening: (ok: (m: string[]) => void, fail: (e: unknown) => void, opts: Record<string, unknown>) => void;
  stopListening?: (ok?: () => void, fail?: () => void) => void;
  hasPermission?: (ok: (has: boolean) => void, fail?: (e: unknown) => void) => void;
  requestPermission?: (ok: () => void, fail?: (e: unknown) => void) => void;
}
type AnyWin = Window & {
  TTS?: NativeTTS; cordova?: unknown;
  plugins?: { speechRecognition?: NativeSR };
  SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown;
};
const win = (): AnyWin | null => (typeof window === "undefined" ? null : (window as AnyWin));
const nativeTTS = () => win()?.TTS ?? null;
const nativeSR = () => win()?.plugins?.speechRecognition ?? null;

export const isCordova = () => Boolean(win()?.cordova);

/** Espera a que Cordova cargue sus plugins (en navegador resuelve al instante). */
export function whenDeviceReady(): Promise<void> {
  return new Promise((ok) => {
    if (!isCordova()) return ok();
    let done = false;
    const fin = () => { if (!done) { done = true; ok(); } };
    document.addEventListener("deviceready", fin, { once: true });
    setTimeout(fin, 6000); // por si el evento ya ocurrió
  });
}

/** Chrome carga las voces en segundo plano: espera un momento para elegir una en español. */
export function voicesReady(): Promise<void> {
  return new Promise((ok) => {
    const w = win();
    if (!w || !("speechSynthesis" in w) || nativeTTS() || w.speechSynthesis.getVoices().length) return ok();
    const t = setTimeout(ok, 1200);
    w.speechSynthesis.addEventListener?.("voiceschanged", () => { clearTimeout(t); ok(); }, { once: true });
  });
}

export type OrbState ="idle" | "listening" | "thinking" | "speaking" | "alert";

export interface VoiceSettings {
  voiceGender: "femenina" | "masculina";
  rate: number; // 0.6 - 1.6
  volume: number; // 0 - 1
  lang: string;
  soundOn: boolean;
  soundVolume: number; // 0 - 1
  vibration: boolean;
  continuous: boolean;
  repeat: boolean;
}

export const defaultVoice: VoiceSettings = {
  voiceGender: "femenina",
  rate: 1,
  volume: 1,
  lang: "es-ES",
  soundOn: true,
  soundVolume: 0.7,
  vibration: true,
  continuous: true,
  repeat: false,
};

/* ---------- Síntesis de voz (el asistente habla) ---------- */
let keepAliveId: number | null = null;

export function pickVoice(gender: "femenina" | "masculina", lang: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const exact = voices.filter((v) => v.lang?.toLowerCase().replace("_", "-") === lang.toLowerCase());
  const es = voices.filter((v) => v.lang?.toLowerCase().startsWith(lang.slice(0, 2)));
  const pool = exact.length ? exact : es.length ? es : voices;
  const femaleHints = ["mónica", "monica", "elena", "lucía", "lucia", "maría", "maria", "female", "zira", "samantha", "google español", "paulina", "francisca", "marta", "sara", "camila", "helena", "laura"];
  const maleHints = ["jorge", "diego", "male", "david", "alex", "pablo", "enrique", "raul", "raúl", "juan", "carlos", "andrés", "andres"];
  const hints = gender === "femenina" ? femaleHints : maleHints;
  const match = pool.find((v) => hints.some((h) => v.name.toLowerCase().includes(h)));
  return match ?? pool[0] ?? null;
}

export interface SpeakOpts {
  onStart?: () => void;
  onEnd?: () => void;
  /** El navegador no deja hablar sin un toque previo. */
  onBlocked?: () => void;
  /** Vigila si la voz realmente empieza (solo para el primer saludo). */
  detectBlock?: boolean;
}

export function speak(text: string, settings: VoiceSettings, opts?: SpeakOpts): boolean {
  const clean = text.replace(/[*`#_>]/g, "").replace(/\s+/g, " ").trim();
  let finished = false;
  const end = () => { if (!finished) { finished = true; opts?.onEnd?.(); } };
  if (!clean) { end(); return true; }

  // 1) Voz nativa de Android
  const tts = nativeTTS();
  if (tts) {
    try {
      opts?.onStart?.();
      const r = tts.speak({ text: clean, locale: settings.lang, rate: settings.rate }, end, end) as Promise<unknown> | undefined;
      if (r && typeof r.then === "function") r.then(end, end);
      return true;
    } catch { /* seguimos con la voz web */ }
  }

  // 2) Web Speech API
  const w = win();
  if (!w || !("speechSynthesis" in w)) { end(); return false; }
  try {
    w.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = settings.lang;
    u.rate = settings.rate;
    u.volume = settings.volume;
    const v = pickVoice(settings.voiceGender, settings.lang);
    if (v) { u.voice = v; u.lang = v.lang; }
    let started = false;
    u.onstart = () => { started = true; opts?.onStart?.(); };
    // Cada palabra pronunciada: el orbe de Sam late al ritmo de la voz (si el navegador lo informa)
    u.onboundary = (e: SpeechSynthesisEvent) => { if (e.name === "word" || !e.name) uiPulse("te-voz-palabra"); };
    u.onend = () => end();
    u.onerror = (e: SpeechSynthesisErrorEvent) => {
      if (e.error === "not-allowed" && opts?.onBlocked) { finished = true; opts.onBlocked(); return; }
      end();
    };
    w.speechSynthesis.speak(u);
    if (opts?.detectBlock && opts.onBlocked) {
      // Safari/iOS a veces ignora la voz en silencio si no hubo un toque
      setTimeout(() => {
        if (!started && !finished && !w.speechSynthesis.speaking) { finished = true; w.speechSynthesis.cancel(); opts.onBlocked?.(); }
      }, 3500);
    }
    // Chrome de escritorio corta las frases largas: empujón periódico (en Android lo rompe)
    if (keepAliveId) window.clearInterval(keepAliveId);
    if (!/android/i.test(navigator.userAgent)) {
      keepAliveId = window.setInterval(() => {
        if (!w.speechSynthesis.speaking) { if (keepAliveId) window.clearInterval(keepAliveId); keepAliveId = null; return; }
        w.speechSynthesis.pause(); w.speechSynthesis.resume();
      }, 10000);
    }
    return true;
  } catch {
    end();
    return false;
  }
}

export function stopSpeaking() {
  const tts = nativeTTS();
  if (tts) {
    try { if (tts.stop) tts.stop(); else tts.speak({ text: "" }); } catch { /* noop */ }
  }
  const w = win();
  if (w && "speechSynthesis" in w) {
    try { w.speechSynthesis.cancel(); } catch { /* noop */ }
  }
}

/* ---------- Reconocimiento de voz (el usuario habla) ---------- */
export interface RecognitionHandle {
  stop: () => void;
}
/** silence: no se oyó nada · denied: sin permiso de micrófono · network: falta internet · aborted: lo paramos nosotros */
export type ListenErrorKind = "silence" | "denied" | "network" | "aborted" | "other";

export function startListening(opts: {
  lang: string;
  continuous: boolean;
  /** alts: otras interpretaciones posibles de lo que se oyó (para elegir la que tenga sentido). */
  onResult: (text: string, isFinal: boolean, alts?: string[]) => void;
  onEnd: () => void;
  onError: (msg: string, kind?: ListenErrorKind) => void;
}): RecognitionHandle | null {
  if (typeof window === "undefined") return null;
  stopSpeaking();

  // 1) Reconocimiento nativo de Android
  const sr = nativeSR();
  if (sr) {
    let done = false;
    const fin = () => { if (!done) { done = true; opts.onEnd(); } };
    const go = () => {
      try {
        sr.startListening(
          (matches) => {
            const all = (Array.isArray(matches) ? matches : [String(matches ?? "")]).map((m) => String(m).trim()).filter(Boolean);
            if (all.length) opts.onResult(all[0], true, all); else opts.onError("No escuché nada.", "silence");
            fin();
          },
          (err) => {
            const s = String((err as { message?: string })?.message ?? err ?? "").toLowerCase();
            if (/permis|denied|not allowed|insufficient/.test(s)) opts.onError("No tengo permiso para usar el micrófono. Actívalo en los ajustes del teléfono para poder hablar conmigo.", "denied");
            else if (/network|red/.test(s)) opts.onError("El reconocimiento de voz necesita conexión en este momento.", "network");
            else opts.onError("No escuché nada.", "silence"); // "No match", "Speech timeout", códigos 6/7
            fin();
          },
          { language: opts.lang, matches: 5, prompt: "", showPopup: false, showPartial: false },
        );
      } catch { opts.onError("No pude iniciar el micrófono.", "other"); fin(); }
    };
    if (sr.hasPermission && sr.requestPermission) {
      sr.hasPermission(
        (has) => (has ? go() : sr.requestPermission!(go, () => { opts.onError("No tengo permiso para usar el micrófono. Actívalo en los ajustes del teléfono.", "denied"); fin(); })),
        () => go(),
      );
    } else go();
    return { stop: () => { try { sr.stopListening?.(); } catch { /* noop */ } } };
  }

  // 2) Web Speech API
  const w = win();
  const SR = w?.SpeechRecognition || w?.webkitSpeechRecognition;
  if (!SR) {
    opts.onError("El reconocimiento de voz no está disponible en este navegador. Usa Chrome o la app de Android.", "other");
    opts.onEnd();
    return null;
  }
  try {
    const rec = new (SR as SpeechRecognitionCtor)();
    rec.lang = opts.lang;
    rec.interimResults = true;
    rec.continuous = opts.continuous;
    rec.maxAlternatives = 5;
    let emitted = false;
    let lastInterim = "";
    let stallTimer: number | null = null;
    const emitFinal = (text: string, alts?: string[]) => {
      if (emitted || !text.trim()) return;
      emitted = true;
      if (stallTimer) window.clearTimeout(stallTimer);
      opts.onResult(text.trim(), true, alts);
    };
    rec.onresult = (e: SREvent) => {
      let interim = "", final = "";
      let alts: string[] = [];
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          final += r[0].transcript;
          alts = Array.from({ length: r.length }, (_, k) => r[k]?.transcript?.trim() ?? "").filter(Boolean);
        } else interim += r[0].transcript;
      }
      if (final.trim()) { emitFinal(final, alts.length > 1 ? alts : undefined); try { rec.stop(); } catch { /* noop */ } return; }
      if (interim.trim()) {
        lastInterim = interim.trim();
        opts.onResult(lastInterim, false);
        // Chrome en Android a veces se queda colgado sin cerrar la frase: si no cambia en 1,6 s, la damos por buena
        if (stallTimer) window.clearTimeout(stallTimer);
        stallTimer = window.setTimeout(() => { emitFinal(lastInterim); try { rec.stop(); } catch { /* noop */ } }, 1600);
      }
    };
    rec.onerror = (e: SRErrorEvent) => {
      if (e.error === "no-speech" && lastInterim) return; // se oyó algo: lo rescatamos en onend
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        opts.onError("No tengo permiso para usar el micrófono. Actívalo en los ajustes del navegador para poder hablar conmigo.", "denied");
      } else if (e.error === "no-speech") {
        opts.onError("No escuché nada.", "silence");
      } else if (e.error === "network") {
        opts.onError("El reconocimiento de voz de este navegador necesita internet.", "network");
      } else if (e.error === "aborted") {
        opts.onError("", "aborted");
      } else {
        opts.onError("No pude escucharte bien.", "other");
      }
    };
    rec.onend = () => {
      if (stallTimer) window.clearTimeout(stallTimer);
      // Terminó sin frase "final" pero sí se oyó algo: no lo perdemos
      if (!emitted && lastInterim) emitFinal(lastInterim);
      opts.onEnd();
    };
    rec.start();
    return { stop: () => { emitted = true; if (stallTimer) window.clearTimeout(stallTimer); try { rec.abort?.(); } catch { /* noop */ } try { rec.stop(); } catch { /* noop */ } } };
  } catch {
    opts.onError("No pude iniciar el micrófono.", "other");
    opts.onEnd();
    return null;
  }
}

export function speechSupported(): boolean {
  const w = win();
  if (!w) return false;
  return Boolean(nativeTTS()) || "speechSynthesis" in w;
}
export function recognitionSupported(): boolean {
  const w = win();
  if (!w) return false;
  return Boolean(nativeSR() || w.SpeechRecognition || w.webkitSpeechRecognition);
}

/* ---------- Diseño sonoro: tonos suaves por estado ---------- */
let audioCtx: AudioContext | null = null;
function ctx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || (window as unknown as Record<string, typeof AudioContext>).webkitAudioContext)();
    if (audioCtx.state === "suspended") void audioCtx.resume();
    return audioCtx;
  } catch { return null; }
}

function tone(freq: number, t: number, dur: number, vol: number, type: OscillatorType = "sine") {
  const c = ctx(); if (!c) return;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  const start = c.currentTime + t;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g); g.connect(c.destination);
  o.start(start); o.stop(start + dur + 0.05);
}

export type SoundKind = "open" | "confirm" | "listen" | "think" | "alert" | "success" | "back" | "tap";

/** Aviso visual para la interfaz (sin afectar a la voz ni al sonido). */
function uiPulse(name: string, detail?: unknown) {
  try { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(name, { detail })); } catch { /* noop */ }
}

export function playSound(kind: SoundKind, settings: VoiceSettings) {
  uiPulse("te-sonido", kind);
  if (!settings.soundOn || settings.soundVolume <= 0) return;
  const v = settings.soundVolume * 0.22;
  switch (kind) {
    case "open": tone(523, 0, .18, v); tone(784, .08, .28, v); break;
    case "confirm": tone(659, 0, .15, v); tone(880, .1, .25, v); break;
    case "listen": tone(440, 0, .2, v, "triangle"); tone(587, .12, .3, v, "triangle"); break;
    case "think": tone(392, 0, .18, v * .8, "triangle"); tone(440, .14, .18, v * .8, "triangle"); tone(523, .28, .3, v * .8, "triangle"); break;
    case "alert": tone(220, 0, .22, v, "square"); tone(220, .18, .22, v, "square"); break;
    case "success": [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .3, v)); break;
    case "back": tone(587, 0, .15, v); tone(440, .08, .22, v); break;
    case "tap": tone(700, 0, .08, v * .6); break;
  }
}

/* ---------- Vibración háptica diferenciada ---------- */
export function buzz(pattern: number | number[], settings: VoiceSettings) {
  if (!settings.vibration) return;
  try { navigator.vibrate?.(pattern); } catch { /* noop */ }
}
export const buzzKind = {
  confirm: (s: VoiceSettings) => buzz(35, s),
  success: (s: VoiceSettings) => buzz([40, 60, 40, 60, 90], s),
  alert: (s: VoiceSettings) => buzz([120, 70, 120, 70, 200], s),
  listen: (s: VoiceSettings) => buzz(20, s),
  back: (s: VoiceSettings) => buzz(15, s),
  obstacle: (s: VoiceSettings) => buzz([180, 80, 180, 80, 300], s),
};

/* ---------- Abrir enlaces y compartir sin depender de toques ---------- */
type CdvWin = Window & {
  cordova?: { InAppBrowser?: { open: (u: string, t: string) => unknown } };
  plugins?: { socialsharing?: { share: (msg: string, subject?: string) => void } };
};

/** Abre una URL fuera de la app (mapas, búsquedas). false = el navegador la bloqueó. */
export function openExternal(url: string): boolean {
  const w = window as CdvWin;
  try {
    if (w.cordova?.InAppBrowser) { w.cordova.InAppBrowser.open(url, "_system"); return true; }
    const opened = window.open(url, "_blank");
    return Boolean(opened);
  } catch { return false; }
}

/** Comparte texto. "gesture" = el navegador exige un toque para abrir el menú de compartir. */
export async function shareText(text: string, title: string): Promise<"ok" | "gesture" | "cancel" | "none"> {
  const w = window as CdvWin;
  if (w.plugins?.socialsharing) { try { w.plugins.socialsharing.share(text, title); return "ok"; } catch { /* sigue */ } }
  if (navigator.share) {
    try { await navigator.share({ title, text }); return "ok"; }
    catch (e) { return (e as { name?: string })?.name === "NotAllowedError" ? "gesture" : "cancel"; }
  }
  return "none";
}
