function noise(i: number) {
  let x = i | 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (((x ^ (x >>> 16)) >>> 0) / 4294967296) * 2 - 1;
}

export type TickStyle = "MADEIRA" | "SINO" | "DIGITAL" | "ARCADE" | "CRISTAL" | "TAMBOR" | "MOEDA" | "HARPA" | "GOTA" | "MUDO";
export type SelectionStyle = "IMPACTO" | "FANFARRA" | "CRISTAL" | "HARPA" | "CORO" | "MOEDA" | "SINO" | "VITORIA" | "MUDO";

export function clickSamples(sampleRate: number, style: TickStyle = "MADEIRA") {
  if (style === "MUDO") return new Float32Array(0);
  const length = Math.floor(sampleRate * (style === "SINO" ? 0.09 : 0.045));
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    if (style === "SINO") {
      out[i] = Math.sin(2 * Math.PI * 740 * t) * Math.exp(-t * 28) * 0.55;
    } else if (style === "DIGITAL") {
      const gate = t < 0.012 ? 1 : 0;
      out[i] = (Math.sin(2 * Math.PI * 980 * t) > 0 ? 0.35 : -0.35) * gate;
    } else if (style === "ARCADE") {
      out[i] = noise(i + 3) * Math.exp(-t * 90) * 0.7;
    } else if (style === "CRISTAL") {
      out[i] = Math.sin(2 * Math.PI * 1480 * t) * Math.exp(-t * 40) * 0.4;
    } else if (style === "TAMBOR") {
      out[i] = (Math.sin(2 * Math.PI * 90 * t) * 0.8 + noise(i) * 0.2) * Math.exp(-t * 35);
    } else if (style === "MOEDA") {
      out[i] = Math.sin(2 * Math.PI * (1800 - t * 4000) * t) * Math.exp(-t * 22) * 0.35;
    } else if (style === "HARPA") {
      out[i] = Math.sin(2 * Math.PI * 523 * t) * Math.exp(-t * 18) * 0.4;
    } else if (style === "GOTA") {
      out[i] = Math.sin(2 * Math.PI * (400 + t * 2200) * t) * Math.exp(-t * 30) * 0.45;
    } else {
      const env = Math.exp(-t * 55);
      out[i] = (Math.sin(2 * Math.PI * 210 * t) * 0.7 + noise(i + 11) * 0.08) * env;
    }
  }
  return out;
}

export function selectionSamples(sampleRate: number, style: SelectionStyle = "IMPACTO") {
  if (style === "MUDO") return new Float32Array(0);
  const length = Math.floor(sampleRate * (style === "FANFARRA" || style === "VITORIA" || style === "CORO" ? 0.55 : 0.28));
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    if (style === "FANFARRA") {
      const note = t < 0.16 ? 523 : t < 0.32 ? 659 : 784;
      out[i] = Math.sin(2 * Math.PI * note * t) * Math.exp(-((t % 0.16) * 8)) * 0.35;
    } else if (style === "VITORIA") {
      const note = t < 0.18 ? 392 : t < 0.36 ? 523 : 784;
      out[i] = Math.sin(2 * Math.PI * note * t) * 0.3 * (1 - t / 0.55);
    } else if (style === "CORO") {
      out[i] = (Math.sin(2 * Math.PI * 220 * t) + Math.sin(2 * Math.PI * 277 * t) + Math.sin(2 * Math.PI * 330 * t)) * Math.exp(-t * 3) * 0.18;
    } else if (style === "CRISTAL") {
      out[i] = (Math.sin(2 * Math.PI * 988 * t) + Math.sin(2 * Math.PI * 1480 * t) * 0.4) * Math.exp(-t * 8) * 0.35;
    } else if (style === "HARPA") {
      const note = t < 0.12 ? 659 : 880;
      out[i] = Math.sin(2 * Math.PI * note * t) * Math.exp(-t * 6) * 0.4;
    } else if (style === "MOEDA") {
      out[i] = Math.sin(2 * Math.PI * (1600 + Math.sin(t * 40) * 200) * t) * Math.exp(-t * 7) * 0.3;
    } else if (style === "SINO") {
      out[i] = Math.sin(2 * Math.PI * 523 * t) * Math.exp(-t * 6) * 0.45;
    } else {
      out[i] = (Math.sin(2 * Math.PI * 140 * t) * 0.8 + noise(i + 9) * 0.25) * Math.exp(-t * 10);
    }
  }
  return out;
}

function place(mix: Float32Array, cue: Float32Array, sampleRate: number, times: number[], volume: number) {
  for (const time of times) {
    const start = Math.floor(time * sampleRate);
    for (let i = 0; i < cue.length; i++) {
      const index = start + i;
      if (index >= 0 && index < mix.length) mix[index] += cue[i] * volume;
    }
  }
}

export function renderTimelineAudio(
  ticks: number[],
  duration: number,
  sampleRate = 44100,
  style: TickStyle = "MADEIRA",
  volume = 0.55,
  selections: number[] = [],
  selectionStyle: SelectionStyle = "IMPACTO",
  selectionVolume = 0.7,
) {
  const total = Math.max(1, Math.ceil(duration * sampleRate));
  const mix = new Float32Array(total);
  place(mix, clickSamples(sampleRate, style), sampleRate, ticks, volume);
  place(mix, selectionSamples(sampleRate, selectionStyle), sampleRate, selections, selectionVolume);
  for (let i = 0; i < mix.length; i++) mix[i] = Math.max(-1, Math.min(1, mix[i]));
  return mix;
}

export function playTimeline(ctx: AudioContext, ticks: number[], duration: number, when = ctx.currentTime) {
  const rate = ctx.sampleRate;
  const mix = renderTimelineAudio(ticks, duration, rate);
  const buffer = ctx.createBuffer(1, mix.length, rate);
  buffer.copyToChannel(mix, 0);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start(when);
  return source;
}
