import { ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export function SuggestedActions() {
  return (
    <div data-testid="suggested-actions">
      <Link
        href="/about"
        className="flex items-center gap-3 rounded-lg bg-secondary p-3 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Image
          src="/images/me.jpg"
          alt=""
          width={48}
          height={48}
          className="size-12 rounded-full object-cover"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold">Talk to Deep</span>
          <span className="truncate text-sm text-muted-foreground">
            Ask about my work and projects
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    </div>
  );
}
