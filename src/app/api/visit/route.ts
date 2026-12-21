import { isAdmin } from "@/lib/cms/auth";
import { isBot, recordVisit } from "@/lib/visits";

const done = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response(null, { status: 403 });

  const body = await request.json().catch(() => null);
  const text = (key: string, limit: number) => (typeof body?.[key] === "string" ? body[key].slice(0, limit) : "");
  const visitor = text("visitor", 36);
  const path = text("path", 300);
  if (!/^[a-f0-9-]{36}$/.test(visitor) || !path.startsWith("/")) return new Response(null, { status: 400 });

  const userAgent = request.headers.get("user-agent") ?? "";
  if (isBot(userAgent) || path.startsWith("/admin") || (await isAdmin())) return done();

  try {
    await recordVisit({
      visitor,
      path,
      entry: body.entry === true,
      referrer: text("referrer", 100),
      timezone: text("timezone", 60),
      userAgent,
    });
  } catch (error) {
    // Counting must never get in a visitor's way, but the failure should show in the logs.
    console.error("Visit was not recorded", error);
  }
  return done();
}
