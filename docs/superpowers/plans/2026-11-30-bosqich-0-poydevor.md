# 0-bosqich: poydevor. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Bitta buyruq bilan ishga tushadigan monorepo: baza, worker, koʻchirilgan ommaviy sayt, testlar.

**Architecture:** pnpm workspace. `apps/web` (Next.js) va `apps/worker` (pg-boss) maʼlumotga `packages/core` orqali kiradi, `packages/db` Prisma va migratsiyalarni saqlaydi. Docker boʻlmasa lokal PostgreSQL npm paketidan ishga tushadi.

**Tech Stack:** TypeScript, Next.js 16, Tailwind 4, Prisma 7.10.1, PostgreSQL 17, pg-boss 12, Vitest.

**Spec:** docs/superpowers/specs/2026-11-30-klinika-tizimi-design.md

## Global Constraints

- Prisma RC ishlatilmaydi; hamma versiya aniq qotiriladi.
- `apps/*` bazaga faqat `core` orqali murojaat qiladi (worker dagi pg-boss ulanishi bundan mustasno).
- Til: uz lotin `/`, rus `/ru`.
- Ranglar koʻk/firuza, adras faqat ommaviy saytda. Mobile-first.
- Maxfiy kalitlar `.env` da, repoga kirmaydi.
- Ilova bazaga jadval egasi boʻlmagan `clinic_app` roli bilan ulanadi.
- Git ishlatilmayapti, commit qadamlari yoʻq.

## Review Focus

1. Baza oʻchiq: ommaviy sayt baribir ochiladi, `/api/health` 503 qaytaradi (Task 3).
2. `.env` yoʻq yoki xato: aniq xabar bilan toʻxtaydi (Task 1).
3. Tranzaksiya bekor boʻlsa navbat vazifasi ham qolmaydi (Task 2).
4. Seed ikki marta ishga tushsa takror yozuv yaratmaydi (Task 1).
5. Telefon ekranida (320 px) sahifa yon tomonga chiqmaydi (Task 3).

---

### Task 1: Workspace va `packages/db`

**Files:** `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.env.example`, `scripts/pg.mjs` (lokal PostgreSQL), `scripts/setup-env.mjs`, `packages/db/{prisma/schema.prisma,prisma/migrations,prisma.config.ts,src/index.ts,src/env.ts,src/seed.ts}`, test `tests/db.test.ts`

**Produces:** `readEnv(source, key): string` (yetishmasa `Error` da oʻzgaruvchi nomi); `createDb(url): PrismaClient`; `seed(db): Promise<void>`. Modellar: `Branch(id, nameUz, nameRu)`, `Service(id, branchId, code unique, nameUz, nameRu, aboutUz, aboutRu, active, sort)`.

- [x] Test: `readEnv({})` xatosi `DATABASE_URL` ni aytadi; `seed` ikki marta → 8 xizmat; `clinic_app` roli `CREATE TABLE` qila olmaydi
- [x] Testlar yiqilishini koʻrish, keyin yozish, `pnpm test` PASS

### Task 2: `packages/core` va `apps/worker`

**Files:** `packages/core/src/{services.ts,health.ts,queue.ts,index.ts}`, `apps/worker/src/{main.ts,boss.ts}`, test `tests/queue.test.ts`

**Produces:** `listServices(db, locale): Promise<{code,name,about}[]>`; `checkHealth(db): Promise<boolean>`; `enqueue(tx, boss, queue, data, singletonKey)`.

- [x] Test: tranzaksiya commit → vazifa bor; rollback → vazifa yoʻq; worker vazifani bajaradi
- [x] Yozish, `pnpm test` PASS

### Task 3: `apps/web`

**Files:** `apps/web/app/(uz)`, `apps/web/app/(ru)/ru`, `apps/web/app/api/health/route.ts`, `apps/web/components/*`, `packages/i18n/src/*`; eski statik fayllar `legacy-static/` ga

- [x] Koʻchirish: hamma boʻlim, forma mantigʻi, ranglar koʻk/firuza
- [x] Brauzer sinovi: 320–1440 px, uz/ru, forma, konsol xatosi yoʻq; baza oʻchiq holat

### Task 4: Docker, CI, README

**Files:** `docker-compose.yml`, `Dockerfile`, `.dockerignore`, `.github/workflows/ci.yml`, `README.md`

- [x] `pnpm typecheck`, `pnpm test`, `pnpm build` PASS; README buyruqlari toza holatda sinaladi
- [x] Docker sinalmadi (oʻrnatilmagan); mavjud boʻlmasa "sinalmagan" deb ochiq yoziladi
