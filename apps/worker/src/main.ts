import { loadEnvFile } from '../../../scripts/load-env.mjs';
import { createBoss } from '../../../packages/core/src/queue';
import { readEnv } from '../../../packages/db/src/index';
import { registerJobs } from './jobs';

loadEnvFile();
const boss = createBoss(readEnv(process.env, 'DATABASE_URL'));
boss.on('error', (e) => console.error('Navbat xatosi:', e.message));
await boss.start();
await registerJobs(boss);
console.log('Worker tayyor.');

const stop = async () => {
  await boss.stop({ graceful: true });
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
