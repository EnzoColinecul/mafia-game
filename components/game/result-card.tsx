'use client';

import { type ReactNode } from 'react';
import { motion, type TargetAndTransition } from 'framer-motion';
import { cn } from '@/lib/utils';

const variants = {
  success: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
  danger: 'bg-red-500/10 border-red-500/30 text-red-400',
  info: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
  neutral: 'bg-card/50 border-border text-foreground',
} as const;

interface ResultCardProps {
  icon: ReactNode;
  heading: string;
  description: string;
  variant?: keyof typeof variants;
  className?: string;
  iconAnimation?: TargetAndTransition;
}

export function ResultCard({
  icon,
  heading,
  description,
  variant = 'neutral',
  className,
  iconAnimation,
}: ResultCardProps) {
  return (
    <div className={cn('rounded-2xl border p-6 text-center', variants[variant], className)}>
      <motion.div
        animate={iconAnimation}
        transition={iconAnimation ? { repeat: 3, duration: 0.5 } : undefined}
        className="mb-4 flex justify-center"
      >
        {icon}
      </motion.div>
      <h3 className="mb-2 text-xl font-bold">{heading}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
