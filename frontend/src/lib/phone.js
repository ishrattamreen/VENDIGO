/**
 * Normalise a phone number to E.164. Bare Indian mobile numbers get +91.
 * @returns {{ ok: true, value: string } | { ok: false }}
 */
export function normalizePhone(input) {
  let value = String(input ?? "")
    .trim()
    .replace(/[\s()-]/g, "");

  if (/^[6-9]\d{9}$/.test(value)) value = `+91${value}`;
  else if (/^91[6-9]\d{9}$/.test(value)) value = `+${value}`;

  return /^\+[1-9]\d{7,14}$/.test(value) ? { ok: true, value } : { ok: false };
}
