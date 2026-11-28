import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { decorateItems, estimarDuracao, simular, textoRevelacao } from "@/lib/roulette/engine";
import { coresSolidas } from "@/lib/color/shade";
import type { CategoriaModel, FaixaModel, ItemModel, MemeModel, OpcoesTake, RoletaModel } from "@/lib/roulette/types";
import { cleanTag, type categoriaInput, type itemInput, type memeInput, type roletaInput } from "@/server/schemas";
import type { z } from "zod";

const memeInclude = { tags: { include: { tag: true }, orderBy: { tag: { nome: "asc" as const } } } };
const categoriaInclude = { itens: { orderBy: { ordem: "asc" as const } } };

type ItemRow = Prisma.ItemAtributoGetPayload<object>;
type CategoriaRow = Prisma.CategoriaAtributoGetPayload<{ include: typeof categoriaInclude }>;
type MemeRow = Prisma.MemeAssetGetPayload<{ include: typeof memeInclude }>;

function toItem(row: ItemRow): Omit<ItemModel, "chance" | "proporcao" | "angulo"> {
  return {
    id: row.id,
    nome: row.nome,
    corFundo: row.corFundo,
    corLetra: row.corLetra,
    tipoLetra: row.tipoLetra,
    peso: row.peso,
    memeTag: row.memeTag,
  };
}

function pintarItens<T extends { corFundo: string; corLetra: string }>(itens: T[]) {
  const cores = coresSolidas(itens.length);
  return itens.map((item, index) => ({ ...item, corFundo: cores[index].corFundo, corLetra: cores[index].corLetra }));
}

function toCategoria(row: CategoriaRow, curva: number): CategoriaModel {
  return {
    id: row.id,
    titulo: row.titulo,
    icone: row.icone,
    corDestaque: row.corDestaque,
    itens: decorateItems(pintarItens(row.itens.map(toItem)), curva),
  };
}

function toMeme(row: MemeRow): MemeModel {
  return {
    id: row.id,
    titulo: row.titulo,
    arquivoUrl: row.arquivoUrl,
    tipoMidia: row.tipoMidia,
    tags: row.tags.map((link) => link.tag.nome),
    audioUrl: row.audioUrl,
    defaultDurationMs: row.defaultDurationMs,
    audioDurationMs: row.audioDurationMs,
  };
}

export function itemJson(item: ItemModel) {
  return {
    id: item.id,
    nome: item.nome,
    cor_fundo: item.corFundo,
    cor_letra: item.corLetra,
    tipo_letra: item.tipoLetra,
    peso: item.peso,
    meme_tag: item.memeTag,
    chance_de_drop: round(item.chance, 6),
    chance_percent: round(item.proporcao * 100, 3),
    proporcao: round(item.proporcao, 6),
    angulo: round(item.angulo, 4),
  };
}

export function categoriaJson(categoria: CategoriaModel) {
  return {
    id: categoria.id,
    titulo: categoria.titulo,
    icone: categoria.icone,
    cor_destaque: categoria.corDestaque,
    itens: categoria.itens.map(itemJson),
  };
}

export function memeJson(meme: MemeModel) {
  return {
    id: meme.id,
    titulo: meme.titulo,
    arquivo_url: meme.arquivoUrl,
    tipo_midia: meme.tipoMidia,
    tags: meme.tags,
    audio_url: meme.audioUrl,
    default_duration_ms: meme.defaultDurationMs,
    audio_duration_ms: meme.audioDurationMs,
  };
}

function round(value: number, digits: number) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export async function listMemes(tag?: string | null) {
  const rows = await prisma.memeAsset.findMany({
    where: tag ? { tags: { some: { tag: { nome: tag } } } } : undefined,
    include: memeInclude,
    orderBy: { titulo: "asc" },
  });
  return rows.map(toMeme);
}

export async function tagCounts() {
  const tags = await prisma.tag.findMany({
    include: { _count: { select: { memes: true } } },
    orderBy: { nome: "asc" },
  });
  return tags.map((tag) => ({ tag: tag.nome, total: tag._count.memes }));
}

async function syncTags(memeId: string, tags: string[]) {
  const nomes = [...new Set(tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
  await prisma.memeTag.deleteMany({ where: { memeId } });
  for (const nome of nomes) {
    const tag = await prisma.tag.upsert({ where: { nome }, update: {}, create: { nome } });
    await prisma.memeTag.create({ data: { memeId, tagId: tag.id } });
  }
}

export async function createMeme(input: z.infer<typeof memeInput>) {
  const row = await prisma.memeAsset.create({
    data: {
      titulo: input.titulo,
      arquivoUrl: input.arquivo_url,
      tipoMidia: input.tipo_midia,
      audioUrl: input.audio_url || null,
      defaultDurationMs: input.default_duration_ms,
      audioDurationMs: input.audio_duration_ms ?? null,
    },
    include: memeInclude,
  });
  await syncTags(row.id, input.tags);
  return toMeme((await prisma.memeAsset.findUniqueOrThrow({ where: { id: row.id }, include: memeInclude })) as MemeRow);
}

export async function updateMeme(id: string, input: z.infer<typeof memeInput>) {
  await prisma.memeAsset.update({
    where: { id },
    data: {
      titulo: input.titulo,
      arquivoUrl: input.arquivo_url,
      tipoMidia: input.tipo_midia,
      audioUrl: input.audio_url || null,
      defaultDurationMs: input.default_duration_ms,
      audioDurationMs: input.audio_duration_ms ?? null,
    },
  });
  await syncTags(id, input.tags);
  return toMeme(await prisma.memeAsset.findUniqueOrThrow({ where: { id }, include: memeInclude }));
}

export async function deleteMeme(id: string) {
  await prisma.memeAsset.delete({ where: { id } });
}

export async function lerCurvaChance() {
  const row = await prisma.ajusteEstudio.findUnique({ where: { id: 1 } });
  if (row) return row.curvaChance;
  const criado = await prisma.ajusteEstudio.create({ data: { id: 1, curvaChance: 50 } });
  return criado.curvaChance;
}

export async function salvarCurvaChance(curva: number) {
  const valor = Math.round(Math.min(100, Math.max(0, curva)));
  await prisma.ajusteEstudio.upsert({
    where: { id: 1 },
    update: { curvaChance: valor },
    create: { id: 1, curvaChance: valor },
  });
  return valor;
}

export async function listCategorias() {
  const [rows, curva] = await Promise.all([
    prisma.categoriaAtributo.findMany({ include: categoriaInclude, orderBy: { titulo: "asc" } }),
    lerCurvaChance(),
  ]);
  return rows.map((row) => toCategoria(row, curva));
}

async function writeItens(categoriaId: string, itens: z.infer<typeof itemInput>[]) {
  const kept = itens.map((item) => item.id).filter((id): id is string => Boolean(id));
  const cores = coresSolidas(itens.length);
  await prisma.itemAtributo.deleteMany({
    where: { categoriaId, id: kept.length ? { notIn: kept } : undefined },
  });
  for (let ordem = 0; ordem < itens.length; ordem++) {
    const item = itens[ordem];
    const tom = cores[ordem];
    const data = {
      ordem,
      nome: item.nome,
      corFundo: tom.corFundo,
      corLetra: tom.corLetra,
      tipoLetra: item.tipo_letra,
      peso: item.peso,
      memeTag: cleanTag(item.meme_tag),
    };
    if (item.id) {
      await prisma.itemAtributo.update({ where: { id: item.id }, data });
    } else {
      await prisma.itemAtributo.create({ data: { ...data, categoriaId } });
    }
  }
}

export async function createCategoria(input: z.infer<typeof categoriaInput>) {
  const row = await prisma.categoriaAtributo.create({
    data: { titulo: input.titulo, icone: input.icone, corDestaque: input.cor_destaque },
  });
  await writeItens(row.id, input.itens);
  return getCategoria(row.id);
}

export async function updateCategoria(id: string, input: z.infer<typeof categoriaInput>) {
  await prisma.categoriaAtributo.update({
    where: { id },
    data: { titulo: input.titulo, icone: input.icone, corDestaque: input.cor_destaque },
  });
  await writeItens(id, input.itens);
  return getCategoria(id);
}

export async function getCategoria(id: string) {
  const row = await prisma.categoriaAtributo.findUnique({ where: { id }, include: categoriaInclude });
  return row ? toCategoria(row, await lerCurvaChance()) : null;
}

export async function deleteCategoria(id: string) {
  await prisma.categoriaAtributo.delete({ where: { id } });
}

async function loadRoletaRow(id: string) {
  return prisma.roletaConfig.findUnique({
    where: { id },
    include: {
      categorias: {
        orderBy: { ordem: "asc" },
        include: { categoria: { include: categoriaInclude } },
      },
      faixa: true,
    },
  });
}

function toRoleta(row: NonNullable<Awaited<ReturnType<typeof loadRoletaRow>>>, curva: number): RoletaModel {
  return {
    id: row.id,
    nomeProjeto: row.nomeProjeto,
    corFundoVideo: row.corFundoVideo,
    corLetraGlobal: row.corLetraGlobal,
    tempoGiroSegundos: row.tempoGiroSegundos,
    tempoMemeSegundos: row.tempoMemeSegundos,
    tempoTransicaoSegundos: row.tempoTransicaoSegundos,
    tempoFichaFinalSegundos: row.tempoFichaFinalSegundos,
    tema: row.tema,
    modoMusica: row.modoMusica,
    faixaId: row.faixaId,
    volumeMusica: row.volumeMusica,
    fadeInSegundos: row.fadeInSegundos,
    fadeOutSegundos: row.fadeOutSegundos,
    estiloTick: row.estiloTick,
    volumeTick: row.volumeTick,
    gapTickSegundos: row.gapTickSegundos,
    estiloSelecao: row.estiloSelecao,
    volumeSelecao: row.volumeSelecao,
    revelacaoAtiva: row.revelacaoAtiva,
    tituloRevelacao: row.tituloRevelacao,
    promptRevelacao: row.promptRevelacao,
    tempoRevelacaoSegundos: row.tempoRevelacaoSegundos,
    categorias: row.categorias.map((link) => toCategoria(link.categoria, curva)),
  };
}

export async function listRoletas() {
  const rows = await prisma.roletaConfig.findMany({
    include: {
      categorias: {
        orderBy: { ordem: "asc" },
        include: { categoria: { include: categoriaInclude } },
      },
      faixa: true,
    },
    orderBy: { updatedAt: "desc" },
  });
  const [memes, curva] = await Promise.all([listMemes(), lerCurvaChance()]);
  return rows.map((row) => ({ model: toRoleta(row, curva), memes }));
}

export async function getRoleta(id: string) {
  const row = await loadRoletaRow(id);
  if (!row) return null;
  return toRoleta(row, await lerCurvaChance());
}

export function roletaJson(roleta: RoletaModel, memes: MemeModel[]) {
  const estimativa = estimarDuracao(roleta, memes);
  return {
    id: roleta.id,
    nome_projeto: roleta.nomeProjeto,
    cor_fundo_video: roleta.corFundoVideo,
    cor_letra_global: roleta.corLetraGlobal,
    tempo_giro_segundos: roleta.tempoGiroSegundos,
    tempo_meme_segundos: roleta.tempoMemeSegundos,
    tempo_transicao_segundos: roleta.tempoTransicaoSegundos,
    tempo_ficha_final_segundos: roleta.tempoFichaFinalSegundos,
    tema: roleta.tema,
    modo_musica: roleta.modoMusica,
    faixa_id: roleta.faixaId,
    volume_musica: roleta.volumeMusica,
    fade_in_segundos: roleta.fadeInSegundos,
    fade_out_segundos: roleta.fadeOutSegundos,
    estilo_tick: roleta.estiloTick,
    volume_tick: roleta.volumeTick,
    gap_tick_segundos: roleta.gapTickSegundos,
    estilo_selecao: roleta.estiloSelecao,
    volume_selecao: roleta.volumeSelecao,
    revelacao_ativa: roleta.revelacaoAtiva,
    titulo_revelacao: roleta.tituloRevelacao,
    prompt_revelacao: roleta.promptRevelacao,
    tempo_revelacao_segundos: roleta.tempoRevelacaoSegundos,
    categorias: roleta.categorias.map(categoriaJson),
    duracao_estimada: {
      atributos: estimativa.atributos,
      atributos_com_tag_ativa: estimativa.atributosComTagAtiva,
      tempo_base_segundos: round(estimativa.tempoBase, 3),
      tempo_maximo_segundos: round(estimativa.tempoMaximo, 3),
    },
  };
}

async function assertCategorias(ids: string[]) {
  const found = await prisma.categoriaAtributo.findMany({ where: { id: { in: ids } }, select: { id: true } });
  if (found.length !== new Set(ids).size) {
    throw new Error("Uma ou mais categorias não existem.");
  }
}

export async function createRoleta(input: z.infer<typeof roletaInput>) {
  await assertCategorias(input.categoria_ids);
  const row = await prisma.roletaConfig.create({
    data: {
      nomeProjeto: input.nome_projeto,
      corFundoVideo: input.cor_fundo_video,
      corLetraGlobal: input.cor_letra_global,
      tempoGiroSegundos: input.tempo_giro_segundos,
      tempoMemeSegundos: input.tempo_meme_segundos,
      tempoTransicaoSegundos: input.tempo_transicao_segundos,
      tempoFichaFinalSegundos: input.tempo_ficha_final_segundos,
      tema: input.tema,
      modoMusica: input.modo_musica,
      faixaId: input.modo_musica === "FIXA" ? input.faixa_id ?? null : input.faixa_id ?? null,
      volumeMusica: input.volume_musica,
      fadeInSegundos: input.fade_in_segundos,
      fadeOutSegundos: input.fade_out_segundos,
      estiloTick: input.estilo_tick,
      volumeTick: input.volume_tick,
      gapTickSegundos: input.gap_tick_segundos,
      estiloSelecao: input.estilo_selecao,
      volumeSelecao: input.volume_selecao,
      revelacaoAtiva: input.revelacao_ativa,
      tituloRevelacao: input.titulo_revelacao,
      promptRevelacao: input.prompt_revelacao?.trim() || null,
      tempoRevelacaoSegundos: input.tempo_revelacao_segundos,
      categorias: {
        create: input.categoria_ids.map((categoriaId, ordem) => ({ categoriaId, ordem })),
      },
    },
  });
  return getRoleta(row.id);
}

export async function updateRoleta(id: string, input: z.infer<typeof roletaInput>) {
  await assertCategorias(input.categoria_ids);
  await prisma.roletaCategoria.deleteMany({ where: { roletaId: id } });
  await prisma.roletaConfig.update({
    where: { id },
    data: {
      nomeProjeto: input.nome_projeto,
      corFundoVideo: input.cor_fundo_video,
      corLetraGlobal: input.cor_letra_global,
      tempoGiroSegundos: input.tempo_giro_segundos,
      tempoMemeSegundos: input.tempo_meme_segundos,
      tempoTransicaoSegundos: input.tempo_transicao_segundos,
      tempoFichaFinalSegundos: input.tempo_ficha_final_segundos,
      tema: input.tema,
      modoMusica: input.modo_musica,
      faixaId: input.faixa_id ?? null,
      volumeMusica: input.volume_musica,
      fadeInSegundos: input.fade_in_segundos,
      fadeOutSegundos: input.fade_out_segundos,
      estiloTick: input.estilo_tick,
      volumeTick: input.volume_tick,
      gapTickSegundos: input.gap_tick_segundos,
      estiloSelecao: input.estilo_selecao,
      volumeSelecao: input.volume_selecao,
      revelacaoAtiva: input.revelacao_ativa,
      tituloRevelacao: input.titulo_revelacao,
      promptRevelacao: input.prompt_revelacao?.trim() || null,
      tempoRevelacaoSegundos: input.tempo_revelacao_segundos,
      categorias: {
        create: input.categoria_ids.map((categoriaId, ordem) => ({ categoriaId, ordem })),
      },
    },
  });
  return getRoleta(id);
}

export async function deleteRoleta(id: string) {
  await prisma.roletaConfig.delete({ where: { id } });
}

export function faixaJson(faixa: FaixaModel) {
  return {
    id: faixa.id,
    nome: faixa.nome,
    arquivo_url: faixa.arquivoUrl,
    duracao_segundos: faixa.duracaoSegundos,
    nativa: faixa.nativa,
  };
}

function toFaixa(row: { id: string; nome: string; arquivoUrl: string; duracaoSegundos: number; nativa: boolean }): FaixaModel {
  return { id: row.id, nome: row.nome, arquivoUrl: row.arquivoUrl, duracaoSegundos: row.duracaoSegundos, nativa: row.nativa };
}

export async function listFaixas() {
  const rows = await prisma.faixaMusica.findMany({ orderBy: { nome: "asc" } });
  return rows.map(toFaixa);
}

export async function createFaixa(input: { nome: string; arquivo_url: string; duracao_segundos: number; nativa?: boolean }) {
  const row = await prisma.faixaMusica.create({
    data: { nome: input.nome, arquivoUrl: input.arquivo_url, duracaoSegundos: input.duracao_segundos, nativa: input.nativa ?? false },
  });
  return toFaixa(row);
}

export async function deleteFaixa(id: string) {
  await prisma.faixaMusica.delete({ where: { id } });
}

/** Converte o corpo de simulate/render (snake_case) nas opções do motor. */
export function opcoesDoTake(input: { forcados?: Record<string, string>; memes_forcados?: Record<string, string>; imagem_final_url?: string | null }): OpcoesTake {
  return { forcados: input.forcados, memesForcados: input.memes_forcados, imagemFinalUrl: input.imagem_final_url ?? null };
}

export function fichaJson(roleta: RoletaModel, memes: MemeModel[], seed: number, faixas: FaixaModel[] = [], opcoes: OpcoesTake = {}) {
  const sim = simular(roleta, memes, seed, faixas, opcoes);
  return {
    seed: sim.seed,
    forcados: opcoes.forcados ?? {},
    memes_forcados: opcoes.memesForcados ?? {},
    revelacao: sim.revelacao ? { imagem_url: sim.revelacao.url, titulo: sim.revelacao.titulo } : null,
    prompt_revelacao: roleta.revelacaoAtiva ? textoRevelacao(roleta, sim.hits) : null,
    poder_total: round(sim.poderTotal, 3),
    rank: sim.rank,
    duracao_exata_segundos: round(sim.duracaoExata, 3),
    duracao_base_segundos: round(sim.estimativa.tempoBase, 3),
    duracao_maxima_segundos: round(sim.estimativa.tempoMaximo, 3),
    tema: roleta.tema,
    musica: sim.faixa ? faixaJson(sim.faixa) : null,
    resultados: sim.hits.map((hit) => ({
      categoria: { id: hit.categoria.id, titulo: hit.categoria.titulo, icone: hit.categoria.icone },
      item: itemJson(hit.item),
      meme: hit.meme ? memeJson(hit.meme) : null,
      poder_acumulado: round(hit.poderAcumulado, 3),
    })),
  };
}
