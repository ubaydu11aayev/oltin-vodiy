#!/bin/sh
# Faqat yangi baza yaratilganda ishlaydi: jadval egasi boʻlmagan ilova roli.
set -eu
psql -v ON_ERROR_STOP=1 -v pw="$PG_APP_PASSWORD" --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
CREATE ROLE clinic_app LOGIN PASSWORD :'pw';
SQL
