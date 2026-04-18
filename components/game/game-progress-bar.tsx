'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface GameProgressBarProps {
  value: number;
  max: number;
  label?: string;
  className?: string;
}

export function GameProgressBar({ value, max, label, className }: GameProgressBarProps) {
  const pct = max > 0 ? (value / max) * 100 : 0;

  return (
    <div className={className}>
      {label && <p className="mb-2 text-sm text-muted-foreground">{label}</p>}
      <div className="h-2 overflow-hidden rounded-full border border-white/5 bg-white/5">
        <motion.div
          className="h-full bg-primary shadow-[0_0_15px_rgba(59,130,246,0.5)]"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
    </div>
  );
}
