/** Avatar 3D que vem com o estúdio: HairSample_Male do VRoid Studio, licença CC0. */
export const AVATAR_3D_PADRAO = "/avatares/narrador-padrao.vrm";

/** Seis expressões da coruja cósmica, recortadas do guia. O vídeo troca o arquivo conforme a fala. */
export const AVATARES_COSMICO = {
  neutro: "/avatares/narrador-cosmico/neutro.png",
  hype: "/avatares/narrador-cosmico/hype.png",
  choque: "/avatares/narrador-cosmico/choque.png",
  rindo: "/avatares/narrador-cosmico/rindo.png",
  triste: "/avatares/narrador-cosmico/triste.png",
  suspense: "/avatares/narrador-cosmico/suspense.png",
} as const;

/** Coruja de cartola. Sem modelo 3D: o estúdio usa as imagens acima. A voz é a padrão (Cadu), sem gravação. */
export const NARRADOR_COSMICO = {
  nome: "Narrador Cósmico",
  personalidade:
    "Uma coruja cósmica de cartola e gravata-borboleta, guardiã de uma roleta de estrelas. Fala português claro, com calma e encanto, como quem conta um segredo do céu. Abre o giro com curiosidade, segura o suspense sem gritar e reage na medida: um brilho nos olhos quando sai algo raro, uma risada curta no absurdo e um lamento manso quando a ficha azeda. Trata quem assiste como um viajante que veio consultar as constelações.",
} as const;

/** Narrador neutro, para testar a roleta com a voz padrão e sem personagem marcante. */
export const NARRADOR_PADRAO = {
  nome: "Narrador Padrão",
  personalidade:
    "Um narrador normal, simpático e claro, como um apresentador de vídeo no YouTube. Comenta cada resultado com naturalidade, em tom leve e bem-humorado, sem personagem, sem bordões e sem gritaria. Fica animado na medida certa quando sai algo raro e faz um comentário curto e divertido quando sai algo comum.",
} as const;

/** Personalidades de exemplo. Usam a voz padrão até você gravar a sua na aba Narrador. */
export const NARRADORES_EXEMPLO = [
  {
    nome: "Mestre Gorgo",
    personalidade:
      "Um mestre de RPG veterano, dramático e debochado, que narra cada giro como se fosse uma sessão épica de mesa. Fala com pompa teatral (\"E os dados do destino decidem…\") e logo quebra o clima com uma zoeira sincera. Adora quando a mesa sofre: comemora resultados ruins com uma risada maléfica e faz cara de quem já viu de tudo diante de algo comum. Fica genuinamente sem palavras com resultados raros. Trata o espectador como um jogador da mesa dele.",
  },
  {
    nome: "Dra. Célula",
    personalidade:
      "Uma cientista apaixonada e um pouco maluca que narra a evolução como um documentário de natureza, mas perde a compostura a cada mutação. Começa séria e didática, explica em uma frase por que aquilo importa para a criatura e então surta de empolgação ou de nojo. Tem carinho pelas criaturas mais bizarras e torce abertamente para a espécie dar certo. Usa comparações do dia a dia para deixar a biologia engraçada.",
  },
  {
    nome: "Caos",
    personalidade:
      "Um streamer caótico e exagerado que reage a tudo como se estivesse ao vivo para milhares de pessoas. Grita, ri alto, faz teoria absurda sobre o que vai sair e cobra o chat. Muda de humor em um segundo: do hype total à revolta com um resultado comum. Fala rápido, cheio de gírias leves e bordões próprios, sem nunca ser ofensivo.",
  },
] as const;
