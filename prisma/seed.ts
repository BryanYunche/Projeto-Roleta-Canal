import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient, TipoMidia, type EstiloSelecao, type EstiloTick, type ModoMusica, type TemaRoleta } from "@prisma/client";
import { encodeWav } from "../src/lib/audio/wav";
import { PRESET_ROLETAS, resumoPresets, type RoletaPreset } from "../src/lib/presets/roulettes";
import { MEMES_ANTIGOS, MEMES_PRESET } from "../src/lib/presets/memes";
import { CATEGORIAS_VIRAIS, projetosVirais, resumoVirais } from "../src/lib/presets/virais";

const prisma = new PrismaClient();

const ROLETAS_DEMO = ["Canal Anime Dark #1", "Laboratório v2"];
const CATEGORIAS_DEMO = ["Qual é sua raça?", "Qual é sua classe?", "Qual é seu poder mágico?", "Afinidade"];

async function main() {
  await escreverTrilhas();
  await removerDemos();

  await prisma.memeAsset.deleteMany({ where: { titulo: { in: MEMES_ANTIGOS } } });
  for (const meme of MEMES_PRESET) {
    await upsertMeme({
      titulo: meme.titulo,
      arquivoUrl: meme.arquivo,
      tipoMidia: TipoMidia.GIF,
      tags: meme.tags,
      audioUrl: meme.audio ?? null,
      defaultDurationMs: meme.duracaoMs,
      audioDurationMs: meme.audioMs ?? null,
    });
  }

  for (const preset of [...PRESET_ROLETAS, ...CATEGORIAS_VIRAIS]) {
    await upsertCategoria(preset);
  }
  await prisma.roletaConfig.deleteMany({ where: { nomeProjeto: { in: PRESET_ROLETAS.map((roleta) => roleta.nome) } } });
  const projetos = [
    ...(JSON.parse(await readFile(path.join(process.cwd(), "prisma", "projetos.json"), "utf8")) as ProjetoSalvo[]),
    ...(projetosVirais() as ProjetoSalvo[]),
  ];
  await garantirProjetos(projetos);

  const resumo = resumoPresets();
  const noBanco = await prisma.roletaConfig.count({ where: { nomeProjeto: { in: PRESET_ROLETAS.map((roleta) => roleta.nome) } } });
  const salvos = await prisma.roletaConfig.count({ where: { nomeProjeto: { in: projetos.map((projeto) => projeto.nome) } } });
  const atributos = await prisma.itemAtributo.count({
    where: { categoria: { titulo: { in: PRESET_ROLETAS.map((roleta) => roleta.nome) } } },
  });
  const virais = resumoVirais();
  const itensVirais = await prisma.itemAtributo.count({
    where: { categoria: { titulo: { in: CATEGORIAS_VIRAIS.map((categoria) => categoria.nome) } } },
  });
  console.log(`Catálogo: ${resumo.roletas} atributos / ${resumo.atributos} valores. Virais: ${virais.atributos} atributos / ${itensVirais} valores. Projetos: ${salvos}. Itens: ${atributos}.`);
  if (noBanco !== 0 || atributos !== 720 || itensVirais !== virais.valores || salvos !== projetos.length) {
    throw new Error(`Seed incompleto: esperado 0 roletas de categoria, ${projetos.length} projetos, 720 itens e ${virais.valores} virais; veio ${noBanco}, ${salvos}, ${atributos} e ${itensVirais}.`);
  }
}

type ProjetoSalvo = {
  nome: string;
  tema: TemaRoleta;
  corFundoVideo: string;
  corLetraGlobal: string;
  tempoGiroSegundos: number;
  tempoMemeSegundos: number;
  tempoTransicaoSegundos: number;
  tempoFichaFinalSegundos: number;
  modoMusica: ModoMusica;
  faixa: string | null;
  volumeMusica: number;
  fadeInSegundos: number;
  fadeOutSegundos: number;
  estiloTick: EstiloTick;
  volumeTick: number;
  gapTickSegundos: number;
  estiloSelecao: EstiloSelecao;
  volumeSelecao: number;
  categorias: string[];
};

async function garantirProjetos(projetos: ProjetoSalvo[]) {
  for (const projeto of projetos) {
    const categorias: string[] = [];
    for (const titulo of projeto.categorias) {
      const categoria = await prisma.categoriaAtributo.findFirst({ where: { titulo }, orderBy: { createdAt: "asc" } });
      if (!categoria) throw new Error(`Categoria ausente para a roleta ${projeto.nome}: ${titulo}`);
      categorias.push(categoria.id);
    }
    const faixa = projeto.faixa ? await prisma.faixaMusica.findFirst({ where: { nome: projeto.faixa }, orderBy: { createdAt: "asc" } }) : null;
    const data = {
      nomeProjeto: projeto.nome,
      tema: projeto.tema,
      corFundoVideo: projeto.corFundoVideo,
      corLetraGlobal: projeto.corLetraGlobal,
      tempoGiroSegundos: projeto.tempoGiroSegundos,
      tempoMemeSegundos: projeto.tempoMemeSegundos,
      tempoTransicaoSegundos: projeto.tempoTransicaoSegundos,
      tempoFichaFinalSegundos: projeto.tempoFichaFinalSegundos,
      modoMusica: projeto.modoMusica,
      faixaId: faixa?.id ?? null,
      volumeMusica: projeto.volumeMusica,
      fadeInSegundos: projeto.fadeInSegundos,
      fadeOutSegundos: projeto.fadeOutSegundos,
      estiloTick: projeto.estiloTick,
      volumeTick: projeto.volumeTick,
      gapTickSegundos: projeto.gapTickSegundos,
      estiloSelecao: projeto.estiloSelecao,
      volumeSelecao: projeto.volumeSelecao,
      categorias: { create: categorias.map((categoriaId, ordem) => ({ categoriaId, ordem })) },
    };
    const existente = await prisma.roletaConfig.findFirst({ where: { nomeProjeto: projeto.nome }, orderBy: { createdAt: "asc" } });
    if (existente) {
      await prisma.roletaCategoria.deleteMany({ where: { roletaId: existente.id } });
      await prisma.roletaConfig.update({ where: { id: existente.id }, data });
    } else {
      await prisma.roletaConfig.create({ data });
    }
  }
}

async function escreverTrilhas() {
  const arcana = await loop("bgm-arcana.wav", 8, (t) => Math.sin(t * 220) * 0.18 + Math.sin(t * 330) * 0.1 + Math.sin(t * 110) * 0.16);
  const astral = await loop("bgm-astral.wav", 8, (t) => Math.sin(t * 440) * 0.12 + Math.sin(t * 554) * 0.08 * (0.5 + 0.5 * Math.sin(t * 3)) + Math.sin(t * 220) * 0.1);
  const marmore = await loop("bgm-marmore.wav", 8, (t) => Math.sin(t * 196) * 0.16 + Math.sin(t * 247) * 0.1 + Math.sin(t * 392) * 0.05);
  await loop("meme-fanfarra.wav", 2.2, (t) => Math.sin(t * (520 + t * 180)) * Math.exp(-t * 0.7) * 0.45);
  const rows = [
    { nome: "Runas Arcana", ...arcana },
    { nome: "Prisma Astral", ...astral },
    { nome: "Mármore Solar", ...marmore },
  ];
  const ids: string[] = [];
  for (const row of rows) {
    const existing = await prisma.faixaMusica.findFirst({ where: { nome: row.nome }, orderBy: { createdAt: "asc" } });
    const saved = existing
      ? await prisma.faixaMusica.update({
          where: { id: existing.id },
          data: { arquivoUrl: row.url, duracaoSegundos: row.duracao, nativa: true },
        })
      : await prisma.faixaMusica.create({
          data: { nome: row.nome, arquivoUrl: row.url, duracaoSegundos: row.duracao, nativa: true },
        });
    ids.push(saved.id);
  }
  return ids;
}

async function removerDemos() {
  await prisma.roletaConfig.deleteMany({ where: { nomeProjeto: { in: ROLETAS_DEMO } } });
  await prisma.categoriaAtributo.deleteMany({ where: { titulo: { in: CATEGORIAS_DEMO }, roletas: { none: {} } } });
}

async function upsertMeme(meme: {
  titulo: string;
  arquivoUrl: string;
  tipoMidia: TipoMidia;
  tags: string[];
  audioUrl: string | null;
  defaultDurationMs: number;
  audioDurationMs: number | null;
}) {
  // O seed só cria o que falta: um meme já salvo pode ter sido editado no estúdio,
  // então ele não é sobrescrito. A única exceção é dar o áudio do catálogo a um meme que ainda não tem som.
  const existing = await prisma.memeAsset.findFirst({ where: { titulo: meme.titulo }, orderBy: { createdAt: "asc" } });
  if (existing) {
    if (!existing.audioUrl && meme.audioUrl) {
      await prisma.memeAsset.update({
        where: { id: existing.id },
        data: { audioUrl: meme.audioUrl, audioDurationMs: meme.audioDurationMs },
      });
    }
    return;
  }
  const row = await prisma.memeAsset.create({
    data: {
      titulo: meme.titulo,
      arquivoUrl: meme.arquivoUrl,
      tipoMidia: meme.tipoMidia,
      audioUrl: meme.audioUrl,
      defaultDurationMs: meme.defaultDurationMs,
      audioDurationMs: meme.audioDurationMs,
    },
  });
  for (const nome of meme.tags) {
    const tag = await prisma.tag.upsert({ where: { nome }, update: {}, create: { nome } });
    await prisma.memeTag.create({ data: { memeId: row.id, tagId: tag.id } });
  }
}

async function upsertCategoria(preset: Pick<RoletaPreset, "nome" | "icone" | "corDestaque" | "itens">) {
  const categorias = await prisma.categoriaAtributo.findMany({
    where: { titulo: preset.nome },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  let categoriaId = categorias[0]?.id;
  if (categorias.length > 1) {
    await prisma.categoriaAtributo.deleteMany({
      where: { id: { in: categorias.slice(1).map((row) => row.id) }, roletas: { none: {} } },
    });
  }

  if (categoriaId) {
    await prisma.categoriaAtributo.update({
      where: { id: categoriaId },
      data: { titulo: preset.nome, icone: preset.icone, corDestaque: preset.corDestaque },
    });
    await prisma.itemAtributo.deleteMany({ where: { categoriaId } });
    await prisma.itemAtributo.createMany({ data: preset.itens.map((item) => ({ ...item, categoriaId })) });
    return;
  }

  await prisma.categoriaAtributo.create({
    data: {
      titulo: preset.nome,
      icone: preset.icone,
      corDestaque: preset.corDestaque,
      itens: { create: preset.itens },
    },
  });
}

async function loop(name: string, seconds: number, voice: (t: number) => number) {
  const rate = 22050;
  const samples = new Float32Array(Math.floor(rate * seconds));
  for (let i = 0; i < samples.length; i++) samples[i] = Math.max(-1, Math.min(1, voice(i / rate)));
  const dir = path.join(process.cwd(), "public", "audio");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), encodeWav(samples, rate));
  return { url: `/audio/${name}`, duracao: seconds };
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
