'use client';

import type { AnswerPlan } from '@/lib/portfolio/planner';
import type { ChatMessage } from '@/lib/types';

interface Step {
  tool: string;
  input: string;
  result: string;
  ms?: number;
}

function summarize(tool: string, output: unknown): string {
  const o = output as Record<string, unknown> | undefined;
  if (!o) return 'running';
  if (Array.isArray(o.projects)) return `${o.projects.length} projects`;
  if (Array.isArray(o.entries)) return `${o.entries.length} entries`;
  if (Array.isArray(o.nodes))
    return `${o.nodes.length} nodes, ${(o.edges as unknown[])?.length ?? 0} edges`;
  if (Array.isArray(o.metrics)) return `${o.metrics.length} live sources`;
  if (Array.isArray(o.hits)) return `${o.hits.length} passages (${o.method})`;
  if (Array.isArray(o.cards)) return `${o.cards.length} cards`;
  if (Array.isArray(o.events)) return `${o.events.length} events`;
  if (typeof o.verdict === 'string') return o.verdict;
  if (tool === 'loadSkill') return o.found ? 'loaded' : 'not found';
  if (Array.isArray(o.connections))
    return `${o.connections.length} connections`;
  return 'done';
}

export function traceSteps(message: ChatMessage): Step[] {
  return message.parts.flatMap((part) => {
    if (!part.type.startsWith('tool-')) return [];
    const p = part as {
      type: string;
      input?: unknown;
      output?: unknown;
      state?: string;
    };
    const tool = p.type.slice(5);
    const out = p.output as { durationMs?: number } | undefined;
    return [
      {
        tool,
        input: p.input ? JSON.stringify(p.input).slice(0, 140) : '',
        result:
          p.state === 'output-error' ? 'error' : summarize(tool, p.output),
        ms: out?.durationMs,
      },
    ];
  });
}

export function sourcesUsed(message: ChatMessage): string[] {
  const ids = new Set<string>();
  for (const part of message.parts) {
    const out = (part as { output?: Record<string, unknown> }).output;
    if (!out) continue;
    for (const hit of (out.hits as Array<{ title: string }>) ?? [])
      ids.add(hit.title);
    for (const p of (out.projects as Array<{ id: string }>) ?? [])
      ids.add(p.id);
    for (const e of (out.entries as Array<{ id: string }>) ?? []) ids.add(e.id);
  }
  return [...ids];
}

export function planOf(message: ChatMessage) {
  const part = message.parts.find((p) => p.type === 'data-plan') as
    | { data: AnswerPlan }
    | undefined;
  return part?.data;
}

export function AgentTrace({ message }: { message: ChatMessage }) {
  const steps = traceSteps(message);
  const meta = message.metadata;
  const sources = sourcesUsed(message);
  const plan = planOf(message);
  return (
    <div className="rounded-2xl border border-border/60 bg-muted/30 p-4 font-mono text-xs">
      {plan && (
        <div className="mb-3 border-b border-border/60 pb-3">
          <div className="flex flex-wrap gap-x-3">
            <span className="w-5 text-muted-foreground">0</span>
            <span className="text-primary">planner</span>
            <span className="min-w-0 flex-1 text-foreground/80">
              {plan.intent}
            </span>
            <span className="text-muted-foreground">
              → {plan.view}
              {plan.secondary ? ` + ${plan.secondary}` : ''}
            </span>
            <span className="w-16 text-right text-muted-foreground">
              {plan.ms} ms
            </span>
          </div>
          <p className="mt-1 pl-8 text-muted-foreground">{plan.why}</p>
        </div>
      )}
      {steps.length === 0 && !plan ? (
        <p className="text-muted-foreground">
          No tools: answered from the prompt alone.
        </p>
      ) : (
        <ol className="flex flex-col gap-1.5">
          {steps.map((s, i) => (
            <li key={`${s.tool}-${i}`} className="flex flex-wrap gap-x-3">
              <span className="w-5 text-muted-foreground">{i + 1}</span>
              <span className="text-primary">{s.tool}</span>
              <span className="min-w-0 flex-1 truncate text-foreground/80">
                {s.input}
              </span>
              <span className="text-muted-foreground">→ {s.result}</span>
              {s.ms !== undefined && (
                <span className="w-16 text-right text-muted-foreground">
                  {s.ms} ms
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-border/60 pt-2 text-muted-foreground">
        {sources.length > 0 && (
          <span>sources: {sources.slice(0, 8).join(', ')}</span>
        )}
        {meta?.inputTokens !== undefined && (
          <span>
            tokens: {meta.inputTokens} in / {meta.outputTokens ?? 0} out
          </span>
        )}
        {meta?.durationMs !== undefined && (
          <span>total: {(meta.durationMs / 1000).toFixed(1)} s</span>
        )}
        {meta?.model && <span>model: {meta.model}</span>}
      </div>
    </div>
  );
}
