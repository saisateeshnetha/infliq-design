/**
 * @module utils/studioImage.ts
 * Draws the edited studio picture with Konva. The preview and the posted file use the same drawing,
 * so what the user sees is what gets posted.
 */
import Konva from 'konva';

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StudioText {
  value: string;
  font: string;
  weight: number;
  italic: boolean;
  underline: boolean;
  size: number;
  lineHeight: number;
  /** Extra space between letters, in percent of the text size. */
  spacing: number;
  align: 'left' | 'center' | 'right' | 'justify';
  color: string;
  blend: 'normal' | 'multiply' | 'screen' | 'overlay';
  opacity: number;
  effect: 'none' | 'shadow' | 'outline' | 'neon' | 'box';
  /** Top of the text as a share of the picture height; null centres it. */
  y: number | null;
  /** Sideways move as a share of the picture width. */
  x: number;
}

export interface StudioEdits {
  filterCss: string;
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  rotation: number;
  crop: CropArea | null;
  text: StudioText;
}

/** The picture is laid out in this box, so text keeps its place at every screen and file size. */
const BOX = { width: 780, height: 460 };
export const TEXT_MARGIN = 32;
const MAX_FILE_SIDE = 2048;

export const NEUTRAL_EDITS = { brightness: 100, contrast: 100, saturation: 100, blur: 0, rotation: 0 };

/** Size of the picture inside the layout box, keeping its shape. */
export function fitInBox(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(BOX.width / width, BOX.height / height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** How much a turned picture must grow so its frame has no empty corners. */
export function coverScale(width: number, height: number, degrees: number): number {
  const angle = (Math.abs(degrees) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  return Math.max((width * cos + height * sin) / width, (width * sin + height * cos) / height);
}

/** Keeps text inside the picture; text taller than the picture may move but always covers it. */
export function keepInside(y: number, textHeight: number, height: number): number {
  const spare = height - textHeight;
  return Math.max(Math.min(0, spare), Math.min(Math.max(0, spare), y));
}

export function filterString(edits: Omit<StudioEdits, 'text' | 'crop' | 'rotation'>): string {
  const parts = edits.filterCss === 'none' ? [] : [edits.filterCss];
  if (edits.brightness !== 100) parts.push(`brightness(${edits.brightness / 100})`);
  if (edits.contrast !== 100) parts.push(`contrast(${edits.contrast / 100})`);
  if (edits.saturation !== 100) parts.push(`saturate(${edits.saturation / 100})`);
  if (edits.blur > 0) parts.push(`blur(${edits.blur}px)`);
  return parts.join(' ');
}

export function hasEdits(edits: StudioEdits): boolean {
  return Boolean(filterString(edits) || edits.rotation || edits.crop || edits.text.value.trim());
}

type Matrix = number[];

/** Row-by-row 3x3 colour matrix of a CSS colour filter, as the CSS standard defines them. */
function colorMatrix(name: string, v: number): Matrix | null {
  const mix = (r: number, g: number, b: number, keep: number): Matrix => [
    r + (1 - r) * keep, g - g * keep, b - b * keep,
    r - r * keep, g + (1 - g) * keep, b - b * keep,
    r - r * keep, g - g * keep, b + (1 - b) * keep,
  ];
  if (name === 'brightness') return [v, 0, 0, 0, v, 0, 0, 0, v];
  if (name === 'saturate') return mix(0.213, 0.715, 0.072, v);
  if (name === 'grayscale') return mix(0.2126, 0.7152, 0.0722, 1 - v);
  if (name === 'sepia') {
    const k = 1 - v;
    return [
      0.393 + 0.607 * k, 0.769 - 0.769 * k, 0.189 - 0.189 * k,
      0.349 - 0.349 * k, 0.686 + 0.314 * k, 0.168 - 0.168 * k,
      0.272 - 0.272 * k, 0.534 - 0.534 * k, 0.131 + 0.869 * k,
    ];
  }
  if (name === 'hue-rotate') {
    const c = Math.cos((v * Math.PI) / 180);
    const s = Math.sin((v * Math.PI) / 180);
    return [
      0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
      0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283,
      0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072,
    ];
  }
  return null;
}

/** Colour part of a CSS filter, applied by hand for browsers without canvas filters (Safari). */
export function applyColorFilter(data: Uint8ClampedArray, css: string): void {
  for (const [, name, raw] of css.matchAll(/([a-z-]+)\((-?[\d.]+)(?:deg)?\)/g)) {
    const value = Number(raw);
    const m = colorMatrix(name!, value);
    if (!m && name !== 'contrast') continue;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
      for (let c = 0; c < 3; c += 1) {
        data[i + c] = m
          ? m[c * 3]! * r + m[c * 3 + 1]! * g + m[c * 3 + 2]! * b
          : (data[i + c]! - 127.5) * value + 127.5;
      }
    }
  }
}

const canvasHasFilters = () =>
  typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;

export function loadStudioImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Without this the browser refuses to export pictures that come from the media server.
    if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The picture could not be loaded'));
    img.src = src;
  });
}

export function frameSize(img: HTMLImageElement, crop: CropArea | null) {
  return fitInBox(crop?.width || img.naturalWidth, crop?.height || img.naturalHeight);
}

/** Draws picture and text on the stage and returns the text node, so the preview can make it movable. */
export function drawStudio(
  stage: Konva.Stage,
  img: HTMLImageElement,
  edits: StudioEdits,
  pixelRatio: number
): Konva.Text | null {
  const { width, height } = frameSize(img, edits.crop);
  stage.destroyChildren();
  // One layer for both, because blend modes only see what is on the same canvas.
  const layer = new Konva.Layer();
  layer.getCanvas().setPixelRatio(pixelRatio);
  stage.add(layer);

  const grow = coverScale(width, height, edits.rotation);
  const picture = new Konva.Image({
    image: img,
    crop: edits.crop ?? undefined,
    x: width / 2,
    y: height / 2,
    width: width * grow,
    height: height * grow,
    offsetX: (width * grow) / 2,
    offsetY: (height * grow) / 2,
    rotation: edits.rotation,
    listening: false,
  });
  const css = filterString(edits);
  if (css) {
    picture.cache({ pixelRatio });
    picture.filters(
      canvasHasFilters()
        ? [css]
        : [
            (imageData: ImageData) => applyColorFilter(imageData.data, css),
            ...(edits.blur > 0 ? [`blur(${edits.blur}px)`] : []),
          ]
    );
  }
  layer.add(picture);

  const { text } = edits;
  if (!text.value.trim()) {
    layer.draw();
    return null;
  }
  const node = new Konva.Text({
    text: text.value,
    x: TEXT_MARGIN + text.x * width,
    width: Math.max(40, width - TEXT_MARGIN * 2),
    fontFamily: text.font,
    fontStyle: `${text.italic ? 'italic ' : ''}${text.weight}`,
    textDecoration: text.underline ? 'underline' : '',
    fontSize: text.size,
    lineHeight: text.lineHeight,
    letterSpacing: (text.spacing / 100) * text.size,
    align: text.align,
    fill: text.color,
    opacity: text.opacity / 100,
    globalCompositeOperation: text.blend === 'normal' ? 'source-over' : text.blend,
    ...(text.effect === 'outline' && {
      stroke: 'rgba(0,0,0,0.75)',
      strokeWidth: 3,
      lineJoin: 'round' as const,
      fillAfterStrokeEnabled: true,
    }),
    ...(text.effect === 'shadow' && {
      shadowColor: '#000000',
      shadowOpacity: 0.55,
      shadowBlur: 12,
      shadowOffsetY: 4,
    }),
    ...(text.effect === 'neon' && { shadowColor: '#5f03ff', shadowBlur: 24, shadowOpacity: 1 }),
  });
  node.y(
    text.y === null
      ? (height - node.height()) / 2
      : keepInside(text.y * height, node.height(), height)
  );
  if (text.effect === 'box') {
    const lines = Math.max(...node.textArr.map((line) => line.width), 1);
    const spare = node.width() - lines;
    const left = text.align === 'right' ? spare : text.align === 'center' ? spare / 2 : 0;
    const pad = text.size * 0.3;
    const box = new Konva.Rect({
      width: lines + pad * 2,
      height: node.height() + pad * 2,
      fill: '#0b0b0b',
      cornerRadius: pad,
      listening: false,
    });
    const follow = () => box.position({ x: node.x() + left - pad, y: node.y() - pad });
    follow();
    node.on('xChange yChange', follow);
    layer.add(box);
  }
  layer.add(node);
  layer.draw();
  return node;
}

/** Canvas text only uses a web font that has finished loading. */
export async function loadTextFont(text: StudioText): Promise<void> {
  if (!text.value.trim() || !document.fonts) return;
  const style = text.italic ? 'italic ' : '';
  await document.fonts.load(`${style}${text.weight} ${text.size}px ${text.font}`, text.value).catch(() => []);
}

/** The finished picture as a JPEG file, at up to its own full size. */
export async function renderStudioFile(src: string, edits: StudioEdits): Promise<File> {
  const [img] = await Promise.all([loadStudioImage(src), loadTextFont(edits.text)]);
  const frame = frameSize(img, edits.crop);
  const sourceWidth = edits.crop?.width || img.naturalWidth;
  const longest = Math.max(frame.width, frame.height);
  // Small pictures are enlarged to the layout size, so text on them stays sharp.
  const pixelRatio = Math.max(1, Math.min(sourceWidth / frame.width, MAX_FILE_SIDE / longest));
  const stage = new Konva.Stage({ container: document.createElement('div'), ...frame });
  try {
    drawStudio(stage, img, edits, pixelRatio);
    // JPEG has no transparency; without a backdrop see-through areas would turn black.
    const backdrop = new Konva.Rect({ ...frame, fill: '#ffffff', listening: false });
    const layer = stage.getLayers()[0]!;
    layer.add(backdrop);
    backdrop.moveToBottom();
    layer.draw();
    const blob = (await stage.toBlob({ pixelRatio, mimeType: 'image/jpeg', quality: 0.92 })) as Blob | null;
    if (!blob) throw new Error('The picture could not be created');
    return new File([blob], 'infliq-studio.jpg', { type: 'image/jpeg' });
  } finally {
    stage.destroy();
  }
}
