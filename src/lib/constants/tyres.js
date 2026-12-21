export const VEHICLE_TYPES = [
  "bike",
  "scooty",
  "car",
  "suv",
  "truck",
  "commercial",
];

export const TWO_WHEELER_VEHICLE_TYPES = ["bike", "scooty"];

export const VEHICLE_TYPE_LABELS = {
  bike: "Bike",
  scooty: "Scooty",
  car: "Car",
  suv: "SUV",
  truck: "Truck",
  commercial: "Commercial",
};

export const TYRE_POSITIONS = ["front", "rear", "front_rear"];

export const TYRE_POSITION_LABELS = {
  front: "Front",
  rear: "Rear",
  front_rear: "Front / Rear",
};

export const TYRE_CONDITIONS = ["new", "used", "remold"];

export const TYRE_CONDITION_LABELS = {
  new: "New",
  used: "Used",
  remold: "Remold",
};

export const TYRE_SORT_OPTIONS = [
  "featured",
  "price_asc",
  "price_desc",
  "updated_desc",
];

export const INQUIRY_STATUSES = [
  "sent_to_whatsapp",
  "confirmed",
  "completed",
  "cancelled",
];

export const INQUIRY_STATUS_LABELS = {
  sent_to_whatsapp: "Sent to WhatsApp",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PAYMENT_METHODS = ["cash", "upi"];

export const QUOTE_INQUIRY_TYPES = ["ask_price", "size_help"];

export const QUOTE_SOURCE_SCREENS = [
  "catalog_card",
  "tyre_detail_sheet",
  "shop_screen",
];

export const CLIENT_PLATFORMS = ["ios", "android", "web"];

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const MAX_VOICE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export const ALLOWED_VOICE_MIME_TYPES = [
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/wav",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/webm",
  "audio/ogg",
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
  car: {
    key: "car",
    label: "Car Tyres",
    singular: "Car Tyre",
    description: "Hatchback, sedan, and SUV tyre catalog",
  },
  truck: {
    key: "truck",
    label: "Truck Tyres",
    singular: "Truck Tyre",
    description: "Heavy-duty truck and highway tyre catalog",
  },
  commercial: {
    key: "commercial",
    label: "Commercial Tyres",
    singular: "Commercial Tyre",
    description: "Commercial, fleet, LCV, and remold tyre catalog",
  },
};

export const CAR_SUBCATEGORY_FILTERS = [
  { key: "all", label: "All" },
  { key: "car", label: "Car" },
  { key: "suv", label: "SUV" },
];

export const SAHARA_HUBS = [
  {
    id: "char-rasta",
    name: "Hub 1 — Char Rasta",
    address:
      "Shop No 07, Amidhara Complex, Sahara Tyre, Char Rasta, near CNG Pump, Phase 1, GIDC, Vapi, Gujarat 396195",
    focus: "Two-wheeler, Car & Fast Fitting Counter",
    pricingNote: "Standard Vapi counter pricing; free fitting on 2+ tyres.",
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

export function generateTyreSlug(brand, model, size) {
  const combined = `${brand ?? ""} ${model ?? ""} ${size ?? ""}`
    .trim()
    .toLowerCase();
  return combined.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function getTyreDisplayName(tyre) {
  return `${tyre?.brand ?? ""} ${tyre?.model ?? ""}`.trim();
}
