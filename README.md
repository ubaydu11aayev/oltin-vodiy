# Oltin Vodiy klinika tizimi

Ommaviy sayt va klinika ichki tizimi. Hozir: **0-bosqich (poydevor)**.
Dizayn: [docs/superpowers/specs](docs/superpowers/specs/2026-11-30-klinika-tizimi-design.md).

## Ishga tushirish

Kerak: Node.js 22.12+ va pnpm 12 (`npm i -g pnpm`).

```
pnpm install
pnpm dev
```

`pnpm dev` `.env` yaratadi (tasodifiy parollar), lokal PostgreSQL ni ishga tushiradi, migratsiya va boshlangʻich maʼlumotni kiritadi, keyin sayt va workerni ochadi.

- Oʻzbekcha: http://localhost:3000
- Ruscha: http://localhost:3000/ru
- Holat: http://localhost:3000/api/health

Toʻxtatish: Ctrl+C. Baza fayllari `.data/pg` da saqlanadi.

### Docker bilan

```
node scripts/setup-env.mjs
docker compose up --build
```

## Tekshirish

```
pnpm test       # toza, haqiqiy PostgreSQL da
pnpm build
pnpm typecheck  # builddan keyin
```

## Tuzilma

| Papka | Vazifa |
|---|---|
| `apps/web` | Next.js sayt |
| `apps/worker` | Navbat ishchisi (6-bosqichda Telegram) |
| `packages/core` | Biznes qoidalar, bazaga yagona yoʻl |
| `packages/db` | Prisma sxema, migratsiya, seed |
| `packages/i18n` | Matnlar va klinika maʼlumoti (`src/content.ts`) |
| `legacy-static` | Eski statik sayt (arxiv) |

## Qoidalar

- `.env` repoga kirmaydi. Ilova bazaga `clinic_app` roli bilan ulanadi: jadval yarata olmaydi va xizmatni oʻchira olmaydi. `MIGRATE_URL` faqat migratsiya uchun.
- Navbat vazifasiga faqat `id` yoziladi, tibbiy matn yozilmaydi.
- **Haqiqiy bemor maʼlumotini MVP xavfsizlik tekshiruvigacha kiritmang.**
