/**
 * Normalizes an environment variable value so it works consistently whether
 * configured with surrounding double/single quotes (`"value"` / `'value'`)
 * or without quotes (`value`).
 *
 * Returns `undefined` when the variable is unset or empty after unwrapping.
 */
export function normalizeEnvValue(raw) {
  if (typeof raw !== "string") return undefined;

  let value = raw.trim();
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1);
  }

  return value.trim().length > 0 ? value : undefined;
}

/**
 * Reads and normalizes a server environment variable from `process.env`.
 */
export function getEnv(name, fallback = undefined) {
  const value = normalizeEnvValue(process.env[name]);
  return value !== undefined ? value : fallback;
}
