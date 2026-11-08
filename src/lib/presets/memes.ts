/**
 * Memes do catálogo: GIFs baixados da busca "meme" do Tenor
 * (https://tenor.com/pt-BR/search/meme-gifs) e guardados em public/memes/tenor/.
 * Cada um leva uma tag de raridade, que liga o meme ao peso do valor sorteado,
 * e às vezes uma tag de reação. `origem` aponta para a página do GIF no Tenor.
 * A duração na tela fica entre 2,2 s e 3,2 s; o GIF repete em loop se for mais curto.
 */
export type MemePreset = {
  titulo: string;
  arquivo: string;
  tags: string[];
  duracaoMs: number;
  origem: string;
};

export const MEMES_PRESET: MemePreset[] = [
  { titulo: "Gato Dã", arquivo: "/memes/tenor/gato-da.gif", tags: ["comum"], duracaoMs: 2200, origem: "https://tenor.com/view/10211202653559227207" },
  { titulo: "Pou Triste", arquivo: "/memes/tenor/pou-triste.gif", tags: ["comum", "triste"], duracaoMs: 3000, origem: "https://tenor.com/view/355400914570165497" },
  { titulo: "Gatinho Tadinho", arquivo: "/memes/tenor/gatinho-tadinho.gif", tags: ["comum", "triste"], duracaoMs: 3000, origem: "https://tenor.com/view/11187716346123795644" },
  { titulo: "Homem Chorando", arquivo: "/memes/tenor/homem-chorando.gif", tags: ["comum", "triste"], duracaoMs: 3200, origem: "https://tenor.com/view/3223392509479903783" },
  { titulo: "Acontece, Né", arquivo: "/memes/tenor/acontece-ne.gif", tags: ["comum", "ansioso"], duracaoMs: 2200, origem: "https://tenor.com/view/11658890112120899011" },
  { titulo: "Jonas Indo Sozinho", arquivo: "/memes/tenor/jonas-sozinho.gif", tags: ["comum", "ansioso"], duracaoMs: 3200, origem: "https://tenor.com/view/18062792083039525859" },
  { titulo: "Gato Sonolento", arquivo: "/memes/tenor/gato-sonolento.gif", tags: ["comum", "triste"], duracaoMs: 3200, origem: "https://tenor.com/view/12604971409929858446" },
  { titulo: "Sorriso Banguela", arquivo: "/memes/tenor/sorriso-banguela.gif", tags: ["incomum", "engraçado"], duracaoMs: 3200, origem: "https://tenor.com/view/17858349285946743872" },
  { titulo: "Shrek Encarando", arquivo: "/memes/tenor/shrek-encarando.gif", tags: ["incomum", "surpreso"], duracaoMs: 2500, origem: "https://tenor.com/view/5021353378480879228" },
  { titulo: "Gato com Pirulito", arquivo: "/memes/tenor/gato-pirulito.gif", tags: ["incomum", "engraçado"], duracaoMs: 3200, origem: "https://tenor.com/view/13960118962480266903" },
  { titulo: "Cachorro Rindo", arquivo: "/memes/tenor/cachorro-rindo.gif", tags: ["incomum", "engraçado"], duracaoMs: 3200, origem: "https://tenor.com/view/397044379746510119" },
  { titulo: "Rato com Cara de Gente", arquivo: "/memes/tenor/rato-cara-de-homem.gif", tags: ["incomum", "engraçado"], duracaoMs: 3200, origem: "https://tenor.com/view/12607667773102168340" },
  { titulo: "Bebê Careta", arquivo: "/memes/tenor/bebe-ia.gif", tags: ["incomum", "engraçado"], duracaoMs: 3200, origem: "https://tenor.com/view/16975989593102904509" },
  { titulo: "Bob Esponja Dançando", arquivo: "/memes/tenor/bob-esponja-dancando.gif", tags: ["lendario", "engraçado"], duracaoMs: 3200, origem: "https://tenor.com/view/3717772640009073571" },
  { titulo: "Barbie Empolgada", arquivo: "/memes/tenor/barbie-empolgada.gif", tags: ["lendario", "engraçado"], duracaoMs: 2200, origem: "https://tenor.com/view/3940880276615570303" },
  { titulo: "Roblox Careta", arquivo: "/memes/tenor/roblox-careta.gif", tags: ["lendario", "engraçado"], duracaoMs: 2200, origem: "https://tenor.com/view/431249985935207361" },
  { titulo: "Tiririca Correndo", arquivo: "/memes/tenor/tiririca-correndo.gif", tags: ["lendario", "engraçado"], duracaoMs: 3200, origem: "https://tenor.com/view/7439518757170708407" },
  { titulo: "Sapo Patrick", arquivo: "/memes/tenor/sapo-patrick.gif", tags: ["lendario", "engraçado"], duracaoMs: 2400, origem: "https://tenor.com/view/1479584530161050393" },
  { titulo: "Galinha Shed Let Sky", arquivo: "/memes/tenor/shed-let-sky.gif", tags: ["lendario", "engraçado"], duracaoMs: 3200, origem: "https://tenor.com/view/11596111059850709050" },
  { titulo: "Jogador Suspeito", arquivo: "/memes/tenor/jogador-suspeito.gif", tags: ["mitico", "surpreso"], duracaoMs: 3200, origem: "https://tenor.com/view/17590802358664766533" },
  { titulo: "Sonic Encarando", arquivo: "/memes/tenor/sonic-encarando.gif", tags: ["mitico", "surpreso"], duracaoMs: 3200, origem: "https://tenor.com/view/16825377385435393466" },
  { titulo: "IShowSpeed Surpreso", arquivo: "/memes/tenor/ishowspeed-surpreso.gif", tags: ["mitico", "surpreso"], duracaoMs: 3200, origem: "https://tenor.com/view/1383852813075076868" },
  { titulo: "Cachorro Não Se Mexe", arquivo: "/memes/tenor/cachorro-nao-se-mexa.gif", tags: ["mitico", "ansioso"], duracaoMs: 3200, origem: "https://tenor.com/view/7645854059959839971" },
  { titulo: "Yuji Bruh", arquivo: "/memes/tenor/yuji-bruh.gif", tags: ["mitico", "surpreso"], duracaoMs: 3200, origem: "https://tenor.com/view/13522099886744294086" },
  { titulo: "Mago às 3 da Manhã", arquivo: "/memes/tenor/mago-3-da-manha.gif", tags: ["mitico", "engraçado"], duracaoMs: 3200, origem: "https://tenor.com/view/10125117769454776146" },
  { titulo: "Low Cortisol", arquivo: "/memes/tenor/low-cortisol.gif", tags: ["aura"], duracaoMs: 3000, origem: "https://tenor.com/view/1753073895098303687" },
  { titulo: "Nick Wilde", arquivo: "/memes/tenor/nick-wilde.gif", tags: ["aura"], duracaoMs: 3200, origem: "https://tenor.com/view/5630607024235869164" },
  { titulo: "Cachorro Sábio", arquivo: "/memes/tenor/cachorro-sabio.gif", tags: ["aura"], duracaoMs: 3200, origem: "https://tenor.com/view/4876724266536793605" },
  { titulo: "Kittycore", arquivo: "/memes/tenor/kittycore.gif", tags: ["aura"], duracaoMs: 3200, origem: "https://tenor.com/view/4771007948476798804" },
  { titulo: "Queixo do Homem-Aranha", arquivo: "/memes/tenor/queixo-homem-aranha.gif", tags: ["aura"], duracaoMs: 3200, origem: "https://tenor.com/view/7656792546392138886" },
  { titulo: "Carinha 88", arquivo: "/memes/tenor/carinha-88.gif", tags: ["aura"], duracaoMs: 2200, origem: "https://tenor.com/view/2024379736521309500" },
  { titulo: "Absolute Cinema", arquivo: "/memes/tenor/absolute-cinema.gif", tags: ["ego"], duracaoMs: 3200, origem: "https://tenor.com/view/1981103250719790110" },
  { titulo: "Gato Aplaudindo", arquivo: "/memes/tenor/gato-aplaudindo.gif", tags: ["ego"], duracaoMs: 3200, origem: "https://tenor.com/view/3910325972591826807" },
  { titulo: "Speed Tung Tung Sahur", arquivo: "/memes/tenor/speed-tung-tung-sahur.gif", tags: ["ego", "engraçado"], duracaoMs: 2500, origem: "https://tenor.com/view/10428067446774163436" },
  { titulo: "Cachorro de Pé", arquivo: "/memes/tenor/cachorro-ia.gif", tags: ["ego"], duracaoMs: 3200, origem: "https://tenor.com/view/2448087680367780623" },
];

/** Memes que versões antigas do seed criavam e que este catálogo substitui. */
export const MEMES_ANTIGOS = [
  "Gato Triste",
  "Esqueleto Rindo",
  "Olhos Surpresos",
  "Suor Ansioso",
  "Rock Eyebrow",
  "Comum",
  "Incomum",
  "Lendário",
  "Mítico",
  "Aura",
  "Ego",
];
