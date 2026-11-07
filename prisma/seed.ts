import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient, TipoMidia } from "@prisma/client";
import { encodeWav } from "../src/lib/audio/wav";

const prisma = new PrismaClient();

async function main() {
  await prisma.roletaCategoria.deleteMany();
  await prisma.roletaConfig.deleteMany();
  await prisma.faixaMusica.deleteMany();
  const trilhas = await escreverTrilhas();
  await prisma.itemAtributo.deleteMany();
  await prisma.categoriaAtributo.deleteMany();
  await prisma.memeTag.deleteMany();
  await prisma.memeAsset.deleteMany();
  await prisma.tag.deleteMany();

  const memes = [
    { titulo: "Gato Triste", arquivoUrl: "/memes/gato-triste.svg", tipoMidia: TipoMidia.IMAGE, tags: ["triste"], audioUrl: null, defaultDurationMs: 3500, audioDurationMs: null },
    { titulo: "Esqueleto Rindo", arquivoUrl: "/memes/esqueleto-rindo.svg", tipoMidia: TipoMidia.IMAGE, tags: ["engraçado"], audioUrl: "/audio/meme-fanfarra.wav", defaultDurationMs: 3500, audioDurationMs: 2200 },
    { titulo: "Olhos Surpresos", arquivoUrl: "/memes/olhos-surpresos.svg", tipoMidia: TipoMidia.IMAGE, tags: ["surpreso"], audioUrl: null, defaultDurationMs: 3500, audioDurationMs: null },
    { titulo: "Suor Ansioso", arquivoUrl: "/memes/suor-ansioso.svg", tipoMidia: TipoMidia.IMAGE, tags: ["ansioso"], audioUrl: null, defaultDurationMs: 3500, audioDurationMs: null },
    { titulo: "Rock Eyebrow", arquivoUrl: "/memes/rock-eyebrow.svg", tipoMidia: TipoMidia.IMAGE, tags: ["engraçado", "surpreso"], audioUrl: null, defaultDurationMs: 3500, audioDurationMs: null },
  ];

  for (const meme of memes) {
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

  const raca = await categoria("Qual é sua raça?", "🧬", "#38bdf8", [
    item("Humano", 2, "triste", "#2563eb", "#eff6ff", "Inter"),
    item("Elfo", 4, null, "#059669", "#ecfdf5", "Cinzel"),
    item("Ciborgue", 10, "engraçado", "#7c3aed", "#f5f3ff", "Montserrat"),
    item("Dragão", 100, "surpreso", "#dc2626", "#fff7ed", "Cinzel"),
    item("Sapien Celestial", 1000, "ansioso", "#f5d061", "#1a1206", "Cinzel"),
  ]);
  const classe = await categoria("Qual é sua classe?", "⚔️", "#f59e0b", [
    item("Camponês", 2, "triste", "#78716c", "#fafaf9", "Inter"),
    item("Ladino", 6, "engraçado", "#0f766e", "#f0fdfa", "Montserrat"),
    item("Guerreiro", 15, null, "#b45309", "#fffbeb", "Cinzel"),
    item("Arquimago", 80, "surpreso", "#4338ca", "#eef2ff", "Cinzel"),
    item("Deus da Guerra", 500, "ansioso", "#9f1239", "#fff1f2", "Cinzel"),
  ]);
  const poder = await categoria("Qual é seu poder mágico?", "✨", "#e879f9", [
    item("Faísca", 3, "engraçado", "#eab308", "#1c1917", "Montserrat"),
    item("Chama", 12, null, "#ea580c", "#fff7ed", "Inter"),
    item("Tempestade", 40, "surpreso", "#0284c7", "#f0f9ff", "Montserrat"),
    item("Vazio", 200, "triste", "#6d28d9", "#f5f3ff", "Cinzel"),
    item("Controle do Tempo", 900, "ansioso", "#f0abfc", "#2e1065", "Cinzel"),
  ]);

  await prisma.roletaConfig.create({
    data: {
      nomeProjeto: "Canal Anime Dark #1",
      corFundoVideo: "#07060b",
      corLetraGlobal: "#fff8ee",
      tempoGiroSegundos: 4.5,
      tempoMemeSegundos: 0.7,
      tempoTransicaoSegundos: 0.8,
      tempoFichaFinalSegundos: 4,
      tema: "ANIME",
      modoMusica: "ALEATORIA",
      volumeMusica: 0.4,
      fadeInSegundos: 1.2,
      fadeOutSegundos: 1.5,
      categorias: {
        create: [
          { categoriaId: raca, ordem: 0 },
          { categoriaId: classe, ordem: 1 },
          { categoriaId: poder, ordem: 2 },
        ],
      },
    },
  });

  const afinidade = await categoria("Afinidade", "🔮", "#e39b45", [
    item("Pó", 2, "triste", "#64748b", "#f8fafc", "Inter"),
    item("Faísca", 8, null, "#eab308", "#1c1917", "Rajdhani"),
    item("Chama", 20, null, "#ea580c", "#fff7ed", "Montserrat"),
    item("Relâmpago", 60, null, "#0284c7", "#f0f9ff", "Rajdhani"),
    item("Eclipse", 200, null, "#6d28d9", "#f5f3ff", "Cinzel"),
    item("Origem", 1000, "engraçado", "#f5d061", "#1a1206", "Cinzel"),
  ]);
  await prisma.roletaConfig.create({
    data: {
      nomeProjeto: "Laboratório v2",
      corFundoVideo: "#100c18",
      corLetraGlobal: "#fff8ee",
      tema: "RPG",
      modoMusica: "FIXA",
      faixaId: trilhas[0],
      volumeMusica: 0.45,
      fadeInSegundos: 0.8,
      fadeOutSegundos: 1.2,
      categorias: { create: [{ categoriaId: afinidade, ordem: 0 }] },
    },
  });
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
    const created = await prisma.faixaMusica.create({
      data: { nome: row.nome, arquivoUrl: row.url, duracaoSegundos: row.duracao, nativa: true },
    });
    ids.push(created.id);
  }
  return ids;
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

function item(nome: string, peso: number, memeTag: string | null, corFundo: string, corLetra: string, tipoLetra: string) {
  return { nome, peso, memeTag, corFundo, corLetra, tipoLetra };
}

async function categoria(
  titulo: string,
  icone: string,
  corDestaque: string,
  itens: ReturnType<typeof item>[],
) {
  const row = await prisma.categoriaAtributo.create({
    data: {
      titulo,
      icone,
      corDestaque,
      itens: { create: itens.map((entry, ordem) => ({ ...entry, ordem })) },
    },
  });
  return row.id;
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
