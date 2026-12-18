// .env dagi yetishmagan qiymatlarni qoʻshadi. Bor qiymatlarga tegmaydi.
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { rootDir } from './load-env.mjs';

const file = `${rootDir}.env`;
const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
const have = parseEnv(text);
const port = have.PG_PORT || '54329';
const owner = have.PG_OWNER_PASSWORD || randomBytes(18).toString('hex');
const app = have.PG_APP_PASSWORD || randomBytes(18).toString('hex');
const want = {
  PG_PORT: port,
  PG_OWNER_PASSWORD: owner,
  PG_APP_PASSWORD: app,
  DATABASE_URL: `postgresql://clinic_app:${app}@127.0.0.1:${port}/clinic`,
  MIGRATE_URL: `postgresql://clinic_owner:${owner}@127.0.0.1:${port}/clinic`,
  DATA_KEY: randomBytes(32).toString('base64'),
};
const add = Object.entries(want).filter(([k]) => !have[k]);
if (add.length) appendFileSync(file, `${text && !text.endsWith('\n') ? '\n' : ''}${add.map(([k, v]) => `${k}=${v}`).join('\n')}\n`, { mode: 0o600 });
console.log(add.length ? `.env ga qoʻshildi: ${add.map(([k]) => k).join(', ')}` : '.env toʻliq.');
