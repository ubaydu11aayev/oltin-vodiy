import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '../generated/client';

export { readEnv } from './env';
export type { Role } from '../generated/client';
export type Db = PrismaClient;
export type Tx = Prisma.TransactionClient;

export function createDb(url: string): Db {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url, connectionTimeoutMillis: 3000 }) });
}
