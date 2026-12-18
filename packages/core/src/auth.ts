import { audit, isUnique, UserError, type Actor, type Ctx } from './actor';
import { checkTotp, hashPassword, hashToken, newToken, newTotpSecret, verifyPassword } from './secrets';

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;
const IDLE_MS = 60 * 60_000;
const SESSION_MS = 12 * 60 * 60_000;
const BAD = 'Login yoki parol notoʻgʻri, yoki kirish vaqtincha yopilgan (15 daqiqa).';
const BAD_CODE = 'Kod notoʻgʻri yoki kirish vaqtincha yopilgan. Yangi kodni kiriting.';

export type Stage = 'mfa_setup' | 'mfa' | 'password' | 'ok';
export type SessionView = { sessionId: string; stage: Stage; actor: Actor };

let dummy: Promise<string> | undefined;

async function fail(ctx: Ctx, userId: string, action: string) {
  const u = await ctx.db.user.update({ where: { id: userId }, data: { failedCount: { increment: 1 } } });
  if (u.failedCount >= MAX_FAILS) {
    await ctx.db.user.update({ where: { id: userId }, data: { failedCount: 0, lockedUntil: new Date(Date.now() + LOCK_MS) } });
    await audit(ctx.db, { actorId: userId, action: 'locked' });
  }
  await audit(ctx.db, { actorId: userId, action });
}
const locked = (u: { lockedUntil: Date | null }) => !!u.lockedUntil && u.lockedUntil > new Date();

export async function login(ctx: Ctx, input: { login: string; password: string; mfaRequired: boolean }): Promise<string> {
  const user = await ctx.db.user.findUnique({ where: { login: input.login.trim().toLowerCase() } });
  // Login yoʻq boʻlsa ham bir xil vaqt ketadi: qaysi login borligi bilinmaydi
  dummy ??= hashPassword(newToken());
  const ok = await verifyPassword(input.password.slice(0, 200), user?.passwordHash ?? (await dummy));
  if (!user || !user.active || locked(user)) throw new UserError(BAD);
  if (!ok) {
    await fail(ctx, user.id, 'login_failed');
    throw new UserError(BAD);
  }
  const token = newToken();
  await ctx.db.$transaction(async (tx) => {
    // 2FA kutilayotganda xatolar hisobi nollanmaydi, aks holda kodni cheksiz terish mumkin boʻlardi
    if (!input.mfaRequired) await tx.user.update({ where: { id: user.id }, data: { failedCount: 0 } });
    await tx.session.create({ data: { userId: user.id, tokenHash: hashToken(token), mfaOk: !input.mfaRequired, expiresAt: new Date(Date.now() + SESSION_MS) } });
    await audit(tx, { actorId: user.id, action: 'login' });
  });
  return token;
}

export async function getSession(ctx: Ctx, token: string | undefined, mfaRequired: boolean): Promise<SessionView | null> {
  if (!token) return null;
  const s = await ctx.db.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
  const now = Date.now();
  if (!s || s.revokedAt || !s.user.active || s.expiresAt.getTime() < now || s.lastSeen.getTime() < now - IDLE_MS) return null;
  if (s.lastSeen.getTime() < now - 60_000) await ctx.db.session.update({ where: { id: s.id }, data: { lastSeen: new Date() } });
  const { id, name, role, branchId, totpEnabled, mustChange } = s.user;
  const stage: Stage = mfaRequired && !s.mfaOk ? (totpEnabled ? 'mfa' : 'mfa_setup') : mustChange ? 'password' : 'ok';
  return { sessionId: s.id, stage, actor: { id, name, role, branchId } };
}

/** Ulash tugamaguncha bir xil sir qaytadi, sahifa yangilansa QR oʻzgarmaydi. */
export async function totpSetup(ctx: Ctx, view: SessionView): Promise<{ secret: string; uri: string }> {
  if (view.stage !== 'mfa_setup') throw new UserError('2FA allaqachon ulangan.');
  const u = await ctx.db.user.findUniqueOrThrow({ where: { id: view.actor.id } });
  let secret = u.totpSecret ? ctx.box.open(u.totpSecret, `totp:${u.id}`) : null;
  if (!secret) {
    secret = newTotpSecret();
    await ctx.db.user.update({ where: { id: u.id }, data: { totpSecret: ctx.box.seal(secret, `totp:${u.id}`) } });
  }
  const label = encodeURIComponent(`Oltin Vodiy:${u.login}`);
  return { secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent('Oltin Vodiy')}` };
}

export async function verifyMfa(ctx: Ctx, view: SessionView, code: string): Promise<void> {
  if (view.stage !== 'mfa' && view.stage !== 'mfa_setup') throw new UserError('Kod kerak emas.');
  const u = await ctx.db.user.findUniqueOrThrow({ where: { id: view.actor.id } });
  if (locked(u) || !u.totpSecret) throw new UserError(BAD_CODE);
  const step = checkTotp(ctx.box.open(u.totpSecret, `totp:${u.id}`), code.replace(/\s/g, ''), u.totpLastStep);
  // Shartli yangilash: bitta kod parallel ikki marta ishlatilmaydi
  const used = step === null ? 0 : (await ctx.db.user.updateMany({
    where: { id: u.id, totpLastStep: { lt: step } },
    data: { totpLastStep: step, totpEnabled: true, failedCount: 0 },
  })).count;
  if (!used) {
    await fail(ctx, u.id, 'mfa_failed');
    throw new UserError(BAD_CODE);
  }
  await ctx.db.session.update({ where: { id: view.sessionId }, data: { mfaOk: true } });
  await audit(ctx.db, { actorId: u.id, action: view.stage === 'mfa' ? 'mfa_ok' : 'mfa_enabled' });
}

export async function changePassword(ctx: Ctx, view: SessionView, current: string, next: string): Promise<void> {
  if (view.stage !== 'password' && view.stage !== 'ok') throw new UserError('Avval kodni tasdiqlang.');
  if (next.length < 12 || next.length > 200) throw new UserError('Yangi parol kamida 12 belgi boʻlsin.');
  const u = await ctx.db.user.findUniqueOrThrow({ where: { id: view.actor.id } });
  if (locked(u)) throw new UserError(BAD);
  if (!(await verifyPassword(current.slice(0, 200), u.passwordHash))) {
    await fail(ctx, u.id, 'password_failed');
    throw new UserError('Joriy parol notoʻgʻri.');
  }
  if (next === current) throw new UserError('Yangi parol eskisidan farq qilsin.');
  const passwordHash = await hashPassword(next);
  await ctx.db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: u.id }, data: { passwordHash, mustChange: false, failedCount: 0 } });
    await tx.session.updateMany({ where: { userId: u.id, id: { not: view.sessionId }, revokedAt: null }, data: { revokedAt: new Date() } });
    await audit(tx, { actorId: u.id, action: 'password_changed' });
  });
}

export async function logout(ctx: Ctx, token: string | undefined): Promise<void> {
  if (token) await ctx.db.session.updateMany({ where: { tokenHash: hashToken(token), revokedAt: null }, data: { revokedAt: new Date() } });
}

/** Birinchi admin (buyruq qatoridan). */
export async function createFirstAdmin(ctx: Ctx, loginName: string, password: string): Promise<void> {
  if (await ctx.db.user.count({ where: { role: 'ADMIN', active: true } })) throw new UserError('Admin allaqachon bor.');
  const branch = await ctx.db.branch.findFirstOrThrow();
  try {
    await ctx.db.user.create({ data: { branchId: branch.id, login: loginName, name: 'Administrator', role: 'ADMIN', passwordHash: await hashPassword(password) } });
  } catch (e) {
    if (isUnique(e)) throw new UserError('Bu login band.');
    throw e;
  }
}
