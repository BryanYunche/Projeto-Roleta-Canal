#!/bin/sh
set -eu
mkdir -p /data /app/output/videos /app/public/uploads /app/output/narracao
cd /app
npx prisma db push --skip-generate
npx tsx prisma/seed.ts
exec npx next start -H 0.0.0.0 -p 3000
