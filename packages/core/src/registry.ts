import { asActor, audit, field, isUnique, UserError, uuid, type Actor, type Ctx } from './actor';
import { formatPhone } from './phone';

export const listDoctors = (ctx: Ctx, actor: Actor) =>
  asActor(ctx, actor, ['REGISTRATURA', 'DOCTOR'], 'doctors', (tx) => tx.user.findMany({
    where: { branchId: actor.branchId, role: 'DOCTOR', active: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, service: { select: { nameUz: true } }, _count: { select: { encounters: { where: { status: 'waiting' } } } } },
  }));

export const searchPatients = (ctx: Ctx, actor: Actor, query: string) =>
  asActor(ctx, actor, ['REGISTRATURA'], 'patient_search', async (tx) => {
    const q = query.trim().slice(0, 80);
    if (q.length < 2 && !/^\d+$/.test(q)) return [];
    const digits = q.replace(/\D/g, '');
    const rows = await tx.patient.findMany({
      where: { OR: [
        { fullName: { contains: q, mode: 'insensitive' } },
        ...(/^\d{1,9}$/.test(q) ? [{ number: Number(q) }] : []),
        ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
      ] },
      orderBy: { fullName: 'asc' }, take: 20,
      include: { visits: { where: { status: 'open' }, select: { number: true, encounters: { where: { status: { not: 'cancelled' } }, select: { status: true, doctor: { select: { name: true } } } } } } },
    });
    await audit(tx, { actorId: actor.id, action: 'patient_search', detail: `${rows.length} ta natija` });
    return rows;
  });

export async function createPatient(ctx: Ctx, actor: Actor, input: Record<'fullName' | 'birthDate' | 'sex' | 'phone', unknown>) {
  const fullName = field(input.fullName, 'F.I.Sh.', 120).replace(/\s+/g, ' ');
  const raw = field(input.birthDate, 'Tugʻilgan sana', 10);
  const birthDate = new Date(`${raw}T00:00:00Z`);
  if (!/^\d{4}-\d\d-\d\d$/.test(raw) || Number.isNaN(birthDate.getTime()) || birthDate > new Date() || birthDate.getUTCFullYear() < 1900) throw new UserError('Tugʻilgan sana notoʻgʻri.');
  if (input.sex !== 'M' && input.sex !== 'F') throw new UserError('Jinsini tanlang.');
  const phone = formatPhone(field(input.phone, 'Telefon', 24))?.replace(/\D/g, '');
  if (!phone) throw new UserError('Telefon: +998 90 123 45 67 koʻrinishida yozing.');
  const sex = input.sex;
  try {
    return await asActor(ctx, actor, ['REGISTRATURA'], 'patient_create', async (tx) => {
      const p = await tx.patient.create({ data: { fullName, birthDate, sex, phone } });
      await audit(tx, { actorId: actor.id, action: 'patient_create', patientId: p.id });
      return p;
    });
  } catch (e) {
    if (isUnique(e)) throw new UserError('Bu bemor bazada bor. Qidiruvdan toping.');
    throw e;
  }
}

/** Ochiq tashrif boʻlsa oʻshanga, boʻlmasa yangisiga qoʻshadi. */
export async function queueToDoctor(ctx: Ctx, actor: Actor, rawPatient: unknown, rawDoctor: unknown) {
  const patientId = uuid(rawPatient);
  const doctorId = uuid(rawDoctor || null);
  try {
    return await asActor(ctx, actor, ['REGISTRATURA'], 'queue', async (tx) => {
      const doctor = await tx.user.findFirst({ where: { id: doctorId, role: 'DOCTOR', active: true, branchId: actor.branchId } });
      if (!doctor) throw new UserError('Shifokorni tanlang.');
      if (!(await tx.patient.findUnique({ where: { id: patientId } }))) throw new UserError('Bemor topilmadi.');
      const visit = (await tx.visit.findFirst({ where: { patientId, branchId: actor.branchId, status: 'open' } }))
        ?? (await tx.visit.create({ data: { patientId, branchId: actor.branchId, createdBy: actor.id } }));
      const encounter = await tx.encounter.create({ data: { visitId: visit.id, patientId, doctorId } });
      await audit(tx, { actorId: actor.id, action: 'queued', patientId, entityId: encounter.id });
      return { visit: visit.number, encounterId: encounter.id };
    });
  } catch (e) {
    if (isUnique(e)) throw new UserError('Bemor bu shifokor navbatida bor.');
    throw e;
  }
}

/** Shifokor hali boshlamagan navbatni bekor qilish. */
export function cancelQueued(ctx: Ctx, actor: Actor, rawId: unknown) {
  const id = uuid(rawId);
  return asActor(ctx, actor, ['REGISTRATURA'], 'queue_cancel', async (tx) => {
    const e = await tx.encounter.findFirst({ where: { id, visit: { branchId: actor.branchId } } });
    const done = e && (await tx.encounter.updateMany({ where: { id, status: 'waiting' }, data: { status: 'cancelled' } })).count;
    if (!e || !done) throw new UserError('Qabul boshlangan yoki yopilgan.');
    await audit(tx, { actorId: actor.id, action: 'queue_cancelled', patientId: e.patientId, entityId: id });
  });
}

export const waitingList = (ctx: Ctx, actor: Actor) =>
  asActor(ctx, actor, ['REGISTRATURA'], 'waiting', (tx) => tx.encounter.findMany({
    where: { status: { in: ['waiting', 'in_progress'] }, visit: { branchId: actor.branchId } },
    orderBy: { createdAt: 'asc' }, take: 200,
    select: { id: true, status: true, createdAt: true, patient: { select: { fullName: true, number: true } }, doctor: { select: { name: true } } },
  }));
