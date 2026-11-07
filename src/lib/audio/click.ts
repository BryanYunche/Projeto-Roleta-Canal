function noise(i: number) {
  let x = i | 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (((x ^ (x >>> 16)) >>> 0) / 4294967296) * 2 - 1;
}

export function clickSamples(sampleRate: number) {
  const length = Math.floor(sampleRate * 0.042);
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const env = Math.exp(-t * 78);
    const freq = 1680 * Math.exp(-t * 46);
    const tone = Math.sin(2 * Math.PI * freq * t);
    out[i] = (tone * 0.72 + noise(i + 11) * 0.38) * env;
  }
  return out;
}

export function renderTimelineAudio(ticks: number[], duration: number, sampleRate = 44100) {
  const total = Math.max(1, Math.ceil(duration * sampleRate));
  const mix = new Float32Array(total);
  const click = clickSamples(sampleRate);
  for (const tick of ticks) {
    const start = Math.floor(tick * sampleRate);
    for (let i = 0; i < click.length; i++) {
      const index = start + i;
      if (index >= 0 && index < mix.length) mix[index] += click[i];
    }
  }
  for (let i = 0; i < mix.length; i++) {
    mix[i] = Math.max(-1, Math.min(1, mix[i] * 0.9));
  }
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
