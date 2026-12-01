import { clickSamples, selectionSamples, type SelectionStyle, type TickStyle } from "@/lib/audio/click";

type VozCue = { key: string; url: string | null };

export class AudioManager {
  private musicGain: GainNode;
  private sfxGain: GainNode;
  private selectionGain: GainNode;
  private buffers = new Map<string, AudioBuffer>();
  private bgm: AudioBufferSourceNode | null = null;
  private clickBuffer: AudioBuffer;
  private selectionBuffer: AudioBuffer;
  private tickCursor = 0;
  private selectionCursor = 0;
  private lastTime = 0;
  private voz: AudioBufferSourceNode | null = null;
  private playedVozes = new Set<string>();

  constructor(private ctx: AudioContext, style: TickStyle = "MADEIRA", selection: SelectionStyle = "IMPACTO") {
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0;
    this.musicGain.connect(ctx.destination);
    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = 0.55;
    this.sfxGain.connect(ctx.destination);
    this.selectionGain = ctx.createGain();
    this.selectionGain.gain.value = 0.7;
    this.selectionGain.connect(ctx.destination);
    this.clickBuffer = bufferFrom(ctx, clickSamples(ctx.sampleRate, style));
    this.selectionBuffer = bufferFrom(ctx, selectionSamples(ctx.sampleRate, selection));
  }

  async load(url: string) {
    if (!url || this.buffers.has(url)) return;
    const response = await fetch(url);
    if (!response.ok) return;
    const copy = (await response.arrayBuffer()).slice(0);
    this.buffers.set(url, await this.ctx.decodeAudioData(copy));
  }

  startBgm(url: string | null) {
    this.bgm?.stop();
    this.bgm = null;
    if (!url) return;
    const buffer = this.buffers.get(url);
    if (!buffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this.musicGain);
    source.start();
    this.bgm = source;
  }

  update(time: number, duration: number, volume: number, fadeIn: number, fadeOut: number, ticks: number[], tickVolume = 0.55, selections: number[] = [], selectionVolume = 0.7, voz: VozCue | null = null) {
    const jumped = time - this.lastTime > 0.12;
    this.lastTime = time;
    let target = volume;
    if (fadeIn > 0 && time < fadeIn) target *= time / fadeIn;
    if (fadeOut > 0 && time > duration - fadeOut) target *= Math.max(0, (duration - time) / fadeOut);
    // A música abaixa enquanto o narrador fala, como no MP4.
    if (voz) target *= 0.3;
    this.musicGain.gain.setTargetAtTime(Math.max(0, target), this.ctx.currentTime, 0.05);
    this.sfxGain.gain.setTargetAtTime(Math.max(0, tickVolume), this.ctx.currentTime, 0.02);
    this.selectionGain.gain.setTargetAtTime(Math.max(0, selectionVolume), this.ctx.currentTime, 0.02);
    while (this.tickCursor < ticks.length && ticks[this.tickCursor] <= time + 0.02) {
      if (!jumped) this.playClick();
      this.tickCursor += 1;
    }
    while (this.selectionCursor < selections.length && selections[this.selectionCursor] <= time + 0.03) {
      if (!jumped) this.playBuffer(this.selectionBuffer, this.selectionGain);
      this.selectionCursor += 1;
    }
    if (voz?.url && !this.playedVozes.has(voz.key)) {
      this.playedVozes.add(voz.key);
      if (!jumped) this.playVoz(voz.url);
    }
  }

  stopVoz() {
    this.voz?.stop();
    this.voz = null;
  }

  stop() {
    this.stopVoz();
    this.bgm?.stop();
    this.bgm = null;
  }

  private playClick() {
    this.playBuffer(this.clickBuffer, this.sfxGain);
  }

  private playBuffer(buffer: AudioBuffer, gain: GainNode) {
    if (buffer.length < 2) return;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.start();
  }

  private playVoz(url: string) {
    const buffer = this.buffers.get(url);
    if (!buffer) return;
    this.stopVoz();
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.ctx.destination);
    source.start();
    this.voz = source;
  }

}

function bufferFrom(ctx: AudioContext, samples: Float32Array) {
  const buffer = ctx.createBuffer(1, Math.max(1, samples.length), ctx.sampleRate);
  if (samples.length > 0) buffer.getChannelData(0).set(samples);
  return buffer;
}
