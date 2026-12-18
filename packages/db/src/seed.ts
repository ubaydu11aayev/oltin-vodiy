import type { Db } from './index';
import { services } from '../../i18n/src/content';

/** Boshlangʻich maʼlumot. Qayta ishga tushirish xavfsiz: mavjud yozuvga tegmaydi. */
export async function seed(db: Db): Promise<void> {
  const branch = await db.branch.upsert({
    where: { code: 'main' },
    update: {},
    create: { code: 'main', nameUz: 'Asosiy filial', nameRu: 'Основной филиал' },
  });
  for (const [sort, s] of services.entries()) {
    await db.service.upsert({
      where: { branchId_code: { branchId: branch.id, code: s.id } },
      update: {},
      create: { branchId: branch.id, code: s.id, nameUz: s.uz[0], aboutUz: s.uz[1], nameRu: s.ru[0], aboutRu: s.ru[1], sort },
    });
  }
}
