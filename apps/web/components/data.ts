import { checkHealth } from '../../../packages/core/src/health';
import { listServices } from '../../../packages/core/src/services';
import { createDb, readEnv, type Db } from '../../../packages/db/src/index';
import { services as fallback, type Locale } from '../../../packages/i18n/src/content';
import type { ServiceView } from './Booking';

const store = globalThis as { clinicDb?: Db };
/** Birinchi soʻrovda ulanadi, shu sabab build bazasiz ham ishlaydi. */
export const db = (): Db => (store.clinicDb ??= createDb(readEnv(process.env, 'DATABASE_URL')));

/** Baza ishlamasa ham ommaviy sayt ochiladi: boshlangʻich roʻyxat koʻrsatiladi. */
export async function siteServices(locale: Locale): Promise<ServiceView[]> {
  try {
    return await listServices(db(), locale);
  } catch (e) {
    console.error('Xizmatlar bazadan olinmadi:', e instanceof Error ? e.name : 'xato');
    return fallback.map((s) => ({ code: s.id, name: s[locale][0], about: s[locale][1] }));
  }
}

export async function healthy(): Promise<boolean> {
  try {
    return await checkHealth(db());
  } catch {
    return false; // sozlama xatosi ham nosogʻlom holat
  }
}
