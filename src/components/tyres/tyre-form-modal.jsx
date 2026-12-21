"use client";

import {
  AlertCircle,
  Bike,
  Bus,
  Car,
  CarFront,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDot,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Truck,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { TyreStatusBadge } from "@/components/tyres/tyre-status-badge";
import {
  generateTyreSlug,
  TYRE_CONDITION_LABELS,
  TYRE_CONDITIONS,
  VEHICLE_TYPE_LABELS,
} from "@/lib/constants/tyres";
import { cn, formatInr } from "@/lib/utils/format";

const VEHICLE_TILES = [
  { value: "bike", label: "Bike", icon: Bike },
  { value: "scooty", label: "Scooty", icon: CircleDot },
  { value: "car", label: "Car", icon: Car },
  { value: "suv", label: "SUV", icon: CarFront },
  { value: "truck", label: "Truck", icon: Truck },
  { value: "commercial", label: "Commercial", icon: Bus },
];

const POSITION_CHIPS = [
  { value: "front", label: "Front" },
  { value: "rear", label: "Rear" },
  { value: "front_rear", label: "Both" },
];

const DEFAULT_BRAND_SUGGESTIONS = [
  "MRF",
  "CEAT",
  "Apollo",
  "TVS Eurogrip",
  "Michelin",
  "Bridgestone",
  "JK Tyre",
  "Ralco",
  "Maxxis",
  "Yokohama",
];

const FITMENT_SUGGESTIONS_BY_VEHICLE = {
  scooty: ["Activa", "Jupiter", "Access 125", "Dio", "NTorq"],
  bike: ["Splendor", "Shine", "Pulsar", "Apache", "FZ", "Royal Enfield"],
  car: ["Swift", "Baleno", "WagonR", "i20", "Dzire", "Alto"],
  suv: ["Creta", "Scorpio", "Nexon", "Innova", "Fortuner", "Brezza"],
  truck: ["Eicher", "Tata 407", "Ashok Leyland", "BharatBenz"],
  commercial: ["Bolero Pickup", "Ace Gold", "Dost", "Bada Dost"],
};

const labelClass = "mb-1.5 block text-sm font-semibold text-text";
const inputBaseClass =
  "h-11 w-full rounded-lg border bg-background px-3 text-base text-text placeholder:text-text-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

function parseFitmentTags(text) {
  if (!text) return [];
  return String(text)
    .split(/[·,|]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger"
    >
      <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export function TyreFormModal({
  mode,
  defaultCategory,
  initialTyre,
  existingBrands = [],
  existingModels = [],
  onClose,
  onSave,
}) {
  const brandListId = useId();
  const modelListId = useId();
  const fileInputRef = useRef(null);
  const modelInputRef = useRef(null);

  const defaultVehicleType =
    initialTyre?.vehicleType ?? defaultCategory ?? "bike";

  const [brand, setBrand] = useState(initialTyre?.brand ?? "");
  const [model, setModel] = useState(initialTyre?.model ?? "");
  const [size, setSize] = useState(initialTyre?.size ?? "");
  const [id, setId] = useState(initialTyre?.id ?? "");
  const [idTouched, setIdTouched] = useState(Boolean(initialTyre?.id));
  const [vehicleType, setVehicleType] = useState(defaultVehicleType);
  const [position, setPosition] = useState(
    initialTyre?.position ?? "front_rear",
  );
  const [tubeless, setTubeless] = useState(initialTyre?.tubeless ?? true);
  const [condition, setCondition] = useState(initialTyre?.condition ?? "new");

  // Pricing mode: "priced" vs "ask"
  const [pricingMode, setPricingMode] = useState(
    mode === "edit" &&
      (initialTyre?.price === null || initialTyre?.price === undefined)
      ? "ask"
      : "priced",
  );
  const [price, setPrice] = useState(
    initialTyre?.price !== null && initialTyre?.price !== undefined
      ? String(initialTyre.price)
      : "",
  );
  const [mrp, setMrp] = useState(
    initialTyre?.mrp !== null && initialTyre?.mrp !== undefined
      ? String(initialTyre.mrp)
      : "",
  );
  const [fittingFee, setFittingFee] = useState(
    initialTyre?.fittingFee !== null && initialTyre?.fittingFee !== undefined
      ? String(initialTyre.fittingFee)
      : "",
  );
  const [inStock, setInStock] = useState(initialTyre?.inStock ?? true);

  // Offer & Popular Fitment chips
  const [offerText, setOfferText] = useState(initialTyre?.offerText ?? "");
  const [fitmentTags, setFitmentTags] = useState(() =>
    parseFitmentTags(initialTyre?.popularFitment),
  );
  const [fitmentInput, setFitmentInput] = useState("");

  // Photo
  const [imageUrl, setImageUrl] = useState(initialTyre?.imageUrl ?? "");
  const [previewUrl, setPreviewUrl] = useState(initialTyre?.imageUrl ?? "");
  const [showUrlInput, setShowUrlInput] = useState(false);

  // More details (collapsed by default)
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [warranty, setWarranty] = useState(initialTyre?.specs?.warranty ?? "");

  // Async & validation states
  const [uploading, setUploading] = useState(false);
  const [savingAction, setSavingAction] = useState(null); // "save" | "save_and_another" | null
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [batchNotice, setBatchNotice] = useState("");

  const brandOptions = useMemo(
    () => [...new Set([...existingBrands, ...DEFAULT_BRAND_SUGGESTIONS])],
    [existingBrands],
  );
  const modelOptions = useMemo(
    () => [...new Set(existingModels)],
    [existingModels],
  );

  const computedSlug =
    id || generateTyreSlug(brand.trim(), model.trim(), size.trim());

  const parsedPriceNum =
    pricingMode === "priced" && price.trim() !== "" ? Number(price) : null;
  const parsedMrpNum =
    pricingMode === "priced" && mrp.trim() !== "" ? Number(mrp) : null;

  const priceExceedsMrp =
    parsedPriceNum !== null &&
    parsedMrpNum !== null &&
    Number.isFinite(parsedPriceNum) &&
    Number.isFinite(parsedMrpNum) &&
    parsedPriceNum > parsedMrpNum;

  const savingsInr =
    parsedPriceNum !== null &&
    parsedMrpNum !== null &&
    Number.isFinite(parsedPriceNum) &&
    Number.isFinite(parsedMrpNum) &&
    parsedMrpNum > parsedPriceNum
      ? Math.round(parsedMrpNum - parsedPriceNum)
      : 0;

  const savingsPct =
    savingsInr > 0 && parsedMrpNum > 0
      ? Math.round((savingsInr / parsedMrpNum) * 100)
      : 0;

  const offerChips = useMemo(() => {
    const chips = ["Free fitting in Vapi"];
    if (savingsInr > 0) {
      chips.push(`Save ${formatInr(savingsInr)}`);
    }
    chips.push("Festival offer");
    return chips;
  }, [savingsInr]);

  const quickFitmentSuggestions = useMemo(() => {
    const base = FITMENT_SUGGESTIONS_BY_VEHICLE[vehicleType] ?? [];
    const existingLower = new Set(fitmentTags.map((t) => t.toLowerCase()));
    return base.filter((item) => !existingLower.has(item.toLowerCase()));
  }, [vehicleType, fitmentTags]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !savingAction && !uploading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, savingAction, uploading]);

  const updateAutoSlug = (nextBrand, nextModel, nextSize) => {
    if (!idTouched && mode === "create") {
      setId(generateTyreSlug(nextBrand, nextModel, nextSize));
    }
  };

  const handleSizeChange = (value) => {
    setSize(value);
    updateAutoSlug(brand, model, value);
    if (fieldErrors.size) {
      setFieldErrors((prev) => ({ ...prev, size: undefined }));
    }
  };

  const addFitmentTag = (rawValue) => {
    const cleaned = rawValue.trim();
    if (!cleaned) return;
    setFitmentTags((prev) => {
      if (prev.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
        return prev;
      }
      return [...prev, cleaned];
    });
    setFitmentInput("");
  };

  const removeFitmentTag = (tagToRemove) => {
    setFitmentTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleFitmentKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addFitmentTag(fitmentInput);
    } else if (
      event.key === "Backspace" &&
      fitmentInput === "" &&
      fitmentTags.length > 0
    ) {
      setFitmentTags((prev) => prev.slice(0, -1));
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFormError("Only JPEG, PNG, or WebP images are supported.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError("Image must be 5 MB or smaller.");
      return;
    }

    setFormError("");
    const localUrl = URL.createObjectURL(file);
    setPreviewUrl(localUrl);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(payload?.error?.message || "Image upload failed.");
        setPreviewUrl(imageUrl);
        return;
      }
      setImageUrl(payload.data.imageUrl);
      setPreviewUrl(payload.data.imageUrl);
    } catch {
      setFormError("Network error while uploading image.");
      setPreviewUrl(imageUrl);
    } finally {
      setUploading(false);
    }
  };

  const resetForNextEntry = (savedName) => {
    setModel("");
    setSize("");
    setId("");
    setIdTouched(false);
    setPrice("");
    setMrp("");
    setOfferText("");
    setImageUrl("");
    setPreviewUrl("");
    setFieldErrors({});
    setFormError("");
    setBatchNotice(`Saved ${savedName}. Ready to add the next tyre.`);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setTimeout(() => modelInputRef.current?.focus(), 0);
  };

  const submitForm = async (keepOpen) => {
    setFormError("");
    setBatchNotice("");

    const trimmedBrand = brand.trim();
    const trimmedModel = model.trim();
    const trimmedSize = size.trim();
    const trimmedId = (
      id || generateTyreSlug(trimmedBrand, trimmedModel, trimmedSize)
    )
      .trim()
      .toLowerCase();

    const errors = {};
    if (!trimmedBrand) errors.brand = "Enter a brand name (e.g. MRF).";
    if (!trimmedModel) errors.model = "Enter a model name.";
    if (!trimmedSize) errors.size = "Enter the tyre size (e.g. 90/90-12).";
    if (!vehicleType) errors.vehicleType = "Select a vehicle type.";

    if (pricingMode === "priced") {
      if (price.trim() === "") {
        errors.price = "Enter a price or switch to Ask price on WhatsApp.";
      } else if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
        errors.price = "Price must be greater than ₹0.";
      }

      if (
        mrp.trim() !== "" &&
        (!Number.isFinite(Number(mrp)) || Number(mrp) <= 0)
      ) {
        errors.mrp = "MRP must be greater than ₹0.";
      } else if (priceExceedsMrp) {
        errors.price = "Selling price cannot be higher than MRP.";
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});

    // Include any uncommitted text typed into the fitment chip input
    const finalFitmentTags = fitmentInput.trim()
      ? [...new Set([...fitmentTags, fitmentInput.trim()])]
      : fitmentTags;

    const specsPayload = warranty.trim()
      ? { warranty: warranty.trim() }
      : null;

    const payload = {
      ...(mode === "create" ? { id: trimmedId } : {}),
      brand: trimmedBrand,
      model: trimmedModel,
      size: trimmedSize,
      vehicleType,
      position,
      tubeless,
      condition,
      price:
        pricingMode === "priced" && price.trim() !== ""
          ? Math.round(Number(price))
          : null,
      mrp:
        pricingMode === "priced" && mrp.trim() !== ""
          ? Math.round(Number(mrp))
          : null,
      offerText: offerText.trim() || null,
      fittingFee:
        fittingFee.trim() === "" ? null : Math.round(Number(fittingFee)),
      popularFitment:
        finalFitmentTags.length > 0 ? finalFitmentTags.join(" · ") : null,
      inStock,
      imageUrl: imageUrl.trim() || null,
      specs: specsPayload,
    };

    setSavingAction(keepOpen ? "save_and_another" : "save");
    try {
      const endpoint =
        mode === "edit"
          ? `/api/tyres/${encodeURIComponent(initialTyre.id)}`
          : "/api/tyres";
      const method = mode === "edit" ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(result?.error?.message || "Failed to save tyre listing.");
        setSavingAction(null);
        return;
      }

      onSave(result.data, { keepOpen });
      if (keepOpen) {
        setSavingAction(null);
        resetForNextEntry(`${trimmedBrand} ${trimmedModel}`);
      }
    } catch {
      setFormError("Network error while saving tyre listing.");
      setSavingAction(null);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    submitForm(false);
  };

  const isBusy = Boolean(savingAction) || uploading;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/45 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tyre-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-5 py-4 sm:px-6">
          <div>
            <h2
              id="tyre-modal-title"
              className="text-lg font-bold tracking-tight text-text"
            >
              {mode === "edit" ? "Edit Tyre" : "Add Tyre"}
            </h2>
            <p className="text-xs text-text-muted">
              Fields marked <span className="text-danger">*</span> are required.
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-text-muted transition-colors hover:bg-surface-elevated hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          id="tyre-form"
          onSubmit={handleSubmit}
          noValidate
          className="flex-1 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {formError && (
            <div
              role="alert"
              className="mb-4 flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger"
            >
              <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {batchNotice && (
            <output className="mb-4 flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3.5 py-2.5 text-sm font-medium text-success">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>{batchNotice}</span>
            </output>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[268px_1fr]">
            {/* Left Column (Sticky on Desktop): Photo Upload + Live Customer Card Preview */}
            <div className="space-y-4 lg:sticky lg:top-0 lg:self-start">
              <div>
                <span className={labelClass}>Tyre Photo (1:1 crop)</span>
                <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-background-subtle">
                  {previewUrl ? (
                    // biome-ignore lint/performance/noImgElement: live 1:1 admin crop preview
                    <img
                      src={previewUrl}
                      alt="Tyre preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-text-muted">
                      <ImagePlus
                        aria-hidden="true"
                        className="h-9 w-9 text-text-muted/70"
                      />
                      <span className="text-xs font-medium">
                        Upload a real tread photo (JPEG, PNG, WebP · max 5 MB)
                      </span>
                    </div>
                  )}
                  {uploading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-background/80 text-xs font-medium text-text">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span>Optimizing...</span>
                    </div>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  id="tyre-image-file"
                  type="file"
                  disabled={uploading}
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 text-sm font-semibold text-text transition-colors hover:border-border-strong hover:bg-background-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <Upload
                      aria-hidden="true"
                      className="h-4 w-4 text-primary"
                    />
                    <span>{previewUrl ? "Change Photo" : "Choose File"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowUrlInput((prev) => !prev)}
                    className="inline-flex h-10 items-center gap-1 rounded-lg px-2 text-xs font-medium text-text-muted underline-offset-2 hover:text-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Paste URL</span>
                  </button>
                </div>

                {showUrlInput && (
                  <div className="mt-2">
                    <label htmlFor="tyre-image-url" className="sr-only">
                      Image URL
                    </label>
                    <input
                      id="tyre-image-url"
                      type="url"
                      value={imageUrl}
                      onChange={(e) => {
                        setImageUrl(e.target.value);
                        setPreviewUrl(e.target.value);
                      }}
                      placeholder="e.g. https://res.cloudinary.com/..."
                      className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-text placeholder:text-text-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    />
                  </div>
                )}
              </div>

              {/* Live Customer App Card Preview */}
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="mb-2 text-[11px] font-semibold tracking-wide text-text-muted uppercase">
                  Customer App Preview
                </p>
                <div className="flex items-start gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-background-subtle">
                    {previewUrl ? (
                      // biome-ignore lint/performance/noImgElement: live customer card preview thumbnail
                      <img
                        src={previewUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs font-bold text-text-muted">
                        {(brand.trim() || "ST").slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-text">
                      {brand.trim() || "Brand"} {model.trim() || "Model"}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex rounded bg-background-subtle px-1.5 py-0.5 text-xs font-bold text-text tabular-nums">
                        {size.trim() || "Size"}
                      </span>
                      <span className="text-xs text-text-muted">
                        {tubeless ? "Tubeless" : "Tube"}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                      {pricingMode === "ask" || !parsedPriceNum ? (
                        <span className="text-sm font-extrabold text-warning">
                          Ask Price
                        </span>
                      ) : (
                        <>
                          <span className="text-base font-extrabold text-text">
                            {formatInr(parsedPriceNum)}
                          </span>
                          {parsedMrpNum && parsedMrpNum > parsedPriceNum && (
                            <span className="text-xs text-text-muted line-through">
                              {formatInr(parsedMrpNum)}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <TyreStatusBadge
                        inStock={inStock}
                        price={pricingMode === "ask" ? null : parsedPriceNum}
                      />
                      {(offerText.trim() || savingsInr > 0) && (
                        <span className="inline-flex rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-semibold text-warning">
                          {offerText.trim() || `Save ${formatInr(savingsInr)}`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: 4 Clean Sections */}
            <div className="space-y-6">
              {/* SECTION 1: TYRE */}
              <section aria-labelledby="section-tyre">
                <h3
                  id="section-tyre"
                  className="mb-3 text-xs font-bold tracking-wider text-text-muted uppercase"
                >
                  1. Tyre
                </h3>

                {/* Vehicle Type Icon Tiles */}
                <fieldset className="mb-4">
                  <legend className={labelClass}>
                    Vehicle Type{" "}
                    <span className="text-danger" aria-hidden="true">
                      *
                    </span>
                  </legend>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {VEHICLE_TILES.map((tile) => {
                      const Icon = tile.icon;
                      const isSelected = vehicleType === tile.value;
                      return (
                        <button
                          key={tile.value}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setVehicleType(tile.value)}
                          className={cn(
                            "flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                            isSelected
                              ? "border-primary bg-accent-soft text-primary"
                              : "border-border bg-background text-text-muted hover:border-border-strong hover:text-text",
                          )}
                        >
                          <Icon aria-hidden="true" className="h-5 w-5" />
                          <span>{tile.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Brand & Model with Autocomplete */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="tyre-brand" className={labelClass}>
                      Brand{" "}
                      <span className="text-danger" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <input
                      id="tyre-brand"
                      type="text"
                      list={brandListId}
                      required
                      aria-invalid={Boolean(fieldErrors.brand)}
                      aria-describedby={
                        fieldErrors.brand ? "err-brand" : undefined
                      }
                      value={brand}
                      onChange={(e) => {
                        setBrand(e.target.value);
                        updateAutoSlug(e.target.value, model, size);
                        if (fieldErrors.brand) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            brand: undefined,
                          }));
                        }
                      }}
                      placeholder="e.g. MRF"
                      className={cn(
                        inputBaseClass,
                        fieldErrors.brand ? "border-danger" : "border-border",
                      )}
                    />
                    <datalist id={brandListId}>
                      {brandOptions.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                    <FieldError id="err-brand" message={fieldErrors.brand} />
                  </div>

                  <div>
                    <label htmlFor="tyre-model" className={labelClass}>
                      Model{" "}
                      <span className="text-danger" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <input
                      ref={modelInputRef}
                      id="tyre-model"
                      type="text"
                      list={modelListId}
                      required
                      aria-invalid={Boolean(fieldErrors.model)}
                      aria-describedby={
                        fieldErrors.model ? "err-model" : undefined
                      }
                      value={model}
                      onChange={(e) => {
                        setModel(e.target.value);
                        updateAutoSlug(brand, e.target.value, size);
                        if (fieldErrors.model) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            model: undefined,
                          }));
                        }
                      }}
                      placeholder="e.g. Nylogrip Zapper-FG"
                      className={cn(
                        inputBaseClass,
                        fieldErrors.model ? "border-danger" : "border-border",
                      )}
                    />
                    <datalist id={modelListId}>
                      {modelOptions.map((m) => (
                        <option key={m} value={m} />
                      ))}
                    </datalist>
                    <FieldError id="err-model" message={fieldErrors.model} />
                  </div>
                </div>

                {/* Size + Auto-generated Slug readout */}
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="tyre-size" className={labelClass}>
                      Size{" "}
                      <span className="text-danger" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <input
                      id="tyre-size"
                      type="text"
                      required
                      aria-invalid={Boolean(fieldErrors.size)}
                      aria-describedby={
                        fieldErrors.size ? "err-size" : "slug-helper"
                      }
                      value={size}
                      onChange={(e) => handleSizeChange(e.target.value)}
                      placeholder="e.g. 90/90-12 or 100/90-17"
                      className={cn(
                        inputBaseClass,
                        "font-semibold tabular-nums",
                        fieldErrors.size ? "border-danger" : "border-border",
                      )}
                    />
                    <FieldError id="err-size" message={fieldErrors.size} />
                    <p
                      id="slug-helper"
                      className="mt-1 truncate font-mono text-xs text-text-muted"
                    >
                      ID: {computedSlug || "auto-generated"}
                    </p>
                  </div>

                  {/* Position Chips */}
                  <fieldset>
                    <legend className={labelClass}>Position</legend>
                    <div className="grid h-11 grid-cols-3 gap-1.5 rounded-lg border border-border bg-background-subtle p-1">
                      {POSITION_CHIPS.map((chip) => {
                        const active = position === chip.value;
                        return (
                          <button
                            key={chip.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setPosition(chip.value)}
                            className={cn(
                              "rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                              active
                                ? "bg-surface text-text shadow-xs"
                                : "text-text-muted hover:text-text",
                            )}
                          >
                            {chip.label}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>

                {/* Segmented Controls: Tubeless | Tube & New | Used | Remold */}
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <fieldset>
                    <legend className={labelClass}>Type</legend>
                    <div className="grid h-11 grid-cols-2 gap-1.5 rounded-lg border border-border bg-background-subtle p-1">
                      <button
                        type="button"
                        aria-pressed={tubeless}
                        onClick={() => setTubeless(true)}
                        className={cn(
                          "rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                          tubeless
                            ? "bg-surface text-text shadow-xs"
                            : "text-text-muted hover:text-text",
                        )}
                      >
                        Tubeless
                      </button>
                      <button
                        type="button"
                        aria-pressed={!tubeless}
                        onClick={() => setTubeless(false)}
                        className={cn(
                          "rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                          !tubeless
                            ? "bg-surface text-text shadow-xs"
                            : "text-text-muted hover:text-text",
                        )}
                      >
                        Tube
                      </button>
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend className={labelClass}>Condition</legend>
                    <div className="grid h-11 grid-cols-3 gap-1.5 rounded-lg border border-border bg-background-subtle p-1">
                      {TYRE_CONDITIONS.map((cond) => {
                        const active = condition === cond;
                        return (
                          <button
                            key={cond}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setCondition(cond)}
                            className={cn(
                              "rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                              active
                                ? "bg-surface text-text shadow-xs"
                                : "text-text-muted hover:text-text",
                            )}
                          >
                            {TYRE_CONDITION_LABELS[cond]}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>
              </section>

              {/* SECTION 2: PRICE & STOCK */}
              <section
                aria-labelledby="section-price"
                className="border-t border-border pt-5"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3
                    id="section-price"
                    className="text-xs font-bold tracking-wider text-text-muted uppercase"
                  >
                    2. Price &amp; Stock
                  </h3>

                  {/* Show Price vs Ask on WhatsApp Toggle */}
                  <div className="inline-flex rounded-lg border border-border bg-background-subtle p-0.5">
                    <button
                      type="button"
                      aria-pressed={pricingMode === "priced"}
                      onClick={() => setPricingMode("priced")}
                      className={cn(
                        "rounded-md px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                        pricingMode === "priced"
                          ? "bg-surface text-text shadow-xs"
                          : "text-text-muted hover:text-text",
                      )}
                    >
                      Show price
                    </button>
                    <button
                      type="button"
                      aria-pressed={pricingMode === "ask"}
                      onClick={() => {
                        setPricingMode("ask");
                        setFieldErrors((prev) => ({
                          ...prev,
                          price: undefined,
                          mrp: undefined,
                        }));
                      }}
                      className={cn(
                        "rounded-md px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                        pricingMode === "ask"
                          ? "bg-surface text-warning shadow-xs"
                          : "text-text-muted hover:text-text",
                      )}
                    >
                      Ask price on WhatsApp
                    </button>
                  </div>
                </div>

                {pricingMode === "priced" ? (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label htmlFor="tyre-price" className={labelClass}>
                          Selling Price{" "}
                          <span className="text-danger" aria-hidden="true">
                            *
                          </span>
                        </label>
                        <div className="relative">
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-base font-bold text-text-muted"
                          >
                            ₹
                          </span>
                          <input
                            id="tyre-price"
                            type="number"
                            inputMode="numeric"
                            min="1"
                            step="1"
                            aria-invalid={Boolean(
                              fieldErrors.price || priceExceedsMrp,
                            )}
                            aria-describedby={
                              fieldErrors.price ? "err-price" : undefined
                            }
                            value={price}
                            onChange={(e) => {
                              setPrice(e.target.value);
                              if (fieldErrors.price) {
                                setFieldErrors((prev) => ({
                                  ...prev,
                                  price: undefined,
                                }));
                              }
                            }}
                            placeholder="e.g. 1380"
                            className={cn(
                              inputBaseClass,
                              "h-12 pl-8 text-lg font-bold tabular-nums",
                              fieldErrors.price || priceExceedsMrp
                                ? "border-danger"
                                : "border-border",
                            )}
                          />
                        </div>
                        <FieldError
                          id="err-price"
                          message={fieldErrors.price}
                        />
                      </div>

                      <div>
                        <label htmlFor="tyre-mrp" className={labelClass}>
                          MRP
                        </label>
                        <div className="relative">
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-base font-bold text-text-muted"
                          >
                            ₹
                          </span>
                          <input
                            id="tyre-mrp"
                            type="number"
                            inputMode="numeric"
                            min="1"
                            step="1"
                            aria-invalid={Boolean(fieldErrors.mrp)}
                            aria-describedby={
                              fieldErrors.mrp ? "err-mrp" : undefined
                            }
                            value={mrp}
                            onChange={(e) => setMrp(e.target.value)}
                            placeholder="e.g. 1550"
                            className={cn(
                              inputBaseClass,
                              "h-12 pl-8 text-lg font-bold tabular-nums",
                              fieldErrors.mrp
                                ? "border-danger"
                                : "border-border",
                            )}
                          />
                        </div>
                        <FieldError id="err-mrp" message={fieldErrors.mrp} />
                      </div>

                      <div>
                        <label
                          htmlFor="tyre-fitting-fee"
                          className={labelClass}
                        >
                          Fitting Fee
                        </label>
                        <div className="relative">
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-base font-bold text-text-muted"
                          >
                            ₹
                          </span>
                          <input
                            id="tyre-fitting-fee"
                            type="number"
                            inputMode="numeric"
                            min="0"
                            step="1"
                            value={fittingFee}
                            onChange={(e) => setFittingFee(e.target.value)}
                            placeholder="e.g. 100"
                            className={cn(
                              inputBaseClass,
                              "h-12 pl-8 font-semibold tabular-nums border-border",
                            )}
                          />
                        </div>
                        <p className="mt-1 text-xs text-text-muted">
                          Default ₹100 if left blank
                        </p>
                      </div>
                    </div>

                    {/* Live Savings / Price-vs-MRP Feedback */}
                    {priceExceedsMrp ? (
                      <p
                        role="alert"
                        className="mt-2.5 flex items-center gap-1.5 text-sm font-medium text-danger"
                      >
                        <AlertCircle
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0"
                        />
                        <span>
                          Selling price ({formatInr(parsedPriceNum)}) cannot
                          exceed MRP ({formatInr(parsedMrpNum)}).
                        </span>
                      </p>
                    ) : savingsInr > 0 ? (
                      <p className="mt-2.5 text-sm font-semibold text-success tabular-nums">
                        Customer saves {formatInr(savingsInr)} ({savingsPct}%
                        off)
                      </p>
                    ) : null}
                  </>
                ) : (
                  <div className="rounded-lg border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-sm text-text">
                    This tyre will display{" "}
                    <span className="font-semibold text-warning">
                      Ask Price
                    </span>{" "}
                    with a direct WhatsApp quote button in the mobile app.
                  </div>
                )}

                {/* Big In-Stock Switch (DESIGN.md §8) */}
                <div className="mt-4 flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3">
                  <div>
                    <span className="block text-sm font-semibold text-text">
                      {inStock
                        ? "In Stock — Ready at Vapi shop"
                        : "Out of Stock"}
                    </span>
                    <span className="text-xs text-text-muted">
                      {inStock
                        ? "Visible and orderable in the mobile app."
                        : "Shown dimmed; customers cannot add to bag."}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={inStock}
                    aria-label="Toggle in stock status"
                    onClick={() => setInStock((prev) => !prev)}
                    className={cn(
                      "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                      inStock ? "bg-success" : "bg-out-of-stock",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-block h-6 w-6 rounded-full bg-surface shadow-sm transition-transform",
                        inStock ? "translate-x-7" : "translate-x-1",
                      )}
                    />
                  </button>
                </div>
              </section>

              {/* SECTION 3: OFFER & POPULAR FITMENT */}
              <section
                aria-labelledby="section-offer"
                className="border-t border-border pt-5"
              >
                <h3
                  id="section-offer"
                  className="mb-3 text-xs font-bold tracking-wider text-text-muted uppercase"
                >
                  3. Offer &amp; Fitment
                </h3>

                {/* Offer Badge Chips + Input */}
                <div>
                  <label htmlFor="tyre-offer" className={labelClass}>
                    Offer Badge
                  </label>
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    {offerChips.map((chip) => {
                      const active = offerText === chip;
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setOfferText(active ? "" : chip)}
                          className={cn(
                            "rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                            active
                              ? "border-primary bg-accent-soft text-primary"
                              : "border-border bg-background text-text-muted hover:border-border-strong hover:text-text",
                          )}
                        >
                          {chip}
                        </button>
                      );
                    })}
                    {offerText && (
                      <button
                        type="button"
                        onClick={() => setOfferText("")}
                        className="rounded-full px-2 py-1 text-xs font-medium text-text-muted hover:text-text"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    id="tyre-offer"
                    type="text"
                    value={offerText}
                    onChange={(e) => setOfferText(e.target.value)}
                    placeholder="e.g. Free fitting in Vapi"
                    className={cn(inputBaseClass, "border-border")}
                  />
                </div>

                {/* Popular Fitment Tag Input */}
                <div className="mt-4">
                  <label htmlFor="tyre-fitment-input" className={labelClass}>
                    Popular Fitment
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-background p-2 focus-within:ring-2 focus-within:ring-primary">
                    {fitmentTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2.5 py-1 text-xs font-semibold text-text"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeFitmentTag(tag)}
                          aria-label={`Remove ${tag}`}
                          className="rounded text-text-muted hover:text-danger focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                        >
                          <X aria-hidden="true" className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    <input
                      id="tyre-fitment-input"
                      type="text"
                      value={fitmentInput}
                      onChange={(e) => setFitmentInput(e.target.value)}
                      onKeyDown={handleFitmentKeyDown}
                      placeholder={
                        fitmentTags.length === 0
                          ? "e.g. Type Activa and press Enter"
                          : "Add vehicle..."
                      }
                      className="min-w-[140px] flex-1 bg-transparent px-1.5 py-1 text-base text-text placeholder:text-text-muted/80 focus:outline-none"
                    />
                    {fitmentInput.trim() && (
                      <button
                        type="button"
                        onClick={() => addFitmentTag(fitmentInput)}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-background-subtle px-2 text-xs font-semibold text-text hover:bg-surface-elevated"
                      >
                        <Plus aria-hidden="true" className="h-3 w-3" />
                        Add
                      </button>
                    )}
                  </div>

                  {quickFitmentSuggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-text-muted">
                        Quick add:
                      </span>
                      {quickFitmentSuggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => addFitmentTag(suggestion)}
                          className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-text-muted transition-colors hover:border-border-strong hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          + {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* SECTION 4: MORE DETAILS (OPTIONAL, COLLAPSED) */}
              <section className="border-t border-border pt-4">
                <button
                  type="button"
                  aria-expanded={showMoreDetails}
                  onClick={() => setShowMoreDetails((prev) => !prev)}
                  className="flex w-full items-center justify-between rounded-lg py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="flex items-center gap-2">
                    {showMoreDetails ? (
                      <ChevronDown
                        aria-hidden="true"
                        className="h-4 w-4 text-text-muted"
                      />
                    ) : (
                      <ChevronRight
                        aria-hidden="true"
                        className="h-4 w-4 text-text-muted"
                      />
                    )}
                    <span className="text-sm font-semibold text-text">
                      More details (optional)
                    </span>
                    <span className="hidden text-xs text-text-muted sm:inline">
                      Warranty{mode === "create" ? ", Custom Slug ID" : ""}
                    </span>
                  </div>
                </button>

                {showMoreDetails && (
                  <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-border bg-background-subtle/40 p-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="tyre-warranty" className={labelClass}>
                        Warranty
                      </label>
                      <input
                        id="tyre-warranty"
                        type="text"
                        value={warranty}
                        onChange={(e) => setWarranty(e.target.value)}
                        placeholder="e.g. 6 Years Manufacturer"
                        className={cn(inputBaseClass, "border-border")}
                      />
                    </div>

                    {mode === "create" && (
                      <div>
                        <label htmlFor="tyre-id" className={labelClass}>
                          Custom Slug ID (auto-generated)
                        </label>
                        <input
                          id="tyre-id"
                          type="text"
                          value={id}
                          onChange={(e) => {
                            setIdTouched(true);
                            setId(e.target.value);
                          }}
                          placeholder="e.g. mrf-zapper-fg-90-90-12"
                          className={cn(
                            inputBaseClass,
                            "border-border font-mono text-sm",
                          )}
                        />
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          </div>
        </form>

        {/* Sticky Footer with 56px Primary CTA + Save & Add Another */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-5 py-3.5 sm:px-6">
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="h-12 rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-text-muted transition-colors hover:bg-surface-elevated hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {mode === "create" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => submitForm(true)}
                className="h-14 rounded-xl border border-border-strong bg-background px-5 text-sm font-semibold text-text transition-colors hover:bg-background-subtle disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {savingAction === "save_and_another"
                  ? "Saving..."
                  : "Save & add another"}
              </button>
            )}
            <button
              type="submit"
              form="tyre-form"
              disabled={isBusy}
              className="h-14 min-w-[148px] rounded-xl bg-primary px-6 text-base font-bold text-on-primary transition-colors hover:bg-primary-pressed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {savingAction === "save"
                ? "Saving..."
                : mode === "edit"
                  ? "Save Changes"
                  : `Create ${VEHICLE_TYPE_LABELS[vehicleType] ?? ""} Tyre`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
