import { dropChances, easeOutQuart, easeOutQuartDerivative, limitarProporcoes, mod, normalizeChances } from "@/lib/math/chance";
import type {
  CategoriaModel,
  CueFala,
  DuracaoEstimada,
  Emocao,
  FaixaModel,
  FalaNarracao,
  ItemModel,
  OpcoesTake,
  Phase,
  RankName,
  RoletaModel,
  Sample,
  SampleFala,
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

type ItemBase = Omit<ItemModel, "chance" | "proporcao" | "angulo" | "descricao"> & { descricao?: string };

export function decorateItems(itens: ItemBase[], curva = 50): ItemModel[] {
  const slices = normalizeChances(dropChances(itens.map((item) => item.peso), curva));
  const proporcoes = limitarProporcoes(slices.map((slice) => slice.proporcao));
  const n = itens.length;
  const parte = n > 0 ? 360 / n : 0;
  return itens.map((item, index) => ({
    ...item,
    descricao: item.descricao ?? "",
    chance: proporcoes[index],
    proporcao: proporcoes[index],
    angulo: index === n - 1 ? 360 - parte * (n - 1) : parte,
  }));
}

/** Tempo do vídeo. O máximo soma uma folga para as falas do narrador, que só têm duração exata depois do roteiro. */
export function estimarDuracao(roleta: RoletaModel): DuracaoEstimada {
  const n = roleta.categorias.length;
  const tempoBase = n * (roleta.tempoGiroSegundos + roleta.tempoTransicaoSegundos) + roleta.tempoFichaFinalSegundos;
  return { atributos: n, tempoBase, tempoMaximo: tempoBase + (roleta.narrador ? 4 + n * 4.5 : 0) };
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

export function escolherFaixa(roleta: RoletaModel, faixas: FaixaModel[], rand: () => number) {
  if (roleta.modoMusica === "SEM" || faixas.length === 0) return null;
  if (roleta.modoMusica === "FIXA") return faixas.find((faixa) => faixa.id === roleta.faixaId) ?? null;
  return faixas[Math.min(faixas.length - 1, Math.floor(rand() * faixas.length))];
}

/** Lista os resultados com as descrições: "- Categoria (o que define): Item, como ele é". */
export function fichaDescrita(hits: Pick<SpinHit, "categoria" | "item">[]) {
  return hits
    .map((hit) => {
      const titulo = tituloCurto(hit.categoria.titulo);
      const categoria = hit.categoria.descricao?.trim() ? `${titulo} (${hit.categoria.descricao.trim()})` : titulo;
      const item = hit.item.descricao?.trim() ? `${hit.item.nome}, ${hit.item.descricao.trim()}` : hit.item.nome;
      return `- ${categoria}: ${item}`;
    })
    .join("\n");
}

/**
 * Prompt da imagem de IA. Sem modelo, junta a descrição da roleta e a ficha descrita.
 * No modelo: {Categoria} = nome do item, {Categoria:descricao} = descrição do item,
 * {roleta} = descrição da roleta, {ficha} = lista completa com descrições.
 */
export function textoRevelacao(roleta: Pick<RoletaModel, "promptRevelacao"> & { descricao?: string }, hits: Pick<SpinHit, "categoria" | "item">[]) {
  const contexto = roleta.descricao?.trim() ?? "";
  const ficha = fichaDescrita(hits);
  const template = roleta.promptRevelacao?.trim();
  if (!template) return [contexto, ficha].filter(Boolean).join("\n");
  const porCategoria = new Map<string, Pick<SpinHit, "item">["item"]>();
  for (const hit of hits) {
    porCategoria.set(normalizar(tituloCurto(hit.categoria.titulo)), hit.item);
    porCategoria.set(normalizar(hit.categoria.titulo), hit.item);
  }
  return template.replace(/\{([^{}]+)\}/g, (inteiro, chave: string) => {
    const [nome, campo] = chave.split(":");
    const alvo = normalizar(nome);
    if (!campo && alvo === "roleta") return contexto;
    if (!campo && alvo === "ficha") return ficha;
    const item = porCategoria.get(alvo);
    if (!item) return inteiro;
    if (!campo) return item.nome;
    return normalizar(campo) === "descricao" ? item.descricao || item.nome : inteiro;
  });
}

/** "D&D · Espécie" -> "Espécie": o prefixo só serve para separar roletas no banco. */
export function tituloCurto(titulo: string) {
  return titulo.split(" · ").at(-1)?.trim() || titulo;
}

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

/** Respiro depois de cada fala antes da próxima coisa acontecer. */
const RESPIRO_FALA = 0.3;

/** Duração de uma fala: a do áudio, ou uma estimativa pela quantidade de palavras quando ainda não há voz. */
export function duracaoFalaSegundos(fala: Pick<FalaNarracao, "texto" | "duracaoMs">) {
  if (fala.duracaoMs && fala.duracaoMs > 0) return fala.duracaoMs / 1000;
  const palavras = fala.texto.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1.2, 0.6 + palavras * 0.36);
}

function falaDe(opcoes: OpcoesTake, momento: FalaNarracao["momento"], index?: number) {
  return opcoes.narracao?.falas.find((fala) => fala.momento === momento && (index === undefined || fala.index === index) && fala.texto.trim()) ?? null;
}

/** Assinatura do take (seed + escolhas): o roteiro fica desatualizado quando ela muda. */
export function assinaturaTake(seed: number, opcoes: Pick<OpcoesTake, "forcados">) {
  const ordenar = (mapa?: Record<string, string>) => Object.entries(mapa ?? {}).sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([seed, ordenar(opcoes.forcados)]);
}

export function simular(roleta: RoletaModel, seed: number, faixas: FaixaModel[] = [], opcoes: OpcoesTake = {}): Simulation {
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
  const falas: CueFala[] = [];
  let clock = 0;
  let rotation = 0;
  let poder = 0;
  const marcar = (fala: FalaNarracao, t0: number) => {
    const duracao = duracaoFalaSegundos(fala);
    falas.push({ t0, t1: t0 + duracao + RESPIRO_FALA, fala, duracao });
    return duracao;
  };

  // Gancho de abertura: a roda parada enquanto o narrador apresenta o desafio.
  const abertura = falaDe(opcoes, "abertura");
  if (abertura) {
    const fim = marcar(abertura, 0) + RESPIRO_FALA;
    phases.push({ kind: "abertura", t0: 0, t1: fim });
    clock = fim;
  }

  roleta.categorias.forEach((categoria, index) => {
    const slices = slicesOf(categoria.itens);
    const sorteado = slices[pickIndex(categoria.itens, rand)];
    const forcadoId = opcoes.forcados?.[categoria.id];
    const forcado = forcadoId ? slices.find((slice) => slice.item.id === forcadoId) : undefined;
    const chosen = forcado ?? sorteado;
    const { landingLocal, toRot } = landingRotation(chosen, rotation, rand);
    // Número que versões antigas gastavam escolhendo um meme: sem ele, toda seed já usada daria outro resultado.
    rand();
    poder += chosen.item.peso;
    const hit: SpinHit = {
      categoria,
      item: chosen.item,
      landingLocal,
      fromRot: rotation,
      toRot,
      poderAcumulado: poder,
    };
    hits.push(hit);

    // A antecipação começa com o giro; se for mais longa, o giro dura o mesmo que a fala.
    const antecipacao = falaDe(opcoes, "antecipacao", index);
    const duracaoAntecipacao = antecipacao ? marcar(antecipacao, clock) : 0;
    const spinEnd = clock + Math.max(roleta.tempoGiroSegundos, duracaoAntecipacao + 0.15);
    phases.push({ kind: "spin", index, t0: clock, t1: spinEnd, fromRot: rotation, toRot });
    ticks.push(...espaçarTicks(ticksForSpin(slices, rotation, toRot, clock, spinEnd), roleta.gapTickSegundos));
    clock = spinEnd;

    const reacao = falaDe(opcoes, "reacao", index);
    if (reacao) {
      const falaEnd = clock + marcar(reacao, clock) + RESPIRO_FALA;
      phases.push({ kind: "fala", index, t0: clock, t1: falaEnd });
      clock = falaEnd;
    }
    const holdEnd = clock + roleta.tempoTransicaoSegundos;
    phases.push({ kind: "hold", index, t0: clock, t1: holdEnd });
    clock = holdEnd;
    rotation = toRot;
  });

  // A fala final entra com a ficha, que estica para caber.
  const final = falaDe(opcoes, "final");
  const duracaoFinal = final ? marcar(final, clock) + RESPIRO_FALA + 0.4 : 0;
  const finaleEnd = clock + Math.max(roleta.tempoFichaFinalSegundos, duracaoFinal);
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
    estimativa: estimarDuracao(roleta),
    phases,
    ticks,
    faixa: escolherFaixa(roleta, faixas, rand),
    revelacao,
    falas,
  };
}

/** Fala na tela neste instante e a emoção do avatar (a última fala que começou, ou neutro). */
function falaNoInstante(sim: Simulation, t: number): { fala: SampleFala | null; humor: Emocao; humorAnterior: Emocao; humorHa: number } {
  let humor: Emocao = "neutro";
  let humorAnterior: Emocao = "neutro";
  let desde = 0;
  let fala: SampleFala | null = null;
  for (const cue of sim.falas) {
    if (t < cue.t0) break;
    if (cue.fala.emocao !== humor) {
      humorAnterior = humor;
      humor = cue.fala.emocao;
      desde = cue.t0;
    }
    if (t < cue.t1) {
      const elapsed = t - cue.t0;
      const envelope = cue.fala.envelope ?? null;
      let volume = 0;
      if (elapsed < cue.duracao) {
        // Sem envelope (fala sem voz), um balanço suave simula a fala.
        volume = envelope?.length ? envelope[Math.min(envelope.length - 1, Math.floor(elapsed / 0.05))] ?? 0 : 0.35 + 0.25 * Math.abs(Math.sin(elapsed * 9));
      }
      fala = { texto: cue.fala.texto, emocao: cue.fala.emocao, elapsed, duracao: cue.duracao, volume, boca: cue.fala.boca ?? null };
    }
  }
  return { fala, humor, humorAnterior, humorHa: t - desde };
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
  const voz = falaNoInstante(sim, t);
  if (phase.kind === "finale") return { scene: "finale", power: sim.poderTotal, footer, ...voz };
  if (phase.kind === "revelacao") {
    const elapsed = t - phase.t0;
    return { scene: "revelacao", elapsed, progress: Math.min(1, elapsed / Math.max(phase.t1 - phase.t0, 0.001)), ...voz };
  }

  // Na abertura, a primeira roda aparece parada, antes do giro.
  const index = phase.kind === "abertura" ? 0 : phase.index;
  const hit = sim.hits[index];
  const slices = slicesOf(hit.categoria.itens);
  const spin = sim.phases.find((entry) => entry.kind === "spin" && entry.index === index);
  let rotation = phase.kind === "abertura" ? hit.fromRot : hit.toRot;
  let reveal = true;
  let spinSpeed = 0;
  if (phase.kind === "spin") {
    const p = (t - phase.t0) / (phase.t1 - phase.t0);
    rotation = phase.fromRot + (phase.toRot - phase.fromRot) * easeOutQuart(p);
    spinSpeed = easeOutQuartDerivative(p);
    reveal = spinSpeed < 1.15;
  }
  if (phase.kind === "abertura") reveal = false;
  const landedAgo = spin && phase.kind !== "abertura" ? Math.max(0, t - spin.t1) : 0;
  const pointer = slices[sliceIndexAt(slices, rotation)]?.item ?? null;
  return {
    scene: "wheel",
    index,
    rotation,
    reveal,
    winnerName: hit.item.nome,
    winnerColor: hit.item.corLetra,
    power,
    footer,
    pointerItem: pointer,
    spinSpeed,
    landedAgo,
    ...voz,
  };
}
