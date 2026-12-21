export type Altar = {
  slug: string;
  country: string;
  region: string; // continent / grouping used on the map
  /** Empty until the city is confirmed. */
  cities: string[];
  summary: string;
  /** Empty until the times are confirmed. */
  serviceTimes: { label: string; time: string }[];
  address?: string;
  email?: string;
  phone?: string;
  /** Position on the abstract world map, as a percentage of the map's width/height */
  map: { x: number; y: number };
  heroImage: string;
};

/**
 * Every current Elayono Global altar. Add a new object to this array to bring
 * a new country or city online across the map, locations page, and footer —
 * no other file needs to change.
 */
export const altars: Altar[] = [
  {
    slug: "sweden",
    country: "Sweden",
    region: "Europe",
    cities: ["Stockholm"],
    summary:
      "In the Nordic region, our Sweden altar is a beacon of hope and community, gathering believers for worship, prayer and fellowship.",
    serviceTimes: [
      { label: "Sunday Worship", time: "12:00 PM (local time)" },
      { label: "Midweek Prayer", time: "Wednesday, 6:30 PM (local time)" },
    ],
    map: { x: 54, y: 15 },
    heroImage: "/photos/altar-sweden.jpg",
  },
  {
    slug: "usa",
    country: "USA",
    region: "North America",
    cities: ["Multiple cities across the USA"],
    summary:
      "Our USA family gathers across multiple cities in the United States, carrying the Elayono Global vision to communities throughout the country.",
    serviceTimes: [
      { label: "Sunday Worship", time: "10:00 AM (local time)" },
      { label: "Midweek Prayer", time: "Wednesday, 7:00 PM (local time)" },
    ],
    map: { x: 22, y: 40 },
    heroImage: "/photos/altar-usa-canada.jpg",
  },
  {
    slug: "canada",
    country: "Canada",
    region: "North America",
    cities: ["Multiple cities across Canada"],
    summary:
      "Our Canada family gathers across multiple cities, carrying the Elayono Global vision to communities throughout the country.",
    serviceTimes: [
      { label: "Sunday Worship", time: "10:00 AM (local time)" },
      { label: "Midweek Prayer", time: "Wednesday, 7:00 PM (local time)" },
    ],
    map: { x: 20, y: 26 },
    heroImage: "/photos/event-conference.jpg",
  },
  {
    slug: "switzerland",
    country: "Switzerland",
    region: "Europe",
    cities: [],
    summary:
      "Our Switzerland altar brings believers together for worship, prayer and fellowship as part of the Elayono Global family.",
    serviceTimes: [],
    map: { x: 52, y: 34 },
    heroImage: "/photos/news-conference.jpg",
  },
  {
    slug: "england",
    country: "England",
    region: "Europe",
    cities: [],
    summary:
      "Our England altar brings believers together for worship, prayer and fellowship as part of the Elayono Global family.",
    serviceTimes: [],
    map: { x: 43.5, y: 24 },
    heroImage: "/photos/cta-ministries.jpg",
  },
  {
    slug: "belgium",
    country: "Belgium",
    region: "Europe",
    cities: ["Brussels"],
    summary:
      "At the crossroads of Europe, our Belgium altar welcomes a vibrant, multicultural congregation into a community of faith, worship and discipleship.",
    serviceTimes: [
      { label: "Sunday Worship", time: "11:00 AM (local time)" },
      { label: "Midweek Prayer", time: "Wednesday, 7:00 PM (local time)" },
    ],
    map: { x: 49.5, y: 26 },
    heroImage: "/photos/altar-belgium.jpg",
  },
  {
    slug: "france",
    country: "France",
    region: "Europe",
    cities: ["Paris"],
    summary:
      "Our France altar shepherds a growing Francophone congregation, extending the Elayono Global vision of transformation across the nation.",
    serviceTimes: [
      { label: "Sunday Worship", time: "11:00 AM (local time)" },
      { label: "Midweek Prayer", time: "Thursday, 7:00 PM (local time)" },
    ],
    map: { x: 46, y: 34 },
    heroImage: "/photos/altar-france.jpg",
  },
];

/** The altars as they read in a sentence: "Sweden, the USA and Canada". */
export function altarCountries(list: Pick<Altar, "country">[]) {
  const names = list.map((altar) => (altar.country === "USA" ? "the USA" : altar.country));
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names.join("");
}
