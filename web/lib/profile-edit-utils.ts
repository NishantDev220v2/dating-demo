/** Convert API/ISO dob to `<input type="date">` value (YYYY-MM-DD). */
export function dobToInputValue(dob?: string): string {
  if (!dob) return "";
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return "";
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Mobile sends dob as MM-DD-YYYY in multipart update. */
export function dobInputToApiFormat(isoDate: string): string {
  const [yyyy, mm, dd] = isoDate.split("-");
  if (!yyyy || !mm || !dd) return isoDate;
  return `${mm}-${dd}-${yyyy}`;
}
