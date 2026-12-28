import { useLayoutEffect, useRef } from 'react';
import { SIZE } from './covers';

// A drawing from covers.ts or scenes.ts. The style sheet shows it several times larger, with hard pixels
export const Picture = ({ id, draw, className, w = SIZE, h = SIZE }: { id: string; draw: (c: CanvasRenderingContext2D, id: string) => void; className: string; w?: number; h?: number }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = canvas.current!.getContext('2d'); if (c) draw(c, id); }, [id, draw]);
  return <canvas ref={canvas} className={className} width={w} height={h} aria-hidden="true" />;
};
