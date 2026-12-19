# Image aplikasi untuk docker-compose.yml. Ada dua target:
# - runtime: hanya hasil build dan dependensi production, dijalankan dengan Bun. Kecil dan hemat RAM.
# - tools:   kode lengkap dengan devDependencies, untuk migrasi (drizzle-kit) dan seed sebelum aplikasi menyala.
# Di dalam image tidak ada Node.js. Perintah `node` diarahkan Bun ke dirinya sendiri, jadi Vite dan drizzle-kit
# juga berjalan di Bun.
FROM oven/bun:1.4.2-slim AS base
WORKDIR /app

FROM base AS deps
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM deps AS tools
COPY . .
RUN bun --bun run build

FROM base AS prod-deps
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production --ignore-scripts

FROM base AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    UPLOAD_DIR=/app/uploads
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=tools /app/build ./build
COPY package.json ./
USER bun
EXPOSE 3000
CMD ["bun", "build/index.js"]
