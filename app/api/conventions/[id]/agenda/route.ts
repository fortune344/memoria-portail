import { apiGuard, json } from "@/lib/api";
import { audit } from "@/lib/authz";
import { getConvention } from "@/lib/conventions";
import { conventionIcs } from "@/lib/convention-extras";

/** Échéances d'une convention en fichier d'agenda (.ics) : date limite de préavis et fin. Admins seulement. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await apiGuard({ admin: true });
  if (u instanceof Response) return u;
  const { id } = await params;
  const c = await getConvention(id);
  if (!c) return json({ error: "Introuvable" }, 404);
  await audit(u, "convention.agenda", { entityType: "convention", entityId: c.id, summary: `Échéances de la convention ${c.reference} ajoutées à un agenda` });
  const file = `${c.reference.replace(/[^\w.-]+/g, "-")}.ics`;
  return new Response(conventionIcs(c, c.communityName, new Date()), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
