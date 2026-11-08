import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient, TipoMidia, type EstiloSelecao, type EstiloTick, type ModoMusica, type TemaRoleta } from "@prisma/client";
import { encodeWav } from "../src/lib/audio/wav";
import { PRESET_ROLETAS, resumoPresets, type RoletaPreset } from "../src/lib/presets/roulettes";

const prisma = new PrismaClient();

const ROLETAS_DEMO = ["Canal Anime Dark #1", "Laboratório v2"];
const CATEGORIAS_DEMO = ["Qual é sua raça?", "Qual é sua classe?", "Qual é seu poder mágico?", "Afinidade"];

async function main() {
  await escreverTrilhas();
  await removerDemos();

  const memes = [
    { titulo: "Gato Triste", arquivoUrl: "/memes/gato-triste.svg", tipoMidia: TipoMidia.IMAGE, tags: ["triste"], audioUrl: null, defaultDurationMs: 3500, audioDurationMs: null },
    { titulo: "Esqueleto Rindo", arquivoUrl: "/memes/esqueleto-rindo.svg", tipoMidia: TipoMidia.IMAGE, tags: ["engraçado"], audioUrl: "/audio/meme-fanfarra.wav", defaultDurationMs: 3500, audioDurationMs: 2200 },
    { titulo: "Olhos Surpresos", arquivoUrl: "/memes/olhos-surpresos.svg", tipoMidia: TipoMidia.IMAGE, tags: ["surpreso"], audioUrl: null, defaultDurationMs: 3500, audioDurationMs: null },
    { titulo: "Suor Ansioso", arquivoUrl: "/memes/suor-ansioso.svg", tipoMidia: TipoMidia.IMAGE, tags: ["ansioso"], audioUrl: null, defaultDurationMs: 3500, audioDurationMs: null },
    { titulo: "Rock Eyebrow", arquivoUrl: "/memes/rock-eyebrow.svg", tipoMidia: TipoMidia.IMAGE, tags: ["engraçado", "surpreso"], audioUrl: null, defaultDurationMs: 3500, audioDurationMs: null },
    { titulo: "Comum", arquivoUrl: "/memes/comum.svg", tipoMidia: TipoMidia.IMAGE, tags: ["comum"], audioUrl: null, defaultDurationMs: 2200, audioDurationMs: null },
    { titulo: "Incomum", arquivoUrl: "/memes/incomum.svg", tipoMidia: TipoMidia.IMAGE, tags: ["incomum"], audioUrl: null, defaultDurationMs: 2200, audioDurationMs: null },
    { titulo: "Lendário", arquivoUrl: "/memes/lendario.svg", tipoMidia: TipoMidia.IMAGE, tags: ["lendario"], audioUrl: null, defaultDurationMs: 2600, audioDurationMs: null },
    { titulo: "Mítico", arquivoUrl: "/memes/mitico.svg", tipoMidia: TipoMidia.IMAGE, tags: ["mitico"], audioUrl: null, defaultDurationMs: 2800, audioDurationMs: null },
    { titulo: "Aura", arquivoUrl: "/memes/aura.svg", tipoMidia: TipoMidia.IMAGE, tags: ["aura"], audioUrl: null, defaultDurationMs: 2600, audioDurationMs: null },
    { titulo: "Ego", arquivoUrl: "/memes/ego.svg", tipoMidia: TipoMidia.IMAGE, tags: ["ego"], audioUrl: null, defaultDurationMs: 2600, audioDurationMs: null },
  ];

  for (const meme of memes) {
    await upsertMeme(meme);
  }

  for (const preset of PRESET_ROLETAS) {
    await upsertCategoria(preset);
  }
  await prisma.roletaConfig.deleteMany({ where: { nomeProjeto: { in: PRESET_ROLETAS.map((roleta) => roleta.nome) } } });
  const projetos = JSON.parse(await readFile(path.join(process.cwd(), "prisma", "projetos.json"), "utf8")) as ProjetoSalvo[];
  await garantirProjetos(projetos);

  const resumo = resumoPresets();
  const noBanco = await prisma.roletaConfig.count({ where: { nomeProjeto: { in: PRESET_ROLETAS.map((roleta) => roleta.nome) } } });
  const salvos = await prisma.roletaConfig.count({ where: { nomeProjeto: { in: projetos.map((projeto) => projeto.nome) } } });
  const atributos = await prisma.itemAtributo.count({
    where: { categoria: { titulo: { in: PRESET_ROLETAS.map((roleta) => roleta.nome) } } },
  });
  console.log(`Catálogo: ${resumo.roletas} atributos / ${resumo.atributos} valores. Projetos: ${salvos}. Itens: ${atributos}.`);
  if (noBanco !== 0 || atributos !== 720 || salvos !== projetos.length) {
    throw new Error(`Seed incompleto: esperado 0 roletas de categoria, ${projetos.length} projetos e 720 itens; veio ${noBanco}, ${salvos} e ${atributos}.`);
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
  const existing = await prisma.memeAsset.findFirst({ where: { titulo: meme.titulo }, orderBy: { createdAt: "asc" } });
  const row = existing
    ? await prisma.memeAsset.update({
        where: { id: existing.id },
        data: {
          arquivoUrl: meme.arquivoUrl,
          tipoMidia: meme.tipoMidia,
          audioUrl: meme.audioUrl,
          defaultDurationMs: meme.defaultDurationMs,
          audioDurationMs: meme.audioDurationMs,
        },
      })
    : await prisma.memeAsset.create({
        data: {
          titulo: meme.titulo,
          arquivoUrl: meme.arquivoUrl,
          tipoMidia: meme.tipoMidia,
          audioUrl: meme.audioUrl,
          defaultDurationMs: meme.defaultDurationMs,
          audioDurationMs: meme.audioDurationMs,
        },
      });
  await prisma.memeTag.deleteMany({ where: { memeId: row.id } });
  for (const nome of meme.tags) {
    const tag = await prisma.tag.upsert({ where: { nome }, update: {}, create: { nome } });
    await prisma.memeTag.create({ data: { memeId: row.id, tagId: tag.id } });
  }
}

async function upsertCategoria(preset: RoletaPreset) {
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
