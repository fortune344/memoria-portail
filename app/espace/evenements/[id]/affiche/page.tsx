import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/lib/authz";
import { getEvent } from "@/lib/data";
import { regenerateCheckinToken } from "@/lib/actions/events";
import { qrSvg, publicBaseUrl } from "@/lib/qr";
import { LogoMark } from "@/components/Logo";
import { PrintButton } from "@/components/PrintButton";
import { fmtDateLong, fmtTime } from "@/lib/format";

export const metadata = { title: "Affiche de présence" };

/** Affiche A4 à imprimer et à poser à l'entrée : titre, date, QR, « Anonyme · 10 secondes ». */
export default async function Affiche({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventAccess(id);
  const e = await getEvent(id);
  if (!e) notFound();
  const back = `/espace/evenements/${id}?onglet=jour-j`;
  const h = await headers();
  const base = publicBaseUrl(h.get("x-forwarded-host") ?? h.get("host"), h.get("x-forwarded-proto") ?? "https");
  const url = e.checkinToken ? `${base}/p/${e.checkinToken}` : null;
  const svg = url ? await qrSvg(url) : null;
  const start = new Date(e.startsAt);
  const end = e.endsAt ? new Date(e.endsAt) : null;

  return (
    <div className="rise">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={back} className="inline-flex min-h-[32px] items-center gap-1 text-[13px] text-ink-2 hover:text-ink">
          <span aria-hidden>←</span> {e.title}
        </Link>
        <div className="flex items-center gap-3">
          <p className="hidden text-[13px] text-ink-3 sm:block">Format A4, marges par défaut</p>
          {svg && <PrintButton label="Imprimer l'affiche" />}
        </div>
      </div>

      {!svg ? (
        <div className="card mx-auto max-w-md p-6 text-center">
          <p className="display text-[22px]">Pas encore de QR pour cet événement</p>
          <p className="mt-1 text-[14px] text-ink-2">Créez-le maintenant : l&apos;affiche peut être imprimée à l&apos;avance, la présence ne s&apos;ouvrira qu&apos;au moment prévu.</p>
          <form action={regenerateCheckinToken} className="mt-4">
            <input type="hidden" name="id" value={e.id} />
            <button className="btn-primary">Créer le QR</button>
          </form>
        </div>
      ) : (
        <article
          aria-label="Aperçu de l'affiche"
          className="mx-auto flex aspect-[210/297] w-full max-w-[640px] flex-col bg-white px-[7%] py-[8%] text-center shadow-[0_10px_40px_rgb(0_0_0/.08)] print:aspect-auto print:h-[250mm] print:max-w-none print:break-after-avoid print:p-0 print:shadow-none"
        >
          <p className="kicker flex items-center justify-center gap-2 !text-[12px]">
            <span className="inline-block h-2.5 w-2.5 rounded-full print:[print-color-adjust:exact]" style={{ background: e.communityColor }} aria-hidden />
            {e.communityName}
          </p>
          <h1 className="display mt-3 text-[clamp(26px,5vw,40px)] leading-[1.08] print:text-[30pt]">{e.title}</h1>
          <p className="mt-2 text-[15px] text-ink-2 print:text-[12pt]">
            {fmtDateLong(start)} · {fmtTime(start)}
            {end ? ` – ${fmtTime(end)}` : ""} · {e.venue}
          </p>

          <div className="mx-auto my-[6%] w-[62%] [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" role="img" aria-label={`QR code menant à ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />

          <p className="text-[clamp(18px,3.4vw,26px)] font-semibold print:text-[20pt]">Scannez pour signaler votre présence</p>
          <p className="mt-1 text-[clamp(15px,2.6vw,20px)] text-ink-2 print:text-[15pt]">Anonyme · 10 secondes</p>
          <p className="mt-3 break-all font-mono text-[12px] text-ink-3 print:text-[9pt]">{url!.replace(/^https?:\/\//, "")}</p>

          <div className="mt-auto flex items-center justify-center gap-2 pt-6 text-[12px] text-ink-3 print:text-[9pt]">
            <LogoMark size={18} /> Mémoria · aucune donnée nominative, ni adresse IP
          </div>
        </article>
      )}
    </div>
  );
}
