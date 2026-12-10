"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin, audit } from "@/lib/authz";
import { setSetting } from "@/lib/settings";

/**
 * Autorise ou non l'envoi des conventions (confidentielles) à un fournisseur d'IA :
 * lecture d'une convention scannée et réponses de l'assistant sur les conventions.
 */
export async function setConventionsAi(form: FormData) {
  const u = await requireAdmin();
  const allowed = form.get("allowed") === "true";
  await setSetting("ai.conventions_allowed", allowed ? "true" : "false");
  await audit(u, "settings.ai_conventions", {
    summary: allowed ? "Lecture des conventions par l'IA autorisée" : "Lecture des conventions par l'IA désactivée",
  });
  revalidatePath("/espace", "layout");
}
