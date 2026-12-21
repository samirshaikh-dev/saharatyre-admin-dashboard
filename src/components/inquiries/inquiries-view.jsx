"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { INQUIRY_STATUS_LABELS, INQUIRY_STATUSES } from "@/lib/constants/tyres";
import { cn, formatInr } from "@/lib/utils/format";

export function InquiriesView() {
  const [inquiries, setInquiries] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [activeTab, setActiveTab] = useState("orders");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [inqRes, quoteRes] = await Promise.all([
        fetch("/api/inquiries", { cache: "no-store" }),
        fetch("/api/inquiries/quote", { cache: "no-store" }),
      ]);
      const inqPayload = await inqRes.json().catch(() => ({}));
      const quotePayload = await quoteRes.json().catch(() => ({}));

      if (!inqRes.ok) {
        setError(inqPayload?.error?.message || "Failed to load inquiries.");
        return;
      }

      setInquiries(Array.isArray(inqPayload.data) ? inqPayload.data : []);
      setQuotes(Array.isArray(quotePayload.data) ? quotePayload.data : []);
    } catch {
      setError("Network error while loading inquiries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (inquiryId, nextStatus) => {
    setUpdatingId(inquiryId);
    try {
      const res = await fetch(
        `/api/inquiries/${encodeURIComponent(inquiryId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload?.error?.message || "Failed to update status.");
        return;
      }
      setInquiries((prev) =>
        prev.map((item) =>
          item.id === inquiryId
            ? { ...item, status: payload.data.status }
            : item,
        ),
      );
      window.dispatchEvent(new CustomEvent("saharatyre:counts-updated"));
    } catch {
      setError("Network error while updating status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1160px]">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text">
            Inquiries &amp; Leads
          </h1>
          <p className="mt-0.5 text-xs text-text-muted">
            WhatsApp bag orders and price quote requests logged from the Expo
            app.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          aria-label="Refresh inquiries"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-text-muted transition-colors hover:border-border-strong hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <RefreshCw
            aria-hidden="true"
            className={cn("h-4 w-4", loading && "animate-spin")}
          />
        </button>
      </header>

      <div
        role="tablist"
        aria-label="Inquiry categories"
        className="mt-5 flex items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "orders"}
          onClick={() => setActiveTab("orders")}
          className={cn(
            "rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
            activeTab === "orders"
              ? "border-primary/30 bg-accent-soft text-text"
              : "border-border bg-surface text-text-muted hover:text-text",
          )}
        >
          Bag Orders ({inquiries.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "quotes"}
          onClick={() => setActiveTab("quotes")}
          className={cn(
            "rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
            activeTab === "quotes"
              ? "border-primary/30 bg-accent-soft text-text"
              : "border-border bg-surface text-text-muted hover:text-text",
          )}
        >
          Quote &amp; Size Help ({quotes.length})
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {activeTab === "orders" ? (
        <section
          aria-label="Bag order inquiries"
          className="mt-5 overflow-hidden rounded-xl border border-border bg-surface"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border text-xs font-medium text-text-muted">
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Ref Code
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Customer &amp; Area
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Items
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Total
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3.5 text-right font-medium"
                  >
                    Status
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
                      Loading inquiries...
                    </td>
                  </tr>
                ) : inquiries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-14 text-center text-sm text-text-muted"
                    >
                      No WhatsApp bag inquiries logged yet.
                    </td>
                  </tr>
                ) : (
                  inquiries.map((inq) => (
                    <tr
                      key={inq.id}
                      className="transition-colors hover:bg-surface-elevated/60"
                    >
                      <td className="whitespace-nowrap px-5 py-4">
                        <span className="font-mono text-xs font-semibold text-text">
                          {inq.inquiryCode}
                        </span>
                        <span className="mt-0.5 block text-xs text-text-muted">
                          {inq.paymentMethod.toUpperCase()}
                        </span>
                      </td>
                      <td className="max-w-[260px] px-5 py-4">
                        <p className="truncate text-sm font-medium text-text">
                          {inq.customerName || "Guest Customer"}
                          {inq.customerArea ? ` · ${inq.customerArea}` : ""}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-text-muted">
                          {inq.customerAddress}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-text">
                        {(inq.items ?? []).map((item) => (
                          <div key={item.id}>
                            {item.brandSnapshot} {item.modelSnapshot} (
                            <span className="tabular-nums">
                              {item.sizeSnapshot}
                            </span>
                            ) ×{item.quantity}
                          </div>
                        ))}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 tabular-nums">
                        <span className="text-sm font-bold text-text">
                          {formatInr(inq.estimatedTotal)}
                        </span>
                        {inq.totalSavings > 0 && (
                          <span className="block text-xs text-success">
                            Save {formatInr(inq.totalSavings)}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <select
                          aria-label={`Status for ${inq.inquiryCode}`}
                          disabled={updatingId === inq.id}
                          value={inq.status}
                          onChange={(e) =>
                            handleStatusChange(inq.id, e.target.value)
                          }
                          className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {INQUIRY_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {INQUIRY_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section
          aria-label="Quote and size help demand logs"
          className="mt-5 overflow-hidden rounded-xl border border-border bg-surface"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border text-xs font-medium text-text-muted">
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Type
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Tyre
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Source Screen
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3.5 text-right font-medium"
                  >
                    Platform
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {loading ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-14 text-center text-sm text-text-muted"
                    >
                      Loading demand logs...
                    </td>
                  </tr>
                ) : quotes.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-14 text-center text-sm text-text-muted"
                    >
                      No quote or size-help taps logged yet.
                    </td>
                  </tr>
                ) : (
                  quotes.map((qt) => (
                    <tr
                      key={qt.id}
                      className="transition-colors hover:bg-surface-elevated/60"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs font-semibold text-text">
                        {qt.type === "ask_price"
                          ? "Ask Price"
                          : "Size Help Photo"}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-text">
                        {qt.tyreBrand
                          ? `${qt.tyreBrand} ${qt.tyreModel} (${qt.tyreSize})`
                          : qt.tyreId || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-text-muted">
                        {qt.sourceScreen || "—"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs text-text-muted">
                        {qt.platform || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
