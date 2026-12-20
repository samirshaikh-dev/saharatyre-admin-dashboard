export const VEHICLE_TYPES = [
  "bike",
  "scooty",
  "car",
  "suv",
  "truck",
  "commercial",
];

export const VEHICLE_TYPE_LABELS = {
  bike: "Bike",
  scooty: "Scooty",
  car: "Car",
  suv: "SUV",
  truck: "Truck",
  commercial: "Commercial",
};

export const TYRE_CONDITIONS = ["new", "used", "remold"];

export const TYRE_CONDITION_LABELS = {
  new: "New",
  used: "Used",
  remold: "Remold",
};

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const TYRE_CATEGORIES = {
  bike: {
    key: "bike",
    label: "Bike Tyres",
    singular: "Bike Tyre",
    description: "Motorcycle & commuter bike tyre catalog",
  },
  scooty: {
    key: "scooty",
    label: "Scooty Tyres",
    singular: "Scooty Tyre",
    description: "Scooter & gearless two-wheeler tyre catalog",
  },
  other: {
    key: "other",
    label: "Other Tyres",
    singular: "Other Tyre",
    description: "Car, SUV, Commercial/Truck, and Remould tyres",
  },
};

export const OTHER_SUBCATEGORY_FILTERS = [
  { key: "all", label: "All" },
  { key: "car", label: "Car" },
  { key: "suv", label: "SUV" },
  { key: "commercial", label: "Commercial" },
  { key: "remould", label: "Remould" },
];

export const SAHARA_HUBS = [
  {
    id: "char-rasta",
    name: "Hub 1 — Char Rasta",
    address: "Char Rasta, Phase 1 GIDC, Vapi, Gujarat",
    focus: "Two-wheeler, Car & Fast Fitting Counter",
    pricingNote:
      "Standard Vapi counter pricing; free fitting on eligible sets.",
    status: "published",
  },
  {
    id: "j-type",
    name: "Hub 2 — J-Type Road",
    address: "J-Type Road, GIDC, Vapi, Gujarat",
    focus: "SUV, Commercial/Truck, Remould & Bulk Stock",
    pricingNote:
      "Quote-on-request available for heavy commercial & fleet orders.",
    status: "published",
  },
];

export function generateTyreSlug(title, size) {
  const combined = `${title ?? ""} ${size ?? ""}`.trim().toLowerCase();
  return combined.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
