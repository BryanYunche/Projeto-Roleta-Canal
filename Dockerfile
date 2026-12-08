FROM node:22-bookworm

WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
ENV DATABASE_URL=file:/tmp/roleta-build.db

RUN npx prisma generate \
 && npm run build \
 && npx playwright install --with-deps chromium \
 && chmod +x scripts/docker-entrada.sh

EXPOSE 3000
ENTRYPOINT ["scripts/docker-entrada.sh"]
