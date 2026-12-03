import { NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/db";
import { users, settingsRows, homeRooms, homeConnections, historyItems, destinations, emergencyContacts, chatMessages } from "@/db/schema";

export const dynamic = "force-dynamic";

function owner(req: Request, body?: Record<string, unknown>): string {
  const u = new URL(req.url);
  const o = u.searchParams.get("owner") || (body?.ownerKey as string) || "guest";
  return String(o).slice(0, 120) || "guest";
}
const hash = (s: string) => {
  let h = 0; for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return `h${Math.abs(h)}_${s.length}`;
};

export async function GET(req: Request) {
  try {
    const o = owner(req);
    const [rooms, conns, hist, dests, contacts, chats, setting] = await Promise.all([
      db.select().from(homeRooms).where(eq(homeRooms.ownerKey, o)).orderBy(homeRooms.createdAt),
      db.select().from(homeConnections).where(eq(homeConnections.ownerKey, o)),
      db.select().from(historyItems).where(eq(historyItems.ownerKey, o)).orderBy(desc(historyItems.createdAt)).limit(120),
      db.select().from(destinations).where(eq(destinations.ownerKey, o)).orderBy(desc(destinations.createdAt)).limit(40),
      db.select().from(emergencyContacts).where(eq(emergencyContacts.ownerKey, o)),
      db.select().from(chatMessages).where(eq(chatMessages.ownerKey, o)).orderBy(desc(chatMessages.createdAt)).limit(60),
      db.select().from(settingsRows).where(eq(settingsRows.ownerKey, o)).limit(1),
    ]);
    return NextResponse.json({
      ok: true, rooms, connections: conns, history: hist, destinations: dests, contacts,
      chats: chats.reverse(), settings: setting[0]?.data ?? null,
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 200 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action || "");
    const o = owner(req, body);

    if (action === "register") {
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (!name || !email.includes("@") || password.length < 4) return NextResponse.json({ ok: false, error: "Revisa tu nombre, un correo válido y una contraseña de al menos 4 caracteres." });
      const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (existing.length) return NextResponse.json({ ok: false, error: "Ese correo ya tiene una cuenta. Inicia sesión." });
      const [u] = await db.insert(users).values({ name, email, passwordHash: hash(password) }).returning();
      return NextResponse.json({ ok: true, user: { id: u.id, name: u.name, email: u.email } });
    }
    if (action === "login") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (!u || u.passwordHash !== hash(password)) return NextResponse.json({ ok: false, error: "Correo o contraseña no coinciden. Puedes continuar como invitado si lo prefieres." });
      return NextResponse.json({ ok: true, user: { id: u.id, name: u.name, email: u.email } });
    }
    if (action === "saveSettings") {
      await db.insert(settingsRows).values({ ownerKey: o, data: body.settings ?? {} })
        .onConflictDoUpdate({ target: settingsRows.ownerKey, set: { data: body.settings ?? {}, updatedAt: new Date() } });
      return NextResponse.json({ ok: true });
    }
    if (action === "addRoom") {
      const [r] = await db.insert(homeRooms).values({
        ownerKey: o, name: String(body.name || "Habitación"), roomType: String(body.roomType || "Habitación"),
        landmarks: String(body.landmarks || ""), furniture: String(body.furniture || ""),
        isEntry: body.isEntry ? 1 : 0,
      }).returning();
      return NextResponse.json({ ok: true, room: r });
    }
    if (action === "deleteRoom") {
      await db.delete(homeRooms).where(and(eq(homeRooms.id, Number(body.id)), eq(homeRooms.ownerKey, o)));
      return NextResponse.json({ ok: true });
    }
    if (action === "addConnection") {
      await db.insert(homeConnections).values({ ownerKey: o, fromRoom: String(body.fromRoom), toRoom: String(body.toRoom), description: String(body.description || "") });
      return NextResponse.json({ ok: true });
    }
    if (action === "deleteConnection") {
      await db.delete(homeConnections).where(and(eq(homeConnections.id, Number(body.id)), eq(homeConnections.ownerKey, o)));
      return NextResponse.json({ ok: true });
    }
    if (action === "addHistory") {
      const [h] = await db.insert(historyItems).values({ ownerKey: o, kind: String(body.kind || "nota"), title: String(body.title || "Registro").slice(0, 200), content: String(body.content || "").slice(0, 8000) }).returning();
      return NextResponse.json({ ok: true, item: h });
    }
    if (action === "deleteHistory") {
      await db.delete(historyItems).where(and(eq(historyItems.id, Number(body.id)), eq(historyItems.ownerKey, o)));
      return NextResponse.json({ ok: true });
    }
    if (action === "clearHistory") {
      await db.delete(historyItems).where(eq(historyItems.ownerKey, o));
      return NextResponse.json({ ok: true });
    }
    if (action === "addDestination") {
      await db.insert(destinations).values({ ownerKey: o, name: String(body.name), detail: String(body.detail || "") });
      return NextResponse.json({ ok: true });
    }
    if (action === "deleteDestination") {
      await db.delete(destinations).where(and(eq(destinations.id, Number(body.id)), eq(destinations.ownerKey, o)));
      return NextResponse.json({ ok: true });
    }
    if (action === "addContact") {
      await db.insert(emergencyContacts).values({ ownerKey: o, name: String(body.name), phone: String(body.phone), relation: String(body.relation || "") });
      return NextResponse.json({ ok: true });
    }
    if (action === "deleteContact") {
      await db.delete(emergencyContacts).where(and(eq(emergencyContacts.id, Number(body.id)), eq(emergencyContacts.ownerKey, o)));
      return NextResponse.json({ ok: true });
    }
    if (action === "addChat") {
      await db.insert(chatMessages).values({ ownerKey: o, role: String(body.role || "user"), content: String(body.content || "").slice(0, 4000) });
      return NextResponse.json({ ok: true });
    }
    if (action === "clearChats") {
      await db.delete(chatMessages).where(eq(chatMessages.ownerKey, o));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ ok: false, error: "Acción no reconocida" });
  } catch (e) {
    return NextResponse.json({ ok: false, error: "No se pudo guardar en este momento. Tu información también se guarda en este dispositivo." }, { status: 200 });
  }
}
