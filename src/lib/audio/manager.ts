import { clickSamples } from "@/lib/audio/click";

type MemeCue = { key: string; url: string | null };

export class AudioManager {
  private musicGain: GainNode;
  private buffers = new Map<string, AudioBuffer>();
  private bgm: AudioBufferSourceNode | null = null;
  private meme: AudioBufferSourceNode | null = null;
  private clickBuffer: AudioBuffer;
  private tickCursor = 0;
  private lastTime = 0;
  private playedMemes = new Set<string>();

  constructor(private ctx: AudioContext) {
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0;
    this.musicGain.connect(ctx.destination);
    const click = clickSamples(ctx.sampleRate);
    this.clickBuffer = ctx.createBuffer(1, click.length, ctx.sampleRate);
    this.clickBuffer.copyToChannel(click, 0);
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

  update(time: number, duration: number, volume: number, fadeIn: number, fadeOut: number, ticks: number[], meme: MemeCue | null) {
    const jumped = time - this.lastTime > 0.12;
    this.lastTime = time;
    let target = volume;
    if (fadeIn > 0 && time < fadeIn) target *= time / fadeIn;
    if (fadeOut > 0 && time > duration - fadeOut) target *= Math.max(0, (duration - time) / fadeOut);
    this.musicGain.gain.setTargetAtTime(Math.max(0, target), this.ctx.currentTime, 0.05);
    while (this.tickCursor < ticks.length && ticks[this.tickCursor] <= time + 0.02) {
      if (!jumped) this.playClick();
      this.tickCursor += 1;
    }
    if (meme?.url && !this.playedMemes.has(meme.key)) {
      this.playedMemes.add(meme.key);
      this.playMeme(meme.url);
    }
  }

  stopMeme() {
    this.meme?.stop();
    this.meme = null;
  }

  stop() {
    this.stopMeme();
    this.bgm?.stop();
    this.bgm = null;
  }

  private playClick() {
    const source = this.ctx.createBufferSource();
    source.buffer = this.clickBuffer;
    source.connect(this.ctx.destination);
    source.start();
  }

  private playMeme(url: string) {
    const buffer = this.buffers.get(url);
    if (!buffer) return;
    this.stopMeme();
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.ctx.destination);
    source.start();
    this.meme = source;
  }
}
