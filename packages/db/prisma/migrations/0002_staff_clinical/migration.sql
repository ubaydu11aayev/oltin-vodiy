CREATE TYPE "role" AS ENUM ('REGISTRATURA', 'LABORANT', 'DOCTOR', 'CASHIER', 'CHIEF', 'ADMIN');
CREATE TYPE "visit_status" AS ENUM ('open', 'billing', 'closed', 'cancelled');
CREATE TYPE "encounter_status" AS ENUM ('waiting', 'in_progress', 'signed', 'cancelled');

CREATE TABLE "staff_user" (
  "id" UUID PRIMARY KEY,
  "branch_id" UUID NOT NULL REFERENCES "branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "login" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "role" "role" NOT NULL,
  "service_id" UUID REFERENCES "service"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "password_hash" TEXT NOT NULL,
  "must_change" BOOLEAN NOT NULL DEFAULT true,
  "totp_secret" TEXT,
  "totp_enabled" BOOLEAN NOT NULL DEFAULT false,
  "totp_last_step" INTEGER NOT NULL DEFAULT 0,
  "failed_count" INTEGER NOT NULL DEFAULT 0,
  "locked_until" TIMESTAMPTZ(3)
);
CREATE UNIQUE INDEX "staff_user_login_key" ON "staff_user"("login");

CREATE TABLE "service_price" (
  "id" BIGSERIAL PRIMARY KEY,
  "service_id" UUID NOT NULL REFERENCES "service"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "amount" INTEGER NOT NULL CHECK ("amount" >= 0),
  "created_by" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "service_price_service_id_id_idx" ON "service_price"("service_id", "id");

CREATE TABLE "session" (
  "id" UUID PRIMARY KEY,
  "user_id" UUID NOT NULL REFERENCES "staff_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "token_hash" TEXT NOT NULL,
  "mfa_ok" BOOLEAN NOT NULL DEFAULT false,
  "last_seen" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "revoked_at" TIMESTAMPTZ(3)
);
CREATE UNIQUE INDEX "session_token_hash_key" ON "session"("token_hash");
CREATE INDEX "session_user_id_idx" ON "session"("user_id");

CREATE TABLE "patient" (
  "id" UUID PRIMARY KEY,
  "number" SERIAL NOT NULL,
  "full_name" TEXT NOT NULL,
  "birth_date" DATE NOT NULL,
  "sex" CHAR(1) NOT NULL CHECK ("sex" IN ('M', 'F')),
  "phone" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "patient_number_key" ON "patient"("number");
CREATE UNIQUE INDEX "patient_full_name_birth_date_phone_key" ON "patient"("full_name", "birth_date", "phone");

CREATE TABLE "visit" (
  "id" UUID PRIMARY KEY,
  "number" SERIAL NOT NULL,
  "branch_id" UUID NOT NULL REFERENCES "branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "patient_id" UUID NOT NULL REFERENCES "patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "status" "visit_status" NOT NULL DEFAULT 'open',
  "created_by" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "visit_number_key" ON "visit"("number");
-- Bemorda bitta filialda bitta ochiq tashrif
CREATE UNIQUE INDEX "visit_one_open" ON "visit"("patient_id", "branch_id") WHERE "status" IN ('open', 'billing');

CREATE TABLE "encounter" (
  "id" UUID PRIMARY KEY,
  "visit_id" UUID NOT NULL REFERENCES "visit"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "patient_id" UUID NOT NULL REFERENCES "patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "doctor_id" UUID NOT NULL REFERENCES "staff_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "status" "encounter_status" NOT NULL DEFAULT 'waiting',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "started_at" TIMESTAMPTZ(3),
  "signed_at" TIMESTAMPTZ(3)
);
CREATE INDEX "encounter_doctor_id_status_idx" ON "encounter"("doctor_id", "status");
CREATE INDEX "encounter_patient_id_idx" ON "encounter"("patient_id");
-- Bir tashrifda bitta shifokorga bitta faol navbat
CREATE UNIQUE INDEX "encounter_one_active" ON "encounter"("visit_id", "doctor_id") WHERE "status" IN ('waiting', 'in_progress');

CREATE TABLE "encounter_draft" (
  "encounter_id" UUID PRIMARY KEY REFERENCES "encounter"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "doctor_id" UUID NOT NULL,
  "body_enc" TEXT NOT NULL,
  "updated_at" TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE "encounter_note" (
  "id" UUID PRIMARY KEY,
  "encounter_id" UUID NOT NULL REFERENCES "encounter"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "patient_id" UUID NOT NULL,
  "author_id" UUID NOT NULL,
  "body_enc" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "encounter_note_encounter_id_key" ON "encounter_note"("encounter_id");
CREATE INDEX "encounter_note_patient_id_idx" ON "encounter_note"("patient_id");

CREATE TABLE "diagnosis" (
  "id" UUID PRIMARY KEY,
  "note_id" UUID NOT NULL REFERENCES "encounter_note"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "patient_id" UUID NOT NULL,
  "body_enc" TEXT NOT NULL
);
CREATE INDEX "diagnosis_note_id_idx" ON "diagnosis"("note_id");

CREATE TABLE "prescription_item" (
  "id" UUID PRIMARY KEY,
  "note_id" UUID NOT NULL REFERENCES "encounter_note"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "patient_id" UUID NOT NULL,
  "body_enc" TEXT NOT NULL
);
CREATE INDEX "prescription_item_note_id_idx" ON "prescription_item"("note_id");

CREATE TABLE "referral" (
  "id" UUID PRIMARY KEY,
  "from_encounter_id" UUID NOT NULL REFERENCES "encounter"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "to_encounter_id" UUID NOT NULL REFERENCES "encounter"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "patient_id" UUID NOT NULL,
  "author_id" UUID NOT NULL,
  "reason_enc" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "referral_to_encounter_id_key" ON "referral"("to_encounter_id");
CREATE INDEX "referral_from_encounter_id_idx" ON "referral"("from_encounter_id");

CREATE TABLE "audit_log" (
  "id" BIGSERIAL PRIMARY KEY,
  "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "actor_id" UUID,
  "action" TEXT NOT NULL,
  "patient_id" UUID,
  "entity_id" TEXT,
  "detail" TEXT
);
CREATE INDEX "audit_log_patient_id_idx" ON "audit_log"("patient_id");
CREATE INDEX "audit_log_actor_id_idx" ON "audit_log"("actor_id");

-- Ikkinchi himoya qatlami: kodda xato boʻlsa ham baza begona shifokorga tibbiy yozuv bermaydi.
CREATE FUNCTION clinic_uid() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('app.user_id', true), '')::uuid $$;

-- Shifokor bemorni koʻradi: faol qabul (30 kungacha) yoki imzodan keyingi 30 kun.
CREATE FUNCTION clinic_sees(p uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS
$$ SELECT EXISTS (
  SELECT 1 FROM encounter e JOIN staff_user u ON u.id = e.doctor_id
  WHERE e.doctor_id = clinic_uid() AND e.patient_id = p AND u.active AND u.role = 'DOCTOR'
    AND ((e.status IN ('waiting', 'in_progress') AND e.created_at > now() - interval '30 days')
      OR (e.status = 'signed' AND e.signed_at > now() - interval '30 days'))
) $$;
REVOKE ALL ON FUNCTION clinic_sees(uuid) FROM PUBLIC;

ALTER TABLE "encounter_draft" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "encounter_note" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "diagnosis" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "prescription_item" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "referral" ENABLE ROW LEVEL SECURITY;

CREATE POLICY own_draft ON "encounter_draft" USING ("doctor_id" = clinic_uid())
  WITH CHECK ("doctor_id" = clinic_uid() AND EXISTS (SELECT 1 FROM "encounter" e WHERE e."id" = "encounter_id" AND e."doctor_id" = clinic_uid()));
CREATE POLICY see_note ON "encounter_note" FOR SELECT USING (clinic_sees("patient_id"));
CREATE POLICY add_note ON "encounter_note" FOR INSERT WITH CHECK ("author_id" = clinic_uid() AND clinic_sees("patient_id")
  AND EXISTS (SELECT 1 FROM "encounter" e WHERE e."id" = "encounter_id" AND e."doctor_id" = clinic_uid() AND e."patient_id" = "encounter_note"."patient_id"));
CREATE POLICY see_dx ON "diagnosis" FOR SELECT USING (clinic_sees("patient_id"));
CREATE POLICY add_dx ON "diagnosis" FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM "encounter_note" n WHERE n."id" = "note_id" AND n."author_id" = clinic_uid() AND n."patient_id" = "diagnosis"."patient_id"));
CREATE POLICY see_rx ON "prescription_item" FOR SELECT USING (clinic_sees("patient_id"));
CREATE POLICY add_rx ON "prescription_item" FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM "encounter_note" n WHERE n."id" = "note_id" AND n."author_id" = clinic_uid() AND n."patient_id" = "prescription_item"."patient_id"));
CREATE POLICY see_ref ON "referral" FOR SELECT USING (clinic_sees("patient_id"));
CREATE POLICY add_ref ON "referral" FOR INSERT WITH CHECK ("author_id" = clinic_uid()
  AND EXISTS (SELECT 1 FROM "encounter" e WHERE e."id" = "from_encounter_id" AND e."doctor_id" = clinic_uid() AND e."patient_id" = "referral"."patient_id"));

GRANT EXECUTE ON FUNCTION clinic_uid(), clinic_sees(uuid) TO clinic_app;
GRANT SELECT, INSERT, UPDATE ON "staff_user", "session", "patient", "visit", "encounter", "encounter_draft" TO clinic_app;
-- Faqat qoʻshish: oʻzgartirish va oʻchirish yoʻq
GRANT SELECT, INSERT ON "service_price", "encounter_note", "diagnosis", "prescription_item", "referral", "audit_log" TO clinic_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO clinic_app;
