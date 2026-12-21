import { countryFromTimezone } from "@/data/timezoneCountries";
import { getPublishedPostBySharePage } from "@/lib/cms/read";
import { platformEnv } from "@/lib/cms/store";
import type { ContentDatabase } from "@/lib/cms/types";

type Value = string | number | null;

type VisitDb = {
  all<T>(sql: string, ...values: Value[]): Promise<T[]>;
  run(sql: string, ...values: Value[]): Promise<void>;
};

const DAY = 24 * 60 * 60 * 1000;
const KEEP_DAYS = 365;
const RECENT_VISITORS = 50;
/** Days are counted in Kigali time, which is two hours ahead of UTC all year. */
const KIGALI_OFFSET = 2 * 60 * 60 * 1000;

const SETUP = [
  "CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY, at TEXT NOT NULL, visitor TEXT NOT NULL, path TEXT NOT NULL, source TEXT NOT NULL, country TEXT NOT NULL, device TEXT NOT NULL, browser TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS visits_at ON visits (at)",
  "CREATE INDEX IF NOT EXISTS visits_visitor ON visits (visitor, at)",
];

function d1Db(db: ContentDatabase): VisitDb {
  return {
    async all<T>(sql: string, ...values: Value[]) {
      return (await db.prepare(sql).bind(...values).all<T>()).results ?? [];
    },
    async run(sql, ...values) {
      await db.prepare(sql).bind(...values).run();
    },
  };
}

type Sqlite = { prepare(sql: string): { all(...values: Value[]): unknown[]; run(...values: Value[]): unknown } };

/** Local development uses a SQLite file, so the same queries run here and on D1. */
async function localDb(): Promise<VisitDb> {
  const { mkdirSync } = await import("node:fs");
  // @ts-expect-error -- node:sqlite is newer than the installed Node types.
  const { DatabaseSync } = await import("node:sqlite");
  mkdirSync(".data", { recursive: true });
  const db = new DatabaseSync(".data/visits.db") as Sqlite;
  return {
    async all<T>(sql: string, ...values: Value[]) {
      return db.prepare(sql).all(...values) as T[];
    },
    async run(sql, ...values) {
      db.prepare(sql).run(...values);
    },
  };
}

let ready: Promise<VisitDb> | null = null;

function openVisits() {
  ready ??= createVisits().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

async function createVisits() {
  let db: VisitDb;
  if (process.env.NODE_ENV !== "production") {
    db = await localDb();
  } else {
    const env = await platformEnv();
    if (!env?.CONTENT_DB) throw new Error("Content database is not connected.");
    db = d1Db(env.CONTENT_DB);
  }
  for (const statement of SETUP) await db.run(statement);
  return db;
}

const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp\/|monitor|curl|wget|python/i;

export function isBot(userAgent: string) {
  return !userAgent || BOTS.test(userAgent);
}

function deviceName(userAgent: string) {
  if (/ipad|tablet/i.test(userAgent) || (/android/i.test(userAgent) && !/mobile/i.test(userAgent))) return "Tablet";
  if (/iphone|ipod/i.test(userAgent)) return "iPhone";
  if (/android/i.test(userAgent)) return "Android phone";
  if (/windows/i.test(userAgent)) return "Windows computer";
  if (/macintosh/i.test(userAgent)) return "Mac";
  if (/cros/i.test(userAgent)) return "Chromebook";
  if (/linux/i.test(userAgent)) return "Linux computer";
  return "Unknown device";
}

function browserName(userAgent: string) {
  const known: [RegExp, string][] = [
    [/instagram/i, "Instagram app"],
    [/fban|fbav/i, "Facebook app"],
    [/tiktok|bytedance|musical_ly/i, "TikTok app"],
    [/edg/i, "Edge"],
    [/opr\/|opera|opios/i, "Opera"],
    [/samsungbrowser/i, "Samsung Internet"],
    [/firefox|fxios/i, "Firefox"],
    [/chrome|crios/i, "Chrome"],
    [/safari/i, "Safari"],
  ];
  return known.find(([pattern]) => pattern.test(userAgent))?.[1] ?? "Other browser";
}

/** Where someone came from. Empty when they were already browsing the site. */
function sourceName(entry: boolean, referrer: string, browser: string) {
  if (!entry) return "";
  if (browser.endsWith(" app")) return browser.replace(" app", "");
  const host = referrer.toLowerCase().replace(/^(www|m|l|lm)\./, "");
  if (!/^[a-z0-9.-]+$/.test(host)) return "Direct";
  if (host === "facebook.com") return "Facebook";
  if (host === "instagram.com") return "Instagram";
  if (host === "youtube.com") return "YouTube";
  if (host === "tiktok.com") return "TikTok";
  if (host === "t.co" || host === "x.com") return "X";
  if (/(^|\.)whatsapp\.com$/.test(host)) return "WhatsApp";
  if (/^google\.[a-z.]+$/.test(host)) return "Google";
  if (host === "bing.com") return "Bing";
  return host;
}

export type VisitInput = {
  visitor: string;
  path: string;
  entry: boolean;
  referrer: string;
  timezone: string;
  userAgent: string;
};

export async function recordVisit(input: VisitInput) {
  let path = input.path.length > 1 ? input.path.replace(/\/+$/, "") || "/" : input.path;
  // Articles swap their address for a share link once open. Count both as the article.
  const share = path.match(/^\/s\/([^/]+)$/);
  if (share) {
    const post = await getPublishedPostBySharePage(share[1]);
    if (post) path = `/blog/${post.slug}`;
  }

  const db = await openVisits();
  const now = Date.now();
  const browser = browserName(input.userAgent);
  await db.run(
    // A quick refresh of the same page is one view.
    `INSERT INTO visits (at, visitor, path, source, country, device, browser)
     SELECT ?, ?, ?, ?, ?, ?, ?
     WHERE NOT EXISTS (SELECT 1 FROM visits WHERE visitor = ? AND at > ? AND path = ?)`,
    new Date(now).toISOString(),
    input.visitor,
    path,
    sourceName(input.entry, input.referrer, browser),
    countryFromTimezone(input.timezone),
    deviceName(input.userAgent),
    browser,
    input.visitor,
    new Date(now - 10_000).toISOString(),
    path,
  );
  await db.run("DELETE FROM visits WHERE at < ?", new Date(now - KEEP_DAYS * DAY).toISOString());
}

export type Tally = { name: string; visitors: number };
export type DayCount = { day: string; visitors: number; views: number };
export type RecentVisitor = {
  visitor: string;
  last: string;
  first: string;
  views: number;
  country: string;
  device: string;
  browser: string;
  pages: { at: string; path: string; source: string }[];
};

export async function visitReport(days: number) {
  const db = await openVisits();
  const now = Date.now();
  const today = Math.floor((now + KIGALI_OFFSET) / DAY) * DAY;
  const firstDay = today - (days - 1) * DAY;
  const since = new Date(firstDay - KIGALI_OFFSET).toISOString();

  const [totals, active, daily, pages, countries, sources, people, trail] = await Promise.all([
    db.all<{ views: number; visitors: number; repeat: number }>(
      `SELECT COALESCE(SUM(views), 0) AS views, COUNT(*) AS visitors, COALESCE(SUM(days > 1), 0) AS repeat
       FROM (SELECT (SELECT COUNT(DISTINCT date(a.at, '+2 hours')) FROM visits a WHERE a.visitor = v.visitor) AS days, COUNT(*) AS views
             FROM visits v WHERE v.at >= ? GROUP BY v.visitor)`,
      since,
    ),
    db.all<{ visitors: number }>("SELECT COUNT(DISTINCT visitor) AS visitors FROM visits WHERE at >= ?", new Date(now - 5 * 60_000).toISOString()),
    db.all<DayCount>(
      "SELECT date(at, '+2 hours') AS day, COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS views FROM visits WHERE at >= ? GROUP BY day",
      since,
    ),
    db.all<Tally>("SELECT path AS name, COUNT(DISTINCT visitor) AS visitors FROM visits WHERE at >= ? GROUP BY path ORDER BY visitors DESC, name LIMIT 10", since),
    db.all<Tally>("SELECT country AS name, COUNT(DISTINCT visitor) AS visitors FROM visits WHERE at >= ? GROUP BY country ORDER BY visitors DESC, name LIMIT 10", since),
    db.all<Tally>(
      "SELECT source AS name, COUNT(DISTINCT visitor) AS visitors FROM visits WHERE at >= ? AND source <> '' GROUP BY source ORDER BY visitors DESC, name LIMIT 10",
      since,
    ),
    // With a single MAX(), SQLite takes the other columns from that same latest row.
    db.all<Omit<RecentVisitor, "pages">>(
      `SELECT visitor, MAX(at) AS last, COUNT(*) AS views, country, device, browser,
              (SELECT MIN(a.at) FROM visits a WHERE a.visitor = v.visitor) AS first
       FROM visits v WHERE at >= ? GROUP BY visitor ORDER BY last DESC LIMIT ${RECENT_VISITORS}`,
      since,
    ),
    db.all<{ visitor: string; at: string; path: string; source: string }>(
      `SELECT visitor, at, path, source FROM
         (SELECT visitor, at, path, source, ROW_NUMBER() OVER (PARTITION BY visitor ORDER BY at DESC) AS position FROM visits
          WHERE at >= ? AND visitor IN (SELECT visitor FROM visits WHERE at >= ? GROUP BY visitor ORDER BY MAX(at) DESC LIMIT ${RECENT_VISITORS}))
       WHERE position <= 20 ORDER BY at DESC`,
      since,
      since,
    ),
  ]);

  const byDay = new Map(daily.map((row) => [row.day, row]));
  return {
    ...totals[0],
    active: active[0].visitors,
    daily: Array.from({ length: days }, (_, index): DayCount => {
      const day = new Date(firstDay + index * DAY).toISOString().slice(0, 10);
      const row = byDay.get(day);
      return { day, visitors: row?.visitors ?? 0, views: row?.views ?? 0 };
    }),
    pages,
    countries,
    sources,
    recent: people.map((person): RecentVisitor => ({ ...person, pages: trail.filter((row) => row.visitor === person.visitor) })),
  };
}
