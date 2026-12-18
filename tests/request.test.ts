import { expect, it } from 'vitest';
import { buildRequest, formatPhone, todayLocal } from '../apps/web/components/request';

it.each([
  ['901234567', '+998 90 123 45 67'],
  ['+998 (90) 123-45-67', '+998 90 123 45 67'],
  ['12345', null],
  ['+7 901 234 56 78', null],
  ['', null],
])('raqam %s', (raw, out) => expect(formatPhone(raw)).toBe(out));

it('sana mahalliy vaqtda', () => expect(todayLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05'));

it('soʻrov matni tanlangan tilda', () => {
  const r = { name: 'A', phone: '+998 90 123 45 67', service: 'ЛОР', date: '2030-01-05', time: 'Утром' };
  expect(buildRequest('ru', r)).toContain('Удобный день: 05.01.2030');
});
