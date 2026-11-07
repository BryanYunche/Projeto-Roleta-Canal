import { PrismaClient, TipoMidia } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.roletaCategoria.deleteMany();
  await prisma.roletaConfig.deleteMany();
  await prisma.itemAtributo.deleteMany();
  await prisma.categoriaAtributo.deleteMany();
  await prisma.memeTag.deleteMany();
  await prisma.memeAsset.deleteMany();
  await prisma.tag.deleteMany();

  const memes = [
    { titulo: "Gato Triste", arquivoUrl: "/memes/gato-triste.svg", tipoMidia: TipoMidia.IMAGE, tags: ["triste"] },
    { titulo: "Esqueleto Rindo", arquivoUrl: "/memes/esqueleto-rindo.svg", tipoMidia: TipoMidia.IMAGE, tags: ["engraçado"] },
    { titulo: "Olhos Surpresos", arquivoUrl: "/memes/olhos-surpresos.svg", tipoMidia: TipoMidia.IMAGE, tags: ["surpreso"] },
    { titulo: "Suor Ansioso", arquivoUrl: "/memes/suor-ansioso.svg", tipoMidia: TipoMidia.IMAGE, tags: ["ansioso"] },
    { titulo: "Rock Eyebrow", arquivoUrl: "/memes/rock-eyebrow.svg", tipoMidia: TipoMidia.IMAGE, tags: ["engraçado", "surpreso"] },
  ];

  for (const meme of memes) {
    const row = await prisma.memeAsset.create({
      data: { titulo: meme.titulo, arquivoUrl: meme.arquivoUrl, tipoMidia: meme.tipoMidia },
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
      categorias: {
        create: [
          { categoriaId: raca, ordem: 0 },
          { categoriaId: classe, ordem: 1 },
          { categoriaId: poder, ordem: 2 },
        ],
      },
    },
  });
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
