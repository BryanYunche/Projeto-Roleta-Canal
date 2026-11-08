export type TipoMidia = "IMAGE" | "GIF" | "VIDEO";

export type ItemModel = {
  id: string;
  nome: string;
  corFundo: string;
  corLetra: string;
  tipoLetra: string;
  peso: number;
  memeTag: string | null;
  chance: number;
  proporcao: number;
  angulo: number;
};

export type ThemeId = "RPG" | "ANIME" | "MITOLOGIA" | "TOON" | "Y2K";
export type ModoMusica = "FIXA" | "ALEATORIA" | "SEM";
export type EstiloTick = "MADEIRA" | "SINO" | "DIGITAL" | "ARCADE" | "CRISTAL" | "TAMBOR" | "MOEDA" | "HARPA" | "GOTA" | "MUDO";
export type EstiloSelecao = "IMPACTO" | "FANFARRA" | "CRISTAL" | "HARPA" | "CORO" | "MOEDA" | "SINO" | "VITORIA" | "MUDO";

export type MemeModel = {
  id: string;
  titulo: string;
  arquivoUrl: string;
  tipoMidia: TipoMidia;
  tags: string[];
  audioUrl: string | null;
  defaultDurationMs: number;
  audioDurationMs: number | null;
};

export type FaixaModel = {
  id: string;
  nome: string;
  arquivoUrl: string;
  duracaoSegundos: number;
  nativa: boolean;
};

export type CategoriaModel = {
  id: string;
  titulo: string;
  icone: string;
  corDestaque: string;
  itens: ItemModel[];
};

export type RoletaModel = {
  id: string;
  nomeProjeto: string;
  corFundoVideo: string;
  corLetraGlobal: string;
  tempoGiroSegundos: number;
  tempoMemeSegundos: number;
  tempoTransicaoSegundos: number;
  tempoFichaFinalSegundos: number;
  tema: ThemeId;
  modoMusica: ModoMusica;
  faixaId: string | null;
  volumeMusica: number;
  fadeInSegundos: number;
  fadeOutSegundos: number;
  estiloTick: EstiloTick;
  volumeTick: number;
  gapTickSegundos: number;
  estiloSelecao: EstiloSelecao;
  volumeSelecao: number;
  categorias: CategoriaModel[];
};

export type DuracaoEstimada = {
  atributos: number;
  atributosComTagAtiva: number;
  tempoBase: number;
  tempoMaximo: number;
};

export type RankName = "Comum" | "Incomum" | "Raro" | "Épico" | "Lendário" | "Mítico";

export type SpinHit = {
  categoria: CategoriaModel;
  item: ItemModel;
  meme: MemeModel | null;
  landingLocal: number;
  fromRot: number;
  toRot: number;
  poderAcumulado: number;
};

export type Phase =
  | { kind: "spin"; index: number; t0: number; t1: number; fromRot: number; toRot: number }
  | { kind: "meme"; index: number; t0: number; t1: number; memeId: string }
  | { kind: "hold"; index: number; t0: number; t1: number }
  | { kind: "finale"; t0: number; t1: number };

export type Simulation = {
  seed: number;
  hits: SpinHit[];
  poderTotal: number;
  rank: RankName;
  duracaoExata: number;
  estimativa: DuracaoEstimada;
  phases: Phase[];
  ticks: number[];
  faixa: FaixaModel | null;
};

export type SliceGeom = {
  index: number;
  start: number;
  span: number;
  item: ItemModel;
};

export type Sample =
  | {
      scene: "wheel";
      index: number;
      rotation: number;
      reveal: boolean;
      winnerName: string;
      winnerColor: string;
      meme: MemeModel | null;
      memeScale: number;
      memeAlpha: number;
      /** Segundos desde que o meme entrou na tela; escolhe o quadro do GIF. */
      memeElapsed: number;
      power: number;
      footer: string | null;
      pointerItem: ItemModel | null;
      spinSpeed: number;
      landedAgo: number;
    }
  | {
      scene: "finale";
      power: number;
      footer: string | null;
    };
