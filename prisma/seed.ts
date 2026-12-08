import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient, type EstiloSelecao, type EstiloTick, type ModoMusica, type TemaRoleta } from "@prisma/client";
import { encodeWav } from "../src/lib/audio/wav";
import { CATEGORIAS_CATALOGO, projetosCatalogo, resumoCatalogo, type CategoriaPreset } from "../src/lib/presets/catalogo";
import { AVATAR_3D_PADRAO, AVATARES_COSMICO, NARRADORES_EXEMPLO, NARRADOR_COSMICO, NARRADOR_PADRAO } from "../src/lib/presets/narradores";

const prisma = new PrismaClient();

/** `--reset` apaga todas as roletas e atributos antes de semear (narradores e músicas ficam). */
const RESET = process.argv.includes("--reset");

async function main() {
  await escreverTrilhas();
  if (RESET) {
    const roletas = await prisma.roletaConfig.deleteMany({});
    const categorias = await prisma.categoriaAtributo.deleteMany({});
    console.log(`Reset: ${roletas.count} roletas e ${categorias.count} atributos apagados.`);
  }

  // Personas de exemplo: só criadas se ainda não existirem (a voz e o avatar você cadastra no estúdio).
  for (const exemplo of [NARRADOR_PADRAO, ...NARRADORES_EXEMPLO]) {
    const existe = await prisma.narrador.findFirst({ where: { nome: exemplo.nome } });
    if (!existe) await prisma.narrador.create({ data: { nome: exemplo.nome, personalidade: exemplo.personalidade, modelo3dUrl: AVATAR_3D_PADRAO } });
  }
  const cosmicoId = await garantirNarradorCosmico();

  for (const categoria of CATEGORIAS_CATALOGO) {
    await upsertCategoria(categoria);
  }
  const projetos = projetosCatalogo();
  await garantirProjetos(projetos);
  await prisma.roletaConfig.updateMany({
    where: { nomeProjeto: { in: projetos.map((projeto) => projeto.nome) } },
    data: { narradorId: cosmicoId },
  });

  const resumo = resumoCatalogo();
  const salvos = await prisma.roletaConfig.count({ where: { nomeProjeto: { in: projetos.map((projeto) => projeto.nome) } } });
  const valores = await prisma.itemAtributo.count({
    where: { categoria: { titulo: { in: CATEGORIAS_CATALOGO.map((categoria) => categoria.nome) } } },
  });
  console.log(`Catálogo: ${resumo.roletas} roletas, ${resumo.atributos} atributos, ${valores} valores.`);
  if (salvos !== projetos.length || valores !== resumo.valores) {
    throw new Error(`Seed incompleto: esperado ${projetos.length} roletas e ${resumo.valores} valores; veio ${salvos} e ${valores}.`);
  }
}

type ProjetoSalvo = {
  nome: string;
  descricao: string;
  tema: TemaRoleta;
  corFundoVideo: string;
  corLetraGlobal: string;
  tempoGiroSegundos: number;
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
  revelacaoAtiva: boolean;
  tituloRevelacao: string;
  promptRevelacao: string;
  tempoRevelacaoSegundos: number;
  categorias: string[];
};

async function garantirNarradorCosmico() {
  const avatar = JSON.stringify(AVATARES_COSMICO);
  const existe = await prisma.narrador.findFirst({ where: { nome: NARRADOR_COSMICO.nome }, orderBy: { createdAt: "asc" } });
  if (!existe) {
    const criado = await prisma.narrador.create({
      data: { nome: NARRADOR_COSMICO.nome, personalidade: NARRADOR_COSMICO.personalidade, avatar, modelo3dUrl: null, motorVoz: "auto" },
    });
    return criado.id;
  }
  // As imagens vêm do repositório; a personalidade editada no estúdio permanece.
  const atualizado = await prisma.narrador.update({
    where: { id: existe.id },
    data: { avatar, modelo3dUrl: null, motorVoz: "auto" },
  });
  return atualizado.id;
}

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
      descricao: projeto.descricao,
      tema: projeto.tema,
      corFundoVideo: projeto.corFundoVideo,
      corLetraGlobal: projeto.corLetraGlobal,
      tempoGiroSegundos: projeto.tempoGiroSegundos,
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
      revelacaoAtiva: projeto.revelacaoAtiva,
      tituloRevelacao: projeto.tituloRevelacao,
      promptRevelacao: projeto.promptRevelacao,
      tempoRevelacaoSegundos: projeto.tempoRevelacaoSegundos,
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

async function upsertCategoria(preset: CategoriaPreset) {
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
      data: { titulo: preset.nome, descricao: preset.descricao, icone: preset.icone, corDestaque: preset.corDestaque },
    });
    await prisma.itemAtributo.deleteMany({ where: { categoriaId } });
    await prisma.itemAtributo.createMany({ data: preset.itens.map((item) => ({ ...item, categoriaId })) });
    return;
  }

  await prisma.categoriaAtributo.create({
    data: {
      titulo: preset.nome,
      descricao: preset.descricao,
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
