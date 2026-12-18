CREATE TABLE "branch" (
  "id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "name_uz" TEXT NOT NULL,
  "name_ru" TEXT NOT NULL,
  CONSTRAINT "branch_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "branch_code_key" ON "branch"("code");

CREATE TABLE "service" (
  "id" UUID NOT NULL,
  "branch_id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "name_uz" TEXT NOT NULL,
  "name_ru" TEXT NOT NULL,
  "about_uz" TEXT NOT NULL,
  "about_ru" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "sort" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "service_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "service_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "service_branch_id_code_key" ON "service"("branch_id", "code");

-- Ilova roli: jadval egasi emas. Rol va parol scripts/pg.mjs yoki serverda yaratiladi.
GRANT USAGE ON SCHEMA public TO clinic_app;
GRANT SELECT, INSERT, UPDATE ON "branch", "service" TO clinic_app;
