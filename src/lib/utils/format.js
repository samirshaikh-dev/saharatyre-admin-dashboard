const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatInr(amount) {
  return inrFormatter.format(amount);
}

export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}
