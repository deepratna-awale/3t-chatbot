'use client';

import { itemLabel } from '@/content/portfolio';
import type { FitOutput, SelectItem } from './types';

export function FitReport({
  report,
  onSelect,
}: { report: FitOutput; onSelect?: SelectItem }) {
  return (
    <section
      aria-label="Fit report"
      className="flex flex-col gap-5 rounded-3xl border border-border/60 bg-card/60 p-6"
    >
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="text-3xl font-bold text-primary">
          {report.verdict}
        </span>
        <span className="text-muted-foreground">
          {report.roleTitle} · {report.matches.length} of{' '}
          {report.requirementsCount} requirements backed by real work
        </span>
      </div>
      <p>{report.summary}</p>
      <div className="flex flex-col gap-2">
        <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Matches
        </h4>
        {report.matches.map((m) => (
          <div
            key={m.requirement}
            className="rounded-2xl border border-border/60 p-4"
          >
            <div className="font-medium">{m.requirement}</div>
            <div className="text-sm text-muted-foreground">{m.evidence}</div>
            {m.itemIds.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {m.itemIds.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelect?.(id)}
                    className="rounded-full border border-border/60 px-2.5 py-0.5 text-xs hover:border-primary hover:text-foreground"
                  >
                    {itemLabel(id)}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      {report.gaps.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Honest gaps
          </h4>
          {report.gaps.map((g) => (
            <div
              key={g.requirement}
              className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4"
            >
              <div className="font-medium text-amber-700 dark:text-amber-300">
                {g.requirement}
              </div>
              <div className="text-sm text-muted-foreground">{g.note}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
