const pad = (n: number) => String(n).padStart(2, '0');

/** Fecha local del servidor como AAAA-MM-DD (`toISOString` daría la fecha UTC). */
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
