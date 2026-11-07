import { z } from "zod";

const hex = z.string().trim().min(4).max(32);

export const itemInput = z.object({
  id: z.string().min(1).optional(),
  nome: z.string().trim().min(1).max(80),
  cor_fundo: hex,
  cor_letra: hex,
  tipo_letra: z.string().trim().min(1).max(40),
  peso: z.number().positive().max(1_000_000),
  meme_tag: z.string().trim().max(40).nullable().optional(),
});

export const categoriaInput = z.object({
  id: z.string().min(1).optional(),
  titulo: z.string().trim().min(1).max(80),
  icone: z.string().trim().min(1).max(16),
  cor_destaque: hex,
  itens: z.array(itemInput).min(1).max(40),
});

export const memeInput = z.object({
  titulo: z.string().trim().min(1).max(80),
  arquivo_url: z.string().trim().min(1).max(500),
  tipo_midia: z.enum(["IMAGE", "GIF", "VIDEO"]),
  tags: z.array(z.string().trim().min(1).max(40)).max(12),
});

export const roletaInput = z.object({
  id: z.string().min(1).optional(),
  nome_projeto: z.string().trim().min(1).max(80),
  cor_fundo_video: hex.default("#000000"),
  cor_letra_global: hex.default("#FFFFFF"),
  tempo_giro_segundos: z.number().positive().max(30).default(4.5),
  tempo_meme_segundos: z.number().positive().max(10).default(0.7),
  tempo_transicao_segundos: z.number().positive().max(15).default(0.8),
  tempo_ficha_final_segundos: z.number().positive().max(30).default(4),
  categoria_ids: z.array(z.string().min(1)).min(1).max(12),
});

export const simulateInput = z.object({
  seed: z.number().int().nonnegative().optional(),
});

export const renderInput = z.object({
  seed: z.number().int().nonnegative().optional(),
  fps: z.number().int().min(8).max(60).default(30),
});

export function cleanTag(tag: string | null | undefined) {
  const value = tag?.trim().toLowerCase() ?? "";
  return value.length ? value : null;
}
