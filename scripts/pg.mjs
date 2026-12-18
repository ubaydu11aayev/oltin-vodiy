// Lokal PostgreSQL ni ishga tushiradi (Ctrl+C toʻxtatadi). Maʼlumot: .data/pg
import { loadEnvFile, rootDir } from './load-env.mjs';
import { startPg } from './pg-lib.mjs';

loadEnvFile();
const { PG_PORT, PG_OWNER_PASSWORD, PG_APP_PASSWORD } = process.env;
if (!PG_PORT || !PG_OWNER_PASSWORD || !PG_APP_PASSWORD) {
  console.error('.env toʻliq emas. Avval: node scripts/setup-env.mjs');
  process.exit(1);
}
const pg = await startPg({ dir: `${rootDir}.data/pg`, port: Number(PG_PORT), ownerPassword: PG_OWNER_PASSWORD, appPassword: PG_APP_PASSWORD });
console.log(`PostgreSQL tayyor: 127.0.0.1:${PG_PORT}`);
process.send?.('ready');
const stop = async () => { await pg.stop(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
process.on('message', (m) => { if (m === 'stop') stop(); });
