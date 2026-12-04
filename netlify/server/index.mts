import type { Config, Context } from "@netlify/server";
import { and, count, eq } from "drizzle-orm";
import { db } from "../../db/index.ts";
import { gameEvents, gameLikes } from "../../db/schema.ts";

const GAMES = new Set([
  "quartets",
  "dobble",
  "bingo",
  "domino",
  "puzzle",
  "match-puzzle",
  "double-puzzle",
]);
const ACTIONS = new Set(["make", "print"]);

const isVisitorId = (v: unknown): v is string =>
  typeof v === "string" && /^[A-Za-z0-9-]{8,64}$/.test(v);

const bad = (msg: string, status = 400) => Response.json({ error: msg }, { status });

async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function sanitizeDetails(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw).slice(0, 20)) {
    if (typeof v === "number" || typeof v === "boolean") out[k.slice(0, 40)] = v;
    else if (typeof v === "string") out[k.slice(0, 40)] = v.slice(0, 200);
  }
  return out;
}

async function likesSummary(visitorId: string | null) {
  const rows = await db
    .select({ game: gameLikes.game, total: count() })
    .from(gameLikes)
    .groupBy(gameLikes.game);
  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.game] = Number(r.total);

  let liked: string[] = [];
  if (visitorId) {
    const mine = await db
      .select({ game: gameLikes.game })
      .from(gameLikes)
      .where(eq(gameLikes.visitorId, visitorId));
    liked = mine.map((r) => r.game);
  }
  return { counts, liked };
}

export default async (req: Request, _context: Context) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");

  try {
    // Record a card creation or print
    if (path === "/api/events" && req.method === "POST") {
      const body = await readJson(req);
      if (!body) return bad("Invalid JSON");
      const { game, action, visitorId } = body;
      if (typeof game !== "string" || !GAMES.has(game)) return bad("Unknown game");
      if (typeof action !== "string" || !ACTIONS.has(action)) return bad("Unknown action");

      await db.insert(gameEvents).values({
        game,
        action,
        details: sanitizeDetails(body.details),
        visitorId: isVisitorId(visitorId) ? visitorId : null,
      });
      return Response.json({ ok: true }, { status: 201 });
    }

    // Like counts + which games this visitor loved
    if (path === "/api/likes" && req.method === "GET") {
      const v = url.searchParams.get("visitorId");
      return Response.json(await likesSummary(isVisitorId(v) ? v : null));
    }

    // Toggle a heart
    if (path === "/api/likes" && req.method === "POST") {
      const body = await readJson(req);
      if (!body) return bad("Invalid JSON");
      const { game, visitorId, liked } = body;
      if (typeof game !== "string" || !GAMES.has(game)) return bad("Unknown game");
      if (!isVisitorId(visitorId)) return bad("Invalid visitor");

      if (liked === false) {
        await db
          .delete(gameLikes)
          .where(and(eq(gameLikes.game, game), eq(gameLikes.visitorId, visitorId)));
      } else {
        await db.insert(gameLikes).values({ game, visitorId }).onConflictDoNothing();
      }
      return Response.json(await likesSummary(visitorId));
    }

    return bad("Not found", 404);
  } catch (err) {
    console.error(err);
    return bad("Server error", 500);
  }
};

export const config: Config = { path: "/api/*" };
