'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * Labels on a tilted 3D orbit around a centrepiece. The back half of the
 * orbit (ring and labels) is drawn behind the centrepiece and the front half
 * in front of it, so labels pass behind and come back out.
 *
 * It works like a roulette wheel: drag or flick it sideways to spin it. When a
 * flick slows down, the label at the front "wins", lights up and is passed to
 * `onLand`. Without reduced motion it also turns slowly by itself.
 */
export function SkillOrbit({
  labels,
  children,
  className,
  onLand,
  'aria-hidden': ariaHidden,
  periodS = 36,
  tiltDeg = -10,
  flatten = 0.3,
}: {
  labels: string[];
  /** The centrepiece, such as the agent orb */
  children: ReactNode;
  className?: string;
  'aria-hidden'?: boolean;
  /** Called with the index of the label a flick lands on */
  onLand?: (index: number) => void;
  /** Seconds per revolution when idle */
  periodS?: number;
  /** How far the orbit is rotated in the screen plane */
  tiltDeg?: number;
  /** Vertical squash of the orbit, 0 to 1 (1 is a circle) */
  flatten?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const chips = useRef<(HTMLSpanElement | null)[]>([]);
  const onLandRef = useRef(onLand);
  onLandRef.current = onLand;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const tilt = (tiltDeg * Math.PI) / 180;
    const n = labels.length;
    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(el);

    let phase = 0;
    let velocity = 0; // radians per second
    let last = performance.now();
    let spinning = false; // a flick is in progress
    let winner = -1;
    let winnerUntil = 0;
    const drag = { active: false, x: 0, t: 0, v: 0, id: -1 };

    const idleSpeed = () => (reduce.matches ? 0 : (Math.PI * 2) / periodS);

    const frontIndex = () => {
      let best = 0;
      let bestDepth = Number.NEGATIVE_INFINITY;
      for (let i = 0; i < n; i++) {
        const depth = Math.sin(phase + (i / n) * Math.PI * 2);
        if (depth > bestDepth) {
          bestDepth = depth;
          best = i;
        }
      }
      return best;
    };

    const place = (now: number) => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const rx = w / 2;
      const ry = rx * flatten;
      chips.current.forEach((chip, i) => {
        if (!chip) return;
        const a = phase + (i / n) * Math.PI * 2;
        // depth: 1 at the front of the orbit, -1 at the back
        const depth = Math.sin(a);
        const x0 = Math.cos(a) * rx;
        const y0 = depth * ry;
        const x = x0 * Math.cos(tilt) - y0 * Math.sin(tilt);
        const y = x0 * Math.sin(tilt) + y0 * Math.cos(tilt);
        const won = i === winner && now < winnerUntil;
        const scale = (0.82 + 0.2 * ((depth + 1) / 2)) * (won ? 1.25 : 1);
        chip.style.transform = `translate(-50%, -50%) translate(${w / 2 + x}px, ${h / 2 + y}px) scale(${scale})`;
        chip.style.opacity = String(won ? 1 : 0.55 + 0.45 * ((depth + 1) / 2));
        chip.style.zIndex = depth > 0 ? '30' : '5';
        chip.dataset.won = won ? 'true' : 'false';
      });
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || document.hidden) return;
      if (!drag.active) {
        const idle = idleSpeed();
        // friction pulls the wheel back toward its idle speed
        velocity = idle + (velocity - idle) * Math.exp(-dt * 1.1);
        phase += velocity * dt;
        if (spinning && Math.abs(velocity - idle) < 0.35) {
          spinning = false;
          winner = frontIndex();
          winnerUntil = now + 2600;
          onLandRef.current?.(winner);
        }
      }
      place(now);
    };

    const radiusPx = () => Math.max(1, el.clientWidth / 2);
    const onDown = (event: PointerEvent) => {
      drag.active = true;
      drag.id = event.pointerId;
      drag.x = event.clientX;
      drag.t = performance.now();
      drag.v = 0;
      spinning = false;
      el.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!drag.active || event.pointerId !== drag.id) return;
      const now = performance.now();
      const dx = event.clientX - drag.x;
      // dragging right carries the front of the wheel to the right
      const dPhase = -dx / radiusPx();
      phase += dPhase;
      const dt = Math.max(1, now - drag.t) / 1000;
      drag.v = drag.v * 0.6 + (dPhase / dt) * 0.4;
      drag.x = event.clientX;
      drag.t = now;
    };
    const onUp = (event: PointerEvent) => {
      if (!drag.active || event.pointerId !== drag.id) return;
      drag.active = false;
      // a pause before letting go means no flick
      const stale = performance.now() - drag.t > 120;
      velocity = stale ? idleSpeed() : Math.max(-28, Math.min(28, drag.v));
      spinning = Math.abs(velocity - idleSpeed()) > 1;
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);

    velocity = idleSpeed();
    place(performance.now());
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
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
      className={cn(
        'relative aspect-square cursor-grab touch-pan-y select-none active:cursor-grabbing',
        className,
      )}
      title="Spin me"
      aria-hidden={ariaHidden}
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
          className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-xs shadow-sm transition-[box-shadow,background-color,color] duration-300 will-change-transform data-[won=true]:border-primary data-[won=true]:bg-primary data-[won=true]:text-primary-foreground data-[won=true]:shadow-[0_0_24px_rgba(0,113,227,0.7)]"
        >
          {label}
        </span>
      ))}
    </div>
  );
}
