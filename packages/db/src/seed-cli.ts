import { loadEnvFile } from '../../../scripts/load-env.mjs';
import { createDb, readEnv } from './index';
import { seed } from './seed';

loadEnvFile();
const db = createDb(readEnv(process.env, 'MIGRATE_URL'));
try {
  await seed(db);
  console.log('Boshlangʻich maʼlumot tayyor.');
} finally {
  await db.$disconnect();
}
