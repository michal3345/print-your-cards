CREATE TABLE "game_events" (
	"id" serial PRIMARY KEY,
	"game" text NOT NULL,
	"action" text NOT NULL,
	"details" jsonb,
	"visitor_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_likes" (
	"id" serial PRIMARY KEY,
	"game" text NOT NULL,
	"visitor_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "game_events_game_action_idx" ON "game_events" ("game","action");--> statement-breakpoint
CREATE UNIQUE INDEX "game_likes_game_visitor_idx" ON "game_likes" ("game","visitor_id");