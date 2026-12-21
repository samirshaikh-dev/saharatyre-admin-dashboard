/**
 * Deterministic Gujarati / Hindi / English spoken tyre-size & vehicle normalizer.
 * Converts spoken transcripts like "Activa nabbe nabbe baara MRF" into
 * `{ normalizedQuery: "90/90-12 MRF", suggestedVehicleType: "scooty" }`.
 */

const SPOKEN_NUMBERS = {
  // Gujarati / Hindi / Hinglish common tyre numbers
  ek: "1",
  be: "2",
  do: "2",
  tran: "3",
  teen: "3",
  char: "4",
  panch: "5",
  paanch: "5",
  das: "10",
  baara: "12",
  barah: "12",
  bara: "12",
  satra: "17",
  satrah: "17",
  athara: "18",
  adhaar: "18",
  saitis: "37",
  sattar: "70",
  assi: "80",
  ensi: "80",
  nabbe: "90",
  nev: "90",
  nevu: "90",
  sau: "100",
  so: "100",
  ekso: "100",
  "ek so": "100",
  "ek so das": "110",
  "ek so bees": "120",
  "ek so vis": "120",
  "ek so tees": "130",
  "ek so chalis": "140",
};

const SCOOTY_KEYWORDS = [
  "activa",
  "jupiter",
  "access",
  "dio",
  "ntorq",
  "burgman",
  "pleasure",
  "destini",
  "maestro",
  "fascino",
  "rayzr",
  "ola",
  "ather",
  "chetak",
  "scooty",
  "scooter",
];

const BIKE_KEYWORDS = [
  "splendor",
  "shine",
  "pulsar",
  "apache",
  "bullet",
  "classic",
  "meteor",
  "hunter",
  "royal enfield",
  "fz",
  "r15",
  "mt15",
  "unicorn",
  "platina",
  "hf deluxe",
  "passion",
  "glamour",
  "ktm",
  "duke",
  "bike",
  "motorcycle",
];

const KNOWN_BRANDS = [
  "MRF",
  "CEAT",
  "Apollo",
  "TVS Eurogrip",
  "TVS",
  "Michelin",
  "Bridgestone",
  "Ralco",
  "JK Tyre",
  "Maxxis",
  "Pirelli",
  "Metzeler",
  "Dunlop",
];

export function normalizeVoiceTranscript(transcript) {
  const raw = String(transcript ?? "").trim();
  const lower = raw.toLowerCase();

  // 1. Replace spoken multi-word and single-word numbers
  let numericText = lower;
  for (const [phrase, digits] of Object.entries(SPOKEN_NUMBERS)) {
    const pattern = new RegExp(`\\b${phrase}\\b`, "gi");
    numericText = numericText.replace(pattern, digits);
  }

  // 2. Extract 3-number tyre size pattern like "90 90 12" -> "90/90-12"
  const sizeMatch = numericText.match(
    /\b(\d{2,3})[\s/-]+(\d{2,3})[\s/-]+(\d{2})\b/,
  );
  const extractedSize = sizeMatch
    ? `${sizeMatch[1]}/${sizeMatch[2]}-${sizeMatch[3]}`
    : null;

  // 3. Extract brand if mentioned
  const matchedBrand = KNOWN_BRANDS.find((brand) =>
    lower.includes(brand.toLowerCase()),
  );

  // 4. Infer vehicle type
  let suggestedVehicleType = null;
  if (SCOOTY_KEYWORDS.some((kw) => lower.includes(kw))) {
    suggestedVehicleType = "scooty";
  } else if (BIKE_KEYWORDS.some((kw) => lower.includes(kw))) {
    suggestedVehicleType = "bike";
  }

  // 5. Build normalized query
  const parts = [];
  if (extractedSize) parts.push(extractedSize);
  if (matchedBrand) parts.push(matchedBrand);
  if (lower.includes("tubeless")) parts.push("tubeless");

  const normalizedQuery = parts.length > 0 ? parts.join(" ") : raw;

  return {
    normalizedQuery,
    suggestedVehicleType,
  };
}
