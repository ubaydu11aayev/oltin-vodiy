import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const rootDir = fileURLToPath(new URL('../', import.meta.url));

/** .env boʻlsa yuklaydi; muhitda berilgan qiymatlar ustun turadi. */
export function loadEnvFile() {
  const file = `${rootDir}.env`;
  if (existsSync(file)) process.loadEnvFile(file);
}
