import "server-only";

/**
 * Synchronisation Notion (optionnelle) — API officielle Notion.
 * NOTION_TOKEN : jeton d'une intégration interne ; NOTION_PARENT_PAGE_ID : page où créer les bilans ;
 * NOTION_DATABASE_ID : base d'événements (propriétés : Nom, Date, Communauté, Format, Participants, Jeunes, Femmes, Statut).
 */
const API = "https://api.notion.com/v1";
const VERSION = "2022-06-28";

export const notionConfig = () => ({
  enabled: Boolean(process.env.NOTION_TOKEN),
  pages: Boolean(process.env.NOTION_TOKEN && process.env.NOTION_PARENT_PAGE_ID),
  database: Boolean(process.env.NOTION_TOKEN && process.env.NOTION_DATABASE_ID),
});

async function call(path: string, body: unknown) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
      "Notion-Version": VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Notion ${res.status} : ${j.message ?? "erreur"}`);
  return j as { id: string; url?: string };
}

type RichText = { type: "text"; text: { content: string }; annotations?: { bold?: boolean } }[];
const rt = (s: string): RichText => {
  const out: RichText = [];
  s.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).forEach((part) => {
    const bold = part.startsWith("**") && part.endsWith("**");
    const content = bold ? part.slice(2, -2) : part;
    for (let i = 0; i < content.length; i += 1900) out.push({ type: "text", text: { content: content.slice(i, i + 1900) }, ...(bold ? { annotations: { bold: true } } : {}) });
  });
  return out;
};

/** Markdown simple → blocs Notion (titres, listes, paragraphes, tableaux en texte). */
export function markdownToBlocks(md: string) {
  const blocks: Record<string, unknown>[] = [];
  for (const line of md.split("\n")) {
    const l = line.trimEnd();
    if (!l.trim() || /^\|?\s*-{3,}/.test(l)) continue;
    let m: RegExpMatchArray | null;
    if ((m = l.match(/^(#{1,3})\s+(.*)/))) {
      const t = `heading_${m[1].length}` as const;
      blocks.push({ object: "block", type: t, [t]: { rich_text: rt(m[2]) } });
    } else if ((m = l.match(/^\s*[-*]\s+(.*)/))) blocks.push({ object: "block", type: "bulleted_list_item", bulleted_list_item: { rich_text: rt(m[1]) } });
    else if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) blocks.push({ object: "block", type: "numbered_list_item", numbered_list_item: { rich_text: rt(m[1]) } });
    else if (l.startsWith("|")) blocks.push({ object: "block", type: "paragraph", paragraph: { rich_text: rt(l.split("|").map((c) => c.trim()).filter(Boolean).join("  ·  ")) } });
    else blocks.push({ object: "block", type: "paragraph", paragraph: { rich_text: rt(l.replace(/^_|_$/g, "")) } });
  }
  return blocks.slice(0, 100); // limite de l'API par requête
}

export async function createNotionPage(title: string, markdown: string) {
  return call("/pages", {
    parent: { page_id: process.env.NOTION_PARENT_PAGE_ID },
    properties: { title: { title: [{ type: "text", text: { content: title } }] } },
    children: markdownToBlocks(markdown),
  });
}

export async function pushEventsToNotion(
  rows: { title: string; date: string; community: string; type: string; status: string; total: number; youth: number; women: number }[],
) {
  let n = 0;
  for (const r of rows) {
    await call("/pages", {
      parent: { database_id: process.env.NOTION_DATABASE_ID },
      properties: {
        Nom: { title: [{ type: "text", text: { content: r.title } }] },
        Date: { date: { start: r.date } },
        Communauté: { select: { name: r.community.slice(0, 100) } },
        Format: { select: { name: r.type } },
        Statut: { select: { name: r.status } },
        Participants: { number: r.total },
        Jeunes: { number: r.youth },
        Femmes: { number: r.women },
      },
    });
    n++;
  }
  return n;
}
