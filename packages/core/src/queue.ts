import { Client } from 'pg';
import { PgBoss, fromPrisma } from 'pg-boss';
import type { Tx } from '../../db/src/index';

/** Navbatlar roʻyxati. Vazifada faqat id boʻladi, tibbiy matn boʻlmaydi. */
export const QUEUES = ['heartbeat'] as const;
export type QueueName = (typeof QUEUES)[number];

/** Navbat sxemasini baza egasi nomidan yaratadi; ilova roliga faqat foydalanish huquqi beriladi. */
export async function setupQueues(ownerUrl: string): Promise<void> {
  const boss = new PgBoss({ connectionString: ownerUrl, supervise: false, schedule: false });
  boss.on('error', () => {});
  await boss.start();
  try {
    for (const name of QUEUES) {
      if (!(await boss.getQueue(name))) await boss.createQueue(name, { retryLimit: 5, retryBackoff: true });
    }
  } finally {
    await boss.stop({ graceful: false });
  }
  const client = new Client({ connectionString: ownerUrl });
  await client.connect();
  try {
    await client.query(`
      GRANT USAGE ON SCHEMA pgboss TO clinic_app;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA pgboss TO clinic_app;
      GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA pgboss TO clinic_app;
      GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pgboss TO clinic_app;`);
  } finally {
    await client.end();
  }
}

export function createBoss(url: string): PgBoss {
  return new PgBoss({ connectionString: url, migrate: false, createSchema: false });
}

/** Vazifani chaqiruvchining tranzaksiyasi ichida yozadi: tranzaksiya bekor boʻlsa, vazifa ham yoʻq. */
export async function enqueue(boss: PgBoss, tx: Tx, queue: QueueName, data: { id: string }): Promise<string> {
  const jobId = await boss.send(queue, data, { db: fromPrisma(tx) });
  if (!jobId) throw new Error(`Vazifa navbatga yozilmadi: ${queue}`);
  return jobId;
}
