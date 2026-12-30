import { MILLIMES_PER_DINAR } from '@flycome/shared';

const pad = (value: number) => String(value).padStart(2, '0');

/** "28/12/2026", in the time zone of the phone. */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** "09:05", in the time zone of the phone. */
export function formatTime(iso: string): string {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "28/12/2026 à 09:05", in the time zone of the phone. */
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} à ${formatTime(iso)}`;
}

/** Text of an amount input: 180500 -> "180,5". */
export function moneyInput(millimes: number | null): string {
  return millimes === null ? '' : String(millimes / MILLIMES_PER_DINAR).replace('.', ',');
}

/** Result of `parseMoney`, with an amount that is not valid yet counted as unknown. */
export function knownAmount(amount: number | null): number | null {
  return Number.isNaN(amount) ? null : amount;
}
