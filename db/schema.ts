import { pgTable, serial, text, timestamp, jsonb, uniqueIndex, index } from "drizzle-orm/pg-core";

// Every time cards are created ("make") or printed ("print") in one of the games
export const gameEvents = pgTable(
  "game_events",
  {
    id: serial().primaryKey(),
    game: text().notNull(),
    action: text().notNull(), // "make" | "print"
    details: jsonb().$type<Record<string, unknown>>(),
    visitorId: text("visitor_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("game_events_game_action_idx").on(t.game, t.action)]
);

// Hearts on the home page: one row per (game, anonymous visitor)
export const gameLikes = pgTable(
  "game_likes",
  {
    id: serial().primaryKey(),
    game: text().notNull(),
    visitorId: text("visitor_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("game_likes_game_visitor_idx").on(t.game, t.visitorId)]
);
