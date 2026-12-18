import { afterAll, describe, expect, inject, it } from 'vitest';
import { checkHealth } from '../packages/core/src/health';
import { listServices } from '../packages/core/src/services';
import { createDb, readEnv } from '../packages/db/src/index';
import { seed } from '../packages/db/src/seed';

const owner = createDb(inject('ownerUrl'));
const app = createDb(inject('appUrl'));
afterAll(async () => { await owner.$disconnect(); await app.$disconnect(); });

describe('sozlama', () => {
  it('yetishmagan oʻzgaruvchi nomini aytadi', () => {
    expect(() => readEnv({}, 'DATABASE_URL')).toThrow('DATABASE_URL');
    expect(() => readEnv({ DATABASE_URL: 'postgresql://x' }, 'MIGRATE_URL')).toThrow('MIGRATE_URL');
  });
  it('notoʻgʻri manzilni rad etadi', () => {
    expect(() => readEnv({ DATABASE_URL: 'mysql://x' }, 'DATABASE_URL')).toThrow('postgresql://');
  });
});

describe('baza', () => {
  it('seed ikki marta ishlasa ham takrorlamaydi va klinika oʻzgartirgan matnga tegmaydi', async () => {
    await seed(owner);
    await owner.service.updateMany({ where: { code: 'lor' }, data: { nameUz: 'LOR shifokori' } });
    await seed(owner);
    expect(await owner.service.count()).toBe(8);
    const lor = (await listServices(app, 'uz')).find((s) => s.code === 'lor');
    expect(lor?.name).toBe('LOR shifokori');
  });
  it('roʻyxat tartib va til boʻyicha, yopiq xizmatsiz', async () => {
    await owner.service.updateMany({ where: { code: 'uzi' }, data: { active: false } });
    const ru = await listServices(app, 'ru');
    expect(ru).toHaveLength(7);
    expect(ru[0]).toMatchObject({ code: 'terapevt', name: 'Терапевт' });
  });
  it('ilova roli jadval yarata, oʻzgartira va xizmat oʻchira olmaydi', async () => {
    await expect(app.$executeRawUnsafe('CREATE TABLE hack (id int)')).rejects.toThrow();
    await expect(app.$executeRawUnsafe('DROP TABLE service')).rejects.toThrow();
    await expect(app.service.deleteMany()).rejects.toThrow();
  });
  it('bazada baza yoʻqligi sogʻlik tekshiruvida koʻrinadi', async () => {
    expect(await checkHealth(app)).toBe(true);
    const dead = createDb('postgresql://x:x@127.0.0.1:1/clinic');
    expect(await checkHealth(dead)).toBe(false);
    await dead.$disconnect();
  });
});
