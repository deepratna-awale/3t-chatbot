'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { SelectItem } from './types';

export interface TimelineItem {
  id?: string;
  date: string;
  endDate?: string | null;
  title: string;
  subtitle?: string;
  detail?: string;
  kind?: 'role' | 'education' | 'certification' | 'publication' | 'event';
  itemId?: string;
  /** Shown when the entry is opened in place */
  highlights?: string[];
  skills?: string[];
}

const KIND_DOT: Record<NonNullable<TimelineItem['kind']>, string> = {
  role: 'bg-emerald-500',
  education: 'bg-amber-500',
  certification: 'bg-sky-500',
  publication: 'bg-violet-500',
  event: 'bg-blue-500',
};

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatDate(date: string) {
  const [year, month] = date.split('-');
  return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
}

function formatRange(item: TimelineItem) {
  if (item.endDate === undefined) return formatDate(item.date);
  if (item.endDate === null) return `${formatDate(item.date)} to now`;
  if (item.endDate === item.date) return formatDate(item.date);
  return `${formatDate(item.date)} to ${formatDate(item.endDate)}`;
}

export function TimelineView({
  title,
  items,
  highlight = [],
  onSelect,
}: {
  title?: string;
  items: TimelineItem[];
  highlight?: string[];
  onSelect?: SelectItem;
}) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section aria-label={title ?? 'Timeline'} className="w-full">
      {title && (
        <h3 className="mb-3 flex flex-wrap items-baseline justify-between gap-2 text-sm font-medium text-muted-foreground">
          {title}
          {items.some((i) => i.highlights?.length) && (
            <span className="text-xs font-normal">
              Open an entry to see what I did
            </span>
          )}
        </h3>
      )}
      <ol className="relative ml-2 border-l border-border">
        {items.map((item, index) => {
          const target = item.itemId ?? item.id;
          const dimmed =
            highlight.length > 0 && !(target && highlight.includes(target));
          const content = (
            <>
              <span
                className={cn(
                  'absolute -left-[5px] top-1.5 size-2.5 rounded-full ring-4 ring-background',
                  KIND_DOT[item.kind ?? 'event'],
                )}
                aria-hidden="true"
              />
              <span className="block text-xs text-muted-foreground">
                {formatRange(item)}
              </span>
              <span className="block font-medium text-foreground">
                {item.title}
              </span>
              {item.subtitle && (
                <span className="block text-sm text-muted-foreground">
                  {item.subtitle}
                </span>
              )}
              {item.detail && (
                <span className="mt-1 block text-sm text-foreground/80">
                  {item.detail}
                </span>
              )}
            </>
          );
          return (
            <li
              key={`${item.date}-${item.title}-${index}`}
              className={cn(
                'relative pb-5 pl-5 last:pb-0 transition-opacity',
                dimmed && 'opacity-40',
              )}
            >
              {item.highlights?.length ? (
                <>
                  <button
                    type="button"
                    aria-expanded={open === index}
                    onClick={() => setOpen(open === index ? null : index)}
                    className="group -mx-2 w-full rounded-md px-2 py-1 text-left outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {content}
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary">
                      {open === index ? 'Hide details' : 'Show details'}
                      <ChevronDown
                        className={cn(
                          'size-3.5 transition-transform',
                          open === index && 'rotate-180',
                        )}
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {open === index && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm text-foreground/85">
                          {item.highlights.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                        {item.skills?.length ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {item.skills.map((sk) => (
                              <span
                                key={sk}
                                className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        ) : null}
                        {target && onSelect && (
                          <button
                            type="button"
                            onClick={() => onSelect(target)}
                            className="mt-2 text-xs font-medium text-primary hover:underline"
                          >
                            See how it connects to my projects →
                          </button>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : target && onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(target)}
                  className="w-full rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring hover:bg-muted/40 -mx-2 px-2 py-1"
                >
                  {content}
                </button>
              ) : (
                <div className="py-1">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
