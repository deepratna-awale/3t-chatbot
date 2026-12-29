'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export function SuggestedActions() {
  return (
    <motion.div
      data-testid="suggested-actions"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="flex justify-center"
    >
      <Link
        href="/about"
        className="group flex items-center gap-3 rounded-full border bg-card py-2 pl-2 pr-5 shadow-sm transition-colors hover:border-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Image
          src="/images/me.jpg"
          alt=""
          width={36}
          height={36}
          className="size-9 rounded-full object-cover"
        />
        <span className="text-sm font-medium">Talk to Deep</span>
        <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
      </Link>
    </motion.div>
  );
}
