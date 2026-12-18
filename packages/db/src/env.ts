export type EnvKey = 'DATABASE_URL' | 'MIGRATE_URL';

/** Baza manzilini tekshiradi; yetishmasa oʻzgaruvchi nomini aytib toʻxtaydi. Web va worker faqat DATABASE_URL oladi. */
export function readEnv(source: Record<string, string | undefined>, key: EnvKey): string {
  const value = source[key];
  if (!value) throw new Error(`${key} berilmagan. .env.example dan .env yarating.`);
  if (!/^postgres(ql)?:\/\//.test(value)) throw new Error(`${key} postgresql:// bilan boshlanishi kerak.`);
  return value;
}
