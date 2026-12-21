"use client";

import { useEffect, useState } from "react";

const inputClass =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-text placeholder:text-text-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export function ShopConfigEditor() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState({
    name: "",
    city: "",
    whatsappDigits: "",
    phoneDigits: "",
    displayPhone: "",
    address: "",
    mapUrl: "",
    googleReviewUrl: "",
    serviceAreasCsv: "",
    defaultFittingFeeInr: "100",
    freeFittingTyreThreshold: "2",
    bagPaymentNote: "",
    hoursSummary: "",
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/shop/config", { cache: "no-store" });
        const payload = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setError(payload?.error?.message || "Failed to load shop config.");
          return;
        }
        const cfg = payload.data;
        setForm({
          name: cfg.name ?? "",
          city: cfg.city ?? "",
          whatsappDigits: cfg.whatsappDigits ?? "",
          phoneDigits: cfg.phoneDigits ?? "",
          displayPhone: cfg.displayPhone ?? "",
          address: cfg.address ?? "",
          mapUrl: cfg.mapUrl ?? "",
          googleReviewUrl: cfg.googleReviewUrl ?? "",
          serviceAreasCsv: Array.isArray(cfg.serviceAreas)
            ? cfg.serviceAreas.join(", ")
            : "",
          defaultFittingFeeInr: String(cfg.perks?.defaultFittingFeeInr ?? 100),
          freeFittingTyreThreshold:
            cfg.perks?.freeFittingTyreThreshold !== null &&
            cfg.perks?.freeFittingTyreThreshold !== undefined
              ? String(cfg.perks.freeFittingTyreThreshold)
              : "",
          bagPaymentNote: cfg.copy?.bagPaymentNote ?? "",
          hoursSummary: cfg.openingHours?.summary ?? "",
        });
      } catch {
        if (active) setError("Network error while loading shop config.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    const serviceAreas = form.serviceAreasCsv
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/shop/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          city: form.city,
          whatsappDigits: form.whatsappDigits,
          phoneDigits: form.phoneDigits,
          displayPhone: form.displayPhone,
          address: form.address,
          mapUrl: form.mapUrl,
          googleReviewUrl: form.googleReviewUrl,
          serviceAreas,
          defaultFittingFeeInr: Number(form.defaultFittingFeeInr),
          freeFittingTyreThreshold:
            form.freeFittingTyreThreshold.trim() === ""
              ? null
              : Number(form.freeFittingTyreThreshold),
          bagPaymentNote: form.bagPaymentNote,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload?.error?.message || "Failed to save shop config.");
        return;
      }
      setNotice(
        "Shop configuration saved. Mobile app will sync automatically.",
      );
    } catch {
      setError("Network error while saving shop config.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="mt-6 rounded-xl border border-border bg-surface p-6 text-sm text-text-muted">
        Loading shop configuration...
      </section>
    );
  }

  return (
    <section
      aria-label="Live shop configuration"
      className="mt-6 rounded-xl border border-border bg-surface p-6"
    >
      <div className="border-b border-border pb-4">
        <h2 className="text-base font-semibold text-text">
          Mobile App Shop Configuration
        </h2>
        <p className="mt-0.5 text-xs text-text-muted">
          Served live via{" "}
          <code className="font-mono">GET /api/shop/config</code> to the
          SaharaTyre Expo app.
        </p>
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
        {notice && (
          <output className="block rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
            {notice}
          </output>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cfg-name"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              Shop Name
            </label>
            <input
              id="cfg-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label
              htmlFor="cfg-city"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              City
            </label>
            <input
              id="cfg-city"
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="cfg-whatsapp"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              WhatsApp Digits (no +)
            </label>
            <input
              id="cfg-whatsapp"
              type="text"
              value={form.whatsappDigits}
              onChange={(e) =>
                setForm({ ...form, whatsappDigits: e.target.value })
              }
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label
              htmlFor="cfg-phone"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              Display Phone
            </label>
            <input
              id="cfg-phone"
              type="text"
              value={form.displayPhone}
              onChange={(e) =>
                setForm({ ...form, displayPhone: e.target.value })
              }
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="cfg-address"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              Shop Address
            </label>
            <input
              id="cfg-address"
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="cfg-fitting-fee"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              Default Fitting Fee (₹)
            </label>
            <input
              id="cfg-fitting-fee"
              type="number"
              min="0"
              value={form.defaultFittingFeeInr}
              onChange={(e) =>
                setForm({ ...form, defaultFittingFeeInr: e.target.value })
              }
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label
              htmlFor="cfg-free-threshold"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              Free Fitting Threshold (tyres · blank = disabled)
            </label>
            <input
              id="cfg-free-threshold"
              type="number"
              min="0"
              value={form.freeFittingTyreThreshold}
              onChange={(e) =>
                setForm({ ...form, freeFittingTyreThreshold: e.target.value })
              }
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="cfg-areas"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              Vapi Service Areas (comma-separated)
            </label>
            <input
              id="cfg-areas"
              type="text"
              value={form.serviceAreasCsv}
              onChange={(e) =>
                setForm({ ...form, serviceAreasCsv: e.target.value })
              }
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="cfg-payment-note"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              Bag Payment Note
            </label>
            <input
              id="cfg-payment-note"
              type="text"
              value={form.bagPaymentNote}
              onChange={(e) =>
                setForm({ ...form, bagPaymentNote: e.target.value })
              }
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-on-primary transition-colors hover:bg-primary-pressed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {saving ? "Saving..." : "Save Shop Config"}
          </button>
        </div>
      </form>
    </section>
  );
}
