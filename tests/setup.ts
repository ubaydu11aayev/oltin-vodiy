import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TestProject } from 'vitest/node';
import { setupQueues } from '../packages/core/src/queue';
import { startPg } from '../scripts/pg-lib.mjs';

declare module 'vitest' {
  export interface ProvidedContext { ownerUrl: string; appUrl: string }
}

const freePort = () => new Promise<number>((ok) => {
  const s = createServer().listen(0, '127.0.0.1', () => {
    const { port } = s.address() as { port: number };
    s.close(() => ok(port));
  });
});

/** Har test ishga tushganda toza, haqiqiy PostgreSQL. */
export default async function setup(project: TestProject) {
  const dir = mkdtempSync(join(tmpdir(), 'clinic-pg-'));
  const port = await freePort();
  const pg = await startPg({ dir: join(dir, 'data'), port, ownerPassword: 'test_owner', appPassword: 'test_app' });
  const ownerUrl = `postgresql://clinic_owner:test_owner@127.0.0.1:${port}/clinic`;
  const appUrl = `postgresql://clinic_app:test_app@127.0.0.1:${port}/clinic`;
  const stop = async () => {
    await pg.stop();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  };
  try {
    const prisma = createRequire(import.meta.url).resolve('prisma/build/index.js');
    execFileSync(process.execPath, [prisma, 'migrate', 'deploy', '--config', 'packages/db/prisma.config.ts'], { env: { ...process.env, MIGRATE_URL: ownerUrl }, stdio: 'pipe' });
    await setupQueues(ownerUrl);
  } catch (e) {
    await stop();
    throw e;
  }
  project.provide('ownerUrl', ownerUrl);
  project.provide('appUrl', appUrl);
  return stop;
}
