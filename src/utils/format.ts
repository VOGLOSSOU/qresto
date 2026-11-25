/**
 * Formats an integer/decimal amount in FCFA using a regular space as the thousands separator.
 * Example: 3500 -> "3 500 FCFA"
 */
export function formatFcfa(amount: number): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${grouped} FCFA`;
}

/**
 * Formats an ISO timestamp string as local HH:MM.
 */
export function formatTime(isoDate: string): string {
  const date = new Date(isoDate);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Formats an ISO timestamp string as local DD/MM/YYYY.
 */
export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Formats elapsed time since an ISO timestamp for kitchen/live displays.
 * Examples: "À l'instant", "il y a 4 min", "il y a 1 h 05 min".
 */
export function formatElapsedTime(isoDate: string, nowMs: number = Date.now()): string {
  const createdMs = new Date(isoDate).getTime();
  if (!Number.isFinite(createdMs)) return "À l'instant";
  const diffMinutes = Math.floor(Math.max(0, nowMs - createdMs) / 60_000);
  if (diffMinutes < 1) return "À l'instant";
  if (diffMinutes < 60) return `il y a ${diffMinutes} min`;
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  if (minutes === 0) return `il y a ${hours} h`;
  return `il y a ${hours} h ${String(minutes).padStart(2, '0')} min`;
}
