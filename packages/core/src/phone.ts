/** Oʻzbekiston raqamini +998 XX XXX XX XX koʻrinishiga keltiradi, notoʻgʻri boʻlsa null. */
export function formatPhone(raw: string): string | null {
  let d = raw.replace(/\D/g, '');
  if (d.length === 9) d = `998${d}`;
  if (!/^998\d{9}$/.test(d)) return null;
  return `+998 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
}
