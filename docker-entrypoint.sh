#!/bin/sh
set -e

# SQLite 单容器模式: DATABASE_URL 为 file: 前缀时用 db push 建表 + 幂等种子
case "$DATABASE_URL" in
  file:*)
    echo "SQLite mode: pushing schema..."
    DB_PATH="${DATABASE_URL#file:}"
    DB_DIR="$(dirname "$DB_PATH")"
    mkdir -p "$DB_DIR" 2>/dev/null || true
    npx prisma db push
    echo "Seeding game data (idempotent)..."
    npx tsx prisma/seed-games.ts || echo "seed skipped"
    ;;
  *)
    echo "Running Prisma migrations..."
    npx prisma migrate deploy
    ;;
esac

echo "Starting StarKids..."
exec "$@"
