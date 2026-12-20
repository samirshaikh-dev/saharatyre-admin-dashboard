"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { DeleteTyreModal } from "@/components/tyres/delete-tyre-modal";
import { TyreFormModal } from "@/components/tyres/tyre-form-modal";
import { TyreStatusBadge } from "@/components/tyres/tyre-status-badge";
import {
  OTHER_SUBCATEGORY_FILTERS,
  TYRE_CATEGORIES,
} from "@/lib/constants/tyres";
import { cn } from "@/lib/utils/format";

export function TyreCategoryView({ category }) {
  const categoryMeta = TYRE_CATEGORIES[category] ?? TYRE_CATEGORIES.bike;

  const [tyres, setTyres] = useState([]);
  const [subFilter, setSubFilter] = useState("all");
  const [modalState, setModalState] = useState({
    open: false,
    mode: "create",
    tyre: null,
  });
  const [deletingTyre, setDeletingTyre] = useState(null);
  const [liveNotice, setLiveNotice] = useState("");

  const visibleTyres =
    categoryMeta.key === "other" && subFilter !== "all"
      ? tyres.filter((item) => item.subCategory === subFilter)
      : tyres;

  const handleSaveTyre = (savedTyre) => {
    setTyres((prev) => {
      if (modalState.mode === "edit") {
        if (savedTyre.category !== categoryMeta.key) {
          return prev.filter((item) => item.id !== savedTyre.id);
        }
        return prev.map((item) =>
          item.id === savedTyre.id ? savedTyre : item,
        );
      }

      if (savedTyre.category !== categoryMeta.key) {
        return prev;
      }
      return [savedTyre, ...prev];
    });

    setLiveNotice(
      modalState.mode === "edit"
        ? `Updated ${savedTyre.title}.`
        : `Created ${savedTyre.title}.`,
    );
    setModalState({ open: false, mode: "create", tyre: null });
  };

  const handleConfirmDelete = (id) => {
    const removed = tyres.find((item) => item.id === id);
    setTyres((prev) => prev.filter((item) => item.id !== id));
    setDeletingTyre(null);
    if (removed) {
      setLiveNotice(`Deleted ${removed.title}.`);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1160px]">
      <div className="sr-only" aria-live="polite">
        {liveNotice}
      </div>

      {/* Header: Page title on left + single minimal square + button on top right */}
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-text">
          {categoryMeta.label}
        </h1>
        <button
          type="button"
          onClick={() =>
            setModalState({ open: true, mode: "create", tyre: null })
          }
          aria-label={`Add ${categoryMeta.singular}`}
          title={`Add ${categoryMeta.singular}`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-text transition-colors hover:border-border-strong hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
        </button>
      </header>

      {/* Lightweight filter pill bar for Other Tyres only */}
      {categoryMeta.key === "other" && (
        <div
          role="tablist"
          aria-label="Filter other tyres by vehicle type"
          className="mt-5 flex flex-wrap items-center gap-2"
        >
          {OTHER_SUBCATEGORY_FILTERS.map((filter) => {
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

      {/* Clean bordered minimal table */}
      <section
        aria-label={`${categoryMeta.label} list`}
        className="mt-6 overflow-hidden rounded-xl border border-border bg-surface"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border text-xs font-medium text-text-muted">
                <th scope="col" className="px-5 py-3.5 font-medium">
                  Title
                </th>
                <th scope="col" className="px-5 py-3.5 font-medium">
                  Slug
                </th>
                <th scope="col" className="px-5 py-3.5 font-medium">
                  Status
                </th>
                <th scope="col" className="px-5 py-3.5 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {visibleTyres.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-14 text-center">
                    <p className="text-sm font-medium text-text">
                      No {categoryMeta.label.toLowerCase()} yet
                    </p>
                    <p className="mt-1 text-xs text-text-muted">
                      Click the + button in the top right to add a listing.
                    </p>
                  </td>
                </tr>
              ) : (
                visibleTyres.map((tyre) => (
                  <tr
                    key={tyre.id}
                    className="transition-colors hover:bg-surface-elevated/60"
                  >
                    <td className="max-w-[300px] px-5 py-4">
                      <span className="block truncate text-sm font-semibold text-text">
                        {tyre.title}
                      </span>
                    </td>
                    <td className="max-w-[340px] px-5 py-4">
                      <span className="block truncate text-sm text-text-muted">
                        {tyre.slug}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <TyreStatusBadge
                        status={tyre.status}
                        price={tyre.price}
                      />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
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
                          aria-label={`Edit ${tyre.title}`}
                          title="Edit"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text transition-colors hover:border-border-strong hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTyre(tyre)}
                          aria-label={`Delete ${tyre.title}`}
                          title="Delete"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text transition-colors hover:border-danger/40 hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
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
          onClose={() =>
            setModalState({ open: false, mode: "create", tyre: null })
          }
          onSave={handleSaveTyre}
        />
      )}

      {deletingTyre && (
        <DeleteTyreModal
          tyre={deletingTyre}
          onCancel={() => setDeletingTyre(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
