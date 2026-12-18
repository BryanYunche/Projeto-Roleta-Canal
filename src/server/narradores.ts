import { VOZ_GEMINI_PADRAO } from "@/lib/presets/vozesGemini";
import { VOZ_KOKORO_PADRAO } from "@/lib/presets/vozesKokoro";
import { prisma } from "@/lib/prisma";
import { EMOCOES, MOTORES_VOZ, type AmostraVoz, type Emocao, type MotorVoz, type Narracao, type NarradorModel, type OpcoesTake } from "@/lib/roulette/types";
import type { z } from "zod";
import type { narradorInput, takeSalvoInput } from "@/server/schemas";

type NarradorRow = { id: string; nome: string; personalidade: string; vozRefUrl: string | null; vozRefTexto: string | null; avatar: string; modelo3dUrl: string | null; motorVoz: string; vozGemini: string; vozKokoro: string; vozes: string };

function lerAvatar(texto: string): Partial<Record<Emocao, string>> {
  try {
    const bruto = JSON.parse(texto || "{}") as Record<string, unknown>;
    return Object.fromEntries(EMOCOES.flatMap((emocao) => (typeof bruto[emocao] === "string" && bruto[emocao] ? [[emocao, bruto[emocao] as string]] : [])));
  } catch {
    return {};
  }
}

function lerVozes(texto: string): Partial<Record<Emocao, AmostraVoz>> {
  try {
    const bruto = JSON.parse(texto || "{}") as Record<string, Partial<AmostraVoz> | undefined>;
    return Object.fromEntries(EMOCOES.flatMap((emocao) => (bruto[emocao]?.url ? [[emocao, { url: bruto[emocao].url, texto: bruto[emocao].texto ?? "" }]] : [])));
  } catch {
    return {};
  }
}

export function toNarrador(row: NarradorRow): NarradorModel {
  return { id: row.id, nome: row.nome, personalidade: row.personalidade, vozRefUrl: row.vozRefUrl, vozRefTexto: row.vozRefTexto, avatar: lerAvatar(row.avatar), modelo3dUrl: row.modelo3dUrl, motorVoz: MOTORES_VOZ.includes(row.motorVoz as MotorVoz) ? (row.motorVoz as MotorVoz) : "auto", vozGemini: row.vozGemini, vozKokoro: row.vozKokoro || VOZ_KOKORO_PADRAO, vozes: lerVozes(row.vozes) };
}

export function narradorJson(narrador: NarradorModel) {
  return {
    id: narrador.id,
    nome: narrador.nome,
    personalidade: narrador.personalidade,
    voz_ref_url: narrador.vozRefUrl,
    voz_ref_texto: narrador.vozRefTexto,
    avatar: narrador.avatar,
    modelo3d_url: narrador.modelo3dUrl ?? null,
    motor_voz: narrador.motorVoz ?? "auto",
    voz_gemini: narrador.vozGemini ?? VOZ_GEMINI_PADRAO,
    voz_kokoro: narrador.vozKokoro ?? VOZ_KOKORO_PADRAO,
    vozes: narrador.vozes ?? {},
  };
}

function dadosNarrador(input: z.infer<typeof narradorInput>) {
  return {
    nome: input.nome,
    personalidade: input.personalidade,
    vozRefUrl: input.voz_ref_url ?? null,
    vozRefTexto: input.voz_ref_texto ?? null,
    avatar: JSON.stringify(input.avatar ?? {}),
    modelo3dUrl: input.modelo3d_url || null,
    motorVoz: input.motor_voz,
    vozGemini: input.voz_gemini,
    vozKokoro: input.voz_kokoro,
    vozes: JSON.stringify(input.vozes ?? {}),
  };
}

export async function listNarradores() {
  const rows = await prisma.narrador.findMany({ orderBy: { nome: "asc" } });
  return rows.map(toNarrador);
}

export async function getNarrador(id: string) {
  const row = await prisma.narrador.findUnique({ where: { id } });
  return row ? toNarrador(row) : null;
}

export async function createNarrador(input: z.infer<typeof narradorInput>) {
  return toNarrador(await prisma.narrador.create({ data: dadosNarrador(input) }));
}

export async function updateNarrador(id: string, input: z.infer<typeof narradorInput>) {
  return toNarrador(await prisma.narrador.update({ where: { id }, data: dadosNarrador(input) }));
}

export async function deleteNarrador(id: string) {
  await prisma.narrador.delete({ where: { id } });
}

// ---------- Takes ----------

export type TakeModel = { id: string; roletaId: string; seed: number; opcoes: OpcoesTake; narracao: Narracao | null };

type TakeRow = { id: string; roletaId: string; seed: number; opcoes: string; narracao: string | null };

function toTake(row: TakeRow): TakeModel {
  const opcoes = JSON.parse(row.opcoes || "{}") as OpcoesTake;
  const narracao = row.narracao ? (JSON.parse(row.narracao) as Narracao) : null;
  return { id: row.id, roletaId: row.roletaId, seed: row.seed, opcoes: { ...opcoes, narracao }, narracao };
}

export function takeJson(take: TakeModel) {
  return {
    id: take.id,
    roleta_id: take.roletaId,
    seed: take.seed,
    opcoes: {
      forcados: take.opcoes.forcados ?? {},
      imagem_final_url: take.opcoes.imagemFinalUrl ?? null,
    },
    narracao: take.narracao,
  };
}

function dadosTake(input: z.infer<typeof takeSalvoInput>) {
  return {
    seed: input.seed,
    opcoes: JSON.stringify({ forcados: input.forcados ?? {}, imagemFinalUrl: input.imagem_final_url ?? null }),
    ...(input.narracao !== undefined ? { narracao: input.narracao ? JSON.stringify(input.narracao) : null } : {}),
  };
}

export async function createTake(roletaId: string, input: z.infer<typeof takeSalvoInput>) {
  return toTake(await prisma.take.create({ data: { roletaId, ...dadosTake(input) } }));
}

export async function listTakes(roletaId?: string) {
  const rows = await prisma.take.findMany({ where: roletaId ? { roletaId } : undefined, orderBy: { createdAt: "desc" } });
  return rows.map(toTake);
}

export async function getTake(id: string) {
  const row = await prisma.take.findUnique({ where: { id } });
  return row ? toTake(row) : null;
}

export async function updateTake(id: string, input: z.infer<typeof takeSalvoInput>) {
  return toTake(await prisma.take.update({ where: { id }, data: dadosTake(input) }));
}

export async function deleteTake(id: string) {
  await prisma.take.delete({ where: { id } });
}

export async function salvarNarracao(id: string, narracao: Narracao | null) {
  return toTake(await prisma.take.update({ where: { id }, data: { narracao: narracao ? JSON.stringify(narracao) : null } }));
}
