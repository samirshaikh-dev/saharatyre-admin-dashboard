import crypto from "node:crypto";
import { formatInr } from "@/lib/utils/format";

/**
 * Authoritative server-side bag/inquiry total calculation.
 * - Respects per-tyre `includeFitting` when `totalTyres < freeFittingTyreThreshold`.
 * - Waives all fitting charges (`fittingTotal = 0`) when `freeFittingTyreThreshold > 0`
 *   and `totalTyres >= freeFittingTyreThreshold`.
 */
export function calculateInquiryTotals(resolvedItems, shopConfigRow) {
  const defaultFittingFee = shopConfigRow?.defaultFittingFeeInr ?? 100;
  const freeThreshold = shopConfigRow?.freeFittingTyreThreshold ?? 2;

  let totalTyres = 0;
  let pricedSubtotal = 0;
  let mrpTotal = 0;
  let rawFittingTotal = 0;
  let hasQuoteOnlyItems = false;

  for (const entry of resolvedItems) {
    const qty = entry.quantity;
    const tyre = entry.tyre;
    totalTyres += qty;

    if (
      !tyre ||
      tyre.price === null ||
      tyre.price === undefined ||
      tyre.price <= 0
    ) {
      hasQuoteOnlyItems = true;
    } else {
      pricedSubtotal += tyre.price * qty;
      const effectiveMrp =
        tyre.mrp && tyre.mrp > tyre.price ? tyre.mrp : tyre.price;
      mrpTotal += effectiveMrp * qty;
    }

    if (entry.includeFitting) {
      const perTyreFee =
        tyre?.fittingFee !== null && tyre?.fittingFee !== undefined
          ? tyre.fittingFee
          : defaultFittingFee;
      rawFittingTotal += perTyreFee * qty;
    }
  }

  const qualifiesForFreeFitting =
    typeof freeThreshold === "number" &&
    freeThreshold > 0 &&
    totalTyres >= freeThreshold;

  const fittingTotal = qualifiesForFreeFitting ? 0 : rawFittingTotal;
  const estimatedTotal = pricedSubtotal + fittingTotal;
  const totalSavings = Math.max(0, mrpTotal - pricedSubtotal);

  return {
    totalTyres,
    pricedSubtotal,
    mrpTotal,
    fittingTotal,
    estimatedTotal,
    totalSavings,
    hasQuoteOnlyItems,
    qualifiesForFreeFitting,
  };
}

export function generateInquiryCode(now = new Date()) {
  const year = now.getUTCFullYear();
  const suffix = crypto.randomInt(1000, 9999);
  return `ST-${year}-${suffix}`;
}

export function formatWhatsAppInquiryMessage({
  inquiryCode,
  resolvedItems,
  totals,
  freeFittingAtShop,
  customer,
}) {
  const lines = [];
  if (inquiryCode) {
    lines.push(`Ref: ${inquiryCode}`);
  }
  lines.push("Hi SaharaTyre, I'd like to order:");

  resolvedItems.forEach((entry, index) => {
    const { tyre, quantity } = entry;
    const pricePart =
      tyre.price && tyre.price > 0
        ? formatInr(tyre.price * quantity)
        : "Ask Price";
    lines.push(
      `${index + 1}. ${tyre.brand} ${tyre.model} (${tyre.size}) x${quantity} - ${pricePart}`,
    );
  });

  if (totals.estimatedTotal > 0) {
    const savingsSuffix =
      totals.totalSavings > 0
        ? ` (Save ${formatInr(totals.totalSavings)})`
        : "";
    lines.push(`Total: ${formatInr(totals.estimatedTotal)}${savingsSuffix}`);
  }

  if (totals.qualifiesForFreeFitting) {
    lines.push(`Free fitting at shop: ${freeFittingAtShop ? "Yes" : "No"}`);
  } else if (totals.fittingTotal > 0) {
    lines.push(`Shop fitting add-on: ${formatInr(totals.fittingTotal)}`);
  }

  lines.push(`Payment: ${customer.paymentMethod === "upi" ? "UPI" : "Cash"}`);

  if (customer.name) {
    lines.push(`Name: ${customer.name}`);
  }

  const fullAddress = customer.area
    ? `${customer.address}, ${customer.area}`
    : customer.address;
  lines.push(`Address: ${fullAddress}`);

  return lines.join("\n");
}
