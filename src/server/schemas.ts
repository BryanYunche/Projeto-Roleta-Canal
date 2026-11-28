import { z } from "zod";
import { LIMITE_ROTULO } from "@/lib/color/shade";

const hex = z.string().trim().min(4).max(32);

export const itemInput = z.object({
  id: z.string().min(1).optional(),
  nome: z.string().trim().min(1).max(LIMITE_ROTULO),
  cor_fundo: hex,
  cor_letra: hex,
  tipo_letra: z.string().trim().min(1).max(40),
  peso: z.number().min(2).max(1000),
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
  audio_url: z.string().trim().max(500).nullable().optional(),
  default_duration_ms: z.number().int().min(200).max(20000).default(3500),
  audio_duration_ms: z.number().positive().max(120000).nullable().optional(),
});

export const trackInput = z.object({
  nome: z.string().trim().min(1).max(80),
  arquivo_url: z.string().trim().min(1).max(500),
  duracao_segundos: z.number().positive().max(600),
  nativa: z.boolean().optional(),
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
  tema: z.enum(["RPG", "ANIME", "MITOLOGIA", "TOON", "Y2K"]).default("ANIME"),
  modo_musica: z.enum(["FIXA", "ALEATORIA", "SEM"]).default("SEM"),
  faixa_id: z.string().min(1).nullable().optional(),
  volume_musica: z.number().min(0).max(1).default(0.45),
  fade_in_segundos: z.number().min(0).max(8).default(1.2),
  fade_out_segundos: z.number().min(0).max(8).default(1.4),
  estilo_tick: z.enum(["MADEIRA", "SINO", "DIGITAL", "ARCADE", "CRISTAL", "TAMBOR", "MOEDA", "HARPA", "GOTA", "MUDO"]).default("MADEIRA"),
  volume_tick: z.number().min(0).max(1).default(0.55),
  gap_tick_segundos: z.number().min(0).max(0.4).default(0.055),
  estilo_selecao: z.enum(["IMPACTO", "FANFARRA", "CRISTAL", "HARPA", "CORO", "MOEDA", "SINO", "VITORIA", "MUDO"]).default("IMPACTO"),
  volume_selecao: z.number().min(0).max(1).default(0.7),
  revelacao_ativa: z.boolean().default(false),
  titulo_revelacao: z.string().trim().max(60).default("E o resultado é…"),
  prompt_revelacao: z.string().trim().max(1500).nullable().optional(),
  tempo_revelacao_segundos: z.number().min(0.5).max(20).default(4.5),
});

/** Escolhas de um take, aceitas por simulate e render. */
const takeInput = {
  seed: z.number().int().nonnegative().optional(),
  forcados: z.record(z.string().min(1), z.string().min(1)).optional(),
  memes_forcados: z.record(z.string().min(1), z.string().min(1)).optional(),
  imagem_final_url: z.string().trim().max(500).nullable().optional(),
};

export const simulateInput = z.object(takeInput);

export const renderInput = z.object({
  ...takeInput,
  fps: z.number().int().min(8).max(60).default(30),
});

export function cleanTag(tag: string | null | undefined) {
  const value = tag?.trim().toLowerCase() ?? "";
  return value.length ? value : null;
}
