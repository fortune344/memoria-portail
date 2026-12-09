import { apiGuard, json } from "@/lib/api";
import { audit } from "@/lib/authz";
import { getConventionFile } from "@/lib/conventions";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await apiGuard({ admin: true });
  if (u instanceof Response) return u;
  const { id } = await params;
  const f = await getConventionFile(id);
  if (!f) return json({ error: "Introuvable" }, 404);
  await audit(u, "convention.file_download", { entityType: "convention", entityId: f.conventionId, summary: `Consultation du scan « ${f.fileName} »` });
  return new Response(Buffer.from(f.dataBase64, "base64"), {
    headers: {
      "Content-Type": f.mimeType,
      "Content-Disposition": `inline; filename="${encodeURIComponent(f.fileName)}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
