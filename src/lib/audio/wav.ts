import { renderTimelineAudio, type SelectionStyle, type TickStyle } from "./click";

export function encodeWav(samples: Float32Array, sampleRate = 44100) {
  const header = 44;
  const buffer = Buffer.alloc(header + samples.length * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), header + i * 2);
  }
  return buffer;
}

export function timelineWav(
  ticks: number[],
  duration: number,
  style: TickStyle = "MADEIRA",
  volume = 0.55,
  selections: number[] = [],
  selectionStyle: SelectionStyle = "IMPACTO",
  selectionVolume = 0.7,
) {
  return encodeWav(renderTimelineAudio(ticks, duration, 44100, style, volume, selections, selectionStyle, selectionVolume));
}
