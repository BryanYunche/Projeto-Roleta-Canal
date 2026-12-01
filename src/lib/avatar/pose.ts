import { bocaNoInstante, type MarcaBoca } from "@/lib/avatar/boca";
import type { Emocao } from "@/lib/roulette/types";

/** Rotação de um osso em radianos (x: para frente, y: para os lados, z: inclinação), com o modelo olhando para a câmera. */
export type Rotacao = [x: number, y: number, z: number];
export type OssoAvatar = "head" | "neck" | "chest" | "spine" | "leftUpperArm" | "rightUpperArm" | "leftLowerArm" | "rightLowerArm" | "leftShoulder" | "rightShoulder";
export type ExpressaoAvatar = "aa" | "ih" | "ou" | "ee" | "oh" | "blink" | "happy" | "sad" | "surprised" | "relaxed" | "angry";
export type PoseAvatar = {
  ossos: Record<OssoAvatar, Rotacao>;
  expressoes: Record<ExpressaoAvatar, number>;
  /** Deslocamento vertical e em profundidade do corpo, em metros. */
  corpo: { y: number; z: number };
};

export type EntradaPose = {
  tempo: number;
  humor: Emocao;
  anterior: Emocao;
  /** Segundos desde que o humor mudou. */
  ha: number;
  fala: { elapsed: number; duracao: number; volume: number; boca?: MarcaBoca[] | null } | null;
};

const TRANSICAO = 0.25;
const onda = (tempo: number, hz: number, fase = 0) => Math.sin((tempo * hz + fase) * Math.PI * 2);

/** Gesto e expressão de cada emoção. Braços caídos ao lado do corpo são z = ±1,2. */
function gesto(humor: Emocao, t: number, v: number): { expressoes: Partial<Record<ExpressaoAvatar, number>>; ossos: Partial<Record<OssoAvatar, Rotacao>>; y: number; z: number } {
  switch (humor) {
    case "hype":
      return {
        expressoes: { happy: 0.75 },
        ossos: { head: [-0.08, onda(t, 1.1) * 0.12, onda(t, 1.6) * 0.1], chest: [-0.06, onda(t, 1.1) * 0.06, 0], leftUpperArm: [0, 0.3, 0.95 + onda(t, 1.8) * 0.1], rightUpperArm: [0, -0.3, -0.95 - onda(t, 1.8, 0.2) * 0.1], leftLowerArm: [0, 1.9, 0], rightLowerArm: [0, -1.9, 0] },
        y: Math.abs(onda(t, 0.9)) * 0.018 * (0.4 + v),
        z: 0.02,
      };
    case "choque":
      return {
        expressoes: { surprised: 1 },
        ossos: { head: [-0.16, 0, onda(t, 6) * 0.012 * (0.5 + v)], neck: [-0.08, 0, 0], chest: [-0.12, 0, 0], leftShoulder: [0, 0, -0.12], rightShoulder: [0, 0, 0.12], leftUpperArm: [0, 0.5, 1.12], rightUpperArm: [0, -0.5, -1.12], leftLowerArm: [0, 1.7, 0], rightLowerArm: [0, -1.7, 0] },
        y: 0.006,
        z: -0.05,
      };
    case "rindo":
      return {
        expressoes: { happy: 1 },
        ossos: { head: [0.1 + onda(t, 4.2) * 0.05, 0, 0.12 + onda(t, 0.8) * 0.08], chest: [0.1 + onda(t, 4.2) * 0.035, 0, 0], leftShoulder: [0, 0, -0.05 - onda(t, 4.2) * 0.05], rightShoulder: [0, 0, 0.05 + onda(t, 4.2) * 0.05], rightUpperArm: [0, -0.5, -1.05], rightLowerArm: [0, -1.6, 0] },
        y: onda(t, 4.2) * 0.006,
        z: 0,
      };
    case "triste":
      return {
        expressoes: { sad: 1 },
        ossos: { head: [0.13, onda(t, 0.25) * 0.06, -0.12], neck: [0.06, 0, 0], chest: [0.1, 0, 0], leftShoulder: [0, 0, 0.06], rightShoulder: [0, 0, -0.06] },
        y: -0.012,
        z: 0,
      };
    case "suspense":
      return {
        expressoes: { relaxed: 0.25, angry: 0.2 },
        ossos: { head: [0.04, 0.18 + onda(t, 0.3) * 0.05, 0.16], chest: [0.06, 0.08, 0], rightUpperArm: [0, -0.75, -1], rightLowerArm: [0, -2.15, 0] },
        y: 0,
        z: 0.05,
      };
    default:
      return { expressoes: { relaxed: 0.2 }, ossos: { head: [0, onda(t, 0.22) * 0.06, onda(t, 0.17) * 0.04] }, y: 0, z: 0 };
  }
}

const OSSOS: readonly OssoAvatar[] = ["head", "neck", "chest", "spine", "leftUpperArm", "rightUpperArm", "leftLowerArm", "rightLowerArm", "leftShoulder", "rightShoulder"];
const REPOUSO: Partial<Record<OssoAvatar, Rotacao>> = { leftUpperArm: [0, 0, 1.2], rightUpperArm: [0, 0, -1.2], leftLowerArm: [0, 0.2, 0], rightLowerArm: [0, -0.2, 0] };

/** Piscada a cada 2,6 a 4,4 s, sempre nos mesmos instantes. */
export function piscada(tempo: number) {
  const janela = Math.floor(tempo / 3.5);
  const ruido = Math.abs(Math.sin(janela * 127.1 + 11.7) * 43758.5453) % 1;
  const meio = janela * 3.5 + 1.3 + ruido * 0.9;
  return Math.max(0, 1 - Math.abs(tempo - meio) / 0.085);
}

/** Pose completa. Só depende da entrada: o mesmo instante dá a mesma pose no take e no MP4. */
export function poseDoAvatar({ tempo, humor, anterior, ha, fala }: EntradaPose): PoseAvatar {
  const volume = fala?.volume ?? 0;
  const linear = Math.max(0, Math.min(1, ha / TRANSICAO));
  const peso = linear * linear * (3 - 2 * linear);
  const a = gesto(anterior, tempo, volume);
  const b = gesto(humor, tempo, volume);
  const mistura = (x: number, y: number) => x + (y - x) * peso;

  const ossos = {} as Record<OssoAvatar, Rotacao>;
  for (const osso of OSSOS) {
    const base = REPOUSO[osso] ?? [0, 0, 0];
    const ra = a.ossos[osso] ?? base;
    const rb = b.ossos[osso] ?? base;
    ossos[osso] = [mistura(ra[0], rb[0]), mistura(ra[1], rb[1]), mistura(ra[2], rb[2])];
  }
  // Respiração e ênfase da fala por cima do gesto.
  ossos.spine[0] += onda(tempo, 0.28) * 0.012;
  ossos.head[0] += volume * 0.05 + onda(tempo, 2.3) * 0.025 * volume;
  ossos.head[1] += onda(tempo, 0.9, 0.3) * 0.04 * volume;

  const boca = fala ? bocaNoInstante(fala.boca, fala.elapsed, fala.duracao, volume) : { aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 };
  const emocoes = (chave: ExpressaoAvatar) => mistura(a.expressoes[chave] ?? 0, b.expressoes[chave] ?? 0);
  const feliz = emocoes("happy");
  return {
    ossos,
    expressoes: {
      ...boca,
      // O sorriso largo do modelo já fecha os olhos e abre a boca; perto dele, a piscada e o sorriso cedem espaço.
      blink: piscada(tempo) * (1 - feliz) * (1 - emocoes("surprised") * 0.8),
      happy: feliz * (fala && fala.elapsed < fala.duracao ? 0.8 : 1),
      sad: emocoes("sad"),
      surprised: emocoes("surprised") * (fala && fala.elapsed < fala.duracao ? 0.85 : 1),
      relaxed: emocoes("relaxed"),
      angry: emocoes("angry"),
    },
    corpo: { y: mistura(a.y, b.y) + onda(tempo, 0.28) * 0.002, z: mistura(a.z, b.z) },
  };
}
