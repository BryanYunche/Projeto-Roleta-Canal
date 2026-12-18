import { z } from "zod";
import { LIMITE_ROTULO } from "@/lib/color/shade";

const hex = z.string().trim().min(4).max(32);

export const itemInput = z.object({
  id: z.string().min(1).optional(),
  nome: z.string().trim().min(1).max(LIMITE_ROTULO),
  descricao: z.string().trim().max(300).default(""),
  cor_fundo: hex,
  cor_letra: hex,
  tipo_letra: z.string().trim().min(1).max(40),
  peso: z.number().min(2).max(1000),
});

export const categoriaInput = z.object({
  id: z.string().min(1).optional(),
  titulo: z.string().trim().min(1).max(80),
  descricao: z.string().trim().max(300).default(""),
  icone: z.string().trim().min(1).max(16),
  cor_destaque: hex,
  itens: z.array(itemInput).min(1).max(40),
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
  descricao: z.string().trim().max(1000).default(""),
  cor_fundo_video: hex.default("#000000"),
  cor_letra_global: hex.default("#FFFFFF"),
  tempo_giro_segundos: z.number().positive().max(30).default(4.5),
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
  narrador_id: z.string().min(1).nullable().optional(),
  revelacao_ativa: z.boolean().default(false),
  titulo_revelacao: z.string().trim().max(60).default("E o resultado é…"),
  prompt_revelacao: z.string().trim().max(1500).nullable().optional(),
  tempo_revelacao_segundos: z.number().min(0.5).max(20).default(4.5),
});

/** Escolhas de um take, aceitas por simulate e render. */
const takeInput = {
  seed: z.number().int().nonnegative().optional(),
  forcados: z.record(z.string().min(1), z.string().min(1)).optional(),
  imagem_final_url: z.string().trim().max(500).nullable().optional(),
};

export const simulateInput = z.object(takeInput);

const emocao = z.enum(["neutro", "hype", "choque", "rindo", "triste", "suspense"]);

export const narradorInput = z.object({
  nome: z.string().trim().min(1).max(60),
  personalidade: z.string().trim().min(10).max(4000),
  voz_ref_url: z.string().trim().max(500).nullable().optional(),
  voz_ref_texto: z.string().trim().max(1000).nullable().optional(),
  avatar: z.record(emocao, z.string().trim().max(500)).optional(),
  modelo3d_url: z.string().trim().max(500).nullable().optional(),
  motor_voz: z.enum(["auto", "kokoro", "gemini", "emocao"]).default("auto"),
  voz_gemini: z.string().trim().min(1).max(60).default("Puck"),
  voz_kokoro: z.string().trim().min(1).max(40).default("pf_dora"),
  vozes: z.record(emocao, z.object({ url: z.string().trim().min(1).max(500), texto: z.string().trim().max(1000).default("") })).optional(),
});

export const falaInput = z.object({
  momento: z.enum(["abertura", "antecipacao", "reacao", "final"]),
  index: z.number().int().min(0).max(20).optional(),
  texto: z.string().trim().max(400),
  emocao,
  audioUrl: z.string().max(500).nullable().optional(),
  duracaoMs: z.number().min(0).max(60000).nullable().optional(),
  envelope: z.array(z.number().min(0).max(1)).max(2000).nullable().optional(),
  boca: z.array(z.object({ t: z.number().min(0), forma: z.enum(["A", "B", "C", "D", "E", "F", "G", "H", "X"]) })).max(2000).nullable().optional(),
});

export const narracaoInput = z.object({
  narradorId: z.string().min(1),
  assinatura: z.string(),
  falas: z.array(falaInput).max(60),
});

/** Take salvo: seed, escolhas e, opcionalmente, a narração. */
export const takeSalvoInput = z.object({
  seed: z.number().int().nonnegative(),
  forcados: z.record(z.string().min(1), z.string().min(1)).optional(),
  imagem_final_url: z.string().trim().max(500).nullable().optional(),
  narracao: narracaoInput.nullable().optional(),
});

export const renderInput = z.object({
  ...takeInput,
  /** Take salvo: seed, escolhas e narração vêm dele. */
  take_id: z.string().min(1).optional(),
  fps: z.number().int().min(8).max(60).default(30),
});
