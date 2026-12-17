export const POOLS = [
  { key: "surprise", name: "Surprise me", blurb: "Any brand in the catalog" },
  { key: "foodie", name: "Foodie", blurb: "Chipotle, DoorDash, Starbucks" },
  { key: "treat", name: "Treat yourself", blurb: "lululemon, Nike, Macy's" },
  { key: "gamer", name: "Gamer", blurb: "Roblox, Xbox, PlayStation" },
  { key: "home", name: "Home & maker", blurb: "Target, The Home Depot" },
  { key: "out", name: "Out & about", blurb: "Airbnb, Uber, Lyft" },
] as const;

export type PoolKey = (typeof POOLS)[number]["key"];

export interface BrandDefinition {
  slug: string;
  displayName: string;
  pools: readonly Exclude<PoolKey, "surprise">[];
  tileBackground: string;
  tileColor: string;
}

const TILES: Array<[string, string]> = [
  ["#FF5A36", "#16131C"],
  ["#FFC27A", "#16131C"],
  ["#F5EEE3", "#16131C"],
  ["#16131C", "#F5EEE3"],
  ["#2A2433", "#FFC27A"],
  ["#3B2A4A", "#F5EEE3"],
];

function brand(slug: string, displayName: string, pool: Exclude<PoolKey, "surprise">, tile: number): BrandDefinition {
  const colors = TILES[tile % TILES.length] ?? TILES[0]!;
  return { slug, displayName, pools: [pool], tileBackground: colors[0], tileColor: colors[1] };
}

/** Text tiles only. No logos. Amounts 25 / 50 / 100 are all in stock in the mock catalog. */
export const BRANDS: readonly BrandDefinition[] = [
  brand("chipotle", "Chipotle", "foodie", 0),
  brand("doordash", "DoorDash", "foodie", 1),
  brand("starbucks", "Starbucks", "foodie", 2),
  brand("uber-eats", "Uber Eats", "foodie", 3),
  brand("grubhub", "Grubhub", "foodie", 4),
  brand("instacart", "Instacart", "foodie", 5),
  brand("olive-garden", "Olive Garden", "foodie", 0),
  brand("lululemon", "lululemon", "treat", 1),
  brand("nike", "Nike", "treat", 2),
  brand("macys", "Macy's", "treat", 3),
  brand("sephora", "Sephora", "treat", 4),
  brand("ulta", "Ulta", "treat", 5),
  brand("nordstrom", "Nordstrom", "treat", 0),
  brand("roblox", "Roblox", "gamer", 1),
  brand("xbox", "Xbox", "gamer", 2),
  brand("playstation", "PlayStation", "gamer", 3),
  brand("nintendo", "Nintendo", "gamer", 4),
  brand("steam", "Steam", "gamer", 5),
  brand("gamestop", "GameStop", "gamer", 0),
  brand("target", "Target", "home", 1),
  brand("home-depot", "The Home Depot", "home", 2),
  brand("ikea", "IKEA", "home", 3),
  brand("wayfair", "Wayfair", "home", 4),
  brand("etsy", "Etsy", "home", 5),
  brand("williams-sonoma", "Williams Sonoma", "home", 0),
  brand("airbnb", "Airbnb", "out", 1),
  brand("uber", "Uber", "out", 2),
  brand("lyft", "Lyft", "out", 3),
  brand("amc", "AMC", "out", 4),
  brand("rei", "REI", "out", 5),
  brand("fandango", "Fandango", "out", 0),
  brand("amazon", "Amazon", "treat", 2),
  brand("apple", "Apple", "gamer", 3),
  brand("visa", "Visa", "out", 1),
  brand("walmart", "Walmart", "home", 4),
  brand("best-buy", "Best Buy", "gamer", 5),
];

export const OCCASIONS = [
  { key: "valentine", label: "Valentine's" },
  { key: "birthday", label: "Birthday" },
  { key: "thank_you", label: "Thank you" },
  { key: "congrats", label: "Congrats" },
  { key: "just_because", label: "Just because" },
  { key: "christmas", label: "Christmas" },
  { key: "hanukkah", label: "Hanukkah" },
  { key: "new_year", label: "New Year" },
  { key: "wedding", label: "Wedding" },
  { key: "baby", label: "Baby" },
] as const;

export type OccasionKey = (typeof OCCASIONS)[number]["key"];

export const STARTER_NOTES = [
  "Scratch slow. You'll see why.",
  "Don't open this in a meeting.",
  "This is either a sock or dinner.",
  "I owe you. This is the proof.",
  "Read this, then scratch like you mean it.",
  "You can thank me after the second scratch.",
] as const;

export const PRIMARY_OCCASIONS = OCCASIONS.slice(0, 5);

export function howToUse(displayName: string): string {
  return `Open ${displayName}, choose gift card at checkout, and paste the code and PIN.`;
}

export function brandsInPool(pool: PoolKey): BrandDefinition[] {
  if (pool === "surprise") return [...BRANDS];
  return BRANDS.filter((item) => item.pools.includes(pool));
}
