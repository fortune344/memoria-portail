import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/lib/authz";
import { getEvent } from "@/lib/data";
import { eventCheckinState } from "@/lib/checkin";
import { openCheckin } from "@/lib/actions/events";
import { qrSvg, publicBaseUrl } from "@/lib/qr";
import { LiveCount } from "@/components/LiveCount";
import { LogoMark } from "@/components/Logo";
import { fmtTime } from "@/lib/format";

export const metadata = { title: "Jour J, présence" };

/** Écran à projeter pendant l'événement : QR en grand, adresse lisible, compteur en direct. */
export default async function JourJ({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventAccess(id);
  const e = await getEvent(id);
  if (!e) notFound();
  const back = `/espace/evenements/${id}?onglet=jour-j`;
  const state = eventCheckinState(e);
  const h = await headers();
  const base = publicBaseUrl(h.get("x-forwarded-host") ?? h.get("host"), h.get("x-forwarded-proto") ?? "https");
  const url = e.checkinToken ? `${base}/p/${e.checkinToken}` : null;
  const svg = url ? await qrSvg(url) : null;
  const start = new Date(e.startsAt);

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-plane">
      <div className="mx-auto flex min-h-full max-w-[1400px] flex-col px-5 py-5 sm:px-10 sm:py-8">
        <header className="flex items-center justify-between gap-4">
          <Link href={back} className="inline-flex min-h-[40px] items-center gap-2 text-[14px] text-ink-2 hover:text-ink">
            <span aria-hidden>←</span> Quitter la projection
          </Link>
          <span className="flex items-center gap-2 text-[14px] text-ink-2">
            <LogoMark size={22} /> Mémoria
          </span>
        </header>

        <main className="grid flex-1 items-center gap-8 py-6 lg:grid-cols-[1fr_auto] lg:gap-16">
          <section className="min-w-0">
            <p className="kicker mb-2 flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: e.communityColor }} aria-hidden />
              {e.communityName} · {fmtTime(start)} · {e.venue}
            </p>
            <h1 className="display text-[clamp(34px,4.6vw,68px)] leading-[1.04]">{e.title}</h1>
            <p className="mt-5 text-[clamp(18px,2vw,28px)] font-semibold">Scannez pour signaler votre présence.</p>
            <p className="mt-1 text-[clamp(15px,1.4vw,20px)] text-ink-2">Anonyme · 10 secondes · ni nom, ni adresse IP</p>
            {url && (
              <p className="mt-4 text-[clamp(14px,1.3vw,18px)] text-ink-2">
                Sans appareil photo : <span className="break-all font-mono font-semibold text-ink">{url.replace(/^https?:\/\//, "")}</span>
              </p>
            )}
            <div className="mt-8 border-t border-line pt-6">
              <LiveCount eventId={e.id} initialCount={e.checkins.total} initialState={state} />
            </div>
          </section>

          <section className="flex flex-col items-center">
            {svg ? (
              <div
                className={`rounded-[28px] bg-white p-5 shadow-[0_20px_60px_rgb(0_0_0/.08)] sm:p-7 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full ${state === "ouverte" ? "" : "opacity-35"}`}
                style={{ width: "min(78vw, 70vh, 620px)" }}
                aria-label={`QR code menant à ${url}`}
                role="img"
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            ) : (
              <div className="card max-w-sm p-6 text-center">
                <p className="display text-[22px]">Pas encore de QR</p>
                <p className="mt-1 text-[14px] text-ink-2">Ouvrez la présence : le QR est créé à ce moment-là.</p>
              </div>
            )}
            {state !== "ouverte" && (
              <form action={openCheckin} className="mt-5">
                <input type="hidden" name="id" value={e.id} />
                <button className="btn-primary">{state === "fermee" ? "Rouvrir la présence" : "Ouvrir la présence maintenant"}</button>
              </form>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
