import { NextResponse } from "next/server";

/* Backend de IA de Sam (TE ESCUCHO).
   Si OPENAI_API_KEY (o AI_API_KEY) está configurada, las peticiones se envían
   a un servicio compatible con la API de OpenAI DESDE EL SERVIDOR (la clave
   nunca llega al navegador ni al APK). Sin clave, la app usa su cerebro
   conversacional local y funciona sin internet. */

export const dynamic = "force-dynamic";

interface ChatMsg { role: string; content: string }

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const messages: ChatMsg[] = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
    const context: string = typeof body.context === "string" ? body.context.slice(0, 1500) : "";
    const apiKey = process.env.OPENAI_API_KEY || process.env.AI_API_KEY;
    const base = (process.env.AI_API_URL || "https://api.openai.com/v1").replace(/\/$/, "");
    const model = process.env.AI_MODEL || "gpt-4o-mini";

    if (!apiKey || !messages.length) {
      return NextResponse.json({ mode: "local", text: null });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0.6,
        max_tokens: 500,
        messages: [
          {
            role: "system",
            content: `Te llamas Sam y eres el asistente personal por voz de la app TE ESCUCHO, cálido y paciente, para una persona ciega o con discapacidad visual. Tu mundo, sin límites. Conversa en español natural, breve y claro para ser leído en voz alta. Haz preguntas de seguimiento, confirma antes de acciones importantes y nunca prometas seguridad total en desplazamientos. ${context}`,
          },
          ...messages.filter((m) => m.role === "user" || m.role === "assistant").map((m) => ({ role: m.role, content: String(m.content).slice(0, 2000) })),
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
