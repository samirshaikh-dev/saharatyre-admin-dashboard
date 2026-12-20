"use client";

import { ImagePlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { generateTyreSlug } from "@/lib/constants/tyres";

const CATEGORY_OPTIONS = [
  { value: "bike", label: "Bike Tyres" },
  { value: "scooty", label: "Scooty Tyres" },
  { value: "other", label: "Other Tyres" },
];

const OTHER_SUBCATEGORY_OPTIONS = [
  { value: "car", label: "Car" },
  { value: "suv", label: "SUV" },
  { value: "commercial", label: "Commercial / Truck" },
  { value: "remould", label: "Remould" },
];

const CONDITION_OPTIONS = [
  { value: "new", label: "New" },
  { value: "used", label: "Used" },
  { value: "remould", label: "Remould" },
];

const HUB_OPTIONS = [
  { value: "both", label: "Both Hubs (Char Rasta & J-Type)" },
  { value: "char-rasta", label: "Hub 1 — Char Rasta, Phase 1 GIDC" },
  { value: "j-type", label: "Hub 2 — J-Type Road" },
];

const STATUS_OPTIONS = [
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
  { value: "out-of-stock", label: "Out of Stock" },
];

const inputClass =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-text placeholder:text-text-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export function TyreFormModal({
  mode,
  defaultCategory,
  initialTyre,
  onClose,
  onSave,
}) {
  const [title, setTitle] = useState(initialTyre?.title ?? "");
  const [size, setSize] = useState(initialTyre?.size ?? "");
  const [slug, setSlug] = useState(initialTyre?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialTyre?.slug));
  const [category, setCategory] = useState(
    initialTyre?.category ?? defaultCategory ?? "bike",
  );
  const [subCategory, setSubCategory] = useState(
    initialTyre?.subCategory ?? "car",
  );
  const [condition, setCondition] = useState(initialTyre?.condition ?? "new");
  const [hub, setHub] = useState(initialTyre?.hub ?? "both");
  const [price, setPrice] = useState(
    initialTyre?.price !== null && initialTyre?.price !== undefined
      ? String(initialTyre.price)
      : "",
  );
  const [status, setStatus] = useState(initialTyre?.status ?? "published");
  const [imageUrl, setImageUrl] = useState(initialTyre?.imageUrl ?? "");
  const [previewUrl, setPreviewUrl] = useState(initialTyre?.imageUrl ?? "");
  const [error, setError] = useState("");

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleTitleChange = (value) => {
    setTitle(value);
    if (!slugTouched) {
      setSlug(generateTyreSlug(value, size));
    }
  };

  const handleSizeChange = (value) => {
    setSize(value);
    if (!slugTouched) {
      setSlug(generateTyreSlug(title, value));
    }
  };

  const handleFileChange = (event) => {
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
    setImageUrl(localUrl);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedSize = size.trim();
    const trimmedSlug = (slug || generateTyreSlug(trimmedTitle, trimmedSize))
      .trim()
      .toLowerCase();

    if (!trimmedTitle) {
      setError("Title is required.");
      return;
    }
    if (!trimmedSize) {
      setError("Tyre size is required (e.g., 90/90-12 or 100/90-17).");
      return;
    }
    if (!trimmedSlug) {
      setError("Slug is required.");
      return;
    }

    const parsedPrice = price.trim() === "" ? null : Number(price);
    if (
      parsedPrice !== null &&
      (!Number.isFinite(parsedPrice) || parsedPrice <= 0)
    ) {
      setError(
        "Price must be a positive INR amount or left empty for Quote Only.",
      );
      return;
    }

    onSave({
      id: initialTyre?.id ?? `tyre-${Date.now()}`,
      title: trimmedTitle,
      slug: trimmedSlug,
      category,
      subCategory: category === "other" ? subCategory : null,
      size: trimmedSize,
      condition,
      hub,
      price: parsedPrice === null ? null : Math.round(parsedPrice),
      imageUrl: imageUrl.trim(),
      status,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tyre-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <h2 id="tyre-modal-title" className="text-lg font-semibold text-text">
            {mode === "edit" ? "Edit Tyre" : "Add Tyre"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-surface-elevated hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="tyre-title"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Title
              </label>
              <input
                id="tyre-title"
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. MRF Zapper FG"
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
                value={size}
                onChange={(e) => handleSizeChange(e.target.value)}
                placeholder="e.g. 90/90-12 or 100/90-17"
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-category"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Category
              </label>
              <select
                id="tyre-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="tyre-slug"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Slug{" "}
                <span className="font-normal text-text-muted/75">
                  (auto-generated from title + size)
                </span>
              </label>
              <input
                id="tyre-slug"
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="mrf-zapper-fg-90-90-12"
                className={`${inputClass} font-mono text-xs`}
              />
            </div>

            {category === "other" && (
              <div>
                <label
                  htmlFor="tyre-subcategory"
                  className="mb-1.5 block text-xs font-medium text-text-muted"
                >
                  Vehicle Type
                </label>
                <select
                  id="tyre-subcategory"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className={inputClass}
                >
                  {OTHER_SUBCATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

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
                {CONDITION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tyre-price"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Price (INR ₹){" "}
                <span className="font-normal text-text-muted/75">
                  — blank for Quote Only
                </span>
              </label>
              <input
                id="tyre-price"
                type="number"
                min="0"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Ask Price"
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div>
              <label
                htmlFor="tyre-status"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Status
              </label>
              <select
                id="tyre-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={inputClass}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="tyre-hub"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Vapi Hub Availability
              </label>
              <select
                id="tyre-hub"
                value={hub}
                onChange={(e) => setHub(e.target.value)}
                className={inputClass}
              >
                {HUB_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="tyre-image-file"
                className="mb-1.5 block text-xs font-medium text-text-muted"
              >
                Tyre Image (1:1 preview · JPEG/PNG/WebP, max 5 MB)
              </label>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background-subtle">
                  {previewUrl ? (
                    // biome-ignore lint/performance/noImgElement: local blob preview before upload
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
                </div>
                <div className="flex-1 space-y-2">
                  <input
                    id="tyre-image-file"
                    type="file"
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
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-text-muted transition-colors hover:bg-surface-elevated hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary transition-colors hover:bg-primary-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {mode === "edit" ? "Save Changes" : "Create Tyre"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
