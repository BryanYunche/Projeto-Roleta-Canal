import { mkdir, readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";

export const PASTA_VIDEOS = path.join(process.cwd(), "output", "videos");

export function nomeDeVideo(filename: string) {
  return /^[\w.-]+\.mp4$/.test(filename) && !filename.includes("..");
}

export type VideoSalvo = {
  nome: string;
  bytes: number;
  criado_em: string;
  download_url: string;
  reproduzir_url: string;
};

export async function listarVideos(): Promise<VideoSalvo[]> {
  await mkdir(PASTA_VIDEOS, { recursive: true });
  const nomes = await readdir(PASTA_VIDEOS);
  const videos: VideoSalvo[] = [];
  for (const nome of nomes) {
    if (!nomeDeVideo(nome)) continue;
    const info = await stat(path.join(PASTA_VIDEOS, nome));
    if (!info.isFile()) continue;
    videos.push({
      nome,
      bytes: info.size,
      criado_em: info.mtime.toISOString(),
      download_url: `/api/v1/videos/${encodeURIComponent(nome)}`,
      reproduzir_url: `/api/v1/videos/${encodeURIComponent(nome)}?inline=1`,
    });
  }
  videos.sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1));
  return videos;
}

export async function apagarVideo(filename: string) {
  if (!nomeDeVideo(filename)) throw new Error("Arquivo inválido.");
  await unlink(path.join(PASTA_VIDEOS, filename));
}
