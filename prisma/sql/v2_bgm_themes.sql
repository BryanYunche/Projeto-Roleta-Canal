-- SQLite, aplicado via `prisma db push`. Documento das colunas da v2.0.0.
ALTER TABLE "MemeAsset" ADD COLUMN "audioUrl" TEXT;
ALTER TABLE "MemeAsset" ADD COLUMN "defaultDurationMs" INTEGER NOT NULL DEFAULT 3500;
ALTER TABLE "MemeAsset" ADD COLUMN "audioDurationMs" REAL;
CREATE TABLE IF NOT EXISTS "FaixaMusica" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "nome" TEXT NOT NULL,
  "arquivoUrl" TEXT NOT NULL,
  "duracaoSegundos" REAL NOT NULL,
  "nativa" BOOLEAN NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE "RoletaConfig" ADD COLUMN "tema" TEXT NOT NULL DEFAULT 'ANIME';
ALTER TABLE "RoletaConfig" ADD COLUMN "modoMusica" TEXT NOT NULL DEFAULT 'SEM';
ALTER TABLE "RoletaConfig" ADD COLUMN "faixaId" TEXT;
ALTER TABLE "RoletaConfig" ADD COLUMN "volumeMusica" REAL NOT NULL DEFAULT 0.45;
ALTER TABLE "RoletaConfig" ADD COLUMN "fadeInSegundos" REAL NOT NULL DEFAULT 1.2;
ALTER TABLE "RoletaConfig" ADD COLUMN "fadeOutSegundos" REAL NOT NULL DEFAULT 1.4;
