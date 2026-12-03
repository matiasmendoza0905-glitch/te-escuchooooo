/* TE ESCUCHO · Sam — Cerebro conversacional local (funciona sin internet).
   Comprende intenciones, mantiene contexto, pregunta y confirma.
   Si hay backend con IA configurado, la conversación se enriquece vía /api/chat. */

export type ViewKey =
  | "welcome" | "auth" | "home" | "chat" | "read" | "objects" | "colors"
  | "home-space" | "navigate" | "messages" | "learn" | "history" | "settings" | "help";

export interface BrainReply {
  text: string;
  action?: { view?: ViewKey; speakOptions?: string[]; confirm?: string; cmd?: string };
  mood?: "idle" | "alert" | "thinking";
}

export interface RoomLite { name: string; roomType: string; landmarks?: string | null; furniture?: string | null; isEntry?: number }

/** Nombre del asistente (y palabra para despertarlo). */
export const ASSISTANT = "Sam";

export const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[¿?¡!.,;:"]/g, " ").replace(/\s+/g, " ").trim();

/* ---------- Oír mejor ---------- */
/** Cómo suele transcribir el reconocedor «Sam» en español (con o sin «oye», «hola»…). */
const WAKE_RE = /^(?:(?:oye|hola|hey|ey|eh|ok|okay|oiga|escucha|buenas)\s+)?(?:sam|sami|samm|san|zam|zan|sem|sang|sant|sanz|salm|shan|xam|sun|psam|tam|pam|sa m)\b[\s,]*/;
/** ¿Empieza la frase llamando a Sam? Devuelve el resto de la orden («Sam, menú» → «menú»). */
export function stripWake(raw: string): { woke: boolean; rest: string } {
  const t = norm(raw);
  const m = t.match(WAKE_RE);
  if (!m) {
    // «hola Sam», «oye Sam» dentro de una frase corta
    if (/\b(sam|san|zam)\b/.test(t) && t.split(" ").length <= 3 && /\b(oye|hola|hey|ey|ok)\b/.test(t)) return { woke: true, rest: "" };
    return { woke: false, rest: raw.trim() };
  }
  // quita la llamada también del texto original (conservando tildes)
  const words = raw.trim().split(/\s+/);
  const n = m[0].trim().split(/\s+/).filter(Boolean).length;
  return { woke: true, rest: words.slice(n).join(" ").replace(/^[,.\s]+/, "").trim() };
}

/** Errores típicos del reconocedor con las palabras de la app. */
export function fixHeard(raw: string): string {
  return raw
    .replace(/\bphotos?\b|\bfotos\b|\bfoto\s?grafía\b/gi, "foto")
    .replace(/\bcamera\b|\bcama ra\b/gi, "cámara")
    .replace(/\bmenu\b|\bmenú\b|\bmen u\b|\bmeñú\b/gi, "menú")
    .replace(/\bstop\b/gi, "detente")
    .replace(/\bsí\s+sí\b/gi, "sí")
    .trim();
}

const KEY_RE = /\b(menu|opciones|repite|detente|foto|camara|leer|lee|parrafos?|siguiente|anterior|guardar|objetos?|colou?r(es)?|casa|calle|mensajes?|aprender|historial|ajustes|conversar|enviar|llamar|si|no|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|\d+|llevame|donde|estoy|busca|que tengo delante|que hay|que ves|en vivo|explorar|despacio|rapido|volumen|emergencia|ayuda|cocina|sala|bano|dormitorio|salir|duermete|espera)\b/g;
/** Entre varias interpretaciones, la que contiene órdenes que Sam entiende. */
export function pickBest(alts: string[]): string {
  let best = alts[0], bestScore = -1;
  alts.forEach((a, i) => {
    const t = norm(fixHeard(a));
    const score = (t.match(KEY_RE)?.length ?? 0) * 2 + (parseNumber(a) ? 3 : 0) - i * 0.5;
    if (score > bestScore) { best = a; bestScore = score; }
  });
  return best;
}

/** ¿Lo oído es la propia voz de Sam que se coló por el micrófono? */
export function isEcho(heard: string, lastSaid: string): boolean {
  const h = norm(heard), l = norm(lastSaid);
  if (!h || !l || h.split(" ").length < 4) return false;
  return l.includes(h);
}

/* ---------- Menú principal hablado ---------- */
export const MENU: { n: number; view: ViewKey; name: string; desc: string }[] = [
  { n: 1, view: "read", name: "Leer textos", desc: "leer cartas y documentos con la cámara" },
  { n: 2, view: "objects", name: "Reconocer objetos", desc: "saber qué tienes delante" },
  { n: 3, view: "colors", name: "Identificar colores", desc: "el color de tu ropa u objetos" },
  { n: 4, view: "home-space", name: "Mi casa", desc: "moverte entre las habitaciones de tu casa" },
  { n: 5, view: "navigate", name: "Orientación en la calle", desc: "saber dónde estás y regresar a casa" },
  { n: 6, view: "messages", name: "Mensajes", desc: "dictar y enviar un mensaje" },
  { n: 7, view: "learn", name: "Aprender", desc: "audiolibros y consejos" },
  { n: 8, view: "history", name: "Historial", desc: "lo que leíste y reconociste antes" },
  { n: 9, view: "settings", name: "Ajustes", desc: "cambiar mi voz y la velocidad" },
  { n: 10, view: "chat", name: "Conversar", desc: "hablar conmigo de lo que quieras" },
];

export const VIEW_NAMES: Record<ViewKey, string> = {
  welcome: "la bienvenida", auth: "Crear cuenta", home: "el menú principal", chat: "Conversar", read: "Leer textos",
  objects: "Reconocer objetos", colors: "Identificar colores", "home-space": "Mi casa", navigate: "Orientación en la calle",
  messages: "Mensajes", learn: "Aprender", history: "Historial", settings: "Ajustes", help: "Ayuda",
};

const NUM_WORDS: Record<string, number> = {
  uno: 1, una: 1, un: 1, primero: 1, primera: 1, dos: 2, segundo: 2, segunda: 2, tres: 3, tercero: 3, tercera: 3,
  cuatro: 4, cuarto: 4, cuarta: 4, cinco: 5, quinto: 5, quinta: 5, seis: 6, sexto: 6, sexta: 6, siete: 7, septimo: 7, septima: 7,
  ocho: 8, octavo: 8, octava: 8, nueve: 9, noveno: 9, novena: 9, diez: 10, decimo: 10, decima: 10,
};
/** Número dicho como respuesta: "3", "tres", "la opción tres", "el segundo", "número cinco por favor".
    Solo cuenta si, quitando palabras de relleno, queda únicamente el número (así "busca una farmacia" no es la opción 1). */
const FILLER = new Set(["la", "el", "opcion", "numero", "quiero", "dame", "pon", "elijo", "escojo", "por", "favor", "a", "al", "ir", "de", "nro"]);
export function parseNumber(raw: string): number | null {
  const words = norm(raw).split(" ").filter((w) => w && !FILLER.has(w));
  if (words.length !== 1) return null;
  const w = words[0];
  if (/^\d{1,2}$/.test(w)) return Number(w);
  return NUM_WORDS[w] ?? null;
}

export function isYes(raw: string): boolean {
  const t = norm(raw);
  return /^(si|sip|claro|vale|dale|de acuerdo|ok|okay|okey|correcto|exacto|hazlo|adelante|confirmo|confirmar|afirmativo|por supuesto|perfecto|bueno|esta bien|eso|eso es|venga|ya)\b/.test(t);
}
export function isNo(raw: string): boolean {
  const t = norm(raw);
  return /^(no|nop|cancela|cancelar|cancelalo|mejor no|negativo|nada|ninguno|ninguna|para|deja|dejalo|olvidalo)\b/.test(t);
}

/** Lo que la voz dice al abrir la app o al volver al menú. */
export function menuPrompt(opts: { first: boolean; returning?: boolean; name?: string; mode: string }): string {
  const h = new Date().getHours();
  const part = h < 6 ? "Buenas noches" : h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
  const who = opts.name ? `, ${opts.name.split(" ")[0]}` : "";
  const shortList = "Di un número: uno, leer; dos, objetos; tres, colores; cuatro, mi casa; cinco, la calle; seis, mensajes; siete, aprender; ocho, historial; nueve, ajustes; diez, conversar.";
  const longList = MENU.map((m) => `${["", "Uno", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete", "Ocho", "Nueve", "Diez"][m.n]}: ${m.name}, para ${m.desc}.`).join(" ");
  if (opts.mode === "experto") return `${opts.returning ? "Menú principal." : `${part}${who}.`} ${shortList}`;
  if (opts.first) {
    return `${part}${who}, me alegra acompañarte. Bienvenido a TE ESCUCHO. Me llamo ${ASSISTANT} y voy a ser tu asistente. Todo se hace con la voz: no necesitas tocar la pantalla. Después de cada pregunta suena un tono; ese es el momento de hablar. Si me quedo en espera, solo di mi nombre, ${ASSISTANT}, y vuelvo. Estas son tus opciones. ${longList} También puedes decirme con tus palabras lo que necesitas, por ejemplo: qué tengo delante, o busca mi móvil. En cualquier momento di: menú, para volver aquí; opciones, para saber qué puedes hacer; repite; o detente. ¿Qué quieres hacer?`;
  }
  if (opts.returning) return `Menú principal. ${opts.mode === "guiado" ? longList : shortList} ¿Qué quieres hacer?`;
  return `${part}${who}. Soy ${ASSISTANT}, estoy aquí contigo. ${opts.mode === "guiado" ? `Tus opciones son: ${longList}` : shortList} ¿Qué quieres hacer?`;
}

export interface PromptCtx { mode: string; currentRoom: string; rooms: string[]; historyCount: number; name?: string }

/** Instrucciones habladas de cada pantalla: qué decir para usarla. */
export function viewPrompt(view: ViewKey, c: PromptCtx, opts?: { short?: boolean }): string {
  const short = opts?.short || c.mode !== "guiado";
  const back = "Di menú para volver.";
  switch (view) {
    case "home": return menuPrompt({ first: false, returning: true, mode: c.mode, name: c.name });
    case "read": return short
      ? `Leer textos. Apunta al papel y di foto. También: leer, párrafos, siguiente, guardar o ejemplo. ${back}`
      : `Estás en Leer textos. Ya enciendo la cámara. Coloca el documento sobre una mesa, aleja el teléfono unos treinta centímetros y di foto. Yo te leeré lo que diga. Si quieres probar sin cámara, di ejemplo. ${back}`;
    case "objects": return short
      ? `Objetos. Apunta y di qué hay. También: en vivo, o busca, y el objeto. ${back}`
      : `Estás en Reconocer objetos. Ya enciendo la cámara. Apunta hacia delante y di: qué hay, o foto. Te diré qué objetos veo, dónde están y si están cerca. Di en vivo y te avisaré de lo que vaya apareciendo mientras mueves el teléfono despacio. Para encontrar algo, di busca, y el objeto, por ejemplo: busca mi móvil. ${back}`;
    case "colors": return short
      ? `Colores. Acerca la prenda y di foto. ${back}`
      : `Estás en Identificar colores. Ya enciendo la cámara. Acerca la prenda u objeto con buena luz y di foto. Te diré el color principal y la combinación. ${back}`;
    case "home-space": return short
      ? `Mi casa. Estás en ${c.currentRoom}. Di: llévame a, estoy en, ayúdame a salir, qué habitaciones hay, registrar habitación o contacto de emergencia. ${back}`
      : `Estás en Mi casa. Según tu mapa, ahora estás en ${c.currentRoom}. Tu casa tiene: ${c.rooms.join(", ") || "ninguna habitación registrada todavía"}. Puedes decir, por ejemplo: llévame a la cocina; estoy en el dormitorio; ayúdame a salir; qué habitaciones hay; registrar habitación; comprobar obstáculos; o agregar contacto de emergencia. ${back}`;
    case "navigate": return short
      ? `Calle. Di: dónde estoy, regresar a casa, cuánto falta, guardar mi casa, compartir ubicación o busca una farmacia. ${back}`
      : `Estás en Orientación en la calle. Di dónde estoy y activaré el GPS. También puedes decir: regresar a casa; cuánto falta; guardar como mi casa; compartir mi ubicación; o busca, por ejemplo, una farmacia. Recuerda que el GPS orienta, pero no sustituye tu bastón. ${back}`;
    case "messages": return short
      ? `Mensajes. Di para quién es, luego dictar. Después: escuchar, enviar o borrar. ${back}`
      : `Estás en Mensajes. Primero dime para quién es, por ejemplo: para María. Luego di dictar y dime tu mensaje. Te lo leeré y solo lo enviaré si me dices que sí. ${back}`;
    case "learn": return `${short ? "Aprender." : "Estás en Aprender. Tengo estos audios:"} ${LEARNING.map((l, i) => `${i + 1}, ${l.title}`).join("; ")}. Di el número que quieres escuchar. ${back}`;
    case "history": return c.historyCount
      ? `${short ? "Historial." : "Estás en Historial."} Tienes ${c.historyCount} ${c.historyCount === 1 ? "registro" : "registros"}. Di escuchar para oír el más reciente, luego siguiente o anterior. También: borrar este o borrar todo. ${back}`
      : `${short ? "Historial vacío." : "Estás en Historial. Todavía no hay nada guardado. Cuando leas un texto o reconozcas algo, quedará aquí."} ${back}`;
    case "settings": return short
      ? `Ajustes. Di: más despacio, más rápido, sube o baja el volumen, voz masculina o femenina, modo guiado o experto, probar voz. ${back}`
      : `Estás en Ajustes. Puedes decir: habla más despacio; más rápido; sube el volumen; baja el volumen; voz masculina; voz femenina; modo guiado, independiente o experto; letra más grande; alto contraste; quitar sonidos; quitar vibración; o probar voz. ${back}`;
    case "chat": return `${short ? "Conversar." : "Estás en Conversar."} Háblame de lo que quieras y te respondo. ${back}`;
    case "help": return `Ayuda. ${menuPrompt({ first: false, returning: true, mode: "guiado" })}`;
    case "auth": return "Crear cuenta. Esta parte necesita escribir tu correo y una contraseña, así que puede ayudarte alguien de confianza. Sin cuenta puedes usar todo como invitado. Di menú para volver.";
    default: return "Estoy aquí para ayudarte. Di menú para escuchar las opciones.";
  }
}

export function greeting(name?: string): string {
  return menuPrompt({ first: false, name, mode: "guiado" });
}

/** Compatibilidad: explicación hablada de cada pantalla. */
export function explainView(view: ViewKey): string {
  return viewPrompt(view, { mode: "guiado", currentRoom: "", rooms: [], historyCount: 0 });
}

export function findRoom(rooms: RoomLite[], raw: string): RoomLite | undefined {
  const q = norm(raw).replace(/^(la|el|mi|los|las) /, "");
  if (!q) return undefined;
  return rooms.find((r) => norm(r.name) === q) ?? rooms.find((r) => norm(r.name).includes(q) || q.includes(norm(r.name)));
}

/** Camino más corto entre habitaciones según las conexiones registradas (nombres reales). */
export function findPath(rooms: RoomLite[], connections: { fromRoom: string; toRoom: string }[], from: string, to: string): string[] | null {
  const display = new Map<string, string>();
  rooms.forEach((r) => display.set(norm(r.name), r.name));
  const adj = new Map<string, string[]>();
  connections.forEach((c) => {
    const a = norm(c.fromRoom), b = norm(c.toRoom);
    if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []);
    adj.get(a)!.push(b); adj.get(b)!.push(a);
  });
  const start = norm(from), goal = norm(to);
  const prev = new Map<string, string | null>([[start, null]]);
  const q = [start];
  while (q.length) {
    const cur = q.shift()!;
    if (cur === goal) break;
    for (const n of adj.get(cur) ?? []) if (!prev.has(n)) { prev.set(n, cur); q.push(n); }
  }
  if (!prev.has(goal)) return null;
  const path: string[] = []; let cur: string | null = goal;
  while (cur) { path.unshift(display.get(cur) ?? cur); cur = prev.get(cur) ?? null; }
  return path;
}

export function routeToHome(rooms: RoomLite[], connections: { fromRoom: string; toRoom: string }[], from: string, toRaw: string): string {
  const to = findRoom(rooms, toRaw);
  if (!to) {
    return `Todavía no tengo registrada una habitación llamada ${toRaw} en el mapa de tu casa. Puedes añadirla diciendo: registrar habitación. Las que conozco son: ${rooms.map((r) => r.name).join(", ")}.`;
  }
  if (norm(from) === norm(to.name)) return `Ya estás en ${to.name}. ¿Necesitas algo más aquí?`;
  const path = findPath(rooms, connections, from, to.name);
  if (!path) {
    return `Estás en ${from}. En tu mapa no hay un camino guardado hasta ${to.name}. Puedes conectarlas diciendo, por ejemplo: conectar ${from} con ${to.name}. No te daré indicaciones inciertas.`;
  }
  const steps = path.slice(1).map((r, i) => `${i === 0 ? "primero" : "después"} ve a ${r}`).join(", ");
  const first = path[1];
  const firstRoom = rooms.find((r) => norm(r.name) === norm(first));
  const ref = firstRoom?.landmarks ? ` En ${first} tienes como referencia: ${firstRoom.landmarks}.` : "";
  return `Estás en ${from}. Para llegar a ${to.name}: ${steps}.${ref} Comprueba el camino con tu bastón o tu guía. Cuando llegues a ${first}, di llegué y te doy el siguiente paso.`;
}

export function exitRoute(rooms: RoomLite[], connections: { fromRoom: string; toRoom: string }[], from: string): string {
  const entry = rooms.find((r) => r.isEntry === 1) ?? rooms.find((r) => norm(r.name).includes("entrada") || norm(r.roomType).includes("entrada"));
  if (!entry) return "Para guiarte a la salida necesito saber cuál es tu puerta principal. Di registrar habitación y, cuando te pregunte, dime que es la entrada principal.";
  return routeToHome(rooms, connections, from, entry.name);
}

export function entryRoom(rooms: RoomLite[]): RoomLite | undefined {
  return rooms.find((r) => r.isEntry === 1) ?? rooms.find((r) => norm(r.name).includes("entrada") || norm(r.roomType).includes("entrada"));
}

export const LEARNING: { id: string; title: string; category: string; minutes: number; text: string }[] = [
  {
    id: "l1", title: "Primeros pasos con tu teléfono hablado", category: "Tecnología", minutes: 4,
    text: "Para usar tu teléfono con voz, activa primero el lector de pantalla en los ajustes de accesibilidad de Android. Después, cada botón que toques te dirá qué hace. En TE ESCUCHO no necesitas ver ni tocar la pantalla: escucha mis opciones, espera el tono y responde con tu voz. Si me quedo en espera, di Sam y vuelvo. Di menú para volver al inicio, opciones para saber qué puedes decir, repite si algo no se entendió, y detente para que me calle.",
  },
  {
    id: "l2", title: "Cómo leer una carta con la cámara", category: "Lectura", minutes: 3,
    text: "Coloca el documento sobre una superficie plana y estable. Aleja el teléfono unos treinta centímetros, apunta al centro del papel y mantén pulso firme. Sam detectará el texto y comenzará a leerlo en voz alta, párrafo a párrafo. Puedes pausar, repetir o pedir que lea más despacio en cualquier momento. Si la imagen no es clara, te lo diré honestamente y volveremos a intentarlo juntos.",
  },
  {
    id: "l3", title: "Organizar tu hogar con referencias", category: "Autonomía", minutes: 5,
    text: "Un buen mapa mental de tu casa se construye con referencias constantes. En cada habitación elige dos o tres puntos fijos: por ejemplo, la puerta, una mesa o una ventana. Al registrar tu hogar en TE ESCUCHO, nombra cada habitación y anota esas referencias. Así, cuando pidas indicaciones, te guiaré de referencia en referencia, sin prisas y sin afirmar nunca que un camino está libre si no puedo comprobarlo.",
  },
  {
    id: "l4", title: "Seguridad al salir de casa", category: "Orientación", minutes: 4,
    text: "Sam puede acompañarte con indicaciones habladas y decirte tu ubicación y distancias aproximadas, pero nunca sustituye a tu bastón blanco, a un perro guía ni a tu formación en orientación y movilidad. En cruces y zonas de tráfico, detente, escucha el entorno y usa tus habilidades habituales. La tecnología acompaña; tu criterio siempre manda.",
  },
  {
    id: "l5", title: "Cuento: El faro de voces", category: "Audiolibro", minutes: 6,
    text: "En un puerto pequeño, donde la niebla escondía las estrellas, vivía un farero que guiaba a los barcos con su voz. Cada noche encendía la luz y, desde lo alto, llamaba por su nombre a cada embarcación que regresaba. Aprendió que acompañar no es llevar de la mano, sino estar presente, escuchar con atención y hablar con calma justo cuando hace falta. Su faro nunca prometía mares sin olas; prometía compañía hasta llegar a puerto.",
  },
  {
    id: "l6", title: "Consejos para cuidar tu privacidad", category: "Privacidad", minutes: 3,
    text: "Tu voz y tus imágenes son tuyas. Sam escucha justo después de hablarte, cuando suena el tono. Si no le dices nada durante un rato se queda en espera, atenta solo a su nombre. Si quieres apagar el micrófono del todo, di apaga el micrófono. Las fotos se analizan en tu teléfono y no se guardan. Puedes borrar tu historial cuando quieras diciendo, en Historial, borrar todo.",
  },
];

export function brainReply(raw: string, ctx: { rooms: RoomLite[]; connections: { fromRoom: string; toRoom: string }[]; currentRoom: string; userName?: string; mode?: string; historyCount?: number }): BrainReply {
  const t = norm(raw);
  const has = (...ws: string[]) => ws.some((w) => t.includes(norm(w)));
  const pc: PromptCtx = { mode: ctx.mode ?? "guiado", currentRoom: ctx.currentRoom, rooms: ctx.rooms.map((r) => r.name), historyCount: ctx.historyCount ?? 0, name: ctx.userName };
  const nav = (view: ViewKey, intro = ""): BrainReply => ({ text: `${intro}${viewPrompt(view, pc)}`, action: { view } });

  if (!t) return { text: "Estoy aquí, escuchándote. ¿Qué necesitas hacer? Di opciones si quieres escuchar el menú." };

  if (has("hola", "buenos dias", "buenas tardes", "buenas noches") && t.length < 40) {
    return { text: `¡Hola${ctx.userName ? `, ${ctx.userName.split(" ")[0]}` : ""}! Aquí estoy. ¿Qué quieres hacer? Puedes decir un número del uno al diez, o di opciones para escuchar el menú.` };
  }
  if (has("gracias")) return { text: "Es un placer acompañarte. ¿Necesitas algo más?" };
  if (has("adios", "hasta luego", "me voy", "chao")) return { text: "Hasta pronto. Cuídate mucho. Si quieres que deje de escuchar, di duérmete." };

  // Lectura
  if (has("leer", "carta", "documento", "texto impreso", "escanea", "ocr", "lectura")) return nav("read", "Vamos a leer. ");
  // Buscar un objeto concreto: «busca mi móvil», «dónde está la botella»
  const findM = t.match(/\b(?:busca|buscar|buscame|encuentra|encuentrame|donde esta|donde estan|ayudame a encontrar)\s+(?:mi |mis |el |la |los |las |un |una )?(.+)$/);
  if (findM && OBJECT_WORDS.test(findM[1])) return { text: "Vamos a buscarlo. Enciendo la cámara.", action: { view: "objects", cmd: `busca ${findM[1]}` } };
  if (findM && /\b(farmacia|hospital|supermercado|tienda|banco|cajero|parada|estacion|restaurante|cafeteria|panaderia|centro de salud|calle)\b/.test(findM[1])) {
    return nav("navigate", `Para buscar ${findM[1]} cerca de ti vamos a Orientación en la calle. Cuando suene el tono, di otra vez: busca ${findM[1]}. `);
  }
  // Objetos: describe directamente lo que hay delante
  if (has("que tengo delante", "que hay delante", "que hay aqui", "que ves", "describeme", "describe lo que", "mira esto", "que es esto")) {
    return { text: "Vamos a ver. Un momento, enciendo la cámara.", action: { view: "objects", cmd: "foto" } };
  }
  if (has("que objeto", "reconocer", "identifica", "objeto")) return nav("objects", "Vamos a mirar juntos. ");
  // Colores
  if (has("color", "colores", "combinacion")) return nav("colors");
  // Hogar: salir / llegar / ir a
  if (has("quiero salir", "salir de casa", "ayudame a salir", "buscar la salida")) {
    return { text: exitRoute(ctx.rooms, ctx.connections, ctx.currentRoom), action: { view: "home-space" } };
  }
  const goMatch = t.match(/(?:ir a|ir al|llevame a|llevame al|llevarme a|quiero ir a|como llego a|como llego al|guiame a|guiame al)\s+(?:mi |la |el |tu )?([a-zn ]{2,30})/);
  if (goMatch && !has("casa", "calle")) {
    return { text: routeToHome(ctx.rooms, ctx.connections, ctx.currentRoom, goMatch[1].trim()), action: { view: "home-space" } };
  }
  if (has("regresar a casa", "volver a casa", "quiero volver", "regreso a casa", "ir a casa")) return nav("navigate", "Vamos a regresar a casa. ");
  if (has("donde estoy", "mi ubicacion", "que hay cerca", "cuanto falta", "calle", "orientacion", "gps", "orientame")) return nav("navigate");
  if (has("casa", "hogar", "habitacion", "mi espacio", "mapa de mi", "cocina", "dormitorio", "bano", "sala")) return nav("home-space");
  // Mensajes
  if (has("mensaje", "escribir a", "dictar", "enviar un", "whatsapp")) return nav("messages");
  // Aprender
  if (has("aprender", "audiolibro", "tutorial", "cuento", "ensena", "escuchar un libro", "libro")) return nav("learn");
  // Historial / ajustes / conversar
  if (has("historial", "que he hecho", "conversaciones anteriores")) return nav("history");
  if (has("ajuste", "configura", "configuracion", "voz")) return nav("settings");
  if (has("conversar", "charlar", "platicar", "hablar contigo")) return nav("chat");
  if (has("crear cuenta", "iniciar sesion", "registrarme")) return nav("auth");
  if (has("como te llamas", "tu nombre", "quien eres tu")) return { text: `Me llamo ${ASSISTANT}. Cuando me quede en espera, di mi nombre y vuelvo contigo. ¿Qué quieres hacer?` };
  if (has("que hora")) {
    const now = new Date();
    return { text: `Son las ${now.getHours()} y ${now.getMinutes()} minutos. ¿En qué más puedo ayudarte?` };
  }
  if (has("que dia", "que fecha")) {
    return { text: `Hoy es ${new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}. ¿Qué más necesitas?` };
  }
  if (has("quien eres", "que eres")) {
    return { text: `Soy ${ASSISTANT}, tu asistente personal por voz en TE ESCUCHO. Leo documentos, reconozco objetos y colores, recuerdo el mapa de tu casa y te oriento en la calle. No sustituyo a tu bastón ni a tu perro guía; te acompaño para que tengas más autonomía. ¿Qué quieres hacer?` };
  }
  if (/^(si|vale|de acuerdo|claro)\b/.test(t) && t.length < 30) {
    return { text: "Perfecto. Dime qué quieres hacer: di un número del uno al diez, o di opciones para escuchar el menú." };
  }
  if (/^(no|mejor no|nada)\b/.test(t) && t.length < 30) {
    return { text: "Entendido. Aquí sigo por si me necesitas. Di opciones cuando quieras escuchar lo que puedo hacer." };
  }
  if (has("que es", "como", "por que", "donde", "cuando", "cual")) {
    return { text: `Te escuché decir: ${raw}. Esa pregunta necesita un dato que ahora no tengo conectado. Lo que sí puedo hacer ya: leer un texto, reconocer un objeto o un color, guiarte por tu casa, orientarte en la calle, dictar un mensaje o ponerte un audiolibro. ¿Cuál quieres? Di opciones para escuchar el menú.` };
  }
  return { text: `Te escuché: ${raw}. No estoy segura de qué necesitas. Di un número del uno al diez, o di opciones para escuchar el menú otra vez.` };
}

/** Objetos que la visión del teléfono sabe buscar (debe coincidir con vision.ts). */
const OBJECT_WORDS = /\b(movil|telefono|celular|taza|vaso|botella|copa|silla|asiento|sofa|sillon|mesa|cama|inodoro|vater|lavabo|fregadero|grifo|nevera|frigorifico|refrigerador|microondas|horno|tele|television|televisor|pantalla|portatil|ordenador|computadora|mando|control remoto|teclado|raton|libro|cuaderno|reloj|tijeras|cepillo|mochila|bolso|cartera|maleta|paraguas|persona|alguien|perro|gato|planta|maceta|plato|cuenco|cuchara|tenedor|cuchillo|platano|manzana|naranja|coche|bicicleta|semaforo|gafas|lentes|zapato|zapatilla|llave|llaves|puerta)\b/;

export const SUGGESTIONS = [
  "Quiero leer una carta",
  "¿Qué tengo delante?",
  "Busca mi móvil",
  "Llévame a la cocina",
  "Quiero salir de casa",
  "¿De qué color es esto?",
  "Quiero volver a casa",
  "¿Dónde estoy?",
  "Quiero dictar un mensaje",
  "Quiero escuchar un audiolibro",
  "Ayúdame",
];
