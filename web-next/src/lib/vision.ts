/* TE ESCUCHO · Sam — Visión: reconocimiento REAL de objetos en el teléfono.
   1. COCO-SSD (TensorFlow.js): detecta 80 tipos de objetos y DÓNDE están
      (izquierda, delante, derecha) y si están cerca o lejos.
   2. MobileNet (TensorFlow.js): clasifica la escena entre 1000 categorías
      (se traducen al español las más útiles en casa y en la calle).
   3. Opcional: IA visual del servidor (/api/vision) para descripciones ricas.
   Los modelos se descargan la primera vez (necesita internet) y quedan
   guardados en el teléfono para las siguientes veces. */

type AnyWin = Window & {
  tf?: { ready?: () => Promise<void>; setBackend?: (b: string) => Promise<boolean> };
  cocoSsd?: { load: (o?: Record<string, unknown>) => Promise<CocoModel> };
  mobilenet?: { load: (o?: Record<string, unknown>) => Promise<MobileNetModel> };
  TE_CONFIG?: Record<string, string | undefined>;
};
type Src = HTMLImageElement | HTMLCanvasElement | HTMLVideoElement;
interface CocoPred { bbox: [number, number, number, number]; class: string; score: number }
interface CocoModel { detect: (img: Src, maxBoxes?: number, minScore?: number) => Promise<CocoPred[]>; model?: { save?: (u: string) => Promise<unknown> } }
interface MobileNetModel { classify: (img: Src, topk?: number) => Promise<{ className: string; probability: number }[]> }

const CDN = {
  tf: "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js",
  coco: "https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js",
  mobilenet: "https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js",
};
const COCO_IDB = "indexeddb://te-escucho-coco-v2";

const w = () => window as AnyWin;
const cfg = (k: string) => w().TE_CONFIG?.[k];

function loadScript(src: string): Promise<void> {
  return new Promise((ok, fail) => {
    if (document.querySelector(`script[data-src="${src}"]`)) return ok();
    const s = document.createElement("script");
    s.src = src; s.async = true; s.dataset.src = src;
    s.onload = () => ok(); s.onerror = () => { s.remove(); fail(new Error(`No se pudo cargar ${src}`)); };
    document.head.appendChild(s);
  });
}

let cocoP: Promise<CocoModel> | null = null;
let mobileP: Promise<MobileNetModel | null> | null = null;
let readyFlag = false;

async function loadCoco(): Promise<CocoModel> {
  await loadScript(cfg("tfSrc") || CDN.tf);
  try { await w().tf?.setBackend?.("webgl"); } catch { /* usa el que haya */ }
  await w().tf?.ready?.();
  await loadScript(cfg("cocoSrc") || CDN.coco);
  const lib = w().cocoSsd;
  if (!lib) throw new Error("coco-ssd no disponible");
  const base = cfg("cocoBase") || "mobilenet_v2"; // más preciso que lite_mobilenet_v2
  const custom = cfg("cocoModelUrl");
  if (custom) return lib.load({ base, modelUrl: custom });
  // 1º intenta la copia guardada en el teléfono (funciona sin internet)
  try { return await lib.load({ base, modelUrl: COCO_IDB }); } catch { /* primera vez */ }
  const m = await lib.load({ base });
  try { await m.model?.save?.(COCO_IDB); } catch { /* sin espacio: no pasa nada */ }
  return m;
}
async function loadMobile(): Promise<MobileNetModel | null> {
  try {
    await cocoP; // comparte TensorFlow ya cargado
    await loadScript(cfg("mobilenetSrc") || CDN.mobilenet);
    const lib = w().mobilenet;
    if (!lib) return null;
    return await lib.load({ version: 2, alpha: 1.0 });
  } catch { return null; }
}

/** Empieza a descargar los modelos en segundo plano (al entrar en la pantalla). */
export function preloadVision(): Promise<boolean> {
  if (!cocoP) {
    cocoP = loadCoco();
    cocoP.then(() => { readyFlag = true; }, () => { cocoP = null; });
    mobileP = loadMobile();
  }
  return cocoP.then(() => true, () => false);
}
export const visionReady = () => readyFlag;

/* ---------- Nombres en español ---------- */
type G = "m" | "f";
/** etiqueta COCO → [singular, plural, género] */
const COCO_ES: Record<string, [string, string, G]> = {
  person: ["persona", "personas", "f"], bicycle: ["bicicleta", "bicicletas", "f"], car: ["coche", "coches", "m"],
  motorcycle: ["moto", "motos", "f"], airplane: ["avión", "aviones", "m"], bus: ["autobús", "autobuses", "m"],
  train: ["tren", "trenes", "m"], truck: ["camión", "camiones", "m"], boat: ["barco", "barcos", "m"],
  "traffic light": ["semáforo", "semáforos", "m"], "fire hydrant": ["boca de incendios", "bocas de incendios", "f"],
  "stop sign": ["señal de stop", "señales de stop", "f"], "parking meter": ["parquímetro", "parquímetros", "m"],
  bench: ["banco", "bancos", "m"], bird: ["pájaro", "pájaros", "m"], cat: ["gato", "gatos", "m"], dog: ["perro", "perros", "m"],
  horse: ["caballo", "caballos", "m"], sheep: ["oveja", "ovejas", "f"], cow: ["vaca", "vacas", "f"], elephant: ["elefante", "elefantes", "m"],
  bear: ["oso", "osos", "m"], zebra: ["cebra", "cebras", "f"], giraffe: ["jirafa", "jirafas", "f"], backpack: ["mochila", "mochilas", "f"],
  umbrella: ["paraguas", "paraguas", "m"], handbag: ["bolso", "bolsos", "m"], tie: ["corbata", "corbatas", "f"],
  suitcase: ["maleta", "maletas", "f"], frisbee: ["disco volador", "discos voladores", "m"], skis: ["esquís", "esquís", "m"],
  snowboard: ["tabla de nieve", "tablas de nieve", "f"], "sports ball": ["pelota", "pelotas", "f"], kite: ["cometa", "cometas", "f"],
  "baseball bat": ["bate", "bates", "m"], "baseball glove": ["guante de béisbol", "guantes de béisbol", "m"],
  skateboard: ["monopatín", "monopatines", "m"], surfboard: ["tabla de surf", "tablas de surf", "f"],
  "tennis racket": ["raqueta", "raquetas", "f"], bottle: ["botella", "botellas", "f"], "wine glass": ["copa", "copas", "f"],
  cup: ["taza o vaso", "tazas o vasos", "f"], fork: ["tenedor", "tenedores", "m"], knife: ["cuchillo", "cuchillos", "m"],
  spoon: ["cuchara", "cucharas", "f"], bowl: ["cuenco o plato hondo", "cuencos", "m"], banana: ["plátano", "plátanos", "m"],
  apple: ["manzana", "manzanas", "f"], sandwich: ["sándwich", "sándwiches", "m"], orange: ["naranja", "naranjas", "f"],
  broccoli: ["brócoli", "brócolis", "m"], carrot: ["zanahoria", "zanahorias", "f"], "hot dog": ["perrito caliente", "perritos calientes", "m"],
  pizza: ["pizza", "pizzas", "f"], donut: ["dónut", "dónuts", "m"], cake: ["pastel", "pasteles", "m"], chair: ["silla", "sillas", "f"],
  couch: ["sofá", "sofás", "m"], "potted plant": ["planta en maceta", "plantas en maceta", "f"], bed: ["cama", "camas", "f"],
  "dining table": ["mesa", "mesas", "f"], toilet: ["inodoro", "inodoros", "m"], tv: ["televisor o pantalla", "televisores", "m"],
  laptop: ["ordenador portátil", "ordenadores portátiles", "m"], mouse: ["ratón de ordenador", "ratones de ordenador", "m"],
  remote: ["mando a distancia", "mandos a distancia", "m"], keyboard: ["teclado", "teclados", "m"], "cell phone": ["teléfono móvil", "teléfonos móviles", "m"],
  microwave: ["microondas", "microondas", "m"], oven: ["horno", "hornos", "m"], toaster: ["tostadora", "tostadoras", "f"],
  sink: ["fregadero o lavabo", "fregaderos o lavabos", "m"], refrigerator: ["nevera", "neveras", "f"], book: ["libro", "libros", "m"],
  clock: ["reloj", "relojes", "m"], vase: ["jarrón", "jarrones", "m"], scissors: ["tijeras", "tijeras", "f"],
  "teddy bear": ["peluche", "peluches", "m"], "hair drier": ["secador de pelo", "secadores de pelo", "m"], toothbrush: ["cepillo de dientes", "cepillos de dientes", "m"],
};

/** MobileNet (ImageNet) → español. Solo categorías útiles y fiables; el resto no se dice. */
const MOBILE_ES: [RegExp, string][] = [
  [/coffee ?mug|^cup\b/, "una taza"], [/water bottle|pop bottle|beer bottle|wine bottle|water jug/, "una botella"], [/pill bottle/, "un bote de pastillas"],
  [/cellular telephone|cellphone|mobile phone|dial telephone|^telephone/, "un teléfono"], [/remote control/, "un mando a distancia"],
  [/computer keyboard|typewriter keyboard/, "un teclado"], [/mouse, computer/, "un ratón de ordenador"], [/laptop|notebook/, "un ordenador portátil"],
  [/monitor|screen|television/, "una pantalla o televisor"], [/desktop computer/, "un ordenador"], [/printer/, "una impresora"],
  [/wallet|purse/, "una cartera o monedero"], [/backpack/, "una mochila"], [/sunglass|spectacles|glasses/, "unas gafas"],
  [/wristwatch|digital watch|analog clock|wall clock|digital clock/, "un reloj"], [/umbrella/, "un paraguas"],
  [/running shoe|sneaker|loafer|clog|sandal|cowboy boot|shoe/, "un zapato"], [/sock/, "un calcetín"], [/jersey|sweatshirt|cardigan|t-shirt|pullover/, "una prenda de ropa, como una camiseta o un jersey"],
  [/jean|denim/, "unos pantalones vaqueros"], [/trench coat|fur coat|lab coat|poncho/, "un abrigo"], [/suit\b/, "un traje"], [/cap\b|cowboy hat|sombrero|bonnet/, "un gorro o sombrero"],
  [/bath towel|dishrag|paper towel/, "una toalla o trapo"], [/toilet tissue/, "papel higiénico"], [/soap dispenser/, "un dispensador de jabón"], [/lotion|sunscreen/, "un bote de crema"],
  [/toothbrush/, "un cepillo de dientes"], [/hair spray/, "un bote de espray"], [/perfume/, "un frasco de perfume"],
  [/pillow/, "una almohada o cojín"], [/quilt|comforter/, "una colcha o edredón"], [/studio couch|sofa/, "un sofá"], [/folding chair|rocking chair|barber chair|throne/, "una silla"],
  [/dining table|desk/, "una mesa o escritorio"], [/four-poster|crib/, "una cama"], [/wardrobe|chiffonier|china cabinet|bookcase/, "un mueble o armario"],
  [/sliding door|^door/, "una puerta"], [/window shade|window screen|shower curtain|curtain/, "una cortina o ventana"], [/lampshade|table lamp/, "una lámpara"],
  [/refrigerator/, "una nevera"], [/microwave/, "un microondas"], [/dishwasher/, "un lavavajillas"], [/washer|washing machine/, "una lavadora"],
  [/stove|oven/, "una cocina u horno"], [/toaster/, "una tostadora"], [/coffeepot|coffee maker|espresso maker/, "una cafetera"], [/teapot/, "una tetera"],
  [/frying pan|wok|caldron|dutch oven|crock pot/, "una sartén u olla"], [/ladle|spatula|wooden spoon/, "un utensilio de cocina"], [/plate\b/, "un plato"],
  [/mixing bowl|soup bowl/, "un cuenco"], [/beer glass|goblet/, "un vaso o copa"], [/can opener|corkscrew/, "un abrelatas o sacacorchos"],
  [/banana/, "plátanos"], [/granny smith|apple/, "una manzana"], [/orange|lemon/, "un cítrico, como una naranja o un limón"], [/strawberry/, "fresas"], [/pineapple/, "una piña"],
  [/bagel|french loaf|pretzel/, "pan"], [/pizza/, "una pizza"], [/ice cream/, "un helado"], [/head cabbage|broccoli|cauliflower|cucumber|bell pepper|zucchini/, "verduras"],
  [/envelope/, "un sobre"], [/menu|book jacket|comic book|binder/, "un papel o libro"], [/carton|packet|box\b|crate/, "una caja o envase"], [/plastic bag/, "una bolsa de plástico"],
  [/scissors/, "unas tijeras"], [/ballpoint|fountain pen|pencil/, "un bolígrafo o lápiz"], [/power drill|screwdriver|hammer|wrench/, "una herramienta"],
  [/switch, electric switch/, "un interruptor"], [/radiator/, "un radiador"], [/fan\b|electric fan/, "un ventilador"], [/vacuum/, "una aspiradora"], [/broom|mop/, "una escoba o fregona"],
  [/pot, flowerpot|flowerpot/, "una planta en maceta"], [/vase/, "un jarrón"], [/candle/, "una vela"], [/teddy/, "un peluche"], [/guitar|piano|violin/, "un instrumento musical"],
  [/tabby|tiger cat|persian cat|siamese|egyptian cat/, "un gato"], [/retriever|terrier|spaniel|shepherd|poodle|labrador|collie|pug|chihuahua|beagle|dog/, "un perro"],
  [/street sign/, "una señal de tráfico"], [/traffic light/, "un semáforo"], [/crosswalk|zebra crossing/, "un paso de peatones"], [/park bench/, "un banco"],
  [/car wheel|sports car|convertible|minivan|cab\b|limousine|jeep|pickup|police van/, "un coche"], [/moped|scooter|motor scooter/, "una moto o patinete"],
  [/mountain bike|bicycle/, "una bicicleta"], [/school bus|trolleybus|passenger car/, "un autobús o vehículo grande"], [/stairs|staircase/, "unas escaleras"],
  [/wheelchair/, "una silla de ruedas"], [/walking stick|crutch/, "un bastón o muleta"], [/mailbox/, "un buzón"], [/trash can|ashcan|garbage/, "un cubo de basura"],
  [/medicine chest/, "un botiquín"], [/syringe/, "una jeringa"], [/plug|power cord/, "un enchufe o cable"], [/key\b|padlock/, "una llave o candado"],
];
function mobileToEs(className: string): string | null {
  const c = className.toLowerCase();
  for (const [re, es] of MOBILE_ES) if (re.test(c)) return es;
  return null;
}

/* ---------- Color (compartido con Colores) ---------- */
export function colorName(r: number, g: number, b: number): string {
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
  if (r > 110 && g > 60 && g < 120 && b < 90) return "marrón";
  if (b > g && b > r) return "azul";
  if (g > r && g > b) return "verde";
  return "un tono intermedio";
}

/* ---------- Detección ---------- */
export interface Det {
  label: string; name: string; plural: string; gender: G; score: number;
  cx: number; cy: number; area: number; side: "izquierda" | "delante" | "derecha"; dist: string; color?: string;
  /** Recuadro real del objeto, normalizado 0–1 (para dibujarlo sobre la imagen). */
  bx?: number; by?: number; bw?: number; bh?: number;
}
export interface VisionResult { objects: Det[]; scene: string | null; sceneScore: number; brightness: number; ok: boolean }

function dims(src: Src) {
  if (src instanceof HTMLVideoElement) return { W: src.videoWidth, H: src.videoHeight };
  if (src instanceof HTMLImageElement) return { W: src.naturalWidth, H: src.naturalHeight };
  return { W: src.width, H: src.height };
}

/** Reduce a 640 px como máximo (más rápido y igual de preciso para estos modelos). */
function toCanvas(src: Src, max = 640): HTMLCanvasElement {
  const { W, H } = dims(src);
  const k = Math.min(1, max / Math.max(W, H));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
  c.getContext("2d", { willReadFrequently: true })!.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

function regionColor(c: HTMLCanvasElement, x: number, y: number, bw: number, bh: number): string | undefined {
  try {
    // zona central del objeto (evita el fondo)
    const sx = Math.round(x + bw * 0.3), sy = Math.round(y + bh * 0.3), sw = Math.max(2, Math.round(bw * 0.4)), sh = Math.max(2, Math.round(bh * 0.4));
    const d = c.getContext("2d", { willReadFrequently: true })!.getImageData(sx, sy, sw, sh).data;
    const count = new Map<string, number>();
    for (let i = 0; i < d.length; i += 16) { const n = colorName(d[i], d[i + 1], d[i + 2]); count.set(n, (count.get(n) ?? 0) + 1); }
    const [best, n] = [...count.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
    const total = d.length / 16;
    return best && best !== "un tono intermedio" && n / total > 0.35 ? best : undefined;
  } catch { return undefined; }
}

function brightnessOf(c: HTMLCanvasElement): number {
  const d = c.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data;
  let s = 0, n = 0;
  for (let i = 0; i < d.length; i += 40) { s += (d[i] + d[i + 1] + d[i + 2]) / 3; n++; }
  return n ? s / n : 128;
}

/** Analiza una imagen o el vídeo en directo. withScene: también MobileNet (más lento). */
export async function detectObjects(src: Src, opts?: { withScene?: boolean; minScore?: number }): Promise<VisionResult> {
  await preloadVision();
  const model = await cocoP!;
  const c = toCanvas(src);
  const W = c.width, H = c.height;
  const preds = await model.detect(c, 20, opts?.minScore ?? 0.4);
  const objects: Det[] = preds.map((p) => {
    const [x, y, bw, bh] = p.bbox;
    const es = COCO_ES[p.class] ?? [p.class, p.class, "m" as G];
    const cx = (x + bw / 2) / W, cy = (y + bh / 2) / H, area = (bw * bh) / (W * H);
    const side = cx < 0.37 ? "izquierda" : cx > 0.63 ? "derecha" : "delante";
    const dist = area > 0.35 || bh / H > 0.85 ? "muy cerca" : area > 0.1 ? "cerca" : area > 0.025 ? "a media distancia" : "más lejos";
    const color = p.class === "person" ? undefined : regionColor(c, x, y, bw, bh);
    return { label: p.class, name: es[0], plural: es[1], gender: es[2], score: p.score, cx, cy, area, side, dist, color, bx: x / W, by: y / H, bw: bw / W, bh: bh / H } as Det;
  }).sort((a, b) => b.area * b.score - a.area * a.score);

  let scene: string | null = null, sceneScore = 0;
  if (opts?.withScene) {
    const mn = await mobileP;
    if (mn) {
      try {
        const top = await mn.classify(c, 5);
        for (const t of top) { const es = mobileToEs(t.className); if (es && t.probability > 0.12) { scene = es; sceneScore = t.probability; break; } }
      } catch { /* sin escena */ }
    }
  }
  return { objects, scene, sceneScore, brightness: brightnessOf(c), ok: true };
}

/* ---------- Frases habladas ---------- */
const NUM = ["", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"];
const art = (d: Pick<Det, "gender" | "name">) => (/^(tijeras|esquís)$/.test(d.name) ? "unas" : d.gender === "f" ? "una" : "un");
const where = (side: Det["side"]) => (side === "delante" ? "delante de ti" : `a tu ${side}`);
const hedge = (s: number) => (s >= 0.7 ? "" : s >= 0.55 ? "creo que hay " : "posiblemente ");

/** Descripción honesta: qué hay, dónde, a qué distancia aproximada y con qué seguridad. */
export function describeVision(r: VisionResult, opts?: { short?: boolean }): string {
  const groups = new Map<string, Det[]>();
  for (const o of r.objects) { const g = groups.get(o.label) ?? []; g.push(o); groups.set(o.label, g); }
  const parts: string[] = [];
  for (const g of [...groups.values()].slice(0, opts?.short ? 3 : 5)) {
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
    txt = single
      ? (/^(creo|posiblemente)/.test(p0) ? `${cap(p0)}.` : `Veo ${p0}.`)
      : `Veo varias cosas. ${parts.map(cap).join(". ")}.`;
    if (r.scene && !opts?.short && !parts.some((p) => p.includes(r.scene!.replace(/^(un|una|unos|unas) /, "")))) txt += ` En conjunto, la imagen parece mostrar ${r.scene}.`;
  } else if (r.scene) {
    txt = `${r.sceneScore > 0.45 ? "Creo que es" : "Puede que sea"} ${r.scene}. No lo veo con total seguridad.`;
  } else {
    txt = "No reconozco ningún objeto con seguridad.";
  }
  if (r.brightness < 55) txt += " La imagen está muy oscura; si puedes, enciende una luz.";
  else if (r.brightness > 215) txt += " Hay mucha luz o un reflejo; prueba a cambiar un poco el ángulo.";
  return txt.replace(/\s+/g, " ").trim();
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- Buscar un objeto concreto ---------- */
const FIND_SYNONYMS: [RegExp, string[], RegExp?][] = [
  [/\b(movil|telefono|celular|smartphone)\b/, ["cell phone"], /telephone|cellphone|mobile phone/],
  [/\b(taza|vaso|tazon)\b/, ["cup", "wine glass"], /mug|cup|beer glass/],
  [/\b(botella|agua)\b/, ["bottle"], /bottle|water jug/],
  [/\b(copa)\b/, ["wine glass"]],
  [/\b(silla|asiento)\b/, ["chair"]], [/\b(sofa|sillon)\b/, ["couch"]], [/\b(mesa)\b/, ["dining table"], /desk|dining table/],
  [/\b(cama)\b/, ["bed"]], [/\b(inodoro|vater|wc|retrete)\b/, ["toilet"]], [/\b(lavabo|fregadero|grifo)\b/, ["sink"]],
  [/\b(nevera|frigorifico|refrigerador|heladera)\b/, ["refrigerator"]], [/\b(microondas)\b/, ["microwave"]], [/\b(horno)\b/, ["oven"]],
  [/\b(tele|television|televisor|pantalla)\b/, ["tv"]], [/\b(portatil|ordenador|computadora|laptop)\b/, ["laptop"]],
  [/\b(mando|control remoto)\b/, ["remote"], /remote control/], [/\b(teclado)\b/, ["keyboard"]], [/\b(raton)\b/, ["mouse"]],
  [/\b(libro|libreta|cuaderno)\b/, ["book"]], [/\b(reloj)\b/, ["clock"], /watch|clock/], [/\b(tijeras)\b/, ["scissors"]],
  [/\b(cepillo)\b/, ["toothbrush"]], [/\b(mochila)\b/, ["backpack"]], [/\b(bolso|cartera)\b/, ["handbag"], /wallet|purse/],
  [/\b(maleta)\b/, ["suitcase"]], [/\b(paraguas)\b/, ["umbrella"]], [/\b(persona|alguien|gente)\b/, ["person"]],
  [/\b(perro)\b/, ["dog"]], [/\b(gato)\b/, ["cat"]], [/\b(planta|maceta)\b/, ["potted plant"]], [/\b(plato|cuenco|bol)\b/, ["bowl"], /plate|bowl/],
  [/\b(cuchara)\b/, ["spoon"]], [/\b(tenedor)\b/, ["fork"]], [/\b(cuchillo)\b/, ["knife"]], [/\b(platano|banana)\b/, ["banana"]],
  [/\b(manzana)\b/, ["apple"]], [/\b(naranja)\b/, ["orange"]], [/\b(coche|carro|auto)\b/, ["car"]], [/\b(bici|bicicleta)\b/, ["bicycle"]],
  [/\b(semaforo)\b/, ["traffic light"]], [/\b(gafas|lentes)\b/, [], /glass|spectacles/],
  [/\b(zapato|zapatilla)\b/, [], /shoe|sneaker|loafer|sandal/], [/\b(llave|llaves)\b/, [], /\bkey\b|padlock/], [/\b(puerta)\b/, [], /door/],
];
export interface FindTarget { spoken: string; coco: string[]; mobile?: RegExp }
const PRETTY: Record<string, string> = {
  movil: "el móvil", telefono: "el teléfono", celular: "el celular", smartphone: "el móvil", taza: "la taza", vaso: "el vaso", tazon: "el tazón",
  botella: "la botella", agua: "el agua", copa: "la copa", silla: "la silla", asiento: "el asiento", sofa: "el sofá", sillon: "el sillón", mesa: "la mesa",
  cama: "la cama", inodoro: "el inodoro", vater: "el váter", wc: "el váter", retrete: "el retrete", lavabo: "el lavabo", fregadero: "el fregadero", grifo: "el grifo",
  nevera: "la nevera", frigorifico: "el frigorífico", refrigerador: "el refrigerador", heladera: "la heladera", microondas: "el microondas", horno: "el horno",
  tele: "la tele", television: "la televisión", televisor: "el televisor", pantalla: "la pantalla", portatil: "el portátil", ordenador: "el ordenador",
  computadora: "la computadora", laptop: "el portátil", mando: "el mando", "control remoto": "el control remoto", teclado: "el teclado", raton: "el ratón",
  libro: "el libro", libreta: "la libreta", cuaderno: "el cuaderno", reloj: "el reloj", tijeras: "las tijeras", cepillo: "el cepillo", mochila: "la mochila",
  bolso: "el bolso", cartera: "la cartera", maleta: "la maleta", paraguas: "el paraguas", persona: "una persona", alguien: "a alguien", gente: "gente",
  perro: "el perro", gato: "el gato", planta: "la planta", maceta: "la maceta", plato: "el plato", cuenco: "el cuenco", bol: "el bol", cuchara: "la cuchara",
  tenedor: "el tenedor", cuchillo: "el cuchillo", platano: "el plátano", banana: "la banana", manzana: "la manzana", naranja: "la naranja", coche: "el coche",
  carro: "el carro", auto: "el auto", bici: "la bici", bicicleta: "la bicicleta", semaforo: "el semáforo", gafas: "las gafas", lentes: "los lentes",
  zapato: "el zapato", zapatilla: "la zapatilla", llave: "la llave", llaves: "las llaves", puerta: "la puerta",
};
/** "busca mi móvil" → objetivo; null si no sé reconocer ese objeto. */
export function findTarget(t: string): FindTarget | null {
  for (const [re, coco, mob] of FIND_SYNONYMS) {
    const m = t.match(re);
    if (m) return { spoken: PRETTY[m[1]] ?? m[1], coco, mobile: mob };
  }
  return null;
}
export async function locate(src: Src, target: FindTarget): Promise<Det | "scene" | null> {
  const r = await detectObjects(src, { minScore: 0.35 });
  const hit = r.objects.find((o) => target.coco.includes(o.label));
  if (hit) return hit;
  if (target.mobile) {
    const mn = await mobileP;
    if (mn) {
      try {
        const top = await mn.classify(toCanvas(src, 448), 5);
        if (top.some((x) => target.mobile!.test(x.className.toLowerCase()) && x.probability > 0.15)) return "scene";
      } catch { /* nada */ }
    }
  }
  return null;
}

/* ---------- IA visual del servidor (opcional) ---------- */
export async function serverDescribe(dataUrl: string, question?: string): Promise<string | null> {
  if (!cfg("apiBase")) return null;
  try {
    const img = new Image();
    await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = () => fail(); img.src = dataUrl; });
    const small = toCanvas(img, 900).toDataURL("image/jpeg", 0.8);
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 15000);
    const res = await fetch("/api/vision", {
      method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: small, question }),
    });
    clearTimeout(to);
    const j = await res.json();
    return j?.mode === "ai" && j.text ? String(j.text) : null;
  } catch { return null; }
}
