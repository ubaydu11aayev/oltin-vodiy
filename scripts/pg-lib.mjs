import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pgPkg from 'pg';

// Binar fayllar embedded-postgres ning platforma paketida.
const wrapper = createRequire(createRequire(import.meta.url).resolve('embedded-postgres'));
const os = process.platform === 'win32' ? 'windows' : process.platform;
const { initdb, pg_ctl: pgCtl } = await import(
  new URL(`file:///${wrapper.resolve(`@embedded-postgres/${os}-${process.arch}`).replaceAll('\\', '/')}`).href
);

// stdio: 'ignore' shart: aks holda Windows da pg_ctl ning bolasi quvurni ushlab turadi.
const run = (bin, args) => spawnSync(bin, args, { stdio: 'ignore', windowsHide: true }).status;

/**
 * Lokal PostgreSQL: Docker boʻlmagan kompyuter va testlar uchun.
 * pg_ctl Windows da administrator huquqini pasaytirib ishga tushiradi (postgres.exe oʻzi buni rad etadi).
 */
export async function startPg({ dir, port, ownerPassword, appPassword }) {
  if (!existsSync(join(dir, 'PG_VERSION'))) {
    const tmp = mkdtempSync(join(tmpdir(), 'clinic-pw-'));
    const pwfile = join(tmp, 'pw');
    writeFileSync(pwfile, ownerPassword, { mode: 0o600 });
    const status = run(initdb, ['-D', dir, '-U', 'clinic_owner', '-A', 'scram-sha-256', `--pwfile=${pwfile}`, '--encoding=UTF8', '--locale=C']);
    rmSync(tmp, { recursive: true, force: true });
    if (status !== 0) throw new Error('PostgreSQL papkasini yaratib boʻlmadi (initdb).');
  }
  const log = join(dir, 'server.log');
  if (run(pgCtl, ['start', '-w', '-D', dir, '-l', log, '-o', `-p ${port} -h 127.0.0.1`]) !== 0) {
    const tail = existsSync(log) ? readFileSync(log, 'utf8').split('\n').slice(-8).join('\n') : '';
    throw new Error(`PostgreSQL ishga tushmadi.\n${tail}`);
  }
  const stop = async () => { run(pgCtl, ['stop', '-w', '-m', 'fast', '-D', dir]); };
  try {
    const client = new pgPkg.Client({ host: '127.0.0.1', port, user: 'clinic_owner', password: ownerPassword, database: 'postgres' });
    await client.connect();
    try {
      const role = await client.query("SELECT 1 FROM pg_roles WHERE rolname = 'clinic_app'");
      await client.query(`${role.rowCount ? 'ALTER' : 'CREATE'} ROLE clinic_app LOGIN PASSWORD ${client.escapeLiteral(appPassword)}`);
      const db = await client.query("SELECT 1 FROM pg_database WHERE datname = 'clinic'");
      if (!db.rowCount) await client.query("CREATE DATABASE clinic ENCODING 'UTF8' TEMPLATE template0");
    } finally {
      await client.end();
    }
  } catch (e) {
    await stop();
    throw e;
  }
  return { stop };
}
