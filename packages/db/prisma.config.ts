import { defineConfig } from 'prisma/config';
import { loadEnvFile } from '../../scripts/load-env.mjs';

loadEnvFile();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // `prisma generate` bazasiz ham ishlashi kerak, shu sabab boʻsh qiymat ruxsat etiladi.
  datasource: { url: process.env.MIGRATE_URL ?? '' },
});
