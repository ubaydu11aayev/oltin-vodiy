import { text, type Locale } from '../../../packages/i18n/src/content';

export { formatPhone } from '../../../packages/core/src/phone';

export function todayLocal(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function buildRequest(locale: Locale, r: { name: string; phone: string; service: string; date: string; time: string }): string {
  const t = text[locale];
  return [
    t.js.hello, '',
    `${t.f.name}: ${r.name}`,
    `${t.f.phone}: ${r.phone}`,
    `${t.f.service}: ${r.service}`,
    `${t.f.date}: ${r.date.split('-').reverse().join('.')}`,
    `${t.f.time}: ${r.time}`,
  ].join('\n');
}
