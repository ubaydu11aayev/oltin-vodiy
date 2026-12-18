import { loadEnvFile } from '../../../scripts/load-env.mjs';
import { readEnv } from '../../db/src/index';
import { setupQueues } from './queue';

loadEnvFile();
await setupQueues(readEnv(process.env, 'MIGRATE_URL'));
console.log('Navbat tayyor.');
