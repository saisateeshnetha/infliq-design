/**
 * @module pages/creation/components/StudioCanvas.tsx
 * Live preview of the edited picture. The text can be dragged to a new place.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Konva from 'konva';
import {
  drawStudio,
  frameSize,
  keepInside,
  loadStudioImage,
  loadTextFont,
  TEXT_MARGIN,
  type StudioEdits,
} from '@/utils/studioImage';

interface StudioCanvasProps {
  src: string;
  edits: StudioEdits;
  onMoveText: (x: number, y: number) => void;
  /** Tallest the preview may get, in screen pixels. */
  maxHeight?: number;
  /** Shown on top of the picture. */
  children?: ReactNode;
}

export function StudioCanvas({ src, edits, onMoveText, maxHeight = Infinity, children }: StudioCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const holderRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const [loaded, setLoaded] = useState<{ src: string; img: HTMLImageElement | null } | null>(null);
  const [room, setRoom] = useState(0);

  useEffect(() => {
    let active = true;
    loadStudioImage(src).then(
      (img) => active && setLoaded({ src, img }),
      () => active && setLoaded({ src, img: null })
    );
    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const observer = new ResizeObserver(([entry]) => setRoom(entry!.contentRect.width));
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  const img = loaded?.src === src ? loaded.img : null;

  useEffect(() => {
    const holder = holderRef.current;
    if (!holder || !img || !room) return;
    let active = true;
    const stage = stageRef.current ?? new Konva.Stage({ container: holder, width: 1, height: 1 });
    stageRef.current = stage;

    const draw = () => {
      if (!active) return;
      const frame = frameSize(img, edits.crop);
      const scale = Math.min(maxHeight === Infinity ? 1 : Infinity, room / frame.width, maxHeight / frame.height);
      stage.size({ width: frame.width * scale, height: frame.height * scale });
      stage.scale({ x: scale, y: scale });
      const text = drawStudio(stage, img, edits, window.devicePixelRatio || 1);
      if (!text) return;
      text.draggable(true);
      text.on('mouseenter', () => (stage.container().style.cursor = 'move'));
      text.on('mouseleave', () => (stage.container().style.cursor = ''));
      text.on('dragmove', () => {
        const limitX = frame.width * 0.8;
        text.x(Math.max(-limitX, Math.min(limitX, text.x())));
        text.y(keepInside(text.y(), text.height(), frame.height));
      });
      text.on('dragend', () => {
        stage.container().style.cursor = '';
        onMoveText((text.x() - TEXT_MARGIN) / frame.width, text.y() / frame.height);
      });
    };
    draw();
    void loadTextFont(edits.text).then(draw);
    return () => {
      active = false;
    };
  }, [img, room, maxHeight, edits, onMoveText]);

  useEffect(
    () => () => {
      stageRef.current?.destroy();
      stageRef.current = null;
    },
    []
  );

  return (
    <div ref={wrapRef} className="flex w-full justify-center">
      {loaded?.src === src && !loaded.img && (
        <p role="alert" className="py-20 text-[13px] text-[#737373] dark:text-slate-400">
          This picture could not be opened. Try another one.
        </p>
      )}
      <div className={img ? 'relative' : 'hidden'}>
        <div
          ref={holderRef}
          role="img"
          aria-label="Edited picture preview"
          className="overflow-hidden rounded-[24px] shadow-xl"
        />
        {children}
      </div>
    </div>
  );
}
