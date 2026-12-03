export function fmtDate(s: string | null | undefined): string {
  if (!s) return '';
  const datePart = s.split(' ')[0].split('T')[0];
  const [y, m, d] = datePart.split('-');
  if (!y || !m || !d) return s;
  return `${d}/${m}/${y}`;
}

export function fmtDateTime(s: string | null | undefined): string {
  if (!s) return '';
  const [datePart, timePart] = s.split(' ');
  const [y, m, d] = (datePart ?? '').split('-');
  const [hh, mm] = (timePart ?? '').split(':');
  if (!y || !m || !d) return s;
  const time = hh && mm ? ` às ${hh}:${mm}` : '';
  return `${d}/${m}/${y}${time}`;
}

export const TITLE_MAX = 40;

export function truncate(s: string, max: number = TITLE_MAX): string {
  if (s.length <= max) return s;
  return s.slice(0, max).trimEnd() + '...';
}
