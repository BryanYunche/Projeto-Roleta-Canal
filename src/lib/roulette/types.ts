export type ItemModel = {
  id: string;
  nome: string;
  /** Como o item é, em linguagem visual: alimenta o prompt da imagem de IA. */
  descricao: string;
  corFundo: string;
  corLetra: string;
  tipoLetra: string;
  peso: number;
  chance: number;
  proporcao: number;
  angulo: number;
};

import type { MarcaBoca } from "@/lib/avatar/boca";

export type ThemeId = "RPG" | "ANIME" | "MITOLOGIA" | "TOON" | "Y2K";
export type ModoMusica = "FIXA" | "ALEATORIA" | "SEM";
export type EstiloTick = "MADEIRA" | "SINO" | "DIGITAL" | "ARCADE" | "CRISTAL" | "TAMBOR" | "MOEDA" | "HARPA" | "GOTA" | "MUDO";
export type EstiloSelecao = "IMPACTO" | "FANFARRA" | "CRISTAL" | "HARPA" | "CORO" | "MOEDA" | "SINO" | "VITORIA" | "MUDO";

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
  /** O que esta categoria define no personagem/criatura. */
  descricao: string;
  icone: string;
  corDestaque: string;
  itens: ItemModel[];
};

export type RoletaModel = {
  id: string;
  nomeProjeto: string;
  /** Tema e contexto da roleta (ex.: D&D 5e, fantasia medieval de mesa). */
  descricao: string;
  corFundoVideo: string;
  corLetraGlobal: string;
  tempoGiroSegundos: number;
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
  /** Narrador da roleta (quem reage aos resultados). */
  narrador?: NarradorModel | null;
  /** Cena final com uma imagem (ex.: gerada por IA) depois da ficha. */
  revelacaoAtiva: boolean;
  tituloRevelacao: string;
  promptRevelacao: string | null;
  tempoRevelacaoSegundos: number;
  categorias: CategoriaModel[];
};

export const EMOCOES = ["neutro", "hype", "choque", "rindo", "triste", "suspense"] as const;
export type Emocao = (typeof EMOCOES)[number];

/** Onde a fala entra no vídeo. `index` é a posição da roleta para antecipação e reação. */
export type MomentoFala = "abertura" | "antecipacao" | "reacao" | "final";

export type FalaNarracao = {
  momento: MomentoFala;
  index?: number;
  texto: string;
  emocao: Emocao;
  /** Áudio gerado pelo servidor de voz; sem ele, a fala vira só legenda com duração estimada. */
  audioUrl?: string | null;
  duracaoMs?: number | null;
  /** Volume da voz a cada 50 ms (0 a 1), para o avatar balançar igual no take e no render. */
  envelope?: number[] | null;
  /** Formas de boca ao longo da fala (Rhubarb), para o avatar 3D. */
  boca?: MarcaBoca[] | null;
};

export type Narracao = {
  narradorId: string;
  falas: FalaNarracao[];
  /** Seed e escolhas do take quando o roteiro foi escrito; muda = roteiro desatualizado. */
  assinatura: string;
};

export const MOTORES_VOZ = ["auto", "kokoro", "gemini", "emocao"] as const;
export type MotorVoz = (typeof MOTORES_VOZ)[number];
export type AmostraVoz = { url: string; texto: string };

export type NarradorModel = {
  id: string;
  nome: string;
  personalidade: string;
  vozRefUrl: string | null;
  vozRefTexto: string | null;
  avatar: Partial<Record<Emocao, string>>;
  /** Modelo VRM do avatar 3D; sem ele, valem as imagens por emoção. */
  modelo3dUrl?: string | null;
  motorVoz?: MotorVoz;
  vozGemini?: string;
  /** Id da voz Kokoro em português (pf_dora, pm_alex, pm_santa). */
  vozKokoro?: string;
  /** Amostras de voz por emoção, usadas pelo motor com emoção. */
  vozes?: Partial<Record<Emocao, AmostraVoz>>;
};

/** Escolhas de um take: resultados fixados à mão e a imagem da revelação. */
export type OpcoesTake = {
  /** categoriaId -> itemId que a roleta deve sortear. */
  forcados?: Record<string, string>;
  /** Imagem da cena final; só aparece se a roleta tiver a revelação ativa. */
  imagemFinalUrl?: string | null;
  /** Falas do narrador; a linha do tempo abre espaço para a voz. */
  narracao?: Narracao | null;
};

export type DuracaoEstimada = {
  atributos: number;
  tempoBase: number;
  tempoMaximo: number;
};

export type RankName = "Comum" | "Incomum" | "Raro" | "Épico" | "Lendário" | "Mítico";

export type SpinHit = {
  categoria: CategoriaModel;
  item: ItemModel;
  landingLocal: number;
  fromRot: number;
  toRot: number;
  poderAcumulado: number;
};

export type Phase =
  | { kind: "spin"; index: number; t0: number; t1: number; fromRot: number; toRot: number }
  | { kind: "hold"; index: number; t0: number; t1: number }
  | { kind: "abertura"; t0: number; t1: number }
  | { kind: "fala"; index: number; t0: number; t1: number }
  | { kind: "finale"; t0: number; t1: number }
  | { kind: "revelacao"; t0: number; t1: number };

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
  revelacao: { url: string; titulo: string } | null;
  /** Quando cada fala do narrador começa e termina na tela. */
  falas: CueFala[];
};

export type CueFala = { t0: number; t1: number; fala: FalaNarracao; duracao: number };

export type SampleFala = {
  texto: string;
  emocao: Emocao;
  /** Segundos desde que a fala começou. */
  elapsed: number;
  duracao: number;
  /** Volume da voz neste instante (0 a 1). */
  volume: number;
  boca: MarcaBoca[] | null;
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
      power: number;
      footer: string | null;
      pointerItem: ItemModel | null;
      spinSpeed: number;
      landedAgo: number;
      fala: SampleFala | null;
      /** Emoção do avatar agora (a da última fala, ou neutro). */
      humor: Emocao;
      /** Humor antes do atual e há quantos segundos ele mudou, para o avatar transicionar. */
      humorAnterior: Emocao;
      humorHa: number;
    }
  | {
      scene: "finale";
      power: number;
      footer: string | null;
      fala: SampleFala | null;
      humor: Emocao;
      /** Humor antes do atual e há quantos segundos ele mudou, para o avatar transicionar. */
      humorAnterior: Emocao;
      humorHa: number;
    }
  | {
      scene: "revelacao";
      /** 0..1 dentro da cena. */
      progress: number;
      elapsed: number;
      fala: SampleFala | null;
      humor: Emocao;
      /** Humor antes do atual e há quantos segundos ele mudou, para o avatar transicionar. */
      humorAnterior: Emocao;
      humorHa: number;
    };
