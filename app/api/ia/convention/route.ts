import { apiGuard, json } from "@/lib/api";
import { audit } from "@/lib/authz";
import { aiEnabled, conventionsAiAllowed, extractConvention } from "@/lib/ai";
import { listCommunities } from "@/lib/data";

const MAX = 8 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

export async function POST(req: Request) {
  const u = await apiGuard({ admin: true });
  if (u instanceof Response) return u;
  if (!(await conventionsAiAllowed())) return json({ error: "Lecture par l'IA désactivée : saisissez la convention." }, 409);
  if (!aiEnabled()) return json({ error: "La lecture automatique nécessite une clé d'IA (GEMINI_API_KEY, gratuite, ou ANTHROPIC_API_KEY)." }, 503);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "Aucun fichier reçu" }, 400);
  if (!TYPES.includes(file.type)) return json({ error: "Format accepté : photo (JPEG, PNG, WebP) ou PDF" }, 400);
  if (file.size > MAX) return json({ error: "Fichier trop lourd (8 Mo maximum)" }, 400);
  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  try {
    const data = await extractConvention({ base64, mediaType: file.type });
    // Rapprochement avec le registre des communautés
    const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
    const comms = await listCommunities();
    const match = data.communityName
      ? comms.find((c) => norm(data.communityName!).includes(norm(c.name)) || norm(c.name).includes(norm(data.communityName!)) || (c.acronym && norm(data.communityName!).includes(norm(c.acronym))))
      : undefined;
    await audit(u, "ai.convention_scan", { entityType: "convention", summary: `Lecture IA d'une convention papier (${file.name})` });
    return json({ data, communityId: match?.id ?? null });
  } catch (e) {
    console.error("[ia/convention]", e);
    return json({ error: e instanceof Error ? e.message : "Lecture impossible" }, 502);
  }
}
