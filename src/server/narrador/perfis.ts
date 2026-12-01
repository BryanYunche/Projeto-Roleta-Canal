import type { Emocao } from "@/lib/roulette/types";

/** Como a voz com emoção (Chatterbox) interpreta cada emoção. */
export type PerfilVoz = {
  /** Intensidade da interpretação (0,25 a 2; 0,5 é neutro). */
  exaggeration: number;
  /** Menor = mais solto; maior = mais preso ao ritmo da amostra. */
  cfg_weight: number;
  /** Ajuste de tom em semitons e de velocidade (1 = igual). */
  tom: number;
  ritmo: number;
};

export const PERFIS_VOZ: Record<Emocao, PerfilVoz> = {
  neutro: { exaggeration: 0.5, cfg_weight: 0.5, tom: 0, ritmo: 1 },
  hype: { exaggeration: 0.85, cfg_weight: 0.3, tom: 1, ritmo: 1.06 },
  choque: { exaggeration: 0.95, cfg_weight: 0.3, tom: 1.5, ritmo: 1.08 },
  rindo: { exaggeration: 0.8, cfg_weight: 0.35, tom: 0.5, ritmo: 1 },
  triste: { exaggeration: 0.4, cfg_weight: 0.5, tom: -1, ritmo: 0.9 },
  suspense: { exaggeration: 0.55, cfg_weight: 0.6, tom: -0.5, ritmo: 0.92 },
};

/** Filtro do FFmpeg que muda tom e velocidade sem mexer um no outro; vazio quando não há ajuste. */
export function filtroDeTom({ tom, ritmo }: Pick<PerfilVoz, "tom" | "ritmo">, taxa: number) {
  if (tom === 0 && ritmo === 1) return "";
  const fator = 2 ** (tom / 12);
  return `asetrate=${Math.round(taxa * fator)},aresample=${taxa},atempo=${(ritmo / fator).toFixed(4)}`;
}
