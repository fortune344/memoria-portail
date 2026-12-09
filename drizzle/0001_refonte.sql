CREATE TABLE "event_checkins" (
	"id" text PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"age_band" text NOT NULL,
	"gender" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "communities" ADD COLUMN "notion_page_id" text;--> statement-breakpoint
ALTER TABLE "communities" ADD COLUMN "notion_synced_at" timestamp;--> statement-breakpoint
ALTER TABLE "conventions" ADD COLUMN "commitment_events_per_year" integer;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "checkin_token" text;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "checkin_opened_at" timestamp;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "checkin_closed_at" timestamp;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "notion_page_id" text;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "notion_synced_at" timestamp;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "notion_error" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "must_change_password" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "event_checkins" ADD CONSTRAINT "event_checkins_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_checkins_event_idx" ON "event_checkins" USING btree ("event_id");--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_checkin_token_unique" UNIQUE("checkin_token");