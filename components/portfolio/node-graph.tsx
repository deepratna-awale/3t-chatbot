'use client';

import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import type { GraphEdge, GraphNode } from '@/lib/portfolio/graph';
import type { SelectItem } from './types';

const WIDTH = 800;
const HEIGHT = 520;

const KIND_STYLE: Record<
  GraphNode['kind'],
  { r: number; fill: string; label: string }
> = {
  project: { r: 11, fill: 'fill-blue-500', label: 'Project' },
  role: { r: 13, fill: 'fill-emerald-500', label: 'Role' },
  education: { r: 12, fill: 'fill-amber-500', label: 'Education' },
  skill: { r: 7, fill: 'fill-zinc-400 dark:fill-zinc-500', label: 'Skill' },
};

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
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-auto select-none"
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
                transform={`translate(${p.x} ${p.y})`}
                className={cn(
                  'cursor-pointer transition-opacity outline-none',
                  on ? 'opacity-100' : 'opacity-25',
                )}
                onMouseEnter={() => setHovered(n.id)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(n.id)}
                onBlur={() => setHovered(null)}
                onClick={() => onSelect?.(n.id)}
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
                  className={cn(style.fill, 'stroke-background')}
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
        <span>Hover to trace connections, click to open</span>
      </figcaption>
    </figure>
  );
}
