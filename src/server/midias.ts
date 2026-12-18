import { readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { apagarVideo, listarVideos, nomeDeVideo } from "@/server/videos";

const RAIZ_UPLOADS = path.join(process.cwd(), "public", "uploads");

export type MidiaSalva = {
  tipo: "video" | "audio" | "imagem" | "modelo" | "outro";
  nome: string;
  caminho: string;
  bytes: number;
  criado_em: string;
  download_url: string;
};

function tipoDoArquivo(nome: string): MidiaSalva["tipo"] {
  const ext = path.extname(nome).toLowerCase();
  if (ext === ".mp4" || ext === ".webm") return "video";
  if ([".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac", ".opus"].includes(ext)) return "audio";
  if ([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"].includes(ext)) return "imagem";
  if (ext === ".vrm") return "modelo";
  return "outro";
}

async function varrer(dir: string, relativo: string, saida: MidiaSalva[]) {
  let nomes: string[];
  try {
    nomes = await readdir(dir);
  } catch {
    return;
  }
  for (const nome of nomes) {
    if (nome.startsWith(".")) continue;
    const full = path.join(dir, nome);
    const info = await stat(full);
    const caminho = relativo ? `${relativo}/${nome}` : nome;
    if (info.isDirectory()) {
      await varrer(full, caminho, saida);
      continue;
    }
    if (!info.isFile()) continue;
    saida.push({
      tipo: tipoDoArquivo(nome),
      nome,
      caminho,
      bytes: info.size,
      criado_em: info.mtime.toISOString(),
      download_url: `/api/v1/arquivos/${caminho.split("/").map(encodeURIComponent).join("/")}`,
    });
  }
}

/** Vídeos da galeria e arquivos de public/uploads (narração, avatar, imagem da revelação). */
export async function listarMidias(): Promise<MidiaSalva[]> {
  const videos = (await listarVideos()).map((video) => ({
    tipo: "video" as const,
    nome: video.nome,
    caminho: video.nome,
    bytes: video.bytes,
    criado_em: video.criado_em,
    download_url: video.download_url,
  }));
  const uploads: MidiaSalva[] = [];
  await varrer(RAIZ_UPLOADS, "", uploads);
  return [...videos, ...uploads].sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1));
}

function caminhoUpload(caminho: string) {
  const partes = caminho.replace(/\\/g, "/").split("/").filter(Boolean);
  if (partes.length === 0 || partes.some((parte) => parte === ".." || parte.includes("\0"))) {
    throw new Error("Caminho inválido.");
  }
  const full = path.resolve(RAIZ_UPLOADS, ...partes);
  if (full !== RAIZ_UPLOADS && !full.startsWith(`${RAIZ_UPLOADS}${path.sep}`)) throw new Error("Caminho inválido.");
  return full;
}

/** Apaga um MP4 da galeria (nome .mp4) ou um arquivo de public/uploads (caminho relativo). */
export async function apagarMidia(caminho: string) {
  const limpo = caminho.trim().replace(/\\/g, "/");
  if (nomeDeVideo(limpo)) {
    await apagarVideo(limpo);
    return { ok: true, caminho: limpo };
  }
  const full = caminhoUpload(limpo);
  await unlink(full);
  const meta = full.endsWith(".mp3") ? full.replace(/\.mp3$/, ".json") : "";
  if (meta) await unlink(meta).catch(() => undefined);
  return { ok: true, caminho: limpo };
}
