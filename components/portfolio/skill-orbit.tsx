'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * Labels on a tilted 3D orbit around a centrepiece. The back half of the
 * orbit (ring and labels) is drawn behind the centrepiece and the front half
 * in front of it, so labels pass behind and come back out. Labels also shrink
 * and fade with depth. Holds still when the visitor prefers reduced motion.
 */
export function SkillOrbit({
  labels,
  children,
  className,
  periodS = 36,
  tiltDeg = -10,
  flatten = 0.3,
}: {
  labels: string[];
  /** The centrepiece, such as the agent orb */
  children: ReactNode;
  className?: string;
  /** Seconds per revolution */
  periodS?: number;
  /** How far the orbit is rotated in the screen plane */
  tiltDeg?: number;
  /** Vertical squash of the orbit, 0 to 1 (1 is a circle) */
  flatten?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const chips = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const tilt = (tiltDeg * Math.PI) / 180;
    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(el);
    const start = performance.now();

    const place = (now: number) => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const rx = w / 2;
      const ry = rx * flatten;
      const spin = reduce.matches
        ? 0
        : (((now - start) / 1000) * Math.PI * 2) / periodS;
      chips.current.forEach((chip, i) => {
        if (!chip) return;
        const a = spin + (i / labels.length) * Math.PI * 2;
        // depth: 1 at the front of the orbit, -1 at the back
        const depth = Math.sin(a);
        const x0 = Math.cos(a) * rx;
        const y0 = depth * ry;
        const x = x0 * Math.cos(tilt) - y0 * Math.sin(tilt);
        const y = x0 * Math.sin(tilt) + y0 * Math.cos(tilt);
        const scale = 0.82 + 0.2 * ((depth + 1) / 2);
        chip.style.transform = `translate(-50%, -50%) translate(${w / 2 + x}px, ${h / 2 + y}px) scale(${scale})`;
        chip.style.opacity = String(0.55 + 0.45 * ((depth + 1) / 2));
        chip.style.zIndex = depth > 0 ? '30' : '5';
      });
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (visible && !document.hidden) place(now);
    };
    place(performance.now());
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [labels.length, periodS, tiltDeg, flatten]);

  // The ring: an ellipse split into a back arc (behind) and a front arc (in front)
  const ring = (half: 'back' | 'front') => (
    <svg
      viewBox="-100 -100 200 200"
      preserveAspectRatio="none"
      className={cn(
        'pointer-events-none absolute inset-0 size-full overflow-visible text-sky-500/50',
        half === 'back' ? 'z-[4]' : 'z-[25]',
      )}
      aria-hidden="true"
    >
      <g transform={`rotate(${tiltDeg}) scale(1 ${flatten})`}>
        <path
          d={
            half === 'back'
              ? 'M -99 0 A 99 99 0 0 1 99 0'
              : 'M 99 0 A 99 99 0 0 1 -99 0'
          }
          fill="none"
          stroke="currentColor"
          strokeWidth="0.8"
          strokeDasharray="2 3"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );

  return (
    <div
      ref={box}
      className={cn('relative aspect-square', className)}
      aria-hidden="true"
    >
      {ring('back')}
      <div className="absolute inset-0 z-10 flex items-center justify-center">
        {children}
      </div>
      {ring('front')}
      {labels.map((label, i) => (
        <span
          key={label}
          ref={(node) => {
            chips.current[i] = node;
          }}
          className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-xs shadow-sm will-change-transform"
        >
          {label}
        </span>
      ))}
    </div>
  );
}
