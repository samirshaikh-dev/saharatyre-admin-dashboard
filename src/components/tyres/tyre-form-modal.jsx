"use client";

import { ImagePlus, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  generateTyreSlug,
  TYRE_CONDITION_LABELS,
  TYRE_CONDITIONS,
  TYRE_POSITION_LABELS,
  TYRE_POSITIONS,
  VEHICLE_TYPE_LABELS,
  VEHICLE_TYPES,
} from "@/lib/constants/tyres";

const inputClass =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-text placeholder:text-text-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export function TyreFormModal({
  mode,
  defaultCategory,
  initialTyre,
  onClose,
  onSave,
}) {
  const defaultVehicleType =
    initialTyre?.vehicleType ??
    (defaultCategory === "other" ? "car" : (defaultCategory ?? "bike"));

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
  const [offerText, setOfferText] = useState(initialTyre?.offerText ?? "");
  const [fittingFee, setFittingFee] = useState(
    initialTyre?.fittingFee !== null && initialTyre?.fittingFee !== undefined
      ? String(initialTyre.fittingFee)
      : "",
  );
  const [popularFitment, setPopularFitment] = useState(
    initialTyre?.popularFitment ?? "",
  );
  const [inStock, setInStock] = useState(initialTyre?.inStock ?? true);
  const [imageUrl, setImageUrl] = useState(initialTyre?.imageUrl ?? "");
  const [previewUrl, setPreviewUrl] = useState(initialTyre?.imageUrl ?? "");

  // Embedded specs
  const [dotCode, setDotCode] = useState(initialTyre?.specs?.dotCode ?? "");
  const [cpkmEstimate, setCpkmEstimate] = useState(
    initialTyre?.specs?.cpkmEstimate ?? "",
  );
  const [loadSpeedIndex, setLoadSpeedIndex] = useState(
    initialTyre?.specs?.loadSpeedIndex ?? "",
  );
  const [warranty, setWarranty] = useState(initialTyre?.specs?.warranty ?? "");
  const [rimDiameterInch, setRimDiameterInch] = useState(
    initialTyre?.specs?.rimDiameterInch !== null &&
      initialTyre?.specs?.rimDiameterInch !== undefined
      ? String(initialTyre.specs.rimDiameterInch)
      : "",
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving && !uploading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving, uploading]);

  const updateAutoSlug = (nextBrand, nextModel, nextSize) => {
    if (!idTouched && mode === "create") {
      setId(generateTyreSlug(nextBrand, nextModel, nextSize));
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPEG, PNG, or WebP images are supported.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      return;
    }

    setError("");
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
        setError(payload?.error?.message || "Image upload failed.");
        setPreviewUrl(imageUrl);
        return;
      }
      setImageUrl(payload.data.imageUrl);
      setPreviewUrl(payload.data.imageUrl);
    } catch {
      setError("Network error while uploading image.");
      setPreviewUrl(imageUrl);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const trimmedBrand = brand.trim();
    const trimmedModel = model.trim();
    const trimmedSize = size.trim();
    const trimmedId = (
      id || generateTyreSlug(trimmedBrand, trimmedModel, trimmedSize)
    )
      .trim()
      .toLowerCase();

    if (!trimmedBrand || !trimmedModel) {
      setError("Brand and model are required.");
      return;
    }
    if (!trimmedSize) {
      setError("Tyre size is required (e.g., 90/90-12 or 100/90-17).");
      return;
    }
    if (mode === "create" && !trimmedId) {
      setError("Slug ID is required.");
      return;
    }

    const specsPayload = {
      dotCode: dotCode.trim() || null,
      cpkmEstimate: cpkmEstimate.trim() || null,
      loadSpeedIndex: loadSpeedIndex.trim() || null,
      warranty: warranty.trim() || null,
      rimDiameterInch: rimDiameterInch.trim() ? Number(rimDiameterInch) : null,
    };
    const hasSpecs = Object.values(specsPayload).some((v) => v !== null);

    const payload = {
      ...(mode === "create" ? { id: trimmedId } : {}),
      brand: trimmedBrand,
      model: trimmedModel,
      size: trimmedSize,
      vehicleType,
      position,
      tubeless,
      condition,
      price: price.trim() === "" ? null : Math.round(Number(price)),
      mrp: mrp.trim() === "" ? null : Math.round(Number(mrp)),
      offerText: offerText.trim() || null,
      fittingFee:
        fittingFee.trim() === "" ? null : Math.round(Number(fittingFee)),
      popularFitment: popularFitment.trim() || null,
      inStock,
      imageUrl: imageUrl.trim() || null,
      specs: hasSpecs ? specsPayload : null,
    };

    setSaving(true);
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
        setError(result?.error?.message || "Failed to save tyre listing.");
        setSaving(false);
        return;
      }

      onSave(result.data);
    } catch {
      setError("Network error while saving tyre listing.");
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tyre-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <h2 id="tyre-modal-title" className="text-lg font-semibold text-text">
            {mode === "edit" ? "Edit Tyre" : "Add Tyre"}
          </h2>
          <button
            type="button"
            disabled={saving || uploading}
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-surface-elevated hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger"
            >
              {error}
            </div>
          )}

          {/* Core Identity */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tyre-brand"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Brand
              </label>
              <input
                id="tyre-brand"
                type="text"
                required
                value={brand}
                onChange={(e) => {
                  setBrand(e.target.value);
                  updateAutoSlug(e.target.value, model, size);
                }}
                placeholder="e.g. MRF"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-model"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Model
              </label>
              <input
                id="tyre-model"
                type="text"
                required
                value={model}
                onChange={(e) => {
                  setModel(e.target.value);
                  updateAutoSlug(brand, e.target.value, size);
                }}
                placeholder="e.g. Nylogrip Zapper-FG"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-size"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Size
              </label>
              <input
                id="tyre-size"
                type="text"
                required
                value={size}
                onChange={(e) => {
                  setSize(e.target.value);
                  updateAutoSlug(brand, model, e.target.value);
                }}
                placeholder="e.g. 90/90-12 or 100/90-17"
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-id"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Slug ID
              </label>
              <input
                id="tyre-id"
                type="text"
                disabled={mode === "edit"}
                value={id}
                onChange={(e) => {
                  setIdTouched(true);
                  setId(e.target.value);
                }}
                placeholder="mrf-zapper-fg-90-90-12"
                className={`${inputClass} font-mono text-xs disabled:opacity-60`}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-vehicle-type"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Vehicle Type
              </label>
              <select
                id="tyre-vehicle-type"
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className={inputClass}
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {VEHICLE_TYPE_LABELS[vt]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tyre-position"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Position
              </label>
              <select
                id="tyre-position"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className={inputClass}
              >
                {TYRE_POSITIONS.map((pos) => (
                  <option key={pos} value={pos}>
                    {TYRE_POSITION_LABELS[pos]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tyre-condition"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Condition
              </label>
              <select
                id="tyre-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className={inputClass}
              >
                {TYRE_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {TYRE_CONDITION_LABELS[cond]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-5 pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text">
                <input
                  type="checkbox"
                  checked={tubeless}
                  onChange={(e) => setTubeless(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-primary"
                />
                Tubeless
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => setInStock(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-success"
                />
                In Stock
              </label>
            </div>
          </div>

          {/* Pricing & Fitment */}
          <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="tyre-price"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Price (₹) — blank = Ask Price
              </label>
              <input
                id="tyre-price"
                type="number"
                min="1"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="1380"
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-mrp"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                MRP (₹)
              </label>
              <input
                id="tyre-mrp"
                type="number"
                min="1"
                step="1"
                value={mrp}
                onChange={(e) => setMrp(e.target.value)}
                placeholder="1550"
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-fitting-fee"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Fitting Fee (₹)
              </label>
              <input
                id="tyre-fitting-fee"
                type="number"
                min="0"
                step="1"
                value={fittingFee}
                onChange={(e) => setFittingFee(e.target.value)}
                placeholder="Default (100)"
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="tyre-fitment"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Popular Fitment
              </label>
              <input
                id="tyre-fitment"
                type="text"
                value={popularFitment}
                onChange={(e) => setPopularFitment(e.target.value)}
                placeholder="Activa · Jupiter · Access 125"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-offer"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Offer Badge
              </label>
              <input
                id="tyre-offer"
                type="text"
                value={offerText}
                onChange={(e) => setOfferText(e.target.value)}
                placeholder="Free fitting in Vapi"
                className={inputClass}
              />
            </div>
          </div>

          {/* Technical Specs */}
          <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="tyre-dot"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                DOT Batch Code
              </label>
              <input
                id="tyre-dot"
                type="text"
                value={dotCode}
                onChange={(e) => setDotCode(e.target.value)}
                placeholder="DOT 4225"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-load-speed"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Load / Speed Index
              </label>
              <input
                id="tyre-load-speed"
                type="text"
                value={loadSpeedIndex}
                onChange={(e) => setLoadSpeedIndex(e.target.value)}
                placeholder="54J"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-rim"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Rim Diameter (in)
              </label>
              <input
                id="tyre-rim"
                type="number"
                min="8"
                max="30"
                step="1"
                value={rimDiameterInch}
                onChange={(e) => setRimDiameterInch(e.target.value)}
                placeholder="12"
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="tyre-cpkm"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                CPKM / Grip Estimate
              </label>
              <input
                id="tyre-cpkm"
                type="text"
                value={cpkmEstimate}
                onChange={(e) => setCpkmEstimate(e.target.value)}
                placeholder="₹0.05 / km (~28,000 km)"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-warranty"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Warranty
              </label>
              <input
                id="tyre-warranty"
                type="text"
                value={warranty}
                onChange={(e) => setWarranty(e.target.value)}
                placeholder="6 Years Manufacturer"
                className={inputClass}
              />
            </div>
          </div>

          {/* Image Upload */}
          <div className="border-t border-border pt-4">
            <label
              htmlFor="tyre-image-file"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              Tyre Photo (1:1 preview · JPEG/PNG/WebP, max 5 MB)
            </label>
            <div className="flex items-center gap-4">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background-subtle">
                {previewUrl ? (
                  // biome-ignore lint/performance/noImgElement: 1:1 admin crop preview
                  <img
                    src={previewUrl}
                    alt="Tyre preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus
                    aria-hidden="true"
                    className="h-5 w-5 text-text-muted"
                  />
                )}
                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/70">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input
                  id="tyre-image-file"
                  type="file"
                  disabled={uploading}
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="block w-full text-xs text-text-muted file:mr-3 file:rounded-md file:border file:border-border file:bg-background-subtle file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-text hover:file:bg-surface-elevated"
                />
                <input
                  type="url"
                  aria-label="Or paste Cloudinary image URL"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setPreviewUrl(e.target.value);
                  }}
                  placeholder="Or paste image URL (https://res.cloudinary.com/...)"
                  className="h-8 w-full rounded-md border border-border bg-background px-2.5 text-xs text-text placeholder:text-text-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              disabled={saving || uploading}
              onClick={onClose}
              className="h-10 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-text-muted transition-colors hover:bg-surface-elevated hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary transition-colors hover:bg-primary-pressed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {saving
                ? "Saving..."
                : mode === "edit"
                  ? "Save Changes"
                  : "Create Tyre"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
