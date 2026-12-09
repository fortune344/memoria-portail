import { describe, expect, it } from "vitest";
import { renderMarkdown } from "@/lib/markdown";

describe("renderMarkdown — comptes rendus", () => {
  it("échappe tout HTML injecté (pas de XSS via un compte rendu)", () => {
    const html = renderMarkdown('<script>alert(1)</script>\n<img src=x onerror="alert(2)">');
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
  });

  it("rend titres, listes, gras et tableaux", () => {
    const html = renderMarkdown("## Bilan\n\n- **42** participants\n- atelier\n\n| A | B |\n|---|---|\n| 1 | 2 |");
    expect(html).toContain("<h2>Bilan</h2>");
    expect(html).toMatch(/<ul>.*<strong>42<\/strong>/s);
    expect(html).toContain("<th>A</th>");
    expect(html).toContain("<td>2</td>");
  });

  it("n'autorise pas de lien javascript:", () => {
    expect(renderMarkdown("[x](javascript:alert(1))")).not.toContain('href="javascript:');
  });
});
