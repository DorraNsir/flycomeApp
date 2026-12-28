const pad = (value: number) => String(value).padStart(2, '0');

/** "28/12/2026 à 09:05", in the time zone of the phone. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  const day = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  return `${day} à ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
