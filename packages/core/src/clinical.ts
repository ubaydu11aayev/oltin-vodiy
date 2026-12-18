import { randomUUID } from 'node:crypto';
import type { Tx } from '../../db/src/index';
import { asActor, audit, field, ForbiddenError, isUnique, UserError, uuid, type Actor, type Ctx } from './actor';

export type NoteBody = { complaint: string; exam: string; conclusion: string; advice: string };
export type DiagnosisBody = { code: string; text: string };
export type DrugBody = { name: string; dose: string; usage: string; days: string };
export type NoteInput = NoteBody & { diagnoses: DiagnosisBody[]; drugs: DrugBody[] };
export const EMPTY_NOTE: NoteInput = { complaint: '', exam: '', conclusion: '', advice: '', diagnoses: [], drugs: [] };

/** Brauzerdan kelgan maʼlumot ishonchsiz: shakli va uzunligi qayta tekshiriladi. `final` imzo talablari. */
export function parseNote(raw: unknown, final: boolean): NoteInput {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const list = (v: unknown) => {
    const rows = Array.isArray(v) ? v : [];
    if (rows.length > 30) throw new UserError('Qatorlar soni 30 tadan oshmasin.');
    return rows.map((r) => (r && typeof r === 'object' ? r : {}) as Record<string, unknown>);
  };
  const diagnoses = list(o.diagnoses).map((d) => ({ code: field(d.code, 'MKB-10 kodi', 8, false).toUpperCase(), text: field(d.text, 'Tashxis', 300, false) })).filter((d) => d.code || d.text);
  const drugs = list(o.drugs).map((d) => ({
    name: field(d.name, 'Dori nomi', 120, false), dose: field(d.dose, 'Doza', 60, false),
    usage: field(d.usage, 'Qabul qilish', 200, false), days: field(d.days, 'Muddat', 40, false),
  })).filter((d) => d.name || d.dose || d.usage || d.days);
  if (final) {
    for (const d of diagnoses) {
      if (!d.text) throw new UserError('Tashxis matnini yozing.');
      if (d.code && !/^[A-Z]\d{2}(\.\d{1,2})?$/.test(d.code)) throw new UserError(`MKB-10 kodi notoʻgʻri: ${d.code}. Namuna: I10 yoki J06.9.`);
    }
    for (const d of drugs) if (!d.name || !d.dose || !d.usage) throw new UserError('Har bir dorining nomi, dozasi va qabul qilish tartibini yozing.');
  }
  return {
    complaint: field(o.complaint, 'Shikoyat', 4000, false), exam: field(o.exam, 'Koʻrik', 4000, false),
    conclusion: field(o.conclusion, 'Xulosa', 4000, final), advice: field(o.advice, 'Tavsiya', 4000, false),
    diagnoses, drugs,
  };
}

async function own(tx: Tx, actor: Actor, id: string) {
  const e = await tx.encounter.findFirst({ where: { id, doctorId: actor.id }, include: { patient: true, visit: { select: { number: true, status: true } } } });
  // Boshqa shifokorning qabuli bor-yoʻqligi bilinmaydi
  if (!e) throw new ForbiddenError('Bu qabul sizga tegishli emas.');
  return e;
}

export const doctorQueue = (ctx: Ctx, actor: Actor) =>
  asActor(ctx, actor, ['DOCTOR'], 'queue', (tx) => tx.encounter.findMany({
    where: { doctorId: actor.id, OR: [{ status: { in: ['waiting', 'in_progress'] } }, { status: 'signed', signedAt: { gte: new Date(Date.now() - 24 * 3600_000) } }] },
    orderBy: { createdAt: 'asc' }, take: 200,
    select: { id: true, status: true, createdAt: true, patient: { select: { fullName: true, number: true, birthDate: true, sex: true } }, referralIn: { select: { id: true } } },
  }));

/** Qabul sahifasi: bemor, tarix, qoralama. Har ochilish auditga yoziladi. */
export function openEncounter(ctx: Ctx, actor: Actor, rawId: unknown) {
  const id = uuid(rawId);
  return asActor(ctx, actor, ['DOCTOR'], 'encounter_open', async (tx) => {
    const e = await own(tx, actor, id);
    const [{ sees } = { sees: false }] = await tx.$queryRaw<{ sees: boolean }[]>`SELECT clinic_sees(${e.patientId}::uuid) AS sees`;
    if (!sees) throw new ForbiddenError('Bu bemor tarixini koʻrish muddati tugagan.');
    const notes = await tx.encounterNote.findMany({ where: { patientId: e.patientId }, orderBy: { createdAt: 'desc' }, include: { diagnoses: true, prescriptions: true, encounter: { select: { doctor: { select: { name: true, service: { select: { nameUz: true } } } } } } } });
    const draft = await tx.encounterDraft.findUnique({ where: { encounterId: id } });
    const referralIn = await tx.referral.findUnique({ where: { toEncounterId: id } });
    const referralsOut = await tx.referral.findMany({ where: { fromEncounterId: id }, include: { to: { select: { doctor: { select: { name: true } } } } } });
    const author = referralIn && (await tx.user.findUnique({ where: { id: referralIn.authorId }, select: { name: true } }));
    await audit(tx, { actorId: actor.id, action: 'patient_view', patientId: e.patientId, entityId: id });
    const { box } = ctx;
    return {
      id, status: e.status, visit: e.visit.number,
      patient: { number: e.patient.number, fullName: e.patient.fullName, birthDate: e.patient.birthDate, sex: e.patient.sex },
      draft: draft ? (JSON.parse(box.open(draft.bodyEnc, `draft:${id}`)) as NoteInput) : EMPTY_NOTE,
      referralIn: referralIn && { from: author?.name ?? '', reason: box.open(referralIn.reasonEnc, `referral:${referralIn.id}`) },
      referralsOut: referralsOut.map((r) => ({ id: r.id, to: r.to.doctor.name, reason: box.open(r.reasonEnc, `referral:${r.id}`) })),
      history: notes.map((n) => ({
        id: n.id, at: n.createdAt, current: n.encounterId === id,
        doctor: n.encounter.doctor.name, service: n.encounter.doctor.service?.nameUz ?? '',
        body: JSON.parse(box.open(n.bodyEnc, `note:${n.id}`)) as NoteBody,
        diagnoses: n.diagnoses.map((d) => JSON.parse(box.open(d.bodyEnc, `dx:${d.id}`)) as DiagnosisBody),
        drugs: n.prescriptions.map((d) => JSON.parse(box.open(d.bodyEnc, `rx:${d.id}`)) as DrugBody),
      })),
    };
  });
}

export function startEncounter(ctx: Ctx, actor: Actor, rawId: unknown) {
  const id = uuid(rawId);
  return asActor(ctx, actor, ['DOCTOR'], 'encounter_start', async (tx) => {
    const e = await own(tx, actor, id);
    const done = await tx.encounter.updateMany({ where: { id, status: 'waiting' }, data: { status: 'in_progress', startedAt: new Date() } });
    if (!done.count) throw new UserError('Qabul boshlangan yoki bekor qilingan.');
    await audit(tx, { actorId: actor.id, action: 'encounter_start', patientId: e.patientId, entityId: id });
  });
}

export function saveDraft(ctx: Ctx, actor: Actor, rawId: unknown, raw: unknown) {
  const id = uuid(rawId);
  const bodyEnc = ctx.box.seal(JSON.stringify(parseNote(raw, false)), `draft:${id}`);
  return asActor(ctx, actor, ['DOCTOR'], 'draft_save', async (tx) => {
    const e = await own(tx, actor, id);
    if (e.status !== 'in_progress') throw new UserError('Qabul ochiq emas.');
    await tx.encounterDraft.upsert({ where: { encounterId: id }, update: { bodyEnc }, create: { encounterId: id, doctorId: actor.id, bodyEnc } });
    await audit(tx, { actorId: actor.id, action: 'draft_save', patientId: e.patientId, entityId: id });
  });
}

/** Imzo: xulosa oʻzgarmas boʻladi. Bir vaqtda ikki marta bosilsa, bittasi oʻtadi. */
export function signEncounter(ctx: Ctx, actor: Actor, rawId: unknown, raw: unknown) {
  const id = uuid(rawId);
  const { diagnoses, drugs, ...body } = parseNote(raw, true);
  const { box } = ctx;
  return asActor(ctx, actor, ['DOCTOR'], 'encounter_sign', async (tx) => {
    const e = await own(tx, actor, id);
    const done = await tx.encounter.updateMany({ where: { id, doctorId: actor.id, status: 'in_progress' }, data: { status: 'signed', signedAt: new Date() } });
    if (!done.count) throw new UserError('Qabul ochiq emas yoki imzolangan.');
    const { patientId } = e;
    const noteId = randomUUID();
    await tx.encounterNote.create({ data: { id: noteId, encounterId: id, patientId, authorId: actor.id, bodyEnc: box.seal(JSON.stringify(body), `note:${noteId}`) } });
    const rows = <T>(items: T[], kind: string) => items.map((item) => {
      const rowId = randomUUID();
      return { id: rowId, noteId, patientId, bodyEnc: box.seal(JSON.stringify(item), `${kind}:${rowId}`) };
    });
    await tx.diagnosis.createMany({ data: rows(diagnoses, 'dx') });
    await tx.prescriptionItem.createMany({ data: rows(drugs, 'rx') });
    await audit(tx, { actorId: actor.id, action: 'encounter_sign', patientId, entityId: id });
  });
}

/** Yoʻllanma: bemor shu tashrif ichida boshqa shifokor navbatiga tushadi. */
export async function referPatient(ctx: Ctx, actor: Actor, rawId: unknown, rawDoctor: unknown, rawReason: unknown) {
  const id = uuid(rawId);
  const toDoctorId = uuid(rawDoctor || null);
  const reason = field(rawReason, 'Yoʻllanma sababi', 1000);
  if (toDoctorId === actor.id) throw new UserError('Oʻzingizga yoʻllanma yoza olmaysiz.');
  try {
    await asActor(ctx, actor, ['DOCTOR'], 'refer', async (tx) => {
      const e = await own(tx, actor, id);
      if (e.status !== 'in_progress' || e.visit.status !== 'open') throw new UserError('Yoʻllanma faqat ochiq qabulda yoziladi.');
      const doctor = await tx.user.findFirst({ where: { id: toDoctorId, role: 'DOCTOR', active: true, branchId: actor.branchId } });
      if (!doctor) throw new UserError('Shifokorni tanlang.');
      const to = await tx.encounter.create({ data: { visitId: e.visitId, patientId: e.patientId, doctorId: toDoctorId } });
      const refId = randomUUID();
      await tx.referral.create({ data: { id: refId, fromEncounterId: id, toEncounterId: to.id, patientId: e.patientId, authorId: actor.id, reasonEnc: ctx.box.seal(reason, `referral:${refId}`) } });
      await audit(tx, { actorId: actor.id, action: 'referral', patientId: e.patientId, entityId: to.id });
    });
  } catch (e) {
    if (isUnique(e)) throw new UserError('Bemor bu shifokor navbatida bor.');
    throw e;
  }
}
