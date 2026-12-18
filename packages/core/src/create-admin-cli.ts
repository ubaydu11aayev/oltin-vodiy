import { loadEnvFile } from '../../../scripts/load-env.mjs';
import { createBox } from '../../db/src/crypto';
import { createDb, readEnv } from '../../db/src/index';
import { createFirstAdmin } from './auth';
import { tempPassword } from './secrets';

loadEnvFile();
const ctx = { db: createDb(readEnv(process.env, 'DATABASE_URL')), box: createBox(process.env.DATA_KEY) };
try {
  const password = tempPassword();
  await createFirstAdmin(ctx, 'admin', password);
  console.log(`Login: admin\nVaqtinchalik parol: ${password}\nBirinchi kirishda 2FA ulanadi va parol almashtiriladi.`);
} finally {
  await ctx.db.$disconnect();
}
