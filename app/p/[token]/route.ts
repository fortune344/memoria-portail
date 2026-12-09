import { eq } from "drizzle-orm";
import { db, ensureDb } from "@/lib/db";
import { eventCheckins, events } from "@/db/schema";
import { CHECKIN_HOURS, checkinPage, eventCheckinState, isAgeBand, isGender, type CheckinView } from "@/lib/checkin";

/**
 * Page de présence ouverte par le QR : HTML brut sans JavaScript (téléphones modestes, réseau lent).
 * Aucune donnée personnelle n'est enregistrée ; un cookie de 12 h évite les doublons depuis le même téléphone.
 */

type Ctx = { params: Promise<{ token: string }> };

function html(view: CheckinView, status = 200, extra: Record<string, string> = {}) {
  return new Response(checkinPage(view), {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", ...extra },
  });
}

async function findEvent(token: string) {
  if (!token || token.length > 64) return null;
  await ensureDb();
  const [e] = await db
    .select({
      id: events.id,
      title: events.title,
      status: events.status,
      startsAt: events.startsAt,
      endsAt: events.endsAt,
      checkinOpenedAt: events.checkinOpenedAt,
      checkinClosedAt: events.checkinClosedAt,
    })
    .from(events)
    .where(eq(events.checkinToken, token))
    .limit(1);
  return e ?? null;
}

const cookieName = (eventId: string) => `mp_${eventId}`;
const hasCookie = (req: Request, name: string) =>
  (req.headers.get("cookie") ?? "").split(";").some((c) => c.trim().startsWith(`${name}=`));

const stateOf = (e: NonNullable<Awaited<ReturnType<typeof findEvent>>>) => eventCheckinState(e);

export async function GET(req: Request, { params }: Ctx) {
  const { token } = await params;
  const e = await findEvent(token);
  if (!e) return html({ kind: "inconnu" }, 404);
  if (hasCookie(req, cookieName(e.id))) return html({ kind: "deja", title: e.title });
  const state = stateOf(e);
  if (state !== "ouverte") return html({ kind: state, title: e.title });
  return html({ kind: "form", title: e.title, token });
}

export async function POST(req: Request, { params }: Ctx) {
  const { token } = await params;
  const e = await findEvent(token);
  if (!e) return html({ kind: "inconnu" }, 404);
  if (hasCookie(req, cookieName(e.id))) return html({ kind: "deja", title: e.title });
  const state = stateOf(e);
  if (state !== "ouverte") return html({ kind: state, title: e.title }, 409);

  const form = await req.formData().catch(() => null);
  const ageBand = form?.get("ageBand");
  const gender = form?.get("gender");
  if (!isAgeBand(ageBand) || !isGender(gender)) {
    return html({ kind: "form", title: e.title, token, error: "Choisissez une réponse à chacune des deux questions." }, 400);
  }

  await db.insert(eventCheckins).values({ id: crypto.randomUUID(), eventId: e.id, ageBand, gender });
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return html({ kind: "merci", title: e.title }, 200, {
    "Set-Cookie": `${cookieName(e.id)}=1; Max-Age=${CHECKIN_HOURS * 3600}; Path=/; HttpOnly; SameSite=Lax${secure}`,
  });
}
