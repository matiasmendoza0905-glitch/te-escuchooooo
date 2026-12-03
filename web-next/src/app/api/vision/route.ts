import { NextResponse } from "next/server";

/* IA visual de Sam (opcional). Si OPENAI_API_KEY (o AI_API_KEY) está configurada,
   describe la foto con un modelo con visión compatible con la API de OpenAI.
   La clave vive solo en el servidor. Sin clave, la app usa la visión del teléfono. */

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const image: string = typeof body.image === "string" ? body.image : "";
    const question: string = typeof body.question === "string" ? body.question.slice(0, 300) : "";
    const apiKey = process.env.OPENAI_API_KEY || process.env.AI_API_KEY;
    const base = (process.env.AI_API_URL || "https://api.openai.com/v1").replace(/\/$/, "");
    const model = process.env.AI_VISION_MODEL || process.env.AI_MODEL || "gpt-4o-mini";
    if (!apiKey || !image.startsWith("data:image/") || image.length > 4_000_000) return NextResponse.json({ mode: "local", text: null });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 300,
        messages: [
          {
            role: "system",
            content: "Eres Sam, el asistente de voz de la app TE ESCUCHO, y describes fotos a una persona ciega. Responde en español, en 2 a 4 frases cortas para leer en voz alta, sin listas ni símbolos. Di primero el objeto principal, luego los demás con su posición (a tu izquierda, delante de ti, a tu derecha) y distancia aproximada (muy cerca, cerca, lejos). Menciona colores útiles y lee cualquier texto visible importante (etiquetas, precios, fechas de caducidad). Avisa de posibles peligros (escalones, objetos en el suelo, bordes, fuego). Si no estás seguro, dilo. Nunca inventes ni afirmes que un camino está libre.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: question || "¿Qué tengo delante?" },
              { type: "image_url", image_url: { url: image, detail: "low" } },
            ],
          },
        ],
      }),
    });
    clearTimeout(timer);
    if (!res.ok) return NextResponse.json({ mode: "local", text: null });
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    return NextResponse.json({ mode: text ? "ai" : "local", text: text ?? null });
  } catch {
    return NextResponse.json({ mode: "local", text: null });
  }
}
