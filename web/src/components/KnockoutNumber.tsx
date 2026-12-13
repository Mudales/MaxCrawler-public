import { useEffect, useRef } from 'react';
import { useLiteMotion } from '@/lib/hooks';
import { AnimatedNumber } from './AnimatedNumber';

const VIDEO = import.meta.env.BASE_URL + 'fluid-gradient-engine.mp4';   // Jiro "Fluid Gradient Engine"

/**
 * The headline figure, cut out of Jiro's Fluid Gradient Engine. The real text sets
 * the layout (transparent, still readable by screen readers and selection); a canvas
 * over it paints each video frame clipped to the same glyphs. Until the video can
 * play — or on touch devices / reduced motion — the digits take a still gradient.
 */
export function KnockoutNumber({ value, className = '' }: { value: number; className?: string }) {
  const lite = useLiteMotion();
  const textRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const span = textRef.current, cv = canvasRef.current;
    if (!span || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let video: HTMLVideoElement | null = null;
    if (!lite) {
      video = document.createElement('video');
      Object.assign(video, { src: VIDEO, muted: true, loop: true, playsInline: true, autoplay: true });
      video.play().catch(() => { /* gradient fallback */ });
    }
    let raf = 0;
    const draw = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = span.offsetWidth, h = span.offsetHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        cv.style.width = `${w}px`; cv.style.height = `${h}px`;
      }
      const cs = getComputedStyle(span);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      ctx.direction = cs.direction as CanvasDirection;
      ctx.textAlign = 'start';
      ctx.textBaseline = 'alphabetic';
      const m = ctx.measureText(span.textContent || '');
      const y = (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      ctx.fillStyle = '#fff';
      ctx.fillText(span.textContent || '', cs.direction === 'rtl' ? w : 0, y);
      ctx.globalCompositeOperation = 'source-in';
      const g = ctx.createLinearGradient(w, 0, 0, h);
      g.addColorStop(0, '#efe9df'); g.addColorStop(0.45, '#c9bcff'); g.addColorStop(0.75, '#9a82ff'); g.addColorStop(1, '#7fd3c8');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      if (video && video.readyState >= 2) {
        // the moving colour rides on top of the light base, so digits never go dark
        const vr = video.videoWidth / video.videoHeight, r = w / h;
        const [dw, dh] = vr > r ? [h * vr, h] : [w, w / vr];
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = 0.85;
        ctx.filter = 'brightness(1.4) saturate(1.4)';
        ctx.drawImage(video, (w - dw) / 2, (h - dh) / 2, dw, dh);
        ctx.filter = 'none';
        ctx.globalCompositeOperation = 'source-atop';   // stays inside the glyphs
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(draw);
    };
    document.fonts?.ready.then(() => { raf = requestAnimationFrame(draw); });
    return () => { cancelAnimationFrame(raf); video?.pause(); video?.removeAttribute('src'); video?.load(); };
  }, [lite]);

  return (
    <span className={`relative inline-block ${className}`}>
      <span ref={textRef} className="relative block text-transparent"><AnimatedNumber value={value} prefix="₪" /></span>
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0" />
    </span>
  );
}
