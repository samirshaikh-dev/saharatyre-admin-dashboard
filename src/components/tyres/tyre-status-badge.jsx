export function TyreStatusBadge({ status, price }) {
  const isQuoteOnly =
    status === "published" && (price === null || price === "");

  if (isQuoteOnly) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/25 bg-warning/10 px-2.5 py-0.5 text-xs font-medium text-warning">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-warning"
        />
        Quote Only
      </span>
    );
  }

  if (status === "published") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-success"
        />
        Published
      </span>
    );
  }

  if (status === "out-of-stock") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/25 bg-danger/10 px-2.5 py-0.5 text-xs font-medium text-danger">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-danger"
        />
        Out of Stock
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background-subtle px-2.5 py-0.5 text-xs font-medium text-text-muted">
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-out-of-stock"
      />
      Draft
    </span>
  );
}
