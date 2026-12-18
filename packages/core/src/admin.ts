import type { Role, Tx } from '../../db/src/index';
import { asActor, audit, field, isUnique, UserError, uuid, type Actor, type Ctx } from './actor';
import { hashPassword, tempPassword } from './secrets';

export const ROLES: Record<Role, string> = {
  REGISTRATURA: 'Registratura', LABORANT: 'Laborant', DOCTOR: 'Shifokor', CASHIER: 'Kassir', CHIEF: 'Bosh shifokor', ADMIN: 'Admin',
};
const toRole = (value: unknown): Role => {
  if (typeof value !== 'string' || !Object.hasOwn(ROLES, value)) throw new UserError('Rolni tanlang.');
  return value as Role;
};

export const listUsers = (ctx: Ctx, actor: Actor) =>
  asActor(ctx, actor, ['ADMIN'], 'users', (tx) => tx.user.findMany({
    where: { branchId: actor.branchId },
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
    select: { id: true, login: true, name: true, role: true, active: true, totpEnabled: true, lockedUntil: true, service: { select: { nameUz: true } } },
  }));

export async function createUser(ctx: Ctx, actor: Actor, input: { login: unknown; name: unknown; role: unknown; serviceId: unknown }) {
  const login = field(input.login, 'Login', 40).toLowerCase();
  if (!/^[a-z0-9._-]{3,40}$/.test(login)) throw new UserError('Login: 3–40 ta lotin harfi, raqam, nuqta yoki chiziqcha.');
  const name = field(input.name, 'F.I.Sh.', 120);
  const role = toRole(input.role);
  const serviceId = role === 'DOCTOR' ? uuid(input.serviceId || null) : null;
  const password = tempPassword();
  const passwordHash = await hashPassword(password);
  try {
    await asActor(ctx, actor, ['ADMIN'], 'user_create', async (tx) => {
      if (serviceId && !(await tx.service.findFirst({ where: { id: serviceId, branchId: actor.branchId } }))) throw new UserError('Yoʻnalish topilmadi.');
      const u = await tx.user.create({ data: { branchId: actor.branchId, login, name, role, serviceId, passwordHash } });
      await audit(tx, { actorId: actor.id, action: 'user_create', entityId: u.id, detail: role });
    });
  } catch (e) {
    if (isUnique(e)) throw new UserError('Bu login band.');
    throw e;
  }
  return { login, password };
}

async function target(tx: Tx, actor: Actor, id: string) {
  const u = await tx.user.findFirst({ where: { id, branchId: actor.branchId } });
  if (!u) throw new UserError('Xodim topilmadi.');
  if (u.id === actor.id) throw new UserError('Oʻz hisobingizni bu yerdan oʻzgartira olmaysiz.');
  return u;
}
const revoke = (tx: Tx, userId: string) => tx.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });

export function setUserActive(ctx: Ctx, actor: Actor, rawId: unknown, active: boolean) {
  const id = uuid(rawId);
  return asActor(ctx, actor, ['ADMIN'], 'user_active', async (tx) => {
    const u = await target(tx, actor, id);
    await tx.user.update({ where: { id: u.id }, data: { active } });
    if (!active) await revoke(tx, u.id);
    await audit(tx, { actorId: actor.id, action: active ? 'user_enabled' : 'user_disabled', entityId: u.id });
  });
}

/** Yangi vaqtinchalik parol; 2FA ham qayta ulanadi (telefon yoʻqolgan holat). */
export async function resetUser(ctx: Ctx, actor: Actor, rawId: unknown) {
  const id = uuid(rawId);
  const password = tempPassword();
  const passwordHash = await hashPassword(password);
  return asActor(ctx, actor, ['ADMIN'], 'user_reset', async (tx) => {
    const u = await target(tx, actor, id);
    await tx.user.update({ where: { id: u.id }, data: { passwordHash, mustChange: true, totpSecret: null, totpEnabled: false, failedCount: 0, lockedUntil: null } });
    await revoke(tx, u.id);
    await audit(tx, { actorId: actor.id, action: 'user_reset', entityId: u.id });
    return { login: u.login, password };
  });
}

export const listServicesAdmin = (ctx: Ctx, actor: Actor) =>
  asActor(ctx, actor, ['ADMIN'], 'services', async (tx) => {
    const rows = await tx.service.findMany({ where: { branchId: actor.branchId }, orderBy: { sort: 'asc' }, include: { prices: { orderBy: { id: 'desc' }, take: 1 } } });
    return rows.map(({ prices, ...s }) => ({ ...s, price: prices[0]?.amount ?? null }));
  });

export async function saveService(ctx: Ctx, actor: Actor, input: Record<'id' | 'nameUz' | 'nameRu' | 'aboutUz' | 'aboutRu' | 'price', unknown> & { active: boolean }) {
  const data = {
    nameUz: field(input.nameUz, 'Nomi (uz)', 80), nameRu: field(input.nameRu, 'Nomi (ru)', 80),
    aboutUz: field(input.aboutUz, 'Izoh (uz)', 300), aboutRu: field(input.aboutRu, 'Izoh (ru)', 300), active: input.active,
  };
  const raw = field(input.price, 'Narx', 12, false).replace(/\s/g, '');
  if (raw && !/^\d{1,9}$/.test(raw)) throw new UserError('Narx: butun soʻmda, faqat raqam.');
  const amount = raw ? Number(raw) : null;
  const id = uuid(input.id);
  await asActor(ctx, actor, ['ADMIN'], 'service_save', async (tx) => {
    const s = await tx.service.findFirst({ where: { id, branchId: actor.branchId }, include: { prices: { orderBy: { id: 'desc' }, take: 1 } } });
    if (!s) throw new UserError('Xizmat topilmadi.');
    await tx.service.update({ where: { id: s.id }, data });
    const before = s.prices[0]?.amount ?? null;
    if (amount !== null && amount !== before) await tx.servicePrice.create({ data: { serviceId: s.id, amount, createdBy: actor.id } });
    await audit(tx, { actorId: actor.id, action: 'service_save', entityId: s.id, detail: amount !== null && amount !== before ? `narx ${before ?? '-'} → ${amount}` : undefined });
  });
}

export const listAudit = (ctx: Ctx, actor: Actor, beforeId?: string) =>
  asActor(ctx, actor, ['ADMIN', 'CHIEF'], 'audit', async (tx) => {
    const rows = await tx.auditLog.findMany({ where: beforeId && /^\d{1,18}$/.test(beforeId) ? { id: { lt: BigInt(beforeId) } } : {}, orderBy: { id: 'desc' }, take: 100 });
    const people = await tx.user.findMany({ where: { id: { in: [...new Set(rows.flatMap((r) => (r.actorId ? [r.actorId] : [])))] } }, select: { id: true, name: true } });
    const patients = await tx.patient.findMany({ where: { id: { in: [...new Set(rows.flatMap((r) => (r.patientId ? [r.patientId] : [])))] } }, select: { id: true, number: true } });
    return rows.map((r) => ({
      id: String(r.id), at: r.at, action: r.action, detail: r.detail,
      actor: people.find((p) => p.id === r.actorId)?.name ?? null,
      patient: patients.find((p) => p.id === r.patientId)?.number ?? null,
    }));
  });

export const adminSummary = (ctx: Ctx, actor: Actor) =>
  asActor(ctx, actor, ['ADMIN'], 'summary', async (tx) => ({
    users: await tx.user.count({ where: { branchId: actor.branchId, active: true } }),
    doctors: await tx.user.count({ where: { branchId: actor.branchId, active: true, role: 'DOCTOR' } }),
    openVisits: await tx.visit.count({ where: { branchId: actor.branchId, status: 'open' } }),
    noPrice: await tx.service.count({ where: { branchId: actor.branchId, active: true, prices: { none: {} } } }),
  }));
