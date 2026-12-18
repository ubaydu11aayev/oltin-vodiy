// Bitta buyruq: .env → baza → migratsiya → sayt + worker. Ctrl+C hammasini toʻxtatadi.
import { fork, spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { connect } from 'node:net';
import { loadEnvFile, rootDir } from './load-env.mjs';

const node = process.execPath;
const require = createRequire(import.meta.url);
const bin = {
  next: require.resolve('next/dist/bin/next'),
  prisma: require.resolve('prisma/build/index.js'),
  tsx: require.resolve('tsx/cli'),
};
const step = (...args) => {
  const r = spawnSync(node, args, { cwd: rootDir, stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`Qadam bajarilmadi: ${args.slice(0, 3).join(' ')}`);
};
const portOpen = (port) => new Promise((ok) => {
  const s = connect(port, '127.0.0.1');
  s.once('connect', () => { s.destroy(); ok(true); });
  s.once('error', () => ok(false));
});

step('scripts/setup-env.mjs');
loadEnvFile();

const children = [];
let pg;
let stopping = false;
async function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const c of children) c.kill();
  if (pg?.connected) {
    pg.send('stop');
    await new Promise((r) => { pg.once('exit', r); setTimeout(r, 10_000); });
  }
  process.exit(code);
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

try {
  if (await portOpen(Number(process.env.PG_PORT))) {
    console.log('Baza allaqachon ishlayapti.');
  } else {
    pg = fork(`${rootDir}scripts/pg.mjs`, { cwd: rootDir });
    await new Promise((ok, no) => { pg.once('message', ok); pg.once('exit', () => no(new Error('Baza ishga tushmadi'))); });
  }
  step(bin.prisma, 'migrate', 'deploy', '--config', 'packages/db/prisma.config.ts');
  step(bin.tsx, 'packages/core/src/setup-cli.ts');
  step(bin.tsx, 'packages/db/src/seed-cli.ts');
  // Lokal demo: 2FA soʻralmaydi, oʻylab topilgan bemorlar kiritiladi. Productionda DEMO ishlamaydi.
  process.env.DEMO ??= '1';
  if (process.env.DEMO === '1') step(bin.tsx, 'packages/core/src/demo-cli.ts');
  for (const args of [[bin.next, 'dev', 'apps/web', '-H', '127.0.0.1', '-p', process.env.PORT ?? '3000'], [bin.tsx, 'apps/worker/src/main.ts']]) {
    const c = spawn(node, args, { cwd: rootDir, stdio: 'inherit' });
    c.once('exit', (code) => stop(code ?? 1));
    children.push(c);
  }
} catch (e) {
  console.error(e.message);
  await stop(1);
}
