import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { loadEnvFile, rootDir } from '../../../scripts/load-env.mjs';
import { createBox } from '../../db/src/crypto';
import { createDb, readEnv, type Role } from '../../db/src/index';
import type { Actor, Ctx } from './actor';
import { referPatient, signEncounter, startEncounter, EMPTY_NOTE } from './clinical';
import { createPatient, queueToDoctor } from './registry';
import { hashPassword, tempPassword } from './secrets';

// Faqat lokal namoyish. Hamma ism va yozuv oʻylab topilgan.
loadEnvFile();
if (process.env.NODE_ENV === 'production') throw new Error('Demo productionda ishlamaydi.');
const ctx: Ctx = { db: createDb(readEnv(process.env, 'DATABASE_URL')), box: createBox(process.env.DATA_KEY) };
const file = `${rootDir}.data/demo.txt`;
try {
  if (await ctx.db.user.count()) {
    console.log('Xodimlar bor, demo qoʻshilmadi.');
  } else {
    const branch = await ctx.db.branch.findFirstOrThrow();
    const service = async (code: string) => (await ctx.db.service.findFirstOrThrow({ where: { code } })).id;
    const password = tempPassword();
    const passwordHash = await hashPassword(password);
    const add = async (login: string, name: string, role: Role, serviceId?: string): Promise<Actor> => {
      const u = await ctx.db.user.create({ data: { branchId: branch.id, login, name, role, serviceId, passwordHash, mustChange: false } });
      return { id: u.id, name, role, branchId: branch.id };
    };
    mkdirSync(`${rootDir}.data`, { recursive: true });
    writeFileSync(file, `Demo loginlar: admin, registratura, terapevt, kardiolog\nHammasining paroli: ${password}\n`, { mode: 0o600 });
    await add('admin', 'Demo Admin', 'ADMIN');
    const reg = await add('registratura', 'Demo Registratura', 'REGISTRATURA');
    const ter = await add('terapevt', 'Demo Terapevt', 'DOCTOR', await service('terapevt'));
    const kar = await add('kardiolog', 'Demo Kardiolog', 'DOCTOR', await service('kardiolog'));
    const people = [['Namuna Bemor Birinchi', '1980-04-12', 'F', '900000001'], ['Namuna Bemor Ikkinchi', '1995-09-03', 'M', '900000002'], ['Namuna Bemor Uchinchi', '2016-01-20', 'F', '900000003']] as const;
    const queued = [];
    for (const [fullName, birthDate, sex, phone] of people) {
      const p = await createPatient(ctx, reg, { fullName, birthDate, sex, phone });
      queued.push((await queueToDoctor(ctx, reg, p.id, ter.id)).encounterId);
    }
    const first = queued[0]!;
    await startEncounter(ctx, ter, first);
    await referPatient(ctx, ter, first, kar.id, 'Demo: bosim koʻtarilishi, kardiolog koʻrigi kerak.');
    await signEncounter(ctx, ter, first, {
      ...EMPTY_NOTE, complaint: 'Demo: bosh ogʻrigʻi.', exam: 'Demo: AQB 150/95.', conclusion: 'Demo xulosa. Haqiqiy bemor emas.',
      diagnoses: [{ code: 'I10', text: 'Demo tashxis' }], drugs: [{ name: 'Demo dori', dose: '1 tabletka', usage: 'kuniga 1 marta', days: '10 kun' }],
    });
    console.log('Demo xodimlar yaratildi.');
  }
  if (existsSync(file)) console.log('Kirish: http://localhost:3000/xodim (login va parol: .data/demo.txt)');
} finally {
  await ctx.db.$disconnect();
}
