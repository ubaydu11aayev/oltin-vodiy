import type { Db } from '../../db/src/index';
import type { Locale } from '../../i18n/src/content';

export async function listServices(db: Db, locale: Locale) {
  const rows = await db.service.findMany({ where: { active: true }, orderBy: { sort: 'asc' } });
  return rows.map((s) => ({
    code: s.code,
    name: locale === 'uz' ? s.nameUz : s.nameRu,
    about: locale === 'uz' ? s.aboutUz : s.aboutRu,
  }));
}
