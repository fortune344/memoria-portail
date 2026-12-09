import type { Metadata } from "next";
import Vitrine from "@/components/vitrine/Vitrine";
import type { VCommunity, VEvent } from "@/components/vitrine/posters";
import { listCommunities, listEvents } from "@/lib/data";
import { EVENT_TYPES } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Vitrine 3D — Mémoria",
  description: "Les événements publics des communautés tech de Lomé à l'Institut français du Togo, en affiches et en lumière.",
};

const TZ = "Africa/Lome";
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { ...o, timeZone: TZ });
const fDay = fmt({ day: "2-digit" });
const fMon = fmt({ month: "short" });
const fYear = fmt({ year: "numeric" });
const fMonthYear = fmt({ month: "long", year: "numeric" });
const fLong = fmt({ day: "numeric", month: "long", year: "numeric" });
const fKey = fmt({ year: "numeric", month: "2-digit" });

export default async function VitrinePage() {
  const now = new Date();
  const [rows, comms] = await Promise.all([listEvents({ publicOnly: true, order: "asc", limit: 400 }), listCommunities({ publicOnly: true })]);

  // Données publiques uniquement : ni comptes rendus internes, ni coordonnées des référents.
  const events: VEvent[] = rows
    .filter((e) => e.status !== "annule" && (e.status === "realise" || new Date(e.startsAt) > now))
    .map((e) => {
      const d = new Date(e.startsAt);
      const upcoming = e.status !== "realise";
      return {
        id: e.id,
        title: e.title,
        type: EVENT_TYPES[e.type] ?? e.type,
        dateLabel: fLong.format(d),
        day: fDay.format(d),
        mon: fMon.format(d).replace(".", "").toUpperCase(),
        year: fYear.format(d),
        monthKey: fKey.format(d),
        monthLabel: fMonthYear.format(d).toUpperCase(),
        venue: e.venue ?? "Institut français du Togo",
        summary: e.summary ?? "",
        communityId: e.communityId,
        communityName: e.communityName,
        communitySlug: e.communitySlug,
        color: e.communityColor,
        participants: upcoming ? 0 : e.participantsTotal ?? 0,
        youth: upcoming ? 0 : e.participantsYouth ?? 0,
        women: upcoming ? 0 : e.participantsWomen ?? 0,
        upcoming,
      };
    });

  const communities: VCommunity[] = comms.map((c) => ({ id: c.id, name: c.name, acronym: c.acronym ?? c.name, color: c.color, slug: c.slug }));
  const done = events.filter((e) => !e.upcoming);
  const totals = {
    people: done.reduce((a, e) => a + e.participants, 0),
    youth: done.reduce((a, e) => a + e.youth, 0),
    women: done.reduce((a, e) => a + e.women, 0),
    done: done.length,
    upcoming: events.length - done.length,
  };
  // On ouvre la spirale sur le dernier événement réalisé.
  const firstUpcoming = events.findIndex((e) => e.upcoming);
  const startIndex = firstUpcoming === -1 ? Math.max(0, events.length - 1) : Math.max(0, firstUpcoming - 1);

  return <Vitrine events={events} communities={communities} startIndex={startIndex} totals={totals} />;
}
