'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import type { GraphEdge, GraphNode } from '@/lib/portfolio/graph';
import type { SelectItem } from './types';

const WIDTH = 1000;

const HEIGHT = 600;

const KIND_STYLE: Record<
  GraphNode['kind'],
  { r: number; fill: string; label: string }
> = {
  project: { r: 11, fill: 'fill-blue-500', label: 'Project' },
  role: { r: 13, fill: 'fill-emerald-500', label: 'Role' },
  education: { r: 12, fill: 'fill-amber-500', label: 'Education' },
  skill: { r: 7, fill: 'fill-zinc-400 dark:fill-zinc-500', label: 'Skill' },
};

/** Programming languages get their own colour among the skills */
const LANGUAGE_FILL = 'fill-pink-500 dark:fill-pink-400';
const isLanguage = (n: GraphNode) =>
  n.kind === 'skill' && n.group === 'Languages';

/** A small, deterministic force layout: repulsion between nodes, springs on edges */
function layout(
  nodes: GraphNode[],
  edges: GraphEdge[],
  focusId: string | null,
) {
  const pos = new Map<
    string,
    { x: number; y: number; vx: number; vy: number }
  >();
  nodes.forEach((n, i) => {
    const angle = (i / nodes.length) * Math.PI * 2;
    const ring = n.kind === 'skill' ? 220 : 120;
    pos.set(n.id, {
      x: WIDTH / 2 + Math.cos(angle) * ring,
      y: HEIGHT / 2 + Math.sin(angle) * ring * 0.7,
      vx: 0,
      vy: 0,
    });
  });
  const ids = nodes.map((n) => n.id);
  const at = (id: string) => pos.get(id) ?? { x: 0, y: 0, vx: 0, vy: 0 };
  for (let step = 0; step < 260; step++) {
    const cooling = 1 - step / 260;
    for (let i = 0; i < ids.length; i++) {
      const a = at(ids[i]);
      for (let j = i + 1; j < ids.length; j++) {
        const b = at(ids[j]);
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = Math.max(dx * dx + dy * dy, 30);
        const force = 6000 / d2;
        const d = Math.sqrt(d2);
        a.vx += (dx / d) * force;
        a.vy += (dy / d) * force;
        b.vx -= (dx / d) * force;
        b.vy -= (dy / d) * force;
      }
    }
    for (const e of edges) {
      const a = pos.get(e.source);
      const b = pos.get(e.target);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const force = (d - 120) * 0.02;
      a.vx += (dx / d) * force;
      a.vy += (dy / d) * force;
      b.vx -= (dx / d) * force;
      b.vy -= (dy / d) * force;
    }
    for (const id of ids) {
      const p = at(id);
      p.vx += (WIDTH / 2 - p.x) * 0.004;
      p.vy += (HEIGHT / 2 - p.y) * 0.006;
      if (id === focusId) {
        p.x = WIDTH / 2;
        p.y = HEIGHT / 2;
        p.vx = 0;
        p.vy = 0;
        continue;
      }
      p.x += p.vx * cooling * 0.5;
      p.y += p.vy * cooling * 0.5;
      p.vx *= 0.6;
      p.vy *= 0.6;
      p.x = Math.min(WIDTH - 60, Math.max(60, p.x));
      p.y = Math.min(HEIGHT - 30, Math.max(30, p.y));
    }
  }
  // Stretch the finished layout to fill the canvas
  const all = [...pos.values()];
  if (all.length > 1) {
    const minX = Math.min(...all.map((p) => p.x));
    const maxX = Math.max(...all.map((p) => p.x));
    const minY = Math.min(...all.map((p) => p.y));
    const maxY = Math.max(...all.map((p) => p.y));
    const sx = (WIDTH - 140) / Math.max(maxX - minX, 1);
    const sy = (HEIGHT - 70) / Math.max(maxY - minY, 1);
    const k = Math.min(sx, sy, 2);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    for (const p of all) {
      p.x = WIDTH / 2 + (p.x - cx) * k;
      p.y = HEIGHT / 2 + (p.y - cy) * k;
    }
  }
  // Round so server and browser floating-point results render identically
  for (const p of pos.values()) {
    p.x = Math.round(p.x * 10) / 10;
    p.y = Math.round(p.y * 10) / 10;
  }
  return pos;
}

export function NodeGraph({
  nodes,
  edges,
  focusId = null,
  highlight = [],
  onSelect,
  className,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  focusId?: string | null;
  highlight?: string[];
  onSelect?: SelectItem;
  className?: string;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const positions = useMemo(
    () => layout(nodes, edges, focusId),
    [nodes, edges, focusId],
  );

  const svgRef = useRef<SVGSVGElement>(null);
  const nodeEls = useRef(new Map<string, SVGGElement>());
  const edgeEls = useRef(new Map<string, SVGLineElement>());
  const dragged = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  // When the live physics runs it handles clicks itself (see onUp)
  const simActive = useRef(false);
  // The graph holds still while a node is hovered, focused or just tapped, so labels are readable
  const frozen = useRef(false);
  const tapHold = useRef(0);
  useEffect(() => {
    frozen.current = hovered !== null;
  }, [hovered]);

  // Live physics, like Obsidian's graph view: nodes drift, settle, and can be dragged
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sim = new Map(
      [...positions].map(([id, p]) => [
        id,
        { x: p.x, y: p.y, vx: 0, vy: 0, seed: Math.random() * 1000 },
      ]),
    );
    const ids = [...sim.keys()];
    const pinned = new Set<string>();
    if (focusId && sim.has(focusId)) pinned.add(focusId);
    let alpha = 0.6;
    let raf = 0;
    let visible = true;
    let drag: {
      id: string;
      pointer: number;
      startX: number;
      startY: number;
      offX: number;
      offY: number;
    } | null = null;

    const toSvg = (event: PointerEvent) => {
      const m = svg.getScreenCTM();
      if (!m) return { x: 0, y: 0 };
      const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(
        m.inverse(),
      );
      return { x: pt.x, y: pt.y };
    };

    const step = (time: number) => {
      raf = requestAnimationFrame(step);
      if (!visible) return;
      if (!drag && (frozen.current || performance.now() < tapHold.current)) {
        // freeze in place; drop momentum so motion eases back in afterwards
        for (const p of sim.values()) {
          p.vx = 0;
          p.vy = 0;
        }
        return;
      }
      alpha = Math.max(0.03, alpha * 0.985);
      for (let i = 0; i < ids.length; i++) {
        const a = sim.get(ids[i]);
        if (!a) continue;
        for (let j = i + 1; j < ids.length; j++) {
          const b = sim.get(ids[j]);
          if (!b) continue;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = Math.max(dx * dx + dy * dy, 40);
          const d = Math.sqrt(d2);
          const f = (3400 / d2) * alpha;
          a.vx += (dx / d) * f;
          a.vy += (dy / d) * f;
          b.vx -= (dx / d) * f;
          b.vy -= (dy / d) * f;
        }
      }
      for (const e of edges) {
        const a = sim.get(e.source);
        const b = sim.get(e.target);
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = (d - 120) * 0.012 * alpha;
        a.vx += (dx / d) * f;
        a.vy += (dy / d) * f;
        b.vx -= (dx / d) * f;
        b.vy -= (dy / d) * f;
      }
      const t = time / 1000;
      for (const id of ids) {
        const p = sim.get(id);
        if (!p) continue;
        if (pinned.has(id)) {
          p.vx = 0;
          p.vy = 0;
          continue;
        }
        // gentle pull to the centre and a slow idle sway
        p.vx += (WIDTH / 2 - p.x) * 0.0012 * alpha * 4;
        p.vy += (HEIGHT / 2 - p.y) * 0.0018 * alpha * 4;
        p.vx += Math.sin(t * 0.5 + p.seed) * 0.012;
        p.vy += Math.cos(t * 0.4 + p.seed * 1.3) * 0.012;
        p.vx *= 0.82;
        p.vy *= 0.82;
        p.x = Math.min(WIDTH - 40, Math.max(40, p.x + p.vx));
        p.y = Math.min(HEIGHT - 24, Math.max(24, p.y + p.vy));
      }
      for (const [id, el] of nodeEls.current) {
        const p = sim.get(id);
        if (p) el.setAttribute('transform', `translate(${p.x} ${p.y})`);
      }
      for (const [key, el] of edgeEls.current) {
        const [s, tId] = key.split('|');
        const a = sim.get(s);
        const b = sim.get(tId);
        if (!a || !b) continue;
        el.setAttribute('x1', String(a.x));
        el.setAttribute('y1', String(a.y));
        el.setAttribute('x2', String(b.x));
        el.setAttribute('y2', String(b.y));
      }
    };

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse')
        tapHold.current = performance.now() + 4000;
      const target = (event.target as Element).closest('[data-node]');
      const id = target?.getAttribute('data-node');
      if (!id || !sim.has(id)) return;
      const p = sim.get(id);
      const at = toSvg(event);
      drag = {
        id,
        pointer: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        offX: (p?.x ?? at.x) - at.x,
        offY: (p?.y ?? at.y) - at.y,
      };
      dragged.current = false;
      pinned.add(id);
      svg.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointer) return;
      const p = sim.get(drag.id);
      if (!p) return;
      // A press only becomes a drag once the pointer has really moved
      if (
        !dragged.current &&
        Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6
      )
        return;
      dragged.current = true;
      const { x, y } = toSvg(event);
      p.x = x + drag.offX;
      p.y = y + drag.offY;
      alpha = Math.max(alpha, 0.4);
    };
    const onUp = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointer) return;
      const { id } = drag;
      if (id !== focusId) pinned.delete(id);
      drag = null;
      // Pointer capture sends the click to the svg, so a press without a drag opens the node here
      if (event.type === 'pointerup' && !dragged.current)
        onSelectRef.current?.(id);
      dragged.current = false;
    };
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(svg);
    raf = requestAnimationFrame(step);
    simActive.current = true;
    return () => {
      simActive.current = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      svg.removeEventListener('pointerdown', onDown);
      svg.removeEventListener('pointermove', onMove);
      svg.removeEventListener('pointerup', onUp);
      svg.removeEventListener('pointercancel', onUp);
    };
  }, [positions, edges, focusId]);

  const active = hovered ?? focusId;
  const neighbours = useMemo(() => {
    if (!active) return null;
    const set = new Set([active]);
    for (const e of edges) {
      if (e.source === active) set.add(e.target);
      if (e.target === active) set.add(e.source);
    }
    return set;
  }, [active, edges]);
  const lit = (id: string) =>
    neighbours
      ? neighbours.has(id)
      : highlight.length
        ? highlight.includes(id)
        : true;

  if (!nodes.length) return null;

  return (
    <figure className={cn('w-full', className)}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-auto touch-pan-y select-none"
        role="img"
        aria-label={`Graph of ${nodes.length} connected skills, projects and roles`}
      >
        <g>
          {edges.map((e) => {
            const a = positions.get(e.source);
            const b = positions.get(e.target);
            if (!a || !b) return null;
            const on = lit(e.source) && lit(e.target);
            return (
              <line
                key={`${e.source}-${e.target}`}
                ref={(el) => {
                  const key = `${e.source}|${e.target}`;
                  if (el) edgeEls.current.set(key, el);
                  else edgeEls.current.delete(key);
                }}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={cn(
                  'stroke-border transition-opacity',
                  on ? 'opacity-100' : 'opacity-20',
                )}
                strokeWidth={on && neighbours ? 1.6 : 1}
              />
            );
          })}
        </g>
        <g>
          {nodes.map((n) => {
            const p = positions.get(n.id);
            if (!p) return null;
            const style = KIND_STYLE[n.kind];
            const on = lit(n.id);
            return (
              <g
                key={n.id}
                ref={(el) => {
                  if (el) nodeEls.current.set(n.id, el);
                  else nodeEls.current.delete(n.id);
                }}
                data-node={n.id}
                transform={`translate(${p.x} ${p.y})`}
                className={cn(
                  'cursor-grab transition-opacity outline-none active:cursor-grabbing',
                  on ? 'opacity-100' : 'opacity-25',
                )}
                onMouseEnter={() => setHovered(n.id)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(n.id)}
                onBlur={() => setHovered(null)}
                onClick={() => {
                  if (!simActive.current) onSelect?.(n.id);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect?.(n.id);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`${style.label}: ${n.label}`}
              >
                <circle
                  r={n.id === focusId ? style.r + 4 : style.r}
                  className={cn(
                    isLanguage(n) ? LANGUAGE_FILL : style.fill,
                    'stroke-background',
                  )}
                  strokeWidth={2}
                />
                <text
                  y={style.r + 13}
                  textAnchor="middle"
                  className={cn(
                    'fill-foreground',
                    n.kind === 'skill'
                      ? 'text-[11px]'
                      : 'text-[12px] font-medium',
                  )}
                >
                  {n.label.length > 26 ? `${n.label.slice(0, 25)}…` : n.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {(Object.keys(KIND_STYLE) as GraphNode['kind'][]).map((kind) => (
          <span key={kind} className="flex items-center gap-1.5">
            <svg width="10" height="10" aria-hidden="true">
              <circle cx="5" cy="5" r="5" className={KIND_STYLE[kind].fill} />
            </svg>
            {KIND_STYLE[kind].label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <svg width="10" height="10" aria-hidden="true">
            <circle cx="5" cy="5" r="5" className={LANGUAGE_FILL} />
          </svg>
          Language
        </span>
        <span>
          Hover or tap to pause and trace connections, drag to move, click to
          open
        </span>
      </figcaption>
    </figure>
  );
}
