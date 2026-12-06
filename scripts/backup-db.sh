#!/usr/bin/env bash
# Backup database PostgreSQL (S3-09, NFR-04), dan folder lampiran surat izin (I4-16).
#
# Pemakaian:
#   ./scripts/backup-db.sh                 # simpan ke ./backups, simpan 14 backup terakhir
#   BACKUP_DIR=/mnt/backup KEEP=30 ./scripts/backup-db.sh
#
# Butuh `pg_dump` (paket postgresql-client) ATAU container database dari docker-compose.yml.
# Membaca DATABASE_URL dan UPLOAD_DIR dari environment atau file .env.
# Lampiran disimpan sebagai lampiran-<waktu>.tar.gz di folder yang sama. Untuk memulihkan:
#   tar -xzf backups/lampiran-<waktu>.tar.gz -C <folder induk UPLOAD_DIR>
set -euo pipefail

cd "$(dirname "$0")/.."
BACKUP_DIR="${BACKUP_DIR:-./backups}"
KEEP="${KEEP:-14}"

if [ -z "${DATABASE_URL:-}" ] && [ -f .env ]; then
  DATABASE_URL="$(grep -E '^DATABASE_URL=' .env | head -1 | cut -d= -f2- | tr -d '"')"
fi
if [ -z "${UPLOAD_DIR:-}" ] && [ -f .env ]; then
  UPLOAD_DIR="$(grep -E '^UPLOAD_DIR=' .env | head -1 | cut -d= -f2- | tr -d '"' || true)"
fi
UPLOAD_DIR="${UPLOAD_DIR:-uploads}"
if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL tidak ditemukan." >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
FILE="$BACKUP_DIR/absensi-$STAMP.dump"

if command -v pg_dump >/dev/null 2>&1; then
  pg_dump --format=custom --no-owner --file="$FILE" "$DATABASE_URL"
else
  # Tanpa pg_dump di komputer: jalankan pg_dump di dalam container database.
  ENGINE="$(command -v docker || command -v podman || true)"
  if [ -z "$ENGINE" ]; then
    echo "pg_dump, docker, atau podman tidak ditemukan." >&2
    exit 1
  fi
  DB_NAME="$(echo "$DATABASE_URL" | sed -E 's#.*/([^/?]+)(\?.*)?$#\1#')"
  DB_USER="$(echo "$DATABASE_URL" | sed -E 's#^[a-z]+://([^:@]+).*#\1#')"
  "$ENGINE" exec absensi-db pg_dump --format=custom --no-owner -U "$DB_USER" "$DB_NAME" > "$FILE"
fi

echo "Backup tersimpan: $FILE ($(du -h "$FILE" | cut -f1))"

# Lampiran surat izin. Lampiran yang sudah dihapus karena masa simpan habis tidak ikut lagi di backup baru,
# tetapi masih ada di backup lama sampai backup itu ikut terhapus di bawah.
if [ -d "$UPLOAD_DIR" ]; then
  ARCHIVE="$BACKUP_DIR/lampiran-$STAMP.tar.gz"
  tar -czf "$ARCHIVE" -C "$(dirname "$UPLOAD_DIR")" "$(basename "$UPLOAD_DIR")"
  echo "Lampiran tersimpan: $ARCHIVE ($(du -h "$ARCHIVE" | cut -f1))"
fi

# Hapus backup lama, simpan $KEEP terbaru.
ls -1t "$BACKUP_DIR"/absensi-*.dump 2>/dev/null | tail -n +"$((KEEP + 1))" | xargs -r rm --
ls -1t "$BACKUP_DIR"/lampiran-*.tar.gz 2>/dev/null | tail -n +"$((KEEP + 1))" | xargs -r rm --
