import { assinaturaTake, simular } from "@/lib/roulette/engine";
import type { NarradorModel, OpcoesTake } from "@/lib/roulette/types";
import { getRoleta, listFaixas } from "@/server/catalog";
import { getNarrador, getTake } from "@/server/narradores";

/** Carrega take, roleta, narrador e a simulação do take (sem narração, só os resultados). */
export async function contextoDoTake(takeId: string, narradorId?: string | null) {
  const take = await getTake(takeId);
  if (!take) throw new ErroHttp("Take não encontrado.", 404);
  const roleta = await getRoleta(take.roletaId);
  if (!roleta) throw new ErroHttp("Roleta do take não encontrada.", 404);
  const id = narradorId ?? roleta.narrador?.id ?? take.narracao?.narradorId;
  const narrador: NarradorModel | null = id ? await getNarrador(id) : null;
  if (!narrador) throw new ErroHttp("Escolha um narrador para a roleta (aba Narrador e formulário da roleta).", 400);
  const faixas = await listFaixas();
  const opcoes: OpcoesTake = { ...take.opcoes, narracao: null };
  const sim = simular(roleta, take.seed, faixas, opcoes);
  return { take, roleta, narrador, sim, assinatura: assinaturaTake(take.seed, take.opcoes) };
}

export class ErroHttp extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}
