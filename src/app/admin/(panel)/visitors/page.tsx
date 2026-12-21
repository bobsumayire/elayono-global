import Link from "next/link";
import { getAltars, getBlogPosts, getEvents } from "@/lib/cms/read";
import { primaryNav } from "@/lib/site";
import { visitReport, type DayCount, type Tally } from "@/lib/visits";

const ranges = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code: string) => (code ? countryNames.of(code) ?? code : "Unknown country");
const moment = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kigali", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const dayLabel = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
const plural = (count: number, word: string) => `${count.toLocaleString("en")} ${word}${count === 1 ? "" : "s"}`;

async function pageNames() {
  const [posts, events, altars] = await Promise.all([getBlogPosts(), getEvents(), getAltars()]);
  return new Map<string, string>([
    ["/", "Home"],
    ["/give", "Give"],
    ["/prayer-request", "Prayer request"],
    ["/privacy", "Privacy policy"],
    ["/terms", "Terms"],
    ...primaryNav.flatMap((link) => [link, ...(link.children ?? [])]).map((link) => [link.href, link.label] as const),
    ...posts.map((post) => [`/blog/${post.slug}`, post.title] as const),
    ...events.map((event) => [`/events/${event.slug}`, event.title] as const),
    ...altars.map((altar) => [`/altars/${altar.slug}`, `${altar.country} altar`] as const),
  ]);
}

function Stat({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="rounded-3xl border border-line bg-white p-5">
      <p className="text-sm font-semibold text-slate">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight text-ink">{value.toLocaleString("en")}</p>
      <p className="mt-1 text-xs text-slate">{note}</p>
    </div>
  );
}

function DailyChart({ daily }: { daily: DayCount[] }) {
  const top = Math.max(1, ...daily.map((day) => day.visitors));
  const label = (day: string) => dayLabel.format(new Date(`${day}T00:00:00Z`));
  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <h2 className="text-lg font-bold text-ink">Visitors each day</h2>
      <div className="mt-6 flex gap-3">
        <div className="flex h-40 flex-col justify-between text-right text-xs tabular-nums text-slate" aria-hidden="true">
          <span className="-translate-y-1/2">{top}</span>
          <span className="translate-y-1/2">0</span>
        </div>
        <div className="min-w-0 flex-1">
          <ul className="flex h-40 border-b border-t border-line">
            {daily.map((day, index) => {
              const text = `${label(day.day)}: ${plural(day.visitors, "visitor")}, ${plural(day.views, "page view")}`;
              const align = index < daily.length / 3 ? "left-0" : index > (daily.length * 2) / 3 ? "right-0" : "left-1/2 -translate-x-1/2";
              return (
                <li key={day.day} tabIndex={0} aria-label={text} className="group relative flex h-full min-w-0 flex-1 items-end justify-center px-px outline-none hover:bg-mist focus:bg-mist">
                  <span className="w-full max-w-6 rounded-t bg-brand-500" style={{ height: `${(day.visitors / top) * 100}%` }} />
                  <span className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white group-hover:block group-focus:block ${align}`}>
                    {text}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 flex justify-between text-xs text-slate" aria-hidden="true">
            <span>{label(daily[0].day)}</span>
            <span>{label(daily[daily.length - 1].day)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function TallyList({ title, rows, name }: { title: string; rows: Tally[]; name: (value: string) => string }) {
  return (
    <section className="min-w-0 rounded-3xl border border-line bg-white p-6">
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <ul className="mt-4 flex flex-col gap-3">
        {rows.map((row) => (
          <li key={row.name} className="flex items-baseline justify-between gap-4 text-sm">
            <span className="min-w-0 break-words text-ink">{name(row.name)}</span>
            <span className="shrink-0 font-semibold tabular-nums text-ink">{row.visitors.toLocaleString("en")}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function VisitorsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const requested = Number((await searchParams).days);
  const days = ranges.some((range) => range.days === requested) ? requested : 7;
  const [report, names] = await Promise.all([
    visitReport(days).catch((error) => {
      console.error("Visitor report failed", error);
      return null;
    }),
    pageNames(),
  ]);
  const pageName = (path: string) => names.get(path) ?? path;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">Visitors</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate">
            People browsing the website. Visitors are anonymous, so you see their country and device, not their name. Your own visits are left out while you are signed in. Times are in Kigali time.
          </p>
        </div>
        <nav aria-label="Period" className="flex gap-1 rounded-full border border-line bg-white p-1">
          {ranges.map((range) => (
            <Link
              key={range.days}
              href={`/admin/visitors?days=${range.days}`}
              aria-current={range.days === days ? "page" : undefined}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${range.days === days ? "bg-brand-600 text-white" : "text-slate hover:bg-mist"}`}
            >
              {range.label}
            </Link>
          ))}
        </nav>
      </div>

      {!report ? (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">Visitor records could not be loaded. Refresh the page to try again.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Visitors" value={report.visitors} note="Different browsers" />
            <Stat label="Page views" value={report.views} note="Pages opened" />
            <Stat label="Returning" value={report.repeat} note="Came on more than one day" />
            <Stat label="Here now" value={report.active} note="In the last 5 minutes" />
          </div>

          {report.visitors === 0 ? (
            <p className="rounded-3xl border border-line bg-white p-6 text-sm text-slate">No visitors recorded in this period yet.</p>
          ) : (
            <>
              {days > 1 && <DailyChart daily={report.daily} />}

              <section className="rounded-3xl border border-line bg-white p-6">
                <h2 className="text-lg font-bold text-ink">Who visited</h2>
                <p className="mt-1 text-sm text-slate">
                  {report.visitors > report.recent.length ? `The latest ${report.recent.length} visitors.` : "Latest first."} Open one to see the pages they viewed.
                </p>
                <ul className="mt-4 divide-y divide-line">
                  {report.recent.map((person) => (
                    <li key={person.visitor}>
                      <details>
                        <summary className="cursor-pointer py-3 text-sm text-slate">
                          <span className="ml-1 font-semibold text-ink">{countryName(person.country)}</span>
                          <span className="ml-2">
                            {person.device}, {person.browser}. {plural(person.views, "page")}. Last seen {moment.format(new Date(person.last))}
                          </span>
                        </summary>
                        <div className="pb-4 pl-5 text-sm">
                          <p className="text-slate">First visit {moment.format(new Date(person.first))}</p>
                          <ol className="mt-2 flex flex-col gap-1.5">
                            {person.pages.map((page) => (
                              <li key={`${page.at}${page.path}`} className="flex flex-wrap gap-x-3">
                                <span className="tabular-nums text-slate">{moment.format(new Date(page.at))}</span>
                                <span className="min-w-0 break-words text-ink">{pageName(page.path)}</span>
                                {page.source && page.source !== "Direct" && <span className="text-slate">from {page.source}</span>}
                              </li>
                            ))}
                          </ol>
                          {person.views > person.pages.length && <p className="mt-2 text-slate">Showing the latest {person.pages.length} pages.</p>}
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </section>

              <div className="grid items-start gap-4 lg:grid-cols-3">
                <TallyList title="Pages" rows={report.pages} name={pageName} />
                <TallyList title="Countries" rows={report.countries} name={countryName} />
                <TallyList title="Came from" rows={report.sources} name={(source) => (source === "Direct" ? "Direct or unknown" : source)} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
