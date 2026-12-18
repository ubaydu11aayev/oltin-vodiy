import type { Box } from '../../db/src/crypto';
import type { Db, Role, Tx } from '../../db/src/index';

export type Ctx = { db: Db; box: Box };
export type Actor = { id: string; name: string; role: Role; branchId: string };

/** Foydalanuvchiga koʻrsatsa boʻladigan xato. Boshqa xatolar matni tashqariga chiqmaydi. */
export class UserError extends Error {}
export class ForbiddenError extends UserError {
  constructor(message = 'Bu amalga ruxsatingiz yoʻq.') { super(message); }
}

type AuditEntry = { actorId?: string | null; action: string; patientId?: string; entityId?: string; detail?: string };

/** Auditga tibbiy matn yozilmaydi, faqat kim, nima va qaysi yozuv. */
export const audit = (tx: Tx | Db, e: AuditEntry) => tx.auditLog.create({ data: e, select: { id: true } });

/** Rol tekshiriladi va baza tranzaksiyasiga foydalanuvchi bogʻlanadi (RLS shunga qaraydi). */
export async function asActor<T>(ctx: Ctx, actor: Actor, roles: Role[], action: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  if (!roles.includes(actor.role)) {
    await audit(ctx.db, { actorId: actor.id, action: 'denied', detail: action });
    throw new ForbiddenError();
  }
  try {
    return await ctx.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT set_config('app.user_id', ${actor.id}, true)`;
      return fn(tx);
    });
  } catch (e) {
    // Tranzaksiya bekor boʻlgani uchun rad etish alohida yoziladi
    if (e instanceof ForbiddenError) await audit(ctx.db, { actorId: actor.id, action: 'denied', detail: action });
    throw e;
  }
}

export const isUnique = (e: unknown): boolean => (e as { code?: string } | null)?.code === 'P2002';

/** Formadan kelgan matnni tozalaydi va uzunligini tekshiradi. */
export function field(value: unknown, label: string, max: number, required = true): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (required && !text) throw new UserError(`${label}: toʻldiring.`);
  if (text.length > max) throw new UserError(`${label}: ${max} belgidan oshmasin.`);
  return text;
}

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function uuid(value: unknown): string {
  if (typeof value !== 'string' || !UUID.test(value)) throw new UserError('Yozuv topilmadi.');
  return value;
}
