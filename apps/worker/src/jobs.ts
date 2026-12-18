import type { PgBoss } from 'pg-boss';

/** 6-bosqichda Telegram vazifalari shu yerga qoʻshiladi. */
export async function registerJobs(boss: PgBoss, onHeartbeat: (id: string) => void = () => {}): Promise<void> {
  await boss.work<{ id: string }>('heartbeat', { pollingIntervalSeconds: 1 }, async (jobs) => {
    for (const job of jobs) onHeartbeat(job.data.id);
  });
}
