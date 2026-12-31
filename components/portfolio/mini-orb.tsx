'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { AgentOrb } from './agent-orb';
import type { HudPhase } from './orb/orb-states';

/** A small Jarvis orb for avatars and links: idle, thinking or speaking */
export function MiniOrb({
  phase = 'idle',
  className,
}: {
  phase?: HudPhase;
  className?: string;
}) {
  const signal = useMemo(
    () => ({
      phase,
      tools: 0,
      doneAt: Number.NEGATIVE_INFINITY,
      errorAt: Number.NEGATIVE_INFINITY,
    }),
    [phase],
  );
  return (
    <span
      className={cn(
        'relative block shrink-0 overflow-hidden rounded-full bg-[#020611]',
        className,
      )}
      aria-hidden="true"
    >
      <AgentOrb signal={signal} className="absolute inset-0" />
    </span>
  );
}
