import { dropChances, easeOutQuart, easeOutQuartDerivative, limitarProporcoes, mod, normalizeChances } from "@/lib/math/chance";
import type {
  CategoriaModel,
  DuracaoEstimada,
  FaixaModel,
  ItemModel,
  MemeModel,
  OpcoesTake,
  Phase,
  RankName,
  RoletaModel,
  Sample,
  Simulation,
  SliceGeom,
  SpinHit,
} from "@/lib/roulette/types";

const MIN_TURNS = 6;

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function poderMaximo(categorias: { itens: { peso: number }[] }[]) {
  return categorias.reduce((sum, categoria) => {
    const top = categoria.itens.reduce((max, item) => Math.max(max, item.peso), 0);
    return sum + top;
  }, 0);
}

export function rankFor(power: number): RankName {
  if (power >= 1500) return "Mítico";
  if (power >= 800) return "Lendário";
  if (power >= 300) return "Épico";
  if (power >= 100) return "Raro";
  if (power >= 40) return "Incomum";
  return "Comum";
}

export function decorateItems(itens: Omit<ItemModel, "chance" | "proporcao" | "angulo">[], curva = 50): ItemModel[] {
  const slices = normalizeChances(dropChances(itens.map((item) => item.peso), curva));
  const proporcoes = limitarProporcoes(slices.map((slice) => slice.proporcao));
  const n = itens.length;
  const parte = n > 0 ? 360 / n : 0;
  return itens.map((item, index) => ({
    ...item,
    chance: proporcoes[index],
    proporcao: proporcoes[index],
    angulo: index === n - 1 ? 360 - parte * (n - 1) : parte,
  }));
}

export function tagAtiva(item: { memeTag: string | null }, memes: MemeModel[]) {
  if (!item.memeTag) return false;
  return memes.some((meme) => meme.tags.includes(item.memeTag!));
}

/** O meme fica na tela pela duração dele; um áudio mais longo estica esse tempo, um mais curto não encurta. */
export function duracaoMemeSegundos(meme: MemeModel) {
  const base = Math.max(0.2, (meme.defaultDurationMs || 3500) / 1000);
  if (meme.audioUrl && meme.audioDurationMs && meme.audioDurationMs > 0) return Math.max(base, meme.audioDurationMs / 1000);
  return base;
}

export function estimarDuracao(roleta: RoletaModel, memes: MemeModel[]): DuracaoEstimada {
  const n = roleta.categorias.length;
  const tempoBase =
    n * (roleta.tempoGiroSegundos + roleta.tempoTransicaoSegundos) + roleta.tempoFichaFinalSegundos;
  let extra = 0;
  let atributosComTagAtiva = 0;
  for (const categoria of roleta.categorias) {
    const pool = memes.filter((meme) => categoria.itens.some((item) => item.memeTag && meme.tags.includes(item.memeTag)));
    if (pool.length === 0) continue;
    atributosComTagAtiva += 1;
    extra += Math.max(...pool.map(duracaoMemeSegundos));
  }
  return {
    atributos: n,
    atributosComTagAtiva,
    tempoBase,
    tempoMaximo: tempoBase + extra,
  };
}

export function slicesOf(itens: ItemModel[]): SliceGeom[] {
  let cursor = 0;
  return itens.map((item, index) => {
    const slice = { index, start: cursor, span: item.angulo, item };
    cursor += item.angulo;
    return slice;
  });
}

export function sliceIndexAt(slices: SliceGeom[], rotation: number) {
  if (slices.length === 0) return -1;
  const local = mod(-rotation, 360);
  for (const slice of slices) {
    if (local >= slice.start && local < slice.start + slice.span) return slice.index;
  }
  return slices.length - 1;
}

function pickIndex(itens: ItemModel[], rand: () => number) {
  const ticket = rand();
  let acc = 0;
  for (let index = 0; index < itens.length; index++) {
    acc += itens[index].proporcao;
    if (ticket <= acc) return index;
  }
  return itens.length - 1;
}

function landingRotation(slice: SliceGeom, fromRot: number, rand: () => number) {
  const inset = Math.min(0.35, slice.span * 0.08);
  const room = Math.max(slice.span - inset * 2, slice.span * 0.2);
  const landingLocal = slice.start + inset + rand() * room;
  let end = -landingLocal;
  const minEnd = fromRot + MIN_TURNS * 360;
  const turns = Math.ceil((minEnd - end) / 360);
  end += turns * 360;
  return { landingLocal, toRot: end };
}

function espaçarTicks(ticks: number[], gap: number) {
  if (!(gap > 0)) return ticks;
  const spaced: number[] = [];
  for (const tick of ticks) {
    if (spaced.length === 0 || tick - spaced[spaced.length - 1] >= gap) spaced.push(tick);
  }
  return spaced;
}

function ticksForSpin(slices: SliceGeom[], fromRot: number, toRot: number, t0: number, t1: number) {
  const travel = toRot - fromRot;
  const duration = t1 - t0;
  if (!(travel > 0) || !(duration > 0)) return [];
  const ticks: number[] = [];
  for (const boundary of slices.map((slice) => slice.start)) {
    const residue = mod(-boundary, 360);
    const firstK = Math.floor(fromRot / 360) - 1;
    const lastK = Math.ceil(toRot / 360) + 1;
    for (let k = firstK; k <= lastK; k++) {
      const rotation = residue + 360 * k;
      const u = (rotation - fromRot) / travel;
      if (u <= 1e-6 || u > 1) continue;
      const progress = 1 - (1 - u) ** 0.25;
      ticks.push(t0 + progress * duration);
    }
  }
  ticks.sort((a, b) => a - b);
  return ticks.filter((tick, index) => index === 0 || tick - ticks[index - 1] > 1e-4);
}

export function escolherMeme(tag: string | null, memes: MemeModel[], rand: () => number) {
  if (!tag) return null;
  const pool = memes.filter((meme) => meme.tags.includes(tag));
  if (pool.length === 0) return null;
  const index = Math.min(pool.length - 1, Math.floor(rand() * pool.length));
  return pool[index];
}

export function escolherFaixa(roleta: RoletaModel, faixas: FaixaModel[], rand: () => number) {
  if (roleta.modoMusica === "SEM" || faixas.length === 0) return null;
  if (roleta.modoMusica === "FIXA") return faixas.find((faixa) => faixa.id === roleta.faixaId) ?? null;
  return faixas[Math.min(faixas.length - 1, Math.floor(rand() * faixas.length))];
}

/** RNG próprio de cada categoria, para que um resultado forçado não mexa no sorteio das outras. */
function randDaCategoria(seed: number, index: number) {
  return mulberry32((Math.imul(seed ^ 0x9e3779b9, 31) + Math.imul(index + 1, 0x85ebca6b)) >>> 0);
}

export function textoRevelacao(roleta: Pick<RoletaModel, "promptRevelacao">, hits: Pick<SpinHit, "categoria" | "item">[]) {
  const template = roleta.promptRevelacao?.trim();
  if (!template) return hits.map((hit) => `${hit.categoria.titulo}: ${hit.item.nome}`).join(", ");
  const mapa = new Map(hits.map((hit) => [normalizar(hit.categoria.titulo), hit.item.nome]));
  return template.replace(/\{([^{}]+)\}/g, (inteiro, chave: string) => mapa.get(normalizar(chave)) ?? inteiro);
}

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

export function simular(roleta: RoletaModel, memes: MemeModel[], seed: number, faixas: FaixaModel[] = [], opcoes: OpcoesTake = {}): Simulation {
  if (roleta.categorias.length === 0) {
    throw new Error("A roleta precisa de pelo menos uma categoria.");
  }
  for (const categoria of roleta.categorias) {
    if (categoria.itens.length === 0) {
      throw new Error(`A categoria "${categoria.titulo}" não tem itens.`);
    }
  }
  const rand = mulberry32(seed);
  const hits: SpinHit[] = [];
  const phases: Phase[] = [];
  const ticks: number[] = [];
  let clock = 0;
  let rotation = 0;
  let poder = 0;

  roleta.categorias.forEach((categoria, index) => {
    const slices = slicesOf(categoria.itens);
    const sorteado = slices[pickIndex(categoria.itens, rand)];
    const forcadoId = opcoes.forcados?.[categoria.id];
    const forcado = forcadoId ? slices.find((slice) => slice.item.id === forcadoId) : undefined;
    const chosen = forcado ?? sorteado;
    const { landingLocal, toRot } = landingRotation(chosen, rotation, rand);
    // O meme do item sorteado é sempre tirado, para o RNG andar igual com ou sem resultado forçado.
    const memeSorteado = escolherMeme(sorteado.item.memeTag, memes, rand);
    const memeFixo = opcoes.memesForcados?.[categoria.id];
    const meme = memeFixo
      ? memes.find((entry) => entry.id === memeFixo) ?? null
      : chosen === sorteado
        ? memeSorteado
        : escolherMeme(chosen.item.memeTag, memes, randDaCategoria(seed, index));
    poder += chosen.item.peso;
    const hit: SpinHit = {
      categoria,
      item: chosen.item,
      meme,
      landingLocal,
      fromRot: rotation,
      toRot,
      poderAcumulado: poder,
    };
    hits.push(hit);

    const spinEnd = clock + roleta.tempoGiroSegundos;
    phases.push({ kind: "spin", index, t0: clock, t1: spinEnd, fromRot: rotation, toRot });
    ticks.push(...espaçarTicks(ticksForSpin(slices, rotation, toRot, clock, spinEnd), roleta.gapTickSegundos));
    clock = spinEnd;

    if (meme) {
      const memeEnd = clock + duracaoMemeSegundos(meme);
      phases.push({ kind: "meme", index, t0: clock, t1: memeEnd, memeId: meme.id });
      clock = memeEnd;
    }
    const holdEnd = clock + roleta.tempoTransicaoSegundos;
    phases.push({ kind: "hold", index, t0: clock, t1: holdEnd });
    clock = holdEnd;
    rotation = toRot;
  });

  const finaleEnd = clock + roleta.tempoFichaFinalSegundos;
  phases.push({ kind: "finale", t0: clock, t1: finaleEnd });
  let fim = finaleEnd;
  const url = opcoes.imagemFinalUrl?.trim();
  const revelacao = roleta.revelacaoAtiva && url ? { url, titulo: roleta.tituloRevelacao } : null;
  if (revelacao) {
    fim = finaleEnd + Math.max(0.5, roleta.tempoRevelacaoSegundos);
    phases.push({ kind: "revelacao", t0: finaleEnd, t1: fim });
  }

  return {
    seed,
    hits,
    poderTotal: poder,
    rank: rankFor(poder),
    duracaoExata: fim,
    estimativa: estimarDuracao(roleta, memes),
    phases,
    ticks,
    faixa: escolherFaixa(roleta, faixas, rand),
    revelacao,
  };
}

function phaseAt(phases: Phase[], time: number) {
  return phases.find((phase) => time >= phase.t0 && time < phase.t1) ?? phases[phases.length - 1];
}

function powerAt(sim: Simulation, time: number) {
  let shown = 0;
  for (const hit of sim.hits) {
    const spin = sim.phases.find((phase) => phase.kind === "spin" && phase.index === sim.hits.indexOf(hit));
    const hold = sim.phases.find((phase) => phase.kind === "hold" && phase.index === sim.hits.indexOf(hit));
    if (!spin || !hold) continue;
    if (time < spin.t1) break;
    const prev = hit.poderAcumulado - hit.item.peso;
    if (time >= hold.t1) {
      shown = hit.poderAcumulado;
      continue;
    }
    const p = (time - spin.t1) / (hold.t1 - spin.t1);
    shown = prev + hit.item.peso * easeOutQuart(p);
    break;
  }
  return shown;
}

function footerFor(sim: Simulation, time: number) {
  let text: string | null = null;
  for (const hit of sim.hits) {
    const spin = sim.phases.find((phase) => phase.kind === "spin" && phase.index === sim.hits.indexOf(hit));
    if (spin && time >= spin.t1) {
      text = `${hit.categoria.titulo} -> ${hit.item.nome}`;
    }
  }
  return text;
}

export function formatPeso(peso: number) {
  const rounded = Math.round(peso * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function amostrar(sim: Simulation, time: number): Sample {
  const t = Math.max(0, Math.min(time, Math.max(sim.duracaoExata - 0.0001, 0)));
  const phase = phaseAt(sim.phases, t);
  const power = powerAt(sim, t);
  const footer = footerFor(sim, t);
  if (phase.kind === "finale") return { scene: "finale", power: sim.poderTotal, footer };
  if (phase.kind === "revelacao") {
    const elapsed = t - phase.t0;
    return { scene: "revelacao", elapsed, progress: Math.min(1, elapsed / Math.max(phase.t1 - phase.t0, 0.001)) };
  }

  const hit = sim.hits[phase.index];
  const slices = slicesOf(hit.categoria.itens);
  const spin = sim.phases.find((entry) => entry.kind === "spin" && entry.index === phase.index);
  let rotation = hit.toRot;
  let reveal = true;
  let spinSpeed = 0;
  if (phase.kind === "spin") {
    const p = (t - phase.t0) / (phase.t1 - phase.t0);
    rotation = phase.fromRot + (phase.toRot - phase.fromRot) * easeOutQuart(p);
    spinSpeed = easeOutQuartDerivative(p);
    reveal = spinSpeed < 1.15;
  }
  const landedAgo = spin ? Math.max(0, t - spin.t1) : 0;
  const pointer = slices[sliceIndexAt(slices, rotation)]?.item ?? null;
  let meme: MemeModel | null = null;
  let memeScale = 1;
  let memeAlpha = 0;
  let memeElapsed = 0;
  if (phase.kind === "meme" && hit.meme) {
    meme = hit.meme;
    memeElapsed = t - phase.t0;
    const p = (t - phase.t0) / (phase.t1 - phase.t0);
    if (p < 0.18) memeScale = 0.45 + (p / 0.18) * 0.7;
    else if (p < 0.32) memeScale = 1.15 - ((p - 0.18) / 0.14) * 0.15;
    else memeScale = 1;
    memeAlpha = p > 0.86 ? 1 - (p - 0.86) / 0.14 : 1;
  }
  return {
    scene: "wheel",
    index: phase.index,
    rotation,
    reveal,
    winnerName: hit.item.nome,
    winnerColor: hit.item.corLetra,
    meme,
    memeScale,
    memeAlpha,
    memeElapsed,
    power,
    footer,
    pointerItem: pointer,
    spinSpeed,
    landedAgo,
  };
}
