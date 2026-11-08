/**
 * GIF animado desenhado no canvas.
 *
 * Um <img> com GIF anima no relógio do navegador, então a gravação quadro a quadro
 * pegaria sempre o mesmo quadro. Aqui o GIF é decodificado inteiro com ImageDecoder
 * (WebCodecs, presente no Chromium) e o quadro é escolhido pelo tempo do meme na tela,
 * o mesmo no teste ao vivo e no MP4.
 */

export type AnimatedImage = {
  kind: "animated";
  frames: ImageBitmap[];
  /** Fim de cada quadro, em ms, acumulado desde o início do loop. */
  ends: number[];
  total: number;
  width: number;
  height: number;
};

export type MemeSource = CanvasImageSource | AnimatedImage;

/** GIFs que marcam 0 ou 10 ms por quadro tocam a 10 fps nos navegadores. */
const QUADRO_MINIMO_MS = 20;
const QUADRO_PADRAO_MS = 100;

export function isAnimated(source: MemeSource | undefined): source is AnimatedImage {
  return Boolean(source && (source as AnimatedImage).kind === "animated");
}

type DecodedFrame = { image: VideoFrame };
type Decoder = {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  decode(options: { frameIndex: number }): Promise<DecodedFrame>;
  close(): void;
};
type DecoderCtor = new (init: { data: ArrayBuffer; type: string }) => Decoder;

export async function decodeAnimated(url: string, type = "image/gif"): Promise<AnimatedImage | null> {
  const Ctor = (globalThis as { ImageDecoder?: DecoderCtor }).ImageDecoder;
  if (!Ctor) return null;
  const response = await fetch(url);
  if (!response.ok) return null;
  const decoder = new Ctor({ data: await response.arrayBuffer(), type });
  try {
    await decoder.tracks.ready;
    const count = decoder.tracks.selectedTrack?.frameCount ?? 0;
    if (count < 1) return null;
    const frames: ImageBitmap[] = [];
    const ends: number[] = [];
    let total = 0;
    for (let index = 0; index < count; index++) {
      const { image } = await decoder.decode({ frameIndex: index });
      const micros = image.duration ?? 0;
      const ms = micros > 0 ? Math.max(QUADRO_MINIMO_MS, micros / 1000) : QUADRO_PADRAO_MS;
      frames.push(await createImageBitmap(image));
      image.close();
      total += ms;
      ends.push(total);
    }
    return { kind: "animated", frames, ends, total, width: frames[0].width, height: frames[0].height };
  } finally {
    decoder.close();
  }
}

/** Índice do quadro depois de `elapsedMs` na tela, em loop. */
export function frameIndexAt(ends: number[], total: number, elapsedMs: number) {
  if (ends.length <= 1 || total <= 0) return 0;
  const t = ((elapsedMs % total) + total) % total;
  const index = ends.findIndex((end) => end > t);
  return index < 0 ? ends.length - 1 : index;
}

export function frameAt(anim: AnimatedImage, elapsedMs: number) {
  return anim.frames[frameIndexAt(anim.ends, anim.total, elapsedMs)];
}

export function sourceSize(source: MemeSource): { width: number; height: number } {
  if (isAnimated(source)) return { width: source.width, height: source.height };
  if (typeof HTMLVideoElement !== "undefined" && source instanceof HTMLVideoElement) {
    return { width: source.videoWidth || 1, height: source.videoHeight || 1 };
  }
  if (typeof HTMLImageElement !== "undefined" && source instanceof HTMLImageElement) {
    return { width: source.naturalWidth || 1, height: source.naturalHeight || 1 };
  }
  const sized = source as { width?: number | SVGAnimatedLength; height?: number | SVGAnimatedLength };
  const width = typeof sized.width === "number" ? sized.width : 1;
  const height = typeof sized.height === "number" ? sized.height : 1;
  return { width: width || 1, height: height || 1 };
}
