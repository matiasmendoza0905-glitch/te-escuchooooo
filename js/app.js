"use strict";
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // rg:react
  var require_react = __commonJS({
    "rg:react"(exports, module) {
      "use strict";
      module.exports = window.React;
    }
  });

  // rg:react/jsx-runtime
  var require_jsx_runtime = __commonJS({
    "rg:react/jsx-runtime"(exports, module) {
      "use strict";
      module.exports = window.ReactJSX;
    }
  });

  // tess:tess
  var require_tess = __commonJS({
    "tess:tess"(exports, module) {
      "use strict";
      var cargar = () => new Promise((ok, fallo) => {
        if (window.Tesseract) return ok(window.Tesseract);
        const s = document.createElement("script");
        s.src = window.TE_CONFIG && window.TE_CONFIG.tesseractSrc || "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
        s.onload = () => ok(window.Tesseract);
        s.onerror = fallo;
        document.head.appendChild(s);
      });
      module.exports = { default: { recognize: async (...a) => (await cargar()).recognize(...a) } };
    }
  });

  // rg:react-dom/client
  var require_client = __commonJS({
    "rg:react-dom/client"(exports, module) {
      "use strict";
      module.exports = window.ReactDOMClient;
    }
  });

  // ../web-next/src/app/page.tsx
  var import_react = __toESM(require_react());

  // ../web-next/src/lib/voice.ts
  var win = () => typeof window === "undefined" ? null : window;
  var nativeTTS = () => {
    var _a, _b;
    return (_b = (_a = win()) == null ? void 0 : _a.TTS) != null ? _b : null;
  };
  var nativeSR = () => {
    var _a, _b, _c;
    return (_c = (_b = (_a = win()) == null ? void 0 : _a.plugins) == null ? void 0 : _b.speechRecognition) != null ? _c : null;
  };
  var isCordova = () => {
    var _a;
    return Boolean((_a = win()) == null ? void 0 : _a.cordova);
  };
  function whenDeviceReady() {
    return new Promise((ok) => {
      if (!isCordova()) return ok();
      let done = false;
      const fin = () => {
        if (!done) {
          done = true;
          ok();
        }
      };
      document.addEventListener("deviceready", fin, { once: true });
      setTimeout(fin, 6e3);
    });
  }
  function voicesReady() {
    return new Promise((ok) => {
      var _a, _b;
      const w2 = win();
      if (!w2 || !("speechSynthesis" in w2) || nativeTTS() || w2.speechSynthesis.getVoices().length) return ok();
      const t = setTimeout(ok, 1200);
      (_b = (_a = w2.speechSynthesis).addEventListener) == null ? void 0 : _b.call(_a, "voiceschanged", () => {
        clearTimeout(t);
        ok();
      }, { once: true });
    });
  }
  var keepAliveId = null;
  function pickVoice(gender, lang) {
    var _a;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    const exact = voices.filter((v) => {
      var _a2;
      return ((_a2 = v.lang) == null ? void 0 : _a2.toLowerCase().replace("_", "-")) === lang.toLowerCase();
    });
    const es = voices.filter((v) => {
      var _a2;
      return (_a2 = v.lang) == null ? void 0 : _a2.toLowerCase().startsWith(lang.slice(0, 2));
    });
    const pool = exact.length ? exact : es.length ? es : voices;
    const femaleHints = ["m\xF3nica", "monica", "elena", "luc\xEDa", "lucia", "mar\xEDa", "maria", "female", "zira", "samantha", "google espa\xF1ol", "paulina", "francisca", "marta", "sara", "camila", "helena", "laura"];
    const maleHints = ["jorge", "diego", "male", "david", "alex", "pablo", "enrique", "raul", "ra\xFAl", "juan", "carlos", "andr\xE9s", "andres"];
    const hints = gender === "femenina" ? femaleHints : maleHints;
    const match = pool.find((v) => hints.some((h) => v.name.toLowerCase().includes(h)));
    return (_a = match != null ? match : pool[0]) != null ? _a : null;
  }
  function speak(text, settings, opts) {
    var _a;
    const clean = text.replace(/[*`#_>]/g, "").replace(/\s+/g, " ").trim();
    let finished = false;
    const end = () => {
      var _a2;
      if (!finished) {
        finished = true;
        (_a2 = opts == null ? void 0 : opts.onEnd) == null ? void 0 : _a2.call(opts);
      }
    };
    if (!clean) {
      end();
      return true;
    }
    const tts = nativeTTS();
    if (tts) {
      try {
        (_a = opts == null ? void 0 : opts.onStart) == null ? void 0 : _a.call(opts);
        const r = tts.speak({ text: clean, locale: settings.lang, rate: settings.rate }, end, end);
        if (r && typeof r.then === "function") r.then(end, end);
        return true;
      } catch (e) {
      }
    }
    const w2 = win();
    if (!w2 || !("speechSynthesis" in w2)) {
      end();
      return false;
    }
    try {
      w2.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = settings.lang;
      u.rate = settings.rate;
      u.volume = settings.volume;
      const v = pickVoice(settings.voiceGender, settings.lang);
      if (v) {
        u.voice = v;
        u.lang = v.lang;
      }
      let started = false;
      u.onstart = () => {
        var _a2;
        started = true;
        (_a2 = opts == null ? void 0 : opts.onStart) == null ? void 0 : _a2.call(opts);
      };
      u.onboundary = (e) => {
        if (e.name === "word" || !e.name) uiPulse("te-voz-palabra");
      };
      u.onend = () => end();
      u.onerror = (e) => {
        if (e.error === "not-allowed" && (opts == null ? void 0 : opts.onBlocked)) {
          finished = true;
          opts.onBlocked();
          return;
        }
        end();
      };
      w2.speechSynthesis.speak(u);
      if ((opts == null ? void 0 : opts.detectBlock) && opts.onBlocked) {
        setTimeout(() => {
          var _a2;
          if (!started && !finished && !w2.speechSynthesis.speaking) {
            finished = true;
            w2.speechSynthesis.cancel();
            (_a2 = opts.onBlocked) == null ? void 0 : _a2.call(opts);
          }
        }, 3500);
      }
      if (keepAliveId) window.clearInterval(keepAliveId);
      if (!/android/i.test(navigator.userAgent)) {
        keepAliveId = window.setInterval(() => {
          if (!w2.speechSynthesis.speaking) {
            if (keepAliveId) window.clearInterval(keepAliveId);
            keepAliveId = null;
            return;
          }
          w2.speechSynthesis.pause();
          w2.speechSynthesis.resume();
        }, 1e4);
      }
      return true;
    } catch (e) {
      end();
      return false;
    }
  }
  function stopSpeaking() {
    const tts = nativeTTS();
    if (tts) {
      try {
        if (tts.stop) tts.stop();
        else tts.speak({ text: "" });
      } catch (e) {
      }
    }
    const w2 = win();
    if (w2 && "speechSynthesis" in w2) {
      try {
        w2.speechSynthesis.cancel();
      } catch (e) {
      }
    }
  }
  function startListening(opts) {
    if (typeof window === "undefined") return null;
    stopSpeaking();
    const sr = nativeSR();
    if (sr) {
      let done = false;
      const fin = () => {
        if (!done) {
          done = true;
          opts.onEnd();
        }
      };
      const go = () => {
        try {
          sr.startListening(
            (matches) => {
              const all = (Array.isArray(matches) ? matches : [String(matches != null ? matches : "")]).map((m) => String(m).trim()).filter(Boolean);
              if (all.length) opts.onResult(all[0], true, all);
              else opts.onError("No escuch\xE9 nada.", "silence");
              fin();
            },
            (err) => {
              var _a, _b;
              const s = String((_b = (_a = err == null ? void 0 : err.message) != null ? _a : err) != null ? _b : "").toLowerCase();
              if (/permis|denied|not allowed|insufficient/.test(s)) opts.onError("No tengo permiso para usar el micr\xF3fono. Act\xEDvalo en los ajustes del tel\xE9fono para poder hablar conmigo.", "denied");
              else if (/network|red/.test(s)) opts.onError("El reconocimiento de voz necesita conexi\xF3n en este momento.", "network");
              else opts.onError("No escuch\xE9 nada.", "silence");
              fin();
            },
            { language: opts.lang, matches: 5, prompt: "", showPopup: false, showPartial: false }
          );
        } catch (e) {
          opts.onError("No pude iniciar el micr\xF3fono.", "other");
          fin();
        }
      };
      if (sr.hasPermission && sr.requestPermission) {
        sr.hasPermission(
          (has) => has ? go() : sr.requestPermission(go, () => {
            opts.onError("No tengo permiso para usar el micr\xF3fono. Act\xEDvalo en los ajustes del tel\xE9fono.", "denied");
            fin();
          }),
          () => go()
        );
      } else go();
      return { stop: () => {
        var _a;
        try {
          (_a = sr.stopListening) == null ? void 0 : _a.call(sr);
        } catch (e) {
        }
      } };
    }
    const w2 = win();
    const SR = (w2 == null ? void 0 : w2.SpeechRecognition) || (w2 == null ? void 0 : w2.webkitSpeechRecognition);
    if (!SR) {
      opts.onError("El reconocimiento de voz no est\xE1 disponible en este navegador. Usa Chrome o la app de Android.", "other");
      opts.onEnd();
      return null;
    }
    try {
      const rec = new SR();
      rec.lang = opts.lang;
      rec.interimResults = true;
      rec.continuous = opts.continuous;
      rec.maxAlternatives = 5;
      let emitted = false;
      let lastInterim = "";
      let stallTimer = null;
      const emitFinal = (text, alts) => {
        if (emitted || !text.trim()) return;
        emitted = true;
        if (stallTimer) window.clearTimeout(stallTimer);
        opts.onResult(text.trim(), true, alts);
      };
      rec.onresult = (e) => {
        let interim = "", final = "";
        let alts = [];
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) {
            final += r[0].transcript;
            alts = Array.from({ length: r.length }, (_, k) => {
              var _a, _b, _c;
              return (_c = (_b = (_a = r[k]) == null ? void 0 : _a.transcript) == null ? void 0 : _b.trim()) != null ? _c : "";
            }).filter(Boolean);
          } else interim += r[0].transcript;
        }
        if (final.trim()) {
          emitFinal(final, alts.length > 1 ? alts : void 0);
          try {
            rec.stop();
          } catch (e2) {
          }
          return;
        }
        if (interim.trim()) {
          lastInterim = interim.trim();
          opts.onResult(lastInterim, false);
          if (stallTimer) window.clearTimeout(stallTimer);
          stallTimer = window.setTimeout(() => {
            emitFinal(lastInterim);
            try {
              rec.stop();
            } catch (e2) {
            }
          }, 1600);
        }
      };
      rec.onerror = (e) => {
        if (e.error === "no-speech" && lastInterim) return;
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          opts.onError("No tengo permiso para usar el micr\xF3fono. Act\xEDvalo en los ajustes del navegador para poder hablar conmigo.", "denied");
        } else if (e.error === "no-speech") {
          opts.onError("No escuch\xE9 nada.", "silence");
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
        if (!emitted && lastInterim) emitFinal(lastInterim);
        opts.onEnd();
      };
      rec.start();
      return { stop: () => {
        var _a;
        emitted = true;
        if (stallTimer) window.clearTimeout(stallTimer);
        try {
          (_a = rec.abort) == null ? void 0 : _a.call(rec);
        } catch (e) {
        }
        try {
          rec.stop();
        } catch (e) {
        }
      } };
    } catch (e) {
      opts.onError("No pude iniciar el micr\xF3fono.", "other");
      opts.onEnd();
      return null;
    }
  }
  function speechSupported() {
    const w2 = win();
    if (!w2) return false;
    return Boolean(nativeTTS()) || "speechSynthesis" in w2;
  }
  function recognitionSupported() {
    const w2 = win();
    if (!w2) return false;
    return Boolean(nativeSR() || w2.SpeechRecognition || w2.webkitSpeechRecognition);
  }
  var audioCtx = null;
  function ctx() {
    if (typeof window === "undefined") return null;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") void audioCtx.resume();
      return audioCtx;
    } catch (e) {
      return null;
    }
  }
  function tone(freq, t, dur, vol, type = "sine") {
    const c = ctx();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    const start = c.currentTime + t;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.03);
    g.gain.exponentialRampToValueAtTime(1e-4, start + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(start);
    o.stop(start + dur + 0.05);
  }
  function uiPulse(name, detail) {
    try {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(name, { detail }));
    } catch (e) {
    }
  }
  function playSound(kind, settings) {
    uiPulse("te-sonido", kind);
    if (!settings.soundOn || settings.soundVolume <= 0) return;
    const v = settings.soundVolume * 0.22;
    switch (kind) {
      case "open":
        tone(523, 0, 0.18, v);
        tone(784, 0.08, 0.28, v);
        break;
      case "confirm":
        tone(659, 0, 0.15, v);
        tone(880, 0.1, 0.25, v);
        break;
      case "listen":
        tone(440, 0, 0.2, v, "triangle");
        tone(587, 0.12, 0.3, v, "triangle");
        break;
      case "think":
        tone(392, 0, 0.18, v * 0.8, "triangle");
        tone(440, 0.14, 0.18, v * 0.8, "triangle");
        tone(523, 0.28, 0.3, v * 0.8, "triangle");
        break;
      case "alert":
        tone(220, 0, 0.22, v, "square");
        tone(220, 0.18, 0.22, v, "square");
        break;
      case "success":
        [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, v));
        break;
      case "back":
        tone(587, 0, 0.15, v);
        tone(440, 0.08, 0.22, v);
        break;
      case "tap":
        tone(700, 0, 0.08, v * 0.6);
        break;
    }
  }
  function buzz(pattern, settings) {
    var _a;
    if (!settings.vibration) return;
    try {
      (_a = navigator.vibrate) == null ? void 0 : _a.call(navigator, pattern);
    } catch (e) {
    }
  }
  var buzzKind = {
    confirm: (s) => buzz(35, s),
    success: (s) => buzz([40, 60, 40, 60, 90], s),
    alert: (s) => buzz([120, 70, 120, 70, 200], s),
    listen: (s) => buzz(20, s),
    back: (s) => buzz(15, s),
    obstacle: (s) => buzz([180, 80, 180, 80, 300], s)
  };
  function openExternal(url) {
    var _a;
    const w2 = window;
    try {
      if ((_a = w2.cordova) == null ? void 0 : _a.InAppBrowser) {
        w2.cordova.InAppBrowser.open(url, "_system");
        return true;
      }
      const opened = window.open(url, "_blank");
      return Boolean(opened);
    } catch (e) {
      return false;
    }
  }
  async function shareText(text, title) {
    var _a;
    const w2 = window;
    if ((_a = w2.plugins) == null ? void 0 : _a.socialsharing) {
      try {
        w2.plugins.socialsharing.share(text, title);
        return "ok";
      } catch (e) {
      }
    }
    if (navigator.share) {
      try {
        await navigator.share({ title, text });
        return "ok";
      } catch (e) {
        return (e == null ? void 0 : e.name) === "NotAllowedError" ? "gesture" : "cancel";
      }
    }
    return "none";
  }

  // ../web-next/src/lib/brain.ts
  var ASSISTANT = "Sam";
  var norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[¿?¡!.,;:"]/g, " ").replace(/\s+/g, " ").trim();
  var WAKE_RE = /^(?:(?:oye|hola|hey|ey|eh|ok|okay|oiga|escucha|buenas)\s+)?(?:sam|sami|samm|san|zam|zan|sem|sang|sant|sanz|salm|shan|xam|sun|psam|tam|pam|sa m)\b[\s,]*/;
  function stripWake(raw) {
    const t = norm(raw);
    const m = t.match(WAKE_RE);
    if (!m) {
      if (/\b(sam|san|zam)\b/.test(t) && t.split(" ").length <= 3 && /\b(oye|hola|hey|ey|ok)\b/.test(t)) return { woke: true, rest: "" };
      return { woke: false, rest: raw.trim() };
    }
    const words = raw.trim().split(/\s+/);
    const n = m[0].trim().split(/\s+/).filter(Boolean).length;
    return { woke: true, rest: words.slice(n).join(" ").replace(/^[,.\s]+/, "").trim() };
  }
  function fixHeard(raw) {
    return raw.replace(/\bphotos?\b|\bfotos\b|\bfoto\s?grafía\b/gi, "foto").replace(/\bcamera\b|\bcama ra\b/gi, "c\xE1mara").replace(/\bmenu\b|\bmenú\b|\bmen u\b|\bmeñú\b/gi, "men\xFA").replace(/\bstop\b/gi, "detente").replace(/\bsí\s+sí\b/gi, "s\xED").trim();
  }
  var KEY_RE = /\b(menu|opciones|repite|detente|foto|camara|leer|lee|parrafos?|siguiente|anterior|guardar|objetos?|colou?r(es)?|casa|calle|mensajes?|aprender|historial|ajustes|conversar|enviar|llamar|si|no|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|\d+|llevame|donde|estoy|busca|que tengo delante|que hay|que ves|en vivo|explorar|despacio|rapido|volumen|emergencia|ayuda|cocina|sala|bano|dormitorio|salir|duermete|espera)\b/g;
  function pickBest(alts) {
    let best = alts[0], bestScore = -1;
    alts.forEach((a, i) => {
      var _a, _b;
      const t = norm(fixHeard(a));
      const score = ((_b = (_a = t.match(KEY_RE)) == null ? void 0 : _a.length) != null ? _b : 0) * 2 + (parseNumber(a) ? 3 : 0) - i * 0.5;
      if (score > bestScore) {
        best = a;
        bestScore = score;
      }
    });
    return best;
  }
  function isEcho(heard, lastSaid) {
    const h = norm(heard), l = norm(lastSaid);
    if (!h || !l || h.split(" ").length < 4) return false;
    return l.includes(h);
  }
  var MENU = [
    { n: 1, view: "read", name: "Leer textos", desc: "leer cartas y documentos con la c\xE1mara" },
    { n: 2, view: "objects", name: "Reconocer objetos", desc: "saber qu\xE9 tienes delante" },
    { n: 3, view: "colors", name: "Identificar colores", desc: "el color de tu ropa u objetos" },
    { n: 4, view: "home-space", name: "Mi casa", desc: "moverte entre las habitaciones de tu casa" },
    { n: 5, view: "navigate", name: "Orientaci\xF3n en la calle", desc: "saber d\xF3nde est\xE1s y regresar a casa" },
    { n: 6, view: "messages", name: "Mensajes", desc: "dictar y enviar un mensaje" },
    { n: 7, view: "learn", name: "Aprender", desc: "audiolibros y consejos" },
    { n: 8, view: "history", name: "Historial", desc: "lo que le\xEDste y reconociste antes" },
    { n: 9, view: "settings", name: "Ajustes", desc: "cambiar mi voz y la velocidad" },
    { n: 10, view: "chat", name: "Conversar", desc: "hablar conmigo de lo que quieras" }
  ];
  var VIEW_NAMES = {
    welcome: "la bienvenida",
    auth: "Crear cuenta",
    home: "el men\xFA principal",
    chat: "Conversar",
    read: "Leer textos",
    objects: "Reconocer objetos",
    colors: "Identificar colores",
    "home-space": "Mi casa",
    navigate: "Orientaci\xF3n en la calle",
    messages: "Mensajes",
    learn: "Aprender",
    history: "Historial",
    settings: "Ajustes",
    help: "Ayuda"
  };
  var NUM_WORDS = {
    uno: 1,
    una: 1,
    un: 1,
    primero: 1,
    primera: 1,
    dos: 2,
    segundo: 2,
    segunda: 2,
    tres: 3,
    tercero: 3,
    tercera: 3,
    cuatro: 4,
    cuarto: 4,
    cuarta: 4,
    cinco: 5,
    quinto: 5,
    quinta: 5,
    seis: 6,
    sexto: 6,
    sexta: 6,
    siete: 7,
    septimo: 7,
    septima: 7,
    ocho: 8,
    octavo: 8,
    octava: 8,
    nueve: 9,
    noveno: 9,
    novena: 9,
    diez: 10,
    decimo: 10,
    decima: 10
  };
  var FILLER = /* @__PURE__ */ new Set(["la", "el", "opcion", "numero", "quiero", "dame", "pon", "elijo", "escojo", "por", "favor", "a", "al", "ir", "de", "nro"]);
  function parseNumber(raw) {
    var _a;
    const words = norm(raw).split(" ").filter((w3) => w3 && !FILLER.has(w3));
    if (words.length !== 1) return null;
    const w2 = words[0];
    if (/^\d{1,2}$/.test(w2)) return Number(w2);
    return (_a = NUM_WORDS[w2]) != null ? _a : null;
  }
  function isYes(raw) {
    const t = norm(raw);
    return /^(si|sip|claro|vale|dale|de acuerdo|ok|okay|okey|correcto|exacto|hazlo|adelante|confirmo|confirmar|afirmativo|por supuesto|perfecto|bueno|esta bien|eso|eso es|venga|ya)\b/.test(t);
  }
  function isNo(raw) {
    const t = norm(raw);
    return /^(no|nop|cancela|cancelar|cancelalo|mejor no|negativo|nada|ninguno|ninguna|para|deja|dejalo|olvidalo)\b/.test(t);
  }
  function menuPrompt(opts) {
    const h = (/* @__PURE__ */ new Date()).getHours();
    const part = h < 6 ? "Buenas noches" : h < 12 ? "Buenos d\xEDas" : h < 19 ? "Buenas tardes" : "Buenas noches";
    const who = opts.name ? `, ${opts.name.split(" ")[0]}` : "";
    const shortList = "Di un n\xFAmero: uno, leer; dos, objetos; tres, colores; cuatro, mi casa; cinco, la calle; seis, mensajes; siete, aprender; ocho, historial; nueve, ajustes; diez, conversar.";
    const longList = MENU.map((m) => `${["", "Uno", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete", "Ocho", "Nueve", "Diez"][m.n]}: ${m.name}, para ${m.desc}.`).join(" ");
    if (opts.mode === "experto") return `${opts.returning ? "Men\xFA principal." : `${part}${who}.`} ${shortList}`;
    if (opts.first) {
      return `${part}${who}, me alegra acompa\xF1arte. Bienvenido a TE ESCUCHO. Me llamo ${ASSISTANT} y voy a ser tu asistente. Todo se hace con la voz: no necesitas tocar la pantalla. Despu\xE9s de cada pregunta suena un tono; ese es el momento de hablar. Si me quedo en espera, solo di mi nombre, ${ASSISTANT}, y vuelvo. Estas son tus opciones. ${longList} Tambi\xE9n puedes decirme con tus palabras lo que necesitas, por ejemplo: qu\xE9 tengo delante, o busca mi m\xF3vil. En cualquier momento di: men\xFA, para volver aqu\xED; opciones, para saber qu\xE9 puedes hacer; repite; o detente. \xBFQu\xE9 quieres hacer?`;
    }
    if (opts.returning) return `Men\xFA principal. ${opts.mode === "guiado" ? longList : shortList} \xBFQu\xE9 quieres hacer?`;
    return `${part}${who}. Soy ${ASSISTANT}, estoy aqu\xED contigo. ${opts.mode === "guiado" ? `Tus opciones son: ${longList}` : shortList} \xBFQu\xE9 quieres hacer?`;
  }
  function viewPrompt(view, c, opts) {
    const short = (opts == null ? void 0 : opts.short) || c.mode !== "guiado";
    const back = "Di men\xFA para volver.";
    switch (view) {
      case "home":
        return menuPrompt({ first: false, returning: true, mode: c.mode, name: c.name });
      case "read":
        return short ? `Leer textos. Apunta al papel y di foto. Tambi\xE9n: leer, p\xE1rrafos, siguiente, guardar o ejemplo. ${back}` : `Est\xE1s en Leer textos. Ya enciendo la c\xE1mara. Coloca el documento sobre una mesa, aleja el tel\xE9fono unos treinta cent\xEDmetros y di foto. Yo te leer\xE9 lo que diga. Si quieres probar sin c\xE1mara, di ejemplo. ${back}`;
      case "objects":
        return short ? `Objetos. Apunta y di qu\xE9 hay. Tambi\xE9n: en vivo, o busca, y el objeto. ${back}` : `Est\xE1s en Reconocer objetos. Ya enciendo la c\xE1mara. Apunta hacia delante y di: qu\xE9 hay, o foto. Te dir\xE9 qu\xE9 objetos veo, d\xF3nde est\xE1n y si est\xE1n cerca. Di en vivo y te avisar\xE9 de lo que vaya apareciendo mientras mueves el tel\xE9fono despacio. Para encontrar algo, di busca, y el objeto, por ejemplo: busca mi m\xF3vil. ${back}`;
      case "colors":
        return short ? `Colores. Acerca la prenda y di foto. ${back}` : `Est\xE1s en Identificar colores. Ya enciendo la c\xE1mara. Acerca la prenda u objeto con buena luz y di foto. Te dir\xE9 el color principal y la combinaci\xF3n. ${back}`;
      case "home-space":
        return short ? `Mi casa. Est\xE1s en ${c.currentRoom}. Di: ll\xE9vame a, estoy en, ay\xFAdame a salir, qu\xE9 habitaciones hay, registrar habitaci\xF3n o contacto de emergencia. ${back}` : `Est\xE1s en Mi casa. Seg\xFAn tu mapa, ahora est\xE1s en ${c.currentRoom}. Tu casa tiene: ${c.rooms.join(", ") || "ninguna habitaci\xF3n registrada todav\xEDa"}. Puedes decir, por ejemplo: ll\xE9vame a la cocina; estoy en el dormitorio; ay\xFAdame a salir; qu\xE9 habitaciones hay; registrar habitaci\xF3n; comprobar obst\xE1culos; o agregar contacto de emergencia. ${back}`;
      case "navigate":
        return short ? `Calle. Di: d\xF3nde estoy, regresar a casa, cu\xE1nto falta, guardar mi casa, compartir ubicaci\xF3n o busca una farmacia. ${back}` : `Est\xE1s en Orientaci\xF3n en la calle. Di d\xF3nde estoy y activar\xE9 el GPS. Tambi\xE9n puedes decir: regresar a casa; cu\xE1nto falta; guardar como mi casa; compartir mi ubicaci\xF3n; o busca, por ejemplo, una farmacia. Recuerda que el GPS orienta, pero no sustituye tu bast\xF3n. ${back}`;
      case "messages":
        return short ? `Mensajes. Di para qui\xE9n es, luego dictar. Despu\xE9s: escuchar, enviar o borrar. ${back}` : `Est\xE1s en Mensajes. Primero dime para qui\xE9n es, por ejemplo: para Mar\xEDa. Luego di dictar y dime tu mensaje. Te lo leer\xE9 y solo lo enviar\xE9 si me dices que s\xED. ${back}`;
      case "learn":
        return `${short ? "Aprender." : "Est\xE1s en Aprender. Tengo estos audios:"} ${LEARNING.map((l, i) => `${i + 1}, ${l.title}`).join("; ")}. Di el n\xFAmero que quieres escuchar. ${back}`;
      case "history":
        return c.historyCount ? `${short ? "Historial." : "Est\xE1s en Historial."} Tienes ${c.historyCount} ${c.historyCount === 1 ? "registro" : "registros"}. Di escuchar para o\xEDr el m\xE1s reciente, luego siguiente o anterior. Tambi\xE9n: borrar este o borrar todo. ${back}` : `${short ? "Historial vac\xEDo." : "Est\xE1s en Historial. Todav\xEDa no hay nada guardado. Cuando leas un texto o reconozcas algo, quedar\xE1 aqu\xED."} ${back}`;
      case "settings":
        return short ? `Ajustes. Di: m\xE1s despacio, m\xE1s r\xE1pido, sube o baja el volumen, voz masculina o femenina, modo guiado o experto, probar voz. ${back}` : `Est\xE1s en Ajustes. Puedes decir: habla m\xE1s despacio; m\xE1s r\xE1pido; sube el volumen; baja el volumen; voz masculina; voz femenina; modo guiado, independiente o experto; letra m\xE1s grande; alto contraste; quitar sonidos; quitar vibraci\xF3n; o probar voz. ${back}`;
      case "chat":
        return `${short ? "Conversar." : "Est\xE1s en Conversar."} H\xE1blame de lo que quieras y te respondo. ${back}`;
      case "help":
        return `Ayuda. ${menuPrompt({ first: false, returning: true, mode: "guiado" })}`;
      case "auth":
        return "Crear cuenta. Esta parte necesita escribir tu correo y una contrase\xF1a, as\xED que puede ayudarte alguien de confianza. Sin cuenta puedes usar todo como invitado. Di men\xFA para volver.";
      default:
        return "Estoy aqu\xED para ayudarte. Di men\xFA para escuchar las opciones.";
    }
  }
  function findRoom(rooms, raw) {
    var _a;
    const q = norm(raw).replace(/^(la|el|mi|los|las) /, "");
    if (!q) return void 0;
    return (_a = rooms.find((r) => norm(r.name) === q)) != null ? _a : rooms.find((r) => norm(r.name).includes(q) || q.includes(norm(r.name)));
  }
  function findPath(rooms, connections, from, to) {
    var _a, _b, _c;
    const display = /* @__PURE__ */ new Map();
    rooms.forEach((r) => display.set(norm(r.name), r.name));
    const adj = /* @__PURE__ */ new Map();
    connections.forEach((c) => {
      const a = norm(c.fromRoom), b = norm(c.toRoom);
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a).push(b);
      adj.get(b).push(a);
    });
    const start = norm(from), goal = norm(to);
    const prev = /* @__PURE__ */ new Map([[start, null]]);
    const q = [start];
    while (q.length) {
      const cur2 = q.shift();
      if (cur2 === goal) break;
      for (const n of (_a = adj.get(cur2)) != null ? _a : []) if (!prev.has(n)) {
        prev.set(n, cur2);
        q.push(n);
      }
    }
    if (!prev.has(goal)) return null;
    const path = [];
    let cur = goal;
    while (cur) {
      path.unshift((_b = display.get(cur)) != null ? _b : cur);
      cur = (_c = prev.get(cur)) != null ? _c : null;
    }
    return path;
  }
  function routeToHome(rooms, connections, from, toRaw) {
    const to = findRoom(rooms, toRaw);
    if (!to) {
      return `Todav\xEDa no tengo registrada una habitaci\xF3n llamada ${toRaw} en el mapa de tu casa. Puedes a\xF1adirla diciendo: registrar habitaci\xF3n. Las que conozco son: ${rooms.map((r) => r.name).join(", ")}.`;
    }
    if (norm(from) === norm(to.name)) return `Ya est\xE1s en ${to.name}. \xBFNecesitas algo m\xE1s aqu\xED?`;
    const path = findPath(rooms, connections, from, to.name);
    if (!path) {
      return `Est\xE1s en ${from}. En tu mapa no hay un camino guardado hasta ${to.name}. Puedes conectarlas diciendo, por ejemplo: conectar ${from} con ${to.name}. No te dar\xE9 indicaciones inciertas.`;
    }
    const steps = path.slice(1).map((r, i) => `${i === 0 ? "primero" : "despu\xE9s"} ve a ${r}`).join(", ");
    const first = path[1];
    const firstRoom = rooms.find((r) => norm(r.name) === norm(first));
    const ref = (firstRoom == null ? void 0 : firstRoom.landmarks) ? ` En ${first} tienes como referencia: ${firstRoom.landmarks}.` : "";
    return `Est\xE1s en ${from}. Para llegar a ${to.name}: ${steps}.${ref} Comprueba el camino con tu bast\xF3n o tu gu\xEDa. Cuando llegues a ${first}, di llegu\xE9 y te doy el siguiente paso.`;
  }
  function exitRoute(rooms, connections, from) {
    var _a;
    const entry = (_a = rooms.find((r) => r.isEntry === 1)) != null ? _a : rooms.find((r) => norm(r.name).includes("entrada") || norm(r.roomType).includes("entrada"));
    if (!entry) return "Para guiarte a la salida necesito saber cu\xE1l es tu puerta principal. Di registrar habitaci\xF3n y, cuando te pregunte, dime que es la entrada principal.";
    return routeToHome(rooms, connections, from, entry.name);
  }
  function entryRoom(rooms) {
    var _a;
    return (_a = rooms.find((r) => r.isEntry === 1)) != null ? _a : rooms.find((r) => norm(r.name).includes("entrada") || norm(r.roomType).includes("entrada"));
  }
  var LEARNING = [
    {
      id: "l1",
      title: "Primeros pasos con tu tel\xE9fono hablado",
      category: "Tecnolog\xEDa",
      minutes: 4,
      text: "Para usar tu tel\xE9fono con voz, activa primero el lector de pantalla en los ajustes de accesibilidad de Android. Despu\xE9s, cada bot\xF3n que toques te dir\xE1 qu\xE9 hace. En TE ESCUCHO no necesitas ver ni tocar la pantalla: escucha mis opciones, espera el tono y responde con tu voz. Si me quedo en espera, di Sam y vuelvo. Di men\xFA para volver al inicio, opciones para saber qu\xE9 puedes decir, repite si algo no se entendi\xF3, y detente para que me calle."
    },
    {
      id: "l2",
      title: "C\xF3mo leer una carta con la c\xE1mara",
      category: "Lectura",
      minutes: 3,
      text: "Coloca el documento sobre una superficie plana y estable. Aleja el tel\xE9fono unos treinta cent\xEDmetros, apunta al centro del papel y mant\xE9n pulso firme. Sam detectar\xE1 el texto y comenzar\xE1 a leerlo en voz alta, p\xE1rrafo a p\xE1rrafo. Puedes pausar, repetir o pedir que lea m\xE1s despacio en cualquier momento. Si la imagen no es clara, te lo dir\xE9 honestamente y volveremos a intentarlo juntos."
    },
    {
      id: "l3",
      title: "Organizar tu hogar con referencias",
      category: "Autonom\xEDa",
      minutes: 5,
      text: "Un buen mapa mental de tu casa se construye con referencias constantes. En cada habitaci\xF3n elige dos o tres puntos fijos: por ejemplo, la puerta, una mesa o una ventana. Al registrar tu hogar en TE ESCUCHO, nombra cada habitaci\xF3n y anota esas referencias. As\xED, cuando pidas indicaciones, te guiar\xE9 de referencia en referencia, sin prisas y sin afirmar nunca que un camino est\xE1 libre si no puedo comprobarlo."
    },
    {
      id: "l4",
      title: "Seguridad al salir de casa",
      category: "Orientaci\xF3n",
      minutes: 4,
      text: "Sam puede acompa\xF1arte con indicaciones habladas y decirte tu ubicaci\xF3n y distancias aproximadas, pero nunca sustituye a tu bast\xF3n blanco, a un perro gu\xEDa ni a tu formaci\xF3n en orientaci\xF3n y movilidad. En cruces y zonas de tr\xE1fico, detente, escucha el entorno y usa tus habilidades habituales. La tecnolog\xEDa acompa\xF1a; tu criterio siempre manda."
    },
    {
      id: "l5",
      title: "Cuento: El faro de voces",
      category: "Audiolibro",
      minutes: 6,
      text: "En un puerto peque\xF1o, donde la niebla escond\xEDa las estrellas, viv\xEDa un farero que guiaba a los barcos con su voz. Cada noche encend\xEDa la luz y, desde lo alto, llamaba por su nombre a cada embarcaci\xF3n que regresaba. Aprendi\xF3 que acompa\xF1ar no es llevar de la mano, sino estar presente, escuchar con atenci\xF3n y hablar con calma justo cuando hace falta. Su faro nunca promet\xEDa mares sin olas; promet\xEDa compa\xF1\xEDa hasta llegar a puerto."
    },
    {
      id: "l6",
      title: "Consejos para cuidar tu privacidad",
      category: "Privacidad",
      minutes: 3,
      text: "Tu voz y tus im\xE1genes son tuyas. Sam escucha justo despu\xE9s de hablarte, cuando suena el tono. Si no le dices nada durante un rato se queda en espera, atenta solo a su nombre. Si quieres apagar el micr\xF3fono del todo, di apaga el micr\xF3fono. Las fotos se analizan en tu tel\xE9fono y no se guardan. Puedes borrar tu historial cuando quieras diciendo, en Historial, borrar todo."
    }
  ];
  function brainReply(raw, ctx2) {
    var _a, _b;
    const t = norm(raw);
    const has = (...ws) => ws.some((w2) => t.includes(norm(w2)));
    const pc = { mode: (_a = ctx2.mode) != null ? _a : "guiado", currentRoom: ctx2.currentRoom, rooms: ctx2.rooms.map((r) => r.name), historyCount: (_b = ctx2.historyCount) != null ? _b : 0, name: ctx2.userName };
    const nav = (view, intro = "") => ({ text: `${intro}${viewPrompt(view, pc)}`, action: { view } });
    if (!t) return { text: "Estoy aqu\xED, escuch\xE1ndote. \xBFQu\xE9 necesitas hacer? Di opciones si quieres escuchar el men\xFA." };
    if (has("hola", "buenos dias", "buenas tardes", "buenas noches") && t.length < 40) {
      return { text: `\xA1Hola${ctx2.userName ? `, ${ctx2.userName.split(" ")[0]}` : ""}! Aqu\xED estoy. \xBFQu\xE9 quieres hacer? Puedes decir un n\xFAmero del uno al diez, o di opciones para escuchar el men\xFA.` };
    }
    if (has("gracias")) return { text: "Es un placer acompa\xF1arte. \xBFNecesitas algo m\xE1s?" };
    if (has("adios", "hasta luego", "me voy", "chao")) return { text: "Hasta pronto. Cu\xEDdate mucho. Si quieres que deje de escuchar, di du\xE9rmete." };
    if (has("leer", "carta", "documento", "texto impreso", "escanea", "ocr", "lectura")) return nav("read", "Vamos a leer. ");
    const findM = t.match(/\b(?:busca|buscar|buscame|encuentra|encuentrame|donde esta|donde estan|ayudame a encontrar)\s+(?:mi |mis |el |la |los |las |un |una )?(.+)$/);
    if (findM && OBJECT_WORDS.test(findM[1])) return { text: "Vamos a buscarlo. Enciendo la c\xE1mara.", action: { view: "objects", cmd: `busca ${findM[1]}` } };
    if (findM && /\b(farmacia|hospital|supermercado|tienda|banco|cajero|parada|estacion|restaurante|cafeteria|panaderia|centro de salud|calle)\b/.test(findM[1])) {
      return nav("navigate", `Para buscar ${findM[1]} cerca de ti vamos a Orientaci\xF3n en la calle. Cuando suene el tono, di otra vez: busca ${findM[1]}. `);
    }
    if (has("que tengo delante", "que hay delante", "que hay aqui", "que ves", "describeme", "describe lo que", "mira esto", "que es esto")) {
      return { text: "Vamos a ver. Un momento, enciendo la c\xE1mara.", action: { view: "objects", cmd: "foto" } };
    }
    if (has("que objeto", "reconocer", "identifica", "objeto")) return nav("objects", "Vamos a mirar juntos. ");
    if (has("color", "colores", "combinacion")) return nav("colors");
    if (has("quiero salir", "salir de casa", "ayudame a salir", "buscar la salida")) {
      return { text: exitRoute(ctx2.rooms, ctx2.connections, ctx2.currentRoom), action: { view: "home-space" } };
    }
    const goMatch = t.match(/(?:ir a|ir al|llevame a|llevame al|llevarme a|quiero ir a|como llego a|como llego al|guiame a|guiame al)\s+(?:mi |la |el |tu )?([a-zn ]{2,30})/);
    if (goMatch && !has("casa", "calle")) {
      return { text: routeToHome(ctx2.rooms, ctx2.connections, ctx2.currentRoom, goMatch[1].trim()), action: { view: "home-space" } };
    }
    if (has("regresar a casa", "volver a casa", "quiero volver", "regreso a casa", "ir a casa")) return nav("navigate", "Vamos a regresar a casa. ");
    if (has("donde estoy", "mi ubicacion", "que hay cerca", "cuanto falta", "calle", "orientacion", "gps", "orientame")) return nav("navigate");
    if (has("casa", "hogar", "habitacion", "mi espacio", "mapa de mi", "cocina", "dormitorio", "bano", "sala")) return nav("home-space");
    if (has("mensaje", "escribir a", "dictar", "enviar un", "whatsapp")) return nav("messages");
    if (has("aprender", "audiolibro", "tutorial", "cuento", "ensena", "escuchar un libro", "libro")) return nav("learn");
    if (has("historial", "que he hecho", "conversaciones anteriores")) return nav("history");
    if (has("ajuste", "configura", "configuracion", "voz")) return nav("settings");
    if (has("conversar", "charlar", "platicar", "hablar contigo")) return nav("chat");
    if (has("crear cuenta", "iniciar sesion", "registrarme")) return nav("auth");
    if (has("como te llamas", "tu nombre", "quien eres tu")) return { text: `Me llamo ${ASSISTANT}. Cuando me quede en espera, di mi nombre y vuelvo contigo. \xBFQu\xE9 quieres hacer?` };
    if (has("que hora")) {
      const now = /* @__PURE__ */ new Date();
      return { text: `Son las ${now.getHours()} y ${now.getMinutes()} minutos. \xBFEn qu\xE9 m\xE1s puedo ayudarte?` };
    }
    if (has("que dia", "que fecha")) {
      return { text: `Hoy es ${(/* @__PURE__ */ new Date()).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}. \xBFQu\xE9 m\xE1s necesitas?` };
    }
    if (has("quien eres", "que eres")) {
      return { text: `Soy ${ASSISTANT}, tu asistente personal por voz en TE ESCUCHO. Leo documentos, reconozco objetos y colores, recuerdo el mapa de tu casa y te oriento en la calle. No sustituyo a tu bast\xF3n ni a tu perro gu\xEDa; te acompa\xF1o para que tengas m\xE1s autonom\xEDa. \xBFQu\xE9 quieres hacer?` };
    }
    if (/^(si|vale|de acuerdo|claro)\b/.test(t) && t.length < 30) {
      return { text: "Perfecto. Dime qu\xE9 quieres hacer: di un n\xFAmero del uno al diez, o di opciones para escuchar el men\xFA." };
    }
    if (/^(no|mejor no|nada)\b/.test(t) && t.length < 30) {
      return { text: "Entendido. Aqu\xED sigo por si me necesitas. Di opciones cuando quieras escuchar lo que puedo hacer." };
    }
    if (has("que es", "como", "por que", "donde", "cuando", "cual")) {
      return { text: `Te escuch\xE9 decir: ${raw}. Esa pregunta necesita un dato que ahora no tengo conectado. Lo que s\xED puedo hacer ya: leer un texto, reconocer un objeto o un color, guiarte por tu casa, orientarte en la calle, dictar un mensaje o ponerte un audiolibro. \xBFCu\xE1l quieres? Di opciones para escuchar el men\xFA.` };
    }
    return { text: `Te escuch\xE9: ${raw}. No estoy segura de qu\xE9 necesitas. Di un n\xFAmero del uno al diez, o di opciones para escuchar el men\xFA otra vez.` };
  }
  var OBJECT_WORDS = /\b(movil|telefono|celular|taza|vaso|botella|copa|silla|asiento|sofa|sillon|mesa|cama|inodoro|vater|lavabo|fregadero|grifo|nevera|frigorifico|refrigerador|microondas|horno|tele|television|televisor|pantalla|portatil|ordenador|computadora|mando|control remoto|teclado|raton|libro|cuaderno|reloj|tijeras|cepillo|mochila|bolso|cartera|maleta|paraguas|persona|alguien|perro|gato|planta|maceta|plato|cuenco|cuchara|tenedor|cuchillo|platano|manzana|naranja|coche|bicicleta|semaforo|gafas|lentes|zapato|zapatilla|llave|llaves|puerta)\b/;
  var SUGGESTIONS = [
    "Quiero leer una carta",
    "\xBFQu\xE9 tengo delante?",
    "Busca mi m\xF3vil",
    "Ll\xE9vame a la cocina",
    "Quiero salir de casa",
    "\xBFDe qu\xE9 color es esto?",
    "Quiero volver a casa",
    "\xBFD\xF3nde estoy?",
    "Quiero dictar un mensaje",
    "Quiero escuchar un audiolibro",
    "Ay\xFAdame"
  ];

  // ../web-next/src/lib/vision.ts
  var CDN = {
    tf: "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js",
    coco: "https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js",
    mobilenet: "https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js"
  };
  var COCO_IDB = "indexeddb://te-escucho-coco-v2";
  var w = () => window;
  var cfg = (k) => {
    var _a;
    return (_a = w().TE_CONFIG) == null ? void 0 : _a[k];
  };
  function loadScript(src) {
    return new Promise((ok, fail) => {
      if (document.querySelector(`script[data-src="${src}"]`)) return ok();
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.dataset.src = src;
      s.onload = () => ok();
      s.onerror = () => {
        s.remove();
        fail(new Error(`No se pudo cargar ${src}`));
      };
      document.head.appendChild(s);
    });
  }
  var cocoP = null;
  var mobileP = null;
  var readyFlag = false;
  async function loadCoco() {
    var _a, _b, _c, _d, _e, _f;
    await loadScript(cfg("tfSrc") || CDN.tf);
    try {
      await ((_b = (_a = w().tf) == null ? void 0 : _a.setBackend) == null ? void 0 : _b.call(_a, "webgl"));
    } catch (e) {
    }
    await ((_d = (_c = w().tf) == null ? void 0 : _c.ready) == null ? void 0 : _d.call(_c));
    await loadScript(cfg("cocoSrc") || CDN.coco);
    const lib = w().cocoSsd;
    if (!lib) throw new Error("coco-ssd no disponible");
    const base = cfg("cocoBase") || "mobilenet_v2";
    const custom = cfg("cocoModelUrl");
    if (custom) return lib.load({ base, modelUrl: custom });
    try {
      return await lib.load({ base, modelUrl: COCO_IDB });
    } catch (e) {
    }
    const m = await lib.load({ base });
    try {
      await ((_f = (_e = m.model) == null ? void 0 : _e.save) == null ? void 0 : _f.call(_e, COCO_IDB));
    } catch (e) {
    }
    return m;
  }
  async function loadMobile() {
    try {
      await cocoP;
      await loadScript(cfg("mobilenetSrc") || CDN.mobilenet);
      const lib = w().mobilenet;
      if (!lib) return null;
      return await lib.load({ version: 2, alpha: 1 });
    } catch (e) {
      return null;
    }
  }
  function preloadVision() {
    if (!cocoP) {
      cocoP = loadCoco();
      cocoP.then(() => {
        readyFlag = true;
      }, () => {
        cocoP = null;
      });
      mobileP = loadMobile();
    }
    return cocoP.then(() => true, () => false);
  }
  var visionReady = () => readyFlag;
  var COCO_ES = {
    person: ["persona", "personas", "f"],
    bicycle: ["bicicleta", "bicicletas", "f"],
    car: ["coche", "coches", "m"],
    motorcycle: ["moto", "motos", "f"],
    airplane: ["avi\xF3n", "aviones", "m"],
    bus: ["autob\xFAs", "autobuses", "m"],
    train: ["tren", "trenes", "m"],
    truck: ["cami\xF3n", "camiones", "m"],
    boat: ["barco", "barcos", "m"],
    "traffic light": ["sem\xE1foro", "sem\xE1foros", "m"],
    "fire hydrant": ["boca de incendios", "bocas de incendios", "f"],
    "stop sign": ["se\xF1al de stop", "se\xF1ales de stop", "f"],
    "parking meter": ["parqu\xEDmetro", "parqu\xEDmetros", "m"],
    bench: ["banco", "bancos", "m"],
    bird: ["p\xE1jaro", "p\xE1jaros", "m"],
    cat: ["gato", "gatos", "m"],
    dog: ["perro", "perros", "m"],
    horse: ["caballo", "caballos", "m"],
    sheep: ["oveja", "ovejas", "f"],
    cow: ["vaca", "vacas", "f"],
    elephant: ["elefante", "elefantes", "m"],
    bear: ["oso", "osos", "m"],
    zebra: ["cebra", "cebras", "f"],
    giraffe: ["jirafa", "jirafas", "f"],
    backpack: ["mochila", "mochilas", "f"],
    umbrella: ["paraguas", "paraguas", "m"],
    handbag: ["bolso", "bolsos", "m"],
    tie: ["corbata", "corbatas", "f"],
    suitcase: ["maleta", "maletas", "f"],
    frisbee: ["disco volador", "discos voladores", "m"],
    skis: ["esqu\xEDs", "esqu\xEDs", "m"],
    snowboard: ["tabla de nieve", "tablas de nieve", "f"],
    "sports ball": ["pelota", "pelotas", "f"],
    kite: ["cometa", "cometas", "f"],
    "baseball bat": ["bate", "bates", "m"],
    "baseball glove": ["guante de b\xE9isbol", "guantes de b\xE9isbol", "m"],
    skateboard: ["monopat\xEDn", "monopatines", "m"],
    surfboard: ["tabla de surf", "tablas de surf", "f"],
    "tennis racket": ["raqueta", "raquetas", "f"],
    bottle: ["botella", "botellas", "f"],
    "wine glass": ["copa", "copas", "f"],
    cup: ["taza o vaso", "tazas o vasos", "f"],
    fork: ["tenedor", "tenedores", "m"],
    knife: ["cuchillo", "cuchillos", "m"],
    spoon: ["cuchara", "cucharas", "f"],
    bowl: ["cuenco o plato hondo", "cuencos", "m"],
    banana: ["pl\xE1tano", "pl\xE1tanos", "m"],
    apple: ["manzana", "manzanas", "f"],
    sandwich: ["s\xE1ndwich", "s\xE1ndwiches", "m"],
    orange: ["naranja", "naranjas", "f"],
    broccoli: ["br\xF3coli", "br\xF3colis", "m"],
    carrot: ["zanahoria", "zanahorias", "f"],
    "hot dog": ["perrito caliente", "perritos calientes", "m"],
    pizza: ["pizza", "pizzas", "f"],
    donut: ["d\xF3nut", "d\xF3nuts", "m"],
    cake: ["pastel", "pasteles", "m"],
    chair: ["silla", "sillas", "f"],
    couch: ["sof\xE1", "sof\xE1s", "m"],
    "potted plant": ["planta en maceta", "plantas en maceta", "f"],
    bed: ["cama", "camas", "f"],
    "dining table": ["mesa", "mesas", "f"],
    toilet: ["inodoro", "inodoros", "m"],
    tv: ["televisor o pantalla", "televisores", "m"],
    laptop: ["ordenador port\xE1til", "ordenadores port\xE1tiles", "m"],
    mouse: ["rat\xF3n de ordenador", "ratones de ordenador", "m"],
    remote: ["mando a distancia", "mandos a distancia", "m"],
    keyboard: ["teclado", "teclados", "m"],
    "cell phone": ["tel\xE9fono m\xF3vil", "tel\xE9fonos m\xF3viles", "m"],
    microwave: ["microondas", "microondas", "m"],
    oven: ["horno", "hornos", "m"],
    toaster: ["tostadora", "tostadoras", "f"],
    sink: ["fregadero o lavabo", "fregaderos o lavabos", "m"],
    refrigerator: ["nevera", "neveras", "f"],
    book: ["libro", "libros", "m"],
    clock: ["reloj", "relojes", "m"],
    vase: ["jarr\xF3n", "jarrones", "m"],
    scissors: ["tijeras", "tijeras", "f"],
    "teddy bear": ["peluche", "peluches", "m"],
    "hair drier": ["secador de pelo", "secadores de pelo", "m"],
    toothbrush: ["cepillo de dientes", "cepillos de dientes", "m"]
  };
  var MOBILE_ES = [
    [/coffee ?mug|^cup\b/, "una taza"],
    [/water bottle|pop bottle|beer bottle|wine bottle|water jug/, "una botella"],
    [/pill bottle/, "un bote de pastillas"],
    [/cellular telephone|cellphone|mobile phone|dial telephone|^telephone/, "un tel\xE9fono"],
    [/remote control/, "un mando a distancia"],
    [/computer keyboard|typewriter keyboard/, "un teclado"],
    [/mouse, computer/, "un rat\xF3n de ordenador"],
    [/laptop|notebook/, "un ordenador port\xE1til"],
    [/monitor|screen|television/, "una pantalla o televisor"],
    [/desktop computer/, "un ordenador"],
    [/printer/, "una impresora"],
    [/wallet|purse/, "una cartera o monedero"],
    [/backpack/, "una mochila"],
    [/sunglass|spectacles|glasses/, "unas gafas"],
    [/wristwatch|digital watch|analog clock|wall clock|digital clock/, "un reloj"],
    [/umbrella/, "un paraguas"],
    [/running shoe|sneaker|loafer|clog|sandal|cowboy boot|shoe/, "un zapato"],
    [/sock/, "un calcet\xEDn"],
    [/jersey|sweatshirt|cardigan|t-shirt|pullover/, "una prenda de ropa, como una camiseta o un jersey"],
    [/jean|denim/, "unos pantalones vaqueros"],
    [/trench coat|fur coat|lab coat|poncho/, "un abrigo"],
    [/suit\b/, "un traje"],
    [/cap\b|cowboy hat|sombrero|bonnet/, "un gorro o sombrero"],
    [/bath towel|dishrag|paper towel/, "una toalla o trapo"],
    [/toilet tissue/, "papel higi\xE9nico"],
    [/soap dispenser/, "un dispensador de jab\xF3n"],
    [/lotion|sunscreen/, "un bote de crema"],
    [/toothbrush/, "un cepillo de dientes"],
    [/hair spray/, "un bote de espray"],
    [/perfume/, "un frasco de perfume"],
    [/pillow/, "una almohada o coj\xEDn"],
    [/quilt|comforter/, "una colcha o edred\xF3n"],
    [/studio couch|sofa/, "un sof\xE1"],
    [/folding chair|rocking chair|barber chair|throne/, "una silla"],
    [/dining table|desk/, "una mesa o escritorio"],
    [/four-poster|crib/, "una cama"],
    [/wardrobe|chiffonier|china cabinet|bookcase/, "un mueble o armario"],
    [/sliding door|^door/, "una puerta"],
    [/window shade|window screen|shower curtain|curtain/, "una cortina o ventana"],
    [/lampshade|table lamp/, "una l\xE1mpara"],
    [/refrigerator/, "una nevera"],
    [/microwave/, "un microondas"],
    [/dishwasher/, "un lavavajillas"],
    [/washer|washing machine/, "una lavadora"],
    [/stove|oven/, "una cocina u horno"],
    [/toaster/, "una tostadora"],
    [/coffeepot|coffee maker|espresso maker/, "una cafetera"],
    [/teapot/, "una tetera"],
    [/frying pan|wok|caldron|dutch oven|crock pot/, "una sart\xE9n u olla"],
    [/ladle|spatula|wooden spoon/, "un utensilio de cocina"],
    [/plate\b/, "un plato"],
    [/mixing bowl|soup bowl/, "un cuenco"],
    [/beer glass|goblet/, "un vaso o copa"],
    [/can opener|corkscrew/, "un abrelatas o sacacorchos"],
    [/banana/, "pl\xE1tanos"],
    [/granny smith|apple/, "una manzana"],
    [/orange|lemon/, "un c\xEDtrico, como una naranja o un lim\xF3n"],
    [/strawberry/, "fresas"],
    [/pineapple/, "una pi\xF1a"],
    [/bagel|french loaf|pretzel/, "pan"],
    [/pizza/, "una pizza"],
    [/ice cream/, "un helado"],
    [/head cabbage|broccoli|cauliflower|cucumber|bell pepper|zucchini/, "verduras"],
    [/envelope/, "un sobre"],
    [/menu|book jacket|comic book|binder/, "un papel o libro"],
    [/carton|packet|box\b|crate/, "una caja o envase"],
    [/plastic bag/, "una bolsa de pl\xE1stico"],
    [/scissors/, "unas tijeras"],
    [/ballpoint|fountain pen|pencil/, "un bol\xEDgrafo o l\xE1piz"],
    [/power drill|screwdriver|hammer|wrench/, "una herramienta"],
    [/switch, electric switch/, "un interruptor"],
    [/radiator/, "un radiador"],
    [/fan\b|electric fan/, "un ventilador"],
    [/vacuum/, "una aspiradora"],
    [/broom|mop/, "una escoba o fregona"],
    [/pot, flowerpot|flowerpot/, "una planta en maceta"],
    [/vase/, "un jarr\xF3n"],
    [/candle/, "una vela"],
    [/teddy/, "un peluche"],
    [/guitar|piano|violin/, "un instrumento musical"],
    [/tabby|tiger cat|persian cat|siamese|egyptian cat/, "un gato"],
    [/retriever|terrier|spaniel|shepherd|poodle|labrador|collie|pug|chihuahua|beagle|dog/, "un perro"],
    [/street sign/, "una se\xF1al de tr\xE1fico"],
    [/traffic light/, "un sem\xE1foro"],
    [/crosswalk|zebra crossing/, "un paso de peatones"],
    [/park bench/, "un banco"],
    [/car wheel|sports car|convertible|minivan|cab\b|limousine|jeep|pickup|police van/, "un coche"],
    [/moped|scooter|motor scooter/, "una moto o patinete"],
    [/mountain bike|bicycle/, "una bicicleta"],
    [/school bus|trolleybus|passenger car/, "un autob\xFAs o veh\xEDculo grande"],
    [/stairs|staircase/, "unas escaleras"],
    [/wheelchair/, "una silla de ruedas"],
    [/walking stick|crutch/, "un bast\xF3n o muleta"],
    [/mailbox/, "un buz\xF3n"],
    [/trash can|ashcan|garbage/, "un cubo de basura"],
    [/medicine chest/, "un botiqu\xEDn"],
    [/syringe/, "una jeringa"],
    [/plug|power cord/, "un enchufe o cable"],
    [/key\b|padlock/, "una llave o candado"]
  ];
  function mobileToEs(className) {
    const c = className.toLowerCase();
    for (const [re, es] of MOBILE_ES) if (re.test(c)) return es;
    return null;
  }
  function colorName(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 45) return "negro";
    if (mx > 230 && mn > 210) return "blanco";
    if (mx - mn < 22) return mx > 150 ? "gris claro" : "gris oscuro";
    if (r > 170 && g < 110 && b < 110) return "rojo";
    if (r > 200 && g > 120 && g < 190 && b < 110) return "naranja";
    if (r > 200 && g > 190 && b < 140) return "amarillo";
    if (g > 120 && r < 140 && b < 140) return "verde";
    if (b > 130 && r < 130 && g > 120) return "turquesa";
    if (b > 120 && r > 90 && r < 170 && g < 130) return "azul";
    if (r > 120 && b > 120 && g < 130) return "morado o lila";
    if (r > 160 && g > 90 && g < 160 && b > 90 && b < 160) return "rosa";
    if (r > 110 && g > 60 && g < 120 && b < 90) return "marr\xF3n";
    if (b > g && b > r) return "azul";
    if (g > r && g > b) return "verde";
    return "un tono intermedio";
  }
  function dims(src) {
    if (src instanceof HTMLVideoElement) return { W: src.videoWidth, H: src.videoHeight };
    if (src instanceof HTMLImageElement) return { W: src.naturalWidth, H: src.naturalHeight };
    return { W: src.width, H: src.height };
  }
  function toCanvas(src, max = 640) {
    const { W, H } = dims(src);
    const k = Math.min(1, max / Math.max(W, H));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(W * k));
    c.height = Math.max(1, Math.round(H * k));
    c.getContext("2d", { willReadFrequently: true }).drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  function regionColor(c, x, y, bw, bh) {
    var _a, _b;
    try {
      const sx = Math.round(x + bw * 0.3), sy = Math.round(y + bh * 0.3), sw = Math.max(2, Math.round(bw * 0.4)), sh = Math.max(2, Math.round(bh * 0.4));
      const d = c.getContext("2d", { willReadFrequently: true }).getImageData(sx, sy, sw, sh).data;
      const count = /* @__PURE__ */ new Map();
      for (let i = 0; i < d.length; i += 16) {
        const n2 = colorName(d[i], d[i + 1], d[i + 2]);
        count.set(n2, ((_a = count.get(n2)) != null ? _a : 0) + 1);
      }
      const [best, n] = (_b = [...count.entries()].sort((a, b) => b[1] - a[1])[0]) != null ? _b : ["", 0];
      const total = d.length / 16;
      return best && best !== "un tono intermedio" && n / total > 0.35 ? best : void 0;
    } catch (e) {
      return void 0;
    }
  }
  function brightnessOf(c) {
    const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
    let s = 0, n = 0;
    for (let i = 0; i < d.length; i += 40) {
      s += (d[i] + d[i + 1] + d[i + 2]) / 3;
      n++;
    }
    return n ? s / n : 128;
  }
  async function detectObjects(src, opts) {
    var _a;
    await preloadVision();
    const model = await cocoP;
    const c = toCanvas(src);
    const W = c.width, H = c.height;
    const preds = await model.detect(c, 20, (_a = opts == null ? void 0 : opts.minScore) != null ? _a : 0.4);
    const objects = preds.map((p) => {
      var _a2;
      const [x, y, bw, bh] = p.bbox;
      const es = (_a2 = COCO_ES[p.class]) != null ? _a2 : [p.class, p.class, "m"];
      const cx = (x + bw / 2) / W, cy = (y + bh / 2) / H, area = bw * bh / (W * H);
      const side = cx < 0.37 ? "izquierda" : cx > 0.63 ? "derecha" : "delante";
      const dist = area > 0.35 || bh / H > 0.85 ? "muy cerca" : area > 0.1 ? "cerca" : area > 0.025 ? "a media distancia" : "m\xE1s lejos";
      const color = p.class === "person" ? void 0 : regionColor(c, x, y, bw, bh);
      return { label: p.class, name: es[0], plural: es[1], gender: es[2], score: p.score, cx, cy, area, side, dist, color, bx: x / W, by: y / H, bw: bw / W, bh: bh / H };
    }).sort((a, b) => b.area * b.score - a.area * a.score);
    let scene = null, sceneScore = 0;
    if (opts == null ? void 0 : opts.withScene) {
      const mn = await mobileP;
      if (mn) {
        try {
          const top = await mn.classify(c, 5);
          for (const t of top) {
            const es = mobileToEs(t.className);
            if (es && t.probability > 0.12) {
              scene = es;
              sceneScore = t.probability;
              break;
            }
          }
        } catch (e) {
        }
      }
    }
    return { objects, scene, sceneScore, brightness: brightnessOf(c), ok: true };
  }
  var NUM = ["", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"];
  var art = (d) => /^(tijeras|esquís)$/.test(d.name) ? "unas" : d.gender === "f" ? "una" : "un";
  var where = (side) => side === "delante" ? "delante de ti" : `a tu ${side}`;
  var hedge = (s) => s >= 0.7 ? "" : s >= 0.55 ? "creo que hay " : "posiblemente ";
  function describeVision(r, opts) {
    var _a;
    const groups = /* @__PURE__ */ new Map();
    for (const o of r.objects) {
      const g = (_a = groups.get(o.label)) != null ? _a : [];
      g.push(o);
      groups.set(o.label, g);
    }
    const parts = [];
    for (const g of [...groups.values()].slice(0, (opts == null ? void 0 : opts.short) ? 3 : 5)) {
      const o = g[0];
      if (g.length === 1) {
        const h = hedge(o.score);
        const col = o.color ? `, de color ${o.color}` : "";
        parts.push(`${h ? h : ""}${art(o)} ${o.name}${col}, ${where(o.side)}, ${o.dist}`);
      } else {
        const sides = [...new Set(g.map((x) => where(x.side)))];
        parts.push(`${g.length <= 10 ? NUM[g.length] : g.length} ${o.plural}, ${sides.length === 1 ? sides[0] : sides.slice(0, -1).join(", ") + " y " + sides[sides.length - 1]}`);
      }
    }
    let txt = "";
    if (parts.length) {
      const single = parts.length === 1;
      const p0 = parts[0];
      txt = single ? /^(creo|posiblemente)/.test(p0) ? `${cap(p0)}.` : `Veo ${p0}.` : `Veo varias cosas. ${parts.map(cap).join(". ")}.`;
      if (r.scene && !(opts == null ? void 0 : opts.short) && !parts.some((p) => p.includes(r.scene.replace(/^(un|una|unos|unas) /, "")))) txt += ` En conjunto, la imagen parece mostrar ${r.scene}.`;
    } else if (r.scene) {
      txt = `${r.sceneScore > 0.45 ? "Creo que es" : "Puede que sea"} ${r.scene}. No lo veo con total seguridad.`;
    } else {
      txt = "No reconozco ning\xFAn objeto con seguridad.";
    }
    if (r.brightness < 55) txt += " La imagen est\xE1 muy oscura; si puedes, enciende una luz.";
    else if (r.brightness > 215) txt += " Hay mucha luz o un reflejo; prueba a cambiar un poco el \xE1ngulo.";
    return txt.replace(/\s+/g, " ").trim();
  }
  var cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  var FIND_SYNONYMS = [
    [/\b(movil|telefono|celular|smartphone)\b/, ["cell phone"], /telephone|cellphone|mobile phone/],
    [/\b(taza|vaso|tazon)\b/, ["cup", "wine glass"], /mug|cup|beer glass/],
    [/\b(botella|agua)\b/, ["bottle"], /bottle|water jug/],
    [/\b(copa)\b/, ["wine glass"]],
    [/\b(silla|asiento)\b/, ["chair"]],
    [/\b(sofa|sillon)\b/, ["couch"]],
    [/\b(mesa)\b/, ["dining table"], /desk|dining table/],
    [/\b(cama)\b/, ["bed"]],
    [/\b(inodoro|vater|wc|retrete)\b/, ["toilet"]],
    [/\b(lavabo|fregadero|grifo)\b/, ["sink"]],
    [/\b(nevera|frigorifico|refrigerador|heladera)\b/, ["refrigerator"]],
    [/\b(microondas)\b/, ["microwave"]],
    [/\b(horno)\b/, ["oven"]],
    [/\b(tele|television|televisor|pantalla)\b/, ["tv"]],
    [/\b(portatil|ordenador|computadora|laptop)\b/, ["laptop"]],
    [/\b(mando|control remoto)\b/, ["remote"], /remote control/],
    [/\b(teclado)\b/, ["keyboard"]],
    [/\b(raton)\b/, ["mouse"]],
    [/\b(libro|libreta|cuaderno)\b/, ["book"]],
    [/\b(reloj)\b/, ["clock"], /watch|clock/],
    [/\b(tijeras)\b/, ["scissors"]],
    [/\b(cepillo)\b/, ["toothbrush"]],
    [/\b(mochila)\b/, ["backpack"]],
    [/\b(bolso|cartera)\b/, ["handbag"], /wallet|purse/],
    [/\b(maleta)\b/, ["suitcase"]],
    [/\b(paraguas)\b/, ["umbrella"]],
    [/\b(persona|alguien|gente)\b/, ["person"]],
    [/\b(perro)\b/, ["dog"]],
    [/\b(gato)\b/, ["cat"]],
    [/\b(planta|maceta)\b/, ["potted plant"]],
    [/\b(plato|cuenco|bol)\b/, ["bowl"], /plate|bowl/],
    [/\b(cuchara)\b/, ["spoon"]],
    [/\b(tenedor)\b/, ["fork"]],
    [/\b(cuchillo)\b/, ["knife"]],
    [/\b(platano|banana)\b/, ["banana"]],
    [/\b(manzana)\b/, ["apple"]],
    [/\b(naranja)\b/, ["orange"]],
    [/\b(coche|carro|auto)\b/, ["car"]],
    [/\b(bici|bicicleta)\b/, ["bicycle"]],
    [/\b(semaforo)\b/, ["traffic light"]],
    [/\b(gafas|lentes)\b/, [], /glass|spectacles/],
    [/\b(zapato|zapatilla)\b/, [], /shoe|sneaker|loafer|sandal/],
    [/\b(llave|llaves)\b/, [], /\bkey\b|padlock/],
    [/\b(puerta)\b/, [], /door/]
  ];
  var PRETTY = {
    movil: "el m\xF3vil",
    telefono: "el tel\xE9fono",
    celular: "el celular",
    smartphone: "el m\xF3vil",
    taza: "la taza",
    vaso: "el vaso",
    tazon: "el taz\xF3n",
    botella: "la botella",
    agua: "el agua",
    copa: "la copa",
    silla: "la silla",
    asiento: "el asiento",
    sofa: "el sof\xE1",
    sillon: "el sill\xF3n",
    mesa: "la mesa",
    cama: "la cama",
    inodoro: "el inodoro",
    vater: "el v\xE1ter",
    wc: "el v\xE1ter",
    retrete: "el retrete",
    lavabo: "el lavabo",
    fregadero: "el fregadero",
    grifo: "el grifo",
    nevera: "la nevera",
    frigorifico: "el frigor\xEDfico",
    refrigerador: "el refrigerador",
    heladera: "la heladera",
    microondas: "el microondas",
    horno: "el horno",
    tele: "la tele",
    television: "la televisi\xF3n",
    televisor: "el televisor",
    pantalla: "la pantalla",
    portatil: "el port\xE1til",
    ordenador: "el ordenador",
    computadora: "la computadora",
    laptop: "el port\xE1til",
    mando: "el mando",
    "control remoto": "el control remoto",
    teclado: "el teclado",
    raton: "el rat\xF3n",
    libro: "el libro",
    libreta: "la libreta",
    cuaderno: "el cuaderno",
    reloj: "el reloj",
    tijeras: "las tijeras",
    cepillo: "el cepillo",
    mochila: "la mochila",
    bolso: "el bolso",
    cartera: "la cartera",
    maleta: "la maleta",
    paraguas: "el paraguas",
    persona: "una persona",
    alguien: "a alguien",
    gente: "gente",
    perro: "el perro",
    gato: "el gato",
    planta: "la planta",
    maceta: "la maceta",
    plato: "el plato",
    cuenco: "el cuenco",
    bol: "el bol",
    cuchara: "la cuchara",
    tenedor: "el tenedor",
    cuchillo: "el cuchillo",
    platano: "el pl\xE1tano",
    banana: "la banana",
    manzana: "la manzana",
    naranja: "la naranja",
    coche: "el coche",
    carro: "el carro",
    auto: "el auto",
    bici: "la bici",
    bicicleta: "la bicicleta",
    semaforo: "el sem\xE1foro",
    gafas: "las gafas",
    lentes: "los lentes",
    zapato: "el zapato",
    zapatilla: "la zapatilla",
    llave: "la llave",
    llaves: "las llaves",
    puerta: "la puerta"
  };
  function findTarget(t) {
    var _a;
    for (const [re, coco, mob] of FIND_SYNONYMS) {
      const m = t.match(re);
      if (m) return { spoken: (_a = PRETTY[m[1]]) != null ? _a : m[1], coco, mobile: mob };
    }
    return null;
  }
  async function locate(src, target) {
    const r = await detectObjects(src, { minScore: 0.35 });
    const hit = r.objects.find((o) => target.coco.includes(o.label));
    if (hit) return hit;
    if (target.mobile) {
      const mn = await mobileP;
      if (mn) {
        try {
          const top = await mn.classify(toCanvas(src, 448), 5);
          if (top.some((x) => target.mobile.test(x.className.toLowerCase()) && x.probability > 0.15)) return "scene";
        } catch (e) {
        }
      }
    }
    return null;
  }
  async function serverDescribe(dataUrl, question) {
    if (!cfg("apiBase")) return null;
    try {
      const img = new Image();
      await new Promise((ok, fail) => {
        img.onload = () => ok();
        img.onerror = () => fail();
        img.src = dataUrl;
      });
      const small = toCanvas(img, 900).toDataURL("image/jpeg", 0.8);
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), 15e3);
      const res = await fetch("/api/vision", {
        method: "POST",
        signal: ctl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: small, question })
      });
      clearTimeout(to);
      const j = await res.json();
      return (j == null ? void 0 : j.mode) === "ai" && j.text ? String(j.text) : null;
    } catch (e) {
      return null;
    }
  }

  // ../web-next/src/app/page.tsx
  var import_jsx_runtime = __toESM(require_jsx_runtime());
  function useVoiceCommands(register, handle, capture, stop, busy) {
    const hRef = (0, import_react.useRef)(handle);
    hRef.current = handle;
    const cRef = (0, import_react.useRef)(capture);
    cRef.current = capture;
    const sRef = (0, import_react.useRef)(stop);
    sRef.current = stop;
    const bRef = (0, import_react.useRef)(busy);
    bRef.current = busy;
    (0, import_react.useEffect)(() => register({ handle: (r, t) => hRef.current(r, t), capture: () => {
      var _a, _b;
      return (_b = (_a = cRef.current) == null ? void 0 : _a.call(cRef)) != null ? _b : false;
    }, stop: () => {
      var _a;
      return (_a = sRef.current) == null ? void 0 : _a.call(sRef);
    }, busy: () => {
      var _a, _b;
      return (_b = (_a = bRef.current) == null ? void 0 : _a.call(bRef)) != null ? _b : false;
    } }), [register]);
  }
  var pendingViewCmd = null;
  var LANGS = ["es-ES", "es-MX", "es-PE", "es-US", "es-419", "en-US"];
  var navLang = typeof navigator !== "undefined" ? navigator.language : "es-ES";
  var defaultLang = LANGS.includes(navLang) ? navLang : (navLang == null ? void 0 : navLang.toLowerCase().startsWith("es")) ? "es-419" : "es-ES";
  var defaultSettings = {
    voiceGender: "femenina",
    rate: 1,
    volume: 1,
    lang: defaultLang,
    soundOn: true,
    soundVolume: 0.7,
    vibration: true,
    continuous: true,
    repeat: false,
    mode: "guiado",
    contrast: "normal",
    textSize: 2,
    reduceMotion: false,
    readButtons: true,
    voiceOnly: true
  };
  var SEED_ROOMS = [
    { name: "Sala", roomType: "Sala", landmarks: "Puerta principal a la izquierda, sof\xE1 frente a la entrada", furniture: "Sof\xE1, mesa peque\xF1a, televisor", isEntry: 1 },
    { name: "Pasillo", roomType: "Pasillo", landmarks: "Cuadro en la pared derecha al entrar", furniture: "Perchero junto a la puerta", isEntry: 0 },
    { name: "Cocina", roomType: "Cocina", landmarks: "Fogones a la derecha, fregadero frente a la ventana", furniture: "Nevera, mesa, armarios", isEntry: 0 },
    { name: "Dormitorio", roomType: "Dormitorio", landmarks: "Cama junto a la ventana, mesita a la derecha", furniture: "Cama, armario, mesita de noche", isEntry: 0 },
    { name: "Ba\xF1o", roomType: "Ba\xF1o", landmarks: "Lavabo al entrar a la derecha", furniture: "Ducha, inodoro, lavabo", isEntry: 0 }
  ];
  var SEED_CONNS = [["Sala", "Pasillo"], ["Pasillo", "Cocina"], ["Pasillo", "Dormitorio"], ["Pasillo", "Ba\xF1o"]];
  var ROOM_TYPES = ["Sala", "Cocina", "Dormitorio", "Ba\xF1o", "Pasillo", "Comedor", "Entrada", "Escaleras", "Otra"];
  var nowTime = () => (/* @__PURE__ */ new Date()).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  var capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function spokenDigits(raw) {
    const map = { cero: "0", uno: "1", una: "1", dos: "2", tres: "3", cuatro: "4", cinco: "5", seis: "6", siete: "7", ocho: "8", nueve: "9", mas: "+" };
    return norm(raw).split(" ").map((w2) => {
      var _a;
      return (_a = map[w2]) != null ? _a : w2;
    }).join("").replace(/[^\d+]/g, "");
  }
  var sayDigits = (phone) => phone.replace(/\D/g, "").split("").join(" ");
  var dot = (s) => `${s.trim().replace(/[.\s]+$/, "")}.`;
  function haversine(a, b) {
    const R = 6371e3, d = (x) => x * Math.PI / 180;
    const h = Math.sin(d(b.lat - a.lat) / 2) ** 2 + Math.cos(d(a.lat)) * Math.cos(d(b.lat)) * Math.sin(d(b.lng - a.lng) / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function Logo({ size = 54, light = false }) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 120 120", role: "img", "aria-label": "Logotipo de TE ESCUCHO: un o\xEDdo con ondas de sonido", className: "logo-glow shrink-0", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("defs", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", { id: "lg1", x1: "0", y1: "0", x2: "1", y2: "1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", { offset: "0%", stopColor: "#55BDB2" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", { offset: "100%", stopColor: "#7655A6" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "58", cy: "60", r: "52", fill: light ? "rgba(255,255,255,.14)" : "url(#lg1)", opacity: light ? 1 : 0.16 }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "58", cy: "60", r: "52", fill: "none", stroke: "url(#lg1)", strokeWidth: "3" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M78 38c-4-10-13-16-23-15C41 24 32 36 33 50c1 11 7 17 7 26 0 9 6 15 14 15 7 0 12-5 12-11", fill: "none", stroke: light ? "#fff" : "#49336D", strokeWidth: "7", strokeLinecap: "round", className: "wave-line" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M70 46c-2-6-8-9-13-8-7 1-11 7-10 14 0 6 4 9 4 15 0 5 3 8 8 8", fill: "none", stroke: "#55BDB2", strokeWidth: "6", strokeLinecap: "round", className: "wave-line", style: { animationDelay: ".35s" } }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M88 44c6 5 9 11 8 18-1 8-5 14-11 18", fill: "none", stroke: "#55BDB2", strokeWidth: "5", strokeLinecap: "round", className: "wave-line", style: { animationDelay: ".6s" } }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M95 36c9 7 13 15 12 25-1 11-6 20-14 26", fill: "none", stroke: "#7655A6", strokeWidth: "5", strokeLinecap: "round", className: "wave-line", style: { animationDelay: ".85s" } }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "58", cy: "62", r: "5", fill: "#55BDB2" })
    ] });
  }
  var fx = (name, detail) => {
    try {
      window.dispatchEvent(new CustomEvent(name, { detail }));
    } catch (e) {
    }
  };
  var motionOff = () => {
    var _a;
    return typeof document !== "undefined" && (Boolean(document.querySelector(".reduce-motion")) || Boolean((_a = window.matchMedia) == null ? void 0 : _a.call(window, "(prefers-reduced-motion: reduce)").matches));
  };
  function samBurst(host, size) {
    if (motionOff() || !host.animate) return;
    const mk = (cls, w2) => {
      const e = document.createElement("span");
      e.className = cls;
      e.setAttribute("aria-hidden", "true");
      Object.assign(e.style, { position: "absolute", left: "50%", top: "50%", width: `${w2}px`, height: `${w2}px`, marginLeft: `${-w2 / 2}px`, marginTop: `${-w2 / 2}px` });
      host.appendChild(e);
      return e;
    };
    [0, 1].forEach((k) => {
      const r = mk(`orb-burst ${k ? "b2" : ""}`, size);
      r.animate([{ transform: "scale(.9)", opacity: 0.95 }, { transform: `scale(${1.45 + k * 0.3})`, opacity: 0 }], { duration: 760 + k * 220, delay: k * 90, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" }).onfinish = () => r.remove();
    });
    const n = size > 60 ? 12 : 6;
    for (let i = 0; i < n; i++) {
      const sp = mk("orb-spark", size > 60 ? 10 : 5);
      const a = i / n * Math.PI * 2, d = size * (0.62 + i % 3 * 0.09);
      sp.animate([{ transform: "translate3d(0,0,0) scale(.6)", opacity: 1 }, { transform: `translate3d(${Math.cos(a) * d}px, ${Math.sin(a) * d}px, 0) scale(0)`, opacity: 0 }], { duration: 820, delay: 60, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" }).onfinish = () => sp.remove();
    }
  }
  function useSamReactions(host, aura, size, eq) {
    (0, import_react.useEffect)(() => {
      let last = 0;
      const onBeat = () => {
        const el = aura.current;
        const now = Date.now();
        if (!el || !el.animate || now - last < 110 || motionOff()) return;
        last = now;
        el.animate([{ transform: "scale(1)", opacity: 0.85 }, { transform: "scale(1.14)", opacity: 1 }, { transform: "scale(1)", opacity: 0.85 }], { duration: 300, easing: "ease-out" });
        const q = eq == null ? void 0 : eq.current;
        if (q == null ? void 0 : q.animate) q.animate([{ transform: "scale(1)" }, { transform: `scale(${1.06 + Math.random() * 0.06})` }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
      };
      const onReact = () => {
        if (host.current) samBurst(host.current, size);
      };
      window.addEventListener("te-voz-palabra", onBeat);
      window.addEventListener("te-oido", onBeat);
      window.addEventListener("te-sam-reaccion", onReact);
      return () => {
        window.removeEventListener("te-voz-palabra", onBeat);
        window.removeEventListener("te-oido", onBeat);
        window.removeEventListener("te-sam-reaccion", onReact);
      };
    }, [host, aura, size, eq]);
  }
  function DetectCard({ d, live, below }) {
    const tags = [d.side === "delante" ? "Delante de ti" : `A tu ${d.side}`, capFirst(d.dist), d.color ? capFirst(d.color) : "", `${Math.round(d.score * 100)}%`].filter(Boolean);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `det-card ${below ? "below" : ""}`, "aria-hidden": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "k", children: live ? "EN VIVO \xB7 DETECTADO" : "\xA1MUY BIEN! HE DETECTADO" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "n", children: capFirst(d.name) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "tags", children: tags.map((t, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { animationDelay: `${0.35 + i * 0.08}s` }, children: t }, t)) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "conf", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { style: { transform: `scaleX(${Math.max(0.05, Math.min(1, d.score))})` } }) })
    ] });
  }
  function Dots() {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "te-dots", "aria-hidden": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {})
    ] });
  }
  function coverBox(d, natW, natH, aspect) {
    if (d.bx == null || d.by == null || d.bw == null || d.bh == null) return null;
    const ch = 1 / aspect;
    const k = Math.max(1 / natW, ch / natH);
    const w2 = natW * k, h = natH * k, ox = (1 - w2) / 2, oy = (ch - h) / 2;
    const left = ox + d.bx * w2, top = oy + d.by * h;
    const l = Math.max(0, left), t = Math.max(0, top), r = Math.min(1, left + d.bw * w2), b = Math.min(ch, top + d.bh * h);
    if (r - l < 0.03 || (b - t) / ch < 0.03) return null;
    return { left: `${l * 100}%`, top: `${t / ch * 100}%`, width: `${(r - l) * 100}%`, height: `${(b - t) / ch * 100}%`, inside: t / ch < 0.1 };
  }
  function DetLayer({ dets, natW, natH, aspect, found }) {
    if (!natW || !natH || !dets.length) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "det-layer", "aria-hidden": true, children: dets.slice(0, 6).map((d, i) => {
      const b = coverBox(d, natW, natH, aspect);
      if (!b) return null;
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "div",
        {
          className: `det-box ${b.inside ? "inside" : ""} ${d.dist === "muy cerca" ? "near" : ""}`,
          style: { left: b.left, top: b.top, width: b.width, height: b.height, animationDelay: `${i * 0.12}s` },
          children: [
            found && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "found-burst" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "det-label", style: { animationDelay: `${0.15 + i * 0.12}s` }, children: [
              capFirst(d.name),
              " \xB7 ",
              d.side
            ] })
          ]
        },
        `${d.label}-${i}`
      );
    }) });
  }
  function ScanPhoto({ src, alt, scanning, label, dets, found }) {
    const [nat, setNat] = (0, import_react.useState)([0, 0]);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "cam-stage w-full rounded-[22px] mt-3 border-4 border-white/50 aspect-[16/9] bg-[#241739]", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", { src, alt, onLoad: (e) => setNat([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight]), className: "w-full h-full object-cover pop-in" }),
        dets && !scanning && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetLayer, { dets, natW: nat[0], natH: nat[1], aspect: 16 / 9, found }),
        scanning && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "cam-analyze", "aria-hidden": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cam-grid" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cam-scan" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "cam-pill", children: [
            label != null ? label : "Analizando",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dots, {})
          ] })
        ] })
      ] }),
      dets && !scanning && dets.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetectCard, { d: dets[0], below: true }, dets[0].label)
    ] });
  }
  var wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  function CameraBox({ onCapture, activeLabel, ctrlRef, autoStart, analyzing, analyzingLabel, dets, found }) {
    var _a, _b, _c, _d;
    const videoRef = (0, import_react.useRef)(null);
    const [on, setOn] = (0, import_react.useState)(false);
    const [flash, setFlash] = (0, import_react.useState)(0);
    const onRef = (0, import_react.useRef)(false);
    const [err, setErr] = (0, import_react.useState)("");
    const streamRef = (0, import_react.useRef)(null);
    const startingRef = (0, import_react.useRef)(null);
    const start = () => {
      setErr("");
      if (onRef.current) return Promise.resolve(true);
      if (startingRef.current) return startingRef.current;
      startingRef.current = (async () => {
        try {
          const s = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
            audio: false
          });
          streamRef.current = s;
          if (videoRef.current) {
            videoRef.current.srcObject = s;
            await videoRef.current.play().catch(() => {
            });
          }
          onRef.current = true;
          setOn(true);
          return true;
        } catch (e) {
          setErr("No pude activar la c\xE1mara. Revisa el permiso de c\xE1mara del tel\xE9fono.");
          onRef.current = false;
          setOn(false);
          return false;
        } finally {
          startingRef.current = null;
        }
      })();
      return startingRef.current;
    };
    const stop = () => {
      var _a2;
      (_a2 = streamRef.current) == null ? void 0 : _a2.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      onRef.current = false;
      setOn(false);
    };
    (0, import_react.useEffect)(() => () => {
      var _a2;
      (_a2 = streamRef.current) == null ? void 0 : _a2.getTracks().forEach((t) => t.stop());
    }, []);
    (0, import_react.useEffect)(() => {
      if (autoStart) void start();
    }, []);
    const grab = () => {
      var _a2;
      const v = videoRef.current;
      if (!v || !v.videoWidth) return null;
      const c = document.createElement("canvas");
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      (_a2 = c.getContext("2d")) == null ? void 0 : _a2.drawImage(v, 0, 0);
      playSound("tap", defaultSettings);
      setFlash((n) => n + 1);
      return c.toDataURL("image/jpeg", 0.88);
    };
    const capture = () => {
      const u = grab();
      if (!u) return false;
      onCapture(u);
      return true;
    };
    const snap = async () => {
      var _a2;
      const fresh = !onRef.current;
      if (!await start()) return null;
      for (let i = 0; i < 30 && !((_a2 = videoRef.current) == null ? void 0 : _a2.videoWidth); i++) await wait(100);
      if (fresh) await wait(900);
      return grab();
    };
    if (ctrlRef) ctrlRef.current = { start, capture, stop, isOn: () => onRef.current, snap, video: () => onRef.current ? videoRef.current : null, deliver: onCapture };
    const fromFile = (f) => {
      if (!f) return;
      const r = new FileReader();
      r.onload = () => onCapture(String(r.result));
      r.readAsDataURL(f);
    };
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "cam-reveal rounded-3xl overflow-hidden border-2 border-[#DCCCF5] bg-[#241739]", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `cam-stage ${on ? "" : "hidden"}`, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", { ref: videoRef, playsInline: true, muted: true, "aria-label": "Vista de la c\xE1mara", className: "w-full aspect-[4/3] object-cover block" }),
        on && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `cam-hud ${(dets == null ? void 0 : dets.length) ? "live" : ""}`, "aria-hidden": true, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cam-grid" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "cam-lines", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {})
            ] }),
            !analyzing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cam-scan" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cam-corner tl" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cam-corner tr" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cam-corner bl" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cam-corner br" })
          ] }),
          dets && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetLayer, { dets, natW: (_b = (_a = videoRef.current) == null ? void 0 : _a.videoWidth) != null ? _b : 0, natH: (_d = (_c = videoRef.current) == null ? void 0 : _c.videoHeight) != null ? _d : 0, aspect: 4 / 3, found }),
          dets && dets.length > 0 && !analyzing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetectCard, { d: dets[0], live: true }, dets[0].label),
          analyzing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "cam-analyze", "aria-hidden": true, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cam-scan" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "cam-pill", children: [
              analyzingLabel != null ? analyzingLabel : "Analizando",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dots, {})
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cam-boot", "aria-hidden": true }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cam-boot-ring", "aria-hidden": true }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cam-bars", "aria-hidden": true }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cam-title", "aria-hidden": true, children: "C\xC1MARA ACTIVA" }),
          flash > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cam-flash", "aria-hidden": true }, flash)
        ] })
      ] }),
      !on && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "aspect-[4/3] grid place-items-center text-center px-6 text-[#DCCCF5]", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "cam-off-icon text-5xl mb-2", "aria-hidden": true, children: autoStart && !err ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "cam-spin" }) : "\u{1F4F7}" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-bold text-white", children: autoStart && !err ? "Encendiendo la c\xE1mara\u2026" : "C\xE1mara apagada" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm mt-1", children: "Di \xABfoto\xBB y Sam la enciende y captura sola." })
      ] }) }),
      err && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "alert", className: "px-4 py-2 text-sm bg-[#FFF1E6] text-[#7A3B12] font-semibold", children: err }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-2 p-3 bg-white", children: [
        !on ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => void start(), className: "btn-primary tap px-5 flex-1", "aria-label": `Activar c\xE1mara: ${activeLabel}`, children: "\u{1F4F7} Activar c\xE1mara" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: capture, className: "btn-teal tap px-5 flex-1", "aria-label": "Capturar fotograf\xEDa ahora", children: "\u25CE Capturar foto" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: stop, className: "chip tap px-4 bg-[#EDE4F8] text-[#49336D]", "aria-label": "Apagar la c\xE1mara", children: "Apagar" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "chip tap px-4 bg-[#EDE4F8] text-[#49336D] grid place-items-center cursor-pointer", "aria-label": "Subir una foto desde la galer\xEDa", children: [
          "\u{1F5BC}\uFE0F Galer\xEDa",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "file", accept: "image/*", className: "sr-only", onChange: (e) => {
            var _a2, _b2;
            return fromFile((_b2 = (_a2 = e.target.files) == null ? void 0 : _a2[0]) != null ? _b2 : null);
          } })
        ] })
      ] })
    ] });
  }
  var CAM_ERROR = "No pude activar la c\xE1mara. Revisa que la app tenga permiso de c\xE1mara en los ajustes del tel\xE9fono.";
  async function cameraVoice(t, cam, say, readyMsg, strict = false, onPhoto) {
    if (!cam) return false;
    if (/\b(apaga|apagar|cierra|cerrar|desactiva)\b.*\bcamara\b/.test(t)) {
      cam.stop();
      say("C\xE1mara apagada. Di foto cuando la necesites y la enciendo sola.");
      return true;
    }
    const wantsPhoto = strict ? /\b(foto|fotografia|captura|capturar)\b/.test(t) : /\b(foto|fotografia|captura|capturar|toma|tomala|saca|dispara|listo|lista|ya|analiza|analizar|mira|ahora)\b/.test(t);
    const wantsCam = strict ? /\b(camara|explorar|explora)\b/.test(t) : /\b(camara|activa|activar|abre|abrir|enciende|empezar|empieza|comenzar|comienza|si|vale|dale|ok|empecemos)\b/.test(t);
    if (!wantsPhoto && !wantsCam) return false;
    if (wantsPhoto) {
      const u = await cam.snap();
      if (!u) {
        say(CAM_ERROR, { alert: true });
        return true;
      }
      if (onPhoto) onPhoto(u);
      else cam.deliver(u);
      return true;
    }
    if (!cam.isOn()) {
      const ok = await cam.start();
      say(ok ? `C\xE1mara activada. ${readyMsg}` : CAM_ERROR, ok ? void 0 : { alert: true });
      return true;
    }
    say(`La c\xE1mara ya est\xE1 activada. ${readyMsg}`);
    return true;
  }
  function analyzeImage(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        var _a, _b, _c, _d;
        const S = 120;
        const c = document.createElement("canvas");
        c.width = S;
        c.height = S;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(img, 0, 0, S, S);
        const d = g.getImageData(0, 0, S, S).data;
        const buckets = /* @__PURE__ */ new Map();
        let lum = 0;
        const zoneL = /* @__PURE__ */ new Map(), zoneC = /* @__PURE__ */ new Map(), zoneR = /* @__PURE__ */ new Map();
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
          const i = (y * S + x) * 4, r = d[i], gg = d[i + 1], b = d[i + 2];
          lum += (r + gg + b) / 3;
          const name = colorName(r, gg, b);
          const cur = (_a = buckets.get(name)) != null ? _a : { n: 0, r: 0, gg: 0, b: 0 };
          cur.n++;
          cur.r += r;
          cur.gg += gg;
          cur.b += b;
          buckets.set(name, cur);
          const zone = x < S / 3 ? zoneL : x > 2 * S / 3 ? zoneR : zoneC;
          zone.set(name, ((_b = zone.get(name)) != null ? _b : 0) + 1);
        }
        const total = S * S;
        const palette = [...buckets.entries()].map(([name, v]) => ({
          name,
          pct: Math.round(v.n / total * 100),
          hex: `#${[v.r / v.n, v.gg / v.n, v.b / v.n].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`
        })).sort((a, b) => b.pct - a.pct).slice(0, 5);
        const top = (m) => {
          var _a2, _b2;
          return (_b2 = (_a2 = [...m.entries()].sort((a, b) => b[1] - a[1])[0]) == null ? void 0 : _a2[0]) != null ? _b2 : "sin datos";
        };
        const avg = lum / total;
        resolve({
          palette,
          zones: `A la izquierda predomina el ${top(zoneL)}, en el centro el ${top(zoneC)} y a la derecha el ${top(zoneR)}.`,
          brightness: avg < 60 ? "La imagen es bastante oscura; puede faltar luz. Te recomiendo acercarte a una luz." : avg > 200 ? "La imagen es muy luminosa, casi sobreexpuesta; puede costar distinguir detalles." : "La iluminaci\xF3n parece adecuada.",
          dominant: (_d = (_c = palette[0]) == null ? void 0 : _c.name) != null ? _d : "sin datos"
        });
      };
      img.onerror = () => resolve({ palette: [], zones: "", brightness: "", dominant: "sin datos" });
      img.src = dataUrl;
    });
  }
  var SILENCE_LIMIT = 6;
  function HomePage() {
    const [view, setView] = (0, import_react.useState)("home");
    const viewRef = (0, import_react.useRef)("home");
    const [settings, setSettings] = (0, import_react.useState)(defaultSettings);
    const settingsRef = (0, import_react.useRef)(settings);
    settingsRef.current = settings;
    const [orb, setOrb] = (0, import_react.useState)("idle");
    const [userName, setUserName] = (0, import_react.useState)("");
    const [ownerKey, setOwnerKey] = (0, import_react.useState)("guest");
    const [clock, setClock] = (0, import_react.useState)("");
    const [interim, setInterim] = (0, import_react.useState)("");
    const [lastHeard, setLastHeard] = (0, import_react.useState)("");
    const [statusMsg, setStatusMsg] = (0, import_react.useState)("Preparando la voz\u2026");
    const recRef = (0, import_react.useRef)(null);
    const lastAssistantRef = (0, import_react.useRef)("");
    const chatEndRef = (0, import_react.useRef)(null);
    const [chats, setChats] = (0, import_react.useState)([]);
    const [rooms, setRooms] = (0, import_react.useState)([]);
    const [conns, setConns] = (0, import_react.useState)([]);
    const [history, setHistory] = (0, import_react.useState)([]);
    const [dests, setDests] = (0, import_react.useState)([]);
    const [contacts, setContacts] = (0, import_react.useState)([]);
    const [currentRoom, setCurrentRoom] = (0, import_react.useState)("Sala");
    const [dbOnline, setDbOnline] = (0, import_react.useState)(null);
    const dataRef = (0, import_react.useRef)({ rooms, conns, currentRoom, history, contacts, userName });
    dataRef.current = { rooms, conns, currentRoom, history, contacts, userName };
    const [session, setSessionState] = (0, import_react.useState)("boot");
    const sessionRef = (0, import_react.useRef)("boot");
    const setSession = (0, import_react.useCallback)((s) => {
      sessionRef.current = s;
      setSessionState(s);
    }, []);
    const [tapText, setTapText] = (0, import_react.useState)("");
    const tapActionRef = (0, import_react.useRef)(null);
    const welcomedRef = (0, import_react.useRef)(false);
    const sayIdRef = (0, import_react.useRef)(0);
    const listenIdRef = (0, import_react.useRef)(0);
    const silenceRef = (0, import_react.useRef)(0);
    const viewVoiceRef = (0, import_react.useRef)(null);
    const confirmRef = (0, import_react.useRef)(null);
    (0, import_react.useEffect)(() => {
      const f = () => setClock((/* @__PURE__ */ new Date()).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }));
      f();
      const id = setInterval(f, 2e4);
      return () => clearInterval(id);
    }, []);
    const loadData = (0, import_react.useCallback)(async (owner) => {
      var _a, _b, _c, _d, _e, _f, _g;
      try {
        const res = await fetch(`/api/data?owner=${encodeURIComponent(owner)}`);
        const j = await res.json();
        if (!j.ok) throw new Error("offline");
        setDbOnline(true);
        setRooms((_a = j.rooms) != null ? _a : []);
        setConns((_b = j.connections) != null ? _b : []);
        setHistory((_c = j.history) != null ? _c : []);
        setDests((_d = j.destinations) != null ? _d : []);
        setContacts((_e = j.contacts) != null ? _e : []);
        setChats(((_f = j.chats) != null ? _f : []).map((m) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          text: m.content,
          time: m.createdAt ? new Date(m.createdAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) : nowTime()
        })));
        if (j.settings) setSettings((s) => __spreadValues(__spreadValues({}, s), j.settings));
        if (((_g = j.rooms) != null ? _g : []).length) setCurrentRoom(j.rooms[0].name);
        return j;
      } catch (e) {
        setDbOnline(false);
        try {
          const local = JSON.parse(localStorage.getItem("te-data") || "{}");
          if (local.rooms) setRooms(local.rooms);
          if (local.conns) setConns(local.conns);
          if (local.history) setHistory(local.history);
          if (local.contacts) setContacts(local.contacts);
          if (local.dests) setDests(local.dests);
          if (local.settings) setSettings((s) => __spreadProps(__spreadValues(__spreadValues({}, s), local.settings), { voiceOnly: true }));
          if (local.currentRoom) setCurrentRoom(local.currentRoom);
        } catch (e2) {
        }
        return null;
      }
    }, []);
    (0, import_react.useEffect)(() => {
      try {
        localStorage.setItem("te-data", JSON.stringify({ rooms, conns, history, settings, contacts, dests, currentRoom }));
      } catch (e) {
      }
    }, [rooms, conns, history, settings, contacts, dests, currentRoom]);
    const apiPost = (0, import_react.useCallback)(async (body) => {
      try {
        const res = await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(__spreadValues({ ownerKey }, body)) });
        return await res.json();
      } catch (e) {
        return { ok: false };
      }
    }, [ownerKey]);
    const updateSettings = (0, import_react.useCallback)((patch, announce) => {
      setSettings((s) => {
        const next = __spreadValues(__spreadValues({}, s), patch);
        settingsRef.current = next;
        void fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "saveSettings", ownerKey, settings: next }) }).catch(() => {
        });
        return next;
      });
      if (announce) setStatusMsg(announce);
    }, [ownerKey]);
    const promptCtx = (0, import_react.useCallback)(() => ({
      mode: settingsRef.current.mode,
      currentRoom: dataRef.current.currentRoom,
      rooms: dataRef.current.rooms.map((r) => r.name),
      historyCount: dataRef.current.history.length,
      name: dataRef.current.userName || void 0
    }), []);
    const listenRef = (0, import_react.useRef)(() => {
    });
    const processUserTextRef = (0, import_react.useRef)(() => {
    });
    const stopRecognition = (0, import_react.useCallback)(() => {
      var _a;
      listenIdRef.current++;
      (_a = recRef.current) == null ? void 0 : _a.stop();
      recRef.current = null;
      setInterim("");
    }, []);
    const say = (0, import_react.useCallback)((text, opts) => {
      var _a;
      const s = settingsRef.current;
      stopRecognition();
      lastAssistantRef.current = text;
      setStatusMsg(text);
      const id = ++sayIdRef.current;
      setOrb((opts == null ? void 0 : opts.alert) ? "alert" : "speaking");
      if (opts == null ? void 0 : opts.alert) {
        playSound("alert", s);
        buzzKind.alert(s);
      }
      const wantListen = (_a = opts == null ? void 0 : opts.listen) != null ? _a : s.voiceOnly;
      const after = () => {
        var _a2;
        if (id !== sayIdRef.current) return;
        setOrb("idle");
        (_a2 = opts == null ? void 0 : opts.onDone) == null ? void 0 : _a2.call(opts);
        if (wantListen && sessionRef.current === "active") {
          setTimeout(() => {
            if (id === sayIdRef.current && sessionRef.current === "active") listenRef.current((opts == null ? void 0 : opts.quietListen) ? { quiet: true } : void 0);
          }, isCordova() ? 550 : 350);
        }
      };
      const ok = speak(text, s, {
        onStart: opts == null ? void 0 : opts.onStart,
        onEnd: after,
        detectBlock: opts == null ? void 0 : opts.detectBlock,
        onBlocked: () => {
          if (id !== sayIdRef.current) return;
          setOrb("idle");
          setTapText("Toca la pantalla en cualquier lugar para empezar. Despu\xE9s solo necesitar\xE1s tu voz.");
          setSession("needTap");
        }
      });
      if (!ok) after();
      return text;
    }, [setSession, stopRecognition]);
    const stopAll = (0, import_react.useCallback)(() => {
      sayIdRef.current++;
      stopSpeaking();
      stopRecognition();
      setOrb("idle");
    }, [stopRecognition]);
    const ask = (0, import_react.useCallback)((question, onYes, onNo) => {
      confirmRef.current = { question, onYes, onNo };
      say(question);
    }, [say]);
    const needTap = (0, import_react.useCallback)((label, run) => {
      tapActionRef.current = run;
      setTapText(`${label} Toca la pantalla en cualquier lugar.`);
      setSession("needTap");
      say(`${label} Toca la pantalla en cualquier lugar para continuar.`, { listen: false });
    }, [say, setSession]);
    const registerVoice = (0, import_react.useCallback)((h) => {
      viewVoiceRef.current = h;
      return () => {
        if (viewVoiceRef.current === h) viewVoiceRef.current = null;
      };
    }, []);
    const hearingRef = (0, import_react.useRef)("");
    const kit = (0, import_react.useMemo)(() => ({ say, register: registerVoice, ask, needTap, isHearing: () => Boolean(hearingRef.current) }), [say, registerVoice, ask, needTap]);
    const handleNoInput = (0, import_react.useCallback)((kind, msg) => {
      var _a, _b;
      if (sessionRef.current !== "active") return;
      if (kind === "denied") {
        setTapText("Toca la pantalla para permitir el micr\xF3fono.");
        say(`${msg} Despu\xE9s toca la pantalla en cualquier lugar.`, { listen: false });
        setSession("needTap");
        return;
      }
      if (kind === "network") {
        say(`${msg} Revisa tu conexi\xF3n. Me quedo en espera y lo vuelvo a intentar sola; cuando vuelva, di Sam.`, { listen: false, onDone: () => standbyRef.current() });
        return;
      }
      if ((_b = (_a = viewVoiceRef.current) == null ? void 0 : _a.busy) == null ? void 0 : _b.call(_a)) {
        setTimeout(() => listenRef.current({ quiet: true }), 200);
        return;
      }
      silenceRef.current++;
      const n = silenceRef.current;
      if (n >= SILENCE_LIMIT) {
        say(`Me quedo en espera. Cuando me necesites, solo di: ${ASSISTANT}.`, { listen: false, onDone: () => standbyRef.current() });
        return;
      }
      if (n === 1 || n === 3) {
        say(n === 1 ? "Sigo aqu\xED. \xBFQu\xE9 quieres hacer? Di opciones si quieres escuchar lo que puedes hacer." : "Te sigo escuchando. Di men\xFA para volver al inicio.");
        return;
      }
      setTimeout(() => listenRef.current({ quiet: true }), 250);
    }, [say, setSession]);
    const listen = (0, import_react.useCallback)((o) => {
      if (sessionRef.current !== "active") return;
      const s = settingsRef.current;
      stopRecognition();
      const id = ++listenIdRef.current;
      let got = false;
      let errKind = "";
      let errMsg = "";
      if (!recognitionSupported()) {
        setOrb("idle");
        say("En este navegador no puedo escucharte. Abre TE ESCUCHO en Google Chrome o instala la app de Android para usarla solo con la voz.", { listen: false });
        setSession("sleep");
        return;
      }
      setOrb("listening");
      setInterim("");
      if (!(o == null ? void 0 : o.quiet)) {
        playSound("listen", s);
        buzzKind.listen(s);
      }
      setStatusMsg(`${ASSISTANT} te escucha\u2026`);
      recRef.current = startListening({
        lang: s.lang,
        continuous: false,
        onResult: (heard, isFinal, alts) => {
          var _a, _b;
          if (id !== listenIdRef.current) return;
          setInterim(heard);
          hearingRef.current = isFinal ? "" : heard;
          fx("te-oido");
          if (isFinal && !got) {
            const capturing = Boolean((_b = (_a = viewVoiceRef.current) == null ? void 0 : _a.capture) == null ? void 0 : _b.call(_a));
            const text = !capturing && (alts == null ? void 0 : alts.length) ? pickBest(alts) : heard;
            if (isEcho(text, lastAssistantRef.current)) {
              got = true;
              setTimeout(() => listenRef.current({ quiet: true }), 200);
              return;
            }
            got = true;
            silenceRef.current = 0;
            setLastHeard(text);
            processUserTextRef.current(text);
          }
        },
        onError: (m, kind) => {
          if (id !== listenIdRef.current) return;
          errKind = kind != null ? kind : "other";
          errMsg = m;
        },
        onEnd: () => {
          hearingRef.current = "";
          if (id !== listenIdRef.current) return;
          recRef.current = null;
          setInterim("");
          setOrb((x) => x === "listening" ? "idle" : x);
          if (got || errKind === "aborted") return;
          handleNoInput(errKind || "silence", errMsg);
        }
      });
    }, [handleNoInput, say, setSession, stopRecognition]);
    listenRef.current = listen;
    const standbyRef = (0, import_react.useRef)(() => {
    });
    const standbyLoop = (0, import_react.useCallback)(() => {
      if (sessionRef.current !== "standby" || document.hidden) return;
      if (!recognitionSupported()) {
        setSession("sleep");
        return;
      }
      stopRecognition();
      const id = ++listenIdRef.current;
      let woke = false;
      let errKind = "";
      setOrb("idle");
      setStatusMsg(`En espera. Di \xAB${ASSISTANT}\xBB para despertarme.`);
      recRef.current = startListening({
        lang: settingsRef.current.lang,
        continuous: false,
        onResult: (heard, isFinal, alts) => {
          if (id !== listenIdRef.current || !isFinal || woke) return;
          const all = [heard, ...alts != null ? alts : []];
          const hit = all.map((a) => stripWake(fixHeard(a))).find((w2) => w2.woke);
          if (!hit) return;
          woke = true;
          silenceRef.current = 0;
          setSession("active");
          playSound("confirm", settingsRef.current);
          buzzKind.confirm(settingsRef.current);
          if (hit.rest) {
            setLastHeard(hit.rest);
            processUserTextRef.current(hit.rest);
          } else say("Dime, te escucho.");
        },
        onError: (_m, kind) => {
          if (id === listenIdRef.current) errKind = kind != null ? kind : "other";
        },
        onEnd: () => {
          if (id !== listenIdRef.current || woke) return;
          recRef.current = null;
          if (errKind === "denied") {
            setTapText("Toca la pantalla para permitir el micr\xF3fono.");
            setSession("needTap");
            return;
          }
          setTimeout(() => standbyRef.current(), errKind === "network" ? 8e3 : errKind === "other" ? 1500 : 250);
        }
      });
    }, [say, setSession, stopRecognition]);
    standbyRef.current = () => {
      if (sessionRef.current === "sleep" || sessionRef.current === "boot") return;
      if (sessionRef.current !== "standby") setSession("standby");
      standbyLoop();
    };
    const go = (0, import_react.useCallback)((v, text, o) => {
      stopAll();
      confirmRef.current = null;
      viewRef.current = v;
      setView(v);
      const s = settingsRef.current;
      playSound("open", s);
      buzzKind.confirm(s);
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(() => say(text != null ? text : viewPrompt(v, promptCtx()), o), 180);
    }, [promptCtx, say, stopAll]);
    const welcome = (0, import_react.useCallback)(() => {
      const first = !localStorage.getItem("te-intro");
      say(menuPrompt({ first, name: dataRef.current.userName || void 0, mode: settingsRef.current.mode }), {
        detectBlock: true,
        onStart: () => {
          welcomedRef.current = true;
          try {
            localStorage.setItem("te-intro", "1");
          } catch (e) {
          }
        }
      });
    }, [say]);
    const callNumber = (0, import_react.useCallback)((name, phone) => {
      say(`Llamando a ${name}.`, { listen: false, onDone: () => {
        window.location.href = `tel:${phone.replace(/[^\d+]/g, "")}`;
      } });
    }, [say]);
    const sos = (0, import_react.useCallback)(() => {
      const c = dataRef.current.contacts[0];
      setOrb("alert");
      buzzKind.obstacle(settingsRef.current);
      if (c) ask(`Estoy contigo. \xBFQuieres que llame a ${c.name}, tu contacto de emergencia? Responde s\xED o no.`, () => callNumber(c.name, c.phone), () => say("De acuerdo, no llamo. Estoy aqu\xED contigo. Respira con calma. \xBFQu\xE9 necesitas?"));
      else say("Estoy contigo. Todav\xEDa no tienes un contacto de emergencia guardado. Para a\xF1adirlo, di men\xFA, luego cuatro, y despu\xE9s agregar contacto de emergencia.", { alert: true });
    }, [ask, callNumber, say]);
    const processUserText = (0, import_react.useCallback)(async (rawText) => {
      var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k;
      const capturing = Boolean((_b = (_a = viewVoiceRef.current) == null ? void 0 : _a.capture) == null ? void 0 : _b.call(_a));
      let text = rawText.trim();
      if (!capturing) {
        const w2 = stripWake(fixHeard(text));
        if (w2.woke && !w2.rest) {
          say("Dime.");
          return;
        }
        text = w2.rest || text;
      }
      const t = norm(text);
      const s = settingsRef.current;
      if (!t) {
        listenRef.current({ quiet: true });
        return;
      }
      const cur = viewRef.current;
      const stopWords = capturing ? /^(detente|silencio|callate|basta)$/ : /^(detente|silencio|callate|calla|basta|stop|para|parate|para ya|espera|espera un momento|deja de hablar|para de hablar)$|^(detente|silencio|callate|basta)\b/;
      if (stopWords.test(t)) {
        stopSpeaking();
        confirmRef.current = null;
        (_d = (_c = viewVoiceRef.current) == null ? void 0 : _c.stop) == null ? void 0 : _d.call(_c);
        say("De acuerdo. Te escucho.");
        return;
      }
      if (confirmRef.current) {
        const c = confirmRef.current;
        if (isYes(t)) {
          confirmRef.current = null;
          playSound("confirm", s);
          buzzKind.confirm(s);
          c.onYes();
          return;
        }
        if (isNo(t)) {
          confirmRef.current = null;
          playSound("back", s);
          ((_e = c.onNo) != null ? _e : (() => say("Entendido, no lo hago. \xBFQu\xE9 quieres hacer ahora?")))();
          return;
        }
        if (!/\b(menu|repite|opciones)\b/.test(t)) {
          say(`Necesito que respondas s\xED o no. ${c.question}`);
          return;
        }
        confirmRef.current = null;
      }
      if (capturing && viewVoiceRef.current) {
        await viewVoiceRef.current.handle(text, t);
        return;
      }
      if (/\b(repite|repitelo|repetir|otra vez|no entendi|que dijiste|como dijiste)\b/.test(t) && lastAssistantRef.current) {
        say(lastAssistantRef.current);
        return;
      }
      if (/\bmenu\b|^(inicio|volver|atras|regresar|volver atras|ir al inicio|pantalla principal)$/.test(t)) {
        go("home", viewPrompt("home", promptCtx()));
        return;
      }
      if (/\b(opciones|que puedo hacer|que puedo decir|que hago|ayuda|instrucciones|comandos)\b/.test(t)) {
        say(viewPrompt(cur, __spreadProps(__spreadValues({}, promptCtx()), { mode: "guiado" })));
        return;
      }
      if (/\b(apaga|desactiva|cierra)\b.*\bmicrofono\b|deja de escuchar del todo|no me escuches nada/.test(t)) {
        say("Apago el micr\xF3fono. Para volver a hablar conmigo, toca la pantalla en cualquier lugar.", { listen: false });
        setSession("sleep");
        return;
      }
      if (/\b(duermete|descansa|deja de escuchar|no me escuches|modo reposo|reposo|en espera|modo espera|pausa la escucha|apagate|hasta luego sam)\b/.test(t) && !capturing) {
        (_g = (_f = viewVoiceRef.current) == null ? void 0 : _f.stop) == null ? void 0 : _g.call(_f);
        say(`Me quedo en espera. Cuando me necesites, solo di: ${ASSISTANT}.`, { listen: false, onDone: () => standbyRef.current() });
        return;
      }
      if (/\b(emergencia|auxilio|socorro|sos)\b/.test(t) && !/\bcontacto/.test(t)) {
        sos();
        return;
      }
      if (/\b(cierra|cerrar|salir de)\b.*\b(app|aplicacion)\b/.test(t)) {
        const app = navigator.app;
        say("Hasta pronto. Cu\xEDdate mucho.", { listen: false, onDone: () => {
          var _a2;
          return (_a2 = app == null ? void 0 : app.exitApp) == null ? void 0 : _a2.call(app);
        } });
        if (!(app == null ? void 0 : app.exitApp)) setSession("sleep");
        return;
      }
      if (/\b(donde estoy|en que pantalla|que pantalla)\b/.test(t) && !["navigate", "home-space"].includes(cur)) {
        say(`Est\xE1s en ${VIEW_NAMES[cur]}. Di opciones para saber qu\xE9 puedes hacer aqu\xED, o men\xFA para volver.`);
        return;
      }
      const adjust = (patch, msg) => {
        updateSettings(patch, msg);
        playSound("confirm", s);
        buzzKind.confirm(s);
        setTimeout(() => say(msg), 60);
      };
      if (/mas despacio|habla despacio|mas lento|habla lento/.test(t)) return adjust({ rate: Math.max(0.6, +(s.rate - 0.15).toFixed(2)) }, "Claro, hablo m\xE1s despacio desde ahora. \xBFMejor as\xED?");
      if (/mas rapido|habla rapido|mas deprisa/.test(t)) return adjust({ rate: Math.min(1.6, +(s.rate + 0.15).toFixed(2)) }, "Perfecto, un poco m\xE1s r\xE1pido. \xBFSe me entiende bien?");
      if (/\b(sube|subir|aumenta)\b.*\bvolumen\b|mas fuerte|mas alto/.test(t)) return adjust({ volume: Math.min(1, +(s.volume + 0.2).toFixed(2)) }, s.volume >= 1 ? "Ya estoy al volumen m\xE1ximo de la app. Puedes subir el volumen del tel\xE9fono con sus botones." : "He subido mi volumen.");
      if (/\b(baja|bajar|reduce)\b.*\bvolumen\b|mas bajo|mas suave/.test(t)) return adjust({ volume: Math.max(0.2, +(s.volume - 0.2).toFixed(2)) }, "He bajado mi volumen.");
      if (/voz femenina|voz de mujer/.test(t)) return adjust({ voiceGender: "femenina" }, "Ahora uso voz femenina, si el tel\xE9fono la tiene. \xBFTe gusta as\xED?");
      if (/voz masculina|voz de hombre/.test(t)) return adjust({ voiceGender: "masculina" }, "Ahora uso voz masculina, si el tel\xE9fono la tiene. \xBFTe gusta as\xED?");
      if (/letra mas grande|texto mas grande|aumenta.*(texto|letra)/.test(t)) return adjust({ textSize: Math.min(4, s.textSize + 1) }, "He aumentado el tama\xF1o del texto en la pantalla.");
      if (/letra mas pequena|texto mas pequeno/.test(t)) return adjust({ textSize: Math.max(1, s.textSize - 1) }, "He reducido el tama\xF1o del texto.");
      if (/alto contraste oscuro|modo oscuro/.test(t)) return adjust({ contrast: "hc-oscuro" }, "Alto contraste oscuro activado.");
      if (/alto contraste/.test(t)) return adjust({ contrast: "hc-claro" }, "Alto contraste claro activado.");
      if (/contraste normal/.test(t)) return adjust({ contrast: "normal" }, "Contraste normal activado.");
      if (/modo experto/.test(t)) return adjust({ mode: "experto" }, "Modo experto activado: instrucciones breves.");
      if (/modo independiente/.test(t)) return adjust({ mode: "independiente" }, "Modo independiente activado: menos explicaciones.");
      if (/modo guiado/.test(t)) return adjust({ mode: "guiado" }, "Modo guiado activado: te explicar\xE9 cada paso con calma.");
      if (/(apaga|quita|desactiva|sin).*(sonido|tono)/.test(t)) return adjust({ soundOn: false }, "Sonidos desactivados. Ojo: tampoco oir\xE1s el tono que indica cu\xE1ndo hablar. Mi voz sigue activa.");
      if (/(activa|enciende|pon).*(sonido|tono)/.test(t)) return adjust({ soundOn: true }, "Sonidos activados.");
      if (/(apaga|quita|desactiva|sin).*vibraci/.test(t)) return adjust({ vibration: false }, "Vibraci\xF3n desactivada.");
      if (/(activa|enciende|pon).*vibraci/.test(t)) return adjust({ vibration: true }, "Vibraci\xF3n activada.");
      const n = parseNumber(text);
      if (!(cur === "learn" && n && n <= LEARNING.length)) {
        const item = n ? MENU.find((m) => m.n === n) : void 0;
        if (item) {
          go(item.view);
          return;
        }
        if (n && (cur === "home" || cur === "help")) {
          say(`No tengo la opci\xF3n ${n}. Di un n\xFAmero del uno al diez.`);
          return;
        }
      }
      if (viewVoiceRef.current) {
        const handled = await viewVoiceRef.current.handle(text, t);
        if (handled) return;
      }
      setOrb("thinking");
      playSound("think", s);
      setChats((c) => [...c, { role: "user", text, time: nowTime() }]);
      void apiPost({ action: "addChat", role: "user", content: text });
      const ctxRooms = rooms.map((r) => ({ name: r.name, roomType: r.roomType, landmarks: r.landmarks, furniture: r.furniture, isEntry: r.isEntry }));
      let reply = brainReply(text, { rooms: ctxRooms, connections: conns, currentRoom, userName: userName || void 0, mode: s.mode, historyCount: history.length });
      if (!((_h = reply.action) == null ? void 0 : _h.view)) {
        try {
          const controller = new AbortController();
          const to = setTimeout(() => controller.abort(), 6e3);
          const res = await fetch("/api/chat", {
            method: "POST",
            signal: controller.signal,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              messages: [...chats.slice(-8).map((m) => ({ role: m.role, content: m.text })), { role: "user", content: text }],
              context: `La persona es ciega y usa la app solo con la voz. Est\xE1 en ${currentRoom}. Habitaciones: ${ctxRooms.map((r) => r.name).join(", ")}. Modo: ${s.mode}. Responde breve y termina con una pregunta.`
            })
          });
          clearTimeout(to);
          const j = await res.json();
          if (j.mode === "ai" && j.text) reply = __spreadProps(__spreadValues({}, reply), { text: j.text });
        } catch (e) {
        }
      }
      setChats((c) => [...c, { role: "assistant", text: reply.text, time: nowTime() }]);
      void apiPost({ action: "addChat", role: "assistant", content: reply.text });
      if ((_i = reply.action) == null ? void 0 : _i.cmd) pendingViewCmd = reply.action.cmd;
      if (((_j = reply.action) == null ? void 0 : _j.view) && reply.action.view !== cur) {
        go(reply.action.view, reply.text, reply.action.cmd ? { listen: false } : void 0);
        return;
      }
      if (((_k = reply.action) == null ? void 0 : _k.cmd) && viewVoiceRef.current) {
        const cmd = pendingViewCmd;
        pendingViewCmd = null;
        await viewVoiceRef.current.handle(cmd, cmd);
        return;
      }
      say(reply.text, { alert: reply.mood === "alert" });
    }, [apiPost, chats, conns, currentRoom, go, history.length, promptCtx, rooms, say, setSession, sos, updateSettings, userName]);
    processUserTextRef.current = (txt) => {
      void processUserText(txt);
    };
    (0, import_react.useEffect)(() => {
      var _a;
      (_a = chatEndRef.current) == null ? void 0 : _a.scrollIntoView({ behavior: "smooth", block: "end" });
    }, [chats, interim]);
    (0, import_react.useEffect)(() => {
      let cancelled = false;
      void (async () => {
        var _a, _b;
        let savedOwner = localStorage.getItem("te-owner");
        if (!savedOwner) {
          savedOwner = `guest-${Math.random().toString(36).slice(2, 8)}`;
          localStorage.setItem("te-owner", savedOwner);
        }
        const savedName = localStorage.getItem("te-name") || "";
        setOwnerKey(savedOwner);
        setUserName(savedName);
        dataRef.current = __spreadProps(__spreadValues({}, dataRef.current), { userName: savedName });
        const j = await loadData(savedOwner);
        const hasRooms = j ? ((_a = j.rooms) != null ? _a : []).length > 0 : ((_b = JSON.parse(localStorage.getItem("te-data") || "{}").rooms) == null ? void 0 : _b.length) > 0;
        if (!hasRooms && !localStorage.getItem("te-seeded")) {
          localStorage.setItem("te-seeded", "1");
          const created = [];
          if (j) {
            for (const r of SEED_ROOMS) {
              try {
                const res = await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(__spreadValues({ action: "addRoom", ownerKey: savedOwner }, r)) });
                const jj = await res.json();
                if (jj.room) created.push(jj.room);
              } catch (e) {
              }
            }
            for (const [a, b] of SEED_CONNS) {
              try {
                await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "addConnection", ownerKey: savedOwner, fromRoom: a, toRoom: b }) });
              } catch (e) {
              }
            }
          }
          if (created.length) {
            setRooms(created);
            setCurrentRoom(created[0].name);
          } else {
            setRooms(SEED_ROOMS.map((r, i) => __spreadProps(__spreadValues({}, r), { id: -(i + 1) })));
            setConns(SEED_CONNS.map(([fromRoom, toRoom], i) => ({ id: -(i + 1), fromRoom, toRoom })));
          }
        }
        await whenDeviceReady();
        await voicesReady();
        if (cancelled) return;
        setSession("active");
        setTimeout(() => welcome(), 250);
      })();
      return () => {
        cancelled = true;
      };
    }, []);
    (0, import_react.useEffect)(() => {
      const onVis = () => {
        if (document.hidden) {
          sayIdRef.current++;
          stopSpeaking();
          stopRecognition();
          setOrb("idle");
          return;
        }
        if (sessionRef.current === "standby") {
          setTimeout(() => standbyRef.current(), 400);
          return;
        }
        if (sessionRef.current === "active") {
          silenceRef.current = 0;
          setTimeout(() => say(`Aqu\xED estoy. Est\xE1s en ${VIEW_NAMES[viewRef.current]}. \xBFQu\xE9 quieres hacer? Di opciones si necesitas ayuda.`), 500);
        }
      };
      document.addEventListener("visibilitychange", onVis);
      return () => document.removeEventListener("visibilitychange", onVis);
    }, [say, stopRecognition]);
    const onTapAnywhere = () => {
      const act = tapActionRef.current;
      tapActionRef.current = null;
      setTapText("");
      silenceRef.current = 0;
      setSession("active");
      playSound("confirm", settingsRef.current);
      if (act) {
        act();
        return;
      }
      if (!welcomedRef.current) {
        welcome();
        return;
      }
      say(`Aqu\xED estoy. Est\xE1s en ${VIEW_NAMES[viewRef.current]}. \xBFQu\xE9 quieres hacer? Di opciones si necesitas ayuda.`);
    };
    const onOrb = () => {
      if (orb === "speaking") {
        sayIdRef.current++;
        stopSpeaking();
        setOrb("idle");
        setSession("active");
        listen();
      } else if (orb === "listening") {
        stopAll();
        setStatusMsg("Escucha en pausa. Toca el orbe para hablar.");
      } else {
        silenceRef.current = 0;
        setSession("active");
        listen();
      }
    };
    (0, import_react.useEffect)(() => {
      const onDown = (e) => {
        var _a, _b;
        const el = (_b = (_a = e.target) == null ? void 0 : _a.closest) == null ? void 0 : _b.call(_a, "button, .chip, label.tap");
        if (!el || el.classList.contains("orb-core") || el.classList.contains("no-press") || el.disabled) return;
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        el.style.setProperty("--mx", `${x / r.width * 100}%`);
        el.style.setProperty("--my", `${y / r.height * 100}%`);
        if (el.classList.contains("tilt")) {
          el.style.setProperty("--ry", `${(x / r.width - 0.5) * 12}deg`);
          el.style.setProperty("--rx", `${(0.5 - y / r.height) * 12}deg`);
        }
        if (motionOff()) return;
        const host = document.createElement("span");
        host.className = "fx-ripple";
        host.setAttribute("aria-hidden", "true");
        const dot2 = document.createElement("i");
        const d = Math.max(r.width, r.height) * 2.2;
        dot2.style.setProperty("--d", `${d}px`);
        dot2.style.setProperty("--x", `${x}px`);
        dot2.style.setProperty("--y", `${y}px`);
        host.appendChild(dot2);
        el.appendChild(host);
        window.setTimeout(() => host.remove(), 650);
      };
      document.addEventListener("pointerdown", onDown, { passive: true });
      return () => document.removeEventListener("pointerdown", onDown);
    }, []);
    const particles = (0, import_react.useMemo)(() => Array.from({ length: 16 }, (_, i) => ({
      left: `${i * 61 % 100}%`,
      size: 4 + i * 37 % 10,
      dur: 18 + i * 13 % 22,
      delay: -(i * 3.7)
    })), []);
    const contrastClass = settings.contrast === "hc-claro" ? "hc-light" : settings.contrast === "hc-oscuro" ? "hc-dark" : "";
    const fsClass = `fs-${settings.textSize}`;
    const viewProps = { settings, say, stopAll, kit };
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `${contrastClass} ${fsClass} ${settings.reduceMotion ? "reduce-motion" : ""} min-h-screen relative`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href: "#contenido", className: "skip-link", children: "Saltar al contenido principal" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "te-bg", "aria-hidden": true, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "aurora a1" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "aurora a2" }),
        particles.map((p, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "particle", style: { left: p.left, bottom: "-20px", width: p.size, height: p.size, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` } }, i))
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "relative z-10 mx-auto max-w-[560px] min-h-screen flex flex-col px-4 pb-28 pt-4 sm:max-w-[640px]", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", { id: "contenido", tabIndex: -1, className: "flex-1 flex flex-col outline-none", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          AppHeader,
          {
            userName,
            clock,
            orb,
            settings,
            onSettings: () => go("settings"),
            onHome: () => go("home"),
            onStop: stopAll,
            dbOnline,
            onSOS: sos
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "view-stage flex-1 flex flex-col", children: [
          view === "home" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            HomeDashboard,
            {
              userName,
              clock,
              orb,
              interim,
              lastHeard,
              statusMsg,
              settings,
              onOrb,
              onGo: (v) => go(v),
              currentRoom,
              recognitionOk: recognitionSupported(),
              speechOk: speechSupported()
            }
          ),
          view === "auth" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            AuthView,
            {
              settings,
              say,
              stopAll,
              onDone: async (name, owner) => {
                setUserName(name);
                setOwnerKey(owner);
                localStorage.setItem("te-owner", owner);
                localStorage.setItem("te-name", name);
                await loadData(owner);
                playSound("success", settings);
                buzzKind.success(settings);
                go("home", `Listo, ${name.split(" ")[0]}. ${viewPrompt("home", promptCtx())}`);
              },
              onGuest: () => go("home"),
              onBack: () => go("home")
            }
          ),
          view === "chat" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            ChatView,
            {
              chats,
              interim,
              orb,
              settings,
              onListen: () => {
                silenceRef.current = 0;
                listen();
              },
              onStop: stopAll,
              onSend: (t) => void processUserText(t),
              onSuggest: (t) => void processUserText(t),
              onQuick: (v) => go(v),
              chatEndRef,
              statusMsg
            }
          ),
          view === "read" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReadView, __spreadProps(__spreadValues({}, viewProps), { apiPost })),
          view === "objects" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ObjectsView, __spreadProps(__spreadValues({}, viewProps), { apiPost })),
          view === "colors" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ColorsView, __spreadProps(__spreadValues({}, viewProps), { apiPost })),
          view === "home-space" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            HomeSpaceView,
            __spreadProps(__spreadValues({}, viewProps), {
              rooms,
              conns,
              currentRoom,
              setCurrentRoom,
              apiPost,
              setRooms,
              setConns,
              contacts,
              setContacts,
              callNumber
            })
          ),
          view === "navigate" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            NavigateView,
            __spreadProps(__spreadValues({}, viewProps), {
              apiPost,
              dests,
              setDests,
              contacts,
              rooms,
              homeCoords: JSON.parse(localStorage.getItem("te-home-coords") || "null"),
              onSaveHomeCoords: (c) => localStorage.setItem("te-home-coords", JSON.stringify(c))
            })
          ),
          view === "messages" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessagesView, __spreadProps(__spreadValues({}, viewProps), { interim, apiPost, contacts })),
          view === "learn" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LearnView, __spreadValues({}, viewProps)),
          view === "history" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            HistoryView,
            __spreadProps(__spreadValues({
              history,
              setHistory
            }, viewProps), {
              apiPost,
              onClearChats: async () => {
                setChats([]);
                await apiPost({ action: "clearChats" });
              }
            })
          ),
          view === "settings" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            SettingsView,
            __spreadProps(__spreadValues({}, viewProps), {
              updateSettings,
              onBack: () => go("home"),
              onAccount: () => go("auth"),
              hasSession: Boolean(userName),
              contacts,
              setContacts,
              apiPost,
              listen: () => {
                silenceRef.current = 0;
                listen();
              }
            })
          ),
          view === "help" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HelpView, { settings, onGo: (v) => go(v) })
        ] }, view)
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", { "aria-label": "Navegaci\xF3n principal", className: "fixed bottom-0 inset-x-0 z-40", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto max-w-[560px] px-3 pb-3", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-2 relative grid grid-cols-6 shadow-2xl", role: "list", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nav-pill", "aria-hidden": true, style: { width: "calc((100% - 16px) / 6)", transform: `translateX(${Math.max(0, NAV_ITEMS.findIndex(([v]) => v === view)) * 100}%)`, opacity: NAV_ITEMS.some(([v]) => v === view) ? 1 : 0 } }),
        NAV_ITEMS.map(([v, icon, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            onClick: () => go(v),
            "aria-label": `Ir a ${label}`,
            "aria-current": view === v ? "page" : void 0,
            className: `nav-item tap relative z-[1] flex flex-col items-center justify-center px-1 rounded-2xl min-w-0 ${view === v ? "text-white" : "text-[#49336D]"}`,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nav-ico text-xl leading-none", "aria-hidden": true, children: icon }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-[11px] font-extrabold mt-0.5 whitespace-nowrap", children: label })
            ]
          },
          v
        ))
      ] }) }) }),
      (session === "needTap" || session === "sleep" || session === "boot" || session === "standby") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          onClick: session === "boot" ? void 0 : onTapAnywhere,
          className: "no-press fade-in fixed inset-0 z-[100] w-full h-full flex flex-col items-center justify-center text-center px-8 bg-[#2b1d44]/90 backdrop-blur-sm text-white",
          "aria-label": session === "boot" ? "Preparando la voz" : session === "standby" ? `En espera. Di ${ASSISTANT} para despertarme, o toca la pantalla` : session === "sleep" ? `Micr\xF3fono apagado. Toca en cualquier lugar para volver a hablar con ${ASSISTANT}` : tapText || "Toca en cualquier lugar para empezar",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "logo-breathe pop-in", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { size: 110, light: true }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-5xl font-black mt-5 tracking-wide", children: ASSISTANT }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-sm font-extrabold mt-1 tracking-[.3em] text-[#DCCCF5]", children: "TE ESCUCHO" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xl font-bold mt-4 text-[#BCE9E4] max-w-sm leading-snug", children: session === "boot" ? "Preparando la voz\u2026" : session === "standby" ? `En espera. Di \xAB${ASSISTANT}\xBB y vuelvo.` : session === "sleep" ? "Micr\xF3fono apagado. Toca en cualquier lugar para volver a hablar conmigo." : tapText || "Toca en cualquier lugar para empezar." }),
            session === "standby" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "standby-ripple mt-8 text-6xl", "aria-hidden": true, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "logo-breathe", children: "\u{1F399}\uFE0F" })
            ] }),
            (session === "sleep" || session === "needTap") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "standby-ripple mt-8 text-6xl", "aria-hidden": true, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "animate-pulse", children: "\u{1F446}" })
            ] })
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "view-wipe", "aria-hidden": true }, `wipe-${view}`),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FxToast, { view })
    ] });
  }
  var NAV_ITEMS = [
    ["home", "\u2302", "Inicio"],
    ["chat", "\u{1F4AC}", "Conversar"],
    ["read", "\u{1F4C4}", "Leer"],
    ["home-space", "\u{1F3E0}", "Mi casa"],
    ["navigate", "\u{1F9ED}", "Calle"],
    ["settings", "\u2699\uFE0F", "Ajustes"]
  ];
  function FxToast({ view }) {
    const [k, setK] = (0, import_react.useState)(0);
    const viewRef = (0, import_react.useRef)(view);
    viewRef.current = view;
    (0, import_react.useEffect)(() => {
      let timer = 0;
      const on = (e) => {
        if (e.detail !== "success" || viewRef.current === "objects") return;
        setK((n) => n + 1);
        window.clearTimeout(timer);
        timer = window.setTimeout(() => setK(0), 1900);
      };
      window.addEventListener("te-sonido", on);
      return () => {
        window.removeEventListener("te-sonido", on);
        window.clearTimeout(timer);
      };
    }, []);
    if (!k) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "fx-toast", "aria-hidden": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "chk", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "18", height: "18", viewBox: "0 0 24 24", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M5 12.5l4.5 4.5L19 7.5", fill: "none", stroke: "#fff", strokeWidth: "3.2", strokeLinecap: "round", strokeLinejoin: "round" }) }) }),
      "\xA1Listo!"
    ] }, k);
  }
  function SamMini({ state }) {
    const ref = (0, import_react.useRef)(null);
    (0, import_react.useEffect)(() => {
      const burst = () => {
        if (ref.current) samBurst(ref.current, 22);
      };
      const onSound = (e) => {
        if (e.detail === "success") burst();
      };
      window.addEventListener("te-sam-reaccion", burst);
      window.addEventListener("te-sonido", onSound);
      return () => {
        window.removeEventListener("te-sam-reaccion", burst);
        window.removeEventListener("te-sonido", onSound);
      };
    }, []);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { ref, className: `sam-mini m-${state}`, "aria-hidden": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("s", {}),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {})
    ] });
  }
  function AppHeader({ userName, clock, orb, settings, onSettings, onHome, onStop, dbOnline, onSOS }) {
    const stateLabel = { idle: "En reposo, escuch\xE1ndote cuando quieras", listening: "Escuchando\u2026", thinking: "Pensando\u2026", speaking: "Hablando", alert: "Alerta" }[orb];
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "glass rounded-[24px] px-4 py-3 mb-4 flex items-center gap-3 card-in", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", onClick: onHome, className: "flex items-center gap-2 min-h-[52px]", "aria-label": "TE ESCUCHO, ir al inicio", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { size: 44 }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "text-left leading-tight", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "block font-black tracking-wide text-[#49336D] text-lg", children: "TE ESCUCHO" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "block text-xs font-bold text-[#7655A6]", children: [
            "con ",
            ASSISTANT
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ml-auto flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "hidden sm:block text-right leading-tight mr-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "block font-extrabold text-[#49336D]", children: userName ? `Hola, ${userName.split(" ")[0]}` : "Hola" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "block text-xs text-[#7655A6] font-bold", children: [
            clock,
            " \xB7 ",
            stateLabel
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SamMini, { state: orb }),
        orb === "speaking" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: onStop, className: "chip tap px-3 bg-[#49336D] text-white text-sm", "aria-label": "Detener la voz del asistente", children: "\u23F9 Detener" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: onSOS, className: "chip tap px-3 bg-[#FDF0E2] text-[#8A4B12] border-2 border-[#F2C894] text-sm", "aria-label": "Ayuda r\xE1pida de emergencia", children: "\u{1F198} Ayuda" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: onSettings, className: "tap w-[52px] grid place-items-center rounded-2xl bg-[#EDE4F8] text-[#49336D] text-xl", "aria-label": "Abrir ajustes y accesibilidad", children: "\u2699\uFE0F" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "sr-only", children: [
          "Estado del asistente: ",
          stateLabel,
          ". Base de datos: ",
          dbOnline === null ? "comprobando" : dbOnline ? "conectada" : "sin conexi\xF3n, guardando en este dispositivo",
          ". ",
          settings.mode === "guiado" ? "Modo guiado" : settings.mode === "experto" ? "Modo experto" : "Modo independiente",
          "."
        ] })
      ] })
    ] });
  }
  var EQ_BARS = Array.from({ length: 28 }, (_, k) => k);
  function Orb({ state, level, onClick, size = 190 }) {
    const wrapRef = (0, import_react.useRef)(null);
    const auraRef = (0, import_react.useRef)(null);
    const eqRef = (0, import_react.useRef)(null);
    useSamReactions(wrapRef, auraRef, size, eqRef);
    const scale = state === "listening" ? 1 + level * 0.22 : state === "speaking" ? 1.06 : 1;
    const label = state === "listening" ? "Te escucho. Pulsa para detener la escucha" : state === "speaking" ? "Estoy hablando. Pulsa para interrumpirme" : state === "thinking" ? "Estoy pensando tu respuesta" : `Hablar con ${ASSISTANT}. Pulsa y h\xE1blame`;
    const coreState = state === "idle" ? "orb-idle" : state === "thinking" ? "orb-thinking" : state === "alert" ? "orb-alert" : state === "listening" ? "orb-listening" : "orb-speaking";
    const eqR = size / 2 + 20;
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { ref: wrapRef, className: `orb-wrap orb-s-${state}`, style: { width: size + 90, height: size + 90 }, "aria-hidden": false, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { ref: auraRef, className: "orb-aura", style: { width: size + 80, height: size + 80 }, "aria-hidden": true }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "orb-float absolute inset-0 grid place-items-center", children: [
        [0, 1, 2].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "span",
          {
            className: `orb-ring ${state === "listening" || state === "speaking" ? "ring-pulse" : ""}`,
            style: { width: size, height: size, animationDelay: `${i * 0.55}s`, opacity: state === "idle" ? 0.25 : void 0 }
          },
          i
        )),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { ref: eqRef, className: "orb-eq", style: { width: eqR * 2, height: eqR * 2 }, "aria-hidden": true, children: EQ_BARS.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { style: { transform: `rotate(${k * (360 / EQ_BARS.length)}deg) translateY(${-eqR}px)` }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { style: { animationDelay: `${-(k * 7 % 10) / 10}s`, animationDuration: `${0.7 + k * 3 % 5 / 10}s` } }) }, k)) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ring3d r1", style: { width: size + 58, height: size + 58 }, "aria-hidden": true, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ring3d r2", style: { width: size + 30, height: size + 30 }, "aria-hidden": true, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "orb-orbit", style: { width: size + 24, height: size + 24, inset: "auto" }, "aria-hidden": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {})
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            onClick,
            "aria-label": label,
            className: `orb-core ${coreState}`,
            style: { width: size, height: size, transform: `scale(${scale})` },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "orb-shade", "aria-hidden": true }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "orb-shine", "aria-hidden": true }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "orb-glint", "aria-hidden": true }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "orb-reflect", "aria-hidden": true }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "relative flex flex-col items-center justify-center gap-1 px-4", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-5xl", "aria-hidden": true, children: "\u{1F399}\uFE0F" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-black text-lg leading-tight drop-shadow", children: state === "listening" ? "Te escucho\u2026" : state === "speaking" ? "Hablando" : state === "thinking" ? "Pensando\u2026" : state === "alert" ? "Atenci\xF3n" : "H\xE1blame" }),
                state === "listening" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "flex items-end gap-1 h-6", "aria-hidden": true, children: [0.5, 0.9, 0.65, 1, 0.7].map((d, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "eq-bar", style: { height: `${10 + level * 22 * d + 6}px`, animationDelay: `${i * 0.12}s` } }, i)) }),
                state === "speaking" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "flex items-end gap-1 h-6", "aria-hidden": true, children: [0.7, 1, 0.55, 0.9, 0.6].map((d, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "eq-speak", style: { height: `${Math.round(24 * d)}px`, animationDelay: `${i * 0.14}s` } }, i)) })
              ] })
            ]
          }
        )
      ] })
    ] });
  }
  function AuthView({ onDone, onGuest, onBack, settings, say, stopAll }) {
    const [tab, setTab] = (0, import_react.useState)("register");
    const [name, setName] = (0, import_react.useState)("");
    const [email, setEmail] = (0, import_react.useState)("");
    const [password, setPassword] = (0, import_react.useState)("");
    const [msg, setMsg] = (0, import_react.useState)("");
    const [busy, setBusy] = (0, import_react.useState)(false);
    const [dictateFor, setDictateFor] = (0, import_react.useState)("");
    const dictate = (field2) => {
      setDictateFor(field2);
      if (!recognitionSupported()) {
        setMsg("El dictado por voz no est\xE1 disponible en este navegador. Escribe el campo o usa la app de Android. Tambi\xE9n puedes continuar como invitado.");
        return;
      }
      stopAll();
      startListening({
        lang: settings.lang,
        continuous: false,
        onResult: (t, isFinal) => {
          if (!isFinal) return;
          const v = field2 === "email" ? t.toLowerCase().replace(/\s+/g, "").replace("arroba", "@").replace("punto", ".") : t;
          if (field2 === "name") setName(v);
          if (field2 === "email") setEmail(v);
          if (field2 === "password") setPassword(v);
          setDictateFor("");
          setMsg(`Escuch\xE9: ${v}. Rev\xEDsalo antes de continuar.`);
          say(`He rellenado el campo con: ${v}. Rev\xEDsalo por favor.`);
        },
        onEnd: () => setDictateFor(""),
        onError: (m) => {
          setMsg(m);
          setDictateFor("");
        }
      });
    };
    const submit = async (e) => {
      e.preventDefault();
      setBusy(true);
      setMsg("");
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
      } catch (e2) {
        if (tab === "register" && name && email.includes("@")) {
          const owner = `local-${email.replace(/[^a-z0-9]/gi, "").slice(0, 18)}`;
          localStorage.setItem("te-owner", owner);
          localStorage.setItem(`te-local-${owner}`, JSON.stringify({ name, email, password }));
          setMsg("Sin conexi\xF3n con el servidor: tu cuenta se guard\xF3 en este dispositivo.");
          onDone(name, owner);
        } else setMsg("Sin conexi\xF3n. Puedes continuar como invitado y usar todas las funciones b\xE1sicas.");
      } finally {
        setBusy(false);
      }
    };
    const field = (id, label, value, set, type = "text", autoComplete = "") => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: id, className: "block font-extrabold text-[#49336D] mb-1", children: label }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id, type, value, autoComplete, onChange: (e) => set(e.target.value), className: "field flex-1", required: tab !== "recover" || id !== "f-pass" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            onClick: () => dictate(id === "f-name" ? "name" : id === "f-email" ? "email" : "password"),
            className: "chip tap px-3 bg-[#BCE9E4] text-[#205E57] shrink-0",
            "aria-label": `Dictar ${label} con tu voz`,
            children: dictateFor === (id === "f-name" ? "name" : id === "f-email" ? "email" : "password") ? "\u{1F534} Escuchando\u2026" : "\u{1F399}\uFE0F Dictar"
          }
        )
      ] })
    ] });
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "flex-1 flex flex-col py-4", "aria-labelledby": "auth-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: onBack, className: "chip tap self-start px-4 bg-white/15 text-white border border-white/40 mb-3", "aria-label": "Volver a la pantalla de bienvenida", children: "\u2190 Volver" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[28px] p-5 sm:p-6 card-in", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-3 mb-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { size: 52 }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { id: "auth-title", className: "text-2xl font-black text-[#49336D] leading-tight", children: "Bienvenido a TE ESCUCHO" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#7655A6] font-bold text-sm", children: "Tu mundo, sin l\xEDmites" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[15px] mt-2", children: "Crear una cuenta es opcional: guarda tu mapa del hogar, tu historial y tus ajustes entre dispositivos. Tambi\xE9n puedes continuar como invitado." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex gap-2 mt-4", role: "tablist", "aria-label": "Tipo de acceso", children: [["register", "Crear cuenta"], ["login", "Iniciar sesi\xF3n"], ["recover", "Recuperar contrase\xF1a"]].map(([k, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": tab === k,
            onClick: () => {
              setTab(k);
              setMsg("");
            },
            className: `chip tap px-3 flex-1 text-sm ${tab === k ? "bg-[#49336D] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`,
            children: label
          },
          k
        )) }),
        tab === "recover" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { onSubmit: (e) => {
          e.preventDefault();
          setMsg(email.includes("@") ? `Si existe una cuenta con ${email}, recibir\xE1s las instrucciones de recuperaci\xF3n. Por seguridad no enviamos correos desde esta versi\xF3n de demostraci\xF3n: crea una nueva cuenta o contin\xFAa como invitado.` : "Escribe un correo v\xE1lido para recuperar tu contrase\xF1a.");
        }, className: "space-y-4 mt-4", children: [
          field("f-email", "Correo electr\xF3nico", email, setEmail, "email", "email"),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "submit", className: "btn-primary tap w-full py-3.5 text-lg", children: "Enviar instrucciones" })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { onSubmit: (e) => void submit(e), className: "space-y-4 mt-4", children: [
          tab === "register" && field("f-name", "Nombre completo", name, setName, "text", "name"),
          field("f-email", "Correo electr\xF3nico", email, setEmail, "email", "email"),
          field("f-pass", "Contrase\xF1a (m\xEDnimo 4 caracteres)", password, setPassword, "password", tab === "login" ? "current-password" : "new-password"),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "submit", disabled: busy, className: "btn-primary tap w-full py-3.5 text-lg disabled:opacity-60", "aria-label": tab === "register" ? "Crear mi cuenta" : "Iniciar sesi\xF3n", children: busy ? "Un momento\u2026" : tab === "register" ? "Crear cuenta" : "Iniciar sesi\xF3n" })
        ] }),
        msg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "alert", className: "mt-3 rounded-2xl bg-[#EDE4F8] border-2 border-[#DCCCF5] px-4 py-3 font-bold text-[#49336D]", children: msg }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => {
          playSound("confirm", settings);
          onGuest();
        }, className: "btn-teal tap w-full py-3.5 text-lg mt-4", "aria-label": "Continuar como invitado, sin registrarse", children: "Continuar como invitado" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm text-[#7655A6] font-semibold mt-3 text-center", children: "Como invitado puedes usar voz, lectura, objetos, colores, tu hogar, orientaci\xF3n, mensajes y aprendizaje." })
      ] })
    ] });
  }
  var MODULE_ICONS = {
    read: "\u{1F4C4}",
    objects: "\u{1F441}\uFE0F",
    colors: "\u{1F3A8}",
    "home-space": "\u{1F3E0}",
    navigate: "\u{1F9ED}",
    messages: "\u2709\uFE0F",
    learn: "\u{1F3A7}",
    history: "\u{1F558}",
    settings: "\u2699\uFE0F",
    chat: "\u{1F4AC}"
  };
  function HomeDashboard({ userName, clock, orb, interim, lastHeard, statusMsg, settings, onOrb, onGo, currentRoom, recognitionOk, speechOk }) {
    const hour = (/* @__PURE__ */ new Date()).getHours();
    const part = hour < 6 ? "Buenas noches" : hour < 12 ? "Buenos d\xEDas" : hour < 19 ? "Buenas tardes" : "Buenas noches";
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "dash-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", { id: "dash-title", className: "sr-only", children: [
        "Men\xFA principal de TE ESCUCHO, con tu asistente ",
        ASSISTANT
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass-dark border-glow rounded-[28px] px-5 pt-5 pb-4 text-center card-in", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "flare", "aria-hidden": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ambient l1" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ambient l2" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#BCE9E4] font-extrabold", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "type-in", children: [
          part,
          userName ? `, ${userName.split(" ")[0]}` : "",
          " \xB7 ",
          clock
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "sr-only", children: [
          "Est\xE1s en: ",
          currentRoom,
          " \xB7 Modo ",
          settings.mode,
          " \xB7 Solo voz"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `sam-stage st-${orb} -my-1`, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sam-cam relative w-full flex justify-center", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Orb, { state: orb, level: 0, onClick: onOrb, size: 176 }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "float-chip f1", "aria-hidden": true, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dot" }),
            "\u{1F4CD} ",
            currentRoom
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "float-chip f2", "aria-hidden": true, children: [
            "Modo ",
            settings.mode
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "float-chip f3 state", "aria-hidden": true, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dot" }),
            { idle: "Lista", listening: "Escuchando", thinking: "Pensando", speaking: "Hablando", alert: "Atenci\xF3n" }[orb]
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "float-chip f4", "aria-hidden": true, children: "\u{1F399}\uFE0F Solo voz" })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-white font-black text-xl -mt-3", children: orb === "listening" ? interim || "Te escucho\u2026 habla ahora" : orb === "speaking" ? `${ASSISTANT} est\xE1 hablando\u2026` : orb === "thinking" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          "Un momento, estoy pensando",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dots, {})
        ] }) : `Habla despu\xE9s del tono \xB7 o di \xAB${ASSISTANT}\xBB` }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold text-sm mt-1", children: "Di un n\xFAmero, \xABmen\xFA\xBB, \xABopciones\xBB, \xABrepite\xBB o \xABdetente\xBB" }),
        lastHeard && orb !== "listening" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-[#BCE9E4] text-sm mt-1 font-semibold", children: [
          "Escuch\xE9: \u201C",
          lastHeard,
          "\u201D"
        ] }),
        statusMsg && orb === "speaking" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "sam-bubble bubble-in text-white/90 text-sm mt-3 line-clamp-3", children: statusMsg }, statusMsg),
        !recognitionOk && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#FFD9C2] text-sm font-bold mt-1", children: "Este navegador no puede escuchar. Usa Google Chrome o la app de Android." }),
        !speechOk && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#FFD9C2] text-sm font-bold mt-1", children: "La voz hablada no est\xE1 disponible en este navegador." })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "text-white font-black text-lg mt-5 mb-2 px-1", children: "Opciones (di el n\xFAmero)" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "grid grid-cols-2 gap-3", children: MENU.map((m, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          onClick: () => onGo(m.view),
          "aria-label": `${m.n}. ${m.name}: ${m.desc}`,
          className: `glass tap tilt rounded-[22px] p-4 text-left card-in ${m.view === "home-space" ? "col-span-2" : ""}`,
          style: { animationDelay: `${i * 0.05}s` },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "num-badge w-9 h-9 rounded-full bg-[#49336D] text-white font-black grid place-items-center shrink-0", "aria-hidden": true, children: m.n }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ico text-2xl", "aria-hidden": true, children: MODULE_ICONS[m.view] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "block font-black text-[#49336D] mt-1 leading-tight", children: m.name }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "block text-sm font-semibold text-[#7655A6] leading-snug", children: capFirst(m.desc) })
          ]
        },
        m.view
      )) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[24px] p-4 mt-4 card-in", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-black text-[#49336D]", children: "\u{1F399}\uFE0F Siempre puedes decir" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2 mt-2", children: ["Men\xFA", "Opciones", "Repite", "Detente", "M\xE1s despacio", "Emergencia", "Du\xE9rmete"].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "chip px-3 py-1.5 bg-[#EDE4F8] text-[#49336D] text-sm", children: s }, s)) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm font-semibold text-[#7655A6] mt-2", children: "Si no respondes durante un rato, quedo en reposo; un toque en cualquier lugar me despierta." })
      ] })
    ] });
  }
  function ChatView({ chats, interim, orb, onListen, onStop, onSend, onSuggest, onQuick, chatEndRef, statusMsg }) {
    const [draft, setDraft] = (0, import_react.useState)("");
    const submit = (e) => {
      e.preventDefault();
      const t = draft.trim();
      if (!t) return;
      setDraft("");
      onSend(t);
    };
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "chat-title", className: "flex flex-col", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", { id: "chat-title", className: "text-white font-black text-2xl px-1", children: [
        "Conversar con ",
        ASSISTANT
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold px-1 mb-3", children: "Habla con naturalidad despu\xE9s del tono. Di \xABmen\xFA\xBB para volver, \xABrepite\xBB o \xABdetente\xBB cuando lo necesites." }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4 flex flex-col gap-3 min-h-[300px] max-h-[52vh] overflow-y-auto nice-scroll", role: "log", "aria-label": `Conversaci\xF3n con ${ASSISTANT}`, children: [
        chats.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "text-center py-8", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { size: 72 }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-extrabold text-[#49336D] mt-2", children: [
            "Hola, soy ",
            ASSISTANT,
            "."
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-[#7655A6] font-semibold", children: [
            "H\xE1blame despu\xE9s del tono,",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
            "o escribe tu mensaje abajo."
          ] })
        ] }),
        chats.map((m, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `max-w-[88%] rounded-[20px] px-4 py-3 ${m.role === "user" ? "self-end bg-[#49336D] text-white rounded-br-md" : "self-start bg-[#EDE4F8] text-[#35313D] rounded-bl-md border border-[#DCCCF5]"}`, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-[11px] font-black opacity-70 mb-0.5", children: [
            m.role === "user" ? "T\xDA" : ASSISTANT.toUpperCase(),
            " \xB7 ",
            m.time
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "leading-snug", children: m.text })
        ] }, i)),
        interim && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "self-end max-w-[88%] rounded-[20px] rounded-br-md px-4 py-3 bg-[#55BDB2] text-white opacity-80", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[11px] font-black mb-0.5", children: "ESCUCH\xC1NDOTE\u2026" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: interim })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: chatEndRef })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "sr-only", children: statusMsg }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2 mt-3", "aria-label": "Sugerencias para hablar", children: SUGGESTIONS.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => onSuggest(s), className: "chip tap px-3 bg-white/90 text-[#49336D] text-sm shadow", "aria-label": `Decir: ${s}`, children: s }, s)) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            onClick: orb === "listening" || orb === "speaking" ? onStop : onListen,
            className: `tap rounded-full w-[64px] h-[64px] shrink-0 grid place-items-center text-2xl text-white shadow-xl ${orb === "listening" ? "bg-[#55BDB2] animate-pulse" : orb === "speaking" ? "bg-[#7655A6]" : "bg-[#49336D]"}`,
            "aria-label": orb === "listening" ? "Detener la escucha" : orb === "speaking" ? "Interrumpir al asistente" : `Hablar con ${ASSISTANT}`,
            children: orb === "listening" || orb === "speaking" ? "\u23F9" : "\u{1F399}\uFE0F"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { onSubmit: submit, className: "flex-1 flex gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { htmlFor: "chat-input", className: "sr-only", children: [
            "Escribe tu mensaje para ",
            ASSISTANT
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "chat-input", value: draft, onChange: (e) => setDraft(e.target.value), placeholder: "Escribe o habla\u2026", className: "field flex-1 !rounded-full" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "submit", className: "btn-primary tap px-5 !rounded-full", "aria-label": "Enviar mensaje escrito", children: "Enviar" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "text-white font-black mt-4 mb-2 px-1", children: "Acciones r\xE1pidas" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2", children: [["read", "\u{1F4C4} Leer un texto"], ["objects", "\u{1F441}\uFE0F Reconocer objeto"], ["home-space", "\u{1F3E0} Ir a una habitaci\xF3n"], ["navigate", "\u{1F9ED} Orientarme"], ["learn", "\u{1F3A7} Escuchar un audiolibro"]].map(([v, l]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => onQuick(v), className: "chip tap px-4 bg-white/90 text-[#49336D] shadow", "aria-label": l, children: l }, v)) })
    ] });
  }
  function ReadView({ settings, say, stopAll, kit, apiPost }) {
    const [photo, setPhoto] = (0, import_react.useState)("");
    const [text, setText] = (0, import_react.useState)("");
    const [progress, setProgress] = (0, import_react.useState)(0);
    const [busy, setBusy] = (0, import_react.useState)(false);
    const [paragraphs, setParagraphs] = (0, import_react.useState)([]);
    const [pIdx, setPIdx] = (0, import_react.useState)(-1);
    const [paused, setPaused] = (0, import_react.useState)(false);
    const camRef = (0, import_react.useRef)(null);
    const NO_TEXT = "Todav\xEDa no hay texto. Apunta al documento y di foto, o di ejemplo para escuchar uno de prueba.";
    const AFTER = "Di repite para o\xEDrlo otra vez, p\xE1rrafos para ir por partes, foto para leer otro documento, o men\xFA.";
    const readAll = () => {
      if (!text.trim()) {
        say(NO_TEXT);
        return;
      }
      setPaused(false);
      setPIdx(-1);
      say(`${dot(text)} Fin del texto. ${AFTER}`);
    };
    const readParagraphs = () => {
      const ps = text.split(/\n{1,}/).map((x) => x.trim()).filter(Boolean);
      if (!ps.length) {
        say(NO_TEXT);
        return;
      }
      setParagraphs(ps);
      setPIdx(0);
      setPaused(false);
      say(ps.length > 1 ? `Lectura por p\xE1rrafos. Son ${ps.length}. P\xE1rrafo uno: ${dot(ps[0])} Di siguiente para continuar.` : `El texto tiene un solo p\xE1rrafo: ${dot(ps[0])} ${AFTER}`);
    };
    const nextParagraph = () => {
      if (pIdx < 0) return readParagraphs();
      const n = pIdx + 1;
      if (n >= paragraphs.length) {
        setPIdx(-1);
        say(`Eso fue todo el documento. ${AFTER}`);
        return;
      }
      setPIdx(n);
      say(`P\xE1rrafo ${n + 1} de ${paragraphs.length}. ${dot(paragraphs[n])} ${n + 1 < paragraphs.length ? "Di siguiente o anterior." : "Era el \xFAltimo p\xE1rrafo."}`);
    };
    const prevParagraph = () => {
      if (pIdx <= 0) {
        say("Est\xE1s en el primer p\xE1rrafo. Di siguiente para continuar.");
        return;
      }
      const n = pIdx - 1;
      setPIdx(n);
      say(`P\xE1rrafo ${n + 1} de ${paragraphs.length}. ${dot(paragraphs[n])} Di siguiente o anterior.`);
    };
    const save = () => {
      if (!text.trim()) {
        say(NO_TEXT);
        return;
      }
      void apiPost({ action: "addHistory", kind: "texto le\xEDdo", title: "Texto guardado", content: text });
      playSound("success", settings);
      say("Texto guardado en tu historial. \xBFQu\xE9 m\xE1s quieres hacer?");
    };
    const runOcr = async (dataUrl) => {
      setPhoto(dataUrl);
      setBusy(true);
      setProgress(0);
      setText("");
      setParagraphs([]);
      setPIdx(-1);
      say("Foto tomada. Estoy leyendo el documento; puede tardar unos segundos. Mantente atento.", { listen: false });
      try {
        const { default: Tesseract } = await Promise.resolve().then(() => __toESM(require_tess()));
        const result = await Tesseract.recognize(dataUrl, "spa+eng", {
          logger: (m) => {
            if (m.status === "recognizing text") setProgress(Math.round(m.progress * 100));
          }
        });
        const out = (result.data.text || "").trim();
        setBusy(false);
        if (out.length < 12) {
          say("No pude leer bien el documento. No te preocupes, podemos intentarlo nuevamente: la imagen puede estar oscura, movida o muy lejos. Ac\xE9rcate un poco, busca m\xE1s luz y di foto otra vez.", { alert: true });
        } else {
          setText(out);
          void apiPost({ action: "addHistory", kind: "texto le\xEDdo", title: `Documento le\xEDdo (${(/* @__PURE__ */ new Date()).toLocaleString("es-ES")})`, content: out });
          say(`He le\xEDdo el documento. Dice: ${out.length > 700 ? out.slice(0, 700) : dot(out)}${out.length > 700 ? "\u2026 El texto contin\xFAa. Di leer para escucharlo completo, o p\xE1rrafos para ir por partes." : ` Fin del texto. ${AFTER}`}`);
        }
      } catch (e) {
        setBusy(false);
        say("No pude ejecutar la lectura en este dispositivo. La primera vez necesita conexi\xF3n a internet para descargar el lector. Revisa tu conexi\xF3n y di foto otra vez.", { alert: true });
      }
    };
    const sample = "Querida familia: Les escribo para contarles que ya instal\xE9 TE ESCUCHO en mi tel\xE9fono. Ahora puedo leer mis cartas, saber qu\xE9 tengo delante y moverme por la casa con m\xE1s confianza. La voz me acompa\xF1a paso a paso, me pregunta antes de actuar y nunca inventa lo que no puede ver. Un abrazo muy fuerte.";
    const tips = "Coloca el documento plano sobre una mesa. Sujeta el tel\xE9fono a unos treinta cent\xEDmetros, con la c\xE1mara mirando al centro del papel, y di foto. Si sale oscuro, ac\xE9rcate a una ventana o enciende una luz.";
    useVoiceCommands(kit.register, async (_raw, t) => {
      if (/\b(ejemplo|de prueba)\b/.test(t)) {
        setText(sample);
        say(`Texto de ejemplo. Dice: ${sample} ${AFTER}`);
        return true;
      }
      if (/\bconsejo/.test(t)) {
        say(`${tips} \xBFLo intentamos? Cuando est\xE9s listo, di foto.`);
        return true;
      }
      if (/\bparrafo/.test(t) && !/\b(siguiente|anterior)\b/.test(t)) {
        readParagraphs();
        return true;
      }
      if (/\b(siguiente|proximo|continua|sigue)\b/.test(t) && pIdx >= 0) {
        nextParagraph();
        return true;
      }
      if (/\b(anterior|atras)\b/.test(t) && pIdx >= 0) {
        prevParagraph();
        return true;
      }
      if (/\b(guarda|guardar|guardalo)\b/.test(t)) {
        save();
        return true;
      }
      if (/\b(lee|leer|leelo|leemelo|lectura|todo|completo|continua|sigue)\b/.test(t)) {
        readAll();
        return true;
      }
      return cameraVoice(t, camRef.current, say, "Coloca el documento a unos treinta cent\xEDmetros, con buena luz, y di foto.");
    });
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "read-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { id: "read-title", className: "text-white font-black text-2xl px-1", children: "Leer textos" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold px-1 mb-3", children: "Coloca el documento a unos 30 cm con buena luz y di \xABfoto\xBB. Despu\xE9s: \xABleer\xBB, \xABp\xE1rrafos\xBB, \xABsiguiente\xBB, \xABguardar\xBB." }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraBox, { activeLabel: "leer un documento", ctrlRef: camRef, autoStart: true, onCapture: (u) => void runOcr(u), analyzing: busy, analyzingLabel: "Leyendo el documento" }),
      photo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScanPhoto, { src: photo, alt: "Fotograf\xEDa capturada del documento", scanning: busy, label: `Leyendo ${progress}%` }, photo.length),
      busy && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[22px] p-4 mt-3 status-pop", role: "status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-black text-[#49336D]", children: [
          "Reconociendo texto\u2026 ",
          progress,
          "%",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dots, {})
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 rounded-full bg-[#EDE4F8] mt-2 overflow-hidden", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "bar-shimmer h-full bg-gradient-to-r from-[#55BDB2] to-[#7655A6] transition-all duration-500", style: { width: `${Math.max(4, progress)}%` } }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-2 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => {
          setText(sample);
          say(`Texto de ejemplo. Dice: ${sample} ${AFTER}`);
        }, className: "chip tap px-4 bg-white text-[#49336D] shadow", "aria-label": "Cargar un texto de ejemplo para escuchar la lectura", children: "\u{1F4DD} Usar texto de ejemplo" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => say(tips), className: "chip tap px-4 bg-white/85 text-[#49336D]", "aria-label": "Escuchar consejos para fotografiar documentos", children: "\u{1F4A1} Consejos de foto" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "ocr-text", className: "font-black text-[#49336D] block mb-1", children: "Texto reconocido (puedes editarlo)" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { id: "ocr-text", value: text, onChange: (e) => setText(e.target.value), rows: 7, className: "field nice-scroll", placeholder: "Aqu\xED aparecer\xE1 el texto del documento.", "aria-describedby": "ocr-help" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { id: "ocr-help", className: "text-sm font-semibold text-[#7655A6] mt-1", children: text ? `${text.length} caracteres \xB7 ${text.split(/\s+/).filter(Boolean).length} palabras` : "Todav\xEDa no hay texto. Di \xABfoto\xBB o \xABejemplo\xBB." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "grid grid-cols-2 gap-2 mt-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: readAll, disabled: !text.trim(), className: "btn-primary tap py-3 disabled:opacity-50", "aria-label": "Leer todo el texto en voz alta", children: "\u25B6 Leer todo" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => {
            stopAll();
            setPaused(true);
          }, className: "chip tap bg-[#EDE4F8] text-[#49336D] py-3", "aria-label": "Pausar la lectura", children: "\u23F8 Pausar" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: readParagraphs, disabled: !text.trim(), className: "chip tap bg-[#BCE9E4] text-[#205E57] py-3 disabled:opacity-50", "aria-label": "Leer por p\xE1rrafos", children: "\xB6 Leer por p\xE1rrafos" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: nextParagraph, disabled: pIdx < 0, className: "chip tap bg-[#BCE9E4] text-[#205E57] py-3 disabled:opacity-50", "aria-label": "Siguiente p\xE1rrafo", children: "Siguiente \xB6" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: prevParagraph, disabled: pIdx <= 0, className: "chip tap bg-[#EDE4F8] text-[#49336D] py-3 disabled:opacity-50", "aria-label": "P\xE1rrafo anterior", children: "\xB6 Anterior" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: save, disabled: !text.trim(), className: "chip tap bg-[#EDE4F8] text-[#49336D] py-3 disabled:opacity-50", "aria-label": "Guardar este texto en el historial", children: "\u{1F4BE} Guardar" })
        ] }),
        paused && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-bold text-[#7655A6] mt-2", children: "Lectura en pausa. Di \xABleer\xBB para empezar de nuevo." }),
        pIdx >= 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-bold text-[#49336D] mt-2", children: [
          "P\xE1rrafo ",
          pIdx + 1,
          " de ",
          paragraphs.length
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm font-semibold text-[#7655A6] mt-3", children: "Velocidad: di \xABm\xE1s despacio\xBB o \xABm\xE1s r\xE1pido\xBB en cualquier momento." })
      ] })
    ] });
  }
  var OBJECT_CANDIDATES = ["una silla", "una mesa", "una puerta", "una ventana", "un sof\xE1", "una cama", "un electrodom\xE9stico", "una prenda de ropa", "una persona", "un animal", "comida o un alimento", "un objeto en el suelo"];
  function ObjectsView({ settings, say, stopAll, kit, apiPost }) {
    const [photo, setPhoto] = (0, import_react.useState)("");
    const [desc, setDesc] = (0, import_react.useState)("");
    const [busy, setBusy] = (0, import_react.useState)(false);
    const [confirmObj, setConfirmObj] = (0, import_react.useState)("");
    const [modelState, setModelState] = (0, import_react.useState)(visionReady() ? "ready" : "loading");
    const [live, setLiveState] = (0, import_react.useState)(null);
    const liveRef = (0, import_react.useRef)(null);
    const setLive = (m) => {
      liveRef.current = m;
      setLiveState(m);
    };
    const [liveSeen, setLiveSeen] = (0, import_react.useState)([]);
    const camRef = (0, import_react.useRef)(null);
    const busyRef = (0, import_react.useRef)(false);
    const [dets, setDets] = (0, import_react.useState)([]);
    const [found, setFound] = (0, import_react.useState)(false);
    const [findHit, setFindHit] = (0, import_react.useState)(null);
    const lastHitRef = (0, import_react.useRef)(0);
    const celebrate = () => {
      setFound(true);
      fx("te-sam-reaccion");
      window.setTimeout(() => setFound(false), 1200);
    };
    (0, import_react.useEffect)(() => {
      let alive = true;
      void preloadVision().then((ok) => {
        if (alive) setModelState(ok ? "ready" : "error");
      });
      return () => {
        alive = false;
        liveRef.current = null;
      };
    }, []);
    const analyze = async (dataUrl) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setPhoto(dataUrl);
      setBusy(true);
      setDesc("");
      setConfirmObj("");
      setDets([]);
      say("Foto tomada. Un momento, estoy observando.", { listen: false });
      let text = "";
      let seenSomething = false;
      try {
        const ai = await serverDescribe(dataUrl);
        if (ai) text = ai;
        else {
          const img = new Image();
          await new Promise((ok, fail) => {
            img.onload = () => ok();
            img.onerror = () => fail(new Error("img"));
            img.src = dataUrl;
          });
          const r = await detectObjects(img, { withScene: true });
          setModelState("ready");
          text = describeVision(r);
          setDets(r.objects);
          seenSomething = r.objects.length > 0;
          if (!r.objects.length && !r.scene) {
            const a = await analyzeImage(dataUrl);
            text += ` Predominan tonos de ${a.palette.slice(0, 2).map((p) => p.name).join(" y ")}. No te preocupes, podemos intentarlo nuevamente: ac\xE9rcate un poco m\xE1s al objeto, o si sabes qu\xE9 es, d\xEDmelo, por ejemplo: es una silla.`;
          }
        }
      } catch (e) {
        setModelState("error");
        const a = await analyzeImage(dataUrl);
        text = `Todav\xEDa no he podido cargar el reconocimiento de objetos; la primera vez necesito internet para descargarlo. Por ahora solo distingo colores: ${a.palette.slice(0, 3).map((p) => `${p.name}, ${p.pct} por ciento`).join("; ")}. ${a.brightness}`;
      }
      busyRef.current = false;
      setBusy(false);
      setDesc(text);
      if (seenSomething) celebrate();
      void apiPost({ action: "addHistory", kind: "objeto reconocido", title: "Lo que hab\xEDa delante", content: text });
      say(`${seenSomething ? "\xA1Muy bien! " : ""}${text} Di qu\xE9 hay para otra foto, en vivo, o busca, y un objeto.`);
    };
    const settingsRef = (0, import_react.useRef)(settings);
    settingsRef.current = settings;
    const loop = async () => {
      var _a;
      const lastSpoken = /* @__PURE__ */ new Map();
      let lastTalk = 0;
      while (liveRef.current) {
        const v = (_a = camRef.current) == null ? void 0 : _a.video();
        if (!v || !v.videoWidth) {
          await wait(300);
          continue;
        }
        const mode = liveRef.current;
        const now = Date.now();
        if (kit.isHearing()) {
          await wait(400);
          continue;
        }
        try {
          if (mode.kind === "find") {
            const hit = await locate(v, mode.target);
            if (!liveRef.current) break;
            if (hit && hit !== "scene") {
              setFindHit(hit);
              lastHitRef.current = Date.now();
            } else if (Date.now() - lastHitRef.current > 1500) setFindHit(null);
            if (hit) {
              playSound("success", settingsRef.current);
              buzzKind.success(settingsRef.current);
              const msg = hit === "scene" ? `Creo que ${mode.target.spoken} est\xE1 en la imagen, m\xE1s o menos delante de ti. Acerca el tel\xE9fono despacio.` : `${capFirst(mode.target.spoken)} ${hit.side === "delante" ? "delante de ti" : `a tu ${hit.side}`}, ${hit.dist}.${hit.side !== "delante" ? ` Gira un poco hacia la ${hit.side}.` : hit.dist !== "muy cerca" ? " Avanza la mano despacio." : " Est\xE1 justo delante, al alcance de la mano."}`;
              if (hit !== "scene" && hit.side === mode.lastSide && now - lastTalk < 7e3) {
                await wait(400);
                continue;
              }
              liveRef.current = __spreadProps(__spreadValues({}, mode), { lastSide: hit === "scene" ? "scene" : hit.side });
              lastTalk = now;
              celebrate();
              if (hit !== "scene" && hit.side === "delante" && hit.dist === "muy cerca") {
                setLive(null);
                say(`${msg} \xA1Lo encontraste! Di busca para buscar otra cosa.`);
                break;
              }
              say(msg, { quietListen: true });
              await wait(2600);
            } else if (now - mode.since > 45e3) {
              setLive(null);
              say(`No he encontrado ${mode.target.spoken} en cuarenta y cinco segundos. Puede que est\xE9 fuera de la vista o que no lo reconozca bien. Di busca para intentarlo otra vez.`);
              break;
            } else if (now - lastTalk > 9e3) {
              lastTalk = now;
              say(`Sigo buscando ${mode.target.spoken}. Gira despacio.`, { quietListen: true });
              await wait(1500);
            }
          } else {
            const r = await detectObjects(v, { minScore: 0.55 });
            if (!liveRef.current) break;
            setLiveSeen(r.objects.slice(0, 6));
            const fresh = r.objects.filter((o) => {
              var _a2;
              return now - ((_a2 = lastSpoken.get(o.label + o.side)) != null ? _a2 : 0) > 12e3;
            }).slice(0, 2);
            if (fresh.length && now - lastTalk > 2500) {
              fresh.forEach((o) => lastSpoken.set(o.label + o.side, now));
              lastTalk = now;
              const near = fresh.some((o) => o.side === "delante" && o.dist === "muy cerca");
              if (near) buzzKind.obstacle(settingsRef.current);
              say(fresh.map((o) => `${capFirst(o.name)}${o.side === "delante" ? " delante" : ` a la ${o.side}`}${o.dist === "muy cerca" ? ", muy cerca" : ""}`).join(". "), { quietListen: true });
              await wait(1800);
            }
          }
        } catch (e) {
          await wait(800);
        }
        await wait(350);
      }
    };
    const startLive = async (m) => {
      var _a;
      setLive(null);
      await wait(50);
      if (!await ((_a = camRef.current) == null ? void 0 : _a.start())) {
        say(CAM_ERROR, { alert: true });
        return;
      }
      if (!visionReady()) say("Preparando el reconocimiento, un momento.", { listen: false });
      if (!await preloadVision()) {
        setModelState("error");
        say("No pude cargar el reconocimiento de objetos. La primera vez necesito internet. Revisa la conexi\xF3n y vuelve a intentarlo.", { alert: true });
        return;
      }
      setModelState("ready");
      setLive(m);
      say(m.kind === "live" ? "Modo en vivo. Mueve el tel\xE9fono despacio y te ir\xE9 diciendo lo que aparece. Di para, cuando quieras terminar." : `Buscando ${m.target.spoken}. Gira despacio con el tel\xE9fono a la altura del pecho. Te aviso cuando lo vea. Di para, para terminar.`, { quietListen: true });
      void loop();
    };
    const stopLive = () => {
      if (liveRef.current) {
        setLive(null);
        setLiveSeen([]);
        setFindHit(null);
      }
    };
    const pick = (obj) => {
      setConfirmObj(obj);
      const extra = `Anotado: es ${obj}. Lo guard\xE9 en tu historial. Di qu\xE9 hay para mirar otra cosa, o men\xFA para volver.`;
      setDesc((d) => `${d} ${extra}`);
      void apiPost({ action: "addHistory", kind: "objeto reconocido", title: `Objeto identificado por ti: ${obj}`, content: `${desc} ${extra}` });
      say(extra);
    };
    (0, import_react.useEffect)(() => {
      const cmd = pendingViewCmd;
      pendingViewCmd = null;
      if (!cmd) return;
      const t = norm(cmd);
      setTimeout(() => {
        var _a;
        if (t.startsWith("busca")) {
          const tg = findTarget(t);
          if (tg) void startLive({ kind: "find", target: tg, since: Date.now() });
        } else void ((_a = camRef.current) == null ? void 0 : _a.snap().then((u) => u ? analyze(u) : say(CAM_ERROR, { alert: true })));
      }, 400);
    }, []);
    useVoiceCommands(kit.register, async (raw, t) => {
      var _a;
      if (/^(para|parar|basta|termina|terminar|salir del modo|deja de buscar|ya esta|stop)\b/.test(t) && liveRef.current) {
        stopLive();
        say("Listo, he parado. Di qu\xE9 hay, en vivo, o busca, y un objeto.");
        return true;
      }
      const findM = t.match(/\b(?:busca|buscar|buscame|encuentra|encuentrame|donde esta|donde estan|ayudame a encontrar)\b\s*(.*)$/);
      if (findM) {
        const tg = findTarget(findM[1] || "");
        if (!findM[1]) {
          say("\xBFQu\xE9 quieres que busque? Por ejemplo: busca mi m\xF3vil, busca una silla o busca la botella.");
          return true;
        }
        if (!tg) {
          say(`Todav\xEDa no s\xE9 reconocer ${findM[1]}. Puedo buscar, por ejemplo: m\xF3vil, taza, botella, silla, mesa, mando, llaves, gafas, libro, mochila, persona o puerta. \xBFQu\xE9 busco?`);
          return true;
        }
        void startLive({ kind: "find", target: tg, since: Date.now() });
        return true;
      }
      if (/\b(en vivo|en directo|continuo|modo continuo|explora|explorar|avisame|ve diciendome|dime lo que ves)\b/.test(t)) {
        void startLive({ kind: "live" });
        return true;
      }
      if (desc && !liveRef.current) {
        const cand = OBJECT_CANDIDATES.find((c) => t.includes(norm(c).replace(/^(un|una) /, "").split(" ")[0]));
        const m = t.match(/^(?:es|creo que es|parece|seria|podria ser)\s+(?:un |una |el |la )?(.+)$/);
        if (m) {
          pick(cand != null ? cand : m[1]);
          return true;
        }
      }
      if (/\b(repite la descripcion|describe otra vez|que habia)\b/.test(t) && desc) {
        say(desc);
        return true;
      }
      if (/\b(que hay|que ves|que tengo|que es esto|describe|describeme|mira|foto|fotografia|captura|analiza|otra)\b/.test(t)) {
        stopLive();
        const u = await ((_a = camRef.current) == null ? void 0 : _a.snap());
        if (!u) {
          say(CAM_ERROR, { alert: true });
          return true;
        }
        void analyze(u);
        return true;
      }
      return cameraVoice(t, camRef.current, say, "Apunta hacia lo que quieres conocer y di qu\xE9 hay.", false, (u) => void analyze(u));
    }, void 0, stopLive, () => Boolean(liveRef.current));
    const findLabel = (live == null ? void 0 : live.kind) === "find" ? live.target.spoken : "";
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "obj-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { id: "obj-title", className: "text-white font-black text-2xl px-1", children: "Reconocer objetos" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold px-1 mb-3", children: "Apunta y di \xABqu\xE9 hay\xBB. Tambi\xE9n \xABen vivo\xBB o \xABbusca mi m\xF3vil\xBB. Sam te dice qu\xE9 objetos ve, d\xF3nde est\xE1n y si est\xE1n cerca." }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        CameraBox,
        {
          activeLabel: "reconocer objetos",
          ctrlRef: camRef,
          autoStart: true,
          onCapture: (u) => void analyze(u),
          analyzing: busy,
          analyzingLabel: "Observando",
          found,
          dets: (live == null ? void 0 : live.kind) === "live" ? liveSeen : (live == null ? void 0 : live.kind) === "find" && findHit ? [findHit] : void 0
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "glass rounded-2xl px-4 py-2 mt-3 font-bold text-[#49336D] text-sm status-pop", role: "status", children: modelState === "ready" ? "\u2705 Reconocimiento de objetos listo (funciona en el tel\xE9fono)." : modelState === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        "\u23F3 Descargando el reconocimiento de objetos\u2026 (solo la primera vez)",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dots, {})
      ] }) : "\u26A0\uFE0F No se pudo descargar el reconocimiento. Revisa internet." }, modelState),
      live && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass border-glow rounded-[24px] p-4 mt-3 status-pop", role: "status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-black text-[#49336D]", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "radar", "aria-hidden": true }),
          live.kind === "live" ? "En vivo: te aviso de lo que aparece" : `\u{1F50E} Buscando: ${findLabel}`
        ] }),
        live.kind === "live" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "mt-1", children: liveSeen.length ? liveSeen.map((o) => `${o.name} (${o.side}, ${o.dist})`).join(" \xB7 ") : "Mueve el tel\xE9fono despacio\u2026" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => {
          stopLive();
          stopAll();
        }, className: "chip tap px-4 mt-2 bg-[#49336D] text-white", "aria-label": "Parar", children: "\u23F9 Parar" })
      ] }),
      busy && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "glass rounded-2xl p-4 mt-3 font-black text-[#49336D] status-pop", role: "status", children: [
        "Un momento, estoy observando\u2026 mant\xE9n firme el tel\xE9fono.",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dots, {})
      ] }),
      photo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScanPhoto, { src: photo, alt: "Fotograf\xEDa capturada para reconocer objetos", scanning: busy, label: "Observando", dets, found }, photo.length),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `glass rounded-[24px] p-4 mt-3 ${desc ? "border-glow" : ""}`, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-black text-[#49336D]", children: "Lo que ve Sam" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "mt-1 leading-snug fade-in", children: desc || /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            "Mirando",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dots, {})
          ] }) }, desc ? "d" : "w"),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-2 mt-3", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => desc && say(desc), className: "chip tap px-4 bg-[#49336D] text-white", "aria-label": "Repetir la descripci\xF3n", children: "\u{1F50A} Repetir" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => {
              stopAll();
            }, className: "chip tap px-4 bg-[#EDE4F8] text-[#49336D]", "aria-label": "Detener la voz", children: "\u23F9 Detener" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[24px] p-4 mt-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-black text-[#49336D]", children: "\xBFNo acert\xF3? Dilo (\xABes una mesa\xBB) o t\xF3calo:" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2 mt-2", children: OBJECT_CANDIDATES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              onClick: () => pick(c),
              "aria-pressed": confirmObj === c,
              className: `chip tap px-3 text-sm ${confirmObj === c ? "bg-[#55BDB2] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`,
              "aria-label": `Es ${c}`,
              children: c
            },
            c
          )) })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[24px] p-4 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-black text-[#49336D]", children: "\u26A0\uFE0F Con honestidad" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[15px] mt-1", children: "Sam reconoce unos 80 tipos de objetos comunes (personas, muebles, vajilla, aparatos, veh\xEDculos\u2026) y clasifica la escena entre cientos de categor\xEDas. Si no est\xE1 segura, lo dice. Las distancias son aproximadas: nunca afirmar\xE1 que un camino est\xE1 libre. Con el servidor de IA configurado, las descripciones son m\xE1s completas y lee etiquetas." })
      ] })
    ] });
  }
  function ColorsView({ say, stopAll, kit, apiPost }) {
    var _a;
    const [photo, setPhoto] = (0, import_react.useState)("");
    const [result, setResult] = (0, import_react.useState)(null);
    const [busy, setBusy] = (0, import_react.useState)(false);
    const camRef = (0, import_react.useRef)(null);
    const paletteText = (r) => {
      var _a2;
      return `El color predominante es ${(_a2 = r.palette[0]) == null ? void 0 : _a2.name}. ${r.palette.length > 1 ? `La combinaci\xF3n es: ${r.palette.map((p) => `${p.name}, ${p.pct} por ciento`).join("; ")}.` : ""}`;
    };
    const analyze = async (dataUrl) => {
      setPhoto(dataUrl);
      setBusy(true);
      setResult(null);
      say("Foto tomada. Analizando los colores.", { listen: false });
      const a = await analyzeImage(dataUrl);
      setBusy(false);
      setResult(a);
      const text = `${paletteText(a)} ${a.zones} ${a.brightness}`;
      void apiPost({ action: "addHistory", kind: "color identificado", title: `Color predominante: ${a.dominant}`, content: text });
      say(`${text} Di foto para otra prenda, o men\xFA para volver.`);
    };
    useVoiceCommands(kit.register, async (_raw, t) => {
      if (/\b(colores|paleta|combinacion|que color)\b/.test(t) && result) {
        say(`${paletteText(result)} Di foto para otra prenda.`);
        return true;
      }
      return cameraVoice(t, camRef.current, say, "Acerca la prenda u objeto con buena luz y di foto.");
    });
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "col-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { id: "col-title", className: "text-white font-black text-2xl px-1", children: "Identificar colores" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold px-1 mb-3", children: "Acerca la prenda con buena luz y di \xABfoto\xBB. Te dir\xE9 el color predominante y la combinaci\xF3n." }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraBox, { activeLabel: "identificar colores", ctrlRef: camRef, autoStart: true, onCapture: (u) => void analyze(u), analyzing: busy, analyzingLabel: "Analizando colores" }),
      busy && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "glass rounded-2xl p-4 mt-3 font-black text-[#49336D] status-pop", role: "status", children: [
        "Analizando colores\u2026",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dots, {})
      ] }),
      photo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScanPhoto, { src: photo, alt: "Fotograf\xEDa capturada para identificar colores", scanning: busy, label: "Analizando colores" }, photo.length),
        result && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass border-glow rounded-[24px] p-4 mt-3 status-pop", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-black text-[#49336D] text-lg", children: [
            "Color predominante: ",
            (_a = result.palette[0]) == null ? void 0 : _a.name
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "mt-1", children: [
            result.zones,
            " ",
            result.brightness
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "grid grid-cols-2 gap-2 mt-3", children: result.palette.map((p, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              onClick: () => say(`Este tono es ${p.name}, con un ${p.pct} por ciento de la imagen.`),
              className: "tap rounded-2xl p-3 text-left border-2 border-white shadow pop-in",
              style: { background: p.hex, animationDelay: `${0.1 + i * 0.08}s` },
              "aria-label": `Color ${p.name}, ${p.pct} por ciento. Pulsa para escucharlo`,
              children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "font-black bg-white/85 rounded-lg px-2 py-0.5 inline-block", children: [
                p.name,
                " \xB7 ",
                p.pct,
                "%"
              ] })
            },
            p.name + p.hex
          )) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex gap-2 mt-3", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => result && say(paletteText(result)), className: "chip tap px-4 bg-[#49336D] text-white", "aria-label": "Repetir los colores", children: "\u{1F50A} Repetir" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => stopAll(), className: "chip tap px-4 bg-[#EDE4F8] text-[#49336D]", "aria-label": "Detener la voz", children: "\u23F9 Detener" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[24px] p-4 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-black text-[#49336D]", children: "Consejos para prendas" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", { className: "list-disc pl-5 mt-1 text-[15px] space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Usa luz natural si puedes; la luz amarilla altera los colores." }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Extiende la prenda sobre una superficie clara." }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Si detecto varios tonos, te describir\xE9 la combinaci\xF3n." })
        ] })
      ] })
    ] });
  }
  function HomeSpaceView({ settings, rooms, conns, currentRoom, setCurrentRoom, say, stopAll, kit, apiPost, setRooms, setConns, contacts, setContacts, callNumber }) {
    const [rName, setRName] = (0, import_react.useState)("");
    const [rType, setRType] = (0, import_react.useState)("Sala");
    const [rLand, setRLand] = (0, import_react.useState)("");
    const [rFurn, setRFurn] = (0, import_react.useState)("");
    const [rEntry, setREntry] = (0, import_react.useState)(false);
    const [fromR, setFromR] = (0, import_react.useState)("Sala");
    const [toR, setToR] = (0, import_react.useState)("Pasillo");
    const [dest, setDest] = (0, import_react.useState)("Cocina");
    const [routeText, setRouteText] = (0, import_react.useState)("");
    const [explore, setExplore] = (0, import_react.useState)("");
    const [exPhoto, setExPhoto] = (0, import_react.useState)("");
    const [exBusy, setExBusy] = (0, import_react.useState)(false);
    const [exDets, setExDets] = (0, import_react.useState)([]);
    const [cName, setCName] = (0, import_react.useState)("");
    const [cPhone, setCPhone] = (0, import_react.useState)("");
    const [cRel, setCRel] = (0, import_react.useState)("");
    const [msg, setMsg] = (0, import_react.useState)("");
    const camRef = (0, import_react.useRef)(null);
    const wizardRef = (0, import_react.useRef)(null);
    const [wizardOn, setWizardOn] = (0, import_react.useState)(false);
    const routeRef = (0, import_react.useRef)(null);
    const ctxRooms = rooms.map((r) => ({ name: r.name, roomType: r.roomType, landmarks: r.landmarks, furniture: r.furniture, isEntry: r.isEntry }));
    const roomList = () => rooms.map((r) => r.name).join(", ") || "ninguna todav\xEDa";
    const setWizard = (w2) => {
      wizardRef.current = w2;
      setWizardOn(Boolean(w2));
    };
    const saveRoom = async (payload) => {
      var _a;
      const res = await apiPost(__spreadValues({ action: "addRoom" }, payload));
      const room = (_a = res.room) != null ? _a : __spreadProps(__spreadValues({}, payload), { isEntry: payload.isEntry ? 1 : 0, id: Date.now() });
      setRooms((rs) => [...rs.map((r) => payload.isEntry ? __spreadProps(__spreadValues({}, r), { isEntry: 0 }) : r), room]);
      setMsg(`Habitaci\xF3n ${payload.name} registrada.`);
      return room;
    };
    const saveConn = async (a, b) => {
      await apiPost({ action: "addConnection", fromRoom: a, toRoom: b });
      setConns((cs) => [...cs, { id: Date.now() + Math.random(), fromRoom: a, toRoom: b }]);
    };
    const saveContact = async (name, phone, relation = "Emergencia") => {
      await apiPost({ action: "addContact", name, phone, relation });
      setContacts((cs) => [...cs, { id: Date.now(), name, phone, relation }]);
    };
    const addRoom = async (e) => {
      e.preventDefault();
      if (!rName.trim()) return;
      await saveRoom({ name: rName.trim(), roomType: rType, landmarks: rLand, furniture: rFurn, isEntry: rEntry });
      say(`He guardado ${rName.trim()}. \xBFQuieres registrar otra habitaci\xF3n o conectarla con otra?`);
      setRName("");
      setRLand("");
      setRFurn("");
      setREntry(false);
    };
    const delRoom = async (room) => {
      await apiPost({ action: "deleteRoom", id: room.id });
      setRooms((rs) => rs.filter((r) => r.id !== room.id));
      setConns((cs) => cs.filter((c) => c.fromRoom !== room.name && c.toRoom !== room.name));
      say(`He eliminado ${room.name} del mapa.`);
    };
    const addConn = async (a = fromR, b = toR) => {
      if (a === b) {
        say("Necesito dos habitaciones distintas para conectarlas.");
        return;
      }
      await saveConn(a, b);
      say(`Conect\xE9 ${a} con ${b}. Ya puedo guiarte entre ellas.`);
      setMsg(`${a} \u2194 ${b} conectado.`);
    };
    const delConn = async (c) => {
      await apiPost({ action: "deleteConnection", id: c.id });
      setConns((cs) => cs.filter((x) => x.id !== c.id));
    };
    const startRoute = (destRaw) => {
      const target = findRoom(ctxRooms, destRaw);
      const t = routeToHome(ctxRooms, conns, currentRoom, destRaw);
      const path = target ? findPath(ctxRooms, conns, currentRoom, target.name) : null;
      routeRef.current = path && path.length > 1 ? { path, i: 1 } : null;
      setRouteText(t);
      say(t);
    };
    const startExit = () => {
      const entry = entryRoom(ctxRooms);
      if (entry && norm(entry.name) === norm(currentRoom)) {
        say(`Ya est\xE1s en ${entry.name}, la entrada principal. ${entry.landmarks ? `Referencias: ${entry.landmarks}.` : ""} Antes de salir, comprueba el entorno con tu bast\xF3n. Si quieres orientarte en la calle, di men\xFA y luego cinco.`);
        return;
      }
      if (entry) startRoute(entry.name);
      else {
        const t = exitRoute(ctxRooms, conns, currentRoom);
        setRouteText(t);
        say(t);
      }
    };
    const stepRoute = () => {
      const R = routeRef.current;
      if (!R) return;
      const reached = R.path[R.i];
      setCurrentRoom(reached);
      const here = rooms.find((r) => r.name === reached);
      const ref = (here == null ? void 0 : here.landmarks) ? ` Referencias aqu\xED: ${here.landmarks}.` : "";
      if (R.i >= R.path.length - 1) {
        routeRef.current = null;
        const isEntry = (here == null ? void 0 : here.isEntry) === 1;
        say(`Muy bien, has llegado a ${reached}.${ref} ${isEntry ? "Es la entrada principal. Antes de salir, comprueba el entorno con tu bast\xF3n." : ""} \xBFNecesitas algo m\xE1s?`);
        playSound("success", defaultSettings);
        return;
      }
      R.i++;
      const nxt = R.path[R.i];
      const nRoom = rooms.find((r) => r.name === nxt);
      say(`Bien, est\xE1s en ${reached}.${ref} Ahora ve a ${nxt}.${(nRoom == null ? void 0 : nRoom.landmarks) ? ` All\xED encontrar\xE1s: ${nRoom.landmarks}.` : ""} Di llegu\xE9 cuando est\xE9s all\xED.`);
    };
    const explorePhoto = async (dataUrl) => {
      setExPhoto(dataUrl);
      setExBusy(true);
      setExDets([]);
      say("Foto tomada. Un momento, estoy observando el entorno.", { listen: false });
      const a = await analyzeImage(dataUrl);
      let seen = "";
      try {
        const img = new Image();
        await new Promise((ok, fail) => {
          img.onload = () => ok();
          img.onerror = () => fail(new Error("img"));
          img.src = dataUrl;
        });
        const r = await detectObjects(img);
        setExDets(r.objects);
        if (r.objects.length) fx("te-sam-reaccion");
        const ahead = r.objects.filter((o) => o.side === "delante" && (o.dist === "muy cerca" || o.dist === "cerca"));
        seen = `${describeVision(r, { short: true })} ${ahead.length ? `Atenci\xF3n: tienes ${ahead.map((o) => `${o.gender === "f" ? "una" : "un"} ${o.name}`).join(" y ")} delante, ${ahead[0].dist}.` : ""}`;
        if (ahead.length) buzzKind.obstacle(settings);
      } catch (e) {
      }
      const t = `Est\xE1s en ${currentRoom}. ${seen} En la imagen predominan tonos de ${a.palette.slice(0, 3).map((p) => p.name).join(", ")}. ${a.zones} ${a.brightness} ${a.brightness.includes("oscura") ? "Con poca luz no puedo descartar obst\xE1culos: avanza con tu bast\xF3n." : "No puedo garantizar que no haya obst\xE1culos: comprueba el espacio antes de avanzar."} Di foto para otra imagen.`;
      setExBusy(false);
      setExplore(t);
      say(t);
      void apiPost({ action: "addHistory", kind: "exploraci\xF3n del hogar", title: `Exploraci\xF3n en ${currentRoom}`, content: t });
    };
    const wizardStep = async (raw, t) => {
      var _a, _b, _c;
      const W = wizardRef.current;
      if (/^(cancelar|cancela|salir|menu|dejalo|olvidalo)$/.test(t)) {
        setWizard(null);
        say("Registro cancelado. \xBFQu\xE9 quieres hacer ahora?");
        return true;
      }
      const clean = raw.replace(/^(se llama|es la|es el|es|la|el|mi)\s+/i, "").replace(/[.]$/, "").trim();
      if (W.kind === "room") {
        if (W.step === "name") {
          if (!clean) {
            say("No te entend\xED. \xBFC\xF3mo se llama la habitaci\xF3n?");
            return true;
          }
          if (findRoom(ctxRooms, clean) && norm(findRoom(ctxRooms, clean).name) === norm(clean)) {
            say(`Ya tienes una habitaci\xF3n llamada ${capFirst(clean)}. Dime otro nombre, o di cancelar.`);
            return true;
          }
          const type = (_a = ROOM_TYPES.find((x) => norm(clean).includes(norm(x)))) != null ? _a : "Otra";
          setWizard(__spreadProps(__spreadValues({}, W), { step: "landmarks", name: capFirst(clean), type }));
          say(`${capFirst(clean)}. \xBFQu\xE9 puntos de referencia tiene? Por ejemplo: la puerta a la izquierda y la mesa al fondo. Si no quieres a\xF1adirlos, di ninguno.`);
          return true;
        }
        if (W.step === "landmarks") {
          setWizard(__spreadProps(__spreadValues({}, W), { step: "entry", landmarks: isNo(t) || /\bninguno\b/.test(t) ? "" : raw.trim() }));
          say("\xBFEs la entrada principal de tu casa? Responde s\xED o no.");
          return true;
        }
        if (W.step === "entry") {
          if (!isYes(t) && !isNo(t)) {
            say("Responde s\xED o no: \xBFes la entrada principal?");
            return true;
          }
          setWizard(__spreadProps(__spreadValues({}, W), { step: "connect", isEntry: isYes(t) }));
          say(rooms.length ? `\xBFCon qu\xE9 habitaci\xF3n se conecta directamente? Tus habitaciones son: ${roomList()}. Si con ninguna, di ninguna.` : "Es tu primera habitaci\xF3n. Di ninguna para continuar.");
          return true;
        }
        if (W.step === "connect") {
          let connect = "";
          if (!(isNo(t) || /\bninguna\b/.test(t))) {
            const r = findRoom(ctxRooms, clean);
            if (!r) {
              say(`No encuentro esa habitaci\xF3n. Tus habitaciones son: ${roomList()}. Dime una o di ninguna.`);
              return true;
            }
            connect = r.name;
          }
          const next = __spreadProps(__spreadValues({}, W), { step: "confirm", connect });
          setWizard(next);
          say(`Voy a guardar ${next.name}${next.landmarks ? `, con referencias: ${next.landmarks}` : ""}${next.isEntry ? ", como entrada principal" : ""}${connect ? `, conectada con ${connect}` : ""}. \xBFLo guardo? Responde s\xED o no.`);
          return true;
        }
        if (W.step === "confirm") {
          if (isYes(t)) {
            setWizard(null);
            await saveRoom({ name: W.name, roomType: (_b = W.type) != null ? _b : "Otra", landmarks: (_c = W.landmarks) != null ? _c : "", furniture: "", isEntry: Boolean(W.isEntry) });
            if (W.connect) await saveConn(W.name, W.connect);
            playSound("success", defaultSettings);
            say(`Listo, guard\xE9 ${W.name} en tu mapa. \xBFQuieres registrar otra? Di registrar habitaci\xF3n, o men\xFA para volver.`);
          } else if (isNo(t)) {
            setWizard(null);
            say("No lo guard\xE9. \xBFQu\xE9 quieres hacer ahora?");
          } else say("Responde s\xED o no. \xBFGuardo la habitaci\xF3n?");
          return true;
        }
      }
      if (W.kind === "contact") {
        if (W.step === "name") {
          if (!clean) {
            say("\xBFC\xF3mo se llama tu contacto?");
            return true;
          }
          setWizard(__spreadProps(__spreadValues({}, W), { step: "phone", name: capFirst(clean) }));
          say(`${capFirst(clean)}. Ahora dime su n\xFAmero de tel\xE9fono, despacio.`);
          return true;
        }
        if (W.step === "phone") {
          const phone = spokenDigits(raw);
          if (phone.replace(/\D/g, "").length < 6) {
            say("No entend\xED bien el n\xFAmero. D\xEDmelo otra vez, cifra por cifra.");
            return true;
          }
          setWizard(__spreadProps(__spreadValues({}, W), { step: "confirm", phone }));
          say(`El n\xFAmero es ${sayDigits(phone)}. \xBFGuardo a ${W.name} como contacto de emergencia? Responde s\xED o no.`);
          return true;
        }
        if (W.step === "confirm") {
          if (isYes(t)) {
            setWizard(null);
            await saveContact(W.name, W.phone);
            playSound("success", defaultSettings);
            say(`Guard\xE9 a ${W.name}. Si alguna vez dices emergencia, te ofrecer\xE9 llamarle. \xBFQu\xE9 m\xE1s necesitas?`);
          } else if (isNo(t)) {
            setWizard({ kind: "contact", step: "phone", name: W.name });
            say("De acuerdo. Dime el n\xFAmero otra vez, o di cancelar.");
          } else say("Responde s\xED o no. \xBFGuardo el contacto?");
          return true;
        }
      }
      return false;
    };
    useVoiceCommands(kit.register, async (raw, t) => {
      var _a, _b;
      if (wizardRef.current) return wizardStep(raw, t);
      let m;
      if (m = t.match(/^(?:ahora )?(?:estoy|me encuentro) en (?:la |el |mi )?(.+)$/)) {
        const r = findRoom(ctxRooms, m[1]);
        if (r) {
          setCurrentRoom(r.name);
          routeRef.current = null;
          say(`Perfecto, est\xE1s en ${r.name}. ${r.landmarks ? `Referencias: ${r.landmarks}.` : ""} \xBFA d\xF3nde quieres ir?`);
        } else say(`No encuentro ${m[1]} en tu mapa. Tus habitaciones son: ${roomList()}.`);
        return true;
      }
      if (routeRef.current && /\b(llegue|ya llegue|ya estoy|estoy aqui|listo|siguiente|continua|sigue|si|vale|ya)\b/.test(t)) {
        stepRoute();
        return true;
      }
      if (/\b(salir|salida|puerta principal|puerta de la calle)\b/.test(t)) {
        startExit();
        return true;
      }
      if ((m = t.match(/(?:llevame|ir|guiame|quiero ir|como llego|vamos|acompaname)\s+(?:a|al|hasta)\s+(?:la |el |mi )?(.+)$/)) && !/\bcasa\b/.test(m[1])) {
        startRoute(m[1]);
        return true;
      }
      if (/\b(habitaciones|que hay|lista|mapa|cuales tengo)\b/.test(t)) {
        say(`Tu casa tiene ${rooms.length} habitaciones: ${roomList()}. Conexiones: ${conns.map((c) => `${c.fromRoom} con ${c.toRoom}`).join("; ") || "ninguna"}. Ahora est\xE1s en ${currentRoom}.`);
        return true;
      }
      if (/\breferencia/.test(t)) {
        const q = t.replace(/.*referencias? ?(de|del|en)? ?/, "");
        const r = q && findRoom(ctxRooms, q) || rooms.find((x) => x.name === currentRoom);
        say((r == null ? void 0 : r.landmarks) ? `En ${r.name}: ${r.landmarks}.${r.furniture ? ` Muebles: ${r.furniture}.` : ""}` : `En ${(_a = r == null ? void 0 : r.name) != null ? _a : currentRoom} no hay referencias guardadas todav\xEDa.`);
        return true;
      }
      if (/\bobstaculo/.test(t)) {
        say("Detente un momento y comprueba tu entorno con el bast\xF3n o tu gu\xEDa. No afirmar\xE9 que el camino est\xE1 libre si no puedo comprobarlo. Si notas algo, retrocede y verifica con calma.", { alert: true });
        return true;
      }
      if (/\b(registrar|nueva|anadir|agregar|crear|guardar)\b.*\bhabitacion\b|^registrar$/.test(t)) {
        setWizard({ kind: "room", step: "name" });
        say("Vamos a registrar una habitaci\xF3n. \xBFC\xF3mo se llama? Por ejemplo: cocina. Di cancelar si quieres dejarlo.");
        return true;
      }
      if (/\bcontacto/.test(t) && /\b(agregar|anadir|nuevo|guardar|registrar|crear)\b/.test(t)) {
        setWizard({ kind: "contact", step: "name" });
        say("Vamos a guardar un contacto de emergencia. \xBFC\xF3mo se llama?");
        return true;
      }
      if (m = t.match(/conecta(?:r)? (?:la |el )?(.+?) con (?:la |el )?(.+)$/)) {
        const a = findRoom(ctxRooms, m[1]), b = findRoom(ctxRooms, m[2]);
        if (!a || !b) say(`No encuentro ${!a ? m[1] : m[2]} en tu mapa. Tus habitaciones son: ${roomList()}.`);
        else kit.ask(`\xBFConecto ${a.name} con ${b.name}? Responde s\xED o no.`, () => void addConn(a.name, b.name));
        return true;
      }
      if (m = t.match(/(?:elimina|eliminar|borra|borrar|quita|quitar) (?:la habitacion )?(?:la |el )?(.+)$/)) {
        const r = rooms.find((x) => {
          var _a2, _b2;
          return norm(x.name) === norm((_b2 = (_a2 = findRoom(ctxRooms, m[1])) == null ? void 0 : _a2.name) != null ? _b2 : "");
        });
        if (!r) say(`No encuentro ${m[1]} en tu mapa.`);
        else kit.ask(`\xBFSeguro que quieres borrar ${r.name} de tu mapa? No se puede deshacer. Responde s\xED o no.`, () => void delRoom(r));
        return true;
      }
      if (/\b(llama|llamar|llamada)\b/.test(t)) {
        if (!contacts.length) {
          say("No tienes contactos guardados. Di agregar contacto de emergencia.");
          return true;
        }
        const c = (_b = contacts.find((x) => t.includes(norm(x.name).split(" ")[0]))) != null ? _b : contacts[0];
        kit.ask(`\xBFLlamo a ${c.name} al ${sayDigits(c.phone)}? Responde s\xED o no.`, () => callNumber(c.name, c.phone));
        return true;
      }
      if (/\bcontactos\b/.test(t)) {
        say(contacts.length ? `Tus contactos de emergencia: ${contacts.map((c) => c.name).join(", ")}. Di llamar y el nombre.` : "No tienes contactos de emergencia. Di agregar contacto de emergencia.");
        return true;
      }
      return cameraVoice(t, camRef.current, say, "Apunta hacia la habitaci\xF3n y di foto.", true);
    }, () => wizardRef.current !== null);
    const pos = (0, import_react.useMemo)(() => {
      const mp = /* @__PURE__ */ new Map();
      rooms.forEach((r, i) => {
        const ang = i / Math.max(1, rooms.length) * Math.PI * 2 - Math.PI / 2;
        mp.set(r.name, { x: 160 + Math.cos(ang) * 105, y: 110 + Math.sin(ang) * 72 });
      });
      return mp;
    }, [rooms]);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "home-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { id: "home-title", className: "text-white font-black text-2xl px-1", children: "Mi casa" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold px-1 mb-3", children: "Di \xABll\xE9vame a la cocina\xBB, \xABestoy en el ba\xF1o\xBB, \xABay\xFAdame a salir\xBB, \xABqu\xE9 habitaciones hay\xBB, \xABregistrar habitaci\xF3n\xBB o \xABagregar contacto de emergencia\xBB." }),
      wizardOn && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "glass rounded-2xl p-3 mb-3 font-black text-[#49336D]", role: "status", children: "\u{1F399}\uFE0F Registro por voz en curso\u2026 (di \xABcancelar\xBB para salir)" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "cur-room", className: "font-black text-[#49336D] block mb-1", children: "\xBFEn qu\xE9 habitaci\xF3n est\xE1s ahora?" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { id: "cur-room", value: currentRoom, onChange: (e) => {
          setCurrentRoom(e.target.value);
          say(`Perfecto, est\xE1s en ${e.target.value}. \xBFA d\xF3nde quieres ir?`);
        }, className: "field", "aria-label": "Habitaci\xF3n actual", children: rooms.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", { value: r.name, children: [
          r.name,
          r.isEntry ? " (entrada principal)" : ""
        ] }, r.id)) }),
        rooms.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { viewBox: "0 0 320 220", className: "w-full mt-3 rounded-[20px] bg-[#EDE4F8]", role: "img", "aria-label": `Mapa de tu casa: ${rooms.map((r) => r.name).join(", ")}. Conexiones: ${conns.map((c) => `${c.fromRoom} con ${c.toRoom}`).join(", ")}`, children: [
          conns.map((c) => {
            const a = pos.get(c.fromRoom), b = pos.get(c.toRoom);
            if (!a || !b) return null;
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#55BDB2", strokeWidth: "3", strokeDasharray: "6 4" }, c.id);
          }),
          rooms.map((r) => {
            const p = pos.get(r.name);
            const cur = r.name === currentRoom;
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: p.x, cy: p.y, r: cur ? 21 : 17, fill: cur ? "#55BDB2" : "#7655A6", stroke: "#fff", strokeWidth: "3" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", { x: p.x, y: p.y + 4, textAnchor: "middle", fontSize: "11", fontWeight: "800", fill: "#fff", children: r.name.slice(0, 9) }),
              r.isEntry === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", { x: p.x, y: p.y - 24, textAnchor: "middle", fontSize: "11", fontWeight: "800", fill: "#49336D", children: "\u{1F6AA} Entrada" })
            ] }, r.id);
          })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm font-bold text-[#7655A6] mt-1", children: "\u25CF Tu posici\xF3n actual \xB7 \u{1F6AA} entrada principal \xB7 l\xEDneas = conexiones registradas" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "grid grid-cols-2 gap-2 mt-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: startExit, className: "btn-primary tap py-3 px-3", "aria-label": "Ay\xFAdame a salir de casa: buscar la ruta a la puerta principal", children: "\u{1F6AA} Ay\xFAdame a salir" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => say("Detente un momento y comprueba tu entorno con tu bast\xF3n o gu\xEDa. No afirmar\xE9 que el camino est\xE1 libre si no puedo comprobarlo."), className: "chip tap bg-[#FDF0E2] text-[#8A4B12] border-2 border-[#F2C894] py-3 px-3", "aria-label": "Comprobar obst\xE1culos antes de avanzar", children: "\u26A0\uFE0F Comprobar obst\xE1culos" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mt-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "dest-room", className: "font-extrabold text-[#49336D] block mb-1", children: "\xBFA d\xF3nde quieres ir?" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { id: "dest-room", value: dest, onChange: (e) => setDest(e.target.value), className: "field flex-1", "aria-label": "Habitaci\xF3n de destino", children: rooms.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: r.name, children: r.name }, r.id)) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => startRoute(dest), className: "btn-teal tap px-4 shrink-0", "aria-label": `Guiarme desde ${currentRoom} hasta ${dest}`, children: "Guiarme" })
          ] }),
          routeText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-3 rounded-2xl bg-[#EDE4F8] border-2 border-[#DCCCF5] p-3 font-semibold", children: routeText })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "Explorar con la c\xE1mara" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[15px] font-semibold text-[#7655A6]", children: "Di \xABc\xE1mara\xBB y luego \xABfoto\xBB. No se guardan im\xE1genes, solo la descripci\xF3n." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-2", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraBox, { activeLabel: "explorar la habitaci\xF3n", ctrlRef: camRef, onCapture: (u) => void explorePhoto(u), analyzing: exBusy, analyzingLabel: "Explorando" }) }),
        exPhoto && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScanPhoto, { src: exPhoto, alt: "Fotograf\xEDa de la exploraci\xF3n", scanning: exBusy, label: "Explorando", dets: exDets }, exPhoto.length),
        explore && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "mt-3 font-semibold rounded-2xl bg-[#EDE4F8] p-3 fade-in", children: explore }, explore.length)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { onSubmit: (e) => void addRoom(e), className: "glass rounded-[26px] p-4 mt-3 space-y-3", "aria-label": "Registrar una habitaci\xF3n", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "Registrar habitaci\xF3n" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm font-semibold text-[#7655A6]", children: "Por voz: di \xABregistrar habitaci\xF3n\xBB y responde a mis preguntas." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "rn", className: "font-extrabold text-[#49336D] block mb-1", children: "Nombre (ejemplo: Cocina)" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "rn", value: rName, onChange: (e) => setRName(e.target.value), className: "field", required: true, placeholder: "Nombre de la habitaci\xF3n" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "rt", className: "font-extrabold text-[#49336D] block mb-1", children: "Tipo de espacio" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { id: "rt", value: rType, onChange: (e) => setRType(e.target.value), className: "field", children: ROOM_TYPES.map((x) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: x }, x)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "rl", className: "font-extrabold text-[#49336D] block mb-1", children: "Puntos de referencia" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "rl", value: rLand, onChange: (e) => setRLand(e.target.value), className: "field", placeholder: "Ej.: fogones a la derecha, fregadero frente a la ventana" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "rf", className: "font-extrabold text-[#49336D] block mb-1", children: "Muebles importantes" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "rf", value: rFurn, onChange: (e) => setRFurn(e.target.value), className: "field", placeholder: "Ej.: nevera, mesa, armarios" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "chip tap px-4 bg-[#EDE4F8] text-[#49336D] flex items-center gap-2 cursor-pointer w-fit", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: rEntry, onChange: (e) => setREntry(e.target.checked), className: "w-5 h-5 accent-[#7655A6]", "aria-label": "Marcar como entrada principal de la casa" }),
          "Es la entrada principal \u{1F6AA}"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "submit", className: "btn-primary tap w-full py-3", "aria-label": "Guardar esta habitaci\xF3n en mi mapa", children: "Guardar habitaci\xF3n" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "Conectar habitaciones" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm font-semibold text-[#7655A6]", children: "Por voz: \xABconectar sala con pasillo\xBB." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 mt-2 flex-wrap", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { value: fromR, onChange: (e) => setFromR(e.target.value), className: "field flex-1 min-w-[120px]", "aria-label": "Primera habitaci\xF3n de la conexi\xF3n", children: rooms.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: r.name }, r.id)) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { "aria-hidden": true, className: "font-black text-[#55BDB2]", children: "\u2194" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { value: toR, onChange: (e) => setToR(e.target.value), className: "field flex-1 min-w-[120px]", "aria-label": "Segunda habitaci\xF3n de la conexi\xF3n", children: rooms.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: r.name }, r.id)) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => void addConn(), className: "btn-teal tap px-4", "aria-label": "Conectar estas habitaciones", children: "Conectar" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", { className: "mt-3 space-y-2", children: [
          conns.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { className: "flex items-center gap-2 bg-[#EDE4F8] rounded-2xl px-3 py-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "font-bold flex-1", children: [
              c.fromRoom,
              " \u2194 ",
              c.toRoom
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => void delConn(c), className: "chip tap px-3 bg-white text-red-700", "aria-label": `Eliminar conexi\xF3n entre ${c.fromRoom} y ${c.toRoom}`, children: "Eliminar" })
          ] }, c.id)),
          conns.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { className: "font-semibold text-[#7655A6]", children: "A\xFAn no hay conexiones." })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", { className: "font-black text-[#49336D] text-lg", children: [
          "Tus habitaciones (",
          rooms.length,
          ")"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "space-y-2 mt-2", children: rooms.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { className: "bg-white/80 border-2 border-[#DCCCF5] rounded-2xl p-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-black text-[#49336D]", children: [
            r.name,
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "text-[#7655A6] font-bold text-sm", children: [
              "\xB7 ",
              r.roomType,
              r.isEntry ? " \xB7 \u{1F6AA} Entrada principal" : "",
              r.name === currentRoom ? " \xB7 \u{1F4CD} Est\xE1s aqu\xED" : ""
            ] })
          ] }),
          r.landmarks && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-sm font-semibold", children: [
            "Referencias: ",
            r.landmarks
          ] }),
          r.furniture && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-sm font-semibold", children: [
            "Muebles: ",
            r.furniture
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex gap-2 mt-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => {
              setCurrentRoom(r.name);
              say(`Ahora est\xE1s en ${r.name}. ${r.landmarks ? `Referencias: ${r.landmarks}.` : ""}`);
            }, className: "chip tap px-3 bg-[#BCE9E4] text-[#205E57] text-sm", "aria-label": `Estoy en ${r.name}`, children: "Estoy aqu\xED" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => kit.ask(`\xBFBorro ${r.name} de tu mapa?`, () => void delRoom(r)), className: "chip tap px-3 bg-white text-red-700 text-sm", "aria-label": `Eliminar ${r.name} del mapa`, children: "Eliminar" })
          ] })
        ] }, r.id)) }),
        msg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "mt-2 font-bold text-[#49336D]", children: msg })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "\u{1F198} Contactos de emergencia" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm font-semibold text-[#7655A6]", children: "Por voz: \xABagregar contacto de emergencia\xBB, \xABllamar a Mar\xEDa\xBB o, en cualquier pantalla, \xABemergencia\xBB." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "space-y-2 mt-2", children: contacts.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { className: "flex items-center gap-2 bg-[#FFF7EE] border-2 border-[#F2C894] rounded-2xl px-3 py-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "flex-1 font-bold", children: [
            c.name,
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "text-sm text-[#7655A6]", children: [
              c.relation,
              " \xB7 ",
              c.phone
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href: `tel:${c.phone.replace(/\s+/g, "")}`, className: "chip tap px-3 bg-[#49336D] text-white grid place-items-center", "aria-label": `Llamar a ${c.name} al ${c.phone}`, children: "Llamar" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: async () => {
            await apiPost({ action: "deleteContact", id: c.id });
            setContacts((cs) => cs.filter((x) => x.id !== c.id));
          }, className: "chip tap px-3 bg-white text-red-700", "aria-label": `Eliminar contacto ${c.name}`, children: "\u2715" })
        ] }, c.id)) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { onSubmit: async (e) => {
          e.preventDefault();
          if (!cName || !cPhone) return;
          await saveContact(cName, cPhone, cRel);
          say(`Contacto de emergencia guardado: ${cName}.`);
          setCName("");
          setCPhone("");
          setCRel("");
        }, className: "space-y-2 mt-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "cn", className: "sr-only", children: "Nombre del contacto de emergencia" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "cn", value: cName, onChange: (e) => setCName(e.target.value), placeholder: "Nombre", className: "field", required: true }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "cp", className: "sr-only", children: "Tel\xE9fono del contacto" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "cp", value: cPhone, onChange: (e) => setCPhone(e.target.value), placeholder: "Tel\xE9fono", className: "field", type: "tel", required: true }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "cr", className: "sr-only", children: "Relaci\xF3n con el contacto" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "cr", value: cRel, onChange: (e) => setCRel(e.target.value), placeholder: "Relaci\xF3n (hija, vecino\u2026)", className: "field" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "submit", className: "btn-primary tap w-full py-3", "aria-label": "Guardar contacto de emergencia", children: "Guardar contacto" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "rounded-[24px] p-4 mt-3 bg-[#49336D] text-white border-2 border-[#DCCCF5]/50", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-black", children: "\u{1F6E1}\uFE0F Seguridad siempre primero" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm mt-1 text-white/90", children: "TE ESCUCHO acompa\xF1a, pero nunca sustituye tu bast\xF3n blanco, tu perro gu\xEDa ni tu formaci\xF3n en orientaci\xF3n y movilidad. La c\xE1mara no garantiza distancias precisas ni detecta todos los obst\xE1culos." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => stopAll(), className: "chip tap px-4 bg-white text-[#49336D] mt-2", "aria-label": "Detener la voz", children: "\u23F9 Detener voz" })
      ] })
    ] });
  }
  var NEARBY = [["farmacia", "farmacia"], ["supermercado", "supermercado"], ["hospital", "hospital"], ["clinica", "cl\xEDnica"], ["parada", "parada de autob\xFAs"], ["paradero", "paradero"], ["cafeteria", "cafeter\xEDa"], ["banco", "banco"], ["cajero", "cajero autom\xE1tico"], ["mercado", "mercado"], ["comisaria", "comisar\xEDa"]];
  function NavigateView({ say, stopAll, kit, apiPost, dests, setDests, contacts, rooms, homeCoords: homeInit, onSaveHomeCoords }) {
    const [pos, setPos] = (0, import_react.useState)(null);
    const posRef = (0, import_react.useRef)(pos);
    posRef.current = pos;
    const [homeCoords, setHomeCoords] = (0, import_react.useState)(homeInit);
    const [err, setErr] = (0, import_react.useState)("");
    const [watching, setWatching] = (0, import_react.useState)(false);
    const watchRef = (0, import_react.useRef)(null);
    const pendingRef = (0, import_react.useRef)(null);
    const [dName, setDName] = (0, import_react.useState)("");
    const [dDetail, setDDetail] = (0, import_react.useState)("");
    const [placeName, setPlaceName] = (0, import_react.useState)("");
    const [msg, setMsg] = (0, import_react.useState)("");
    const fmtDist = (m) => m < 1e3 ? `${Math.round(m)} metros` : `${(m / 1e3).toFixed(1).replace(".", ",")} kil\xF3metros`;
    const distHome = pos && homeCoords ? haversine(pos, homeCoords) : null;
    const whereText = (p) => {
      const d = homeCoords ? haversine(p, homeCoords) : null;
      return `Tengo tu ubicaci\xF3n, con una precisi\xF3n de unos ${Math.round(p.acc)} metros${p.acc > 65 ? ", la se\xF1al es d\xE9bil y las distancias son orientativas" : ""}. ${d !== null ? `Tu casa est\xE1 a unos ${fmtDist(d)} en l\xEDnea recta.` : "Todav\xEDa no guardaste la ubicaci\xF3n de tu casa; cuando est\xE9s en casa, di guardar como mi casa."} Puedes decir: regresar a casa, compartir mi ubicaci\xF3n, o busca una farmacia.`;
    };
    const runPending = (p) => {
      const what = pendingRef.current;
      pendingRef.current = null;
      if (what === "where") say(whereText(p));
      if (what === "saveHome") saveHome(p);
      if (what === "share") void shareLoc(p);
      if (what === "home") goHome(p);
    };
    const onPos = (0, import_react.useCallback)((p) => {
      const np = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy };
      setPos(np);
      posRef.current = np;
      setErr("");
      if (pendingRef.current) runPending(np);
    }, [homeCoords]);
    const onErr = (0, import_react.useCallback)(() => {
      const m = "No pude obtener tu ubicaci\xF3n. Revisa que el GPS est\xE9 activado y que la app tenga permiso de ubicaci\xF3n.";
      setErr(m);
      if (pendingRef.current) {
        pendingRef.current = null;
        say(m, { alert: true });
      }
    }, [say]);
    const startWatch = (then) => {
      if (posRef.current) {
        pendingRef.current = then;
        runPending(posRef.current);
        return;
      }
      if (!("geolocation" in navigator)) {
        say("Este dispositivo no ofrece ubicaci\xF3n GPS.", { alert: true });
        return;
      }
      pendingRef.current = then;
      if (!watching) {
        navigator.geolocation.getCurrentPosition(onPos, onErr, { enableHighAccuracy: true, timeout: 2e4 });
        watchRef.current = navigator.geolocation.watchPosition(onPos, () => {
        }, { enableHighAccuracy: true, timeout: 25e3, maximumAge: 5e3 });
        setWatching(true);
      }
      say("Activando tu ubicaci\xF3n. Un momento.", { listen: false });
    };
    const stopWatch = () => {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
      setWatching(false);
      setPos(null);
      say("Ubicaci\xF3n detenida. Ya no sigo tu posici\xF3n.");
    };
    (0, import_react.useEffect)(() => () => {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    }, []);
    const saveHome = (p) => {
      const c = { lat: p.lat, lng: p.lng };
      onSaveHomeCoords(c);
      setHomeCoords(c);
      setMsg("\u{1F3E0} Casa guardada en este dispositivo.");
      playSound("success", defaultSettings);
      say("Listo, guard\xE9 esta ubicaci\xF3n como tu casa. Cuando est\xE9s fuera, di regresar a casa o cu\xE1nto falta.");
    };
    const openMaps = (url, what) => {
      if (openExternal(url)) say(`Abr\xED ${what} en Google Maps. Cuando vuelvas a esta app, seguir\xE9 aqu\xED.`);
      else kit.needTap(`Para abrir ${what} en el mapa necesito un toque.`, () => {
        openExternal(url);
        say(`Abr\xED ${what}. Cuando vuelvas, seguir\xE9 aqu\xED.`);
      });
    };
    const goHome = (p) => {
      if (!homeCoords) {
        say("Para regresar necesito la ubicaci\xF3n de tu casa. Cuando est\xE9s en casa, di guardar como mi casa.");
        return;
      }
      const d = p ? haversine(p, homeCoords) : null;
      const url = `https://www.google.com/maps/dir/?api=1&destination=${homeCoords.lat},${homeCoords.lng}&travelmode=walking`;
      kit.ask(
        `${d !== null ? `Tu casa est\xE1 a unos ${fmtDist(d)} en l\xEDnea recta.` : "Vamos a casa."} En cada cruce, detente y comprueba con tus habilidades. \xBFQuieres que abra la ruta a pie en Google Maps, con indicaciones habladas? Responde s\xED o no.`,
        () => openMaps(url, "la ruta a tu casa"),
        () => say("De acuerdo. Preg\xFAntame cu\xE1nto falta cuando quieras y te digo la distancia.")
      );
    };
    const shareLoc = async (p) => {
      var _a;
      const text = `Estoy aqu\xED (precisi\xF3n \xB1${Math.round(p.acc)} m): https://maps.google.com/?q=${p.lat},${p.lng}`;
      const r = await shareText(text, "Mi ubicaci\xF3n \u2014 TE ESCUCHO");
      if (r === "ok") say("Abr\xED el men\xFA para compartir tu ubicaci\xF3n. Elige la aplicaci\xF3n con la que quieres enviarla.");
      else if (r === "gesture") kit.needTap("Para compartir tu ubicaci\xF3n necesito un toque.", () => {
        var _a2;
        void ((_a2 = navigator.share) == null ? void 0 : _a2.call(navigator, { title: "Mi ubicaci\xF3n", text }).catch(() => {
        }));
      });
      else if (r === "cancel") say("No se comparti\xF3 la ubicaci\xF3n.");
      else {
        await ((_a = navigator.clipboard) == null ? void 0 : _a.writeText(text).catch(() => {
        }));
        setMsg("Ubicaci\xF3n copiada al portapapeles.");
        say("Copi\xE9 tu ubicaci\xF3n. Puedes pegarla en tu aplicaci\xF3n de mensajes.");
      }
    };
    const searchPlace = (q) => {
      const p = posRef.current;
      const url = p ? `https://www.google.com/maps/search/${encodeURIComponent(q)}/@${p.lat},${p.lng},16z` : `https://www.google.com/maps/search/${encodeURIComponent(`${q} cerca de m\xED`)}`;
      openMaps(url, `la b\xFAsqueda de ${q} cerca de ti`);
    };
    useVoiceCommands(kit.register, async (_raw, t) => {
      let m;
      if (/\b(deten|detener|apaga|apagar|desactiva|quita)\b.*\b(ubicacion|gps)\b/.test(t)) {
        stopWatch();
        return true;
      }
      if (/\b(guarda|guardar|guardala)\b.*\bcasa\b|\b(esta|aqui) es mi casa\b|\bvivo aqui\b/.test(t)) {
        startWatch("saveHome");
        return true;
      }
      if (/\bcompart/.test(t) || /\b(envia|enviar|manda|mandar)\b.*\bubicacion\b/.test(t)) {
        startWatch("share");
        return true;
      }
      if (/\b(regresar|volver|ir|llevame|vamos)\b.*\bcasa\b|\bregreso\b/.test(t)) {
        if (posRef.current || !homeCoords) goHome(posRef.current);
        else startWatch("home");
        return true;
      }
      if (/\b(cuanto falta|distancia|que tan lejos|cuanto me falta|lejos)\b/.test(t)) {
        if (!homeCoords) say("Todav\xEDa no guardaste tu casa. Cuando est\xE9s en casa, di guardar como mi casa.");
        else if (posRef.current) say(`Faltan unos ${fmtDist(haversine(posRef.current, homeCoords))} en l\xEDnea recta. El GPS no mide desv\xEDos ni cruces: avanza con calma.`);
        else startWatch("where");
        return true;
      }
      if (/\b(donde estoy|ubicacion|gps|activa|activar|posicion|localizame)\b/.test(t)) {
        startWatch("where");
        return true;
      }
      if (m = t.match(/(?:guarda|guardar) (?:el |un )?destino (.+)$/)) {
        const name = capFirst(m[1]);
        await apiPost({ action: "addDestination", name, detail: "" });
        setDests((ds) => [...ds, { id: Date.now(), name, detail: "" }]);
        say(`Guard\xE9 el destino ${name}.`);
        return true;
      }
      if (/\bdestinos\b/.test(t)) {
        say(dests.length ? `Tus destinos guardados: ${dests.map((d) => d.name).join(", ")}. Di busca y el nombre para abrirlo en el mapa.` : "No tienes destinos guardados. Di, por ejemplo: guardar destino centro de salud.");
        return true;
      }
      if (m = t.match(/(?:busca|buscar|buscame|encuentra|donde hay|quiero ir a|llevame a|necesito)\s+(?:una |un |el |la |algun |alguna |unos |unas )?(.+)$/)) {
        searchPlace(m[1]);
        return true;
      }
      const near = NEARBY.find(([k]) => t.includes(k));
      if (near) {
        searchPlace(near[1]);
        return true;
      }
      if (/\b(mapa|maps)\b/.test(t)) {
        const p = posRef.current;
        openMaps(p ? `https://maps.google.com/?q=${p.lat},${p.lng}` : "https://maps.google.com", "tu posici\xF3n");
        return true;
      }
      return false;
    });
    const nearbyLinks = pos ? NEARBY.slice(0, 6).map(([, label]) => [label, `https://www.google.com/maps/search/${encodeURIComponent(label)}/@${pos.lat},${pos.lng},16z`]) : [];
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "nav-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { id: "nav-title", className: "text-white font-black text-2xl px-1", children: "Orientaci\xF3n en la calle" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold px-1 mb-3", children: "Di \xABd\xF3nde estoy\xBB, \xABregresar a casa\xBB, \xABcu\xE1nto falta\xBB, \xABguardar como mi casa\xBB, \xABcompartir mi ubicaci\xF3n\xBB o \xABbusca una farmacia\xBB. El GPS orienta, pero no garantiza cruces seguros." }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4", children: [
        !watching ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => startWatch("where"), className: "btn-primary tap w-full py-3.5 text-lg", "aria-label": "Activar mi ubicaci\xF3n GPS", children: "\u{1F4CD} Activar mi ubicaci\xF3n" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: stopWatch, className: "chip tap w-full py-3.5 bg-[#FDF0E2] text-[#8A4B12] border-2 border-[#F2C894] font-black", "aria-label": "Detener la ubicaci\xF3n en vivo", children: "\u23F9 Detener ubicaci\xF3n en vivo" }),
        err && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "alert", className: "mt-3 rounded-2xl bg-[#FFF1E6] border-2 border-[#F2C894] px-4 py-3 font-bold text-[#7A3B12]", children: err }),
        pos ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mt-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-black text-[#49336D] text-lg", children: "Est\xE1s aproximadamente aqu\xED" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-semibold", children: [
            "Latitud ",
            pos.lat.toFixed(5),
            " \xB7 Longitud ",
            pos.lng.toFixed(5),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
            "Precisi\xF3n del GPS: \xB1",
            Math.round(pos.acc),
            " metros ",
            pos.acc > 65 ? "(se\xF1al d\xE9bil)" : "(buena se\xF1al)"
          ] }),
          distHome !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-black text-[#205E57] mt-1", children: [
            "Tu casa est\xE1 a unos ",
            fmtDist(distHome),
            " en l\xEDnea recta."
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-2 mt-3", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => say(whereText(pos)), className: "chip tap px-4 bg-[#49336D] text-white", "aria-label": "Escuchar d\xF3nde estoy", children: "\u{1F50A} \xBFD\xF3nde estoy?" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => saveHome(pos), className: "chip tap px-4 bg-[#BCE9E4] text-[#205E57]", "aria-label": "Guardar esta ubicaci\xF3n como mi casa", children: "\u{1F3E0} Guardar como mi casa" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => void shareLoc(pos), className: "chip tap px-4 bg-[#EDE4F8] text-[#49336D]", "aria-label": "Compartir mi ubicaci\xF3n con un contacto", children: "\u2197 Compartir ubicaci\xF3n" })
          ] }),
          msg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-bold text-[#49336D] mt-2", children: msg })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-semibold text-[#7655A6] mt-3", children: "Sin ubicaci\xF3n activa todav\xEDa. Di \xABd\xF3nde estoy\xBB." })
      ] }),
      pos && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "Lugares cercanos" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm font-semibold text-[#7655A6]", children: "Por voz: \xABbusca una farmacia\xBB, \xABbusca un banco\xBB\u2026" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2 mt-2", children: nearbyLinks.map(([label, url]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", { href: url, target: "_blank", rel: "noreferrer", className: "chip tap px-4 bg-[#EDE4F8] text-[#49336D] grid place-items-center", "aria-label": `Buscar ${label} cerca de m\xED en el mapa`, children: [
          "\u{1F4CD} ",
          capFirst(label)
        ] }, label)) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { onSubmit: (e) => {
          e.preventDefault();
          if (placeName.trim()) searchPlace(placeName.trim());
        }, className: "flex gap-2 mt-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "place", className: "sr-only", children: "Buscar un lugar cerca" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "place", value: placeName, onChange: (e) => setPlaceName(e.target.value), placeholder: "Buscar un lugar: biblioteca, banco\u2026", className: "field flex-1" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "submit", className: "btn-teal tap px-4 shrink-0", "aria-label": "Buscar este lugar en el mapa", children: "Buscar" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "\xABQuiero regresar a casa\xBB" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[15px] font-semibold mt-1", children: homeCoords ? `Tu casa est\xE1 guardada. ${distHome !== null ? `Est\xE1s a unos ${fmtDist(distHome)}. ` : ""}Di \xABregresar a casa\xBB y te ofrezco abrir la ruta a pie en Google Maps.` : "Todav\xEDa no has guardado la ubicaci\xF3n de tu casa. Cuando est\xE9s en casa, di \xABguardar como mi casa\xBB." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2 mt-2", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => posRef.current || !homeCoords ? goHome(posRef.current) : startWatch("home"), className: "btn-primary tap px-4 py-3", "aria-label": "Iniciar regreso a casa", children: "\u{1F3E0} Regresar a casa" }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4 mt-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "Destinos guardados" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", { className: "space-y-2 mt-2", children: [
          dests.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { className: "flex items-center gap-2 bg-[#EDE4F8] rounded-2xl px-3 py-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "flex-1 font-bold", children: [
              d.name,
              d.detail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "block text-sm font-semibold text-[#7655A6]", children: d.detail })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => searchPlace(d.detail || d.name), className: "chip tap px-3 bg-white text-[#49336D]", "aria-label": `Abrir ${d.name} en el mapa`, children: "\u{1F5FA}\uFE0F Ir" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: async () => {
              await apiPost({ action: "deleteDestination", id: d.id });
              setDests((ds) => ds.filter((x) => x.id !== d.id));
            }, className: "chip tap px-3 bg-white text-red-700", "aria-label": `Eliminar destino ${d.name}`, children: "\u2715" })
          ] }, d.id)),
          dests.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { className: "font-semibold text-[#7655A6]", children: "Sin destinos guardados. Di \xABguardar destino centro de salud\xBB." })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { onSubmit: async (e) => {
          e.preventDefault();
          if (!dName.trim()) return;
          await apiPost({ action: "addDestination", name: dName, detail: dDetail });
          setDests((ds) => [...ds, { id: Date.now(), name: dName, detail: dDetail }]);
          say(`Destino ${dName} guardado.`);
          setDName("");
          setDDetail("");
        }, className: "space-y-2 mt-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "dn", className: "sr-only", children: "Nombre del destino" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "dn", value: dName, onChange: (e) => setDName(e.target.value), placeholder: "Nombre: Centro de salud, casa de Mar\xEDa\u2026", className: "field", required: true }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "dd", className: "sr-only", children: "Detalle o direcci\xF3n del destino" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "dd", value: dDetail, onChange: (e) => setDDetail(e.target.value), placeholder: "Detalle o direcci\xF3n (opcional)", className: "field" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "submit", className: "btn-primary tap w-full py-3", "aria-label": "Guardar este destino", children: "Guardar destino" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "rounded-[24px] p-4 mt-3 bg-[#49336D] text-white border-2 border-[#DCCCF5]/50", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-black", children: "\u26A0\uFE0F L\xEDmites honestos del GPS" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm mt-1 text-white/90", children: "El GPS no garantiza cruces seguros ni rutas accesibles. No sustituye bast\xF3n, perro gu\xEDa ni formaci\xF3n en orientaci\xF3n y movilidad." }),
        contacts[0] && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", { href: `tel:${contacts[0].phone.replace(/\s+/g, "")}`, className: "chip tap px-4 bg-white text-[#49336D] inline-grid place-items-center mt-2", "aria-label": `Llamar a mi contacto de emergencia ${contacts[0].name}`, children: [
          "\u{1F198} Llamar a ",
          contacts[0].name
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => stopAll(), className: "chip tap px-4 bg-white/15 text-white border border-white/40 mt-2 ml-2", "aria-label": "Detener la voz", children: "\u23F9 Detener" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "sr-only", children: [
        "Habitaciones registradas: ",
        rooms.map((r) => r.name).join(", ")
      ] })
    ] });
  }
  function MessagesView({ settings, say, kit, interim, apiPost, contacts }) {
    const [to, setTo] = (0, import_react.useState)("");
    const [body, setBody] = (0, import_react.useState)("");
    const [sent, setSent] = (0, import_react.useState)("");
    const awaitRef = (0, import_react.useRef)(null);
    const [awaiting, setAwaiting] = (0, import_react.useState)(null);
    const setAwait = (a) => {
      awaitRef.current = a;
      setAwaiting(a);
    };
    const bodyRef = (0, import_react.useRef)(body);
    bodyRef.current = body;
    const dictate = (append = false) => {
      if (!append) setBody("");
      setAwait("body");
      say(append ? "Te escucho, contin\xFAa con tu mensaje." : `${to ? `Mensaje para ${to}. ` : ""}Te escucho. Dicta tu mensaje.`);
    };
    const doSend = async () => {
      var _a;
      const text = bodyRef.current;
      const contact = to ? contacts.find((c) => norm(c.name).includes(norm(to)) || norm(to).includes(norm(c.name))) : void 0;
      void apiPost({ action: "addHistory", kind: "mensaje", title: `Mensaje para ${to || "contacto"}`, content: text });
      const done = (how) => {
        setSent(`Mensaje para ${to || "tu contacto"}: \u201C${text}\u201D. ${how}`);
        playSound("success", settings);
        buzzKind.success(settings);
      };
      if (contact) {
        done("Se abri\xF3 tu aplicaci\xF3n de SMS con el mensaje listo.");
        say(`Abro tus mensajes con el texto listo para ${contact.name}. Solo falta pulsar enviar en esa aplicaci\xF3n; Android no permite que otra app lo env\xEDe sola.`, {
          listen: false,
          onDone: () => {
            window.location.href = `sms:${contact.phone.replace(/[^\d+]/g, "")}?body=${encodeURIComponent(text)}`;
          }
        });
        return;
      }
      const r = await shareText(text, "Mensaje enviado con TE ESCUCHO");
      if (r === "ok") {
        done("Se abri\xF3 el men\xFA para compartir.");
        say("Abr\xED el men\xFA para compartir. Elige WhatsApp, SMS o correo para enviarlo.");
      } else if (r === "gesture") kit.needTap("Para abrir el men\xFA de compartir necesito un toque.", () => {
        var _a2;
        void ((_a2 = navigator.share) == null ? void 0 : _a2.call(navigator, { title: "Mensaje", text }).then(() => done("Compartido."), () => {
        }));
      });
      else if (r === "cancel") say("No se envi\xF3. Tu mensaje sigue aqu\xED. Di enviar para intentarlo de nuevo.");
      else {
        await ((_a = navigator.clipboard) == null ? void 0 : _a.writeText(text).catch(() => {
        }));
        done("Copiado al portapapeles.");
        say("En este dispositivo no puedo abrir el men\xFA de compartir, as\xED que copi\xE9 el mensaje. Puedes pegarlo en tu aplicaci\xF3n de mensajes.");
      }
    };
    const askSend = () => {
      const b = bodyRef.current;
      if (!b.trim()) {
        say("Todav\xEDa no hay mensaje. Di dictar para escribirlo.");
        return;
      }
      kit.ask(`\xBFEnv\xEDo este mensaje${to ? ` para ${to}` : ""}? Dice: ${b}. Responde s\xED o no.`, () => void doSend(), () => say("No lo envi\xE9. Tu mensaje sigue aqu\xED. Puedes decir a\xF1adir m\xE1s, borrar o enviar."));
    };
    useVoiceCommands(kit.register, async (raw, t) => {
      var _a;
      if (awaitRef.current === "body") {
        if (/^(cancelar|cancela)$/.test(t)) {
          setAwait(null);
          say("Dictado cancelado. Di dictar para empezar de nuevo.");
          return true;
        }
        const added = raw.trim();
        const nb = bodyRef.current ? `${bodyRef.current} ${added}` : capFirst(added);
        setBody(nb);
        bodyRef.current = nb;
        setAwait(null);
        say(`Escrib\xED: ${added}. Di enviar, escuchar, a\xF1adir m\xE1s, o borrar.`);
        return true;
      }
      if (awaitRef.current === "to") {
        const name = capFirst(raw.replace(/^(es )?(para )?/i, "").trim());
        setTo(name);
        setAwait("body");
        say(`Mensaje para ${name}. Te escucho, dicta tu mensaje.`);
        return true;
      }
      let m;
      if (m = raw.match(/^\s*(?:es\s+)?para\s+(.+)$/i)) {
        const name = capFirst(m[1].replace(/[.]$/, "").trim());
        setTo(name);
        if (!bodyRef.current) {
          setAwait("body");
          say(`Mensaje para ${name}. Te escucho, dicta tu mensaje.`);
        } else say(`Ahora el mensaje es para ${name}. Di enviar cuando quieras.`);
        return true;
      }
      if (/\b(destinatario|a quien)\b/.test(t)) {
        setAwait("to");
        say("\xBFPara qui\xE9n es el mensaje?");
        return true;
      }
      if (/\b(anadir|agregar|anade|agrega|continuar|añadir)\b/.test(t)) {
        dictate(true);
        return true;
      }
      if (/\b(dictar|dicta|escribir|nuevo|redactar|otro)\b/.test(t)) {
        dictate(false);
        return true;
      }
      if (/\b(escuchar|leer|lee|leelo|repasar|como quedo)\b/.test(t)) {
        say(bodyRef.current ? `Tu mensaje${to ? ` para ${to}` : ""} dice: ${bodyRef.current}. Di enviar, a\xF1adir m\xE1s o borrar.` : "A\xFAn no hay mensaje. Di dictar.");
        return true;
      }
      if (/\b(enviar|envia|envialo|mandar|manda|mandalo)\b/.test(t)) {
        askSend();
        return true;
      }
      if (/\b(borrar|borra|borralo|eliminar|limpiar)\b/.test(t)) {
        kit.ask("\xBFBorro el mensaje? Responde s\xED o no.", () => {
          setBody("");
          bodyRef.current = "";
          setSent("");
          say("Mensaje borrado. Di dictar para escribir otro.");
        });
        return true;
      }
      if (/\bcopiar\b/.test(t)) {
        await ((_a = navigator.clipboard) == null ? void 0 : _a.writeText(bodyRef.current).catch(() => {
        }));
        say("Mensaje copiado.");
        return true;
      }
      return false;
    }, () => awaitRef.current !== null);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "msg-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { id: "msg-title", className: "text-white font-black text-2xl px-1", children: "Mensajes" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold px-1 mb-3", children: "Di \xABpara Mar\xEDa\xBB, luego dicta tu mensaje. Despu\xE9s: \xABescuchar\xBB, \xABenviar\xBB, \xABa\xF1adir m\xE1s\xBB o \xABborrar\xBB. Nunca env\xEDo nada sin tu \xABs\xED\xBB." }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4 space-y-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "m-to", className: "font-extrabold text-[#49336D] block mb-1", children: "\xBFPara qui\xE9n es?" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "m-to", value: to, onChange: (e) => setTo(e.target.value), className: "field", placeholder: "Nombre del contacto (ej.: Mar\xEDa)" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "m-body", className: "font-extrabold text-[#49336D] block mb-1", children: "Tu mensaje" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { id: "m-body", value: body, onChange: (e) => setBody(e.target.value), rows: 4, className: "field", placeholder: "Di \xABdictar\xBB y habla, o escribe aqu\xED\u2026", "aria-describedby": "m-hint" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { id: "m-hint", className: "text-sm font-semibold text-[#7655A6] mt-1", children: awaiting === "body" ? `\u{1F399}\uFE0F Dictando\u2026 ${interim}` : `${body.length} caracteres.` })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => dictate(Boolean(body)), className: `tap rounded-[20px] font-black text-white shadow ${awaiting === "body" ? "bg-[#55BDB2] animate-pulse" : "bg-[#49336D]"}`, "aria-label": "Dictar el mensaje con tu voz", children: awaiting === "body" ? "\u{1F534} Escuchando\u2026" : "\u{1F399}\uFE0F Dictar mensaje" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => body.trim() && say(`Tu mensaje para ${to || "tu contacto"} dice: ${body}`), disabled: !body.trim(), className: "btn-teal tap disabled:opacity-50", "aria-label": "Escuchar el mensaje en voz alta", children: "\u{1F50A} Escuchar mensaje" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: async () => {
            var _a;
            await ((_a = navigator.clipboard) == null ? void 0 : _a.writeText(body).catch(() => {
            }));
            say("Mensaje copiado.");
          }, disabled: !body.trim(), className: "chip tap bg-[#EDE4F8] text-[#49336D] disabled:opacity-50", "aria-label": "Copiar el mensaje", children: "\u{1F4CB} Copiar" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => {
            setBody("");
            setSent("");
          }, className: "chip tap bg-white text-red-700 border-2 border-[#DCCCF5]", "aria-label": "Borrar el mensaje", children: "\u{1F5D1}\uFE0F Borrar" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", disabled: !body.trim(), onClick: askSend, className: "btn-primary tap w-full py-3.5 text-lg disabled:opacity-50", "aria-label": "Revisar y confirmar el env\xEDo del mensaje", children: "Enviar mensaje\u2026" }),
        sent && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "rounded-2xl bg-[#E6F7F4] border-2 border-[#BCE9E4] px-4 py-3 font-bold text-[#205E57]", children: sent }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm font-semibold text-[#7655A6]", children: "Si el destinatario es uno de tus contactos de emergencia, abro tus SMS con el texto listo. Si no, el men\xFA de compartir (WhatsApp, SMS, correo\u2026)." })
      ] })
    ] });
  }
  function LearnView({ settings, say, stopAll, kit }) {
    const [current, setCurrent] = (0, import_react.useState)(null);
    const [cat, setCat] = (0, import_react.useState)("Todo");
    const cats = ["Todo", ...Array.from(new Set(LEARNING.map((l) => l.category)))];
    const list = LEARNING.filter((l) => cat === "Todo" || l.category === cat);
    const play = (id) => {
      const idx = LEARNING.findIndex((l) => l.id === id);
      const item = LEARNING[idx];
      setCurrent(id);
      playSound("open", settings);
      say(`${item.title}. ${item.text} Fin. ${idx + 1 < LEARNING.length ? "Di siguiente para el pr\xF3ximo audio, " : ""}di otro n\xFAmero, o men\xFA para volver.`);
    };
    useVoiceCommands(kit.register, async (raw, t) => {
      const n = parseNumber(raw);
      if (n && n >= 1 && n <= LEARNING.length) {
        play(LEARNING[n - 1].id);
        return true;
      }
      if (n) {
        say(`Tengo ${LEARNING.length} audios. Di un n\xFAmero del uno al ${LEARNING.length}.`);
        return true;
      }
      const idx = current ? LEARNING.findIndex((l) => l.id === current) : -1;
      if (/\b(siguiente|otro|proximo)\b/.test(t)) {
        play(LEARNING[(idx + 1) % LEARNING.length].id);
        return true;
      }
      if (/\bresumen\b/.test(t) && idx >= 0) {
        say(`${LEARNING[idx].text.slice(0, 220)}\u2026 Di repite o siguiente.`);
        return true;
      }
      if (/\b(lista|cuales|que hay|titulos)\b/.test(t)) {
        say(viewPrompt("learn", { mode: "guiado", currentRoom: "", rooms: [], historyCount: 0 }));
        return true;
      }
      const byWord = LEARNING.find((l) => norm(l.title).split(" ").some((w2) => w2.length > 4 && t.includes(w2)) || t.includes(norm(l.category)));
      if (byWord) {
        play(byWord.id);
        return true;
      }
      return false;
    });
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "learn-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { id: "learn-title", className: "text-white font-black text-2xl px-1", children: "Aprender y escuchar" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold px-1 mb-3", children: "Di el n\xFAmero del audio que quieres escuchar, \xABsiguiente\xBB o \xABresumen\xBB." }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2 mb-3", role: "group", "aria-label": "Filtrar por categor\xEDa", children: cats.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => setCat(c), "aria-pressed": cat === c, className: `chip tap px-4 ${cat === c ? "bg-[#55BDB2] text-white" : "bg-white/90 text-[#49336D]"}`, children: c }, c)) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "space-y-3", children: list.map((l, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", { className: "glass rounded-[24px] p-4 card-in", style: { animationDelay: `${i * 0.07}s` }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs font-black tracking-wide text-[#55BDB2]", children: [
          LEARNING.indexOf(l) + 1,
          " \xB7 ",
          l.category.toUpperCase(),
          " \xB7 ",
          l.minutes,
          " MIN"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg leading-snug mt-0.5", children: l.title }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[15px] mt-1 line-clamp-3", children: l.text }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-2 mt-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => play(l.id), className: "btn-primary tap px-4 py-2.5", "aria-label": `Reproducir: ${l.title}`, children: current === l.id ? "\u{1F50A} Reproduciendo\u2026" : "\u25B6 Reproducir" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => {
            stopAll();
            setCurrent(null);
          }, className: "chip tap px-4 bg-white text-[#49336D] border-2 border-[#DCCCF5]", "aria-label": "Pausar la reproducci\xF3n", children: "\u23F8 Pausar" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => say(l.text.slice(0, 220) + "\u2026"), className: "chip tap px-4 bg-[#BCE9E4] text-[#205E57]", "aria-label": `Escuchar resumen de: ${l.title}`, children: "Resumen" })
        ] })
      ] }, l.id)) })
    ] });
  }
  function HistoryView({ history, setHistory, settings, say, stopAll, kit, apiPost, onClearChats }) {
    const [filter, setFilter] = (0, import_react.useState)("Todo");
    const idxRef = (0, import_react.useRef)(-1);
    const kinds = ["Todo", ...Array.from(new Set(history.map((h) => h.kind)))];
    const list = history.filter((h) => filter === "Todo" || h.kind === filter);
    const remove = async (h) => {
      await apiPost({ action: "deleteHistory", id: h.id });
      setHistory((hs) => hs.filter((x) => x.id !== h.id));
      say(`He eliminado ${h.title} del historial.`);
    };
    const clearAll = async () => {
      await apiPost({ action: "clearHistory" });
      setHistory([]);
      idxRef.current = -1;
      playSound("success", settings);
      say("Historial eliminado. Tu espacio est\xE1 limpio.");
    };
    const readAt = (i) => {
      if (!history.length) {
        say("El historial est\xE1 vac\xEDo.");
        return;
      }
      if (i >= history.length) {
        say("No hay m\xE1s registros. Di anterior, o men\xFA para volver.");
        return;
      }
      if (i < 0) {
        say("Ese era el primero. Di siguiente.");
        return;
      }
      idxRef.current = i;
      const h = history[i];
      say(`Registro ${i + 1} de ${history.length}. ${h.kind}: ${h.title}. ${h.content}. Di siguiente, anterior, o borrar este.`);
    };
    useVoiceCommands(kit.register, async (_raw, t) => {
      if (/\b(borrar|borra|eliminar|elimina)\b.*\btodo\b/.test(t)) {
        kit.ask("\xBFBorro todo el historial? No se puede deshacer. Responde s\xED o no.", () => void clearAll());
        return true;
      }
      if (/\b(borrar|borra|eliminar|elimina)\b.*\bconversaciones\b/.test(t)) {
        kit.ask("\xBFBorro las conversaciones guardadas? Responde s\xED o no.", () => {
          void onClearChats().then(() => say("Conversaciones eliminadas."));
        });
        return true;
      }
      if (/\b(borrar|borra|eliminar|elimina)\b/.test(t)) {
        const h = history[idxRef.current];
        if (!h) {
          say("Primero di escuchar para elegir un registro.");
          return true;
        }
        kit.ask(`\xBFBorro ${h.title}? Responde s\xED o no.`, () => void remove(h));
        return true;
      }
      if (/\b(siguiente|otro|proximo)\b/.test(t)) {
        readAt(idxRef.current + 1);
        return true;
      }
      if (/\banterior\b/.test(t)) {
        readAt(idxRef.current - 1);
        return true;
      }
      if (/\b(escuchar|escuchalo|ultimo|reciente|empezar|oir)\b/.test(t)) {
        readAt(0);
        return true;
      }
      if (/\b(cuantos|cuantas)\b/.test(t)) {
        say(`Tienes ${history.length} registros.`);
        return true;
      }
      return false;
    });
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "hist-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { id: "hist-title", className: "text-white font-black text-2xl px-1", children: "Historial" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold px-1 mb-3", children: "Di \xABescuchar\xBB, \xABsiguiente\xBB, \xABanterior\xBB, \xABborrar este\xBB o \xABborrar todo\xBB." }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2 mb-3", role: "group", "aria-label": "Filtrar historial", children: kinds.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => setFilter(k), "aria-pressed": filter === k, className: `chip tap px-4 ${filter === k ? "bg-[#55BDB2] text-white" : "bg-white/90 text-[#49336D]"}`, children: k }, k)) }),
      list.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-6 text-center", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-4xl", "aria-hidden": true, children: "\u{1F558}" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-black text-[#49336D] mt-2", children: "Todav\xEDa no hay registros aqu\xED." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-semibold text-[#7655A6]", children: "Cuando leas un texto o reconozcas un objeto, quedar\xE1 guardado para escucharlo de nuevo." })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "space-y-3", children: list.map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { className: "glass rounded-[22px] p-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs font-black text-[#55BDB2]", children: [
          h.kind.toUpperCase(),
          h.createdAt ? ` \xB7 ${new Date(h.createdAt).toLocaleString("es-ES")}` : ""
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-black text-[#49336D] mt-0.5", children: h.title }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[15px] mt-1 line-clamp-3", children: h.content }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-2 mt-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => say(`${h.title}. ${h.content}`), className: "chip tap px-4 bg-[#49336D] text-white", "aria-label": `Escuchar de nuevo: ${h.title}`, children: "\u{1F50A} Escuchar" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => void remove(h), className: "chip tap px-4 bg-white text-red-700 border-2 border-[#DCCCF5]", "aria-label": `Eliminar del historial: ${h.title}`, children: "\u{1F5D1}\uFE0F Eliminar" })
        ] })
      ] }, h.id)) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-2 mt-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => kit.ask("\xBFBorro todo el historial? Responde s\xED o no.", () => void clearAll()), disabled: !history.length, className: "chip tap px-4 bg-[#FDF0E2] text-[#8A4B12] border-2 border-[#F2C894] disabled:opacity-50", "aria-label": "Borrar todo el historial", children: "\u{1F5D1}\uFE0F Borrar todo el historial" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: async () => {
          await onClearChats();
          say("Conversaciones anteriores eliminadas.");
        }, className: "chip tap px-4 bg-white/90 text-[#49336D]", "aria-label": "Borrar las conversaciones guardadas", children: "Borrar conversaciones" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => stopAll(), className: "chip tap px-4 bg-white/90 text-[#49336D]", "aria-label": "Detener la voz", children: "\u23F9 Detener voz" })
      ] })
    ] });
  }
  function HelpView({ settings, onGo }) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "help-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { id: "help-title", className: "text-white font-black text-2xl px-1", children: "Ayuda" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold px-1 mb-3", children: "Di el n\xFAmero de la opci\xF3n. En cualquier momento: \xABmen\xFA\xBB, \xABopciones\xBB, \xABrepite\xBB, \xABdetente\xBB, \xABm\xE1s despacio\xBB, \xABemergencia\xBB, \xABdu\xE9rmete\xBB." }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "space-y-3", children: MENU.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[22px] p-4 flex items-center gap-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-10 h-10 rounded-full bg-[#49336D] text-white font-black grid place-items-center shrink-0", "aria-hidden": true, children: m.n }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-black text-[#49336D]", children: [
            MODULE_ICONS[m.view],
            " ",
            m.name
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[15px] font-semibold", children: capFirst(m.desc) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => onGo(m.view), className: "chip tap px-4 bg-[#49336D] text-white shrink-0", "aria-label": `Ir a ${m.name}`, children: "Ir" })
      ] }, m.view)) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-white/80 text-sm font-semibold mt-3 px-1", children: [
        "Modo actual: ",
        settings.mode,
        ". Dime \xABmodo guiado\xBB, \xABmodo independiente\xBB o \xABmodo experto\xBB."
      ] })
    ] });
  }
  function SettingsView({ settings, updateSettings, say, stopAll, kit, onBack, onAccount, hasSession, contacts, setContacts, apiPost, listen }) {
    const [cName, setCName] = (0, import_react.useState)("");
    const [cPhone, setCPhone] = (0, import_react.useState)("");
    const [permMsg, setPermMsg] = (0, import_react.useState)("");
    const [voices, setVoices] = (0, import_react.useState)([]);
    (0, import_react.useEffect)(() => {
      if (!("speechSynthesis" in window)) return;
      const load = () => setVoices(window.speechSynthesis.getVoices().filter((v) => {
        var _a;
        return (_a = v.lang) == null ? void 0 : _a.toLowerCase().startsWith("es");
      }));
      load();
      window.speechSynthesis.onvoiceschanged = load;
      return () => {
        window.speechSynthesis.onvoiceschanged = null;
      };
    }, []);
    const testVoice = () => say(`Hola, soy ${ASSISTANT}. As\xED suena mi voz con tus ajustes actuales. \xBFQuieres cambiar algo m\xE1s?`);
    useVoiceCommands(kit.register, async (_raw, t) => {
      if (/\b(prueba|probar)\b/.test(t)) {
        testVoice();
        return true;
      }
      if (/\bcontacto/.test(t)) {
        say("Los contactos de emergencia se a\xF1aden en Mi casa. Di men\xFA, luego cuatro, y despu\xE9s agregar contacto de emergencia.");
        return true;
      }
      if (/\b(como estoy|ajustes actuales|configuracion actual)\b/.test(t)) {
        say(`Velocidad ${settings.rate.toFixed(1).replace(".", ",")}, volumen ${Math.round(settings.volume * 100)} por ciento, voz ${settings.voiceGender}, modo ${settings.mode}, sonidos ${settings.soundOn ? "activados" : "desactivados"}, vibraci\xF3n ${settings.vibration ? "activada" : "desactivada"}.`);
        return true;
      }
      return false;
    });
    const askPerm = async (kind) => {
      setPermMsg("");
      try {
        if (kind === "mic") {
          const s = await navigator.mediaDevices.getUserMedia({ audio: true });
          s.getTracks().forEach((t) => t.stop());
          setPermMsg("\u2705 Micr\xF3fono permitido.");
          say("Micr\xF3fono permitido.");
        }
        if (kind === "camera") {
          const s = await navigator.mediaDevices.getUserMedia({ video: true });
          s.getTracks().forEach((t) => t.stop());
          setPermMsg("\u2705 C\xE1mara permitida.");
          say("C\xE1mara permitida.");
        }
        if (kind === "location") {
          navigator.geolocation.getCurrentPosition(() => {
            setPermMsg("\u2705 Ubicaci\xF3n permitida.");
            say("Ubicaci\xF3n permitida.");
          }, () => setPermMsg("\u274C La ubicaci\xF3n no se concedi\xF3."), { timeout: 8e3 });
        }
      } catch (e) {
        setPermMsg("\u274C No se concedi\xF3 el permiso. Revisa los ajustes del tel\xE9fono.");
        say("No se concedi\xF3 el permiso. Puedes revisarlo en los ajustes de tu tel\xE9fono.");
      }
    };
    const toggle = (key, label) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        "aria-pressed": Boolean(settings[key]),
        onClick: () => {
          const v = !settings[key];
          updateSettings({ [key]: v });
          say(`${label} ${v ? "activado" : "desactivado"}.`);
        },
        className: `chip tap px-4 ${settings[key] ? "bg-[#55BDB2] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`,
        "aria-label": `${label}: ${settings[key] ? "activado" : "desactivado"}. Pulsa para cambiar`,
        children: [
          label,
          ": ",
          settings[key] ? "S\xED" : "No"
        ]
      }
    );
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { "aria-labelledby": "set-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 mb-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { id: "set-title", className: "text-white font-black text-2xl px-1 flex-1", children: "Ajustes y accesibilidad" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: onBack, className: "chip tap px-4 bg-white text-[#49336D] shadow", "aria-label": "Volver al men\xFA principal", children: "\u2302 Men\xFA" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[#DCCCF5] font-semibold px-1 mb-3", children: "Por voz, en cualquier pantalla: \xABm\xE1s despacio\xBB, \xABm\xE1s r\xE1pido\xBB, \xABsube el volumen\xBB, \xABvoz masculina\xBB, \xABmodo experto\xBB, \xABquitar vibraci\xF3n\xBB, \xABprobar voz\xBB\u2026" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "glass rounded-[26px] p-4 space-y-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "\u{1F399}\uFE0F Mi voz" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2 mt-2", role: "group", "aria-label": "Tipo de voz", children: ["femenina", "masculina"].map((g) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "button",
            {
              type: "button",
              "aria-pressed": settings.voiceGender === g,
              onClick: () => updateSettings({ voiceGender: g }, `Voz ${g} seleccionada.`),
              className: `chip tap px-4 capitalize ${settings.voiceGender === g ? "bg-[#49336D] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`,
              "aria-label": `Usar voz ${g}`,
              children: [
                "Voz ",
                g
              ]
            },
            g
          )) }),
          voices.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mt-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "voice-pick", className: "font-bold text-sm", children: "Voces del sistema en espa\xF1ol" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "voice-pick", className: "field mt-1", "aria-label": "Escuchar una voz del sistema", defaultValue: "", onChange: (e) => {
              if (e.target.value) say(`Prueba de voz: ${e.target.value}`);
            }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "Autom\xE1tica en espa\xF1ol" }),
              voices.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: v.name, children: v.name }, v.name))
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { htmlFor: "rate", className: "font-extrabold text-[#49336D] block mt-3", children: [
            "Velocidad al hablar: ",
            settings.rate.toFixed(2),
            "\xD7"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "rate", type: "range", min: 0.6, max: 1.6, step: 0.05, value: settings.rate, onChange: (e) => updateSettings({ rate: Number(e.target.value) }), className: "w-full accent-[#7655A6] h-10", "aria-label": "Velocidad de la voz del asistente" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { htmlFor: "vol", className: "font-extrabold text-[#49336D] block mt-1", children: [
            "Volumen de mi voz: ",
            Math.round(settings.volume * 100),
            "%"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "vol", type: "range", min: 0, max: 1, step: 0.05, value: settings.volume, onChange: (e) => updateSettings({ volume: Number(e.target.value) }), className: "w-full accent-[#7655A6] h-10", "aria-label": "Volumen de la voz del asistente" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "lang", className: "font-extrabold text-[#49336D] block mt-1 mb-1", children: "Idioma y acento" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "lang", value: settings.lang, onChange: (e) => updateSettings({ lang: e.target.value }, "Idioma cambiado."), className: "field", "aria-label": "Idioma de la voz", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "es-ES", children: "Espa\xF1ol (Espa\xF1a)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "es-MX", children: "Espa\xF1ol (M\xE9xico)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "es-PE", children: "Espa\xF1ol (Per\xFA)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "es-US", children: "Espa\xF1ol (EE. UU.)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "es-419", children: "Espa\xF1ol (Latinoam\xE9rica)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "en-US", children: "English (US)" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-2 mt-3", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: testVoice, className: "btn-primary tap px-4 py-2.5", "aria-label": "Escuchar una prueba de mi voz", children: "\u{1F50A} Probar mi voz" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => {
              stopAll();
            }, className: "chip tap px-4 bg-[#EDE4F8] text-[#49336D]", "aria-label": "Detener la voz", children: "\u23F9 Detener" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: listen, className: "chip tap px-4 bg-[#BCE9E4] text-[#205E57]", "aria-label": "Probar el micr\xF3fono habl\xE1ndome", children: "\u{1F399}\uFE0F Probar micr\xF3fono" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "\u{1F9ED} Modo de uso" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "grid grid-cols-3 gap-2 mt-2", role: "group", "aria-label": "Modo de uso de la aplicaci\xF3n", children: [["guiado", "Guiado", "Te explico cada paso"], ["independiente", "Independiente", "Menos explicaciones"], ["experto", "Experto", "Instrucciones breves"]].map(([m, t, d]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "button",
            {
              type: "button",
              "aria-pressed": settings.mode === m,
              onClick: () => {
                updateSettings({ mode: m });
                say(`Modo ${t} activado. ${d}.`);
              },
              className: `tap rounded-[18px] p-3 ${settings.mode === m ? "bg-[#49336D] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`,
              "aria-label": `Modo ${t}: ${d}`,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "block font-black text-sm", children: t }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "block text-xs font-semibold opacity-85", children: d })
              ]
            },
            m
          )) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "\u{1F399}\uFE0F Solo voz" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2 mt-2", children: toggle("voiceOnly", "Escuchar despu\xE9s de cada respuesta") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm font-semibold text-[#7655A6] mt-1", children: "Activado: tras cada respuesta suena un tono y te escucho, sin tocar nada. Si no hablas durante un rato me quedo en espera: di \xABSam\xBB y vuelvo. Di \xABdu\xE9rmete\xBB para pausar o \xABapaga el micr\xF3fono\xBB para apagarlo del todo." })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "\u{1F441}\uFE0F Visi\xF3n y lectura" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "tsize", className: "font-extrabold text-[#49336D] block mt-2", children: "Tama\xF1o del texto" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "tsize", type: "range", min: 1, max: 4, step: 1, value: settings.textSize, onChange: (e) => updateSettings({ textSize: Number(e.target.value) }), className: "w-full accent-[#7655A6] h-10", "aria-label": "Tama\xF1o del texto en la pantalla" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-bold text-sm", children: [
            "Tama\xF1o actual: ",
            ["", "Normal", "Grande", "Muy grande", "Enorme"][settings.textSize],
            "."
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-extrabold text-[#49336D] mt-3 mb-1", children: "Contraste" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2", role: "group", "aria-label": "Tema de contraste", children: [["normal", "Normal (morado y crema)"], ["hc-claro", "Alto contraste claro"], ["hc-oscuro", "Alto contraste oscuro"]].map(([c, t]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              "aria-pressed": settings.contrast === c,
              onClick: () => updateSettings({ contrast: c }, `Tema ${t} activado.`),
              className: `chip tap px-4 ${settings.contrast === c ? "bg-[#49336D] text-white" : "bg-[#EDE4F8] text-[#49336D]"}`,
              "aria-label": `Tema de contraste: ${t}`,
              children: t
            },
            c
          )) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2 mt-3", children: toggle("reduceMotion", "Reducir movimiento") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "\u{1F50A} Sonidos y vibraci\xF3n" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-2 mt-2", children: [
            toggle("soundOn", "Sonidos (incluye el tono para hablar)"),
            toggle("vibration", "Vibraciones")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { htmlFor: "svol", className: "font-extrabold text-[#49336D] block mt-3", children: [
            "Volumen de sonidos: ",
            Math.round(settings.soundVolume * 100),
            "%"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "svol", type: "range", min: 0, max: 1, step: 0.1, value: settings.soundVolume, onChange: (e) => updateSettings({ soundVolume: Number(e.target.value) }), className: "w-full accent-[#7655A6] h-10", "aria-label": "Volumen de los sonidos de interfaz" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "\u{1F510} Permisos y privacidad" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-2 mt-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => void askPerm("mic"), className: "chip tap px-4 bg-[#BCE9E4] text-[#205E57]", "aria-label": "Permitir el uso del micr\xF3fono", children: "\u{1F399}\uFE0F Micr\xF3fono" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => void askPerm("camera"), className: "chip tap px-4 bg-[#BCE9E4] text-[#205E57]", "aria-label": "Permitir el uso de la c\xE1mara", children: "\u{1F4F7} C\xE1mara" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => void askPerm("location"), className: "chip tap px-4 bg-[#BCE9E4] text-[#205E57]", "aria-label": "Permitir el uso de la ubicaci\xF3n", children: "\u{1F4CD} Ubicaci\xF3n" })
          ] }),
          permMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-bold mt-2", role: "status", children: permMsg }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", { className: "list-disc pl-5 mt-2 text-[15px] space-y-1 font-semibold", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "El micr\xF3fono solo escucha justo despu\xE9s de que yo hable (cuando suena el tono). En reposo no escucho." }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "La c\xE1mara solo captura cuando dices \xABfoto\xBB. No se guardan im\xE1genes." }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "La ubicaci\xF3n solo se activa en Orientaci\xF3n en la calle y puedes detenerla diciendo \xABdetener ubicaci\xF3n\xBB." }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "En el navegador, el reconocimiento de voz de Chrome usa internet. En la app de Android se usa el reconocedor del tel\xE9fono." }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Puedes borrar tu historial diciendo \xABborrar todo\xBB en Historial." })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "\u{1F198} Contacto de emergencia" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", { className: "space-y-1 mt-1 font-semibold", children: [
            contacts.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { className: "flex items-center gap-2 bg-[#FFF7EE] border-2 border-[#F2C894] rounded-2xl px-3 py-2", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "flex-1", children: [
                c.name,
                " \xB7 ",
                c.phone
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: async () => {
                await apiPost({ action: "deleteContact", id: c.id });
                setContacts((cs) => cs.filter((x) => x.id !== c.id));
              }, className: "chip tap px-3 bg-white text-red-700", "aria-label": `Eliminar contacto ${c.name}`, children: "\u2715" })
            ] }, c.id)),
            contacts.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { className: "text-[#7655A6]", children: "Sin contacto guardado. Por voz: en Mi casa, di \xABagregar contacto de emergencia\xBB." })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { onSubmit: async (e) => {
            e.preventDefault();
            if (!cName || !cPhone) return;
            await apiPost({ action: "addContact", name: cName, phone: cPhone, relation: "Emergencia" });
            setContacts((cs) => [...cs, { id: Date.now(), name: cName, phone: cPhone, relation: "Emergencia" }]);
            say("Contacto de emergencia guardado.");
            setCName("");
            setCPhone("");
          }, className: "flex gap-2 mt-2 flex-wrap", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "scn", className: "sr-only", children: "Nombre del contacto de emergencia" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "scn", value: cName, onChange: (e) => setCName(e.target.value), placeholder: "Nombre", className: "field flex-1 min-w-[130px]", required: true }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "scp", className: "sr-only", children: "Tel\xE9fono del contacto de emergencia" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "scp", value: cPhone, onChange: (e) => setCPhone(e.target.value), placeholder: "Tel\xE9fono", type: "tel", className: "field flex-1 min-w-[130px]", required: true }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "submit", className: "btn-primary tap px-4", "aria-label": "Guardar contacto de emergencia", children: "Guardar" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "font-black text-[#49336D] text-lg", children: "\u{1F464} Cuenta" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[15px] font-semibold mt-1", children: hasSession ? "Has iniciado sesi\xF3n." : "Est\xE1s usando la app como invitado. Crear una cuenta es opcional." }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: onAccount, className: "chip tap px-4 bg-[#EDE4F8] text-[#49336D] mt-2", "aria-label": "Crear cuenta o iniciar sesi\xF3n", children: "Crear cuenta o iniciar sesi\xF3n" })
        ] })
      ] })
    ] });
  }

  // ../web-next/src/app/main.tsx
  var import_client = __toESM(require_client());
  var import_jsx_runtime2 = __toESM(require_jsx_runtime());
  (0, import_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_runtime2.jsx)(HomePage, {}));
})();
