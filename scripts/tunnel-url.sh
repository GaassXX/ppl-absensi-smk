#!/usr/bin/env bash
# Menampilkan alamat HTTPS quick tunnel dari container `tunnel` di docker-compose.yml.
# Pemakaian: bun run docker:url   (menunggu sampai 60 detik jika tunnel baru menyala)
set -euo pipefail

cd "$(dirname "$0")/.."

for _ in $(seq 60); do
  # Setiap kali cloudflared menyala, alamatnya berganti. Log container yang dinyalakan ulang (bukan dibuat ulang) masih
  # berisi alamat lama, jadi hanya log sejak container terakhir dinyalakan yang dibaca.
  started="$(docker inspect -f '{{.State.StartedAt}}' absensi-tunnel 2>/dev/null || true)"
  url=""
  if [ -n "$started" ]; then
    url="$(docker logs --since "$started" absensi-tunnel 2>&1 | grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' | tail -1 || true)"
  fi
  if [ -n "$url" ]; then
    echo "Alamat aplikasi: $url"
    echo "Buka alamat ini di laptop dan HP. Alamat localhost tidak bisa dipakai untuk aplikasi di Docker."
    exit 0
  fi
  sleep 1
done

echo "Alamat tunnel belum muncul. Cek dengan: docker compose ps, lalu docker compose logs tunnel" >&2
exit 1
