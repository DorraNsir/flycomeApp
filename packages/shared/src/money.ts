import { z } from 'zod';

/**
 * Amounts are whole numbers of millimes (1 DT = 1000 millimes), so sums are always exact.
 * Only the screens deal with dinars, through the two functions below.
 */
export const MILLIMES_PER_DINAR = 1000;

/** 1250500 -> "1 250,500 DT", 120000 -> "120 DT". */
export function formatMoney(millimes: number): string {
  const absolute = Math.abs(millimes);
  const dinars = String(Math.floor(absolute / MILLIMES_PER_DINAR)).replace(
    /\B(?=(\d{3})+$)/g,
    '\u00a0',
  );
  const rest = absolute % MILLIMES_PER_DINAR;
  const decimals = rest === 0 ? '' : `,${String(rest).padStart(3, '0')}`;
  return `${millimes < 0 ? '-' : ''}${dinars}${decimals}\u00a0DT`;
}

/** Reads an amount typed in dinars. Empty gives null, anything that is not an amount gives NaN. */
export function parseMoney(text: string): number | null {
  const value = text.replace(/\s/g, '').replace(',', '.');
  if (value === '') return null;
  if (!/^\d+(\.\d{0,3})?$/.test(value)) return NaN;
  return Math.round(Number(value) * MILLIMES_PER_DINAR);
}

/** An amount sent to the API: in millimes, up to 100 000 DT. */
export const amountSchema = z
  .number('Montant invalide')
  .int('Montant invalide')
  .min(0, 'Montant invalide')
  .max(100_000_000, 'Montant trop élevé');
