import { argon2, createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const argon = promisify(argon2);
const M = 19456, P = 2;
const derive = (password: string, salt: Buffer) =>
  argon('argon2id', { message: password, nonce: salt, parallelism: 1, tagLength: 32, memory: M, passes: P });

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `argon2id.${salt.toString('base64url')}.${Buffer.from(await derive(password, salt)).toString('base64url')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, salt = '', hash = ''] = stored.split('.');
  const want = Buffer.from(hash, 'base64url');
  const got = Buffer.from(await derive(password, Buffer.from(salt, 'base64url')));
  return got.length === want.length && timingSafeEqual(got, want);
}

export const newToken = () => randomBytes(32).toString('base64url');
export const hashToken = (token: string) => createHash('sha256').update(token).digest('base64url');

/** Oʻqishda adashtiradigan belgilarsiz vaqtinchalik parol. */
export function tempPassword(): string {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 14 }, () => abc[randomInt(abc.length)]).join('');
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function newTotpSecret(): string {
  return Array.from(randomBytes(32), (b) => B32[b & 31]).join('');
}
function fromBase32(text: string): Buffer {
  let bits = 0, acc = 0;
  const out: number[] = [];
  for (const ch of text) {
    acc = (acc << 5) | B32.indexOf(ch);
    bits += 5;
    if (bits >= 8) { bits -= 8; out.push((acc >> bits) & 255); acc &= (1 << bits) - 1; }
  }
  return Buffer.from(out);
}
export function totpAt(secret: string, step: number): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', fromBase32(secret)).update(msg).digest();
  const o = h[19]! & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
/** Mos kelgan qadamni qaytaradi (±30 soniya), boʻlmasa null. Ishlatilgan qadam qayta oʻtmaydi. */
export function checkTotp(secret: string, code: string, lastStep: number, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const step = Math.floor(now / 30_000);
  for (const s of [step - 1, step, step + 1]) {
    if (s > lastStep && timingSafeEqual(Buffer.from(totpAt(secret, s)), Buffer.from(code))) return s;
  }
  return null;
}
