import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  date,
  serial,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* ────────────────────────────────────────────────────────────────
 * Authentification (Better Auth) — tables standard + rôle
 * ──────────────────────────────────────────────────────────────── */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** "admin" = Admin Institut · "responsable" = Responsable communauté */
  role: text("role").notNull().default("responsable"),
  /** Communauté rattachée (responsables uniquement) */
  communityId: text("community_id"),
  active: boolean("active").notNull().default(true),
  /** Vrai tant que le mot de passe temporaire fourni par un admin n'a pas été changé */
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/* ────────────────────────────────────────────────────────────────
 * Registre des communautés
 * ──────────────────────────────────────────────────────────────── */

export const communities = pgTable(
  "communities",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    acronym: text("acronym"),
    description: text("description").notNull().default(""),
    /** Thématiques, séparées par des virgules (dev web, data, IA…) */
    themes: text("themes").notNull().default(""),
    quartier: text("quartier"),
    foundedYear: integer("founded_year"),
    website: text("website"),
    /** Adresse générique de la communauté (pas une donnée personnelle) */
    contactEmail: text("contact_email"),
    color: text("color").notNull().default("#ff4d2e"),
    /** active · en_veille · archivee */
    status: text("status").notNull().default("active"),
    isPublic: boolean("is_public").notNull().default(true),
    /** Page correspondante dans la base Notion « Communautés » */
    notionPageId: text("notion_page_id"),
    notionSyncedAt: timestamp("notion_synced_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("communities_slug_idx").on(t.slug)],
);

/**
 * Référents : seules données personnelles nominatives du portail.
 * Collecte minimale + consentement explicite horodaté (loi n° 2019-014, RGPD).
 * Jamais affichées publiquement, jamais envoyées à l'IA.
 */
export const referents = pgTable(
  "referents",
  {
    id: text("id").primaryKey(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    fonction: text("fonction").notNull().default("Référent"),
    email: text("email"),
    phone: text("phone"),
    isPrimary: boolean("is_primary").notNull().default(false),
    consentGivenAt: timestamp("consent_given_at").notNull(),
    consentSource: text("consent_source").notNull(),
    /** Date au-delà de laquelle les coordonnées doivent être revues ou effacées */
    retentionUntil: date("retention_until").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("referents_community_idx").on(t.communityId)],
);

/* ────────────────────────────────────────────────────────────────
 * Historique des événements
 * Participants : uniquement des chiffres agrégés (minimisation des données).
 * ──────────────────────────────────────────────────────────────── */

export const events = pgTable(
  "events",
  {
    id: text("id").primaryKey(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    /** atelier · meetup · formation · hackathon · conference · autre */
    type: text("type").notNull().default("atelier"),
    startsAt: timestamp("starts_at").notNull(),
    endsAt: timestamp("ends_at"),
    venue: text("venue").notNull().default("Institut français du Togo"),
    /** planifie · realise · annule */
    status: text("status").notNull().default("planifie"),
    participantsTotal: integer("participants_total").notNull().default(0),
    /** 15–35 ans (définition de la Charte africaine de la jeunesse) */
    participantsYouth: integer("participants_youth").notNull().default(0),
    participantsWomen: integer("participants_women").notNull().default(0),
    summary: text("summary").notNull().default(""),
    /** Compte rendu (Markdown) */
    report: text("report"),
    reportByAi: boolean("report_by_ai").notNull().default(false),
    isPublic: boolean("is_public").notNull().default(true),
    /** Présence par QR : jeton de l'URL publique /p/<jeton>, créé à la première ouverture */
    checkinToken: text("checkin_token").unique(),
    /** Ouverture manuelle (valable 12 h) — sinon fenêtre automatique autour de l'événement */
    checkinOpenedAt: timestamp("checkin_opened_at"),
    checkinClosedAt: timestamp("checkin_closed_at"),
    /** Archivage Notion */
    notionPageId: text("notion_page_id"),
    notionSyncedAt: timestamp("notion_synced_at"),
    /** Message du dernier échec d'archivage Notion (null si tout va bien) */
    notionError: text("notion_error"),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("events_community_idx").on(t.communityId),
    index("events_starts_idx").on(t.startsAt),
  ],
);

/**
 * Présences anonymes enregistrées par QR le jour de l'événement.
 * Aucune donnée identifiante : ni nom, ni adresse IP, ni identifiant d'appareil.
 */
export const eventCheckins = pgTable(
  "event_checkins",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    /** moins_15 · 15_24 · 25_35 · plus_35 */
    ageBand: text("age_band").notNull(),
    /** femme · homme · nsp */
    gender: text("gender").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("event_checkins_event_idx").on(t.eventId)],
);

/* ────────────────────────────────────────────────────────────────
 * Registre des conventions — accès Admin Institut UNIQUEMENT
 * ──────────────────────────────────────────────────────────────── */

export const conventions = pgTable(
  "conventions",
  {
    id: text("id").primaryKey(),
    reference: text("reference").notNull(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    object: text("object").notNull().default(""),
    signedOn: date("signed_on"),
    startsOn: date("starts_on").notNull(),
    endsOn: date("ends_on").notNull(),
    /** aucun · tacite · expresse */
    renewal: text("renewal").notNull().default("expresse"),
    /** Préavis (jours) avant échéance pour renouveler / dénoncer */
    noticeDays: integer("notice_days").notNull().default(60),
    /** Engagement chiffré de la communauté : nombre d'événements par année de convention */
    commitmentEventsPerYear: integer("commitment_events_per_year"),
    amountFcfa: integer("amount_fcfa"),
    obligationsIft: text("obligations_ift").notNull().default(""),
    obligationsCommunity: text("obligations_community").notNull().default(""),
    signatoryIft: text("signatory_ift"),
    signatoryCommunity: text("signatory_community"),
    terminatedOn: date("terminated_on"),
    notes: text("notes").notNull().default(""),
    aiExtracted: boolean("ai_extracted").notNull().default(false),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("conventions_reference_idx").on(t.reference),
    index("conventions_community_idx").on(t.communityId),
  ],
);

/** Scan de la convention papier (stocké en base, servi uniquement aux admins). */
export const conventionFiles = pgTable("convention_files", {
  id: text("id").primaryKey(),
  conventionId: text("convention_id")
    .notNull()
    .references(() => conventions.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull(),
  dataBase64: text("data_base64").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* ────────────────────────────────────────────────────────────────
 * Journal des actions sensibles (append-only)
 * ──────────────────────────────────────────────────────────────── */

export const auditLog = pgTable(
  "audit_log",
  {
    id: serial("id").primaryKey(),
    at: timestamp("at").notNull().defaultNow(),
    actorId: text("actor_id"),
    actorEmail: text("actor_email"),
    actorRole: text("actor_role"),
    action: text("action").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    summary: text("summary").notNull().default(""),
    ip: text("ip"),
  },
  (t) => [index("audit_at_idx").on(t.at)],
);

/** Réglages de l'instance (identifiants Notion, autorisations IA…) */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type User = typeof user.$inferSelect;
export type Community = typeof communities.$inferSelect;
export type Referent = typeof referents.$inferSelect;
export type Event = typeof events.$inferSelect;
export type EventCheckin = typeof eventCheckins.$inferSelect;
export type Convention = typeof conventions.$inferSelect;
export type AuditEntry = typeof auditLog.$inferSelect;
