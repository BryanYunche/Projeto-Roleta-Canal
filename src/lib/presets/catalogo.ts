import type { EstiloSelecao, EstiloTick, ThemeId } from "../roulette/types";
import { LIMITE_ROTULO, coresSolidas } from "../color/shade";

/**
 * Catálogo inicial do estúdio. Cada roleta, atributo e valor tem uma descrição
 * escrita em linguagem visual: é ela que monta o prompt da imagem de IA no fim do vídeo.
 * Os valores vão do mais comum ao mais raro; o peso sobe junto e a chance cai.
 */

/** Índice 0 é o mais comum, o último é o lendário. Peso maior reduz a chance. */
export const PESOS = [2, 5, 10, 20, 35, 50, 75, 100, 150, 220, 320, 450, 600, 800, 1000] as const;

/** Peso de cada posição: escada inteira com 15 valores, espalhada com menos. */
export function pesosEspalhados(quantidade: number): number[] {
  if (quantidade < 2 || quantidade > PESOS.length) {
    throw new Error(`Um atributo precisa de 2 a ${PESOS.length} valores; veio ${quantidade}.`);
  }
  return Array.from({ length: quantidade }, (_, index) => PESOS[Math.round((index * (PESOS.length - 1)) / (quantidade - 1))]);
}

/** Nome curto da fatia, descrição visual. */
export type ValorCatalogo = readonly [nome: string, descricao: string];

export type AtributoCatalogo = {
  titulo: string;
  descricao: string;
  icone: string;
  cor: string;
  itens: readonly ValorCatalogo[];
};

export type RoletaCatalogo = {
  nome: string;
  /** Prefixo do título de cada atributo no banco, para não colidir entre roletas. */
  prefixo: string;
  descricao: string;
  tema: ThemeId;
  fonte: string;
  corFundoVideo: string;
  corLetraGlobal: string;
  estiloTick: Exclude<EstiloTick, "MUDO">;
  estiloSelecao: Exclude<EstiloSelecao, "MUDO">;
  revelacao: { titulo: string; prompt: string };
  atributos: AtributoCatalogo[];
};

export type ItemPreset = {
  ordem: number;
  nome: string;
  descricao: string;
  peso: number;
  corFundo: string;
  corLetra: string;
  tipoLetra: string;
};

export type CategoriaPreset = {
  nome: string;
  descricao: string;
  icone: string;
  corDestaque: string;
  itens: ItemPreset[];
};

export const ROLETAS_CATALOGO: RoletaCatalogo[] = [
  {
    nome: "D&D: Ficha de Personagem",
    prefixo: "D&D",
    descricao:
      "Criação de um personagem jogador para uma ficha de Dungeons & Dragons 5ª edição: RPG de mesa de alta fantasia medieval, no clima dos Reinos Esquecidos, com tavernas, masmorras, dragões, magia arcana e divina. Cada giro preenche um campo da ficha e, no fim, temos um aventureiro completo pronto para a primeira sessão.",
    tema: "RPG",
    fonte: "MedievalSharp",
    corFundoVideo: "#0b0806",
    corLetraGlobal: "#f7ecd9",
    estiloTick: "MADEIRA",
    estiloSelecao: "FANFARRA",
    revelacao: {
      titulo: "Seu personagem:",
      prompt:
        "Retrato de corpo inteiro de um personagem de Dungeons & Dragons, alta fantasia medieval: {Espécie} {Classe}.\n{ficha}\nEstilo pintura digital de fantasia épica, iluminação dramática, cenário de aventura coerente com o personagem, rosto expressivo, sem texto, formato vertical 9:16.",
    },
    atributos: [
      {
        titulo: "Espécie",
        descricao: "a espécie jogável do personagem, que define altura, rosto, pele e traços ancestrais",
        icone: "🧝",
        cor: "#15803d",
        itens: [
          ["Humano", "humano comum de feições marcantes, sem traços mágicos aparentes"],
          ["Halfling", "pequenino de 90 cm, pés descalços peludos, bochechas rosadas e sorriso simpático"],
          ["Anão", "baixo e robusto, barba longa trançada com anéis de metal, ombros largos e pele curtida"],
          ["Elfo", "alto e esguio, orelhas pontudas, traços delicados e olhos amendoados brilhantes"],
          ["Gnomo", "minúsculo e curioso, nariz grande, cabelo arrepiado e óculos de inventor"],
          ["Meio-Orc", "pele verde-acinzentada, presas inferiores salientes e musculatura enorme"],
          ["Tiefling", "pele vermelha, chifres curvos, cauda fina e olhos dourados sem pupila"],
          ["Draconato", "humanoide dracônico coberto de escamas metálicas, focinho de dragão e sopro elemental"],
          ["Golias", "gigante de 2,4 m, pele cinzenta como pedra, marcas tribais e cabeça raspada"],
          ["Changeling", "metamorfo de pele pálida acinzentada, olhos totalmente brancos e rosto que muda de forma"],
          ["Aasimar", "humano tocado pelos céus, olhos luminosos, auréola dourada e asas espectrais de luz"],
        ],
      },
      {
        titulo: "Classe",
        descricao: "a classe de aventureiro, que define o papel no grupo, as roupas e o tipo de poder",
        icone: "⚔️",
        cor: "#b91c1c",
        itens: [
          ["Guerreiro", "armadura de placas amassada de batalhas, escudo pesado e postura disciplinada"],
          ["Ladino", "capuz escuro, armadura de couro leve, adagas escondidas e olhar furtivo"],
          ["Patrulheiro", "manto verde de viajante, arco longo nas costas e um lobo companheiro"],
          ["Bárbaro", "peito nu cheio de cicatrizes, peles de animais nos ombros e fúria nos olhos"],
          ["Clérigo", "vestes sacerdotais, símbolo sagrado brilhando no peito e maça de guerra"],
          ["Monge", "túnica simples, pés descalços, punhos enfaixados e pose de artes marciais"],
          ["Bardo", "roupas coloridas e extravagantes, alaúde mágico e sorriso carismático"],
          ["Druida", "manto de folhas e galhos, cajado de madeira viva e pequenos animais por perto"],
          ["Paladino", "armadura reluzente com emblema sagrado e espada envolta em luz divina"],
          ["Feiticeiro", "magia selvagem escapando da pele em faíscas, marcas arcanas e olhos faiscantes"],
          ["Bruxo", "pacto com uma entidade sombria, um olho de outra cor e tomo amaldiçoado acorrentado"],
          ["Mago", "robe estrelado, grimório pesado, cajado alto e runas flutuando no ar"],
          ["Artífice", "óculos de proteção, cinto de ferramentas e engenhocas arcanas movidas a vapor"],
        ],
      },
      {
        titulo: "Antecedente",
        descricao: "a vida do personagem antes da aventura, visível nas roupas, cicatrizes e objetos pessoais",
        icone: "📜",
        cor: "#a16207",
        itens: [
          ["Camponês", "roupas simples de lavoura, mãos calejadas e chapéu de palha"],
          ["Artesão", "avental de couro chamuscado e ferramentas de ofício penduradas no cinto"],
          ["Marinheiro", "lenço na cabeça, tatuagens náuticas e pele queimada de sol"],
          ["Criminoso", "cicatriz atravessando o rosto e roupas escuras de quem vive nas sombras"],
          ["Soldado", "insígnia de batalhão desbotada e porte militar rígido"],
          ["Acólito", "contas de oração no pulso e roupas de templo bem passadas"],
          ["Sábio", "pergaminhos debaixo do braço, tinta nos dedos e óculos redondos"],
          ["Artista", "traje teatral chamativo, maquiagem dramática e uma máscara presa ao cinto"],
          ["Eremita", "cabelo desgrenhado, roupas rústicas de quem viveu anos isolado"],
          ["Nobre", "roupas finas bordadas a ouro, anel de sinete e postura altiva"],
          ["Forasteiro", "trajes de terras distantes, amuletos de osso e pinturas no rosto"],
          ["Herói do Povo", "capa remendada que os aldeões costuraram em sua homenagem"],
        ],
      },
      {
        titulo: "Alinhamento",
        descricao: "a bússola moral do personagem, que muda a expressão, a postura e a aura dele",
        icone: "⚖️",
        cor: "#475569",
        itens: [
          ["Neutro e Bom", "olhar gentil e sorriso acolhedor"],
          ["Caótico e Bom", "sorriso rebelde, roupas desalinhadas e ar de justiceiro livre"],
          ["Neutro", "expressão serena e equilibrada, difícil de ler"],
          ["Leal e Bom", "postura ereta, olhar firme e aura de proteção"],
          ["Caótico e Neutro", "sorriso imprevisível e brilho travesso nos olhos"],
          ["Leal e Neutro", "expressão fria e metódica, roupas impecavelmente organizadas"],
          ["Neutro e Mau", "sorriso calculista e sombras ao redor do rosto"],
          ["Leal e Mau", "porte de tirano, olhar gélido e símbolos de dominação"],
          ["Caótico e Mau", "risada insana, olhos vermelhos e aura de destruição"],
        ],
      },
      {
        titulo: "Atributo Forte",
        descricao: "o valor mais alto da ficha, de 3 a 20, que molda o físico ou a presença do personagem",
        icone: "🎲",
        cor: "#7c3aed",
        itens: [
          ["Força 14", "braços fortes de quem carrega peso todo dia"],
          ["Destreza 15", "corpo ágil e flexível, sempre pronto para esquivar"],
          ["Constituição 15", "físico resistente, ombros largos e aparência saudável"],
          ["Sabedoria 16", "olhar atento e calmo, percebe tudo ao redor"],
          ["Inteligência 16", "testa franzida de quem calcula tudo, olhos analíticos"],
          ["Carisma 17", "beleza magnética e presença que domina o ambiente"],
          ["Força 18", "musculatura descomunal, veias saltadas e mãos enormes"],
          ["Destreza 19", "movimentos tão rápidos que deixam rastros no ar"],
          ["Carisma 20", "aura quase sobrenatural que faz todos pararem para olhar"],
          ["Inteligência 20", "olhos que brilham com conhecimento arcano infinito"],
        ],
      },
      {
        titulo: "Arma",
        descricao: "a arma principal que o personagem empunha",
        icone: "🗡️",
        cor: "#57534e",
        itens: [
          ["Bordão", "cajado simples de madeira gasta"],
          ["Adaga", "adaga curta de aço com cabo de couro"],
          ["Clava", "clava rústica de madeira cravejada de pregos"],
          ["Lança", "lança longa com ponta de ferro e fitas amarradas"],
          ["Arco Curto", "arco curto de madeira flexível com aljava de flechas"],
          ["Espada Curta", "espada curta e larga, prática para combates apertados"],
          ["Maça Estrela", "maça com esfera de ferro cheia de espinhos"],
          ["Arco Longo", "arco longo élfico entalhado com folhas"],
          ["Espada Longa", "espada longa clássica de cavaleiro com guarda em cruz"],
          ["Rapieira", "rapieira fina e elegante com guarda em espiral"],
          ["Machado Grande", "machado de batalha de duas mãos com lâmina dupla"],
          ["Montante", "espada enorme de duas mãos, quase da altura do dono"],
          ["Lâmina Vorpal", "espada lendária de fio prateado capaz de decepar qualquer coisa"],
        ],
      },
      {
        titulo: "Magia Marcante",
        descricao: "a magia ou truque que vira a assinatura do personagem em combate",
        icone: "✨",
        cor: "#0ea5e9",
        itens: [
          ["Luz", "pequena esfera de luz flutuando ao lado da cabeça"],
          ["Mãos Mágicas", "mão espectral translúcida que flutua e pega objetos"],
          ["Raio de Fogo", "brasa incandescente faiscando entre os dedos"],
          ["Curar Ferimentos", "luz verde suave curando cortes nas mãos"],
          ["Mísseis Mágicos", "três dardos de energia roxa orbitando o corpo"],
          ["Invisibilidade", "metade do corpo desaparecendo em um brilho transparente"],
          ["Bola de Fogo", "explosão de chamas laranja crescendo na palma da mão"],
          ["Relâmpago", "raios azuis serpenteando pelos braços"],
          ["Porta Dimensão", "portal circular brilhante se abrindo atrás do personagem"],
          ["Muralha de Fogo", "parede de chamas erguida ao redor"],
          ["Ressurreição", "aura dourada intensa e penas de luz caindo do céu"],
          ["Chuva Meteoros", "meteoros flamejantes riscando o céu atrás dele"],
          ["Desejo", "runas cósmicas girando e realidade se dobrando ao redor"],
        ],
      },
      {
        titulo: "Item Mágico",
        descricao: "o item mágico que o personagem carrega e que aparece no visual",
        icone: "💍",
        cor: "#ca8a04",
        itens: [
          ["Poção de Cura", "frasco vermelho brilhante pendurado no cinto"],
          ["Corda Mágica", "corda dourada que se enrola sozinha no ombro"],
          ["Capa Élfica", "capa verde-acinzentada que se mistura ao ambiente"],
          ["Bolsa Devoradora", "bolsinha de couro com uma boca de dentes no fecho"],
          ["Botas Aladas", "botas de couro com pequenas asas nos calcanhares"],
          ["Anel Invisível", "anel de prata com uma pedra que emite névoa"],
          ["Varinha de Fogo", "varinha de madeira vermelha com a ponta em brasa"],
          ["Manto Deslocante", "manto que faz o corpo parecer estar meio passo ao lado"],
          ["Lâmina de Chamas", "espada envolta em fogo permanente"],
          ["Cajado do Poder", "cajado de cristal pulsando energia arcana"],
          ["Olho de Vecna", "artefato sombrio: um olho mumificado incrustado no rosto, brilhando roxo"],
        ],
      },
      {
        titulo: "Traço",
        descricao: "o traço de personalidade ou defeito marcante, que aparece na expressão e na pose",
        icone: "🎭",
        cor: "#db2777",
        itens: [
          ["Teimoso", "braços cruzados e queixo erguido"],
          ["Glutão", "coxa de frango na mão e migalhas na roupa"],
          ["Medroso", "olhos arregalados e corpo encolhido"],
          ["Brincalhão", "sorriso travesso e piscadela"],
          ["Desconfiado", "olhos semicerrados olhando de lado"],
          ["Ganancioso", "saco de moedas de ouro agarrado ao peito"],
          ["Romântico", "rosa vermelha presa na roupa e olhar sonhador"],
          ["Vingativo", "punho cerrado e olhar de ódio contido"],
          ["Honrado", "mão no peito em juramento solene"],
          ["Lunático", "sorriso torto, cabelo arrepiado e olhar perdido"],
        ],
      },
      {
        titulo: "Destino",
        descricao: "até onde a lenda do personagem chega no fim da campanha",
        icone: "🐉",
        cor: "#e11d48",
        itens: [
          ["Morre no Nível 1", "cai na primeira masmorra; aparece com um sorriso bobo e uma flecha no chapéu"],
          ["Guarda da Vila", "protege uma vila pequena com uma lanterna na mão"],
          ["Caça-Goblins", "colar de orelhas de goblin e ar de veterano"],
          ["Herói Regional", "medalha reluzente e multidão comemorando ao fundo"],
          ["Mata um Dragão", "pé apoiado sobre a cabeça de um dragão derrotado"],
          ["Lorde de Castelo", "trono de pedra e estandarte com o próprio brasão"],
          ["Herói Nível 20", "armadura lendária e aura de poder máximo"],
          ["Semideus", "flutuando com luz divina e olhos brilhando como estrelas"],
          ["Lenda Eterna", "estátua gigante em sua honra atrás dele e bardos cantando sua história"],
        ],
      },
    ],
  },
  {
    nome: "Evolução: Forma de Vida",
    prefixo: "Evolução",
    descricao:
      "Simulação de evolução de uma forma de vida a partir da fase celular: tudo começa com uma única célula em um planeta primordial e, a cada giro, a espécie ganha um traço novo (metabolismo, plano corporal, habitat, locomoção, revestimento, sentidos e defesas) até chegar ao ápice. O resultado é uma criatura nunca vista, mas biologicamente plausível.",
    tema: "TOON",
    fonte: "Fredoka",
    corFundoVideo: "#04140f",
    corLetraGlobal: "#ecfdf5",
    estiloTick: "GOTA",
    estiloSelecao: "CRISTAL",
    revelacao: {
      titulo: "Evoluiu para:",
      prompt:
        "Fotografia realista, estilo documentário de natureza, de uma criatura nunca vista que é o resultado desta evolução:\n{ficha}\nA criatura aparece inteira no seu habitat ({Habitat}), com anatomia coerente com todos os traços acima, luz natural, alta definição, sem texto, formato vertical 9:16.",
    },
    atributos: [
      {
        titulo: "Berço da Vida",
        descricao: "o ambiente primordial onde a primeira célula surgiu, que deixa marcas na química e nas cores da espécie",
        icone: "🌋",
        cor: "#ea580c",
        itens: [
          ["Poça Rasa", "poça morna à beira-mar sob um sol forte; cores claras e pele translúcida"],
          ["Lama Quente", "lodo vulcânico borbulhante e rico em enxofre; tons ocre e amarelados"],
          ["Oceano Raso", "mar raso e iluminado; tons azul-esverdeados"],
          ["Fonte Termal", "chaminé no fundo do mar cuspindo água fervente e minerais; tons escuros e metálicos"],
          ["Gelo Antigo", "bolhas de água líquida presas em gelo eterno; tons brancos e azul-gelo"],
          ["Lago Ácido", "lago amarelo-esverdeado e corrosivo; manchas neon na pele"],
          ["Caverna Escura", "rios subterrâneos sem luz; corpo pálido e sem pigmento"],
          ["Nuvens Ácidas", "gotas suspensas na atmosfera densa de um planeta; corpo leve e gasoso"],
          ["Meteorito", "veio do espaço dentro de uma rocha; textura mineral com veios brilhantes"],
          ["Lua Gelada", "oceano escondido sob a crosta de uma lua congelada; bioluminescência azul"],
        ],
      },
      {
        titulo: "Célula",
        descricao: "o tipo da primeira célula da linhagem, a base de tudo o que vem depois",
        icone: "🦠",
        cor: "#16a34a",
        itens: [
          ["Bactéria", "célula simples sem núcleo; a criatura final é resistente e simples"],
          ["Arqueia", "célula que adora condições extremas; a criatura suporta calor e sal"],
          ["Ameba", "célula gelatinosa que muda de forma; corpo maleável"],
          ["Alga Unicelular", "célula verde que faz fotossíntese; manchas verdes no corpo"],
          ["Protozoário", "célula coberta de cílios; pelos finos e móveis pelo corpo"],
          ["Fungo Primitivo", "célula com filamentos; textura de cogumelo e esporos"],
          ["Célula Colonial", "células que vivem grudadas; corpo formado por muitos módulos"],
          ["Célula Gigante", "uma única célula enorme; organismo com um núcleo visível por dentro"],
          ["Cristal Vivo", "vida mineral que cresce como cristal; facetas translúcidas no corpo"],
          ["Silício Vivo", "bioquímica baseada em silício; pele vítrea e cintilante"],
        ],
      },
      {
        titulo: "Energia",
        descricao: "de onde a espécie tira energia para viver, o que muda a cor, a pele e o comportamento",
        icone: "⚡",
        cor: "#eab308",
        itens: [
          ["Fermentação", "digere açúcares devagar; corpo inchado e movimentos lentos"],
          ["Filtração", "filtra partículas da água; cerdas e leques na boca"],
          ["Fotossíntese", "pele com folhas ou placas verdes que se abrem para o sol"],
          ["Decomposição", "come matéria morta; boca larga e cheiro forte, tons escuros"],
          ["Quimiossíntese", "come minerais e gases; boca de raspar rochas e pele metálica"],
          ["Parasitismo", "vive às custas de outros; ganchos e ventosas no corpo"],
          ["Predação", "caçador ativo; dentes afiados e olhos voltados para frente"],
          ["Bioeletricidade", "órgãos que geram eletricidade; faíscas azuis entre as placas do corpo"],
          ["Termossíntese", "absorve calor do ambiente; veias alaranjadas brilhando como brasa"],
          ["Radiossíntese", "absorve radiação; brilho verde fraco saindo de dentro do corpo"],
        ],
      },
      {
        titulo: "Corpo",
        descricao: "o plano corporal, a simetria e a organização que o corpo adulto segue",
        icone: "🧬",
        cor: "#0d9488",
        itens: [
          ["Colônia Mole", "massa macia de células unidas, sem forma definida"],
          ["Radial", "simetria radial como uma estrela-do-mar, braços ao redor de um centro"],
          ["Bilateral", "lados esquerdo e direito espelhados, com cabeça e cauda"],
          ["Segmentado", "corpo feito de anéis repetidos, como uma centopeia"],
          ["Tubular", "corpo longo e cilíndrico, como uma serpente"],
          ["Vertebrado", "esqueleto interno, com coluna e ossos sustentando o corpo"],
          ["Seis Membros", "hexápode: seis membros simétricos ao longo do corpo"],
          ["Assimétrico", "um lado diferente do outro; uma garra enorme e outra pequena"],
          ["Duas Cabeças", "duas cabeças no mesmo corpo, cada uma com o próprio olhar"],
          ["Forma Fluida", "sem forma fixa: escorre e se remodela como líquido vivo"],
        ],
      },
      {
        titulo: "Habitat",
        descricao: "onde a espécie adulta vive, o que define o cenário da foto final e as adaptações do corpo",
        icone: "🌍",
        cor: "#2563eb",
        itens: [
          ["Pântano", "água parada, lama e árvores retorcidas cobertas de musgo"],
          ["Floresta Densa", "floresta tropical úmida, cipós e copas fechadas"],
          ["Savana", "campo aberto de capim dourado com árvores esparsas"],
          ["Recife de Coral", "recife colorido de águas cristalinas"],
          ["Deserto", "dunas de areia escaldante e rochas avermelhadas"],
          ["Tundra", "planície gelada, neve e vento cortante"],
          ["Montanhas", "picos rochosos e penhascos acima das nuvens"],
          ["Cavernas", "cavernas gigantes com cristais e rios subterrâneos"],
          ["Mar Profundo", "abismo oceânico escuro, iluminado só por bioluminescência"],
          ["Céu Aberto", "vive flutuando entre as nuvens, quase sem tocar o chão"],
          ["Vulcão Ativo", "rios de lava, cinzas e rochas incandescentes"],
        ],
      },
      {
        titulo: "Locomoção",
        descricao: "como a criatura se move, o que dá forma aos membros",
        icone: "🦵",
        cor: "#9333ea",
        itens: [
          ["Rasteja", "corpo colado ao chão, desliza com músculos ondulantes"],
          ["Nadadeiras", "nadadeiras largas e cauda achatada"],
          ["Tentáculos", "vários tentáculos flexíveis com ventosas"],
          ["Quatro Patas", "quatro patas fortes de quadrúpede"],
          ["Bípede", "anda ereto sobre duas pernas"],
          ["Saltador", "pernas traseiras enormes, como as de um canguru"],
          ["Escalador", "garras curvas e cauda preênsil para subir em tudo"],
          ["Planador", "membranas de pele entre os membros para planar"],
          ["Asas", "asas grandes e funcionais para voo verdadeiro"],
          ["Propulsão a Jato", "expele água ou gás por um sifão para disparar"],
          ["Levitação", "bolsas de gás mais leve que o ar, flutua devagar"],
        ],
      },
      {
        titulo: "Revestimento",
        descricao: "o que cobre o corpo, a parte que mais aparece na foto",
        icone: "🛡️",
        cor: "#b45309",
        itens: [
          ["Pele Nua", "pele lisa e úmida, como a de um anfíbio"],
          ["Pele Viscosa", "camada de muco brilhante e escorregadio"],
          ["Escamas", "escamas sobrepostas, como as de um réptil"],
          ["Penas", "penas macias e coloridas"],
          ["Pelagem", "pelos densos e fofos"],
          ["Carapaça", "casco duro e arredondado nas costas"],
          ["Placas Ósseas", "placas de osso encaixadas como uma armadura"],
          ["Espinhos", "corpo coberto de espinhos longos"],
          ["Pele Camaleão", "pele que muda de cor e padrão conforme o fundo"],
          ["Pele Luminosa", "manchas bioluminescentes que piscam em azul e verde"],
          ["Cristais", "cristais translúcidos crescendo pelo corpo"],
        ],
      },
      {
        titulo: "Sentido",
        descricao: "um sentido especial que muda o formato da cabeça e do rosto da criatura",
        icone: "👁️",
        cor: "#0891b2",
        itens: [
          ["Olhos Simples", "dois olhos pequenos e redondos"],
          ["Antenas", "um par de antenas longas e sensíveis"],
          ["Bigodes Sensores", "bigodes longos que sentem vibrações"],
          ["Olhos Compostos", "olhos enormes e multifacetados, como os de um inseto"],
          ["Ecolocalização", "orelhas enormes em forma de concha e boca que emite estalos"],
          ["Visão Térmica", "fossetas sensoras de calor entre os olhos"],
          ["Sentido Elétrico", "pontinhos sensores pelo focinho que captam eletricidade"],
          ["Visão UV", "olhos com íris iridescentes que enxergam ultravioleta"],
          ["Mil Olhos", "dezenas de olhos espalhados pelo corpo"],
          ["Telepatia", "cabeça grande e translúcida com um cérebro que brilha"],
        ],
      },
      {
        titulo: "Defesa",
        descricao: "a arma de sobrevivência da espécie contra predadores",
        icone: "🦂",
        cor: "#be123c",
        itens: [
          ["Camuflagem", "cores e padrões que se confundem com o ambiente"],
          ["Fuga Rápida", "corpo aerodinâmico feito para correr ou nadar muito rápido"],
          ["Casco Duro", "se fecha dentro de uma couraça resistente"],
          ["Veneno", "cores de alerta vivas e glândulas de veneno"],
          ["Ferrão", "cauda terminando em um ferrão afiado"],
          ["Tinta Escura", "solta uma nuvem de tinta preta para fugir"],
          ["Mimetismo", "imita uma espécie perigosa, com falsos olhos gigantes no corpo"],
          ["Choque Elétrico", "descarga elétrica visível na pele"],
          ["Spray Ácido", "glândulas que borrifam ácido fumegante"],
          ["Regeneração", "regenera membros; cicatrizes brilhantes de partes que cresceram de novo"],
          ["Hipnose", "padrões espirais pulsantes que hipnotizam quem olha"],
        ],
      },
      {
        titulo: "Ápice",
        descricao: "o ápice evolutivo da espécie: o tamanho e a inteligência finais",
        icone: "👑",
        cor: "#7c3aed",
        itens: [
          ["Microscópico", "continua minúsculo, visto bem de perto como em uma macrofotografia"],
          ["Tamanho de Rato", "pequeno, do tamanho de um rato, ágil e curioso"],
          ["Tamanho de Lobo", "porte médio de um lobo, caçador esperto"],
          ["Vive em Bando", "aparece em grupo, com vários indivíduos cooperando"],
          ["Gigante Calmo", "do tamanho de um elefante, pacífico e lento"],
          ["Usa Ferramentas", "segura uma ferramenta improvisada com olhar inteligente"],
          ["Mente Colmeia", "milhares de indivíduos ligados por um brilho em comum"],
          ["Titã Colossal", "gigantesco como um prédio, as árvores parecem grama ao redor"],
          ["Civilização", "veste adornos, constrói estruturas e tem olhar de sabedoria ancestral"],
          ["Ser Cósmico", "transcendeu o corpo: silhueta feita de estrelas e energia"],
        ],
      },
    ],
  },
];

export function nomeAtributo(roleta: Pick<RoletaCatalogo, "prefixo">, atributo: Pick<AtributoCatalogo, "titulo">) {
  return `${roleta.prefixo} · ${atributo.titulo}`;
}

function montar(): CategoriaPreset[] {
  const categorias: CategoriaPreset[] = [];
  for (const roleta of ROLETAS_CATALOGO) {
    for (const atributo of roleta.atributos) {
      const nome = nomeAtributo(roleta, atributo);
      const pesos = pesosEspalhados(atributo.itens.length);
      const cores = coresSolidas(atributo.itens.length);
      const itens = atributo.itens.map(([rotulo, descricao], index) => {
        if ([...rotulo].length > LIMITE_ROTULO) throw new Error(`${nome}: "${rotulo}" passa de ${LIMITE_ROTULO} caracteres.`);
        return {
          ordem: index,
          nome: rotulo,
          descricao,
          peso: pesos[index],
          corFundo: cores[index].corFundo,
          corLetra: cores[index].corLetra,
          tipoLetra: roleta.fonte,
        };
      });
      categorias.push({ nome, descricao: atributo.descricao, icone: atributo.icone, corDestaque: atributo.cor, itens });
    }
  }
  return categorias;
}

export const CATEGORIAS_CATALOGO: CategoriaPreset[] = montar();

/** Roletas prontas para o seed, com descrição e revelação final já configuradas. */
export function projetosCatalogo() {
  return ROLETAS_CATALOGO.map((roleta) => ({
    nome: roleta.nome,
    descricao: roleta.descricao,
    tema: roleta.tema,
    corFundoVideo: roleta.corFundoVideo,
    corLetraGlobal: roleta.corLetraGlobal,
    tempoGiroSegundos: 4.5,
    tempoTransicaoSegundos: 0.8,
    tempoFichaFinalSegundos: 4,
    modoMusica: "ALEATORIA" as const,
    faixa: null as string | null,
    volumeMusica: 0.45,
    fadeInSegundos: 1.2,
    fadeOutSegundos: 1.4,
    estiloTick: roleta.estiloTick,
    volumeTick: 0.55,
    gapTickSegundos: 0.055,
    estiloSelecao: roleta.estiloSelecao,
    volumeSelecao: 0.7,
    revelacaoAtiva: true,
    tituloRevelacao: roleta.revelacao.titulo,
    promptRevelacao: roleta.revelacao.prompt,
    tempoRevelacaoSegundos: 4.5,
    categorias: roleta.atributos.map((atributo) => nomeAtributo(roleta, atributo)),
  }));
}

export function resumoCatalogo() {
  return {
    roletas: ROLETAS_CATALOGO.length,
    atributos: CATEGORIAS_CATALOGO.length,
    valores: CATEGORIAS_CATALOGO.reduce((total, categoria) => total + categoria.itens.length, 0),
  };
}
