import { afterAll, beforeAll, expect, inject, it } from 'vitest';
import { registerJobs } from '../apps/worker/src/jobs';
import { createBoss, enqueue } from '../packages/core/src/queue';
import { createDb } from '../packages/db/src/index';

const db = createDb(inject('appUrl'));
const boss = createBoss(inject('appUrl'));
const errors: Error[] = [];
boss.on('error', (e) => errors.push(e as Error));
beforeAll(async () => { await boss.start(); });
afterAll(async () => { await boss.stop({ graceful: false }); await db.$disconnect(); });

it('tranzaksiya saqlansa, vazifa ham bor', async () => {
  const id = await db.$transaction((tx) => enqueue(boss, tx, 'heartbeat', { id: 'saqlandi' }));
  expect((await boss.findJobs('heartbeat', { id }))[0]?.data).toEqual({ id: 'saqlandi' });
});

it('tranzaksiya bekor boʻlsa, vazifa ham qolmaydi', async () => {
  let id = '';
  await expect(db.$transaction(async (tx) => {
    id = await enqueue(boss, tx, 'heartbeat', { id: 'bekor' });
    throw new Error('toʻlov saqlanmadi');
  })).rejects.toThrow('toʻlov saqlanmadi');
  expect(id).not.toBe('');
  expect(await boss.findJobs('heartbeat', { id })).toEqual([]);
});

it('worker ilova roli bilan vazifani bajaradi', async () => {
  const seen: string[] = [];
  await registerJobs(boss, (id) => seen.push(id));
  await expect.poll(() => seen, { timeout: 15_000 }).toContain('saqlandi');
  expect(seen).not.toContain('bekor');
  expect(errors).toEqual([]);
});
