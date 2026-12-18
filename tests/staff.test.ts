import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { randomBytes } from 'node:crypto';
import { ForbiddenError, UserError, type Actor, type Ctx } from '../packages/core/src/actor';
import { createUser, listAudit, listUsers, resetUser, saveService, listServicesAdmin, setUserActive } from '../packages/core/src/admin';
import { changePassword, createFirstAdmin, getSession, login, totpSetup, verifyMfa } from '../packages/core/src/auth';
import { doctorQueue, openEncounter, parseNote, referPatient, saveDraft, signEncounter, startEncounter, EMPTY_NOTE } from '../packages/core/src/clinical';
import { cancelQueued, createPatient, queueToDoctor, searchPatients } from '../packages/core/src/registry';
import { checkTotp, hashPassword, totpAt, verifyPassword } from '../packages/core/src/secrets';
import { createBox } from '../packages/db/src/crypto';
import { createDb, type Role } from '../packages/db/src/index';
import { seed } from '../packages/db/src/seed';

const owner = createDb(inject('ownerUrl'));
const ctx: Ctx = { db: createDb(inject('appUrl')), box: createBox(randomBytes(32).toString('base64')) };
const PASS = 'juda-uzun-parol-1';
const a = {} as Record<'admin' | 'reg' | 'ter' | 'kar' | 'nev' | 'cash' | 'lab' | 'chief', Actor>;

beforeAll(async () => {
  await seed(owner);
  const branch = await owner.branch.findFirstOrThrow();
  const service = await owner.service.findFirstOrThrow({ where: { code: 'terapevt' } });
  const passwordHash = await hashPassword(PASS);
  const roles: Record<keyof typeof a, Role> = { admin: 'ADMIN', reg: 'REGISTRATURA', ter: 'DOCTOR', kar: 'DOCTOR', nev: 'DOCTOR', cash: 'CASHIER', lab: 'LABORANT', chief: 'CHIEF' };
  for (const [key, role] of Object.entries(roles) as [keyof typeof a, Role][]) {
    const u = await ctx.db.user.create({ data: { branchId: branch.id, login: `t-${key}`, name: key, role, serviceId: role === 'DOCTOR' ? service.id : null, passwordHash, mustChange: false } });
    a[key] = { id: u.id, name: key, role, branchId: branch.id };
  }
});
afterAll(async () => { await ctx.db.$disconnect(); await owner.$disconnect(); });

let n = 0;
const patient = () => createPatient(ctx, a.reg, { fullName: `Sinov ${++n}`, birthDate: '1990-01-01', sex: 'M', phone: `9000${String(n).padStart(5, '0')}` });
const NOTE = { ...EMPTY_NOTE, conclusion: 'maxfiy xulosa', diagnoses: [{ code: 'i10', text: 'maxfiy tashxis' }], drugs: [{ name: 'maxfiy dori', dose: '1', usage: 'kuniga 1', days: '5' }] };
async function started() {
  const p = await patient();
  const { encounterId } = await queueToDoctor(ctx, a.reg, p.id, a.ter.id);
  await startEncounter(ctx, a.ter, encounterId);
  return { p, id: encounterId };
}

describe('sirlar', () => {
  it('TOTP RFC 6238 namunasiga mos', () => expect(totpAt('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 1)).toBe('287082'));
  it('TOTP eski va ishlatilgan kodni rad etadi', () => {
    const s = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', now = 1_700_000_000_000, step = Math.floor(now / 30_000);
    expect(checkTotp(s, totpAt(s, step), 0, now)).toBe(step);
    expect(checkTotp(s, totpAt(s, step), step, now)).toBeNull();
    expect(checkTotp(s, totpAt(s, step - 2), 0, now)).toBeNull();
  });
  it('parol argon2id, toʻgʻri va notoʻgʻri', async () => {
    const h = await hashPassword('abc');
    expect(h).toMatch(/^argon2id\./);
    expect([await verifyPassword('abc', h), await verifyPassword('abd', h)]).toEqual([true, false]);
  });
  it('shifr boshqa qatorga koʻchirilsa yoki buzilsa ochilmaydi', () => {
    const s = ctx.box.seal('tashxis', 'dx:1');
    expect(ctx.box.open(s, 'dx:1')).toBe('tashxis');
    expect(() => ctx.box.open(s, 'dx:2')).toThrow();
    expect(() => createBox('qisqa')).toThrow('DATA_KEY');
  });
});

describe('kirish', () => {
  it('parol, keyin 2FA ulash, keyin har kirishda kod', async () => {
    const t1 = await login(ctx, { login: 'T-CASH', password: PASS, mfaRequired: true });
    const v1 = (await getSession(ctx, t1, true))!;
    expect(v1.stage).toBe('mfa_setup');
    const { secret } = await totpSetup(ctx, v1);
    expect((await totpSetup(ctx, v1)).secret).toBe(secret);
    const step = Math.floor(Date.now() / 30_000);
    await expect(verifyMfa(ctx, v1, '000000')).rejects.toThrow(UserError);
    await verifyMfa(ctx, v1, totpAt(secret, step));
    expect((await getSession(ctx, t1, true))!.stage).toBe('ok');
    const v2 = (await getSession(ctx, await login(ctx, { login: 't-cash', password: PASS, mfaRequired: true }), true))!;
    expect(v2.stage).toBe('mfa');
    await expect(verifyMfa(ctx, v2, totpAt(secret, step))).rejects.toThrow(UserError); // qayta ishlatish
    await expect(totpSetup(ctx, v2)).rejects.toThrow(UserError); // sirni qayta koʻrib boʻlmaydi
    await verifyMfa(ctx, v2, totpAt(secret, step + 1));
    const row = await owner.user.findUniqueOrThrow({ where: { id: a.cash.id } });
    expect(row.totpSecret).not.toContain(secret);
  });
  it('5 marta xato: toʻgʻri parol ham 15 daqiqa oʻtmaydi; 2FA xatolari ham sanaladi', async () => {
    for (let i = 0; i < 5; i++) await expect(login(ctx, { login: 't-lab', password: 'xato', mfaRequired: false })).rejects.toThrow(UserError);
    await expect(login(ctx, { login: 't-lab', password: PASS, mfaRequired: false })).rejects.toThrow(UserError);
    for (let i = 0; i < 5; i++) {
      const v = (await getSession(ctx, await login(ctx, { login: 't-chief', password: PASS, mfaRequired: true }), true))!;
      await totpSetup(ctx, v);
      await expect(verifyMfa(ctx, v, '000000')).rejects.toThrow(UserError);
    }
    await expect(login(ctx, { login: 't-chief', password: PASS, mfaRequired: true })).rejects.toThrow(UserError);
  });
  it('muddati oʻtgan va bekor qilingan seans ishlamaydi', async () => {
    const t = await login(ctx, { login: 't-nev', password: PASS, mfaRequired: false });
    const v = (await getSession(ctx, t, false))!;
    await owner.session.update({ where: { id: v.sessionId }, data: { lastSeen: new Date(Date.now() - 61 * 60_000) } });
    expect(await getSession(ctx, t, false)).toBeNull();
    expect(await getSession(ctx, 'soxta', false)).toBeNull();
  });
});

describe('admin', () => {
  it('xodim ochadi: birinchi kirishda parol almashtiriladi; oʻchirilsa seansi yopiladi', async () => {
    const made = await createUser(ctx, a.admin, { login: 'Yangi.Kassir', name: 'Yangi', role: 'CASHIER', serviceId: '' });
    const token = await login(ctx, { ...made, mfaRequired: false });
    const v = (await getSession(ctx, token, false))!;
    expect(v.stage).toBe('password');
    await expect(changePassword(ctx, v, made.password, 'qisqa')).rejects.toThrow('12');
    await changePassword(ctx, v, made.password, 'boshqa-uzun-parol');
    expect((await getSession(ctx, token, false))!.stage).toBe('ok');
    await setUserActive(ctx, a.admin, v.actor.id, false);
    expect(await getSession(ctx, token, false)).toBeNull();
    await expect(login(ctx, { login: made.login, password: 'boshqa-uzun-parol', mfaRequired: false })).rejects.toThrow(UserError);
    await expect(createUser(ctx, a.admin, { login: 'yangi.kassir', name: 'X', role: 'CASHIER', serviceId: '' })).rejects.toThrow('band');
  });
  it('shifokorga yoʻnalish shart, soxta rol oʻtmaydi, oʻzini oʻchira olmaydi', async () => {
    await expect(createUser(ctx, a.admin, { login: 'shif', name: 'X', role: 'DOCTOR', serviceId: '' })).rejects.toThrow(UserError);
    await expect(createUser(ctx, a.admin, { login: 'shif', name: 'X', role: 'toString', serviceId: '' })).rejects.toThrow('Rolni');
    await expect(setUserActive(ctx, a.admin, a.admin.id, false)).rejects.toThrow(UserError);
    await expect(resetUser(ctx, a.admin, a.admin.id)).rejects.toThrow(UserError);
    await expect(createFirstAdmin(ctx, 'admin2', 'x')).rejects.toThrow('bor');
  });
  it('narx tarixi saqlanadi, notoʻgʻri narx rad etiladi', async () => {
    const s = (await listServicesAdmin(ctx, a.admin))[0]!;
    await saveService(ctx, a.admin, { ...s, price: '100 000' });
    await saveService(ctx, a.admin, { ...s, price: '120000' });
    await saveService(ctx, a.admin, { ...s, price: '120000' });
    expect((await listServicesAdmin(ctx, a.admin))[0]!.price).toBe(120000);
    expect(await owner.servicePrice.count({ where: { serviceId: s.id } })).toBe(2);
    for (const price of ['-5', '1.5', 'abc']) await expect(saveService(ctx, a.admin, { ...s, price })).rejects.toThrow('Narx');
  });
});

describe('ruxsatlar', () => {
  it('har rol faqat oʻz bo‘limiga kiradi, rad etish auditda', async () => {
    const all = Object.keys(a) as (keyof typeof a)[];
    const check = async (allowed: (keyof typeof a)[], fn: (who: Actor) => Promise<unknown>) => {
      for (const key of all) {
        if (allowed.includes(key)) await expect(fn(a[key])).resolves.toBeDefined();
        else await expect(fn(a[key]), key).rejects.toBeInstanceOf(ForbiddenError);
      }
    };
    await check(['admin'], (w) => listUsers(ctx, w));
    await check(['admin', 'chief'], (w) => listAudit(ctx, w));
    await check(['reg'], (w) => searchPatients(ctx, w, 'Sinov'));
    await check(['ter', 'kar', 'nev'], (w) => doctorQueue(ctx, w));
    expect(await owner.auditLog.count({ where: { actorId: a.cash.id, action: 'denied' } })).toBe(4);
  });
  it('kardiolog tarixni faqat yoʻllanmadan keyin koʻradi', async () => {
    const { id } = await started();
    await expect(openEncounter(ctx, a.kar, id)).rejects.toBeInstanceOf(ForbiddenError);
    await referPatient(ctx, a.ter, id, a.kar.id, 'bosim');
    await signEncounter(ctx, a.ter, id, NOTE);
    const mine = (await doctorQueue(ctx, a.kar)).find((e) => e.referralIn)!;
    const view = await openEncounter(ctx, a.kar, mine.id);
    expect(view.referralIn).toEqual({ from: 'ter', reason: 'bosim' });
    expect(view.history[0]).toMatchObject({ doctor: 'ter', diagnoses: [{ code: 'I10', text: 'maxfiy tashxis' }], drugs: [{ name: 'maxfiy dori' }] });
    for (const who of [a.nev, a.admin, a.reg, a.cash, a.lab, a.chief]) await expect(openEncounter(ctx, who, mine.id)).rejects.toBeInstanceOf(ForbiddenError);
    expect(await owner.auditLog.count({ where: { actorId: a.kar.id, action: 'patient_view', entityId: mine.id } })).toBe(1);
  });
  it('begona shifokor qabulni boshlay, yoza, imzolay olmaydi', async () => {
    const { id } = await started();
    for (const fn of [() => startEncounter(ctx, a.nev, id), () => saveDraft(ctx, a.nev, id, NOTE), () => signEncounter(ctx, a.nev, id, NOTE), () => referPatient(ctx, a.nev, id, a.kar.id, 'x')]) {
      await expect(fn()).rejects.toBeInstanceOf(ForbiddenError);
    }
  });
  it('imzodan 30 kun oʻtsa tarix yopiladi', async () => {
    const { id } = await started();
    await signEncounter(ctx, a.ter, id, NOTE);
    await owner.encounter.update({ where: { id }, data: { signedAt: new Date(Date.now() - 31 * 86400_000) } });
    await expect(openEncounter(ctx, a.ter, id)).rejects.toThrow('muddati');
  });
  it('baza darajasi: kod xato qilsa ham begona shifokorga yozuv chiqmaydi (RLS)', async () => {
    const { id, p } = await started();
    await signEncounter(ctx, a.ter, id, NOTE);
    const count = (uid: string) => ctx.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT set_config('app.user_id', ${uid}, true)`;
      return [await tx.encounterNote.count({ where: { patientId: p.id } }), await tx.diagnosis.count({ where: { patientId: p.id } }), await tx.prescriptionItem.count({ where: { patientId: p.id } })];
    });
    expect(await count(a.ter.id)).toEqual([1, 1, 1]);
    expect(await count(a.nev.id)).toEqual([0, 0, 0]);
    expect(await count(a.admin.id)).toEqual([0, 0, 0]);
    expect(await ctx.db.encounterNote.count()).toBe(0); // foydalanuvchi bogʻlanmagan va oldingi tranzaksiyadan oqib chiqmagan
  });
});

describe('tibbiy yozuv', () => {
  it('bazada ochiq matn yoʻq, auditda ham', async () => {
    const { id } = await started();
    await saveDraft(ctx, a.ter, id, NOTE);
    await referPatient(ctx, a.ter, id, a.kar.id, 'maxfiy sabab');
    await signEncounter(ctx, a.ter, id, NOTE);
    const dump = JSON.stringify([await owner.encounterNote.findMany(), await owner.encounterDraft.findMany(), await owner.diagnosis.findMany(), await owner.prescriptionItem.findMany(), await owner.referral.findMany(), (await owner.auditLog.findMany()).map((r) => ({ ...r, id: 0 }))]);
    expect(dump).not.toContain('maxfiy');
    expect(dump).not.toContain('I10');
  });
  it('imzolangan yozuv va audit oʻzgartirilmaydi', async () => {
    const { id } = await started();
    await signEncounter(ctx, a.ter, id, NOTE);
    await expect(signEncounter(ctx, a.ter, id, NOTE)).rejects.toThrow('imzolangan');
    await expect(saveDraft(ctx, a.ter, id, NOTE)).rejects.toThrow(UserError);
    for (const sql of ['UPDATE encounter_note SET body_enc = \'x\'', 'DELETE FROM diagnosis', 'UPDATE audit_log SET action = \'x\'', 'DELETE FROM audit_log', 'DELETE FROM patient']) {
      await expect(ctx.db.$executeRawUnsafe(sql), sql).rejects.toThrow(/permission denied/);
    }
  });
  it('bir vaqtda ikki imzodan bittasi oʻtadi', async () => {
    const { id } = await started();
    const r = await Promise.allSettled([signEncounter(ctx, a.ter, id, NOTE), signEncounter(ctx, a.ter, id, NOTE)]);
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect(await owner.encounterNote.count({ where: { encounterId: id } })).toBe(1);
  });
  it('imzo talablari', () => {
    expect(() => parseNote(EMPTY_NOTE, true)).toThrow('Xulosa');
    expect(() => parseNote({ ...NOTE, diagnoses: [{ code: 'ZZZ', text: 'x' }] }, true)).toThrow('MKB-10');
    expect(() => parseNote({ ...NOTE, drugs: [{ name: 'x' }] }, true)).toThrow('dozasi');
    expect(parseNote({ ...NOTE, diagnoses: [{}], drugs: [null] }, true)).toMatchObject({ diagnoses: [], drugs: [] });
    expect(parseNote('axlat', false)).toEqual(EMPTY_NOTE);
  });
});

describe('registratura', () => {
  it('takror bemor va takror navbat rad etiladi, tashrif bitta', async () => {
    const p = await patient();
    await expect(createPatient(ctx, a.reg, { fullName: p.fullName, birthDate: '1990-01-01', sex: 'M', phone: p.phone })).rejects.toThrow('bor');
    const r = await Promise.allSettled([queueToDoctor(ctx, a.reg, p.id, a.ter.id), queueToDoctor(ctx, a.reg, p.id, a.ter.id)]);
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    await queueToDoctor(ctx, a.reg, p.id, a.kar.id);
    expect(await owner.visit.count({ where: { patientId: p.id } })).toBe(1);
  });
  it('boshlangan qabul bekor qilinmaydi, kutayotgani bekor boʻladi', async () => {
    const { id, p } = await started();
    await expect(cancelQueued(ctx, a.reg, id)).rejects.toThrow('boshlangan');
    const q = await queueToDoctor(ctx, a.reg, p.id, a.nev.id);
    await cancelQueued(ctx, a.reg, q.encounterId);
    await expect(openEncounter(ctx, a.nev, q.encounterId)).rejects.toBeInstanceOf(ForbiddenError);
  });
  it('notoʻgʻri sana va telefon rad etiladi', async () => {
    const base = { fullName: 'X', birthDate: '1990-01-01', sex: 'M', phone: '901234567' };
    for (const bad of [{ birthDate: '2999-01-01' }, { birthDate: 'x' }, { sex: 'Z' }, { phone: '123' }, { fullName: ' ' }]) await expect(createPatient(ctx, a.reg, { ...base, ...bad })).rejects.toThrow(UserError);
  });
});
