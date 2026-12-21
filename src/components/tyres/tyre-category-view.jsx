"use client";

import { Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { DeleteTyreModal } from "@/components/tyres/delete-tyre-modal";
import { TyreFormModal } from "@/components/tyres/tyre-form-modal";
import { TyreStatusBadge } from "@/components/tyres/tyre-status-badge";
import {
  CAR_SUBCATEGORY_FILTERS,
  getTyreDisplayName,
  TYRE_CATEGORIES,
} from "@/lib/constants/tyres";
import { cn, formatInr } from "@/lib/utils/format";

function getVehicleTypesParam(category, subFilter) {
  if (category === "car") {
    return subFilter === "all" ? "car,suv" : subFilter;
  }
  return category;
}

export function TyreCategoryView({ category }) {
  const categoryMeta = TYRE_CATEGORIES[category] ?? TYRE_CATEGORIES.bike;

  const [tyres, setTyres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [subFilter, setSubFilter] = useState("all");
  const [modalState, setModalState] = useState({
    open: false,
    mode: "create",
    tyre: null,
  });
  const [deletingTyre, setDeletingTyre] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [liveNotice, setLiveNotice] = useState("");

  const fetchTyres = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        vehicleType: getVehicleTypesParam(categoryMeta.key, subFilter),
        limit: "100",
      });
      if (searchQuery.trim()) {
        params.set("q", searchQuery.trim());
      }

      const res = await fetch(`/api/tyres?${params.toString()}`, {
        cache: "no-store",
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload?.error?.message || "Failed to load tyres.");
        return;
      }
      setTyres(Array.isArray(payload.data) ? payload.data : []);
    } catch {
      setError("Network error while loading tyres.");
    } finally {
      setLoading(false);
    }
  }, [categoryMeta.key, subFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(
      () => {
        fetchTyres();
      },
      searchQuery ? 250 : 0,
    );
    return () => clearTimeout(timer);
  }, [fetchTyres, searchQuery]);

  const handleSaveTyre = (savedTyre, options = {}) => {
    const { keepOpen = false } = options;
    const belongsHere =
      categoryMeta.key === "car"
        ? ["car", "suv"].includes(savedTyre.vehicleType)
        : savedTyre.vehicleType === categoryMeta.key;

    setTyres((prev) => {
      if (modalState.mode === "edit") {
        if (!belongsHere) {
          return prev.filter((item) => item.id !== savedTyre.id);
        }
        return prev.map((item) =>
          item.id === savedTyre.id ? savedTyre : item,
        );
      }

      if (!belongsHere) return prev;
      return [savedTyre, ...prev];
    });

    const displayName = getTyreDisplayName(savedTyre);
    setLiveNotice(
      modalState.mode === "edit"
        ? `Updated ${displayName}.`
        : keepOpen
          ? `Created ${displayName}. Ready to add another.`
          : `Created ${displayName}.`,
    );
    if (!keepOpen) {
      setModalState({ open: false, mode: "create", tyre: null });
    }
  };

  const handleToggleStock = async (tyre) => {
    setTogglingId(tyre.id);
    const nextInStock = !tyre.inStock;
    try {
      const res = await fetch(`/api/tyres/${encodeURIComponent(tyre.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inStock: nextInStock }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload?.error?.message || "Failed to update stock status.");
        return;
      }
      setTyres((prev) =>
        prev.map((item) => (item.id === tyre.id ? payload.data : item)),
      );
      setLiveNotice(
        `${getTyreDisplayName(tyre)} marked ${nextInStock ? "In Stock" : "Out of Stock"}.`,
      );
    } catch {
      setError("Network error while updating stock status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async (id) => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/tyres/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload?.error?.message || "Failed to delete tyre.");
        setIsDeleting(false);
        return;
      }
      const removed = tyres.find((item) => item.id === id);
      setTyres((prev) => prev.filter((item) => item.id !== id));
      setDeletingTyre(null);
      if (removed) {
        setLiveNotice(`Deleted ${getTyreDisplayName(removed)}.`);
      }
    } catch {
      setError("Network error while deleting tyre.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1160px]">
      <div className="sr-only" aria-live="polite">
        {liveNotice}
      </div>

      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text">
            {categoryMeta.label}
          </h1>
          <p className="mt-0.5 text-xs text-text-muted">
            {categoryMeta.description}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search size, brand, model..."
              aria-label={`Search ${categoryMeta.label}`}
              className="h-10 w-52 rounded-lg border border-border bg-surface pr-3 pl-9 text-sm text-text placeholder:text-text-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-64"
            />
          </div>

          <button
            type="button"
            onClick={fetchTyres}
            aria-label="Refresh tyres"
            title="Refresh"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-text-muted transition-colors hover:border-border-strong hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("h-4 w-4", loading && "animate-spin")}
            />
          </button>

          <button
            type="button"
            onClick={() =>
              setModalState({ open: true, mode: "create", tyre: null })
            }
            aria-label={`Add ${categoryMeta.singular}`}
            title={`Add ${categoryMeta.singular}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-on-primary transition-colors hover:bg-primary-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">Add Tyre</span>
          </button>
        </div>
      </header>

      {/* Lightweight filter pill bar for Car & SUV */}
      {categoryMeta.key === "car" && (
        <div
          role="tablist"
          aria-label="Filter car tyres by vehicle type"
          className="mt-5 flex flex-wrap items-center gap-2"
        >
          {CAR_SUBCATEGORY_FILTERS.map((filter) => {
            const isSelected = subFilter === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSubFilter(filter.key)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  isSelected
                    ? "border-primary/30 bg-accent-soft text-text"
                    : "border-border bg-surface text-text-muted hover:border-border-strong hover:text-text",
                )}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {/* High-contrast solid table */}
      <section
        aria-label={`${categoryMeta.label} list`}
        className="mt-6 overflow-hidden rounded-xl border border-border bg-surface"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border text-xs font-medium text-text-muted">
                <th scope="col" className="px-5 py-3.5 font-medium">
                  Tyre
                </th>
                <th scope="col" className="px-5 py-3.5 font-medium">
                  Size
                </th>
                <th scope="col" className="px-5 py-3.5 font-medium">
                  Price
                </th>
                <th scope="col" className="px-5 py-3.5 font-medium">
                  Stock
                </th>
                <th scope="col" className="px-5 py-3.5 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-14 text-center text-sm text-text-muted"
                  >
                    Loading {categoryMeta.label.toLowerCase()}...
                  </td>
                </tr>
              ) : tyres.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center">
                    <p className="text-sm font-medium text-text">
                      {searchQuery
                        ? `No tyres matching "${searchQuery}"`
                        : `No ${categoryMeta.label.toLowerCase()} yet`}
                    </p>
                    <p className="mt-1 text-xs text-text-muted">
                      {searchQuery
                        ? "Try a different size, brand, or model."
                        : "Click Add Tyre in the top right to create a listing."}
                    </p>
                  </td>
                </tr>
              ) : (
                tyres.map((tyre) => {
                  const displayName = getTyreDisplayName(tyre);
                  return (
                    <tr
                      key={tyre.id}
                      className="transition-colors hover:bg-surface-elevated/60"
                    >
                      <td className="max-w-[300px] px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {tyre.imageUrl ? (
                            // biome-ignore lint/performance/noImgElement: 1:1 admin thumbnail
                            <img
                              src={tyre.imageUrl}
                              alt={displayName}
                              className="h-10 w-10 shrink-0 rounded-md border border-border object-cover"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-background-subtle text-xs font-semibold text-text-muted"
                            >
                              {tyre.brand.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-text">
                              {displayName}
                            </span>
                            <span className="block truncate text-xs text-text-muted">
                              {tyre.tubeless ? "Tubeless" : "Tube-Type"} ·{" "}
                              {tyre.condition}
                              {tyre.popularFitment
                                ? ` · ${tyre.popularFitment}`
                                : ""}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span className="inline-flex rounded-md border border-border bg-background-subtle px-2 py-0.5 text-xs font-semibold text-text tabular-nums">
                          {tyre.size}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 tabular-nums">
                        {tyre.price ? (
                          <div>
                            <span className="text-sm font-bold text-text">
                              {formatInr(tyre.price)}
                            </span>
                            {tyre.mrp && tyre.mrp > tyre.price && (
                              <span className="ml-1.5 text-xs text-text-muted line-through">
                                {formatInr(tyre.mrp)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-warning">
                            Ask Price
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <button
                          type="button"
                          disabled={togglingId === tyre.id}
                          onClick={() => handleToggleStock(tyre)}
                          aria-label={`Toggle stock for ${displayName}`}
                          title="Click to toggle stock status"
                          className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                        >
                          <TyreStatusBadge
                            inStock={tyre.inStock}
                            price={tyre.price}
                          />
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setModalState({
                                open: true,
                                mode: "edit",
                                tyre,
                              })
                            }
                            aria-label={`Edit ${displayName}`}
                            title="Edit"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text transition-colors hover:border-border-strong hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <Pencil
                              aria-hidden="true"
                              className="h-3.5 w-3.5"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTyre(tyre)}
                            aria-label={`Delete ${displayName}`}
                            title="Delete"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text transition-colors hover:border-danger/40 hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                          >
                            <Trash2
                              aria-hidden="true"
                              className="h-3.5 w-3.5"
                            />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalState.open && (
        <TyreFormModal
          key={`${modalState.mode}-${modalState.tyre?.id ?? "new"}`}
          mode={modalState.mode}
          defaultCategory={categoryMeta.key}
          initialTyre={modalState.tyre}
          existingBrands={[
            ...new Set(tyres.map((t) => t.brand).filter(Boolean)),
          ]}
          existingModels={[
            ...new Set(tyres.map((t) => t.model).filter(Boolean)),
          ]}
          existingBrands={[...new Set(tyres.map((t) => t.brand).filter(Boolean))]}
          existingModels={[...new Set(tyres.map((t) => t.model).filter(Boolean))]}
          onClose={() =>
            setModalState({ open: false, mode: "create", tyre: null })
          }
          onSave={handleSaveTyre}
        />
      )}

      {deletingTyre && (
        <DeleteTyreModal
          tyre={deletingTyre}
          deleting={isDeleting}
          onCancel={() => setDeletingTyre(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
