export function TyreStatusBadge({ inStock, status, price }) {
  const effectiveOutOfStock = inStock === false || status === "out-of-stock";
  const isQuoteOnly =
    !effectiveOutOfStock &&
    (price === null || price === undefined || price === "" || price === 0);

  if (effectiveOutOfStock) {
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

  if (isQuoteOnly) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/25 bg-warning/10 px-2.5 py-0.5 text-xs font-medium text-warning">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-warning"
        />
        Ask Price
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-success"
      />
      In Stock
    </span>
  );
}
