/**
 * Données de démonstration — ENTIÈREMENT FICTIVES.
 * Communautés, personnes, conventions et chiffres sont inventés pour la démo du hackathon.
 */
import { eq, sql } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import * as s from "@/db/schema";
import type { DB } from "@/lib/db";
import { setSettingIn } from "@/lib/settings";

export const DEMO_ACCOUNTS = [
  {
    email: "admin@memoria.demo",
    password: "Admin-IFT-2026",
    name: "Admin Institut (démo)",
    role: "admin",
    community: null as string | null,
  },
  {
    email: "responsable@memoria.demo",
    password: "Commu-IFT-2026",
    name: "Kossi Agbéko (démo)",
    role: "responsable",
    community: "c-ljc",
  },
  {
    email: "techsoeurs@memoria.demo",
    password: "Commu-IFT-2026",
    name: "Afi Mensah (démo)",
    role: "responsable",
    community: "c-tst",
  },
];

type C = {
  id: string;
  slug: string;
  name: string;
  acronym: string;
  description: string;
  themes: string;
  quartier: string;
  foundedYear: number;
  color: string;
  status: string;
  women: [number, number];
  size: [number, number];
  titles: [string, string][]; // [type, titre]
};

const COMMUNITIES: C[] = [
  {
    id: "c-ljc",
    slug: "lome-js-collective",
    name: "Lomé JS Collective",
    acronym: "LJC",
    description:
      "Communauté des développeuses et développeurs web de Lomé : JavaScript, TypeScript, frameworks modernes et contribution open source.",
    themes: "Développement web, JavaScript, Open source",
    quartier: "Tokoin",
    foundedYear: 2019,
    color: "#257de0",
    status: "active",
    women: [0.18, 0.32],
    size: [25, 90],
    titles: [
      ["meetup", "Meetup JS : nouveautés de l'écosystème"],
      ["atelier", "Atelier : construire une API REST avec Node.js"],
      ["formation", "Bootcamp React — 3 samedis pour débuter"],
      ["atelier", "Atelier TypeScript pour débutants"],
      ["hackathon", "Hack'Lomé Web — 24 h pour un service public numérique"],
      ["meetup", "Open source : faire sa première contribution"],
      ["conference", "Conférence : le web rapide sur connexions modestes"],
    ],
  },
  {
    id: "c-tst",
    slug: "techsoeurs-togo",
    name: "TechSœurs Togo",
    acronym: "TST",
    description:
      "Réseau de femmes dans la tech au Togo : mentorat, ateliers d'initiation au code et accompagnement vers les métiers du numérique.",
    themes: "Femmes & numérique, Mentorat, Initiation au code",
    quartier: "Bè",
    foundedYear: 2020,
    color: "#f47230",
    status: "active",
    women: [0.7, 0.92],
    size: [20, 70],
    titles: [
      ["atelier", "Atelier « Mon premier site web »"],
      ["formation", "Parcours mentorat : session de lancement"],
      ["meetup", "Rencontre : parcours de femmes dans la tech"],
      ["atelier", "Atelier Python pour lycéennes"],
      ["conference", "Table ronde : entreprendre dans le numérique"],
      ["formation", "Formation : bases du design UI/UX"],
    ],
  },
  {
    id: "c-dll",
    slug: "datalab-lome",
    name: "Datalab Lomé",
    acronym: "DLL",
    description:
      "Collectif autour de la donnée et de l'intelligence artificielle : open data, visualisation, apprentissage automatique appliqué aux enjeux locaux.",
    themes: "Data, Intelligence artificielle, Open data",
    quartier: "Nyékonakpoè",
    foundedYear: 2021,
    color: "#00b894",
    status: "active",
    women: [0.25, 0.42],
    size: [20, 80],
    titles: [
      ["atelier", "Atelier : visualiser les données ouvertes du Togo"],
      ["formation", "Initiation au machine learning avec Python"],
      ["meetup", "Data Night : retours d'expérience"],
      ["hackathon", "Datathon : mobilité urbaine à Lomé"],
      ["conference", "Conférence : l'IA générative, usages et limites"],
      ["atelier", "Atelier : nettoyer et explorer un jeu de données"],
    ],
  },
  {
    id: "c-mdg",
    slug: "makers-du-golfe",
    name: "Makers du Golfe",
    acronym: "MDG",
    description:
      "Makers, électroniciens et bricoleurs numériques : Arduino, objets connectés, impression 3D et réparation.",
    themes: "IoT, Électronique, Fabrication numérique",
    quartier: "Adidogomé",
    foundedYear: 2018,
    color: "#f2a600",
    status: "active",
    women: [0.15, 0.3],
    size: [15, 45],
    titles: [
      ["atelier", "Atelier Arduino : capteurs et premiers montages"],
      ["atelier", "Repair café numérique"],
      ["formation", "Initiation à l'impression 3D"],
      ["hackathon", "Make-a-thon : objets connectés pour l'agriculture"],
      ["meetup", "Show & tell des projets makers"],
    ],
  },
  {
    id: "c-cst",
    slug: "cyber-sentinelles",
    name: "Cyber Sentinelles TG",
    acronym: "CST",
    description:
      "Communauté cybersécurité : sensibilisation, compétitions CTF, bonnes pratiques pour les citoyens et les petites structures.",
    themes: "Cybersécurité, CTF, Sensibilisation",
    quartier: "Hédzranawoé",
    foundedYear: 2022,
    color: "#ee7fac",
    status: "active",
    women: [0.12, 0.28],
    size: [20, 75],
    titles: [
      ["atelier", "Atelier : hygiène numérique et mots de passe"],
      ["hackathon", "CTF Lomé — capture the flag"],
      ["conference", "Conférence : protéger ses données personnelles"],
      ["formation", "Formation : sécuriser un site web"],
      ["meetup", "Meetup sécurité : arnaques en ligne"],
    ],
  },
  {
    id: "c-mld",
    slug: "mobile-lome-devs",
    name: "Mobile Lomé Devs",
    acronym: "MLD",
    description:
      "Développement d'applications mobiles (Flutter, Android, Kotlin) pensées pour les usages et les réseaux locaux.",
    themes: "Mobile, Flutter, Android",
    quartier: "Agoè",
    foundedYear: 2021,
    color: "#008a17",
    status: "active",
    women: [0.2, 0.35],
    size: [20, 65],
    titles: [
      ["atelier", "Atelier Flutter : une app en une journée"],
      ["meetup", "Meetup mobile : publier sur le Play Store"],
      ["formation", "Formation Kotlin pour Android"],
      ["atelier", "Atelier : applications hors-ligne d'abord"],
    ],
  },
  {
    id: "c-pjt",
    slug: "pixel-et-jeu",
    name: "Pixel & Jeu Togo",
    acronym: "PJT",
    description:
      "Créatrices et créateurs de jeux vidéo et de contenus numériques interactifs : game design, 3D, narration.",
    themes: "Jeu vidéo, Création numérique, 3D",
    quartier: "Kodjoviakopé",
    foundedYear: 2023,
    color: "#6a4ce2",
    status: "active",
    women: [0.22, 0.4],
    size: [15, 60],
    titles: [
      ["hackathon", "Game Jam Lomé — 48 h"],
      ["atelier", "Atelier : modéliser en 3D avec Blender"],
      ["meetup", "Soirée démo : jeux créés au Togo"],
      ["formation", "Formation : game design narratif"],
    ],
  },
  {
    id: "c-lco",
    slug: "lome-cloud-ops",
    name: "Lomé Cloud Ops",
    acronym: "LCO",
    description:
      "Administration système, cloud et DevOps : Linux, conteneurs, automatisation. Communauté en veille depuis mi-2026.",
    themes: "Cloud, DevOps, Linux",
    quartier: "Hédzranawoé",
    foundedYear: 2020,
    color: "#ec4647",
    status: "en_veille",
    women: [0.1, 0.22],
    size: [12, 40],
    titles: [
      ["atelier", "Atelier Linux : la ligne de commande"],
      ["meetup", "Meetup DevOps : conteneurs en production"],
      ["formation", "Formation : déployer sur le cloud"],
    ],
  },
];

const VENUES = [
  "IFT — Salle de conférence",
  "IFT — Médiathèque",
  "IFT — Espace numérique",
  "IFT — Auditorium",
  "IFT — Jardin",
];

const REFERENTS: [string, string, string, boolean][] = [
  ["c-ljc", "Kossi Agbéko", "Coordinateur", true],
  ["c-ljc", "Ama Kpodar", "Responsable des ateliers", false],
  ["c-tst", "Afi Mensah", "Présidente", true],
  ["c-tst", "Dédé Akakpo", "Chargée du mentorat", false],
  ["c-dll", "Yawo Adjovi", "Fondateur", true],
  ["c-mdg", "Komlan Tsogbe", "Animateur du fablab", true],
  ["c-cst", "Essi Ayivi", "Présidente", true],
  ["c-mld", "Edem Kodjo", "Coordinateur", true],
  ["c-pjt", "Sena Afanou", "Fondatrice", true],
  ["c-lco", "Mawuli Dossou", "Référent", true],
];

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function report(c: C, title: string, total: number, youth: number, women: number) {
  return `## Déroulé
- Accueil et présentation de ${c.name} par l'équipe d'animation.
- ${title} : séquence principale, alternant démonstrations et mise en pratique.
- Temps d'échanges et retours des participants.

## Participation
${total} participants, dont ${youth} jeunes de 15 à 35 ans et ${women} femmes.

## Points marquants
- Forte implication des participants pendant la mise en pratique.
- Plusieurs participants ont demandé une session de suite.

## Suites à donner
- Partager les supports sur le canal de la communauté.
- Proposer une date de suivi à l'Institut.`;
}

const DAY = 86400000;

export async function seedDemo(db: DB) {
  const now = new Date();
  const rand = rng(20261219);

  // Comptes de test
  const userIds: Record<string, string> = {};
  for (const a of DEMO_ACCOUNTS) {
    const id = `u-${a.email.split("@")[0]}`;
    userIds[a.email] = id;
    await db.insert(s.user).values({
      id,
      name: a.name,
      email: a.email,
      emailVerified: true,
      role: a.role,
      communityId: a.community,
    });
    await db.insert(s.account).values({
      id: `acc-${id}`,
      accountId: id,
      providerId: "credential",
      userId: id,
      password: await hashPassword(a.password),
    });
  }

  // Communautés
  for (const c of COMMUNITIES) {
    await db.insert(s.communities).values({
      id: c.id,
      slug: c.slug,
      name: c.name,
      acronym: c.acronym,
      description: c.description,
      themes: c.themes,
      quartier: c.quartier,
      foundedYear: c.foundedYear,
      website: `https://${c.slug}.exemple.tg`,
      contactEmail: `contact@${c.slug}.exemple.tg`,
      color: c.color,
      status: c.status,
      isPublic: true,
      createdAt: new Date(Date.UTC(2025, 0, 6)),
    });
  }

  // Référents (avec consentement horodaté). Dates relatives au jour de la remise à zéro, pour que la démonstration
  // montre toujours une conservation échue (TechSœurs) et une échéance proche (Lomé JS) ; échéance = consentement + 2 ans.
  const today = Date.now();
  const consentAgo: Record<string, number> = { "Dédé Akakpo": 730 + 38, "Ama Kpodar": 730 - 19 };
  let ri = 0;
  for (const [communityId, fullName, fonction, isPrimary] of REFERENTS) {
    ri++;
    const consentAt = new Date(today - (consentAgo[fullName] ?? 120 + ri * 23) * DAY);
    consentAt.setUTCHours(9, 30, 0, 0);
    const until = new Date(consentAt);
    until.setUTCFullYear(until.getUTCFullYear() + 2);
    const slug = fullName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/\s+/g, ".");
    await db.insert(s.referents).values({
      id: `r-${ri}`,
      communityId,
      fullName,
      fonction,
      email: `${slug}@exemple.tg`,
      phone: `+228 90 00 ${String(10 + ri).padStart(2, "0")} ${String(20 + ri * 3).padStart(2, "0")}`,
      isPrimary,
      consentGivenAt: consentAt,
      consentSource: "Formulaire de consentement signé lors de l'inscription au registre",
      retentionUntil: until.toISOString().slice(0, 10),
    });
  }

  // Événements : janvier 2025 → janvier 2027
  const start = Date.UTC(2025, 0, 11);
  const end = Date.UTC(2027, 0, 31);
  let ei = 0;
  for (const c of COMMUNITIES) {
    const cadence = c.status === "en_veille" ? 55 : 24 + Math.floor(rand() * 16);
    const stopAt = c.status === "en_veille" ? Date.UTC(2026, 5, 15) : end;
    let t = start + Math.floor(rand() * 20) * DAY;
    let k = 0;
    while (t < stopAt) {
      const d = new Date(t);
      // Samedi ou mercredi, à 9 h 30 ou 15 h (heure de Lomé = UTC)
      const dow = d.getUTCDay();
      const shift = dow === 6 || dow === 3 ? 0 : (6 - dow + 7) % 7;
      const day = new Date(t + shift * DAY);
      day.setUTCHours(rand() < 0.5 ? 9 : 15, rand() < 0.5 ? 0 : 30, 0, 0);
      const [type, title] = c.titles[k % c.titles.length];
      const future = day.getTime() > now.getTime();
      const cancelled = !future && rand() < 0.05;
      const sizeBoost = type === "hackathon" || type === "conference" ? 1.5 : 1;
      const total = future || cancelled
        ? 0
        : Math.round((c.size[0] + rand() * (c.size[1] - c.size[0])) * sizeBoost);
      const youth = Math.round(total * (0.68 + rand() * 0.24));
      const women = Math.round(total * (c.women[0] + rand() * (c.women[1] - c.women[0])));
      const hasReport = !future && !cancelled && rand() < 0.72;
      const durH = type === "hackathon" ? 24 : type === "formation" ? 6 : 3;
      ei++;
      await db.insert(s.events).values({
        id: `e-${String(ei).padStart(3, "0")}`,
        communityId: c.id,
        title: k >= c.titles.length ? `${title} (#${Math.floor(k / c.titles.length) + 1})` : title,
        type,
        startsAt: day,
        endsAt: new Date(day.getTime() + durH * 3600000),
        venue: VENUES[Math.floor(rand() * VENUES.length)],
        status: future ? "planifie" : cancelled ? "annule" : "realise",
        participantsTotal: total,
        participantsYouth: youth,
        participantsWomen: women,
        summary: `${title} proposé par ${c.name} à l'Institut français du Togo.`,
        report: hasReport ? report(c, title, total, youth, women) : null,
        isPublic: true,
        createdBy: c.id === "c-ljc" ? userIds["responsable@memoria.demo"] : userIds["admin@memoria.demo"],
        createdAt: new Date(Math.min(day.getTime() - 14 * DAY, now.getTime())),
      });
      k++;
      t = day.getTime() + cadence * DAY + Math.floor(rand() * 10) * DAY;
    }
  }

  // Présences mesurées par QR (anonymes) sur environ un tiers des événements réalisés.
  // Générateur distinct : les événements ci-dessus restent identiques d'une version à l'autre.
  const qr = rng(4242);
  const done = await db
    .select({ id: s.events.id, total: s.events.participantsTotal, youth: s.events.participantsYouth, women: s.events.participantsWomen })
    .from(s.events)
    .where(eq(s.events.status, "realise"));
  let ci = 0;
  for (const e of done) {
    if (e.total === 0 || qr() >= 0.38) continue;
    const ratio = 0.55 + qr() * 0.5; // part des participants qui ont scanné (au-delà de 1 : déclaré sous-estimé)
    const measured = Math.max(1, Math.round(e.total * Math.min(ratio, 1)));
    if (ratio >= 1) {
      // Tout le monde a scanné : le responsable n'a rien déclaré de plus.
      await db
        .update(s.events)
        .set({ participantsTotal: measured, participantsYouth: Math.min(e.youth, measured), participantsWomen: Math.min(e.women, measured) })
        .where(eq(s.events.id, e.id));
    }
    const youthShare = e.youth / e.total;
    const womenShare = e.women / e.total;
    const rows: (typeof s.eventCheckins.$inferInsert)[] = [];
    for (let i = 0; i < measured; i++) {
      const a = qr();
      const ageBand = a < youthShare ? (qr() < 0.55 ? "15_24" : "25_35") : qr() < 0.3 ? "moins_15" : "plus_35";
      const g = qr();
      const gender = g < womenShare ? "femme" : g > 0.97 ? "nsp" : "homme";
      rows.push({ id: `ck-${++ci}`, eventId: e.id, ageBand, gender });
    }
    await db.insert(s.eventCheckins).values(rows);
  }

  // Événement de la finale du hackathon : QR stable pour la démonstration sur scène.
  const finaleAt = new Date(Date.UTC(2026, 11, 19, 8, 0));
  const finalePast = finaleAt.getTime() + 4 * 3600000 < now.getTime();
  await db.insert(s.events).values({
    id: "e-finale",
    communityId: "c-ljc",
    title: "Meetup de fin d'année — la mémoire de la communauté",
    type: "meetup",
    startsAt: finaleAt,
    endsAt: new Date(finaleAt.getTime() + 3 * 3600000),
    venue: "IFT — Auditorium",
    status: finalePast ? "realise" : "planifie",
    summary: "Rencontre de fin d'année de Lomé JS Collective : bilan 2026 et projets 2027.",
    isPublic: true,
    checkinToken: "demo-finale-ljc-2026",
    createdBy: userIds["responsable@memoria.demo"],
    createdAt: new Date(Math.min(finaleAt.getTime() - 14 * DAY, now.getTime())),
  });

  // Les conventions de la démo sont fictives : leur lecture par l'IA est autorisée.
  await setSettingIn(db, "ai.conventions_allowed", "true");

  // Conventions (registre réservé aux admins)
  const conv: (typeof s.conventions.$inferInsert)[] = [
    {
      id: "cv-1",
      reference: "IFT-CONV-2025-001",
      commitmentEventsPerYear: 12,
      communityId: "c-ljc",
      title: "Convention de partenariat — Lomé JS Collective",
      object:
        "Mise à disposition gracieuse de la salle de conférence un samedi par mois pour des ateliers et meetups ouverts au public.",
      signedOn: "2025-01-20",
      startsOn: "2025-02-01",
      endsOn: "2027-01-31",
      renewal: "expresse",
      noticeDays: 60,
      amountFcfa: 1800000,
      obligationsIft: "Salle équipée (vidéoprojecteur, wifi), communication sur l'agenda de l'Institut.",
      obligationsCommunity:
        "Événements gratuits et ouverts, compte rendu et chiffres de participation sous 15 jours, mention du soutien de l'Institut.",
      signatoryIft: "Direction de l'Institut (démo)",
      signatoryCommunity: "Coordinateur LJC (démo)",
    },
    {
      id: "cv-2",
      reference: "IFT-CONV-2025-002",
      commitmentEventsPerYear: 12,
      communityId: "c-tst",
      title: "Convention — programme de mentorat TechSœurs",
      object: "Accueil du programme de mentorat et de trois ateliers d'initiation par trimestre.",
      signedOn: "2025-02-14",
      startsOn: "2025-03-01",
      endsOn: "2026-12-31",
      renewal: "expresse",
      noticeDays: 60,
      amountFcfa: 2500000,
      obligationsIft: "Accès à l'espace numérique, prêt de 15 ordinateurs, relais presse.",
      obligationsCommunity: "Au moins 70 % de participantes, bilan semestriel chiffré.",
      signatoryIft: "Direction de l'Institut (démo)",
      signatoryCommunity: "Présidente TST (démo)",
    },
    {
      id: "cv-3",
      reference: "IFT-CONV-2025-003",
      commitmentEventsPerYear: 5,
      communityId: "c-dll",
      title: "Convention — Data Nights & datathon",
      object: "Organisation de rencontres data trimestrielles et d'un datathon annuel.",
      signedOn: "2025-03-03",
      startsOn: "2025-03-15",
      endsOn: "2027-03-14",
      renewal: "tacite",
      noticeDays: 90,
      amountFcfa: 1200000,
      obligationsIft: "Auditorium pour le datathon, collation des participants.",
      obligationsCommunity: "Publication des jeux de données produits sous licence ouverte.",
      signatoryIft: "Direction de l'Institut (démo)",
      signatoryCommunity: "Fondateur DLL (démo)",
    },
    {
      id: "cv-4",
      reference: "IFT-CONV-2024-007",
      communityId: "c-mdg",
      title: "Convention — repair café et ateliers makers",
      object: "Accueil mensuel du repair café numérique dans l'espace numérique.",
      signedOn: "2024-06-10",
      startsOn: "2024-07-01",
      endsOn: "2026-06-30",
      renewal: "expresse",
      noticeDays: 60,
      amountFcfa: 600000,
      obligationsIft: "Espace et électricité, stockage du matériel.",
      obligationsCommunity: "Respect des consignes de sécurité électrique, inventaire du matériel.",
      signatoryIft: "Direction de l'Institut (démo)",
      signatoryCommunity: "Animateur MDG (démo)",
      notes: "Renouvellement en discussion — convention expirée, activités poursuivies à titre provisoire.",
    },
    {
      id: "cv-5",
      reference: "IFT-CONV-2025-004",
      commitmentEventsPerYear: 4,
      communityId: "c-cst",
      title: "Convention — sensibilisation cybersécurité",
      object: "Cycle de conférences grand public et CTF annuel.",
      signedOn: "2025-04-02",
      startsOn: "2025-04-15",
      endsOn: "2027-04-14",
      renewal: "expresse",
      noticeDays: 60,
      amountFcfa: 900000,
      obligationsIft: "Auditorium deux fois par an.",
      obligationsCommunity: "Contenus de sensibilisation réutilisables par la médiathèque.",
      signatoryIft: "Direction de l'Institut (démo)",
      signatoryCommunity: "Présidente CST (démo)",
    },
    {
      id: "cv-6",
      reference: "IFT-CONV-2025-005",
      commitmentEventsPerYear: 20,
      communityId: "c-mld",
      title: "Convention — ateliers mobiles",
      object: "Ateliers de développement mobile un mercredi sur deux.",
      signedOn: "2025-05-05",
      startsOn: "2025-05-15",
      endsOn: "2027-01-15",
      renewal: "tacite",
      noticeDays: 45,
      amountFcfa: 750000,
      obligationsIft: "Salle et connexion internet.",
      obligationsCommunity: "Chiffres de participation après chaque atelier.",
      signatoryIft: "Direction de l'Institut (démo)",
      signatoryCommunity: "Coordinateur MLD (démo)",
    },
    {
      id: "cv-7",
      reference: "IFT-CONV-2026-001",
      communityId: "c-pjt",
      title: "Convention — Game Jam Lomé",
      object: "Accueil de la Game Jam annuelle et d'ateliers 3D.",
      signedOn: "2026-02-01",
      startsOn: "2026-02-15",
      endsOn: "2028-02-14",
      renewal: "expresse",
      noticeDays: 60,
      amountFcfa: 1500000,
      obligationsIft: "Ouverture des locaux le week-end de la jam.",
      obligationsCommunity: "Exposition des jeux créés à la médiathèque.",
      signatoryIft: "Direction de l'Institut (démo)",
      signatoryCommunity: "Fondatrice PJT (démo)",
    },
    {
      id: "cv-8",
      reference: "IFT-CONV-2024-003",
      communityId: "c-lco",
      title: "Convention — ateliers Linux & cloud",
      object: "Ateliers mensuels d'administration système.",
      signedOn: "2024-03-01",
      startsOn: "2024-03-15",
      endsOn: "2027-03-14",
      renewal: "expresse",
      noticeDays: 60,
      amountFcfa: 450000,
      obligationsIft: "Salle informatique.",
      obligationsCommunity: "Un atelier par mois minimum.",
      signatoryIft: "Direction de l'Institut (démo)",
      signatoryCommunity: "Référent LCO (démo)",
      terminatedOn: "2026-07-01",
      notes: "Résiliée d'un commun accord : communauté en veille.",
    },
  ];
  for (const c of conv) {
    await db.insert(s.conventions).values({ ...c, createdBy: userIds["admin@memoria.demo"] });
  }

  // Journal : quelques entrées initiales
  const admin = DEMO_ACCOUNTS[0];
  await db.insert(s.auditLog).values([
    {
      at: new Date(now.getTime() - 9 * DAY),
      actorId: userIds[admin.email],
      actorEmail: admin.email,
      actorRole: "admin",
      action: "convention.view",
      entityType: "convention",
      entityId: "cv-2",
      summary: "Consultation de la convention IFT-CONV-2025-002",
    },
    {
      at: new Date(now.getTime() - 3 * DAY),
      actorId: userIds["responsable@memoria.demo"],
      actorEmail: "responsable@memoria.demo",
      actorRole: "responsable",
      action: "event.update",
      entityType: "event",
      entityId: "e-001",
      summary: "Mise à jour du compte rendu",
    },
    {
      at: new Date(now.getTime() - 1 * DAY),
      // Même forme que lib/actions/session.ts : pas d'auteur connu, l'e-mail tenté sert d'identifiant.
      actorId: null,
      actorEmail: null,
      actorRole: null,
      action: "auth.failed",
      entityType: "user",
      entityId: "inconnu@exemple.tg",
      summary: "Échec de connexion pour inconnu@exemple.tg",
    },
  ]);
}

/**
 * Remise à zéro de la démonstration : toutes les tables (comptes, sessions, registre, journal, réglages)
 * sont vidées, puis la démonstration est rechargée à l'identique.
 * ⚠ Destructif : appelée seulement par la tâche nocturne (démo active) et par scripts/reset.ts.
 */
export async function resetDemo(db: DB): Promise<void> {
  await db.execute(
    sql`TRUNCATE TABLE "event_checkins", "events", "referents", "convention_files", "conventions", "communities",
        "audit_log", "settings", "session", "account", "verification", "user" RESTART IDENTITY CASCADE`,
  );
  await seedDemo(db);
}
