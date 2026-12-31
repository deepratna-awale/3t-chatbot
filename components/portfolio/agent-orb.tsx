'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { NeuralOrb } from './orb/neural-orb';
import {
  type Effort,
  type HudPhase,
  OrbParams,
  type OrbState,
  PARAM_INDEX,
  resolveOrbState,
} from './orb/orb-states';

export interface AgentOrbSignal {
  /** idle, thinking (model or tools working) or speaking (text streaming) */
  phase: HudPhase;
  /** tool calls running right now */
  tools: number;
  /** how hard the agent is working, which sets how far the cloud folds */
  effort?: Effort;
  /** performance.now() of the last finished answer, or -Infinity */
  doneAt: number;
  /** performance.now() of the last failure, or -Infinity */
  errorAt: number;
}

/**
 * A Jarvis-style particle orb that shows what the agent is doing: it kneads
 * slowly when idle, folds into sheets while thinking, locks into rings while a
 * tool runs, ripples while the answer streams and flushes when it's done.
 * The renderer is adapted from Open Ultron (see ./orb/NOTICE). Browsers
 * without WebGL2 get a soft CSS glow instead.
 */
export function AgentOrb({
  signal,
  accent = '#2f9bff',
  className,
}: {
  signal: AgentOrbSignal;
  accent?: string;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signalRef = useRef(signal);
  signalRef.current = signal;
  const wakeAt = useRef(Number.NEGATIVE_INFINITY);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const small = window.matchMedia('(max-width: 640px)').matches;
    const orb = NeuralOrb.create(canvas, small ? 40000 : 72000);
    if (!orb) {
      setFallback(true);
      return;
    }
    const params = new OrbParams();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let lastT = 0;
    let motionT = 0;
    let state: OrbState = 'idle';
    let since = 0;
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden || orb.contextLost) return;
      // 30 fps is plenty for a background flourish
      if (t - lastT < 30) return;
      const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
      const size = canvas.clientWidth;
      if (canvas.width !== Math.round(size * dpr)) {
        canvas.width = canvas.height = Math.round(size * dpr);
      }
      const s = signalRef.current;
      const next = resolveOrbState({
        phase: s.phase,
        effort: s.effort ?? 'normal',
        tools: s.tools,
        wakeAt: wakeAt.current,
        doneAt: s.doneAt,
        errorAt: s.errorAt,
        now: t,
      });
      if (next !== state) {
        state = next;
        since = t;
      }
      const dt = lastT ? (t - lastT) / 1000 : 0;
      lastT = t;
      const speed = reduce.matches ? 0.3 : 1;
      motionT += Math.min(0.1, dt) * speed;
      const p = params.step(state, dt);
      if (reduce.matches) p[PARAM_INDEX.glitch] = 0;
      // No audio here, so a synthetic voice level drives the ripples while text streams
      const amp =
        s.phase === 'speaking'
          ? 0.35 + 0.25 * Math.sin(t / 90) * Math.sin(t / 233)
          : 0;
      orb.render({
        t: motionT,
        dt: dt * speed,
        params: p,
        stateAge: (t - since) / 1000,
        amp,
        listen: 0,
        sinceWake: (t - wakeAt.current) / 1000,
        sinceDone: (t - s.doneAt) / 1000,
        accent,
      });
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      orb.dispose();
    };
  }, [accent]);

  return (
    <div className={cn('relative aspect-square', className)}>
      {fallback ? (
        <div
          className="absolute inset-[15%] animate-pulse rounded-full motion-reduce:animate-none"
          style={{
            background: `radial-gradient(circle, ${accent}cc 0%, ${accent}33 45%, transparent 70%)`,
          }}
        />
      ) : (
        <canvas
          ref={canvasRef}
          className="size-full"
          // A tap gives the orb its "wake" flash
          onPointerDown={() => {
            wakeAt.current = performance.now();
          }}
        />
      )}
    </div>
  );
}
