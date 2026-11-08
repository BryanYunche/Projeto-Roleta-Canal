import type { ThemeId } from "../roulette/types";
import { coresSolidas } from "../color/shade";
import { encurtarNome } from "./rotulo";

/** Índice 0 é o mais comum. Índice 14 é o lendário. Peso maior reduz a chance. */
export const PESOS = [2, 5, 10, 20, 35, 50, 75, 100, 150, 220, 320, 450, 600, 800, 1000] as const;

export type UniversoPreset = "RPG" | "MITOLOGIA" | "DESENHO" | "ANIME";

/**
 * Desenho usa o tema visual TOON: é o universo "Desenho" do estúdio
 * (fonte Bangers, rótulo Desenho). O enum do banco não tem um valor DESENHO.
 */
export const UNIVERSO_TEMA: Record<UniversoPreset, ThemeId> = {
  RPG: "RPG",
  MITOLOGIA: "MITOLOGIA",
  DESENHO: "TOON",
  ANIME: "ANIME",
};

export const UNIVERSO_FONTE: Record<UniversoPreset, string> = {
  RPG: "Cinzel",
  MITOLOGIA: "Cinzel Decorative",
  DESENHO: "Bangers",
  ANIME: "Rajdhani",
};

export const UNIVERSO_ROTULO: Record<UniversoPreset, string> = {
  RPG: "RPG",
  MITOLOGIA: "Mitologia",
  DESENHO: "Desenho",
  ANIME: "Anime",
};

const COR_FAMILIA = {
  raca: "#3B82F6",
  forca: "#DC2626",
  destreza: "#16A34A",
  constituicao: "#D97706",
  sabedoria: "#7C3AED",
  maldicao: "#BE123C",
  profissao: "#0F766E",
  classe: "#EA580C",
  mutacao: "#9333EA",
  vigor: "#CA8A04",
  destino: "#B45309",
  universo: "#4F46E5",
} as const;

const FUNDO_VIDEO: Record<UniversoPreset, string> = {
  RPG: "#07060b",
  MITOLOGIA: "#120e0a",
  DESENHO: "#14081c",
  ANIME: "#07060b",
};

const ORDEM_UNIVERSO: UniversoPreset[] = ["RPG", "MITOLOGIA", "DESENHO", "ANIME"];

export type ItemPreset = {
  ordem: number;
  nome: string;
  peso: number;
  corFundo: string;
  corLetra: string;
  tipoLetra: string;
  memeTag: string;
};

export type RoletaPreset = {
  ordem: number;
  nome: string;
  icone: string;
  corDestaque: string;
  corFundoVideo: string;
  corLetraGlobal: string;
  universo: UniversoPreset;
  tema: ThemeId;
  tipoLetra: string;
  itens: ItemPreset[];
};

/** Do mais comum ao mais raro. Aura e ego ficam no topo da escala. */
export function tagPorPeso(peso: number) {
  if (peso <= 20) return "comum";
  if (peso <= 75) return "incomum";
  if (peso <= 220) return "lendario";
  if (peso <= 450) return "mitico";
  if (peso <= 800) return "aura";
  return "ego";
}

export function mapearItem(index: number, nome: string, universo: UniversoPreset, quantidade: number): ItemPreset {
  const tom = coresSolidas(quantidade)[index];
  return {
    ordem: index,
    nome: encurtarNome(nome),
    peso: PESOS[index],
    corFundo: tom.corFundo,
    corLetra: tom.corLetra,
    tipoLetra: UNIVERSO_FONTE[universo],
    memeTag: tagPorPeso(PESOS[index]),
  };
}

type Familia = {
  icone: string;
  cor: string;
  nome: Record<UniversoPreset, string>;
  itens: Record<UniversoPreset, readonly string[]>;
};

const FAMILIAS: Familia[] = [
  {
    icone: "🧬",
    cor: COR_FAMILIA.raca,
    nome: { RPG: "Raça", MITOLOGIA: "Raça", DESENHO: "Personagem", ANIME: "Personagem" },
    itens: {
      RPG: ["Humano Aldeão", "Goblin", "Kobold", "Halfling", "Anão da Montanha", "Orc", "Elfo da Floresta", "Meio-Gigante", "Tiefling", "Draconato", "Drow (Elfo Negro)", "Vampiro Nobre", "Lich Imortal", "Nephilim", "Dragão Ancestral Polimorfado"],
      MITOLOGIA: ["Mortal", "Sátiro", "Ninfa", "Centauro", "Minotauro", "Anão de Svartalfheim", "Elfo de Alfheim", "Górgona", "Ciclope Forjador", "Einherjar", "Valquíria", "Gigante de Gelo (Jotun)", "Semideus Olímpico", "Titã Ancestral", "Divindade Primordial"],
      DESENHO: ["Bob Esponja", "Coragem, o Cão Covarde", "Pica-Pau", "Pernalonga", "Johnny Bravo", "Finn, o Humano", "Mutante Rex", "Danny Phantom", "Samurai Jack", "Kim Possible", "Aang (Avatar)", "Estelar (Jovens Titãs)", "Ravena", "Rick Sanchez", "Ben 10 (Omnitrix Mestre)"],
      ANIME: ["Yamcha", "Usopp", "Sakura Haruno", "Tanjiro Kamado", "Edward Elric", "Killua Zoldyck", "Levi Ackerman", "Roronoa Zoro", "Ichigo Kurosaki", "Naruto Uzumaki", "Monkey D. Luffy", "Satoru Gojo", "Son Goku", "Rimuru Tempest", "Saitama"],
    },
  },
  {
    icone: "💪",
    cor: COR_FAMILIA.forca,
    nome: { RPG: "Força", MITOLOGIA: "Força", DESENHO: "Força", ANIME: "Força" },
    itens: {
      RPG: ["Braço de Palito (-2 FOR)", "Camponês Franzino", "Escudeiro Iniciante", "Guarda da Taverna", "Lenhador Robusto", "Soldado de Infantaria", "Ferreiro Anão", "Guerreiro de Elite", "Bárbaro em Fúria", "Campeão da Arena", "Força de Ogro", "Punho de Golem", "Esmagador de Muralhas", "Força de Gigante da Tempestade", "Força de Tarrasque (25 FOR)"],
      MITOLOGIA: ["Mortal Faminto", "Remador de Galé", "Soldado Espartano", "Caçador de Javalis", "Guerreiro Berserker", "Aquiles", "Teseu", "Ajax, o Grande", "Beowulf", "Sansão (Cabelo Intacto)", "Polifemo (Ciclope)", "Hércules", "Kratos (Espartano Divino)", "Thor (Com Cinturão Megingjörð)", "Atlas (Sustentador do Céu)"],
      DESENHO: ["Plankton", "Bob Esponja (Urso de Pelúcia)", "Frangolino", "Salsicha", "Johnny Bravo", "Eduardo (Mansão Foster)", "Jake, o Cão", "Sr. Incrível", "Quatro Braços (Ben 10)", "Enormossauro Supremo", "Docinho (Meninas Superpoderosas)", "He-Man", "Hércules (Disney)", "Popeye (Com Espinafre)", "Omni-Man"],
      ANIME: ["Otaku Sedentário", "Genin de Konoha", "Caçador Rank E", "Lutador do Torneio de Artes Marciais", "Puri-Puri Prisoner", "Alex Louis Armstrong", "Tsunade (Byakugou)", "Kenpachi Zaraki", "Might Guy (8º Portão)", "Toguro (100% de Força)", "Kaido (Forma Híbrida)", "All Might (Auge)", "Escanor (The One - Meio-Dia)", "Broly (Super Saiyajin Lendário)", "Saitama (Soco Sério)"],
    },
  },
  {
    icone: "🎯",
    cor: COR_FAMILIA.destreza,
    nome: { RPG: "Destreza", MITOLOGIA: "Destreza", DESENHO: "Destreza", ANIME: "Destreza" },
    itens: {
      RPG: ["Desajeitado em Armadura Pesada", "Pés de Chumbo", "Batedor de Carteiras Amador", "Malabarista de Feira", "Ladino de Beco", "Arqueiro da Milícia", "Acrobata de Circo", "Duelista de Rapieira", "Patrulheiro Élfico", "Monge do Caminho da Sombra", "Assassino da Guilda", "Dançarino das Lâminas", "Mestre dos Reflexos Intocável", "Fantasma Etéreo", "Avatar da Velocidade Pura"],
      MITOLOGIA: ["Tartaruga Mancando", "Mensageiro a Pé", "Corredor Olímpico", "Caçadora de Ártemis", "Perseu", "Atalanta", "Ulisses (Com Arco)", "Aracne (Tecelã Suprema)", "Loki Transformista", "Quíron", "Ícaro (Em Voo)", "Valquíria Rasante", "Apolo (Flecha Infalível)", "Sun Wukong (Nuvem Voadora)", "Hermes (Sandálias Aladas)"],
      DESENHO: ["Patrick Estrela", "Bicho-Preguiça (Zootopia)", "Pernalonga Esquivando", "Jerry (Tom & Jerry)", "Robin (Jovens Titãs)", "Kim Possible", "Samurai Jack", "Flecha Pêra (Os Incríveis)", "XLR8 (Ben 10)", "Pica-Pau Maluco", "Ligeirinho (Speedy Gonzales)", "Papa-Léguas", "Sonic", "Flash (Liga da Justiça Sem Limites)", "Máskara (Física de Cartum)"],
      ANIME: ["Tropeça no Próprio Pé", "Recruta da Tropa de Exploração", "Ninja da Chuva", "Policial da Soul Society", "Zenitsu (Respiração do Trovão)", "Rock Lee (Sem Pesos)", "Levi Ackerman (DMT)", "Killua (Godspeed / Kanmuru)", "Yoruichi Shihoin (Shunpo)", "Koro-sensei (Mach 20)", "Minato Namikaze (Hiraishin)", "Kizaru (Velocidade da Luz)", "Flashy Flash", "Goku (Instinto Superior Completo)", "Whis (Reflexo Angelical Autônomo)"],
    },
  },
  {
    icone: "🛡️",
    cor: COR_FAMILIA.constituicao,
    nome: { RPG: "Constituição", MITOLOGIA: "Constituição", DESENHO: "Constituição", ANIME: "Constituição" },
    itens: {
      RPG: ["Ossos de Vidro", "Tuberculoso", "Estudioso Pálido", "Viajante Calejado", "Mineiro Anão", "Escudeiro de Ferro", "Cavaleiro Blindado", "Bárbaro Pele de Pedra", "Sangue de Troll (Regeneração)", "Golem de Ferro", "Colosso de Adamantina", "Dragão de Escamas Antigas", "Avatar da Montanha", "Hidra de 9 Cabeças", "Imortalidade do Tarrasque"],
      MITOLOGIA: ["Corpo de Barro Frágil", "Soldado Mortal", "Javali de Erimanto", "Guerreiro Abençoado por Ares", "Minotauro", "Leão da Nemeia (Pele Impenetrável)", "Talos (Gigante de Bronze)", "Aquiles (Banhado no Estige)", "Hidra de Lerna", "Prometeu (Regeneração Eterna)", "Baldur (Imune a Tudo, Exceto Visco)", "Kurma (Tartaruga Cósmica)", "Jörmungandr", "Tifão", "Cipreste Primordial de Yggdrasil"],
      DESENHO: ["Sr. Queijo (Mansão Foster)", "Peixe do 'Minha Perna!'", "Coiote (Wile E. Coyote)", "Tom (Tom & Jerry)", "Bob Esponja (Absorve Socos)", "Musculoso (Apenas um Show)", "Diamante (Ben 10)", "Garnet (Steven Universo)", "Saltitão (Imortal)", "O Gigante de Ferro", "The Tick", "Bala de Canhão Supremo", "Lobo (DC Animated)", "Superman (Série Animada)", "Tio Avô (Imune ao Apagamento)"],
      ANIME: ["Figurante que Desmaia com Haki", "Cidadão Comum", "Gaara (Armadura de Areia)", "Greed (Escudo de Carbono Supremo)", "Kirishima (Unbreakable)", "Hidan (Ritual Jashin)", "Marco, a Fênix (Chamas Regenerativas)", "Ban, o Imortal", "Alucard (Milhões de Almas)", "Majin Buu (Regeneração Celular)", "Kaido (Criatura Mais Forte)", "Cell Perfeito", "Muzan Kibutsuji", "Kars (Forma de Vida Suprema)", "Zamasu Imortal"],
    },
  },
  {
    icone: "📖",
    cor: COR_FAMILIA.sabedoria,
    nome: { RPG: "Sabedoria", MITOLOGIA: "Sabedoria", DESENHO: "Sabedoria", ANIME: "Sabedoria" },
    itens: {
      RPG: ["Ingênuo Facilmente Enganado", "Bêbado da Taverna", "Aprendiz de Biblioteca", "Acólito do Templo", "Curandeiro da Vila", "Monge Meditativo", "Xamã Tribal", "Druida Ancião", "Clérigo Inquisidor", "Oráculo Cego", "Mestre Zen Iluminado", "Arquimago da Torre de Marfim", "Espírito Ancestral da Floresta", "Avatar da Deusa do Conhecimento", "Onisciência Planar"],
      MITOLOGIA: ["Tolo que Desafia os Deuses", "Rei Midas", "Sísifo", "Esfinge de Tebas", "Cassandra (Profetisa)", "Tirésias (Vidente Cego)", "Rei Salomão", "Quíron (Preceptor de Heróis)", "Oráculo de Delfos", "Mimir (Guardião da Fonte)", "Atena", "Thoth (Escriba Divino)", "Odin (Após Beber da Fonte de Mimir)", "Buda Iluminado", "Brahma (Consciência Cósmica)"],
      DESENHO: ["Billy (Billy e Mandy)", "Ed (Du, Dudu e Edu)", "Kronk", "Soos (Gravity Falls)", "Velma Dinkley", "Lisa Simpson", "Mestre Shifu", "Chef (South Park)", "Ford Pines", "Tio Iroh", "Mestre Splinter", "Samurai Jack", "Mestre Oogway", "Professor Paradoxo (Ben 10)", "Prismo / Guardião Cósmico"],
      ANIME: ["Luffy Tentando Fazer um Plano", "Asta", "Jiraiya", "Kakashi Hatake", "Armin Arlert", "Senku Ishigami", "Kurapika", "Shikamaru Nara (QI 200+)", "Itachi Uchiha", "Kisuke Urahara", "L Lawliet", "Lelouch vi Britannia", "Sosuke Aizen", "Mestre Kame (Filosofia Marcial)", "A Verdade (Fullmetal Alchemist)"],
    },
  },
  {
    icone: "👁️",
    cor: COR_FAMILIA.maldicao,
    nome: { RPG: "Maldição", MITOLOGIA: "Maldição", DESENHO: "Maldição", ANIME: "Maldição" },
    itens: {
      RPG: ["Chulé Crônico", "Azar nos Dados (Crítico Falho no 1 e 2)", "Ímã de Flechas", "Fome Insaciável de Ouro", "Arma Amaldiçoada Grudada na Mão", "Vulnerabilidade à Prata", "Sombra Viva Hostil", "Licantropia Descontrolada", "Vampirismo Sedento", "Marca do Abismo", "Toque da Putrefação", "Fantasma de um Antigo Rei te Assombrando", "Contrato com Arquidiabo", "Decomposição da Alma (Dracolich)", "Portador do Olho e Mão de Vecna"],
      MITOLOGIA: ["Soluço Eterno", "Eco (Só repete a última palavra)", "Narciso (Apaixonado pelo reflexo)", "Orelhas de Burro do Rei Midas", "Toque de Midas (Tudo vira ouro)", "Aracne (Corpo de Aranha)", "Sísifo (Empurrar a pedra eternamente)", "Tântalo (Fome e sede eternas)", "Medusa (Olhar que petrifica aliados)", "Cassandra (Ninguém acredita em você)", "Édipo (Destino Trágico Inevitável)", "Licantropia de Licaão", "Prometeu (Águia devorando o fígado)", "Marca de Caim", "Acorrentado como Fenrir até o Ragnarök"],
      DESENHO: ["Pisar em Lego Descalço Todo Dia", "Ter a Voz do Pato Donald", "Nuvem de Chuva Pessoal na Cabeça", "Azar do Eugênio (Hey Arnold)", "Transformar em Lhama (Kuzco)", "Ser Caçado pelo Coiote", "Atraído por Queijo (Monterey Jack)", "Amizade Forçada com o Puro Osso", "Maldição do Rei Ramsés ('Devolva a pedra!')", "Coroa de Gelo (Enlouquece aos poucos)", "Ser Possuído pelo Bill Cipher", "Espada de Grama (Hora de Aventura)", "Preso no Mundo Espelho", "Maldição da Fera (O Segredo Além do Jardim)", "Apagado pelo Controle Universal (Gumball)"],
      ANIME: ["Cair de Cara de Forma Constrangedora", "Senso de Direção do Zoro", "Transformar com Água Fria (Ranma 1/2)", "Perder a Capacidade de Nadar (Akuma no Mi)", "Marca da Maldição de Orochimaru", "Sangue Demoníaco de Muzan", "Geass Fora de Controle", "Coração Roubado por Law", "Estigma do Sacrifício (Berserk)", "Maldição do Abismo (6ª Camada)", "Hospedeiro da Kurama Irritada", "Pacto com o Demônio da Motosserra", "Retorno através da Morte (Subaru)", "Hospedeiro de Ryomen Sukuna (20 Dedos)", "Loop de Mortes Infinitas (GER)"],
    },
  },
  {
    icone: "⚒️",
    cor: COR_FAMILIA.profissao,
    nome: { RPG: "Profissão", MITOLOGIA: "Profissão", DESENHO: "Profissão", ANIME: "Profissão" },
    itens: {
      RPG: ["Limpador de Estábulo", "Taverneiro", "Coveiro", "Ferreiro da Vila", "Mercador de Especiarias", "Boticário / Ervanário", "Caçador de Recompensas", "Cartógrafo Real", "Mestre da Guilda de Ladrões", "Alquimista da Corte", "Inquisidor da Igreja", "Engenheiro de Cerco", "Caçador de Dragões", "Conselheiro do Imperador", "Senhor da Guerra Continental"],
      MITOLOGIA: ["Pastor de Ovelhas", "Tecelão", "Oleiro de Ânforas", "Timoneiro de Argos", "Poeta / Aedo Homérico", "Sacerdote do Templo", "Oráculo", "Forjador nas Forjas de Hefesto", "Barqueiro do Rio Estige (Caronte)", "Guardião dos Portões (Heimdall)", "Mensageiro dos Deuses", "Ceifador de Almas (Tanatos)", "Juiz do Submundo (Minos/Radamanto)", "Tecelã do Destino (Moira)", "Regente do Trono do Olimpo"],
      DESENHO: ["Desempregado no Sofá", "Zelador de Escola", "Entregador de Pizza (Futurama)", "Chapeiro do Siri Cascudo", "Guarda de Parque (Apenas um Show)", "Inspetor da Usina Nuclear (Homer)", "Detetive da Mistério S/A", "Caçador de Fantasmas", "Encanador Intergaláctico (Ben 10)", "Agente Secreto (Phineas & Ferb)", "Cientista de Garagem (Rick)", "Super-Herói da Liga da Justiça", "Guardião de Joias Cristalinas", "Ceifador de Almas (Puro Osso)", "Entidade Cósmica Realizadora de Desejos"],
      ANIME: ["Trabalhador Meio-Período no MgRonald's", "Estudante do Ensino Médio", "Aventureiro Novato da Guilda", "Cozinheiro do Baratie", "Exorcista Jujutsu Grau 4", "Caçador de Recompensas Espacial", "Alquimista Federal", "Hunter Profissional (Licença Dupla)", "Anbu de Elite", "Hashira (Caçador de Onis)", "Capitão do Gotei 13", "Almirante da Marinha", "Herói Classe S", "Hokage / Yonkou", "Deus da Destruição (Hakaishin)"],
    },
  },
  {
    icone: "⚔️",
    cor: COR_FAMILIA.classe,
    nome: { RPG: "Classe", MITOLOGIA: "Classe", DESENHO: "Classe", ANIME: "Classe" },
    itens: {
      RPG: ["Plebeu (Nível 0)", "Guerreiro", "Ladino", "Bárbaro", "Patrulheiro (Ranger)", "Bardo", "Monge", "Clérigo", "Druida", "Paladino", "Bruxo (Warlock)", "Feiticeiro", "Mago", "Artífice", "Cavaleiro da Morte / Necromante Supremo"],
      MITOLOGIA: ["Hoplita", "Peltasta (Lanceiro)", "Arqueiro Amazona", "Berserker de Odin", "Skald (Poeta Nórdico)", "Sacerdote Egípcio (Lector)", "Argonauta", "Espartano dos 300", "Einherjar de Valhalla", "Caçador de Monstros Míticos", "Valquíria de Combate", "Semideus Campeão", "Avatar de Hórus", "Arauto do Ragnarök", "Olímpico / Aesir Puro"],
      DESENHO: ["Alívio Cômico", "Mascote Falante", "Bully da Escola", "Nerd Inventor", "Artista Marcial Mirim", "Piloto de Robô Gigante (Megas XLR)", "Dobrador Elemental", "Mutante Adolescente", "Guerreiro Mágico", "Guardião do Omnitrix", "Lanterna Verde", "Maga Empata (Ravena)", "Cristal Gem Fundida", "Mestre do Toon Force", "Entidade Multiversal"],
      ANIME: ["Figurante Sem Rosto", "Artista Marcial Sem Ki", "Atirador / Sniper", "Domador de Feras", "Ninja Médico", "Espadachim (Estilo de 3 Espadas)", "Usuário de Stand", "Usuário de Nen (Especialista)", "Shinigami com Bankai", "Mago Santo (Fairy Tail)", "Usuário de Akuma no Mi Logia", "Feiticeiro Jujutsu Grau Especial", "Saiyajin", "Monarca das Sombras", "Anjo Guia / Entidade Dimensional"],
    },
  },
  {
    icone: "🧪",
    cor: COR_FAMILIA.mutacao,
    nome: { RPG: "Mutação", MITOLOGIA: "Mutação", DESENHO: "Mutação", ANIME: "Mutação" },
    itens: {
      RPG: ["Dedo Extra no Pé", "Olhos que Brilham no Escuro", "Orelhas Pontudas", "Pele Escamosa de Réptil", "Guelras Anfíbias", "Garras Retráteis de Osso", "Cauda Preênsil com Espinho", "Glândula de Ácido / Veneno", "Terceiro Olho da Verdade", "Quatro Braços Musculosos", "Asas de Dragão ou Demônio", "Carapaça Quitinosa Impenetrável", "Sangue de Fogo Líquido", "Duas Cabeças Pensantes", "Anatomia Aberrante de Devorador de Mentes"],
      MITOLOGIA: ["Marca de Nascença Divina", "Cascos de Bode", "Chifres de Touro", "Corpo Metade Cavalo", "Asas de Cera e Penas", "Cabelos de Serpentes Venenosas", "Olho Único Gigante na Testa", "Cauda de Escorpião Gigante", "Três Cabeças (Cérbero)", "Corpo de Fogo e Magma (Surtr)", "Múltiplas Cabeças que Renascem (Hidra)", "Seis Braços Divinos", "Cem Olhos que Nunca Dormem (Argos)", "Cem Braços e Cinquenta Cabeças (Hecatônquiro)", "Corpo Colossal que Envolve o Mundo (Jörmungandr)"],
      DESENHO: ["Pele Amarela de Cartoon", "Apenas 4 Dedos nas Mãos", "Cabeça em Formato de Bola de Futebol", "Braços Esticáveis de Borracha", "Corpo de Gelatina / Lodo", "Casco de Tartaruga Ninja", "Nanorrobôs no Sangue (Mutante Rex)", "DNA Fantasma (Danny Phantom)", "Quatro Braços Vermelhos (Tetramando)", "Corpo de Cristal Diamantino", "Super-Alinhamento Genético (Elemento X)", "Híbrido Humano-Gem", "Fisiologia Kryptoniana", "DNA Viltrumita", "Fisiologia Alien X (Sapien Celestial)"],
      ANIME: ["Cabelo Colorido Espetado Natural", "Presas de Vampiro / Oni", "Cauda de Macaco (Oozaru)", "Quirk Mutante (Cabeça de Pássaro)", "Kagune de Ghoul", "Marca do Caçador de Onis", "Braço Direito Parasitário (Migi)", "Células de Hashirama", "Olhos Sharingan / Byakugan", "Modificação Genética Germa 66 (Exoesqueleto)", "Hibridização Hollow (Vizard)", "Seis Olhos (Rikugan - Gojo)", "Rinnegan Supremo", "Genética de Freeza (Evolução Dourada/Black)", "Quebra do Limitador Biológico (Saitama)"],
    },
  },
  {
    icone: "🔥",
    cor: COR_FAMILIA.vigor,
    nome: { RPG: "Vigor", MITOLOGIA: "Vigor", DESENHO: "Vigor", ANIME: "Vigor" },
    itens: {
      RPG: ["Fôlego de Fumante (Cansa em 1 turno)", "Sedentário da Corte", "Caminhante de Estrada", "Soldado em Marcha Forçada", "Corredor de Maratona", "Cavaleiro de Torneio", "Bárbaro Incansável", "Monge do Fôlego Infinito", "Fúria Implacável (Não cai com 0 HP)", "Coração da Forja Anã", "Energia de Morto-Vivo (Não dorme nem cansa)", "Motor Arcano Perpétuo", "Vigor de Gigante Ancião", "Pulmão de Dragão Vermelho", "Avatar da Energia Vital Infinita"],
      MITOLOGIA: ["Mortal Exausto", "Fidípides (Corredor de Maratona)", "Remador dos Argonautas", "Caçador de Calidon", "Guerreiro Espartano nas Termópilas", "Teseu no Labirinto", "Cérbero (Guardião Incansável)", "Sleipnir (Cavalo de 8 Patas)", "Valquíria em Batalha Eterna", "Anteu (Recupera energia tocando o chão)", "Hércules (12 Trabalhos sem parar)", "Thor (Bebendo o Oceano num Chifre)", "Hélios (Conduzindo o Sol todo dia)", "Atlas (Séculos segurando o firmamento)", "Fênix (Ciclo Eterno de Renascimento)"],
      DESENHO: ["Garfield na Segunda-Feira", "Ricardo Watterson Correndo 5 Metros", "Patrick Estrela Pensando", "Scooby-Doo Fugindo de Fantasma", "Bob Esponja Trabalhando 24h", "Pica-Pau Provocando", "Taz (Demônio da Tasmânia em Giro)", "Coiote Perseguindo o Papa-Léguas", "Samurai Jack (Lutando Dias Seguidos)", "Aang no Estado Avatar", "Ciborgue (Bateria de Fusão)", "Estelar Carregada de Energia Solar", "Popeye pós-Espinafre", "Ligeirinho (Energia Infinita)", "Superman debaixo do Sol Amarelo"],
      ANIME: ["Desmaia após 1 Ataque", "Mago após 1 'Explosion!' (Megumin)", "Kakashi usando Sharingan no Clássico", "Luffy no Gear 3 Antigo", "Tanjiro (Concentração Total Constante)", "Ippo Makunouchi (12 Rounds Brutais)", "Zoro ('Nada Aconteceu' em Thriller Bark)", "Asta (Treino Físico Insano)", "Barba Branca em Marineford", "Akainu vs Aokiji (10 Dias de Luta)", "Naruto (Chakra Uzumaki + Kurama)", "Hashirama Senju", "Androide 17 e 18 (Gerador Infinito)", "Broly (Ki Transbordante que Nunca Cai)", "Saitama (Fôlego Infinito no Espaço)"],
    },
  },
  {
    icone: "👑",
    cor: COR_FAMILIA.destino,
    nome: { RPG: "Destino", MITOLOGIA: "Destino", DESENHO: "Destino", ANIME: "Destino" },
    itens: {
      RPG: ["Morrer para um Rato Gigante no Nível 1", "Virar Esqueleto de Masmorra", "Perder Tudo num Jogo de Dados", "Casar e Abrir uma Taverna Pacata", "Descobrir um Mapa do Tesouro", "Sobreviver a um TPK (Total Party Kill)", "Herdar uma Fortaleza Abandonada", "Salvar a Capital do Reino", "Derrotar o Dragão Vermelho Ancião", "Unificar as Tribos e Coroar-se Rei", "Selar o Senhor dos Demônios", "Tornar-se o Arquimago Supremo", "Viajar entre os Planos Astrais", "Ascender como Semideus", "Assumir o Trono de uma Divindade Maior"],
      MITOLOGIA: ["Ser Transformado em Planta ou Constelação", "Ser Devorado por Cila ou Caríbdis", "Vagar 10 Anos Perdido no Mar", "Morrer com Glória e Ir para os Campos Elísios", "Conquistar o Velocino de Ouro", "Decapitar um Monstro Lendário", "Fundar um Império Eterno (Eneias)", "Banquete Eterno em Valhalla", "Enganar a Própria Morte duas vezes", "Sobreviver ao Dilúvio Primordial", "Liderar os Deuses na Titanomaquia", "Receber a Imortalidade dos Deuses", "Sobreviver ao Ragnarök e Repovoar o Mundo", "Destronar o Pai e Governar o Cosmos", "Tornar-se o Próprio Tecido do Destino"],
      DESENHO: ["Cair de um Penhasco com uma Bigorna", "Ficar de Castigo até o Fim do Verão", "Ter o Plano Frustrado por Crianças Enxeridas", "Ganhar o Troféu de Empregado do Mês", "Encontrar um Artefato Alienígena na Floresta", "Salvar a Cidade de Townsville antes de Dormir", "Derrotar o Vilão da Semana", "Desvendar os Diários Secretos", "Trazer Paz ao Mundo Espiritual", "Libertar a Galáxia de um Império Tirano", "Viajar por Infinitas Dimensões com Portal", "Casar com a Princesa e Governar o Reino", "Reescrever a Própria Linha do Tempo", "Tornar-se o Herói dos Heróis Galáctico", "Sair da Tela e Conversar com o Animador"],
      ANIME: ["Ser Atropelado pelo Caminhão-kun sem Reencarnar", "Virar Figurante que Comenta na Arquibancada", "Perder na Primeira Fase do Exame Chunin", "Abrir uma Loja de Lámen de Sucesso", "Reencarnar em Outro Mundo com Skill Apelona", "Encontrar a Pedra Filosofal", "Comandar o Esquadrão mais Forte do Reino", "Derrotar o Rei Demônio", "Tornar-se o Herói Número 1", "Unificar o Mundo Shinobi", "Encontrar o One Piece e Ser o Rei dos Piratas", "Vencer o Torneio do Poder Multiversal", "Transcender a Barreira entre Humanos e Deuses", "Tornar-se uma Entidade Conceitual", "Ser o Protagonista Invencível da Obra"],
    },
  },
  {
    icone: "🌌",
    cor: COR_FAMILIA.universo,
    nome: { RPG: "Universo", MITOLOGIA: "Universo", DESENHO: "Universo", ANIME: "Universo" },
    itens: {
      RPG: ["Masmorra Úmida de Nível 1", "Vila Pacata de Phandalin", "Pântano da Bruxa", "Subterrâneo Escuro (Underdark)", "Baróvia (Curse of Strahd)", "Costa da Espada (Forgotten Realms)", "Eberron (Magia e Tecnologia)", "Tamriel (The Elder Scrolls)", "O Continente (The Witcher)", "Terras Intermédias (Elden Ring)", "Santuário (Diablo)", "Azeroth (Warcraft)", "Os Nove Infernos de Baator", "Sigil, a Cidade das Portas (Planescape)", "O Plano Astral Infinito"],
      MITOLOGIA: ["Labirinto de Creta", "Submundo de Hades / Tártaro", "Helheim (Reino dos Mortos Gelado)", "Duat (Submundo Egípcio)", "Ilha de Circe", "Midgard (Reino dos Homens)", "Takamagahara (Plano Celestial Xintoísta)", "Monte Olimpo", "Campos Elísios", "Avalon (Ilha Mística Arturiana)", "Heliópolis", "Asgard e o Salão de Valhalla", "Monte Meru (Centro do Universo Hindu)", "A Árvore do Mundo Yggdrasil Completa", "O Caos Primordial da Criação"],
      DESENHO: ["Fenda do Biquíni", "Lugar Nenhum (Coragem, o Cão Covarde)", "Beco Sem Saída (Du, Dudu e Edu)", "Springfield", "Townsville", "Gravity Falls", "Elmore (O Incrível Mundo de Gumball)", "Terra de Ooo (Hora de Aventura)", "Reino das Quatro Nações (Avatar)", "Dimensão X / Nova York (Tartarugas Ninja)", "Planeta Natal das Gems (Homeworld)", "Universo Animado DC (DCAU)", "O Nulificador / Universo Ben 10", "Curva Finita Central (Rick and Morty)", "Mundo da Warner Bros / Looney Tunes"],
      ANIME: ["Tóquio Comum sem Poderes", "Muralha Maria (Attack on Titan)", "O Abismo (Made in Abyss)", "Tokyo Jujutsu (Jujutsu Kaisen)", "Amestris (Fullmetal Alchemist)", "Continente Dark (Hunter x Hunter)", "Mundo Ninja (Naruto)", "Soul Society / Hueco Mundo (Bleach)", "Grand Line / Novo Mundo (One Piece)", "Cidade Z (One Punch Man)", "Reino de Fiore (Fairy Tail)", "Tempest (Slime Datta Ken)", "Universo 7 (Dragon Ball Super)", "Palácio de Zeno (12 Universos)", "Dimensão da Anti-Espiral (Gurren Lagann)"],
    },
  },
];

function montar(): RoletaPreset[] {
  const roletas: RoletaPreset[] = [];
  for (const familia of FAMILIAS) {
    for (const universo of ORDEM_UNIVERSO) {
      const nomes = familia.itens[universo];
      if (nomes.length !== PESOS.length) {
        throw new Error(`${universo} · ${familia.nome[universo]} tem ${nomes.length} itens; o esperado é ${PESOS.length}.`);
      }
      const nome = `${UNIVERSO_ROTULO[universo]} · ${familia.nome[universo]}`;
      roletas.push({
        ordem: roletas.length,
        nome,
        icone: familia.icone,
        corDestaque: familia.cor,
        corFundoVideo: FUNDO_VIDEO[universo],
        corLetraGlobal: "#fff8ee",
        universo,
        tema: UNIVERSO_TEMA[universo],
        tipoLetra: UNIVERSO_FONTE[universo],
        itens: nomes.map((item, index) => mapearItem(index, item, universo, nomes.length)),
      });
    }
  }
  return roletas;
}

export const PRESET_ROLETAS: RoletaPreset[] = montar();

export function resumoPresets() {
  const porUniverso = Object.fromEntries(ORDEM_UNIVERSO.map((universo) => [universo, PRESET_ROLETAS.filter((roleta) => roleta.universo === universo).length])) as Record<UniversoPreset, number>;
  return {
    roletas: PRESET_ROLETAS.length,
    atributos: PRESET_ROLETAS.reduce((total, roleta) => total + roleta.itens.length, 0),
    porUniverso,
  };
}
