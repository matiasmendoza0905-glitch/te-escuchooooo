"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  speak, stopSpeaking, startListening, playSound, buzzKind, recognitionSupported, speechSupported, whenDeviceReady,
  voicesReady, openExternal, shareText, isCordova,
  type VoiceSettings, type OrbState, type RecognitionHandle, type ListenErrorKind,
} from "@/lib/voice";
import {
  brainReply, menuPrompt, viewPrompt, routeToHome, exitRoute, findRoom, findPath, entryRoom, norm, parseNumber, isYes, isNo,
  LEARNING, SUGGESTIONS, MENU, VIEW_NAMES, stripWake, fixHeard, pickBest, isEcho, ASSISTANT,
  type ViewKey, type RoomLite, type PromptCtx,
} from "@/lib/brain";
import { colorName, preloadVision, detectObjects, describeVision, findTarget, locate, serverDescribe, visionReady, type FindTarget, type Det } from "@/lib/vision";

/* ============ Tipos ============ */
interface Room { id: number; name: string; roomType: string; landmarks?: string | null; furniture?: string | null; isEntry?: number }
interface Conn { id: number; fromRoom: string; toRoom: string; description?: string | null }
interface Hist { id: number; kind: string; title: string; content: string; createdAt?: string }
interface Dest { id: number; name: string; detail?: string | null }
interface Contact { id: number; name: string; phone: string; relation?: string | null }
interface ChatMsg { role: "user" | "assistant"; text: string; time: string }
interface FullSettings extends VoiceSettings { mode: string; contrast: string; textSize: number; reduceMotion: boolean; readButtons: boolean; voiceOnly: boolean }

/* ---- Voz: contrato entre el bucle central y cada pantalla ---- */
interface SayOpts { listen?: boolean; alert?: boolean; onDone?: () => void; onStart?: () => void; detectBlock?: boolean; /** escuchar después sin tono (modo en vivo) */ quietListen?: boolean }
type SayFn = (t: string, o?: SayOpts) => string;
/** Cada pantalla registra qué hace con lo que dice el usuario. capture()=true: la siguiente frase es para ella (dictado, asistentes). */
interface VoiceHandler { handle: (raw: string, t: string) => boolean | Promise<boolean>; capture?: () => boolean; stop?: () => void; /** actividad en curso (en vivo): el silencio no cuenta */ busy?: () => boolean }
type RegisterVoice = (h: VoiceHandler) => () => void;
type AskFn = (question: string, onYes: () => void, onNo?: () => void) => void;
type NeedTapFn = (label: string, run: () => void) => void;
interface VoiceKit { say: SayFn; register: RegisterVoice; ask: AskFn; needTap: NeedTapFn; /** el usuario está hablando ahora mismo */ isHearing: () => boolean }

function useVoiceCommands(register: RegisterVoice, handle: VoiceHandler["handle"], capture?: () => boolean, stop?: () => void, busy?: () => boolean) {
  const hRef = useRef(handle); hRef.current = handle;
  const cRef = useRef(capture); cRef.current = capture;
  const sRef = useRef(stop); sRef.current = stop;
  const bRef = useRef(busy); bRef.current = busy;
  useEffect(() => register({ handle: (r, t) => hRef.current(r, t), capture: () => cRef.current?.() ?? false, stop: () => sRef.current?.(), busy: () => bRef.current?.() ?? false }), [register]);
}

/** Orden que acompaña a un cambio de pantalla («qué tengo delante» → Objetos y foto directa). */
let pendingViewCmd: string | null = null;

const LANGS = ["es-ES", "es-MX", "es-PE", "es-US", "es-419", "en-US"];
const navLang = typeof navigator !== "undefined" ? navigator.language : "es-ES";
const defaultLang = LANGS.includes(navLang) ? navLang : navLang?.toLowerCase().startsWith("es") ? "es-419" : "es-ES";

const defaultSettings: FullSettings = {
  voiceGender: "femenina", rate: 1, volume: 1, lang: defaultLang, soundOn: true, soundVolume: 0.7,
  vibration: true, continuous: true, repeat: false, mode: "guiado", contrast: "normal", textSize: 2, reduceMotion: false, readButtons: true,
  voiceOnly: true,
};

const SEED_ROOMS: Omit<Room, "id">[] = [
  { name: "Sala", roomType: "Sala", landmarks: "Puerta principal a la izquierda, sofá frente a la entrada", furniture: "Sofá, mesa pequeña, televisor", isEntry: 1 },
  { name: "Pasillo", roomType: "Pasillo", landmarks: "Cuadro en la pared derecha al entrar", furniture: "Perchero junto a la puerta", isEntry: 0 },
  { name: "Cocina", roomType: "Cocina", landmarks: "Fogones a la derecha, fregadero frente a la ventana", furniture: "Nevera, mesa, armarios", isEntry: 0 },
  { name: "Dormitorio", roomType: "Dormitorio", landmarks: "Cama junto a la ventana, mesita a la derecha", furniture: "Cama, armario, mesita de noche", isEntry: 0 },
  { name: "Baño", roomType: "Baño", landmarks: "Lavabo al entrar a la derecha", furniture: "Ducha, inodoro, lavabo", isEntry: 0 },
];
const SEED_CONNS: [string, string][] = [["Sala", "Pasillo"], ["Pasillo", "Cocina"], ["Pasillo", "Dormitorio"], ["Pasillo", "Baño"]];
const ROOM_TYPES = ["Sala", "Cocina", "Dormitorio", "Baño", "Pasillo", "Comedor", "Entrada", "Escaleras", "Otra"];

/* ============ Utilidades ============ */
const nowTime = () => new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "nueve ocho siete…" o "987 654 321" → "987654321" */
function spokenDigits(raw: string): string {
  const map: Record<string, string> = { cero: "0", uno: "1", una: "1", dos: "2", tres: "3", cuatro: "4", cinco: "5", seis: "6", siete: "7", ocho: "8", nueve: "9", mas: "+" };
  return norm(raw).split(" ").map((w) => map[w] ?? w).join("").replace(/[^\d+]/g, "");
}
const sayDigits = (phone: string) => phone.replace(/\D/g, "").split("").join(" ");
/** Termina una frase con un solo punto (evita «fuerte..» al encadenar texto). */
const dot = (s: string) => `${s.trim().replace(/[.\s]+$/, "")}.`;

function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000, d = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(d(b.lat - a.lat) / 2) ** 2 + Math.cos(d(a.lat)) * Math.cos(d(b.lat)) * Math.sin(d(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/* ============ Logotipo TE ESCUCHO (oído + ondas) ============ */
function Logo({ size = 54, light = false }: { size?: number; light?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="Logotipo de TE ESCUCHO: un oído con ondas de sonido" className="logo-glow shrink-0">
      <defs>
        <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#55BDB2" /><stop offset="100%" stopColor="#7655A6" />
        </linearGradient>
      </defs>
      <circle cx="58" cy="60" r="52" fill={light ? "rgba(255,255,255,.14)" : "url(#lg1)"} opacity={light ? 1 : 0.16} />
      <circle cx="58" cy="60" r="52" fill="none" stroke="url(#lg1)" strokeWidth="3" />
      <path d="M78 38c-4-10-13-16-23-15C41 24 32 36 33 50c1 11 7 17 7 26 0 9 6 15 14 15 7 0 12-5 12-11" fill="none" stroke={light ? "#fff" : "#49336D"} strokeWidth="7" strokeLinecap="round" className="wave-line" />
      <path d="M70 46c-2-6-8-9-13-8-7 1-11 7-10 14 0 6 4 9 4 15 0 5 3 8 8 8" fill="none" stroke="#55BDB2" strokeWidth="6" strokeLinecap="round" className="wave-line" style={{ animationDelay: ".35s" }} />
      <path d="M88 44c6 5 9 11 8 18-1 8-5 14-11 18" fill="none" stroke="#55BDB2" strokeWidth="5" strokeLinecap="round" className="wave-line" style={{ animationDelay: ".6s" }} />
      <path d="M95 36c9 7 13 15 12 25-1 11-6 20-14 26" fill="none" stroke="#7655A6" strokeWidth="5" strokeLinecap="round" className="wave-line" style={{ animationDelay: ".85s" }} />
      <circle cx="58" cy="62" r="5" fill="#55BDB2" />
    </svg>
  );
}

/* ============ Efectos visuales (solo interfaz: no tocan voz ni reconocimiento) ============ */
const fx = (name: string, detail?: unknown) => { try { window.dispatchEvent(new CustomEvent(name, { detail })); } catch { /* noop */ } };
/** Movimiento reducido: ajuste de la app o preferencia del sistema. */
const motionOff = () => typeof document !== "undefined" && (Boolean(document.querySelector(".reduce-motion")) || Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));

/** Estallido de luz de Sam (reconoce algo / acción completada). Solo transform y opacity. */
function samBurst(host: HTMLElement, size: number) {
  if (motionOff() || !host.animate) return;
  const mk = (cls: string, w: number) => {
    const e = document.createElement("span"); e.className = cls; e.setAttribute("aria-hidden", "true");
    Object.assign(e.style, { position: "absolute", left: "50%", top: "50%", width: `${w}px`, height: `${w}px`, marginLeft: `${-w / 2}px`, marginTop: `${-w / 2}px` });
    host.appendChild(e); return e;
  };
  [0, 1].forEach((k) => {
    const r = mk(`orb-burst ${k ? "b2" : ""}`, size);
    r.animate([{ transform: "scale(.9)", opacity: 0.95 }, { transform: `scale(${1.45 + k * 0.3})`, opacity: 0 }], { duration: 760 + k * 220, delay: k * 90, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" }).onfinish = () => r.remove();
  });
  const n = size > 60 ? 12 : 6;
  for (let i = 0; i < n; i++) {
    const sp = mk("orb-spark", size > 60 ? 10 : 5);
    const a = (i / n) * Math.PI * 2, d = size * (0.62 + (i % 3) * 0.09);
    sp.animate([{ transform: "translate3d(0,0,0) scale(.6)", opacity: 1 }, { transform: `translate3d(${Math.cos(a) * d}px, ${Math.sin(a) * d}px, 0) scale(0)`, opacity: 0 }], { duration: 820, delay: 60, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" }).onfinish = () => sp.remove();
  }
}

/** Sam reacciona a lo que pasa: late con cada palabra y celebra cuando reconoce algo. */
function useSamReactions(host: React.RefObject<HTMLElement | null>, aura: React.RefObject<HTMLElement | null>, size: number, eq?: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    let last = 0;
    /** Pulso sincronizado: cada palabra de Sam (te-voz-palabra) o cada fragmento que reconoce de la persona (te-oido). */
    const onBeat = () => {
      const el = aura.current; const now = Date.now();
      if (!el || !el.animate || now - last < 110 || motionOff()) return;
      last = now;
      el.animate([{ transform: "scale(1)", opacity: 0.85 }, { transform: "scale(1.14)", opacity: 1 }, { transform: "scale(1)", opacity: 0.85 }], { duration: 300, easing: "ease-out" });
      const q = eq?.current;
      if (q?.animate) q.animate([{ transform: "scale(1)" }, { transform: `scale(${1.06 + Math.random() * 0.06})` }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
    };
    const onReact = () => { if (host.current) samBurst(host.current, size); };
    window.addEventListener("te-voz-palabra", onBeat);
    window.addEventListener("te-oido", onBeat);
    window.addEventListener("te-sam-reaccion", onReact);
    return () => { window.removeEventListener("te-voz-palabra", onBeat); window.removeEventListener("te-oido", onBeat); window.removeEventListener("te-sam-reaccion", onReact); };
  }, [host, aura, size, eq]);
}

/** Tarjeta con la información real del objeto detectado (nombre, posición, distancia, color y seguridad). */
function DetectCard({ d, live, below }: { d: Det; live?: boolean; below?: boolean }) {
  const tags = [d.side === "delante" ? "Delante de ti" : `A tu ${d.side}`, capFirst(d.dist), d.color ? capFirst(d.color) : "", `${Math.round(d.score * 100)}%`].filter(Boolean);
  return (
    <div className={`det-card ${below ? "below" : ""}`} aria-hidden>
      <span className="k">{live ? "EN VIVO · DETECTADO" : "¡MUY BIEN! HE DETECTADO"}</span>
      <div><span className="n">{capFirst(d.name)}</span></div>
      <div className="tags">{tags.map((t, i) => <span key={t} style={{ animationDelay: `${0.35 + i * 0.08}s` }}>{t}</span>)}</div>
      <div className="conf"><i style={{ transform: `scaleX(${Math.max(0.05, Math.min(1, d.score))})` }} /></div>
    </div>
  );
}

/** Puntos de espera animados. */
function Dots() { return <span className="te-dots" aria-hidden><i /><i /><i /></span>; }

/** Coloca un recuadro normalizado (0–1) sobre una imagen mostrada con object-cover. */
function coverBox(d: Det, natW: number, natH: number, aspect: number) {
  if (d.bx == null || d.by == null || d.bw == null || d.bh == null) return null;
  const ch = 1 / aspect; // contenedor de ancho 1
  const k = Math.max(1 / natW, ch / natH);
  const w = natW * k, h = natH * k, ox = (1 - w) / 2, oy = (ch - h) / 2;
  const left = ox + d.bx * w, top = oy + d.by * h;
  const l = Math.max(0, left), t = Math.max(0, top), r = Math.min(1, left + d.bw * w), b = Math.min(ch, top + d.bh * h);
  if (r - l < 0.03 || (b - t) / ch < 0.03) return null;
  return { left: `${l * 100}%`, top: `${(t / ch) * 100}%`, width: `${(r - l) * 100}%`, height: `${((b - t) / ch) * 100}%`, inside: t / ch < 0.1 };
}

/** Recuadros animados alrededor de los objetos que el reconocimiento encontró de verdad. */
function DetLayer({ dets, natW, natH, aspect, found }: { dets: Det[]; natW: number; natH: number; aspect: number; found?: boolean }) {
  if (!natW || !natH || !dets.length) return null;
  return (
    <div className="det-layer" aria-hidden>
      {dets.slice(0, 6).map((d, i) => {
        const b = coverBox(d, natW, natH, aspect);
        if (!b) return null;
        return (
          <div key={`${d.label}-${i}`} className={`det-box ${b.inside ? "inside" : ""} ${d.dist === "muy cerca" ? "near" : ""}`}
            style={{ left: b.left, top: b.top, width: b.width, height: b.height, animationDelay: `${i * 0.12}s` }}>
            {found && <span className="found-burst" />}
            <span className="det-label" style={{ animationDelay: `${0.15 + i * 0.12}s` }}>{capFirst(d.name)} · {d.side}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Foto capturada con efecto de análisis y, si los hay, los recuadros reales. */
function ScanPhoto({ src, alt, scanning, label, dets, found }: { src: string; alt: string; scanning?: boolean; label?: string; dets?: Det[]; found?: boolean }) {
  const [nat, setNat] = useState<[number, number]>([0, 0]);
  return (
    <>
    <div className="cam-stage w-full rounded-[22px] mt-3 border-4 border-white/50 aspect-[16/9] bg-[#241739]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} onLoad={(e) => setNat([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])} className="w-full h-full object-cover pop-in" />
      {dets && !scanning && <DetLayer dets={dets} natW={nat[0]} natH={nat[1]} aspect={16 / 9} found={found} />}
      {scanning && (
        <div className="cam-analyze" aria-hidden>
          <div className="cam-grid" /><div className="cam-scan" />
          <span className="cam-pill">{label ?? "Analizando"}<Dots /></span>
        </div>
      )}
    </div>
    {/* En la foto, la tarjeta va debajo para no tapar los recuadros */}
    {dets && !scanning && dets.length > 0 && <DetectCard key={dets[0].label} d={dets[0]} below />}
    </>
  );
}

/* ============ Cámara reutilizable (controlable por voz) ============ */
interface CamCtrl {
  start: () => Promise<boolean>; capture: () => boolean; stop: () => void; isOn: () => boolean;
  /** Enciende si hace falta, espera a que la imagen se estabilice y devuelve la foto (sin tocar nada). */
  snap: () => Promise<string | null>;
  video: () => HTMLVideoElement | null;
  /** Entrega una foto ya tomada a la pantalla (como si se hubiera capturado). */
  deliver: (dataUrl: string) => void;
}
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

function CameraBox({ onCapture, activeLabel, ctrlRef, autoStart, analyzing, analyzingLabel, dets, found }: {
  onCapture: (dataUrl: string) => void; activeLabel: string; ctrlRef?: React.MutableRefObject<CamCtrl | null>; autoStart?: boolean;
  /** Efecto de análisis mientras se procesa la imagen */ analyzing?: boolean; analyzingLabel?: string;
  /** Objetos reales detectados en el vídeo (modo en vivo / búsqueda) */ dets?: Det[]; found?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [flash, setFlash] = useState(0);
  const onRef = useRef(false);
  const [err, setErr] = useState("");
  const streamRef = useRef<MediaStream | null>(null);
  const startingRef = useRef<Promise<boolean> | null>(null);

  const start = (): Promise<boolean> => {
    setErr("");
    if (onRef.current) return Promise.resolve(true);
    if (startingRef.current) return startingRef.current;
    startingRef.current = (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false,
        });
        streamRef.current = s;
        if (videoRef.current) { videoRef.current.srcObject = s; await videoRef.current.play().catch(() => {}); }
        onRef.current = true; setOn(true);
        return true;
      } catch {
        setErr("No pude activar la cámara. Revisa el permiso de cámara del teléfono.");
        onRef.current = false; setOn(false);
        return false;
      } finally { startingRef.current = null; }
    })();
    return startingRef.current;
  };
  const stop = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; onRef.current = false; setOn(false); };
  useEffect(() => () => { streamRef.current?.getTracks().forEach((t) => t.stop()); }, []);
  useEffect(() => { if (autoStart) void start(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const grab = (): string | null => {
    const v = videoRef.current; if (!v || !v.videoWidth) return null;
    const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    playSound("tap", defaultSettings);
    setFlash((n) => n + 1);
    return c.toDataURL("image/jpeg", 0.88);
  };
  const capture = (): boolean => { const u = grab(); if (!u) return false; onCapture(u); return true; };
  const snap = async (): Promise<string | null> => {
    const fresh = !onRef.current;
    if (!(await start())) return null;
    for (let i = 0; i < 30 && !videoRef.current?.videoWidth; i++) await wait(100);
    if (fresh) await wait(900); // enfoque y exposición automáticos
    return grab();
  };
  if (ctrlRef) ctrlRef.current = { start, capture, stop, isOn: () => onRef.current, snap, video: () => (onRef.current ? videoRef.current : null), deliver: onCapture };
  const fromFile = (f: File | null) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => onCapture(String(r.result));
    r.readAsDataURL(f);
  };

  return (
    <div className="cam-reveal rounded-3xl overflow-hidden border-2 border-[#DCCCF5] bg-[#241739]">
      <div className={`cam-stage ${on ? "" : "hidden"}`}>
        <video ref={videoRef} playsInline muted aria-label="Vista de la cámara" className="w-full aspect-[4/3] object-cover block" />
        {on && (
          <>
            <div className={`cam-hud ${dets?.length ? "live" : ""}`} aria-hidden>
              <div className="cam-grid" />
              <div className="cam-lines"><i /><i /><i /></div>
              {!analyzing && <div className="cam-scan" />}
              <span className="cam-corner tl" /><span className="cam-corner tr" /><span className="cam-corner bl" /><span className="cam-corner br" />
            </div>
            {dets && <DetLayer dets={dets} natW={videoRef.current?.videoWidth ?? 0} natH={videoRef.current?.videoHeight ?? 0} aspect={4 / 3} found={found} />}
            {dets && dets.length > 0 && !analyzing && <DetectCard key={dets[0].label} d={dets[0]} live />}
            {analyzing && <div className="cam-analyze" aria-hidden><div className="cam-scan" /><span className="cam-pill">{analyzingLabel ?? "Analizando"}<Dots /></span></div>}
            {/* Secuencia de apertura: barras de cine, iris, anillo y título */}
            <div className="cam-boot" aria-hidden /><span className="cam-boot-ring" aria-hidden />
            <div className="cam-bars" aria-hidden /><span className="cam-title" aria-hidden>CÁMARA ACTIVA</span>
            {flash > 0 && <div key={flash} className="cam-flash" aria-hidden />}
          </>
        )}
      </div>
      {!on && (
        <div className="aspect-[4/3] grid place-items-center text-center px-6 text-[#DCCCF5]">
          <div>
            <div className="cam-off-icon text-5xl mb-2" aria-hidden>{autoStart && !err ? <span className="cam-spin" /> : "📷"}</div>
            <p className="font-bold text-white">{autoStart && !err ? "Encendiendo la cámara…" : "Cámara apagada"}</p>
            <p className="text-sm mt-1">Di «foto» y Sam la enciende y captura sola.</p>
          </div>
        </div>
      )}
      {err && <p role="alert" className="px-4 py-2 text-sm bg-[#FFF1E6] text-[#7A3B12] font-semibold">{err}</p>}
      <div className="flex flex-wrap gap-2 p-3 bg-white">
        {!on ? (
          <button type="button" onClick={() => void start()} className="btn-primary tap px-5 flex-1" aria-label={`Activar cámara: ${activeLabel}`}>📷 Activar cámara</button>
        ) : (
          <>
            <button type="button" onClick={capture} className="btn-teal tap px-5 flex-1" aria-label="Capturar fotografía ahora">◎ Capturar foto</button>
            <button type="button" onClick={stop} className="chip tap px-4 bg-[#EDE4F8] text-[#49336D]" aria-label="Apagar la cámara">Apagar</button>
          </>
        )}
        <label className="chip tap px-4 bg-[#EDE4F8] text-[#49336D] grid place-items-center cursor-pointer" aria-label="Subir una foto desde la galería">
          🖼️ Galería
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => fromFile(e.target.files?.[0] ?? null)} />
        </label>
      </div>
    </div>
  );
}

const CAM_ERROR = "No pude activar la cámara. Revisa que la app tenga permiso de cámara en los ajustes del teléfono.";
/** Órdenes de cámara comunes a Leer, Objetos, Colores y Explorar.
    «foto» basta: si la cámara está apagada, Sam la enciende, espera a que enfoque y captura sola. */
async function cameraVoice(t: string, cam: CamCtrl | null, say: SayFn, readyMsg: string, strict = false, onPhoto?: (u: string) => void): Promise<boolean> {
  if (!cam) return false;
  if (/\b(apaga|apagar|cierra|cerrar|desactiva)\b.*\bcamara\b/.test(t)) { cam.stop(); say("Cámara apagada. Di foto cuando la necesites y la enciendo sola."); return true; }
  const wantsPhoto = strict ? /\b(foto|fotografia|captura|capturar)\b/.test(t) : /\b(foto|fotografia|captura|capturar|toma|tomala|saca|dispara|listo|lista|ya|analiza|analizar|mira|ahora)\b/.test(t);
  // strict: solo órdenes explícitas (en pantallas donde «sí» o «listo» significan otra cosa)
  const wantsCam = strict ? /\b(camara|explorar|explora)\b/.test(t) : /\b(camara|activa|activar|abre|abrir|enciende|empezar|empieza|comenzar|comienza|si|vale|dale|ok|empecemos)\b/.test(t);
  if (!wantsPhoto && !wantsCam) return false;
  if (wantsPhoto) {
    const u = await cam.snap();
    if (!u) { say(CAM_ERROR, { alert: true }); return true; }
    if (onPhoto) onPhoto(u); else cam.deliver(u);
    return true;
  }
  if (!cam.isOn()) {
    const ok = await cam.start();
    say(ok ? `Cámara activada. ${readyMsg}` : CAM_ERROR, ok ? undefined : { alert: true });
    return true;
  }
  say(`La cámara ya está activada. ${readyMsg}`);
  return true;
}

/* Analiza una imagen: colores dominantes por zonas y brillo (honesto, sin inventar objetos) */
function analyzeImage(dataUrl: string): Promise<{ palette: { name: string; hex: string; pct: number }[]; zones: string; brightness: string; dominant: string }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const S = 120;
      const c = document.createElement("canvas"); c.width = S; c.height = S;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(img, 0, 0, S, S);
      const d = g.getImageData(0, 0, S, S).data;
      const buckets = new Map<string, { n: number; r: number; gg: number; b: number }>();
      let lum = 0;
      const zoneL = new Map<string, number>(), zoneC = new Map<string, number>(), zoneR = new Map<string, number>();
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const i = (y * S + x) * 4, r = d[i], gg = d[i + 1], b = d[i + 2];
        lum += (r + gg + b) / 3;
        const name = colorName(r, gg, b);
        const cur = buckets.get(name) ?? { n: 0, r: 0, gg: 0, b: 0 };
        cur.n++; cur.r += r; cur.gg += gg; cur.b += b; buckets.set(name, cur);
        const zone = x < S / 3 ? zoneL : x > (2 * S) / 3 ? zoneR : zoneC;
        zone.set(name, (zone.get(name) ?? 0) + 1);
      }
      const total = S * S;
      const palette = [...buckets.entries()].map(([name, v]) => ({
        name, pct: Math.round((v.n / total) * 100),
        hex: `#${[v.r / v.n, v.gg / v.n, v.b / v.n].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`,
      })).sort((a, b) => b.pct - a.pct).slice(0, 5);
      const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "sin datos";
      const avg = lum / total;
      resolve({
        palette,
        zones: `A la izquierda predomina el ${top(zoneL)}, en el centro el ${top(zoneC)} y a la derecha el ${top(zoneR)}.`,
        brightness: avg < 60 ? "La imagen es bastante oscura; puede faltar luz. Te recomiendo acercarte a una luz." : avg > 200 ? "La imagen es muy luminosa, casi sobreexpuesta; puede costar distinguir detalles." : "La iluminación parece adecuada.",
        dominant: palette[0]?.name ?? "sin datos",
      });
    };
    img.onerror = () => resolve({ palette: [], zones: "", brightness: "", dominant: "sin datos" });
    img.src = dataUrl;
  });
}

/* ============ Página principal: bucle de voz ============
   Al abrir: saluda y dice las opciones. Después de cada respuesta suena un tono
   y escucha. Lo que el usuario dice pasa por: confirmaciones pendientes →
   dictados de la pantalla → órdenes globales (menú, opciones, repite…) →
   órdenes de la pantalla actual → cerebro conversacional. */
/** standby: Sam escucha en silencio y solo despierta al oír su nombre. sleep: micrófono apagado (un toque lo despierta). */
type Session = "boot" | "needTap" | "active" | "standby" | "sleep";
const SILENCE_LIMIT = 6; // escuchas sin respuesta antes de quedar en espera

export default function HomePage() {
  const [view, setView] = useState<ViewKey>("home");
  const viewRef = useRef<ViewKey>("home");
  const [settings, setSettings] = useState<FullSettings>(defaultSettings);
  const settingsRef = useRef(settings); settingsRef.current = settings;
  const [orb, setOrb] = useState<OrbState>("idle");
  const [userName, setUserName] = useState("");
  const [ownerKey, setOwnerKey] = useState("guest");
  const [clock, setClock] = useState("");
  const [interim, setInterim] = useState("");
  const [lastHeard, setLastHeard] = useState("");
  const [statusMsg, setStatusMsg] = useState("Preparando la voz…");
  const recRef = useRef<RecognitionHandle | null>(null);
  const lastAssistantRef = useRef("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [chats, setChats] = useState<ChatMsg[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [conns, setConns] = useState<Conn[]>([]);
  const [history, setHistory] = useState<Hist[]>([]);
  const [dests, setDests] = useState<Dest[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [currentRoom, setCurrentRoom] = useState("Sala");
  const [dbOnline, setDbOnline] = useState<boolean | null>(null);
  const dataRef = useRef({ rooms, conns, currentRoom, history, contacts, userName });
  dataRef.current = { rooms, conns, currentRoom, history, contacts, userName };

  /* Estado de la sesión de voz */
  const [session, setSessionState] = useState<Session>("boot");
  const sessionRef = useRef<Session>("boot");
  const setSession = useCallback((s: Session) => { sessionRef.current = s; setSessionState(s); }, []);
  const [tapText, setTapText] = useState("");
  const tapActionRef = useRef<(() => void) | null>(null);
  const welcomedRef = useRef(false);
  const sayIdRef = useRef(0);
  const listenIdRef = useRef(0);
  const silenceRef = useRef(0);
  const viewVoiceRef = useRef<VoiceHandler | null>(null);
  const confirmRef = useRef<{ question: string; onYes: () => void; onNo?: () => void } | null>(null);

  /* Reloj */
  useEffect(() => {
    const f = () => setClock(new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }));
    f(); const id = setInterval(f, 20000); return () => clearInterval(id);
  }, []);

  /* Cargar datos guardados */
  const loadData = useCallback(async (owner: string) => {
    try {
      const res = await fetch(`/api/data?owner=${encodeURIComponent(owner)}`);
      const j = await res.json();
      if (!j.ok) throw new Error("offline");
      setDbOnline(true);
      setRooms(j.rooms ?? []); setConns(j.connections ?? []); setHistory(j.history ?? []);
      setDests(j.destinations ?? []); setContacts(j.contacts ?? []);
      setChats((j.chats ?? []).map((m: { role: string; content: string; createdAt?: string }) => ({
        role: m.role === "assistant" ? "assistant" : "user", text: m.content,
        time: m.createdAt ? new Date(m.createdAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) : nowTime(),
      })));
      if (j.settings) setSettings((s) => ({ ...s, ...j.settings }));
      if ((j.rooms ?? []).length) setCurrentRoom(j.rooms[0].name);
      return j;
    } catch {
      setDbOnline(false);
      try {
        const local = JSON.parse(localStorage.getItem("te-data") || "{}");
        if (local.rooms) setRooms(local.rooms);
        if (local.conns) setConns(local.conns);
        if (local.history) setHistory(local.history);
        if (local.contacts) setContacts(local.contacts);
        if (local.dests) setDests(local.dests);
        if (local.settings) setSettings((s) => ({ ...s, ...local.settings, voiceOnly: true }));
        if (local.currentRoom) setCurrentRoom(local.currentRoom);
      } catch { /* noop */ }
      return null;
    }
  }, []);

  useEffect(() => {
    try { localStorage.setItem("te-data", JSON.stringify({ rooms, conns, history, settings, contacts, dests, currentRoom })); } catch { /* noop */ }
  }, [rooms, conns, history, settings, contacts, dests, currentRoom]);

  const apiPost = useCallback(async (body: Record<string, unknown>) => {
    try {
      const res = await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ownerKey, ...body }) });
      return await res.json();
    } catch { return { ok: false }; }
  }, [ownerKey]);

  const updateSettings = useCallback((patch: Partial<FullSettings>, announce?: string) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      settingsRef.current = next;
      void fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "saveSettings", ownerKey, settings: next }) }).catch(() => {});
      return next;
    });
    if (announce) setStatusMsg(announce);
  }, [ownerKey]);

  const promptCtx = useCallback((): PromptCtx => ({
    mode: settingsRef.current.mode, currentRoom: dataRef.current.currentRoom,
    rooms: dataRef.current.rooms.map((r) => r.name), historyCount: dataRef.current.history.length,
    name: dataRef.current.userName || undefined,
  }), []);

  /* ---------- Micrófono ---------- */
  const listenRef = useRef<(o?: { quiet?: boolean }) => void>(() => {});
  const processUserTextRef = useRef<(text: string) => void>(() => {});

  const stopRecognition = useCallback(() => {
    listenIdRef.current++;
    recRef.current?.stop(); recRef.current = null;
    setInterim("");
  }, []);

  /* ---------- Hablar: después de hablar vuelve a escuchar (modo solo voz) ---------- */
  const say = useCallback<SayFn>((text, opts) => {
    const s = settingsRef.current;
    stopRecognition();
    lastAssistantRef.current = text;
    setStatusMsg(text);
    const id = ++sayIdRef.current;
    setOrb(opts?.alert ? "alert" : "speaking");
    if (opts?.alert) { playSound("alert", s); buzzKind.alert(s); }
    const wantListen = opts?.listen ?? s.voiceOnly;
    const after = () => {
      if (id !== sayIdRef.current) return; // otra frase tomó el relevo
      setOrb("idle");
      opts?.onDone?.();
      if (wantListen && sessionRef.current === "active") {
        // Android termina de sonar un poco después de avisar: esperamos para no escucharnos a nosotros mismos
        setTimeout(() => { if (id === sayIdRef.current && sessionRef.current === "active") listenRef.current(opts?.quietListen ? { quiet: true } : undefined); }, isCordova() ? 550 : 350);
      }
    };
    const ok = speak(text, s, {
      onStart: opts?.onStart,
      onEnd: after,
      detectBlock: opts?.detectBlock,
      onBlocked: () => {
        if (id !== sayIdRef.current) return;
        setOrb("idle");
        setTapText("Toca la pantalla en cualquier lugar para empezar. Después solo necesitarás tu voz.");
        setSession("needTap");
      },
    });
    if (!ok) after();
    return text;
  }, [setSession, stopRecognition]);

  const stopAll = useCallback(() => {
    sayIdRef.current++;
    stopSpeaking();
    stopRecognition();
    setOrb("idle");
  }, [stopRecognition]);

  const ask = useCallback<AskFn>((question, onYes, onNo) => {
    confirmRef.current = { question, onYes, onNo };
    say(question);
  }, [say]);

  /** Acciones que el navegador solo permite tras un toque (compartir, abrir mapas). */
  const needTap = useCallback<NeedTapFn>((label, run) => {
    tapActionRef.current = run;
    setTapText(`${label} Toca la pantalla en cualquier lugar.`);
    setSession("needTap");
    say(`${label} Toca la pantalla en cualquier lugar para continuar.`, { listen: false });
  }, [say, setSession]);

  const registerVoice = useCallback<RegisterVoice>((h) => {
    viewVoiceRef.current = h;
    return () => { if (viewVoiceRef.current === h) viewVoiceRef.current = null; };
  }, []);

  const hearingRef = useRef("");
  const kit = useMemo<VoiceKit>(() => ({ say, register: registerVoice, ask, needTap, isHearing: () => Boolean(hearingRef.current) }), [say, registerVoice, ask, needTap]);

  /* ---------- Sin respuesta del usuario ---------- */
  const handleNoInput = useCallback((kind: ListenErrorKind | "", msg: string) => {
    if (sessionRef.current !== "active") return;
    if (kind === "denied") {
      setTapText("Toca la pantalla para permitir el micrófono.");
      say(`${msg} Después toca la pantalla en cualquier lugar.`, { listen: false });
      setSession("needTap");
      return;
    }
    if (kind === "network") {
      say(`${msg} Revisa tu conexión. Me quedo en espera y lo vuelvo a intentar sola; cuando vuelva, di Sam.`, { listen: false, onDone: () => standbyRef.current() });
      return;
    }
    if (viewVoiceRef.current?.busy?.()) { setTimeout(() => listenRef.current({ quiet: true }), 200); return; }
    silenceRef.current++;
    const n = silenceRef.current;
    if (n >= SILENCE_LIMIT) {
      say(`Me quedo en espera. Cuando me necesites, solo di: ${ASSISTANT}.`, { listen: false, onDone: () => standbyRef.current() });
      return;
    }
    if (n === 1 || n === 3) {
      say(n === 1 ? "Sigo aquí. ¿Qué quieres hacer? Di opciones si quieres escuchar lo que puedes hacer." : "Te sigo escuchando. Di menú para volver al inicio.");
      return;
    }
    setTimeout(() => listenRef.current({ quiet: true }), 250);
  }, [say, setSession]);

  /* ---------- Escuchar ---------- */
  const listen = useCallback((o?: { quiet?: boolean }) => {
    if (sessionRef.current !== "active") return;
    const s = settingsRef.current;
    stopRecognition();
    const id = ++listenIdRef.current;
    let got = false;
    let errKind: ListenErrorKind | "" = "";
    let errMsg = "";
    if (!recognitionSupported()) {
      setOrb("idle");
      say("En este navegador no puedo escucharte. Abre TE ESCUCHO en Google Chrome o instala la app de Android para usarla solo con la voz.", { listen: false });
      setSession("sleep");
      return;
    }
    setOrb("listening"); setInterim("");
    if (!o?.quiet) { playSound("listen", s); buzzKind.listen(s); }
    setStatusMsg(`${ASSISTANT} te escucha…`);
    recRef.current = startListening({
      lang: s.lang, continuous: false,
      onResult: (heard, isFinal, alts) => {
        if (id !== listenIdRef.current) return;
        setInterim(heard); hearingRef.current = isFinal ? "" : heard;
        fx("te-oido");
        if (isFinal && !got) {
          // Varias interpretaciones: en dictados vale la primera; en órdenes, la que Sam entiende
          const capturing = Boolean(viewVoiceRef.current?.capture?.());
          const text = !capturing && alts?.length ? pickBest(alts) : heard;
          // Eco: el micrófono captó la propia voz de Sam
          if (isEcho(text, lastAssistantRef.current)) { got = true; setTimeout(() => listenRef.current({ quiet: true }), 200); return; }
          got = true;
          silenceRef.current = 0;
          setLastHeard(text);
          processUserTextRef.current(text);
        }
      },
      onError: (m, kind) => { if (id !== listenIdRef.current) return; errKind = kind ?? "other"; errMsg = m; },
      onEnd: () => {
        hearingRef.current = "";
        if (id !== listenIdRef.current) return;
        recRef.current = null;
        setInterim("");
        setOrb((x) => (x === "listening" ? "idle" : x));
        if (got || errKind === "aborted") return;
        handleNoInput(errKind || "silence", errMsg);
      },
    });
  }, [handleNoInput, say, setSession, stopRecognition]);
  listenRef.current = listen;

  /* ---------- En espera: escucha sin tono y solo despierta con «Sam» ---------- */
  const standbyRef = useRef<() => void>(() => {});
  const standbyLoop = useCallback(() => {
    if (sessionRef.current !== "standby" || document.hidden) return;
    if (!recognitionSupported()) { setSession("sleep"); return; }
    stopRecognition();
    const id = ++listenIdRef.current;
    let woke = false;
    let errKind: ListenErrorKind | "" = "";
    setOrb("idle");
    setStatusMsg(`En espera. Di «${ASSISTANT}» para despertarme.`);
    recRef.current = startListening({
      lang: settingsRef.current.lang, continuous: false,
      onResult: (heard, isFinal, alts) => {
        if (id !== listenIdRef.current || !isFinal || woke) return;
        const all = [heard, ...(alts ?? [])];
        const hit = all.map((a) => stripWake(fixHeard(a))).find((w) => w.woke);
        if (!hit) return;
        woke = true;
        silenceRef.current = 0;
        setSession("active");
        playSound("confirm", settingsRef.current); buzzKind.confirm(settingsRef.current);
        if (hit.rest) { setLastHeard(hit.rest); processUserTextRef.current(hit.rest); }
        else say("Dime, te escucho.");
      },
      onError: (_m, kind) => { if (id === listenIdRef.current) errKind = kind ?? "other"; },
      onEnd: () => {
        if (id !== listenIdRef.current || woke) return;
        recRef.current = null;
        if (errKind === "denied") { setTapText("Toca la pantalla para permitir el micrófono."); setSession("needTap"); return; }
        // sin conexión: reintenta más despacio para no gastar batería
        setTimeout(() => standbyRef.current(), errKind === "network" ? 8000 : errKind === "other" ? 1500 : 250);
      },
    });
  }, [say, setSession, stopRecognition]);
  standbyRef.current = () => {
    if (sessionRef.current === "sleep" || sessionRef.current === "boot") return;
    if (sessionRef.current !== "standby") setSession("standby");
    standbyLoop();
  };

  /* ---------- Navegar por voz ---------- */
  const go = useCallback((v: ViewKey, text?: string, o?: { listen?: boolean }) => {
    stopAll();
    confirmRef.current = null;
    viewRef.current = v;
    setView(v);
    const s = settingsRef.current;
    playSound("open", s); buzzKind.confirm(s);
    window.scrollTo({ top: 0, behavior: "smooth" });
    // la pantalla nueva se monta y registra sus órdenes antes de escuchar
    setTimeout(() => say(text ?? viewPrompt(v, promptCtx()), o), 180);
  }, [promptCtx, say, stopAll]);

  const welcome = useCallback(() => {
    const first = !localStorage.getItem("te-intro");
    say(menuPrompt({ first, name: dataRef.current.userName || undefined, mode: settingsRef.current.mode }), {
      detectBlock: true,
      onStart: () => { welcomedRef.current = true; try { localStorage.setItem("te-intro", "1"); } catch { /* noop */ } },
    });
  }, [say]);

  const callNumber = useCallback((name: string, phone: string) => {
    say(`Llamando a ${name}.`, { listen: false, onDone: () => { window.location.href = `tel:${phone.replace(/[^\d+]/g, "")}`; } });
  }, [say]);

  const sos = useCallback(() => {
    const c = dataRef.current.contacts[0];
    setOrb("alert"); buzzKind.obstacle(settingsRef.current);
    if (c) ask(`Estoy contigo. ¿Quieres que llame a ${c.name}, tu contacto de emergencia? Responde sí o no.`, () => callNumber(c.name, c.phone), () => say("De acuerdo, no llamo. Estoy aquí contigo. Respira con calma. ¿Qué necesitas?"));
    else say("Estoy contigo. Todavía no tienes un contacto de emergencia guardado. Para añadirlo, di menú, luego cuatro, y después agregar contacto de emergencia.", { alert: true });
  }, [ask, callNumber, say]);

  /* ---------- Procesar lo que dice el usuario ---------- */
  const processUserText = useCallback(async (rawText: string) => {
    const capturing = Boolean(viewVoiceRef.current?.capture?.());
    // «Sam, lee esto» → «lee esto» (en dictados no se toca nada)
    let text = rawText.trim();
    if (!capturing) {
      const w = stripWake(fixHeard(text));
      if (w.woke && !w.rest) { say("Dime."); return; }
      text = w.rest || text;
    }
    const t = norm(text);
    const s = settingsRef.current;
    if (!t) { listenRef.current({ quiet: true }); return; }
    const cur = viewRef.current;

    // 1. Silencio inmediato
    // «para» solo cuenta sola: «para María» es el destinatario de un mensaje
    const stopWords = capturing ? /^(detente|silencio|callate|basta)$/ : /^(detente|silencio|callate|calla|basta|stop|para|parate|para ya|espera|espera un momento|deja de hablar|para de hablar)$|^(detente|silencio|callate|basta)\b/;
    if (stopWords.test(t)) { stopSpeaking(); confirmRef.current = null; viewVoiceRef.current?.stop?.(); say("De acuerdo. Te escucho."); return; }

    // 2. Pregunta de sí o no pendiente
    if (confirmRef.current) {
      const c = confirmRef.current;
      if (isYes(t)) { confirmRef.current = null; playSound("confirm", s); buzzKind.confirm(s); c.onYes(); return; }
      if (isNo(t)) { confirmRef.current = null; playSound("back", s); (c.onNo ?? (() => say("Entendido, no lo hago. ¿Qué quieres hacer ahora?")))(); return; }
      if (!/\b(menu|repite|opciones)\b/.test(t)) { say(`Necesito que respondas sí o no. ${c.question}`); return; }
      confirmRef.current = null;
    }

    // 3. La pantalla está esperando un dato (dictado, nombre, teléfono…)
    if (capturing && viewVoiceRef.current) { await viewVoiceRef.current.handle(text, t); return; }

    // 4. Órdenes globales
    if (/\b(repite|repitelo|repetir|otra vez|no entendi|que dijiste|como dijiste)\b/.test(t) && lastAssistantRef.current) { say(lastAssistantRef.current); return; }
    if (/\bmenu\b|^(inicio|volver|atras|regresar|volver atras|ir al inicio|pantalla principal)$/.test(t)) { go("home", viewPrompt("home", promptCtx())); return; }
    if (/\b(opciones|que puedo hacer|que puedo decir|que hago|ayuda|instrucciones|comandos)\b/.test(t)) { say(viewPrompt(cur, { ...promptCtx(), mode: "guiado" })); return; }
    if (/\b(apaga|desactiva|cierra)\b.*\bmicrofono\b|deja de escuchar del todo|no me escuches nada/.test(t)) {
      say("Apago el micrófono. Para volver a hablar conmigo, toca la pantalla en cualquier lugar.", { listen: false }); setSession("sleep"); return;
    }
    if (/\b(duermete|descansa|deja de escuchar|no me escuches|modo reposo|reposo|en espera|modo espera|pausa la escucha|apagate|hasta luego sam)\b/.test(t) && !capturing) {
      viewVoiceRef.current?.stop?.();
      say(`Me quedo en espera. Cuando me necesites, solo di: ${ASSISTANT}.`, { listen: false, onDone: () => standbyRef.current() }); return;
    }
    if (/\b(emergencia|auxilio|socorro|sos)\b/.test(t) && !/\bcontacto/.test(t)) { sos(); return; }
    if (/\b(cierra|cerrar|salir de)\b.*\b(app|aplicacion)\b/.test(t)) {
      const app = (navigator as Navigator & { app?: { exitApp?: () => void } }).app;
      say("Hasta pronto. Cuídate mucho.", { listen: false, onDone: () => app?.exitApp?.() });
      if (!app?.exitApp) setSession("sleep");
      return;
    }
    if (/\b(donde estoy|en que pantalla|que pantalla)\b/.test(t) && !["navigate", "home-space"].includes(cur)) {
      say(`Estás en ${VIEW_NAMES[cur]}. Di opciones para saber qué puedes hacer aquí, o menú para volver.`); return;
    }

    // Ajustes por voz (en cualquier pantalla)
    const adjust = (patch: Partial<FullSettings>, msg: string) => {
      updateSettings(patch, msg);
      playSound("confirm", s); buzzKind.confirm(s);
      setTimeout(() => say(msg), 60);
    };
    if (/mas despacio|habla despacio|mas lento|habla lento/.test(t)) return adjust({ rate: Math.max(0.6, +(s.rate - 0.15).toFixed(2)) }, "Claro, hablo más despacio desde ahora. ¿Mejor así?");
    if (/mas rapido|habla rapido|mas deprisa/.test(t)) return adjust({ rate: Math.min(1.6, +(s.rate + 0.15).toFixed(2)) }, "Perfecto, un poco más rápido. ¿Se me entiende bien?");
    if (/\b(sube|subir|aumenta)\b.*\bvolumen\b|mas fuerte|mas alto/.test(t)) return adjust({ volume: Math.min(1, +(s.volume + 0.2).toFixed(2)) }, s.volume >= 1 ? "Ya estoy al volumen máximo de la app. Puedes subir el volumen del teléfono con sus botones." : "He subido mi volumen.");
    if (/\b(baja|bajar|reduce)\b.*\bvolumen\b|mas bajo|mas suave/.test(t)) return adjust({ volume: Math.max(0.2, +(s.volume - 0.2).toFixed(2)) }, "He bajado mi volumen.");
    if (/voz femenina|voz de mujer/.test(t)) return adjust({ voiceGender: "femenina" }, "Ahora uso voz femenina, si el teléfono la tiene. ¿Te gusta así?");
    if (/voz masculina|voz de hombre/.test(t)) return adjust({ voiceGender: "masculina" }, "Ahora uso voz masculina, si el teléfono la tiene. ¿Te gusta así?");
    if (/letra mas grande|texto mas grande|aumenta.*(texto|letra)/.test(t)) return adjust({ textSize: Math.min(4, s.textSize + 1) }, "He aumentado el tamaño del texto en la pantalla.");
    if (/letra mas pequena|texto mas pequeno/.test(t)) return adjust({ textSize: Math.max(1, s.textSize - 1) }, "He reducido el tamaño del texto.");
    if (/alto contraste oscuro|modo oscuro/.test(t)) return adjust({ contrast: "hc-oscuro" }, "Alto contraste oscuro activado.");
    if (/alto contraste/.test(t)) return adjust({ contrast: "hc-claro" }, "Alto contraste claro activado.");
    if (/contraste normal/.test(t)) return adjust({ contrast: "normal" }, "Contraste normal activado.");
    if (/modo experto/.test(t)) return adjust({ mode: "experto" }, "Modo experto activado: instrucciones breves.");
    if (/modo independiente/.test(t)) return adjust({ mode: "independiente" }, "Modo independiente activado: menos explicaciones.");
    if (/modo guiado/.test(t)) return adjust({ mode: "guiado" }, "Modo guiado activado: te explicaré cada paso con calma.");
    if (/(apaga|quita|desactiva|sin).*(sonido|tono)/.test(t)) return adjust({ soundOn: false }, "Sonidos desactivados. Ojo: tampoco oirás el tono que indica cuándo hablar. Mi voz sigue activa.");
    if (/(activa|enciende|pon).*(sonido|tono)/.test(t)) return adjust({ soundOn: true }, "Sonidos activados.");
    if (/(apaga|quita|desactiva|sin).*vibraci/.test(t)) return adjust({ vibration: false }, "Vibración desactivada.");
    if (/(activa|enciende|pon).*vibraci/.test(t)) return adjust({ vibration: true }, "Vibración activada.");

    // 5. Menú por número desde cualquier pantalla (en Aprender, del 1 al 6 eligen el audio)
    const n = parseNumber(text);
    if (!(cur === "learn" && n && n <= LEARNING.length)) {
      const item = n ? MENU.find((m) => m.n === n) : undefined;
      if (item) { go(item.view); return; }
      if (n && (cur === "home" || cur === "help")) { say(`No tengo la opción ${n}. Di un número del uno al diez.`); return; }
    }

    // 6. Órdenes propias de la pantalla actual
    if (viewVoiceRef.current) {
      const handled = await viewVoiceRef.current.handle(text, t);
      if (handled) return;
    }

    // 7. Cerebro conversacional
    setOrb("thinking"); playSound("think", s);
    setChats((c) => [...c, { role: "user", text, time: nowTime() }]);
    void apiPost({ action: "addChat", role: "user", content: text });
    const ctxRooms: RoomLite[] = rooms.map((r) => ({ name: r.name, roomType: r.roomType, landmarks: r.landmarks, furniture: r.furniture, isEntry: r.isEntry }));
    let reply = brainReply(text, { rooms: ctxRooms, connections: conns, currentRoom, userName: userName || undefined, mode: s.mode, historyCount: history.length });

    if (!reply.action?.view) {
      // IA opcional del servidor (solo para conversación, no para navegar)
      try {
        const controller = new AbortController();
        const to = setTimeout(() => controller.abort(), 6000);
        const res = await fetch("/api/chat", {
          method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [...chats.slice(-8).map((m) => ({ role: m.role, content: m.text })), { role: "user", content: text }],
            context: `La persona es ciega y usa la app solo con la voz. Está en ${currentRoom}. Habitaciones: ${ctxRooms.map((r) => r.name).join(", ")}. Modo: ${s.mode}. Responde breve y termina con una pregunta.`,
          }),
        });
        clearTimeout(to);
        const j = await res.json();
        if (j.mode === "ai" && j.text) reply = { ...reply, text: j.text };
      } catch { /* cerebro local */ }
    }

    setChats((c) => [...c, { role: "assistant", text: reply.text, time: nowTime() }]);
    void apiPost({ action: "addChat", role: "assistant", content: reply.text });
    if (reply.action?.cmd) pendingViewCmd = reply.action.cmd;
    if (reply.action?.view && reply.action.view !== cur) { go(reply.action.view, reply.text, reply.action.cmd ? { listen: false } : undefined); return; }
    if (reply.action?.cmd && viewVoiceRef.current) { const cmd = pendingViewCmd; pendingViewCmd = null; await viewVoiceRef.current.handle(cmd!, cmd!); return; }
    say(reply.text, { alert: reply.mood === "alert" });
  }, [apiPost, chats, conns, currentRoom, go, history.length, promptCtx, rooms, say, setSession, sos, updateSettings, userName]);
  processUserTextRef.current = (txt: string) => { void processUserText(txt); };

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [chats, interim]);

  /* ---------- Arranque: la voz habla en cuanto se abre la app ---------- */
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      let savedOwner = localStorage.getItem("te-owner");
      if (!savedOwner) { savedOwner = `guest-${Math.random().toString(36).slice(2, 8)}`; localStorage.setItem("te-owner", savedOwner); }
      const savedName = localStorage.getItem("te-name") || "";
      setOwnerKey(savedOwner); setUserName(savedName);
      dataRef.current = { ...dataRef.current, userName: savedName };
      const j = await loadData(savedOwner);
      const hasRooms = j ? (j.rooms ?? []).length > 0 : JSON.parse(localStorage.getItem("te-data") || "{}").rooms?.length > 0;
      if (!hasRooms && !localStorage.getItem("te-seeded")) {
        localStorage.setItem("te-seeded", "1");
        const created: Room[] = [];
        if (j) {
          for (const r of SEED_ROOMS) {
            try {
              const res = await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "addRoom", ownerKey: savedOwner, ...r }) });
              const jj = await res.json();
              if (jj.room) created.push(jj.room);
            } catch { /* noop */ }
          }
          for (const [a, b] of SEED_CONNS) {
            try { await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "addConnection", ownerKey: savedOwner, fromRoom: a, toRoom: b }) }); } catch { /* noop */ }
          }
        }
        if (created.length) { setRooms(created); setCurrentRoom(created[0].name); }
        else { setRooms(SEED_ROOMS.map((r, i) => ({ ...r, id: -(i + 1) }))); setConns(SEED_CONNS.map(([fromRoom, toRoom], i) => ({ id: -(i + 1), fromRoom, toRoom }))); }
      }
      await whenDeviceReady();
      await voicesReady();
      if (cancelled) return;
      setSession("active");
      setTimeout(() => welcome(), 250);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Al salir de la app se calla; al volver, saluda y sigue escuchando */
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) { sayIdRef.current++; stopSpeaking(); stopRecognition(); setOrb("idle"); return; }
      if (sessionRef.current === "standby") { setTimeout(() => standbyRef.current(), 400); return; }
      if (sessionRef.current === "active") {
        silenceRef.current = 0;
        setTimeout(() => say(`Aquí estoy. Estás en ${VIEW_NAMES[viewRef.current]}. ¿Qué quieres hacer? Di opciones si necesitas ayuda.`), 500);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [say, stopRecognition]);

  /* Un toque en cualquier lugar: desbloquea la voz, despierta o ejecuta la acción pendiente */
  const onTapAnywhere = () => {
    const act = tapActionRef.current; tapActionRef.current = null;
    setTapText("");
    silenceRef.current = 0;
    setSession("active");
    playSound("confirm", settingsRef.current);
    if (act) { act(); return; }
    if (!welcomedRef.current) { welcome(); return; }
    say(`Aquí estoy. Estás en ${VIEW_NAMES[viewRef.current]}. ¿Qué quieres hacer? Di opciones si necesitas ayuda.`);
  };

  const onOrb = () => {
    if (orb === "speaking") { sayIdRef.current++; stopSpeaking(); setOrb("idle"); setSession("active"); listen(); }
    else if (orb === "listening") { stopAll(); setStatusMsg("Escucha en pausa. Toca el orbe para hablar."); }
    else { silenceRef.current = 0; setSession("active"); listen(); }
  };

  /* Respuesta visual inmediata a cada toque: onda en el punto tocado e inclinación 3D en las tarjetas */
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("button, .chip, label.tap") as HTMLElement | null;
      if (!el || el.classList.contains("orb-core") || el.classList.contains("no-press") || (el as HTMLButtonElement).disabled) return;
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      el.style.setProperty("--mx", `${(x / r.width) * 100}%`); el.style.setProperty("--my", `${(y / r.height) * 100}%`);
      if (el.classList.contains("tilt")) {
        el.style.setProperty("--ry", `${(x / r.width - 0.5) * 12}deg`); el.style.setProperty("--rx", `${(0.5 - y / r.height) * 12}deg`);
      }
      if (motionOff()) return;
      const host = document.createElement("span"); host.className = "fx-ripple"; host.setAttribute("aria-hidden", "true");
      const dot = document.createElement("i"); const d = Math.max(r.width, r.height) * 2.2;
      dot.style.setProperty("--d", `${d}px`); dot.style.setProperty("--x", `${x}px`); dot.style.setProperty("--y", `${y}px`);
      host.appendChild(dot); el.appendChild(host);
      window.setTimeout(() => host.remove(), 650);
    };
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const particles = useMemo(() => Array.from({ length: 16 }, (_, i) => ({
    left: `${(i * 61) % 100}%`, size: 4 + ((i * 37) % 10), dur: 18 + ((i * 13) % 22), delay: -(i * 3.7),
  })), []);

  const contrastClass = settings.contrast === "hc-claro" ? "hc-light" : settings.contrast === "hc-oscuro" ? "hc-dark" : "";
  const fsClass = `fs-${settings.textSize}`;
  const viewProps = { settings, say, stopAll, kit };

  /* ============ Render de vistas ============ */
  return (
    <div className={`${contrastClass} ${fsClass} ${settings.reduceMotion ? "reduce-motion" : ""} min-h-screen relative`}>
      <a href="#contenido" className="skip-link">Saltar al contenido principal</a>
      <div className="te-bg" aria-hidden>
        <span className="aurora a1" /><span className="aurora a2" />
        {particles.map((p, i) => (
          <span key={i} className="particle" style={{ left: p.left, bottom: "-20px", width: p.size, height: p.size, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }} />
        ))}
      </div>

      <div className="relative z-10 mx-auto max-w-[560px] min-h-screen flex flex-col px-4 pb-28 pt-4 sm:max-w-[640px]">
        <main id="contenido" tabIndex={-1} className="flex-1 flex flex-col outline-none">
          <AppHeader
            userName={userName} clock={clock} orb={orb} settings={settings}
            onSettings={() => go("settings")} onHome={() => go("home")} onStop={stopAll} dbOnline={dbOnline} onSOS={sos}
          />
          {/* Cada pantalla entra con una transición suave y sus tarjetas aparecen escalonadas */}
          <div key={view} className="view-stage flex-1 flex flex-col">
          {view === "home" && (
            <HomeDashboard
              userName={userName} clock={clock} orb={orb} interim={interim} lastHeard={lastHeard} statusMsg={statusMsg}
              settings={settings} onOrb={onOrb} onGo={(v) => go(v)} currentRoom={currentRoom} recognitionOk={recognitionSupported()} speechOk={speechSupported()}
            />
          )}
          {view === "auth" && (
            <AuthView
              settings={settings} say={say} stopAll={stopAll}
              onDone={async (name, owner) => {
                setUserName(name); setOwnerKey(owner);
                localStorage.setItem("te-owner", owner); localStorage.setItem("te-name", name);
                await loadData(owner);
                playSound("success", settings); buzzKind.success(settings);
                go("home", `Listo, ${name.split(" ")[0]}. ${viewPrompt("home", promptCtx())}`);
              }}
              onGuest={() => go("home")}
              onBack={() => go("home")}
            />
          )}
          {view === "chat" && (
            <ChatView
              chats={chats} interim={interim} orb={orb} settings={settings}
              onListen={() => { silenceRef.current = 0; listen(); }} onStop={stopAll} onSend={(t) => void processUserText(t)}
              onSuggest={(t) => void processUserText(t)} onQuick={(v) => go(v)}
              chatEndRef={chatEndRef} statusMsg={statusMsg}
            />
          )}
          {view === "read" && <ReadView {...viewProps} apiPost={apiPost} />}
          {view === "objects" && <ObjectsView {...viewProps} apiPost={apiPost} />}
          {view === "colors" && <ColorsView {...viewProps} apiPost={apiPost} />}
          {view === "home-space" && (
            <HomeSpaceView
              {...viewProps} rooms={rooms} conns={conns} currentRoom={currentRoom} setCurrentRoom={setCurrentRoom} apiPost={apiPost}
              setRooms={setRooms} setConns={setConns} contacts={contacts} setContacts={setContacts} callNumber={callNumber}
            />
          )}
          {view === "navigate" && (
            <NavigateView
              {...viewProps} apiPost={apiPost} dests={dests} setDests={setDests} contacts={contacts} rooms={rooms}
              homeCoords={JSON.parse(localStorage.getItem("te-home-coords") || "null")}
              onSaveHomeCoords={(c) => localStorage.setItem("te-home-coords", JSON.stringify(c))}
            />
          )}
          {view === "messages" && <MessagesView {...viewProps} interim={interim} apiPost={apiPost} contacts={contacts} />}
          {view === "learn" && <LearnView {...viewProps} />}
          {view === "history" && (
            <HistoryView history={history} setHistory={setHistory} {...viewProps} apiPost={apiPost}
              onClearChats={async () => { setChats([]); await apiPost({ action: "clearChats" }); }} />
          )}
          {view === "settings" && (
            <SettingsView {...viewProps} updateSettings={updateSettings}
              onBack={() => go("home")} onAccount={() => go("auth")} hasSession={Boolean(userName)}
              contacts={contacts} setContacts={setContacts} apiPost={apiPost} listen={() => { silenceRef.current = 0; listen(); }} />
          )}
          {view === "help" && <HelpView settings={settings} onGo={(v) => go(v)} />}
          </div>
        </main>
      </div>

      {/* Barra inferior de navegación (para quien acompaña y mira la pantalla) */}
      <nav aria-label="Navegación principal" className="fixed bottom-0 inset-x-0 z-40">
        <div className="mx-auto max-w-[560px] px-3 pb-3">
          <div className="glass rounded-[26px] p-2 relative grid grid-cols-6 shadow-2xl" role="list">
            {/* Indicador que se desliza hasta la sección activa */}
            <span className="nav-pill" aria-hidden style={{ width: "calc((100% - 16px) / 6)", transform: `translateX(${Math.max(0, NAV_ITEMS.findIndex(([v]) => v === view)) * 100}%)`, opacity: NAV_ITEMS.some(([v]) => v === view) ? 1 : 0 }} />
            {NAV_ITEMS.map(([v, icon, label]) => (
              <button key={v} type="button" onClick={() => go(v)} aria-label={`Ir a ${label}`} aria-current={view === v ? "page" : undefined}
                className={`nav-item tap relative z-[1] flex flex-col items-center justify-center px-1 rounded-2xl min-w-0 ${view === v ? "text-white" : "text-[#49336D]"}`}>
                <span className="nav-ico text-xl leading-none" aria-hidden>{icon}</span>
                <span className="text-[11px] font-extrabold mt-0.5 whitespace-nowrap">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Pantalla completa táctil: solo aparece si el navegador exige un toque o la app está en reposo */}
      {(session === "needTap" || session === "sleep" || session === "boot" || session === "standby") && (
        <button type="button" onClick={session === "boot" ? undefined : onTapAnywhere}
          className="no-press fade-in fixed inset-0 z-[100] w-full h-full flex flex-col items-center justify-center text-center px-8 bg-[#2b1d44]/90 backdrop-blur-sm text-white"
          aria-label={session === "boot" ? "Preparando la voz" : session === "standby" ? `En espera. Di ${ASSISTANT} para despertarme, o toca la pantalla` : session === "sleep" ? `Micrófono apagado. Toca en cualquier lugar para volver a hablar con ${ASSISTANT}` : tapText || "Toca en cualquier lugar para empezar"}>
          <span className="logo-breathe pop-in"><Logo size={110} light /></span>
          <span className="text-5xl font-black mt-5 tracking-wide">{ASSISTANT}</span>
          <span className="text-sm font-extrabold mt-1 tracking-[.3em] text-[#DCCCF5]">TE ESCUCHO</span>
          <span className="text-xl font-bold mt-4 text-[#BCE9E4] max-w-sm leading-snug">
            {session === "boot" ? "Preparando la voz…" : session === "standby" ? `En espera. Di «${ASSISTANT}» y vuelvo.` : session === "sleep" ? "Micrófono apagado. Toca en cualquier lugar para volver a hablar conmigo." : tapText || "Toca en cualquier lugar para empezar."}
          </span>
          {session === "standby" && <span className="standby-ripple mt-8 text-6xl" aria-hidden><i /><i /><i /><span className="logo-breathe">🎙️</span></span>}
          {(session === "sleep" || session === "needTap") && <span className="standby-ripple mt-8 text-6xl" aria-hidden><i /><i /><span className="animate-pulse">👆</span></span>}
        </button>
      )}
      <div key={`wipe-${view}`} className="view-wipe" aria-hidden />
      <FxToast view={view} />
      {/* Sin aria-live: la app ya lo dice en voz alta; con TalkBack se oiría dos veces */}
    </div>
  );
}

const NAV_ITEMS: [ViewKey, string, string][] = [
  ["home", "⌂", "Inicio"], ["chat", "💬", "Conversar"], ["read", "📄", "Leer"],
  ["home-space", "🏠", "Mi casa"], ["navigate", "🧭", "Calle"], ["settings", "⚙️", "Ajustes"],
];

/** Confirmación visual breve cuando una acción se completa (acompaña al sonido de éxito). */
function FxToast({ view }: { view: ViewKey }) {
  const [k, setK] = useState(0);
  const viewRef = useRef(view); viewRef.current = view;
  useEffect(() => {
    let timer = 0;
    const on = (e: Event) => {
      // En Objetos la confirmación ya se ve en los recuadros de la cámara
      if ((e as CustomEvent).detail !== "success" || viewRef.current === "objects") return;
      setK((n) => n + 1); window.clearTimeout(timer); timer = window.setTimeout(() => setK(0), 1900);
    };
    window.addEventListener("te-sonido", on);
    return () => { window.removeEventListener("te-sonido", on); window.clearTimeout(timer); };
  }, []);
  if (!k) return null;
  return (
    <div key={k} className="fx-toast" aria-hidden>
      <span className="chk"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
      ¡Listo!
    </div>
  );
}

/** Sam en pequeño, en la cabecera de todas las pantallas: refleja su estado y celebra con la persona. */
function SamMini({ state }: { state: OrbState }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const burst = () => { if (ref.current) samBurst(ref.current, 22); };
    const onSound = (e: Event) => { if ((e as CustomEvent).detail === "success") burst(); };
    window.addEventListener("te-sam-reaccion", burst); window.addEventListener("te-sonido", onSound);
    return () => { window.removeEventListener("te-sam-reaccion", burst); window.removeEventListener("te-sonido", onSound); };
  }, []);
  return <span ref={ref} className={`sam-mini m-${state}`} aria-hidden><s /><b /></span>;
}

/* ============ Cabecera ============ */
function AppHeader({ userName, clock, orb, settings, onSettings, onHome, onStop, dbOnline, onSOS }: {
  userName: string; clock: string; orb: OrbState; settings: FullSettings;
  onSettings: () => void; onHome: () => void; onStop: () => void; dbOnline: boolean | null; onSOS: () => void;
}) {
  const stateLabel = { idle: "En reposo, escuchándote cuando quieras", listening: "Escuchando…", thinking: "Pensando…", speaking: "Hablando", alert: "Alerta" }[orb];
  return (
    <header className="glass rounded-[24px] px-4 py-3 mb-4 flex items-center gap-3 card-in">
      <button type="button" onClick={onHome} className="flex items-center gap-2 min-h-[52px]" aria-label="TE ESCUCHO, ir al inicio">
        <Logo size={44} />
        <span className="text-left leading-tight">
          <span className="block font-black tracking-wide text-[#49336D] text-lg">TE ESCUCHO</span>
          <span className="block text-xs font-bold text-[#7655A6]">con {ASSISTANT}</span>
        </span>
      </button>
      <div className="ml-auto flex items-center gap-2">
        <span className="hidden sm:block text-right leading-tight mr-1">
          <span className="block font-extrabold text-[#49336D]">{userName ? `Hola, ${userName.split(" ")[0]}` : "Hola"}</span>
          <span className="block text-xs text-[#7655A6] font-bold">{clock} · {stateLabel}</span>
        </span>
        <SamMini state={orb} />
        {orb === "speaking" && (
          <button type="button" onClick={onStop} className="chip tap px-3 bg-[#49336D] text-white text-sm" aria-label="Detener la voz del asistente">⏹ Detener</button>
        )}
        <button type="button" onClick={onSOS} className="chip tap px-3 bg-[#FDF0E2] text-[#8A4B12] border-2 border-[#F2C894] text-sm" aria-label="Ayuda rápida de emergencia">🆘 Ayuda</button>
        <button type="button" onClick={onSettings} className="tap w-[52px] grid place-items-center rounded-2xl bg-[#EDE4F8] text-[#49336D] text-xl" aria-label="Abrir ajustes y accesibilidad">⚙️</button>
        <span className="sr-only">Estado del asistente: {stateLabel}. Base de datos: {dbOnline === null ? "comprobando" : dbOnline ? "conectada" : "sin conexión, guardando en este dispositivo"}. {settings.mode === "guiado" ? "Modo guiado" : settings.mode === "experto" ? "Modo experto" : "Modo independiente"}.</span>
      </div>
    </header>
  );
}

/* ============ Orbe del asistente ============ */
const EQ_BARS = Array.from({ length: 28 }, (_, k) => k);

function Orb({ state, level, onClick, size = 190 }: { state: OrbState; level: number; onClick: () => void; size?: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLSpanElement>(null);
  const eqRef = useRef<HTMLSpanElement>(null);
  useSamReactions(wrapRef, auraRef, size, eqRef);
  const scale = state === "listening" ? 1 + level * 0.22 : state === "speaking" ? 1.06 : 1;
  const label = state === "listening" ? "Te escucho. Pulsa para detener la escucha" : state === "speaking" ? "Estoy hablando. Pulsa para interrumpirme" : state === "thinking" ? "Estoy pensando tu respuesta" : `Hablar con ${ASSISTANT}. Pulsa y háblame`;
  const coreState = state === "idle" ? "orb-idle" : state === "thinking" ? "orb-thinking" : state === "alert" ? "orb-alert" : state === "listening" ? "orb-listening" : "orb-speaking";
  const eqR = size / 2 + 20;
  return (
    <div ref={wrapRef} className={`orb-wrap orb-s-${state}`} style={{ width: size + 90, height: size + 90 }} aria-hidden={false}>
      {/* Halo de luz: respira en reposo, late con cada palabra (de Sam o de la persona) */}
      <span ref={auraRef} className="orb-aura" style={{ width: size + 80, height: size + 80 }} aria-hidden />
      {/* Sam flota en 3D: gira despacio, se acerca y se aleja */}
      <div className="orb-float absolute inset-0 grid place-items-center">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`orb-ring ${state === "listening" || state === "speaking" ? "ring-pulse" : ""}`}
            style={{ width: size, height: size, animationDelay: `${i * 0.55}s`, opacity: state === "idle" ? 0.25 : undefined }} />
        ))}
        {/* Ecualizador circular (escucha y habla) */}
        <span ref={eqRef} className="orb-eq" style={{ width: eqR * 2, height: eqR * 2 }} aria-hidden>
          {EQ_BARS.map((k) => (
            <i key={k} style={{ transform: `rotate(${k * (360 / EQ_BARS.length)}deg) translateY(${-eqR}px)` }}>
              <b style={{ animationDelay: `${-((k * 7) % 10) / 10}s`, animationDuration: `${0.7 + ((k * 3) % 5) / 10}s` }} />
            </i>
          ))}
        </span>
        {/* Anillos tridimensionales: pasan por delante y por detrás de Sam */}
        <span className="ring3d r1" style={{ width: size + 58, height: size + 58 }} aria-hidden><span /></span>
        <span className="ring3d r2" style={{ width: size + 30, height: size + 30 }} aria-hidden><span /></span>
        {/* Órbita: una chispa lenta en reposo, tres puntos rápidos cuando piensa */}
        <span className="orb-orbit" style={{ width: size + 24, height: size + 24, inset: "auto" }} aria-hidden><i /><i /><i /></span>
        <button type="button" onClick={onClick} aria-label={label}
          className={`orb-core ${coreState}`}
          style={{ width: size, height: size, transform: `scale(${scale})` }}>
          <span className="orb-shade" aria-hidden />
          <span className="orb-shine" aria-hidden />
          <span className="orb-glint" aria-hidden />
          <span className="orb-reflect" aria-hidden />
          <span className="relative flex flex-col items-center justify-center gap-1 px-4">
            <span className="text-5xl" aria-hidden>🎙️</span>
            <span className="font-black text-lg leading-tight drop-shadow">
              {state === "listening" ? "Te escucho…" : state === "speaking" ? "Hablando" : state === "thinking" ? "Pensando…" : state === "alert" ? "Atención" : "Háblame"}
            </span>
            {state === "listening" && (
              <span className="flex items-end gap-1 h-6" aria-hidden>
                {[0.5, 0.9, 0.65, 1, 0.7].map((d, i) => (
                  <span key={i} className="eq-bar" style={{ height: `${10 + level * 22 * d + 6}px`, animationDelay: `${i * 0.12}s` }} />
                ))}
              </span>
            )}
            {state === "speaking" && (
              <span className="flex items-end gap-1 h-6" aria-hidden>
                {[0.7, 1, 0.55, 0.9, 0.6].map((d, i) => (
                  <span key={i} className="eq-speak" style={{ height: `${Math.round(24 * d)}px`, animationDelay: `${i * 0.14}s` }} />
                ))}
              </span>
            )}
          </span>
        </button>
      </div>
    </div>
  );
}


/* ============ Acceso: crear cuenta / iniciar / recuperar / invitado ============ */
function AuthView({ onDone, onGuest, onBack, settings, say, stopAll }: {
  onDone: (name: string, owner: string) => void; onGuest: () => void; onBack: () => void;
  settings: FullSettings; say: (t: string) => string; stopAll: () => void;
}) {
  const [tab, setTab] = useState<"register" | "login" | "recover">("register");
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const [dictateFor, setDictateFor] = useState("");

  const dictate = (field: "name" | "email" | "password") => {
    setDictateFor(field);
    if (!recognitionSupported()) { setMsg("El dictado por voz no está disponible en este navegador. Escribe el campo o usa la app de Android. También puedes continuar como invitado."); return; }
    stopAll();
    startListening({
      lang: settings.lang, continuous: false,
      onResult: (t, isFinal) => {
        if (!isFinal) return;
        const v = field === "email" ? t.toLowerCase().replace(/\s+/g, "").replace("arroba", "@").replace("punto", ".") : t;
        if (field === "name") setName(v); if (field === "email") setEmail(v); if (field === "password") setPassword(v);
        setDictateFor(""); setMsg(`Escuché: ${v}. Revísalo antes de continuar.`);
        say(`He rellenado el campo con: ${v}. Revísalo por favor.`);
      },
      onEnd: () => setDictateFor(""),
      onError: (m) => { setMsg(m); setDictateFor(""); },
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const action = tab === "register" ? "register" : "login";
      const res = await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, name, email, password }) });
      const j = await res.json();
      if (j.ok && j.user) {
        const owner = `user-${j.user.id}`;
        localStorage.setItem("te-owner", owner);
        onDone(j.user.name, owner);
      } else {
        setMsg(j.error || "No se pudo completar. Puedes continuar como invitado.");
        say(j.error || "No se pudo completar. Puedes continuar como invitado si lo prefieres.");
      }
    } catch {
      // Sin conexión: crear cuenta local en este dispositivo
      if (tab === "register" && name && email.includes("@")) {
        const owner = `local-${email.replace(/[^a-z0-9]/gi, "").slice(0, 18)}`;
        localStorage.setItem("te-owner", owner);
        localStorage.setItem(`te-local-${owner}`, JSON.stringify({ name, email, password }));
        setMsg("Sin conexión con el servidor: tu cuenta se guardó en este dispositivo.");
        onDone(name, owner);
      } else setMsg("Sin conexión. Puedes continuar como invitado y usar todas las funciones básicas.");
    } finally { setBusy(false); }
  };

  const field = (id: string, label: string, value: string, set: (v: string) => void, type = "text", autoComplete = "") => (
    <div>
      <label htmlFor={id} className="block font-extrabold text-[#49336D] mb-1">{label}</label>
      <div className="flex gap-2">
        <input id={id} type={type} value={value} autoComplete={autoComplete} onChange={(e) => set(e.target.value)} className="field flex-1" required={tab !== "recover" || id !== "f-pass"} />
        <button type="button" onClick={() => dictate(id === "f-name" ? "name" : id === "f-email" ? "email" : "password")}
          className="chip tap px-3 bg-[#BCE9E4] text-[#205E57] shrink-0" aria-label={`Dictar ${label} con tu voz`}>
          {dictateFor === (id === "f-name" ? "name" : id === "f-email" ? "email" : "password") ? "🔴 Escuchando…" : "🎙️ Dictar"}
        </button>
      </div>
    </div>
  );

  return (
    <section className="flex-1 flex flex-col py-4" aria-labelledby="auth-title">
      <button type="button" onClick={onBack} className="chip tap self-start px-4 bg-white/15 text-white border border-white/40 mb-3" aria-label="Volver a la pantalla de bienvenida">← Volver</button>
      <div className="glass rounded-[28px] p-5 sm:p-6 card-in">
        <div className="flex items-center gap-3 mb-1">
          <Logo size={52} />
          <div>
            <h1 id="auth-title" className="text-2xl font-black text-[#49336D] leading-tight">Bienvenido a TE ESCUCHO</h1>
            <p className="text-[#7655A6] font-bold text-sm">Tu mundo, sin límites</p>
          </div>
        </div>
        <p className="text-[15px] mt-2">Crear una cuenta es opcional: guarda tu mapa del hogar, tu historial y tus ajustes entre dispositivos. También puedes continuar como invitado.</p>

        <div className="flex gap-2 mt-4" role="tablist" aria-label="Tipo de acceso">
          {([["register", "Crear cuenta"], ["login", "Iniciar sesión"], ["recover", "Recuperar contraseña"]] as const).map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setMsg(""); }}
              className={`chip tap px-3 flex-1 text-sm ${tab === k ? "bg-[#49336D] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`}>{label}</button>
          ))}
        </div>

        {tab === "recover" ? (
          <form onSubmit={(e) => { e.preventDefault(); setMsg(email.includes("@") ? `Si existe una cuenta con ${email}, recibirás las instrucciones de recuperación. Por seguridad no enviamos correos desde esta versión de demostración: crea una nueva cuenta o continúa como invitado.` : "Escribe un correo válido para recuperar tu contraseña."); }} className="space-y-4 mt-4">
            {field("f-email", "Correo electrónico", email, setEmail, "email", "email")}
            <button type="submit" className="btn-primary tap w-full py-3.5 text-lg">Enviar instrucciones</button>
          </form>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="space-y-4 mt-4">
            {tab === "register" && field("f-name", "Nombre completo", name, setName, "text", "name")}
            {field("f-email", "Correo electrónico", email, setEmail, "email", "email")}
            {field("f-pass", "Contraseña (mínimo 4 caracteres)", password, setPassword, "password", tab === "login" ? "current-password" : "new-password")}
            <button type="submit" disabled={busy} className="btn-primary tap w-full py-3.5 text-lg disabled:opacity-60" aria-label={tab === "register" ? "Crear mi cuenta" : "Iniciar sesión"}>
              {busy ? "Un momento…" : tab === "register" ? "Crear cuenta" : "Iniciar sesión"}
            </button>
          </form>
        )}

        {msg && <p role="alert" className="mt-3 rounded-2xl bg-[#EDE4F8] border-2 border-[#DCCCF5] px-4 py-3 font-bold text-[#49336D]">{msg}</p>}

        <button type="button" onClick={() => { playSound("confirm", settings); onGuest(); }} className="btn-teal tap w-full py-3.5 text-lg mt-4" aria-label="Continuar como invitado, sin registrarse">
          Continuar como invitado
        </button>
        <p className="text-sm text-[#7655A6] font-semibold mt-3 text-center">Como invitado puedes usar voz, lectura, objetos, colores, tu hogar, orientación, mensajes y aprendizaje.</p>
      </div>
    </section>
  );
}

/* ============ Panel principal ============ */
const MODULE_ICONS: Partial<Record<ViewKey, string>> = {
  read: "📄", objects: "👁️", colors: "🎨", "home-space": "🏠", navigate: "🧭", messages: "✉️", learn: "🎧", history: "🕘", settings: "⚙️", chat: "💬",
};

function HomeDashboard({ userName, clock, orb, interim, lastHeard, statusMsg, settings, onOrb, onGo, currentRoom, recognitionOk, speechOk }: {
  userName: string; clock: string; orb: OrbState; interim: string; lastHeard: string; statusMsg: string;
  settings: FullSettings; onOrb: () => void; onGo: (v: ViewKey) => void; currentRoom: string; recognitionOk: boolean; speechOk: boolean;
}) {
  const hour = new Date().getHours();
  const part = hour < 6 ? "Buenas noches" : hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  return (
    <section aria-labelledby="dash-title">
      <h1 id="dash-title" className="sr-only">Menú principal de TE ESCUCHO, con tu asistente {ASSISTANT}</h1>
      <div className="glass-dark border-glow rounded-[28px] px-5 pt-5 pb-4 text-center card-in">
        {/* Luz ambiental y destello que cruza el panel */}
        <span className="flare" aria-hidden><span className="ambient l1" /><span className="ambient l2" /></span>
        <p className="text-[#BCE9E4] font-extrabold"><span className="type-in">{part}{userName ? `, ${userName.split(" ")[0]}` : ""} · {clock}</span></p>
        <p className="sr-only">Estás en: {currentRoom} · Modo {settings.mode} · Solo voz</p>
        {/* Escenario de Sam: la cámara se acerca cuando escucha y se aleja cuando piensa */}
        <div className={`sam-stage st-${orb} -my-1`}>
          <div className="sam-cam relative w-full flex justify-center">
            <Orb state={orb} level={0} onClick={onOrb} size={176} />
            <span className="float-chip f1" aria-hidden><span className="dot" />📍 {currentRoom}</span>
            <span className="float-chip f2" aria-hidden>Modo {settings.mode}</span>
            <span className="float-chip f3 state" aria-hidden><span className="dot" />{{ idle: "Lista", listening: "Escuchando", thinking: "Pensando", speaking: "Hablando", alert: "Atención" }[orb]}</span>
            <span className="float-chip f4" aria-hidden>🎙️ Solo voz</span>
          </div>
        </div>
        <p className="text-white font-black text-xl -mt-3">
          {orb === "listening" ? (interim || "Te escucho… habla ahora") : orb === "speaking" ? `${ASSISTANT} está hablando…` : orb === "thinking" ? <>Un momento, estoy pensando<Dots /></> : `Habla después del tono · o di «${ASSISTANT}»`}
        </p>
        <p className="text-[#DCCCF5] font-semibold text-sm mt-1">Di un número, «menú», «opciones», «repite» o «detente»</p>
        {lastHeard && orb !== "listening" && <p className="text-[#BCE9E4] text-sm mt-1 font-semibold">Escuché: “{lastHeard}”</p>}
        {statusMsg && orb === "speaking" && <p key={statusMsg} className="sam-bubble bubble-in text-white/90 text-sm mt-3 line-clamp-3">{statusMsg}</p>}
        {!recognitionOk && <p className="text-[#FFD9C2] text-sm font-bold mt-1">Este navegador no puede escuchar. Usa Google Chrome o la app de Android.</p>}
        {!speechOk && <p className="text-[#FFD9C2] text-sm font-bold mt-1">La voz hablada no está disponible en este navegador.</p>}
      </div>

      <h2 className="text-white font-black text-lg mt-5 mb-2 px-1">Opciones (di el número)</h2>
      <div className="grid grid-cols-2 gap-3">
        {MENU.map((m, i) => (
          <button key={m.view} type="button" onClick={() => onGo(m.view)} aria-label={`${m.n}. ${m.name}: ${m.desc}`}
            className={`glass tap tilt rounded-[22px] p-4 text-left card-in ${m.view === "home-space" ? "col-span-2" : ""}`} style={{ animationDelay: `${i * 0.05}s` }}>
            <span className="flex items-center gap-2">
              <span className="num-badge w-9 h-9 rounded-full bg-[#49336D] text-white font-black grid place-items-center shrink-0" aria-hidden>{m.n}</span>
              <span className="ico text-2xl" aria-hidden>{MODULE_ICONS[m.view]}</span>
            </span>
            <span className="block font-black text-[#49336D] mt-1 leading-tight">{m.name}</span>
            <span className="block text-sm font-semibold text-[#7655A6] leading-snug">{capFirst(m.desc)}</span>
          </button>
        ))}
      </div>

      <div className="glass rounded-[24px] p-4 mt-4 card-in">
        <p className="font-black text-[#49336D]">🎙️ Siempre puedes decir</p>
        <div className="flex flex-wrap gap-2 mt-2">
          {["Menú", "Opciones", "Repite", "Detente", "Más despacio", "Emergencia", "Duérmete"].map((s) => (
            <span key={s} className="chip px-3 py-1.5 bg-[#EDE4F8] text-[#49336D] text-sm">{s}</span>
          ))}
        </div>
        <p className="text-sm font-semibold text-[#7655A6] mt-2">Si no respondes durante un rato, quedo en reposo; un toque en cualquier lugar me despierta.</p>
      </div>
    </section>
  );
}

/* ============ Conversar ============ */
function ChatView({ chats, interim, orb, onListen, onStop, onSend, onSuggest, onQuick, chatEndRef, statusMsg }: {
  chats: ChatMsg[]; interim: string; orb: OrbState; settings: FullSettings;
  onListen: () => void; onStop: () => void; onSend: (t: string) => void; onSuggest: (t: string) => void;
  onQuick: (v: ViewKey) => void; chatEndRef: React.RefObject<HTMLDivElement | null>; statusMsg: string;
}) {
  const [draft, setDraft] = useState("");
  const submit = (e: React.FormEvent) => { e.preventDefault(); const t = draft.trim(); if (!t) return; setDraft(""); onSend(t); };
  return (
    <section aria-labelledby="chat-title" className="flex flex-col">
      <h1 id="chat-title" className="text-white font-black text-2xl px-1">Conversar con {ASSISTANT}</h1>
      <p className="text-[#DCCCF5] font-semibold px-1 mb-3">Habla con naturalidad después del tono. Di «menú» para volver, «repite» o «detente» cuando lo necesites.</p>

      <div className="glass rounded-[26px] p-4 flex flex-col gap-3 min-h-[300px] max-h-[52vh] overflow-y-auto nice-scroll" role="log" aria-label={`Conversación con ${ASSISTANT}`}>
        {chats.length === 0 && (
          <div className="text-center py-8">
            <Logo size={72} />
            <p className="font-extrabold text-[#49336D] mt-2">Hola, soy {ASSISTANT}.</p>
            <p className="text-[#7655A6] font-semibold">Háblame después del tono,<br />o escribe tu mensaje abajo.</p>
          </div>
        )}
        {chats.map((m, i) => (
          <div key={i} className={`max-w-[88%] rounded-[20px] px-4 py-3 ${m.role === "user" ? "self-end bg-[#49336D] text-white rounded-br-md" : "self-start bg-[#EDE4F8] text-[#35313D] rounded-bl-md border border-[#DCCCF5]"}`}>
            <p className="text-[11px] font-black opacity-70 mb-0.5">{m.role === "user" ? "TÚ" : ASSISTANT.toUpperCase()} · {m.time}</p>
            <p className="leading-snug">{m.text}</p>
          </div>
        ))}
        {interim && (
          <div className="self-end max-w-[88%] rounded-[20px] rounded-br-md px-4 py-3 bg-[#55BDB2] text-white opacity-80">
            <p className="text-[11px] font-black mb-0.5">ESCUCHÁNDOTE…</p><p>{interim}</p>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>
      <p className="sr-only">{statusMsg}</p>

      <div className="flex flex-wrap gap-2 mt-3" aria-label="Sugerencias para hablar">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" onClick={() => onSuggest(s)} className="chip tap px-3 bg-white/90 text-[#49336D] text-sm shadow" aria-label={`Decir: ${s}`}>{s}</button>
        ))}
      </div>

      <div className="flex items-center gap-2 mt-3">
        <button type="button" onClick={orb === "listening" || orb === "speaking" ? onStop : onListen}
          className={`tap rounded-full w-[64px] h-[64px] shrink-0 grid place-items-center text-2xl text-white shadow-xl ${orb === "listening" ? "bg-[#55BDB2] animate-pulse" : orb === "speaking" ? "bg-[#7655A6]" : "bg-[#49336D]"}`}
          aria-label={orb === "listening" ? "Detener la escucha" : orb === "speaking" ? "Interrumpir al asistente" : `Hablar con ${ASSISTANT}`}>
          {orb === "listening" || orb === "speaking" ? "⏹" : "🎙️"}
        </button>
        <form onSubmit={submit} className="flex-1 flex gap-2">
          <label htmlFor="chat-input" className="sr-only">Escribe tu mensaje para {ASSISTANT}</label>
          <input id="chat-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Escribe o habla…" className="field flex-1 !rounded-full" />
          <button type="submit" className="btn-primary tap px-5 !rounded-full" aria-label="Enviar mensaje escrito">Enviar</button>
        </form>
      </div>

      <h2 className="text-white font-black mt-4 mb-2 px-1">Acciones rápidas</h2>
      <div className="flex flex-wrap gap-2">
        {([["read", "📄 Leer un texto"], ["objects", "👁️ Reconocer objeto"], ["home-space", "🏠 Ir a una habitación"], ["navigate", "🧭 Orientarme"], ["learn", "🎧 Escuchar un audiolibro"]] as [ViewKey, string][]).map(([v, l]) => (
          <button key={v} type="button" onClick={() => onQuick(v)} className="chip tap px-4 bg-white/90 text-[#49336D] shadow" aria-label={l}>{l}</button>
        ))}
      </div>
    </section>
  );
}

interface ViewBase { settings: FullSettings; say: SayFn; stopAll: () => void; kit: VoiceKit }
type ApiPost = (b: Record<string, unknown>) => Promise<{ ok: boolean; room?: Room }>;

/* ============ Leer textos (OCR real con Tesseract.js) ============ */
function ReadView({ settings, say, stopAll, kit, apiPost }: ViewBase & { apiPost: ApiPost }) {
  const [photo, setPhoto] = useState(""); const [text, setText] = useState("");
  const [progress, setProgress] = useState(0); const [busy, setBusy] = useState(false);
  const [paragraphs, setParagraphs] = useState<string[]>([]); const [pIdx, setPIdx] = useState(-1);
  const [paused, setPaused] = useState(false);
  const camRef = useRef<CamCtrl | null>(null);
  const NO_TEXT = "Todavía no hay texto. Apunta al documento y di foto, o di ejemplo para escuchar uno de prueba.";
  const AFTER = "Di repite para oírlo otra vez, párrafos para ir por partes, foto para leer otro documento, o menú.";

  const readAll = () => { if (!text.trim()) { say(NO_TEXT); return; } setPaused(false); setPIdx(-1); say(`${dot(text)} Fin del texto. ${AFTER}`); };
  const readParagraphs = () => {
    const ps = text.split(/\n{1,}/).map((x) => x.trim()).filter(Boolean);
    if (!ps.length) { say(NO_TEXT); return; }
    setParagraphs(ps); setPIdx(0); setPaused(false);
    say(ps.length > 1 ? `Lectura por párrafos. Son ${ps.length}. Párrafo uno: ${dot(ps[0])} Di siguiente para continuar.` : `El texto tiene un solo párrafo: ${dot(ps[0])} ${AFTER}`);
  };
  const nextParagraph = () => {
    if (pIdx < 0) return readParagraphs();
    const n = pIdx + 1;
    if (n >= paragraphs.length) { setPIdx(-1); say(`Eso fue todo el documento. ${AFTER}`); return; }
    setPIdx(n); say(`Párrafo ${n + 1} de ${paragraphs.length}. ${dot(paragraphs[n])} ${n + 1 < paragraphs.length ? "Di siguiente o anterior." : "Era el último párrafo."}`);
  };
  const prevParagraph = () => {
    if (pIdx <= 0) { say("Estás en el primer párrafo. Di siguiente para continuar."); return; }
    const n = pIdx - 1; setPIdx(n); say(`Párrafo ${n + 1} de ${paragraphs.length}. ${dot(paragraphs[n])} Di siguiente o anterior.`);
  };
  const save = () => {
    if (!text.trim()) { say(NO_TEXT); return; }
    void apiPost({ action: "addHistory", kind: "texto leído", title: "Texto guardado", content: text });
    playSound("success", settings); say("Texto guardado en tu historial. ¿Qué más quieres hacer?");
  };

  const runOcr = async (dataUrl: string) => {
    setPhoto(dataUrl); setBusy(true); setProgress(0); setText(""); setParagraphs([]); setPIdx(-1);
    say("Foto tomada. Estoy leyendo el documento; puede tardar unos segundos. Mantente atento.", { listen: false });
    try {
      const { default: Tesseract } = await import("tesseract.js");
      const result = await Tesseract.recognize(dataUrl, "spa+eng", {
        logger: (m) => { if (m.status === "recognizing text") setProgress(Math.round(m.progress * 100)); },
      });
      const out = (result.data.text || "").trim();
      setBusy(false);
      if (out.length < 12) {
        say("No pude leer bien el documento. No te preocupes, podemos intentarlo nuevamente: la imagen puede estar oscura, movida o muy lejos. Acércate un poco, busca más luz y di foto otra vez.", { alert: true });
      } else {
        setText(out);
        void apiPost({ action: "addHistory", kind: "texto leído", title: `Documento leído (${new Date().toLocaleString("es-ES")})`, content: out });
        say(`He leído el documento. Dice: ${out.length > 700 ? out.slice(0, 700) : dot(out)}${out.length > 700 ? "… El texto continúa. Di leer para escucharlo completo, o párrafos para ir por partes." : ` Fin del texto. ${AFTER}`}`);
      }
    } catch {
      setBusy(false);
      say("No pude ejecutar la lectura en este dispositivo. La primera vez necesita conexión a internet para descargar el lector. Revisa tu conexión y di foto otra vez.", { alert: true });
    }
  };

  const sample = "Querida familia: Les escribo para contarles que ya instalé TE ESCUCHO en mi teléfono. Ahora puedo leer mis cartas, saber qué tengo delante y moverme por la casa con más confianza. La voz me acompaña paso a paso, me pregunta antes de actuar y nunca inventa lo que no puede ver. Un abrazo muy fuerte.";
  const tips = "Coloca el documento plano sobre una mesa. Sujeta el teléfono a unos treinta centímetros, con la cámara mirando al centro del papel, y di foto. Si sale oscuro, acércate a una ventana o enciende una luz.";

  useVoiceCommands(kit.register, async (_raw, t) => {
    if (/\b(ejemplo|de prueba)\b/.test(t)) { setText(sample); say(`Texto de ejemplo. Dice: ${sample} ${AFTER}`); return true; }
    if (/\bconsejo/.test(t)) { say(`${tips} ¿Lo intentamos? Cuando estés listo, di foto.`); return true; }
    if (/\bparrafo/.test(t) && !/\b(siguiente|anterior)\b/.test(t)) { readParagraphs(); return true; }
    if (/\b(siguiente|proximo|continua|sigue)\b/.test(t) && pIdx >= 0) { nextParagraph(); return true; }
    if (/\b(anterior|atras)\b/.test(t) && pIdx >= 0) { prevParagraph(); return true; }
    if (/\b(guarda|guardar|guardalo)\b/.test(t)) { save(); return true; }
    if (/\b(lee|leer|leelo|leemelo|lectura|todo|completo|continua|sigue)\b/.test(t)) { readAll(); return true; }
    return cameraVoice(t, camRef.current, say, "Coloca el documento a unos treinta centímetros, con buena luz, y di foto.");
  });

  return (
    <section aria-labelledby="read-title">
      <h1 id="read-title" className="text-white font-black text-2xl px-1">Leer textos</h1>
      <p className="text-[#DCCCF5] font-semibold px-1 mb-3">Coloca el documento a unos 30 cm con buena luz y di «foto». Después: «leer», «párrafos», «siguiente», «guardar».</p>

      <CameraBox activeLabel="leer un documento" ctrlRef={camRef} autoStart onCapture={(u) => void runOcr(u)} analyzing={busy} analyzingLabel="Leyendo el documento" />

      {photo && <ScanPhoto key={photo.length} src={photo} alt="Fotografía capturada del documento" scanning={busy} label={`Leyendo ${progress}%`} />}
      {busy && (
        <div className="glass rounded-[22px] p-4 mt-3 status-pop" role="status">
          <p className="font-black text-[#49336D]">Reconociendo texto… {progress}%<Dots /></p>
          <div className="h-4 rounded-full bg-[#EDE4F8] mt-2 overflow-hidden"><div className="bar-shimmer h-full bg-gradient-to-r from-[#55BDB2] to-[#7655A6] transition-all duration-500" style={{ width: `${Math.max(4, progress)}%` }} /></div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" onClick={() => { setText(sample); say(`Texto de ejemplo. Dice: ${sample} ${AFTER}`); }} className="chip tap px-4 bg-white text-[#49336D] shadow" aria-label="Cargar un texto de ejemplo para escuchar la lectura">📝 Usar texto de ejemplo</button>
        <button type="button" onClick={() => say(tips)} className="chip tap px-4 bg-white/85 text-[#49336D]" aria-label="Escuchar consejos para fotografiar documentos">💡 Consejos de foto</button>
      </div>

      <div className="glass rounded-[26px] p-4 mt-3">
        <label htmlFor="ocr-text" className="font-black text-[#49336D] block mb-1">Texto reconocido (puedes editarlo)</label>
        <textarea id="ocr-text" value={text} onChange={(e) => setText(e.target.value)} rows={7} className="field nice-scroll" placeholder="Aquí aparecerá el texto del documento." aria-describedby="ocr-help" />
        <p id="ocr-help" className="text-sm font-semibold text-[#7655A6] mt-1">{text ? `${text.length} caracteres · ${text.split(/\s+/).filter(Boolean).length} palabras` : "Todavía no hay texto. Di «foto» o «ejemplo»."}</p>

        <div className="grid grid-cols-2 gap-2 mt-3">
          <button type="button" onClick={readAll} disabled={!text.trim()} className="btn-primary tap py-3 disabled:opacity-50" aria-label="Leer todo el texto en voz alta">▶ Leer todo</button>
          <button type="button" onClick={() => { stopAll(); setPaused(true); }} className="chip tap bg-[#EDE4F8] text-[#49336D] py-3" aria-label="Pausar la lectura">⏸ Pausar</button>
          <button type="button" onClick={readParagraphs} disabled={!text.trim()} className="chip tap bg-[#BCE9E4] text-[#205E57] py-3 disabled:opacity-50" aria-label="Leer por párrafos">¶ Leer por párrafos</button>
          <button type="button" onClick={nextParagraph} disabled={pIdx < 0} className="chip tap bg-[#BCE9E4] text-[#205E57] py-3 disabled:opacity-50" aria-label="Siguiente párrafo">Siguiente ¶</button>
          <button type="button" onClick={prevParagraph} disabled={pIdx <= 0} className="chip tap bg-[#EDE4F8] text-[#49336D] py-3 disabled:opacity-50" aria-label="Párrafo anterior">¶ Anterior</button>
          <button type="button" onClick={save} disabled={!text.trim()} className="chip tap bg-[#EDE4F8] text-[#49336D] py-3 disabled:opacity-50" aria-label="Guardar este texto en el historial">💾 Guardar</button>
        </div>
        {paused && <p className="font-bold text-[#7655A6] mt-2">Lectura en pausa. Di «leer» para empezar de nuevo.</p>}
        {pIdx >= 0 && <p className="font-bold text-[#49336D] mt-2">Párrafo {pIdx + 1} de {paragraphs.length}</p>}
        <p className="text-sm font-semibold text-[#7655A6] mt-3">Velocidad: di «más despacio» o «más rápido» en cualquier momento.</p>
      </div>
    </section>
  );
}

/* ============ Reconocer objetos (IA en el teléfono) ============ */
const OBJECT_CANDIDATES = ["una silla", "una mesa", "una puerta", "una ventana", "un sofá", "una cama", "un electrodoméstico", "una prenda de ropa", "una persona", "un animal", "comida o un alimento", "un objeto en el suelo"];
type LiveMode = { kind: "live" } | { kind: "find"; target: FindTarget; since: number; lastSide?: string } | null;

function ObjectsView({ settings, say, stopAll, kit, apiPost }: ViewBase & { apiPost: ApiPost }) {
  const [photo, setPhoto] = useState(""); const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false); const [confirmObj, setConfirmObj] = useState("");
  const [modelState, setModelState] = useState<"loading" | "ready" | "error">(visionReady() ? "ready" : "loading");
  const [live, setLiveState] = useState<LiveMode>(null);
  const liveRef = useRef<LiveMode>(null);
  const setLive = (m: LiveMode) => { liveRef.current = m; setLiveState(m); };
  const [liveSeen, setLiveSeen] = useState<Det[]>([]);
  const camRef = useRef<CamCtrl | null>(null);
  const busyRef = useRef(false);
  /* Solo para dibujar: lo que el reconocimiento encontró de verdad (nunca se simula) */
  const [dets, setDets] = useState<Det[]>([]);
  const [found, setFound] = useState(false);
  const [findHit, setFindHit] = useState<Det | null>(null);
  const lastHitRef = useRef(0);
  const celebrate = () => { setFound(true); fx("te-sam-reaccion"); window.setTimeout(() => setFound(false), 1200); };

  // Descarga los modelos en cuanto se entra (la primera vez necesita internet)
  useEffect(() => {
    let alive = true;
    void preloadVision().then((ok) => { if (alive) setModelState(ok ? "ready" : "error"); });
    return () => { alive = false; liveRef.current = null; };
  }, []);

  const analyze = async (dataUrl: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setPhoto(dataUrl); setBusy(true); setDesc(""); setConfirmObj(""); setDets([]);
    say("Foto tomada. Un momento, estoy observando.", { listen: false });
    let text = "";
    let seenSomething = false;
    try {
      // 1) IA visual del servidor, si está configurada (la más completa)
      const ai = await serverDescribe(dataUrl);
      if (ai) text = ai;
      else {
        // 2) Reconocimiento en el teléfono
        const img = new Image();
        await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = () => fail(new Error("img")); img.src = dataUrl; });
        const r = await detectObjects(img, { withScene: true });
        setModelState("ready");
        text = describeVision(r);
        setDets(r.objects);
        seenSomething = r.objects.length > 0;
        if (!r.objects.length && !r.scene) {
          const a = await analyzeImage(dataUrl);
          text += ` Predominan tonos de ${a.palette.slice(0, 2).map((p) => p.name).join(" y ")}. No te preocupes, podemos intentarlo nuevamente: acércate un poco más al objeto, o si sabes qué es, dímelo, por ejemplo: es una silla.`;
        }
      }
    } catch {
      setModelState("error");
      const a = await analyzeImage(dataUrl);
      text = `Todavía no he podido cargar el reconocimiento de objetos; la primera vez necesito internet para descargarlo. Por ahora solo distingo colores: ${a.palette.slice(0, 3).map((p) => `${p.name}, ${p.pct} por ciento`).join("; ")}. ${a.brightness}`;
    }
    busyRef.current = false;
    setBusy(false);
    setDesc(text);
    if (seenSomething) celebrate();
    void apiPost({ action: "addHistory", kind: "objeto reconocido", title: "Lo que había delante", content: text });
    say(`${seenSomething ? "¡Muy bien! " : ""}${text} Di qué hay para otra foto, en vivo, o busca, y un objeto.`);
  };

  /* ---- Modo en vivo y búsqueda: analiza el vídeo sin hacer fotos ---- */
  const settingsRef = useRef(settings); settingsRef.current = settings;
  const loop = async () => {
    const lastSpoken = new Map<string, number>();
    let lastTalk = 0;
    while (liveRef.current) {
      const v = camRef.current?.video();
      if (!v || !v.videoWidth) { await wait(300); continue; }
      const mode = liveRef.current;
      const now = Date.now();
      if (kit.isHearing()) { await wait(400); continue; } // no interrumpir mientras la persona habla
      try {
        if (mode.kind === "find") {
          const hit = await locate(v, mode.target);
          if (!liveRef.current) break;
          if (hit && hit !== "scene") { setFindHit(hit); lastHitRef.current = Date.now(); }
          else if (Date.now() - lastHitRef.current > 1500) setFindHit(null);
          if (hit) {
            playSound("success", settingsRef.current); buzzKind.success(settingsRef.current);
            const msg = hit === "scene"
              ? `Creo que ${mode.target.spoken} está en la imagen, más o menos delante de ti. Acerca el teléfono despacio.`
              : `${capFirst(mode.target.spoken)} ${hit.side === "delante" ? "delante de ti" : `a tu ${hit.side}`}, ${hit.dist}.${hit.side !== "delante" ? ` Gira un poco hacia la ${hit.side}.` : hit.dist !== "muy cerca" ? " Avanza la mano despacio." : " Está justo delante, al alcance de la mano."}`;
            if (hit !== "scene" && hit.side === mode.lastSide && now - lastTalk < 7000) { await wait(400); continue; }
            liveRef.current = { ...mode, lastSide: hit === "scene" ? "scene" : hit.side };
            lastTalk = now;
            celebrate();
            if (hit !== "scene" && hit.side === "delante" && hit.dist === "muy cerca") {
              setLive(null);
              say(`${msg} ¡Lo encontraste! Di busca para buscar otra cosa.`);
              break;
            }
            say(msg, { quietListen: true });
            await wait(2600);
          } else if (now - mode.since > 45000) {
            setLive(null);
            say(`No he encontrado ${mode.target.spoken} en cuarenta y cinco segundos. Puede que esté fuera de la vista o que no lo reconozca bien. Di busca para intentarlo otra vez.`);
            break;
          } else if (now - lastTalk > 9000) {
            lastTalk = now;
            say(`Sigo buscando ${mode.target.spoken}. Gira despacio.`, { quietListen: true });
            await wait(1500);
          }
        } else {
          const r = await detectObjects(v, { minScore: 0.55 });
          if (!liveRef.current) break;
          setLiveSeen(r.objects.slice(0, 6));
          // solo avisa de lo nuevo (o de lo que vuelve tras 12 s) y como mucho cada 2,5 s
          const fresh = r.objects.filter((o) => now - (lastSpoken.get(o.label + o.side) ?? 0) > 12000).slice(0, 2);
          if (fresh.length && now - lastTalk > 2500) {
            fresh.forEach((o) => lastSpoken.set(o.label + o.side, now));
            lastTalk = now;
            const near = fresh.some((o) => o.side === "delante" && o.dist === "muy cerca");
            if (near) buzzKind.obstacle(settingsRef.current);
            say(fresh.map((o) => `${capFirst(o.name)}${o.side === "delante" ? " delante" : ` a la ${o.side}`}${o.dist === "muy cerca" ? ", muy cerca" : ""}`).join(". "), { quietListen: true });
            await wait(1800);
          }
        }
      } catch { await wait(800); }
      await wait(350);
    }
  };
  const startLive = async (m: NonNullable<LiveMode>) => {
    setLive(null); await wait(50);
    if (!(await camRef.current?.start())) { say(CAM_ERROR, { alert: true }); return; }
    if (!visionReady()) say("Preparando el reconocimiento, un momento.", { listen: false });
    if (!(await preloadVision())) { setModelState("error"); say("No pude cargar el reconocimiento de objetos. La primera vez necesito internet. Revisa la conexión y vuelve a intentarlo.", { alert: true }); return; }
    setModelState("ready");
    setLive(m);
    say(m.kind === "live"
      ? "Modo en vivo. Mueve el teléfono despacio y te iré diciendo lo que aparece. Di para, cuando quieras terminar."
      : `Buscando ${m.target.spoken}. Gira despacio con el teléfono a la altura del pecho. Te aviso cuando lo vea. Di para, para terminar.`, { quietListen: true });
    void loop();
  };
  const stopLive = () => { if (liveRef.current) { setLive(null); setLiveSeen([]); setFindHit(null); } };

  const pick = (obj: string) => {
    setConfirmObj(obj);
    const extra = `Anotado: es ${obj}. Lo guardé en tu historial. Di qué hay para mirar otra cosa, o menú para volver.`;
    setDesc((d) => `${d} ${extra}`);
    void apiPost({ action: "addHistory", kind: "objeto reconocido", title: `Objeto identificado por ti: ${obj}`, content: `${desc} ${extra}` });
    say(extra);
  };

  // Orden que llegó desde otra pantalla («qué tengo delante», «busca mi móvil»)
  useEffect(() => {
    const cmd = pendingViewCmd; pendingViewCmd = null;
    if (!cmd) return;
    const t = norm(cmd);
    setTimeout(() => {
      if (t.startsWith("busca")) { const tg = findTarget(t); if (tg) void startLive({ kind: "find", target: tg, since: Date.now() }); }
      else void camRef.current?.snap().then((u) => (u ? analyze(u) : say(CAM_ERROR, { alert: true })));
    }, 400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useVoiceCommands(kit.register, async (raw, t) => {
    if (/^(para|parar|basta|termina|terminar|salir del modo|deja de buscar|ya esta|stop)\b/.test(t) && liveRef.current) { stopLive(); say("Listo, he parado. Di qué hay, en vivo, o busca, y un objeto."); return true; }
    const findM = t.match(/\b(?:busca|buscar|buscame|encuentra|encuentrame|donde esta|donde estan|ayudame a encontrar)\b\s*(.*)$/);
    if (findM) {
      const tg = findTarget(findM[1] || "");
      if (!findM[1]) { say("¿Qué quieres que busque? Por ejemplo: busca mi móvil, busca una silla o busca la botella."); return true; }
      if (!tg) { say(`Todavía no sé reconocer ${findM[1]}. Puedo buscar, por ejemplo: móvil, taza, botella, silla, mesa, mando, llaves, gafas, libro, mochila, persona o puerta. ¿Qué busco?`); return true; }
      void startLive({ kind: "find", target: tg, since: Date.now() }); return true;
    }
    if (/\b(en vivo|en directo|continuo|modo continuo|explora|explorar|avisame|ve diciendome|dime lo que ves)\b/.test(t)) { void startLive({ kind: "live" }); return true; }
    if (desc && !liveRef.current) {
      const cand = OBJECT_CANDIDATES.find((c) => t.includes(norm(c).replace(/^(un|una) /, "").split(" ")[0]));
      const m = t.match(/^(?:es|creo que es|parece|seria|podria ser)\s+(?:un |una |el |la )?(.+)$/);
      if (m) { pick(cand ?? m[1]); return true; }
    }
    if (/\b(repite la descripcion|describe otra vez|que habia)\b/.test(t) && desc) { say(desc); return true; }
    if (/\b(que hay|que ves|que tengo|que es esto|describe|describeme|mira|foto|fotografia|captura|analiza|otra)\b/.test(t)) {
      stopLive();
      const u = await camRef.current?.snap();
      if (!u) { say(CAM_ERROR, { alert: true }); return true; }
      void analyze(u); return true;
    }
    return cameraVoice(t, camRef.current, say, "Apunta hacia lo que quieres conocer y di qué hay.", false, (u) => void analyze(u));
  }, undefined, stopLive, () => Boolean(liveRef.current));

  const findLabel = live?.kind === "find" ? live.target.spoken : "";
  return (
    <section aria-labelledby="obj-title">
      <h1 id="obj-title" className="text-white font-black text-2xl px-1">Reconocer objetos</h1>
      <p className="text-[#DCCCF5] font-semibold px-1 mb-3">Apunta y di «qué hay». También «en vivo» o «busca mi móvil». Sam te dice qué objetos ve, dónde están y si están cerca.</p>
      <CameraBox activeLabel="reconocer objetos" ctrlRef={camRef} autoStart onCapture={(u) => void analyze(u)}
        analyzing={busy} analyzingLabel="Observando" found={found}
        dets={live?.kind === "live" ? liveSeen : live?.kind === "find" && findHit ? [findHit] : undefined} />
      <p key={modelState} className="glass rounded-2xl px-4 py-2 mt-3 font-bold text-[#49336D] text-sm status-pop" role="status">
        {modelState === "ready" ? "✅ Reconocimiento de objetos listo (funciona en el teléfono)." : modelState === "loading" ? <>⏳ Descargando el reconocimiento de objetos… (solo la primera vez)<Dots /></> : "⚠️ No se pudo descargar el reconocimiento. Revisa internet."}
      </p>
      {live && (
        <div className="glass border-glow rounded-[24px] p-4 mt-3 status-pop" role="status">
          <p className="font-black text-[#49336D]"><span className="radar" aria-hidden />{live.kind === "live" ? "En vivo: te aviso de lo que aparece" : `🔎 Buscando: ${findLabel}`}</p>
          {live.kind === "live" && <p className="mt-1">{liveSeen.length ? liveSeen.map((o) => `${o.name} (${o.side}, ${o.dist})`).join(" · ") : "Mueve el teléfono despacio…"}</p>}
          <button type="button" onClick={() => { stopLive(); stopAll(); }} className="chip tap px-4 mt-2 bg-[#49336D] text-white" aria-label="Parar">⏹ Parar</button>
        </div>
      )}
      {busy && <p className="glass rounded-2xl p-4 mt-3 font-black text-[#49336D] status-pop" role="status">Un momento, estoy observando… mantén firme el teléfono.<Dots /></p>}
      {photo && (
        <>
          <ScanPhoto key={photo.length} src={photo} alt="Fotografía capturada para reconocer objetos" scanning={busy} label="Observando" dets={dets} found={found} />
          <div className={`glass rounded-[24px] p-4 mt-3 ${desc ? "border-glow" : ""}`}>
            <p className="font-black text-[#49336D]">Lo que ve Sam</p>
            <p key={desc ? "d" : "w"} className="mt-1 leading-snug fade-in">{desc || <>Mirando<Dots /></>}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <button type="button" onClick={() => desc && say(desc)} className="chip tap px-4 bg-[#49336D] text-white" aria-label="Repetir la descripción">🔊 Repetir</button>
              <button type="button" onClick={() => { stopAll(); }} className="chip tap px-4 bg-[#EDE4F8] text-[#49336D]" aria-label="Detener la voz">⏹ Detener</button>
            </div>
          </div>
          <div className="glass rounded-[24px] p-4 mt-3">
            <p className="font-black text-[#49336D]">¿No acertó? Dilo («es una mesa») o tócalo:</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {OBJECT_CANDIDATES.map((c) => (
                <button key={c} type="button" onClick={() => pick(c)} aria-pressed={confirmObj === c}
                  className={`chip tap px-3 text-sm ${confirmObj === c ? "bg-[#55BDB2] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`}
                  aria-label={`Es ${c}`}>{c}</button>
              ))}
            </div>
          </div>
        </>
      )}
      <div className="glass rounded-[24px] p-4 mt-3">
        <p className="font-black text-[#49336D]">⚠️ Con honestidad</p>
        <p className="text-[15px] mt-1">Sam reconoce unos 80 tipos de objetos comunes (personas, muebles, vajilla, aparatos, vehículos…) y clasifica la escena entre cientos de categorías. Si no está segura, lo dice. Las distancias son aproximadas: nunca afirmará que un camino está libre. Con el servidor de IA configurado, las descripciones son más completas y lee etiquetas.</p>
      </div>
    </section>
  );
}

/* ============ Identificar colores ============ */
function ColorsView({ say, stopAll, kit, apiPost }: ViewBase & { apiPost: ApiPost }) {
  const [photo, setPhoto] = useState("");
  const [result, setResult] = useState<{ palette: { name: string; hex: string; pct: number }[]; zones: string; brightness: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const camRef = useRef<CamCtrl | null>(null);

  const paletteText = (r: NonNullable<typeof result>) => `El color predominante es ${r.palette[0]?.name}. ${r.palette.length > 1 ? `La combinación es: ${r.palette.map((p) => `${p.name}, ${p.pct} por ciento`).join("; ")}.` : ""}`;

  const analyze = async (dataUrl: string) => {
    setPhoto(dataUrl); setBusy(true); setResult(null);
    say("Foto tomada. Analizando los colores.", { listen: false });
    const a = await analyzeImage(dataUrl);
    setBusy(false); setResult(a);
    const text = `${paletteText(a)} ${a.zones} ${a.brightness}`;
    void apiPost({ action: "addHistory", kind: "color identificado", title: `Color predominante: ${a.dominant}`, content: text });
    say(`${text} Di foto para otra prenda, o menú para volver.`);
  };

  useVoiceCommands(kit.register, async (_raw, t) => {
    if (/\b(colores|paleta|combinacion|que color)\b/.test(t) && result) { say(`${paletteText(result)} Di foto para otra prenda.`); return true; }
    return cameraVoice(t, camRef.current, say, "Acerca la prenda u objeto con buena luz y di foto.");
  });

  return (
    <section aria-labelledby="col-title">
      <h1 id="col-title" className="text-white font-black text-2xl px-1">Identificar colores</h1>
      <p className="text-[#DCCCF5] font-semibold px-1 mb-3">Acerca la prenda con buena luz y di «foto». Te diré el color predominante y la combinación.</p>
      <CameraBox activeLabel="identificar colores" ctrlRef={camRef} autoStart onCapture={(u) => void analyze(u)} analyzing={busy} analyzingLabel="Analizando colores" />
      {busy && <p className="glass rounded-2xl p-4 mt-3 font-black text-[#49336D] status-pop" role="status">Analizando colores…<Dots /></p>}
      {photo && (
        <>
          <ScanPhoto key={photo.length} src={photo} alt="Fotografía capturada para identificar colores" scanning={busy} label="Analizando colores" />
          {result && (
            <div className="glass border-glow rounded-[24px] p-4 mt-3 status-pop">
              <p className="font-black text-[#49336D] text-lg">Color predominante: {result.palette[0]?.name}</p>
              <p className="mt-1">{result.zones} {result.brightness}</p>
              <div className="grid grid-cols-2 gap-2 mt-3">
                {result.palette.map((p, i) => (
                  <button key={p.name + p.hex} type="button" onClick={() => say(`Este tono es ${p.name}, con un ${p.pct} por ciento de la imagen.`)}
                    className="tap rounded-2xl p-3 text-left border-2 border-white shadow pop-in" style={{ background: p.hex, animationDelay: `${0.1 + i * 0.08}s` }}
                    aria-label={`Color ${p.name}, ${p.pct} por ciento. Pulsa para escucharlo`}>
                    <span className="font-black bg-white/85 rounded-lg px-2 py-0.5 inline-block">{p.name} · {p.pct}%</span>
                  </button>
                ))}
              </div>
              <div className="flex gap-2 mt-3">
                <button type="button" onClick={() => result && say(paletteText(result))} className="chip tap px-4 bg-[#49336D] text-white" aria-label="Repetir los colores">🔊 Repetir</button>
                <button type="button" onClick={() => stopAll()} className="chip tap px-4 bg-[#EDE4F8] text-[#49336D]" aria-label="Detener la voz">⏹ Detener</button>
              </div>
            </div>
          )}
        </>
      )}
      <div className="glass rounded-[24px] p-4 mt-3">
        <p className="font-black text-[#49336D]">Consejos para prendas</p>
        <ul className="list-disc pl-5 mt-1 text-[15px] space-y-1">
          <li>Usa luz natural si puedes; la luz amarilla altera los colores.</li>
          <li>Extiende la prenda sobre una superficie clara.</li>
          <li>Si detecto varios tonos, te describiré la combinación.</li>
        </ul>
      </div>
    </section>
  );
}

/* ============ Mi casa: mapa del hogar ============ */
type Wizard =
  | { kind: "room"; step: "name" | "landmarks" | "entry" | "connect" | "confirm"; name?: string; type?: string; landmarks?: string; isEntry?: boolean; connect?: string }
  | { kind: "contact"; step: "name" | "phone" | "confirm"; name?: string; phone?: string };

function HomeSpaceView({ settings, rooms, conns, currentRoom, setCurrentRoom, say, stopAll, kit, apiPost, setRooms, setConns, contacts, setContacts, callNumber }: ViewBase & {
  rooms: Room[]; conns: Conn[]; currentRoom: string; setCurrentRoom: (r: string) => void;
  apiPost: ApiPost;
  setRooms: React.Dispatch<React.SetStateAction<Room[]>>; setConns: React.Dispatch<React.SetStateAction<Conn[]>>;
  contacts: Contact[]; setContacts: React.Dispatch<React.SetStateAction<Contact[]>>;
  callNumber: (name: string, phone: string) => void;
}) {
  const [rName, setRName] = useState(""); const [rType, setRType] = useState("Sala");
  const [rLand, setRLand] = useState(""); const [rFurn, setRFurn] = useState(""); const [rEntry, setREntry] = useState(false);
  const [fromR, setFromR] = useState("Sala"); const [toR, setToR] = useState("Pasillo");
  const [dest, setDest] = useState("Cocina"); const [routeText, setRouteText] = useState("");
  const [explore, setExplore] = useState("");
  const [exPhoto, setExPhoto] = useState(""); const [exBusy, setExBusy] = useState(false); const [exDets, setExDets] = useState<Det[]>([]);
  const [cName, setCName] = useState(""); const [cPhone, setCPhone] = useState(""); const [cRel, setCRel] = useState("");
  const [msg, setMsg] = useState("");
  const camRef = useRef<CamCtrl | null>(null);
  const wizardRef = useRef<Wizard | null>(null);
  const [wizardOn, setWizardOn] = useState(false);
  const routeRef = useRef<{ path: string[]; i: number } | null>(null);

  const ctxRooms: RoomLite[] = rooms.map((r) => ({ name: r.name, roomType: r.roomType, landmarks: r.landmarks, furniture: r.furniture, isEntry: r.isEntry }));
  const roomList = () => rooms.map((r) => r.name).join(", ") || "ninguna todavía";
  const setWizard = (w: Wizard | null) => { wizardRef.current = w; setWizardOn(Boolean(w)); };

  const saveRoom = async (payload: { name: string; roomType: string; landmarks: string; furniture: string; isEntry: boolean }) => {
    const res = await apiPost({ action: "addRoom", ...payload });
    const room: Room = res.room ?? { ...payload, isEntry: payload.isEntry ? 1 : 0, id: Date.now() };
    setRooms((rs) => [...rs.map((r) => (payload.isEntry ? { ...r, isEntry: 0 } : r)), room]);
    setMsg(`Habitación ${payload.name} registrada.`);
    return room;
  };
  const saveConn = async (a: string, b: string) => {
    await apiPost({ action: "addConnection", fromRoom: a, toRoom: b });
    setConns((cs) => [...cs, { id: Date.now() + Math.random(), fromRoom: a, toRoom: b }]);
  };
  const saveContact = async (name: string, phone: string, relation = "Emergencia") => {
    await apiPost({ action: "addContact", name, phone, relation });
    setContacts((cs) => [...cs, { id: Date.now(), name, phone, relation }]);
  };

  const addRoom = async (e: React.FormEvent) => {
    e.preventDefault(); if (!rName.trim()) return;
    await saveRoom({ name: rName.trim(), roomType: rType, landmarks: rLand, furniture: rFurn, isEntry: rEntry });
    say(`He guardado ${rName.trim()}. ¿Quieres registrar otra habitación o conectarla con otra?`);
    setRName(""); setRLand(""); setRFurn(""); setREntry(false);
  };
  const delRoom = async (room: Room) => {
    await apiPost({ action: "deleteRoom", id: room.id });
    setRooms((rs) => rs.filter((r) => r.id !== room.id));
    setConns((cs) => cs.filter((c) => c.fromRoom !== room.name && c.toRoom !== room.name));
    say(`He eliminado ${room.name} del mapa.`);
  };
  const addConn = async (a = fromR, b = toR) => {
    if (a === b) { say("Necesito dos habitaciones distintas para conectarlas."); return; }
    await saveConn(a, b);
    say(`Conecté ${a} con ${b}. Ya puedo guiarte entre ellas.`);
    setMsg(`${a} ↔ ${b} conectado.`);
  };
  const delConn = async (c: Conn) => { await apiPost({ action: "deleteConnection", id: c.id }); setConns((cs) => cs.filter((x) => x.id !== c.id)); };

  /* Rutas paso a paso: "llévame a…" y luego "llegué" */
  const startRoute = (destRaw: string) => {
    const target = findRoom(ctxRooms, destRaw);
    const t = routeToHome(ctxRooms, conns, currentRoom, destRaw);
    const path = target ? findPath(ctxRooms, conns, currentRoom, target.name) : null;
    routeRef.current = path && path.length > 1 ? { path, i: 1 } : null;
    setRouteText(t); say(t);
  };
  const startExit = () => {
    const entry = entryRoom(ctxRooms);
    if (entry && norm(entry.name) === norm(currentRoom)) { say(`Ya estás en ${entry.name}, la entrada principal. ${entry.landmarks ? `Referencias: ${entry.landmarks}.` : ""} Antes de salir, comprueba el entorno con tu bastón. Si quieres orientarte en la calle, di menú y luego cinco.`); return; }
    if (entry) startRoute(entry.name);
    else { const t = exitRoute(ctxRooms, conns, currentRoom); setRouteText(t); say(t); }
  };
  const stepRoute = () => {
    const R = routeRef.current; if (!R) return;
    const reached = R.path[R.i];
    setCurrentRoom(reached);
    const here = rooms.find((r) => r.name === reached);
    const ref = here?.landmarks ? ` Referencias aquí: ${here.landmarks}.` : "";
    if (R.i >= R.path.length - 1) {
      routeRef.current = null;
      const isEntry = here?.isEntry === 1;
      say(`Muy bien, has llegado a ${reached}.${ref} ${isEntry ? "Es la entrada principal. Antes de salir, comprueba el entorno con tu bastón." : ""} ¿Necesitas algo más?`);
      playSound("success", defaultSettings);
      return;
    }
    R.i++;
    const nxt = R.path[R.i];
    const nRoom = rooms.find((r) => r.name === nxt);
    say(`Bien, estás en ${reached}.${ref} Ahora ve a ${nxt}.${nRoom?.landmarks ? ` Allí encontrarás: ${nRoom.landmarks}.` : ""} Di llegué cuando estés allí.`);
  };

  const explorePhoto = async (dataUrl: string) => {
    setExPhoto(dataUrl); setExBusy(true); setExDets([]);
    say("Foto tomada. Un momento, estoy observando el entorno.", { listen: false });
    const a = await analyzeImage(dataUrl);
    let seen = "";
    try {
      const img = new Image();
      await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = () => fail(new Error("img")); img.src = dataUrl; });
      const r = await detectObjects(img);
      setExDets(r.objects);
      if (r.objects.length) fx("te-sam-reaccion");
      const ahead = r.objects.filter((o) => o.side === "delante" && (o.dist === "muy cerca" || o.dist === "cerca"));
      seen = `${describeVision(r, { short: true })} ${ahead.length ? `Atención: tienes ${ahead.map((o) => `${o.gender === "f" ? "una" : "un"} ${o.name}`).join(" y ")} delante, ${ahead[0].dist}.` : ""}`;
      if (ahead.length) buzzKind.obstacle(settings);
    } catch { /* sin reconocimiento: solo colores */ }
    const t = `Estás en ${currentRoom}. ${seen} En la imagen predominan tonos de ${a.palette.slice(0, 3).map((p) => p.name).join(", ")}. ${a.zones} ${a.brightness} ${a.brightness.includes("oscura") ? "Con poca luz no puedo descartar obstáculos: avanza con tu bastón." : "No puedo garantizar que no haya obstáculos: comprueba el espacio antes de avanzar."} Di foto para otra imagen.`;
    setExBusy(false);
    setExplore(t); say(t);
    void apiPost({ action: "addHistory", kind: "exploración del hogar", title: `Exploración en ${currentRoom}`, content: t });
  };

  /* Asistentes por voz: registrar habitación / contacto */
  const wizardStep = async (raw: string, t: string): Promise<boolean> => {
    const W = wizardRef.current!;
    if (/^(cancelar|cancela|salir|menu|dejalo|olvidalo)$/.test(t)) { setWizard(null); say("Registro cancelado. ¿Qué quieres hacer ahora?"); return true; }
    const clean = raw.replace(/^(se llama|es la|es el|es|la|el|mi)\s+/i, "").replace(/[.]$/, "").trim();
    if (W.kind === "room") {
      if (W.step === "name") {
        if (!clean) { say("No te entendí. ¿Cómo se llama la habitación?"); return true; }
        if (findRoom(ctxRooms, clean) && norm(findRoom(ctxRooms, clean)!.name) === norm(clean)) { say(`Ya tienes una habitación llamada ${capFirst(clean)}. Dime otro nombre, o di cancelar.`); return true; }
        const type = ROOM_TYPES.find((x) => norm(clean).includes(norm(x))) ?? "Otra";
        setWizard({ ...W, step: "landmarks", name: capFirst(clean), type });
        say(`${capFirst(clean)}. ¿Qué puntos de referencia tiene? Por ejemplo: la puerta a la izquierda y la mesa al fondo. Si no quieres añadirlos, di ninguno.`);
        return true;
      }
      if (W.step === "landmarks") {
        setWizard({ ...W, step: "entry", landmarks: isNo(t) || /\bninguno\b/.test(t) ? "" : raw.trim() });
        say("¿Es la entrada principal de tu casa? Responde sí o no.");
        return true;
      }
      if (W.step === "entry") {
        if (!isYes(t) && !isNo(t)) { say("Responde sí o no: ¿es la entrada principal?"); return true; }
        setWizard({ ...W, step: "connect", isEntry: isYes(t) });
        say(rooms.length ? `¿Con qué habitación se conecta directamente? Tus habitaciones son: ${roomList()}. Si con ninguna, di ninguna.` : "Es tu primera habitación. Di ninguna para continuar.");
        return true;
      }
      if (W.step === "connect") {
        let connect = "";
        if (!(isNo(t) || /\bninguna\b/.test(t))) {
          const r = findRoom(ctxRooms, clean);
          if (!r) { say(`No encuentro esa habitación. Tus habitaciones son: ${roomList()}. Dime una o di ninguna.`); return true; }
          connect = r.name;
        }
        const next = { ...W, step: "confirm" as const, connect };
        setWizard(next);
        say(`Voy a guardar ${next.name}${next.landmarks ? `, con referencias: ${next.landmarks}` : ""}${next.isEntry ? ", como entrada principal" : ""}${connect ? `, conectada con ${connect}` : ""}. ¿Lo guardo? Responde sí o no.`);
        return true;
      }
      if (W.step === "confirm") {
        if (isYes(t)) {
          setWizard(null);
          await saveRoom({ name: W.name!, roomType: W.type ?? "Otra", landmarks: W.landmarks ?? "", furniture: "", isEntry: Boolean(W.isEntry) });
          if (W.connect) await saveConn(W.name!, W.connect);
          playSound("success", defaultSettings);
          say(`Listo, guardé ${W.name} en tu mapa. ¿Quieres registrar otra? Di registrar habitación, o menú para volver.`);
        } else if (isNo(t)) { setWizard(null); say("No lo guardé. ¿Qué quieres hacer ahora?"); }
        else say("Responde sí o no. ¿Guardo la habitación?");
        return true;
      }
    }
    if (W.kind === "contact") {
      if (W.step === "name") {
        if (!clean) { say("¿Cómo se llama tu contacto?"); return true; }
        setWizard({ ...W, step: "phone", name: capFirst(clean) });
        say(`${capFirst(clean)}. Ahora dime su número de teléfono, despacio.`);
        return true;
      }
      if (W.step === "phone") {
        const phone = spokenDigits(raw);
        if (phone.replace(/\D/g, "").length < 6) { say("No entendí bien el número. Dímelo otra vez, cifra por cifra."); return true; }
        setWizard({ ...W, step: "confirm", phone });
        say(`El número es ${sayDigits(phone)}. ¿Guardo a ${W.name} como contacto de emergencia? Responde sí o no.`);
        return true;
      }
      if (W.step === "confirm") {
        if (isYes(t)) { setWizard(null); await saveContact(W.name!, W.phone!); playSound("success", defaultSettings); say(`Guardé a ${W.name}. Si alguna vez dices emergencia, te ofreceré llamarle. ¿Qué más necesitas?`); }
        else if (isNo(t)) { setWizard({ kind: "contact", step: "phone", name: W.name }); say("De acuerdo. Dime el número otra vez, o di cancelar."); }
        else say("Responde sí o no. ¿Guardo el contacto?");
        return true;
      }
    }
    return false;
  };

  useVoiceCommands(kit.register, async (raw, t) => {
    if (wizardRef.current) return wizardStep(raw, t);
    let m: RegExpMatchArray | null;
    if ((m = t.match(/^(?:ahora )?(?:estoy|me encuentro) en (?:la |el |mi )?(.+)$/))) {
      const r = findRoom(ctxRooms, m[1]);
      if (r) { setCurrentRoom(r.name); routeRef.current = null; say(`Perfecto, estás en ${r.name}. ${r.landmarks ? `Referencias: ${r.landmarks}.` : ""} ¿A dónde quieres ir?`); }
      else say(`No encuentro ${m[1]} en tu mapa. Tus habitaciones son: ${roomList()}.`);
      return true;
    }
    if (routeRef.current && /\b(llegue|ya llegue|ya estoy|estoy aqui|listo|siguiente|continua|sigue|si|vale|ya)\b/.test(t)) { stepRoute(); return true; }
    if (/\b(salir|salida|puerta principal|puerta de la calle)\b/.test(t)) { startExit(); return true; }
    if ((m = t.match(/(?:llevame|ir|guiame|quiero ir|como llego|vamos|acompaname)\s+(?:a|al|hasta)\s+(?:la |el |mi )?(.+)$/)) && !/\bcasa\b/.test(m[1])) { startRoute(m[1]); return true; }
    if (/\b(habitaciones|que hay|lista|mapa|cuales tengo)\b/.test(t)) {
      say(`Tu casa tiene ${rooms.length} habitaciones: ${roomList()}. Conexiones: ${conns.map((c) => `${c.fromRoom} con ${c.toRoom}`).join("; ") || "ninguna"}. Ahora estás en ${currentRoom}.`);
      return true;
    }
    if (/\breferencia/.test(t)) {
      const q = t.replace(/.*referencias? ?(de|del|en)? ?/, "");
      const r = (q && findRoom(ctxRooms, q)) || rooms.find((x) => x.name === currentRoom);
      say(r?.landmarks ? `En ${r.name}: ${r.landmarks}.${r.furniture ? ` Muebles: ${r.furniture}.` : ""}` : `En ${r?.name ?? currentRoom} no hay referencias guardadas todavía.`);
      return true;
    }
    if (/\bobstaculo/.test(t)) { say("Detente un momento y comprueba tu entorno con el bastón o tu guía. No afirmaré que el camino está libre si no puedo comprobarlo. Si notas algo, retrocede y verifica con calma.", { alert: true }); return true; }
    if (/\b(registrar|nueva|anadir|agregar|crear|guardar)\b.*\bhabitacion\b|^registrar$/.test(t)) {
      setWizard({ kind: "room", step: "name" });
      say("Vamos a registrar una habitación. ¿Cómo se llama? Por ejemplo: cocina. Di cancelar si quieres dejarlo.");
      return true;
    }
    if (/\bcontacto/.test(t) && /\b(agregar|anadir|nuevo|guardar|registrar|crear)\b/.test(t)) {
      setWizard({ kind: "contact", step: "name" });
      say("Vamos a guardar un contacto de emergencia. ¿Cómo se llama?");
      return true;
    }
    if ((m = t.match(/conecta(?:r)? (?:la |el )?(.+?) con (?:la |el )?(.+)$/))) {
      const a = findRoom(ctxRooms, m[1]), b = findRoom(ctxRooms, m[2]);
      if (!a || !b) say(`No encuentro ${!a ? m[1] : m[2]} en tu mapa. Tus habitaciones son: ${roomList()}.`);
      else kit.ask(`¿Conecto ${a.name} con ${b.name}? Responde sí o no.`, () => void addConn(a.name, b.name));
      return true;
    }
    if ((m = t.match(/(?:elimina|eliminar|borra|borrar|quita|quitar) (?:la habitacion )?(?:la |el )?(.+)$/))) {
      const r = rooms.find((x) => norm(x.name) === norm(findRoom(ctxRooms, m![1])?.name ?? ""));
      if (!r) say(`No encuentro ${m[1]} en tu mapa.`);
      else kit.ask(`¿Seguro que quieres borrar ${r.name} de tu mapa? No se puede deshacer. Responde sí o no.`, () => void delRoom(r));
      return true;
    }
    if (/\b(llama|llamar|llamada)\b/.test(t)) {
      if (!contacts.length) { say("No tienes contactos guardados. Di agregar contacto de emergencia."); return true; }
      const c = contacts.find((x) => t.includes(norm(x.name).split(" ")[0])) ?? contacts[0];
      kit.ask(`¿Llamo a ${c.name} al ${sayDigits(c.phone)}? Responde sí o no.`, () => callNumber(c.name, c.phone));
      return true;
    }
    if (/\bcontactos\b/.test(t)) { say(contacts.length ? `Tus contactos de emergencia: ${contacts.map((c) => c.name).join(", ")}. Di llamar y el nombre.` : "No tienes contactos de emergencia. Di agregar contacto de emergencia."); return true; }
    return cameraVoice(t, camRef.current, say, "Apunta hacia la habitación y di foto.", true);
  }, () => wizardRef.current !== null);

  // Mapa visual SVG simple (grafo)
  const pos = useMemo(() => {
    const mp = new Map<string, { x: number; y: number }>();
    rooms.forEach((r, i) => {
      const ang = (i / Math.max(1, rooms.length)) * Math.PI * 2 - Math.PI / 2;
      mp.set(r.name, { x: 160 + Math.cos(ang) * 105, y: 110 + Math.sin(ang) * 72 });
    });
    return mp;
  }, [rooms]);

  return (
    <section aria-labelledby="home-title">
      <h1 id="home-title" className="text-white font-black text-2xl px-1">Mi casa</h1>
      <p className="text-[#DCCCF5] font-semibold px-1 mb-3">Di «llévame a la cocina», «estoy en el baño», «ayúdame a salir», «qué habitaciones hay», «registrar habitación» o «agregar contacto de emergencia».</p>
      {wizardOn && <p className="glass rounded-2xl p-3 mb-3 font-black text-[#49336D]" role="status">🎙️ Registro por voz en curso… (di «cancelar» para salir)</p>}

      <div className="glass rounded-[26px] p-4">
        <label htmlFor="cur-room" className="font-black text-[#49336D] block mb-1">¿En qué habitación estás ahora?</label>
        <select id="cur-room" value={currentRoom} onChange={(e) => { setCurrentRoom(e.target.value); say(`Perfecto, estás en ${e.target.value}. ¿A dónde quieres ir?`); }} className="field" aria-label="Habitación actual">
          {rooms.map((r) => <option key={r.id} value={r.name}>{r.name}{r.isEntry ? " (entrada principal)" : ""}</option>)}
        </select>

        {rooms.length > 0 && (
          <svg viewBox="0 0 320 220" className="w-full mt-3 rounded-[20px] bg-[#EDE4F8]" role="img" aria-label={`Mapa de tu casa: ${rooms.map((r) => r.name).join(", ")}. Conexiones: ${conns.map((c) => `${c.fromRoom} con ${c.toRoom}`).join(", ")}`}>
            {conns.map((c) => {
              const a = pos.get(c.fromRoom), b = pos.get(c.toRoom); if (!a || !b) return null;
              return <line key={c.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#55BDB2" strokeWidth="3" strokeDasharray="6 4" />;
            })}
            {rooms.map((r) => {
              const p = pos.get(r.name)!; const cur = r.name === currentRoom;
              return (
                <g key={r.id}>
                  <circle cx={p.x} cy={p.y} r={cur ? 21 : 17} fill={cur ? "#55BDB2" : "#7655A6"} stroke="#fff" strokeWidth="3" />
                  <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">{r.name.slice(0, 9)}</text>
                  {r.isEntry === 1 && <text x={p.x} y={p.y - 24} textAnchor="middle" fontSize="11" fontWeight="800" fill="#49336D">🚪 Entrada</text>}
                </g>
              );
            })}
          </svg>
        )}
        <p className="text-sm font-bold text-[#7655A6] mt-1">● Tu posición actual · 🚪 entrada principal · líneas = conexiones registradas</p>

        <div className="grid grid-cols-2 gap-2 mt-3">
          <button type="button" onClick={startExit} className="btn-primary tap py-3 px-3" aria-label="Ayúdame a salir de casa: buscar la ruta a la puerta principal">🚪 Ayúdame a salir</button>
          <button type="button" onClick={() => say("Detente un momento y comprueba tu entorno con tu bastón o guía. No afirmaré que el camino está libre si no puedo comprobarlo.")} className="chip tap bg-[#FDF0E2] text-[#8A4B12] border-2 border-[#F2C894] py-3 px-3" aria-label="Comprobar obstáculos antes de avanzar">⚠️ Comprobar obstáculos</button>
        </div>

        <div className="mt-4">
          <label htmlFor="dest-room" className="font-extrabold text-[#49336D] block mb-1">¿A dónde quieres ir?</label>
          <div className="flex gap-2">
            <select id="dest-room" value={dest} onChange={(e) => setDest(e.target.value)} className="field flex-1" aria-label="Habitación de destino">
              {rooms.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
            </select>
            <button type="button" onClick={() => startRoute(dest)} className="btn-teal tap px-4 shrink-0" aria-label={`Guiarme desde ${currentRoom} hasta ${dest}`}>Guiarme</button>
          </div>
          {routeText && <div className="mt-3 rounded-2xl bg-[#EDE4F8] border-2 border-[#DCCCF5] p-3 font-semibold">{routeText}</div>}
        </div>
      </div>

      <div className="glass rounded-[26px] p-4 mt-3">
        <h2 className="font-black text-[#49336D] text-lg">Explorar con la cámara</h2>
        <p className="text-[15px] font-semibold text-[#7655A6]">Di «cámara» y luego «foto». No se guardan imágenes, solo la descripción.</p>
        <div className="mt-2"><CameraBox activeLabel="explorar la habitación" ctrlRef={camRef} onCapture={(u) => void explorePhoto(u)} analyzing={exBusy} analyzingLabel="Explorando" /></div>
        {exPhoto && <ScanPhoto key={exPhoto.length} src={exPhoto} alt="Fotografía de la exploración" scanning={exBusy} label="Explorando" dets={exDets} />}
        {explore && <p key={explore.length} className="mt-3 font-semibold rounded-2xl bg-[#EDE4F8] p-3 fade-in">{explore}</p>}
      </div>

      <form onSubmit={(e) => void addRoom(e)} className="glass rounded-[26px] p-4 mt-3 space-y-3" aria-label="Registrar una habitación">
        <h2 className="font-black text-[#49336D] text-lg">Registrar habitación</h2>
        <p className="text-sm font-semibold text-[#7655A6]">Por voz: di «registrar habitación» y responde a mis preguntas.</p>
        <div>
          <label htmlFor="rn" className="font-extrabold text-[#49336D] block mb-1">Nombre (ejemplo: Cocina)</label>
          <input id="rn" value={rName} onChange={(e) => setRName(e.target.value)} className="field" required placeholder="Nombre de la habitación" />
        </div>
        <div>
          <label htmlFor="rt" className="font-extrabold text-[#49336D] block mb-1">Tipo de espacio</label>
          <select id="rt" value={rType} onChange={(e) => setRType(e.target.value)} className="field">
            {ROOM_TYPES.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="rl" className="font-extrabold text-[#49336D] block mb-1">Puntos de referencia</label>
          <input id="rl" value={rLand} onChange={(e) => setRLand(e.target.value)} className="field" placeholder="Ej.: fogones a la derecha, fregadero frente a la ventana" />
        </div>
        <div>
          <label htmlFor="rf" className="font-extrabold text-[#49336D] block mb-1">Muebles importantes</label>
          <input id="rf" value={rFurn} onChange={(e) => setRFurn(e.target.value)} className="field" placeholder="Ej.: nevera, mesa, armarios" />
        </div>
        <label className="chip tap px-4 bg-[#EDE4F8] text-[#49336D] flex items-center gap-2 cursor-pointer w-fit">
          <input type="checkbox" checked={rEntry} onChange={(e) => setREntry(e.target.checked)} className="w-5 h-5 accent-[#7655A6]" aria-label="Marcar como entrada principal de la casa" />
          Es la entrada principal 🚪
        </label>
        <button type="submit" className="btn-primary tap w-full py-3" aria-label="Guardar esta habitación en mi mapa">Guardar habitación</button>
      </form>

      <div className="glass rounded-[26px] p-4 mt-3">
        <h2 className="font-black text-[#49336D] text-lg">Conectar habitaciones</h2>
        <p className="text-sm font-semibold text-[#7655A6]">Por voz: «conectar sala con pasillo».</p>
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <select value={fromR} onChange={(e) => setFromR(e.target.value)} className="field flex-1 min-w-[120px]" aria-label="Primera habitación de la conexión">{rooms.map((r) => <option key={r.id}>{r.name}</option>)}</select>
          <span aria-hidden className="font-black text-[#55BDB2]">↔</span>
          <select value={toR} onChange={(e) => setToR(e.target.value)} className="field flex-1 min-w-[120px]" aria-label="Segunda habitación de la conexión">{rooms.map((r) => <option key={r.id}>{r.name}</option>)}</select>
          <button type="button" onClick={() => void addConn()} className="btn-teal tap px-4" aria-label="Conectar estas habitaciones">Conectar</button>
        </div>
        <ul className="mt-3 space-y-2">
          {conns.map((c) => (
            <li key={c.id} className="flex items-center gap-2 bg-[#EDE4F8] rounded-2xl px-3 py-2">
              <span className="font-bold flex-1">{c.fromRoom} ↔ {c.toRoom}</span>
              <button type="button" onClick={() => void delConn(c)} className="chip tap px-3 bg-white text-red-700" aria-label={`Eliminar conexión entre ${c.fromRoom} y ${c.toRoom}`}>Eliminar</button>
            </li>
          ))}
          {conns.length === 0 && <li className="font-semibold text-[#7655A6]">Aún no hay conexiones.</li>}
        </ul>
      </div>

      <div className="glass rounded-[26px] p-4 mt-3">
        <h2 className="font-black text-[#49336D] text-lg">Tus habitaciones ({rooms.length})</h2>
        <ul className="space-y-2 mt-2">
          {rooms.map((r) => (
            <li key={r.id} className="bg-white/80 border-2 border-[#DCCCF5] rounded-2xl p-3">
              <p className="font-black text-[#49336D]">{r.name} <span className="text-[#7655A6] font-bold text-sm">· {r.roomType}{r.isEntry ? " · 🚪 Entrada principal" : ""}{r.name === currentRoom ? " · 📍 Estás aquí" : ""}</span></p>
              {r.landmarks && <p className="text-sm font-semibold">Referencias: {r.landmarks}</p>}
              {r.furniture && <p className="text-sm font-semibold">Muebles: {r.furniture}</p>}
              <div className="flex gap-2 mt-2">
                <button type="button" onClick={() => { setCurrentRoom(r.name); say(`Ahora estás en ${r.name}. ${r.landmarks ? `Referencias: ${r.landmarks}.` : ""}`); }} className="chip tap px-3 bg-[#BCE9E4] text-[#205E57] text-sm" aria-label={`Estoy en ${r.name}`}>Estoy aquí</button>
                <button type="button" onClick={() => kit.ask(`¿Borro ${r.name} de tu mapa?`, () => void delRoom(r))} className="chip tap px-3 bg-white text-red-700 text-sm" aria-label={`Eliminar ${r.name} del mapa`}>Eliminar</button>
              </div>
            </li>
          ))}
        </ul>
        {msg && <p className="mt-2 font-bold text-[#49336D]">{msg}</p>}
      </div>

      <div className="glass rounded-[26px] p-4 mt-3">
        <h2 className="font-black text-[#49336D] text-lg">🆘 Contactos de emergencia</h2>
        <p className="text-sm font-semibold text-[#7655A6]">Por voz: «agregar contacto de emergencia», «llamar a María» o, en cualquier pantalla, «emergencia».</p>
        <ul className="space-y-2 mt-2">
          {contacts.map((c) => (
            <li key={c.id} className="flex items-center gap-2 bg-[#FFF7EE] border-2 border-[#F2C894] rounded-2xl px-3 py-2">
              <span className="flex-1 font-bold">{c.name} <span className="text-sm text-[#7655A6]">{c.relation} · {c.phone}</span></span>
              <a href={`tel:${c.phone.replace(/\s+/g, "")}`} className="chip tap px-3 bg-[#49336D] text-white grid place-items-center" aria-label={`Llamar a ${c.name} al ${c.phone}`}>Llamar</a>
              <button type="button" onClick={async () => { await apiPost({ action: "deleteContact", id: c.id }); setContacts((cs) => cs.filter((x) => x.id !== c.id)); }} className="chip tap px-3 bg-white text-red-700" aria-label={`Eliminar contacto ${c.name}`}>✕</button>
            </li>
          ))}
        </ul>
        <form onSubmit={async (e) => { e.preventDefault(); if (!cName || !cPhone) return; await saveContact(cName, cPhone, cRel); say(`Contacto de emergencia guardado: ${cName}.`); setCName(""); setCPhone(""); setCRel(""); }} className="space-y-2 mt-3">
          <label htmlFor="cn" className="sr-only">Nombre del contacto de emergencia</label>
          <input id="cn" value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Nombre" className="field" required />
          <label htmlFor="cp" className="sr-only">Teléfono del contacto</label>
          <input id="cp" value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="Teléfono" className="field" type="tel" required />
          <label htmlFor="cr" className="sr-only">Relación con el contacto</label>
          <input id="cr" value={cRel} onChange={(e) => setCRel(e.target.value)} placeholder="Relación (hija, vecino…)" className="field" />
          <button type="submit" className="btn-primary tap w-full py-3" aria-label="Guardar contacto de emergencia">Guardar contacto</button>
        </form>
      </div>

      <div className="rounded-[24px] p-4 mt-3 bg-[#49336D] text-white border-2 border-[#DCCCF5]/50">
        <p className="font-black">🛡️ Seguridad siempre primero</p>
        <p className="text-sm mt-1 text-white/90">TE ESCUCHO acompaña, pero nunca sustituye tu bastón blanco, tu perro guía ni tu formación en orientación y movilidad. La cámara no garantiza distancias precisas ni detecta todos los obstáculos.</p>
        <button type="button" onClick={() => stopAll()} className="chip tap px-4 bg-white text-[#49336D] mt-2" aria-label="Detener la voz">⏹ Detener voz</button>
      </div>
    </section>
  );
}

/* ============ Orientación en la calle ============ */
const NEARBY: [string, string][] = [["farmacia", "farmacia"], ["supermercado", "supermercado"], ["hospital", "hospital"], ["clinica", "clínica"], ["parada", "parada de autobús"], ["paradero", "paradero"], ["cafeteria", "cafetería"], ["banco", "banco"], ["cajero", "cajero automático"], ["mercado", "mercado"], ["comisaria", "comisaría"]];

function NavigateView({ say, stopAll, kit, apiPost, dests, setDests, contacts, rooms, homeCoords: homeInit, onSaveHomeCoords }: ViewBase & {
  apiPost: ApiPost;
  dests: Dest[]; setDests: React.Dispatch<React.SetStateAction<Dest[]>>; contacts: Contact[]; rooms: Room[];
  homeCoords: { lat: number; lng: number } | null; onSaveHomeCoords: (c: { lat: number; lng: number }) => void;
}) {
  const [pos, setPos] = useState<{ lat: number; lng: number; acc: number } | null>(null);
  const posRef = useRef(pos); posRef.current = pos;
  const [homeCoords, setHomeCoords] = useState(homeInit);
  const [err, setErr] = useState(""); const [watching, setWatching] = useState(false);
  const watchRef = useRef<number | null>(null);
  const pendingRef = useRef<"where" | "saveHome" | "share" | "home" | null>(null);
  const [dName, setDName] = useState(""); const [dDetail, setDDetail] = useState("");
  const [placeName, setPlaceName] = useState(""); const [msg, setMsg] = useState("");

  const fmtDist = (m: number) => (m < 1000 ? `${Math.round(m)} metros` : `${(m / 1000).toFixed(1).replace(".", ",")} kilómetros`);
  const distHome = pos && homeCoords ? haversine(pos, homeCoords) : null;

  const whereText = (p: { lat: number; lng: number; acc: number }) => {
    const d = homeCoords ? haversine(p, homeCoords) : null;
    return `Tengo tu ubicación, con una precisión de unos ${Math.round(p.acc)} metros${p.acc > 65 ? ", la señal es débil y las distancias son orientativas" : ""}. ${d !== null ? `Tu casa está a unos ${fmtDist(d)} en línea recta.` : "Todavía no guardaste la ubicación de tu casa; cuando estés en casa, di guardar como mi casa."} Puedes decir: regresar a casa, compartir mi ubicación, o busca una farmacia.`;
  };

  const runPending = (p: { lat: number; lng: number; acc: number }) => {
    const what = pendingRef.current; pendingRef.current = null;
    if (what === "where") say(whereText(p));
    if (what === "saveHome") saveHome(p);
    if (what === "share") void shareLoc(p);
    if (what === "home") goHome(p);
  };

  const onPos = useCallback((p: GeolocationPosition) => {
    const np = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy };
    setPos(np); posRef.current = np; setErr("");
    if (pendingRef.current) runPending(np);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homeCoords]);
  const onErr = useCallback(() => {
    const m = "No pude obtener tu ubicación. Revisa que el GPS esté activado y que la app tenga permiso de ubicación.";
    setErr(m);
    if (pendingRef.current) { pendingRef.current = null; say(m, { alert: true }); }
  }, [say]);

  const startWatch = (then: NonNullable<typeof pendingRef.current>) => {
    if (posRef.current) { pendingRef.current = then; runPending(posRef.current); return; }
    if (!("geolocation" in navigator)) { say("Este dispositivo no ofrece ubicación GPS.", { alert: true }); return; }
    pendingRef.current = then;
    if (!watching) {
      navigator.geolocation.getCurrentPosition(onPos, onErr, { enableHighAccuracy: true, timeout: 20000 });
      watchRef.current = navigator.geolocation.watchPosition(onPos, () => {}, { enableHighAccuracy: true, timeout: 25000, maximumAge: 5000 });
      setWatching(true);
    }
    say("Activando tu ubicación. Un momento.", { listen: false });
  };
  const stopWatch = () => { if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current); watchRef.current = null; setWatching(false); setPos(null); say("Ubicación detenida. Ya no sigo tu posición."); };
  useEffect(() => () => { if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current); }, []);

  const saveHome = (p: { lat: number; lng: number }) => {
    const c = { lat: p.lat, lng: p.lng };
    onSaveHomeCoords(c); setHomeCoords(c);
    setMsg("🏠 Casa guardada en este dispositivo.");
    playSound("success", defaultSettings);
    say("Listo, guardé esta ubicación como tu casa. Cuando estés fuera, di regresar a casa o cuánto falta.");
  };

  const openMaps = (url: string, what: string) => {
    if (openExternal(url)) say(`Abrí ${what} en Google Maps. Cuando vuelvas a esta app, seguiré aquí.`);
    else kit.needTap(`Para abrir ${what} en el mapa necesito un toque.`, () => { openExternal(url); say(`Abrí ${what}. Cuando vuelvas, seguiré aquí.`); });
  };

  const goHome = (p: { lat: number; lng: number; acc: number } | null) => {
    if (!homeCoords) { say("Para regresar necesito la ubicación de tu casa. Cuando estés en casa, di guardar como mi casa."); return; }
    const d = p ? haversine(p, homeCoords) : null;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${homeCoords.lat},${homeCoords.lng}&travelmode=walking`;
    kit.ask(`${d !== null ? `Tu casa está a unos ${fmtDist(d)} en línea recta.` : "Vamos a casa."} En cada cruce, detente y comprueba con tus habilidades. ¿Quieres que abra la ruta a pie en Google Maps, con indicaciones habladas? Responde sí o no.`,
      () => openMaps(url, "la ruta a tu casa"),
      () => say("De acuerdo. Pregúntame cuánto falta cuando quieras y te digo la distancia."));
  };

  const shareLoc = async (p: { lat: number; lng: number; acc: number }) => {
    const text = `Estoy aquí (precisión ±${Math.round(p.acc)} m): https://maps.google.com/?q=${p.lat},${p.lng}`;
    const r = await shareText(text, "Mi ubicación — TE ESCUCHO");
    if (r === "ok") say("Abrí el menú para compartir tu ubicación. Elige la aplicación con la que quieres enviarla.");
    else if (r === "gesture") kit.needTap("Para compartir tu ubicación necesito un toque.", () => { void navigator.share?.({ title: "Mi ubicación", text }).catch(() => {}); });
    else if (r === "cancel") say("No se compartió la ubicación.");
    else { await navigator.clipboard?.writeText(text).catch(() => {}); setMsg("Ubicación copiada al portapapeles."); say("Copié tu ubicación. Puedes pegarla en tu aplicación de mensajes."); }
  };

  const searchPlace = (q: string) => {
    const p = posRef.current;
    const url = p ? `https://www.google.com/maps/search/${encodeURIComponent(q)}/@${p.lat},${p.lng},16z` : `https://www.google.com/maps/search/${encodeURIComponent(`${q} cerca de mí`)}`;
    openMaps(url, `la búsqueda de ${q} cerca de ti`);
  };

  useVoiceCommands(kit.register, async (_raw, t) => {
    let m: RegExpMatchArray | null;
    if (/\b(deten|detener|apaga|apagar|desactiva|quita)\b.*\b(ubicacion|gps)\b/.test(t)) { stopWatch(); return true; }
    if (/\b(guarda|guardar|guardala)\b.*\bcasa\b|\b(esta|aqui) es mi casa\b|\bvivo aqui\b/.test(t)) { startWatch("saveHome"); return true; }
    if (/\bcompart/.test(t) || /\b(envia|enviar|manda|mandar)\b.*\bubicacion\b/.test(t)) { startWatch("share"); return true; }
    if (/\b(regresar|volver|ir|llevame|vamos)\b.*\bcasa\b|\bregreso\b/.test(t)) { if (posRef.current || !homeCoords) goHome(posRef.current); else startWatch("home"); return true; }
    if (/\b(cuanto falta|distancia|que tan lejos|cuanto me falta|lejos)\b/.test(t)) {
      if (!homeCoords) say("Todavía no guardaste tu casa. Cuando estés en casa, di guardar como mi casa.");
      else if (posRef.current) say(`Faltan unos ${fmtDist(haversine(posRef.current, homeCoords))} en línea recta. El GPS no mide desvíos ni cruces: avanza con calma.`);
      else startWatch("where");
      return true;
    }
    if (/\b(donde estoy|ubicacion|gps|activa|activar|posicion|localizame)\b/.test(t)) { startWatch("where"); return true; }
    if ((m = t.match(/(?:guarda|guardar) (?:el |un )?destino (.+)$/))) {
      const name = capFirst(m[1]);
      await apiPost({ action: "addDestination", name, detail: "" });
      setDests((ds) => [...ds, { id: Date.now(), name, detail: "" }]);
      say(`Guardé el destino ${name}.`); return true;
    }
    if (/\bdestinos\b/.test(t)) { say(dests.length ? `Tus destinos guardados: ${dests.map((d) => d.name).join(", ")}. Di busca y el nombre para abrirlo en el mapa.` : "No tienes destinos guardados. Di, por ejemplo: guardar destino centro de salud."); return true; }
    if ((m = t.match(/(?:busca|buscar|buscame|encuentra|donde hay|quiero ir a|llevame a|necesito)\s+(?:una |un |el |la |algun |alguna |unos |unas )?(.+)$/))) { searchPlace(m[1]); return true; }
    const near = NEARBY.find(([k]) => t.includes(k));
    if (near) { searchPlace(near[1]); return true; }
    if (/\b(mapa|maps)\b/.test(t)) { const p = posRef.current; openMaps(p ? `https://maps.google.com/?q=${p.lat},${p.lng}` : "https://maps.google.com", "tu posición"); return true; }
    return false;
  });

  const nearbyLinks = pos ? NEARBY.slice(0, 6).map(([, label]) => [label, `https://www.google.com/maps/search/${encodeURIComponent(label)}/@${pos.lat},${pos.lng},16z`]) as [string, string][] : [];

  return (
    <section aria-labelledby="nav-title">
      <h1 id="nav-title" className="text-white font-black text-2xl px-1">Orientación en la calle</h1>
      <p className="text-[#DCCCF5] font-semibold px-1 mb-3">Di «dónde estoy», «regresar a casa», «cuánto falta», «guardar como mi casa», «compartir mi ubicación» o «busca una farmacia». El GPS orienta, pero no garantiza cruces seguros.</p>

      <div className="glass rounded-[26px] p-4">
        {!watching ? (
          <button type="button" onClick={() => startWatch("where")} className="btn-primary tap w-full py-3.5 text-lg" aria-label="Activar mi ubicación GPS">📍 Activar mi ubicación</button>
        ) : (
          <button type="button" onClick={stopWatch} className="chip tap w-full py-3.5 bg-[#FDF0E2] text-[#8A4B12] border-2 border-[#F2C894] font-black" aria-label="Detener la ubicación en vivo">⏹ Detener ubicación en vivo</button>
        )}
        {err && <p role="alert" className="mt-3 rounded-2xl bg-[#FFF1E6] border-2 border-[#F2C894] px-4 py-3 font-bold text-[#7A3B12]">{err}</p>}
        {pos ? (
          <div className="mt-3">
            <p className="font-black text-[#49336D] text-lg">Estás aproximadamente aquí</p>
            <p className="font-semibold">Latitud {pos.lat.toFixed(5)} · Longitud {pos.lng.toFixed(5)}<br />Precisión del GPS: ±{Math.round(pos.acc)} metros {pos.acc > 65 ? "(señal débil)" : "(buena señal)"}</p>
            {distHome !== null && <p className="font-black text-[#205E57] mt-1">Tu casa está a unos {fmtDist(distHome)} en línea recta.</p>}
            <div className="flex flex-wrap gap-2 mt-3">
              <button type="button" onClick={() => say(whereText(pos))} className="chip tap px-4 bg-[#49336D] text-white" aria-label="Escuchar dónde estoy">🔊 ¿Dónde estoy?</button>
              <button type="button" onClick={() => saveHome(pos)} className="chip tap px-4 bg-[#BCE9E4] text-[#205E57]" aria-label="Guardar esta ubicación como mi casa">🏠 Guardar como mi casa</button>
              <button type="button" onClick={() => void shareLoc(pos)} className="chip tap px-4 bg-[#EDE4F8] text-[#49336D]" aria-label="Compartir mi ubicación con un contacto">↗ Compartir ubicación</button>
            </div>
            {msg && <p className="font-bold text-[#49336D] mt-2">{msg}</p>}
          </div>
        ) : (
          <p className="font-semibold text-[#7655A6] mt-3">Sin ubicación activa todavía. Di «dónde estoy».</p>
        )}
      </div>

      {pos && (
        <div className="glass rounded-[26px] p-4 mt-3">
          <h2 className="font-black text-[#49336D] text-lg">Lugares cercanos</h2>
          <p className="text-sm font-semibold text-[#7655A6]">Por voz: «busca una farmacia», «busca un banco»…</p>
          <div className="flex flex-wrap gap-2 mt-2">
            {nearbyLinks.map(([label, url]) => (
              <a key={label} href={url} target="_blank" rel="noreferrer" className="chip tap px-4 bg-[#EDE4F8] text-[#49336D] grid place-items-center" aria-label={`Buscar ${label} cerca de mí en el mapa`}>📍 {capFirst(label)}</a>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (placeName.trim()) searchPlace(placeName.trim()); }} className="flex gap-2 mt-3">
            <label htmlFor="place" className="sr-only">Buscar un lugar cerca</label>
            <input id="place" value={placeName} onChange={(e) => setPlaceName(e.target.value)} placeholder="Buscar un lugar: biblioteca, banco…" className="field flex-1" />
            <button type="submit" className="btn-teal tap px-4 shrink-0" aria-label="Buscar este lugar en el mapa">Buscar</button>
          </form>
        </div>
      )}

      <div className="glass rounded-[26px] p-4 mt-3">
        <h2 className="font-black text-[#49336D] text-lg">«Quiero regresar a casa»</h2>
        <p className="text-[15px] font-semibold mt-1">
          {homeCoords ? `Tu casa está guardada. ${distHome !== null ? `Estás a unos ${fmtDist(distHome)}. ` : ""}Di «regresar a casa» y te ofrezco abrir la ruta a pie en Google Maps.` : "Todavía no has guardado la ubicación de tu casa. Cuando estés en casa, di «guardar como mi casa»."}
        </p>
        <div className="flex flex-wrap gap-2 mt-2">
          <button type="button" onClick={() => (posRef.current || !homeCoords ? goHome(posRef.current) : startWatch("home"))} className="btn-primary tap px-4 py-3" aria-label="Iniciar regreso a casa">🏠 Regresar a casa</button>
        </div>
      </div>

      <div className="glass rounded-[26px] p-4 mt-3">
        <h2 className="font-black text-[#49336D] text-lg">Destinos guardados</h2>
        <ul className="space-y-2 mt-2">
          {dests.map((d) => (
            <li key={d.id} className="flex items-center gap-2 bg-[#EDE4F8] rounded-2xl px-3 py-2">
              <span className="flex-1 font-bold">{d.name}{d.detail && <span className="block text-sm font-semibold text-[#7655A6]">{d.detail}</span>}</span>
              <button type="button" onClick={() => searchPlace(d.detail || d.name)} className="chip tap px-3 bg-white text-[#49336D]" aria-label={`Abrir ${d.name} en el mapa`}>🗺️ Ir</button>
              <button type="button" onClick={async () => { await apiPost({ action: "deleteDestination", id: d.id }); setDests((ds) => ds.filter((x) => x.id !== d.id)); }} className="chip tap px-3 bg-white text-red-700" aria-label={`Eliminar destino ${d.name}`}>✕</button>
            </li>
          ))}
          {dests.length === 0 && <li className="font-semibold text-[#7655A6]">Sin destinos guardados. Di «guardar destino centro de salud».</li>}
        </ul>
        <form onSubmit={async (e) => { e.preventDefault(); if (!dName.trim()) return; await apiPost({ action: "addDestination", name: dName, detail: dDetail }); setDests((ds) => [...ds, { id: Date.now(), name: dName, detail: dDetail }]); say(`Destino ${dName} guardado.`); setDName(""); setDDetail(""); }} className="space-y-2 mt-3">
          <label htmlFor="dn" className="sr-only">Nombre del destino</label>
          <input id="dn" value={dName} onChange={(e) => setDName(e.target.value)} placeholder="Nombre: Centro de salud, casa de María…" className="field" required />
          <label htmlFor="dd" className="sr-only">Detalle o dirección del destino</label>
          <input id="dd" value={dDetail} onChange={(e) => setDDetail(e.target.value)} placeholder="Detalle o dirección (opcional)" className="field" />
          <button type="submit" className="btn-primary tap w-full py-3" aria-label="Guardar este destino">Guardar destino</button>
        </form>
      </div>

      <div className="rounded-[24px] p-4 mt-3 bg-[#49336D] text-white border-2 border-[#DCCCF5]/50">
        <p className="font-black">⚠️ Límites honestos del GPS</p>
        <p className="text-sm mt-1 text-white/90">El GPS no garantiza cruces seguros ni rutas accesibles. No sustituye bastón, perro guía ni formación en orientación y movilidad.</p>
        {contacts[0] && <a href={`tel:${contacts[0].phone.replace(/\s+/g, "")}`} className="chip tap px-4 bg-white text-[#49336D] inline-grid place-items-center mt-2" aria-label={`Llamar a mi contacto de emergencia ${contacts[0].name}`}>🆘 Llamar a {contacts[0].name}</a>}
        <button type="button" onClick={() => stopAll()} className="chip tap px-4 bg-white/15 text-white border border-white/40 mt-2 ml-2" aria-label="Detener la voz">⏹ Detener</button>
      </div>
      <p className="sr-only">Habitaciones registradas: {rooms.map((r) => r.name).join(", ")}</p>
    </section>
  );
}

/* ============ Mensajes ============ */
function MessagesView({ settings, say, kit, interim, apiPost, contacts }: ViewBase & {
  interim: string; apiPost: ApiPost; contacts: Contact[];
}) {
  const [to, setTo] = useState(""); const [body, setBody] = useState("");
  const [sent, setSent] = useState("");
  const awaitRef = useRef<"to" | "body" | null>(null);
  const [awaiting, setAwaiting] = useState<"to" | "body" | null>(null);
  const setAwait = (a: "to" | "body" | null) => { awaitRef.current = a; setAwaiting(a); };
  const bodyRef = useRef(body); bodyRef.current = body;

  const dictate = (append = false) => {
    if (!append) setBody("");
    setAwait("body");
    say(append ? "Te escucho, continúa con tu mensaje." : `${to ? `Mensaje para ${to}. ` : ""}Te escucho. Dicta tu mensaje.`);
  };

  const doSend = async () => {
    const text = bodyRef.current;
    const contact = to ? contacts.find((c) => norm(c.name).includes(norm(to)) || norm(to).includes(norm(c.name))) : undefined;
    void apiPost({ action: "addHistory", kind: "mensaje", title: `Mensaje para ${to || "contacto"}`, content: text });
    const done = (how: string) => {
      setSent(`Mensaje para ${to || "tu contacto"}: “${text}”. ${how}`);
      playSound("success", settings); buzzKind.success(settings);
    };
    if (contact) {
      done("Se abrió tu aplicación de SMS con el mensaje listo.");
      say(`Abro tus mensajes con el texto listo para ${contact.name}. Solo falta pulsar enviar en esa aplicación; Android no permite que otra app lo envíe sola.`, {
        listen: false, onDone: () => { window.location.href = `sms:${contact.phone.replace(/[^\d+]/g, "")}?body=${encodeURIComponent(text)}`; },
      });
      return;
    }
    const r = await shareText(text, "Mensaje enviado con TE ESCUCHO");
    if (r === "ok") { done("Se abrió el menú para compartir."); say("Abrí el menú para compartir. Elige WhatsApp, SMS o correo para enviarlo."); }
    else if (r === "gesture") kit.needTap("Para abrir el menú de compartir necesito un toque.", () => { void navigator.share?.({ title: "Mensaje", text }).then(() => done("Compartido."), () => {}); });
    else if (r === "cancel") say("No se envió. Tu mensaje sigue aquí. Di enviar para intentarlo de nuevo.");
    else { await navigator.clipboard?.writeText(text).catch(() => {}); done("Copiado al portapapeles."); say("En este dispositivo no puedo abrir el menú de compartir, así que copié el mensaje. Puedes pegarlo en tu aplicación de mensajes."); }
  };

  const askSend = () => {
    const b = bodyRef.current;
    if (!b.trim()) { say("Todavía no hay mensaje. Di dictar para escribirlo."); return; }
    kit.ask(`¿Envío este mensaje${to ? ` para ${to}` : ""}? Dice: ${b}. Responde sí o no.`, () => void doSend(), () => say("No lo envié. Tu mensaje sigue aquí. Puedes decir añadir más, borrar o enviar."));
  };

  useVoiceCommands(kit.register, async (raw, t) => {
    if (awaitRef.current === "body") {
      if (/^(cancelar|cancela)$/.test(t)) { setAwait(null); say("Dictado cancelado. Di dictar para empezar de nuevo."); return true; }
      const added = raw.trim();
      const nb = bodyRef.current ? `${bodyRef.current} ${added}` : capFirst(added);
      setBody(nb); bodyRef.current = nb; setAwait(null);
      say(`Escribí: ${added}. Di enviar, escuchar, añadir más, o borrar.`);
      return true;
    }
    if (awaitRef.current === "to") {
      const name = capFirst(raw.replace(/^(es )?(para )?/i, "").trim());
      setTo(name); setAwait("body");
      say(`Mensaje para ${name}. Te escucho, dicta tu mensaje.`);
      return true;
    }
    let m: RegExpMatchArray | null;
    if ((m = raw.match(/^\s*(?:es\s+)?para\s+(.+)$/i))) {
      const name = capFirst(m[1].replace(/[.]$/, "").trim());
      setTo(name);
      if (!bodyRef.current) { setAwait("body"); say(`Mensaje para ${name}. Te escucho, dicta tu mensaje.`); }
      else say(`Ahora el mensaje es para ${name}. Di enviar cuando quieras.`);
      return true;
    }
    if (/\b(destinatario|a quien)\b/.test(t)) { setAwait("to"); say("¿Para quién es el mensaje?"); return true; }
    if (/\b(anadir|agregar|anade|agrega|continuar|añadir)\b/.test(t)) { dictate(true); return true; }
    if (/\b(dictar|dicta|escribir|nuevo|redactar|otro)\b/.test(t)) { dictate(false); return true; }
    if (/\b(escuchar|leer|lee|leelo|repasar|como quedo)\b/.test(t)) { say(bodyRef.current ? `Tu mensaje${to ? ` para ${to}` : ""} dice: ${bodyRef.current}. Di enviar, añadir más o borrar.` : "Aún no hay mensaje. Di dictar."); return true; }
    if (/\b(enviar|envia|envialo|mandar|manda|mandalo)\b/.test(t)) { askSend(); return true; }
    if (/\b(borrar|borra|borralo|eliminar|limpiar)\b/.test(t)) { kit.ask("¿Borro el mensaje? Responde sí o no.", () => { setBody(""); bodyRef.current = ""; setSent(""); say("Mensaje borrado. Di dictar para escribir otro."); }); return true; }
    if (/\bcopiar\b/.test(t)) { await navigator.clipboard?.writeText(bodyRef.current).catch(() => {}); say("Mensaje copiado."); return true; }
    return false;
  }, () => awaitRef.current !== null);

  return (
    <section aria-labelledby="msg-title">
      <h1 id="msg-title" className="text-white font-black text-2xl px-1">Mensajes</h1>
      <p className="text-[#DCCCF5] font-semibold px-1 mb-3">Di «para María», luego dicta tu mensaje. Después: «escuchar», «enviar», «añadir más» o «borrar». Nunca envío nada sin tu «sí».</p>

      <div className="glass rounded-[26px] p-4 space-y-3">
        <div>
          <label htmlFor="m-to" className="font-extrabold text-[#49336D] block mb-1">¿Para quién es?</label>
          <input id="m-to" value={to} onChange={(e) => setTo(e.target.value)} className="field" placeholder="Nombre del contacto (ej.: María)" />
        </div>
        <div>
          <label htmlFor="m-body" className="font-extrabold text-[#49336D] block mb-1">Tu mensaje</label>
          <textarea id="m-body" value={body} onChange={(e) => setBody(e.target.value)} rows={4} className="field" placeholder="Di «dictar» y habla, o escribe aquí…" aria-describedby="m-hint" />
          <p id="m-hint" className="text-sm font-semibold text-[#7655A6] mt-1">{awaiting === "body" ? `🎙️ Dictando… ${interim}` : `${body.length} caracteres.`}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => dictate(Boolean(body))} className={`tap rounded-[20px] font-black text-white shadow ${awaiting === "body" ? "bg-[#55BDB2] animate-pulse" : "bg-[#49336D]"}`} aria-label="Dictar el mensaje con tu voz">{awaiting === "body" ? "🔴 Escuchando…" : "🎙️ Dictar mensaje"}</button>
          <button type="button" onClick={() => body.trim() && say(`Tu mensaje para ${to || "tu contacto"} dice: ${body}`)} disabled={!body.trim()} className="btn-teal tap disabled:opacity-50" aria-label="Escuchar el mensaje en voz alta">🔊 Escuchar mensaje</button>
          <button type="button" onClick={async () => { await navigator.clipboard?.writeText(body).catch(() => {}); say("Mensaje copiado."); }} disabled={!body.trim()} className="chip tap bg-[#EDE4F8] text-[#49336D] disabled:opacity-50" aria-label="Copiar el mensaje">📋 Copiar</button>
          <button type="button" onClick={() => { setBody(""); setSent(""); }} className="chip tap bg-white text-red-700 border-2 border-[#DCCCF5]" aria-label="Borrar el mensaje">🗑️ Borrar</button>
        </div>
        <button type="button" disabled={!body.trim()} onClick={askSend} className="btn-primary tap w-full py-3.5 text-lg disabled:opacity-50" aria-label="Revisar y confirmar el envío del mensaje">Enviar mensaje…</button>
        {sent && <p className="rounded-2xl bg-[#E6F7F4] border-2 border-[#BCE9E4] px-4 py-3 font-bold text-[#205E57]">{sent}</p>}
        <p className="text-sm font-semibold text-[#7655A6]">Si el destinatario es uno de tus contactos de emergencia, abro tus SMS con el texto listo. Si no, el menú de compartir (WhatsApp, SMS, correo…).</p>
      </div>
    </section>
  );
}

/* ============ Aprender ============ */
function LearnView({ settings, say, stopAll, kit }: ViewBase) {
  const [current, setCurrent] = useState<string | null>(null);
  const [cat, setCat] = useState("Todo");
  const cats = ["Todo", ...Array.from(new Set(LEARNING.map((l) => l.category)))];
  const list = LEARNING.filter((l) => cat === "Todo" || l.category === cat);

  const play = (id: string) => {
    const idx = LEARNING.findIndex((l) => l.id === id);
    const item = LEARNING[idx];
    setCurrent(id);
    playSound("open", settings);
    say(`${item.title}. ${item.text} Fin. ${idx + 1 < LEARNING.length ? "Di siguiente para el próximo audio, " : ""}di otro número, o menú para volver.`);
  };

  useVoiceCommands(kit.register, async (raw, t) => {
    const n = parseNumber(raw);
    if (n && n >= 1 && n <= LEARNING.length) { play(LEARNING[n - 1].id); return true; }
    if (n) { say(`Tengo ${LEARNING.length} audios. Di un número del uno al ${LEARNING.length}.`); return true; }
    const idx = current ? LEARNING.findIndex((l) => l.id === current) : -1;
    if (/\b(siguiente|otro|proximo)\b/.test(t)) { play(LEARNING[(idx + 1) % LEARNING.length].id); return true; }
    if (/\bresumen\b/.test(t) && idx >= 0) { say(`${LEARNING[idx].text.slice(0, 220)}… Di repite o siguiente.`); return true; }
    if (/\b(lista|cuales|que hay|titulos)\b/.test(t)) { say(viewPrompt("learn", { mode: "guiado", currentRoom: "", rooms: [], historyCount: 0 })); return true; }
    const byWord = LEARNING.find((l) => norm(l.title).split(" ").some((w) => w.length > 4 && t.includes(w)) || t.includes(norm(l.category)));
    if (byWord) { play(byWord.id); return true; }
    return false;
  });

  return (
    <section aria-labelledby="learn-title">
      <h1 id="learn-title" className="text-white font-black text-2xl px-1">Aprender y escuchar</h1>
      <p className="text-[#DCCCF5] font-semibold px-1 mb-3">Di el número del audio que quieres escuchar, «siguiente» o «resumen».</p>
      <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Filtrar por categoría">
        {cats.map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)} aria-pressed={cat === c} className={`chip tap px-4 ${cat === c ? "bg-[#55BDB2] text-white" : "bg-white/90 text-[#49336D]"}`}>{c}</button>
        ))}
      </div>
      <div className="space-y-3">
        {list.map((l, i) => (
          <article key={l.id} className="glass rounded-[24px] p-4 card-in" style={{ animationDelay: `${i * 0.07}s` }}>
            <p className="text-xs font-black tracking-wide text-[#55BDB2]">{LEARNING.indexOf(l) + 1} · {l.category.toUpperCase()} · {l.minutes} MIN</p>
            <h2 className="font-black text-[#49336D] text-lg leading-snug mt-0.5">{l.title}</h2>
            <p className="text-[15px] mt-1 line-clamp-3">{l.text}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <button type="button" onClick={() => play(l.id)} className="btn-primary tap px-4 py-2.5" aria-label={`Reproducir: ${l.title}`}>{current === l.id ? "🔊 Reproduciendo…" : "▶ Reproducir"}</button>
              <button type="button" onClick={() => { stopAll(); setCurrent(null); }} className="chip tap px-4 bg-white text-[#49336D] border-2 border-[#DCCCF5]" aria-label="Pausar la reproducción">⏸ Pausar</button>
              <button type="button" onClick={() => say(l.text.slice(0, 220) + "…")} className="chip tap px-4 bg-[#BCE9E4] text-[#205E57]" aria-label={`Escuchar resumen de: ${l.title}`}>Resumen</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ============ Historial ============ */
function HistoryView({ history, setHistory, settings, say, stopAll, kit, apiPost, onClearChats }: ViewBase & {
  history: Hist[]; setHistory: React.Dispatch<React.SetStateAction<Hist[]>>;
  apiPost: ApiPost; onClearChats: () => Promise<void>;
}) {
  const [filter, setFilter] = useState("Todo");
  const idxRef = useRef(-1);
  const kinds = ["Todo", ...Array.from(new Set(history.map((h) => h.kind)))];
  const list = history.filter((h) => filter === "Todo" || h.kind === filter);

  const remove = async (h: Hist) => { await apiPost({ action: "deleteHistory", id: h.id }); setHistory((hs) => hs.filter((x) => x.id !== h.id)); say(`He eliminado ${h.title} del historial.`); };
  const clearAll = async () => { await apiPost({ action: "clearHistory" }); setHistory([]); idxRef.current = -1; playSound("success", settings); say("Historial eliminado. Tu espacio está limpio."); };
  const readAt = (i: number) => {
    if (!history.length) { say("El historial está vacío."); return; }
    if (i >= history.length) { say("No hay más registros. Di anterior, o menú para volver."); return; }
    if (i < 0) { say("Ese era el primero. Di siguiente."); return; }
    idxRef.current = i;
    const h = history[i];
    say(`Registro ${i + 1} de ${history.length}. ${h.kind}: ${h.title}. ${h.content}. Di siguiente, anterior, o borrar este.`);
  };

  useVoiceCommands(kit.register, async (_raw, t) => {
    if (/\b(borrar|borra|eliminar|elimina)\b.*\btodo\b/.test(t)) { kit.ask("¿Borro todo el historial? No se puede deshacer. Responde sí o no.", () => void clearAll()); return true; }
    if (/\b(borrar|borra|eliminar|elimina)\b.*\bconversaciones\b/.test(t)) { kit.ask("¿Borro las conversaciones guardadas? Responde sí o no.", () => { void onClearChats().then(() => say("Conversaciones eliminadas.")); }); return true; }
    if (/\b(borrar|borra|eliminar|elimina)\b/.test(t)) {
      const h = history[idxRef.current];
      if (!h) { say("Primero di escuchar para elegir un registro."); return true; }
      kit.ask(`¿Borro ${h.title}? Responde sí o no.`, () => void remove(h));
      return true;
    }
    if (/\b(siguiente|otro|proximo)\b/.test(t)) { readAt(idxRef.current + 1); return true; }
    if (/\banterior\b/.test(t)) { readAt(idxRef.current - 1); return true; }
    if (/\b(escuchar|escuchalo|ultimo|reciente|empezar|oir)\b/.test(t)) { readAt(0); return true; }
    if (/\b(cuantos|cuantas)\b/.test(t)) { say(`Tienes ${history.length} registros.`); return true; }
    return false;
  });

  return (
    <section aria-labelledby="hist-title">
      <h1 id="hist-title" className="text-white font-black text-2xl px-1">Historial</h1>
      <p className="text-[#DCCCF5] font-semibold px-1 mb-3">Di «escuchar», «siguiente», «anterior», «borrar este» o «borrar todo».</p>
      <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Filtrar historial">
        {kinds.map((k) => (
          <button key={k} type="button" onClick={() => setFilter(k)} aria-pressed={filter === k} className={`chip tap px-4 ${filter === k ? "bg-[#55BDB2] text-white" : "bg-white/90 text-[#49336D]"}`}>{k}</button>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="glass rounded-[26px] p-6 text-center">
          <p className="text-4xl" aria-hidden>🕘</p>
          <p className="font-black text-[#49336D] mt-2">Todavía no hay registros aquí.</p>
          <p className="font-semibold text-[#7655A6]">Cuando leas un texto o reconozcas un objeto, quedará guardado para escucharlo de nuevo.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((h) => (
            <li key={h.id} className="glass rounded-[22px] p-4">
              <p className="text-xs font-black text-[#55BDB2]">{h.kind.toUpperCase()}{h.createdAt ? ` · ${new Date(h.createdAt).toLocaleString("es-ES")}` : ""}</p>
              <p className="font-black text-[#49336D] mt-0.5">{h.title}</p>
              <p className="text-[15px] mt-1 line-clamp-3">{h.content}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                <button type="button" onClick={() => say(`${h.title}. ${h.content}`)} className="chip tap px-4 bg-[#49336D] text-white" aria-label={`Escuchar de nuevo: ${h.title}`}>🔊 Escuchar</button>
                <button type="button" onClick={() => void remove(h)} className="chip tap px-4 bg-white text-red-700 border-2 border-[#DCCCF5]" aria-label={`Eliminar del historial: ${h.title}`}>🗑️ Eliminar</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2 mt-4">
        <button type="button" onClick={() => kit.ask("¿Borro todo el historial? Responde sí o no.", () => void clearAll())} disabled={!history.length} className="chip tap px-4 bg-[#FDF0E2] text-[#8A4B12] border-2 border-[#F2C894] disabled:opacity-50" aria-label="Borrar todo el historial">🗑️ Borrar todo el historial</button>
        <button type="button" onClick={async () => { await onClearChats(); say("Conversaciones anteriores eliminadas."); }} className="chip tap px-4 bg-white/90 text-[#49336D]" aria-label="Borrar las conversaciones guardadas">Borrar conversaciones</button>
        <button type="button" onClick={() => stopAll()} className="chip tap px-4 bg-white/90 text-[#49336D]" aria-label="Detener la voz">⏹ Detener voz</button>
      </div>
    </section>
  );
}

/* ============ Ayuda ============ */
function HelpView({ settings, onGo }: { settings: FullSettings; onGo: (v: ViewKey) => void }) {
  return (
    <section aria-labelledby="help-title">
      <h1 id="help-title" className="text-white font-black text-2xl px-1">Ayuda</h1>
      <p className="text-[#DCCCF5] font-semibold px-1 mb-3">Di el número de la opción. En cualquier momento: «menú», «opciones», «repite», «detente», «más despacio», «emergencia», «duérmete».</p>
      <div className="space-y-3">
        {MENU.map((m) => (
          <div key={m.view} className="glass rounded-[22px] p-4 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#49336D] text-white font-black grid place-items-center shrink-0" aria-hidden>{m.n}</span>
            <div className="flex-1">
              <p className="font-black text-[#49336D]">{MODULE_ICONS[m.view]} {m.name}</p>
              <p className="text-[15px] font-semibold">{capFirst(m.desc)}</p>
            </div>
            <button type="button" onClick={() => onGo(m.view)} className="chip tap px-4 bg-[#49336D] text-white shrink-0" aria-label={`Ir a ${m.name}`}>Ir</button>
          </div>
        ))}
      </div>
      <p className="text-white/80 text-sm font-semibold mt-3 px-1">Modo actual: {settings.mode}. Dime «modo guiado», «modo independiente» o «modo experto».</p>
    </section>
  );
}

/* ============ Ajustes ============ */
function SettingsView({ settings, updateSettings, say, stopAll, kit, onBack, onAccount, hasSession, contacts, setContacts, apiPost, listen }: ViewBase & {
  updateSettings: (p: Partial<FullSettings>, a?: string) => void;
  onBack: () => void; onAccount: () => void; hasSession: boolean; contacts: Contact[]; setContacts: React.Dispatch<React.SetStateAction<Contact[]>>;
  apiPost: ApiPost; listen: () => void;
}) {
  const [cName, setCName] = useState(""); const [cPhone, setCPhone] = useState("");
  const [permMsg, setPermMsg] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => setVoices(window.speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith("es")));
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => { window.speechSynthesis.onvoiceschanged = null; };
  }, []);

  const testVoice = () => say(`Hola, soy ${ASSISTANT}. Así suena mi voz con tus ajustes actuales. ¿Quieres cambiar algo más?`);
  useVoiceCommands(kit.register, async (_raw, t) => {
    if (/\b(prueba|probar)\b/.test(t)) { testVoice(); return true; }
    if (/\bcontacto/.test(t)) { say("Los contactos de emergencia se añaden en Mi casa. Di menú, luego cuatro, y después agregar contacto de emergencia."); return true; }
    if (/\b(como estoy|ajustes actuales|configuracion actual)\b/.test(t)) {
      say(`Velocidad ${settings.rate.toFixed(1).replace(".", ",")}, volumen ${Math.round(settings.volume * 100)} por ciento, voz ${settings.voiceGender}, modo ${settings.mode}, sonidos ${settings.soundOn ? "activados" : "desactivados"}, vibración ${settings.vibration ? "activada" : "desactivada"}.`);
      return true;
    }
    return false;
  });

  const askPerm = async (kind: "mic" | "camera" | "location") => {
    setPermMsg("");
    try {
      if (kind === "mic") { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach((t) => t.stop()); setPermMsg("✅ Micrófono permitido."); say("Micrófono permitido."); }
      if (kind === "camera") { const s = await navigator.mediaDevices.getUserMedia({ video: true }); s.getTracks().forEach((t) => t.stop()); setPermMsg("✅ Cámara permitida."); say("Cámara permitida."); }
      if (kind === "location") {
        navigator.geolocation.getCurrentPosition(() => { setPermMsg("✅ Ubicación permitida."); say("Ubicación permitida."); }, () => setPermMsg("❌ La ubicación no se concedió."), { timeout: 8000 });
      }
    } catch { setPermMsg("❌ No se concedió el permiso. Revisa los ajustes del teléfono."); say("No se concedió el permiso. Puedes revisarlo en los ajustes de tu teléfono."); }
  };

  const toggle = (key: keyof FullSettings, label: string) => (
    <button type="button" aria-pressed={Boolean(settings[key])} onClick={() => { const v = !settings[key]; updateSettings({ [key]: v } as Partial<FullSettings>); say(`${label} ${v ? "activado" : "desactivado"}.`); }}
      className={`chip tap px-4 ${settings[key] ? "bg-[#55BDB2] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`} aria-label={`${label}: ${settings[key] ? "activado" : "desactivado"}. Pulsa para cambiar`}>
      {label}: {settings[key] ? "Sí" : "No"}
    </button>
  );

  return (
    <section aria-labelledby="set-title">
      <div className="flex items-center gap-2 mb-3">
        <h1 id="set-title" className="text-white font-black text-2xl px-1 flex-1">Ajustes y accesibilidad</h1>
        <button type="button" onClick={onBack} className="chip tap px-4 bg-white text-[#49336D] shadow" aria-label="Volver al menú principal">⌂ Menú</button>
      </div>
      <p className="text-[#DCCCF5] font-semibold px-1 mb-3">Por voz, en cualquier pantalla: «más despacio», «más rápido», «sube el volumen», «voz masculina», «modo experto», «quitar vibración», «probar voz»…</p>

      <div className="glass rounded-[26px] p-4 space-y-4">
        <div>
          <h2 className="font-black text-[#49336D] text-lg">🎙️ Mi voz</h2>
          <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Tipo de voz">
            {(["femenina", "masculina"] as const).map((g) => (
              <button key={g} type="button" aria-pressed={settings.voiceGender === g} onClick={() => updateSettings({ voiceGender: g }, `Voz ${g} seleccionada.`)}
                className={`chip tap px-4 capitalize ${settings.voiceGender === g ? "bg-[#49336D] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`} aria-label={`Usar voz ${g}`}>Voz {g}</button>
            ))}
          </div>
          {voices.length > 0 && (
            <div className="mt-2">
              <label htmlFor="voice-pick" className="font-bold text-sm">Voces del sistema en español</label>
              <select id="voice-pick" className="field mt-1" aria-label="Escuchar una voz del sistema" defaultValue="" onChange={(e) => { if (e.target.value) say(`Prueba de voz: ${e.target.value}`); }}>
                <option value="">Automática en español</option>
                {voices.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}
              </select>
            </div>
          )}
          <label htmlFor="rate" className="font-extrabold text-[#49336D] block mt-3">Velocidad al hablar: {settings.rate.toFixed(2)}×</label>
          <input id="rate" type="range" min={0.6} max={1.6} step={0.05} value={settings.rate} onChange={(e) => updateSettings({ rate: Number(e.target.value) })} className="w-full accent-[#7655A6] h-10" aria-label="Velocidad de la voz del asistente" />
          <label htmlFor="vol" className="font-extrabold text-[#49336D] block mt-1">Volumen de mi voz: {Math.round(settings.volume * 100)}%</label>
          <input id="vol" type="range" min={0} max={1} step={0.05} value={settings.volume} onChange={(e) => updateSettings({ volume: Number(e.target.value) })} className="w-full accent-[#7655A6] h-10" aria-label="Volumen de la voz del asistente" />
          <label htmlFor="lang" className="font-extrabold text-[#49336D] block mt-1 mb-1">Idioma y acento</label>
          <select id="lang" value={settings.lang} onChange={(e) => updateSettings({ lang: e.target.value }, "Idioma cambiado.")} className="field" aria-label="Idioma de la voz">
            <option value="es-ES">Español (España)</option><option value="es-MX">Español (México)</option><option value="es-PE">Español (Perú)</option>
            <option value="es-US">Español (EE. UU.)</option><option value="es-419">Español (Latinoamérica)</option><option value="en-US">English (US)</option>
          </select>
          <div className="flex flex-wrap gap-2 mt-3">
            <button type="button" onClick={testVoice} className="btn-primary tap px-4 py-2.5" aria-label="Escuchar una prueba de mi voz">🔊 Probar mi voz</button>
            <button type="button" onClick={() => { stopAll(); }} className="chip tap px-4 bg-[#EDE4F8] text-[#49336D]" aria-label="Detener la voz">⏹ Detener</button>
            <button type="button" onClick={listen} className="chip tap px-4 bg-[#BCE9E4] text-[#205E57]" aria-label="Probar el micrófono hablándome">🎙️ Probar micrófono</button>
          </div>
        </div>

        <div>
          <h2 className="font-black text-[#49336D] text-lg">🧭 Modo de uso</h2>
          <div className="grid grid-cols-3 gap-2 mt-2" role="group" aria-label="Modo de uso de la aplicación">
            {([["guiado", "Guiado", "Te explico cada paso"], ["independiente", "Independiente", "Menos explicaciones"], ["experto", "Experto", "Instrucciones breves"]] as const).map(([m, t, d]) => (
              <button key={m} type="button" aria-pressed={settings.mode === m} onClick={() => { updateSettings({ mode: m }); say(`Modo ${t} activado. ${d}.`); }}
                className={`tap rounded-[18px] p-3 ${settings.mode === m ? "bg-[#49336D] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`} aria-label={`Modo ${t}: ${d}`}>
                <span className="block font-black text-sm">{t}</span><span className="block text-xs font-semibold opacity-85">{d}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-black text-[#49336D] text-lg">🎙️ Solo voz</h2>
          <div className="flex flex-wrap gap-2 mt-2">
            {toggle("voiceOnly", "Escuchar después de cada respuesta")}
          </div>
          <p className="text-sm font-semibold text-[#7655A6] mt-1">Activado: tras cada respuesta suena un tono y te escucho, sin tocar nada. Si no hablas durante un rato me quedo en espera: di «Sam» y vuelvo. Di «duérmete» para pausar o «apaga el micrófono» para apagarlo del todo.</p>
        </div>

        <div>
          <h2 className="font-black text-[#49336D] text-lg">👁️ Visión y lectura</h2>
          <label htmlFor="tsize" className="font-extrabold text-[#49336D] block mt-2">Tamaño del texto</label>
          <input id="tsize" type="range" min={1} max={4} step={1} value={settings.textSize} onChange={(e) => updateSettings({ textSize: Number(e.target.value) })} className="w-full accent-[#7655A6] h-10" aria-label="Tamaño del texto en la pantalla" />
          <p className="font-bold text-sm">Tamaño actual: {["", "Normal", "Grande", "Muy grande", "Enorme"][settings.textSize]}.</p>
          <p className="font-extrabold text-[#49336D] mt-3 mb-1">Contraste</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tema de contraste">
            {([["normal", "Normal (morado y crema)"], ["hc-claro", "Alto contraste claro"], ["hc-oscuro", "Alto contraste oscuro"]] as const).map(([c, t]) => (
              <button key={c} type="button" aria-pressed={settings.contrast === c} onClick={() => updateSettings({ contrast: c }, `Tema ${t} activado.`)}
                className={`chip tap px-4 ${settings.contrast === c ? "bg-[#49336D] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`} aria-label={`Tema de contraste: ${t}`}>{t}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {toggle("reduceMotion", "Reducir movimiento")}
          </div>
        </div>

        <div>
          <h2 className="font-black text-[#49336D] text-lg">🔊 Sonidos y vibración</h2>
          <div className="flex flex-wrap gap-2 mt-2">
            {toggle("soundOn", "Sonidos (incluye el tono para hablar)")}
            {toggle("vibration", "Vibraciones")}
          </div>
          <label htmlFor="svol" className="font-extrabold text-[#49336D] block mt-3">Volumen de sonidos: {Math.round(settings.soundVolume * 100)}%</label>
          <input id="svol" type="range" min={0} max={1} step={0.1} value={settings.soundVolume} onChange={(e) => updateSettings({ soundVolume: Number(e.target.value) })} className="w-full accent-[#7655A6] h-10" aria-label="Volumen de los sonidos de interfaz" />
        </div>

        <div>
          <h2 className="font-black text-[#49336D] text-lg">🔐 Permisos y privacidad</h2>
          <div className="flex flex-wrap gap-2 mt-2">
            <button type="button" onClick={() => void askPerm("mic")} className="chip tap px-4 bg-[#BCE9E4] text-[#205E57]" aria-label="Permitir el uso del micrófono">🎙️ Micrófono</button>
            <button type="button" onClick={() => void askPerm("camera")} className="chip tap px-4 bg-[#BCE9E4] text-[#205E57]" aria-label="Permitir el uso de la cámara">📷 Cámara</button>
            <button type="button" onClick={() => void askPerm("location")} className="chip tap px-4 bg-[#BCE9E4] text-[#205E57]" aria-label="Permitir el uso de la ubicación">📍 Ubicación</button>
          </div>
          {permMsg && <p className="font-bold mt-2" role="status">{permMsg}</p>}
          <ul className="list-disc pl-5 mt-2 text-[15px] space-y-1 font-semibold">
            <li>El micrófono solo escucha justo después de que yo hable (cuando suena el tono). En reposo no escucho.</li>
            <li>La cámara solo captura cuando dices «foto». No se guardan imágenes.</li>
            <li>La ubicación solo se activa en Orientación en la calle y puedes detenerla diciendo «detener ubicación».</li>
            <li>En el navegador, el reconocimiento de voz de Chrome usa internet. En la app de Android se usa el reconocedor del teléfono.</li>
            <li>Puedes borrar tu historial diciendo «borrar todo» en Historial.</li>
          </ul>
        </div>

        <div>
          <h2 className="font-black text-[#49336D] text-lg">🆘 Contacto de emergencia</h2>
          <ul className="space-y-1 mt-1 font-semibold">
            {contacts.map((c) => (
              <li key={c.id} className="flex items-center gap-2 bg-[#FFF7EE] border-2 border-[#F2C894] rounded-2xl px-3 py-2">
                <span className="flex-1">{c.name} · {c.phone}</span>
                <button type="button" onClick={async () => { await apiPost({ action: "deleteContact", id: c.id }); setContacts((cs) => cs.filter((x) => x.id !== c.id)); }} className="chip tap px-3 bg-white text-red-700" aria-label={`Eliminar contacto ${c.name}`}>✕</button>
              </li>
            ))}
            {contacts.length === 0 && <li className="text-[#7655A6]">Sin contacto guardado. Por voz: en Mi casa, di «agregar contacto de emergencia».</li>}
          </ul>
          <form onSubmit={async (e) => { e.preventDefault(); if (!cName || !cPhone) return; await apiPost({ action: "addContact", name: cName, phone: cPhone, relation: "Emergencia" }); setContacts((cs) => [...cs, { id: Date.now(), name: cName, phone: cPhone, relation: "Emergencia" }]); say("Contacto de emergencia guardado."); setCName(""); setCPhone(""); }} className="flex gap-2 mt-2 flex-wrap">
            <label htmlFor="scn" className="sr-only">Nombre del contacto de emergencia</label>
            <input id="scn" value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Nombre" className="field flex-1 min-w-[130px]" required />
            <label htmlFor="scp" className="sr-only">Teléfono del contacto de emergencia</label>
            <input id="scp" value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="Teléfono" type="tel" className="field flex-1 min-w-[130px]" required />
            <button type="submit" className="btn-primary tap px-4" aria-label="Guardar contacto de emergencia">Guardar</button>
          </form>
        </div>

        <div>
          <h2 className="font-black text-[#49336D] text-lg">👤 Cuenta</h2>
          <p className="text-[15px] font-semibold mt-1">{hasSession ? "Has iniciado sesión." : "Estás usando la app como invitado. Crear una cuenta es opcional."}</p>
          <button type="button" onClick={onAccount} className="chip tap px-4 bg-[#EDE4F8] text-[#49336D] mt-2" aria-label="Crear cuenta o iniciar sesión">Crear cuenta o iniciar sesión</button>
        </div>
      </div>
    </section>
  );
}
