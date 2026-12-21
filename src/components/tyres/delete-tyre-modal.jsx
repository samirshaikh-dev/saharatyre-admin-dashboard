"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { getTyreDisplayName } from "@/lib/constants/tyres";

export function DeleteTyreModal({
  tyre,
  deleting = false,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !deleting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel, deleting]);

  if (!tyre) return null;

  const displayName = getTyreDisplayName(tyre);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-tyre-title"
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <h2
            id="delete-tyre-title"
            className="text-lg font-semibold text-text"
          >
            Delete tyre listing
          </h2>
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            aria-label="Close delete confirmation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-surface-elevated hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-text-muted">
          Are you sure you want to remove{" "}
          <span className="font-medium text-text">
            {displayName} ({tyre.size})
          </span>
          ? This action cannot be undone.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="h-10 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-text-muted transition-colors hover:bg-surface-elevated hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => onConfirm(tyre.id)}
            className="h-10 rounded-lg bg-danger px-4 text-sm font-medium text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
