'use client';

import { motion } from 'framer-motion';
import { GamePhase } from '@/lib/game-types';
import { Moon, Sun, Vote, Trophy, Users, Skull, Link2, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PhaseIndicatorProps {
  phase: GamePhase;
  round: number;
}

const phaseConfig: Record<
  GamePhase,
  { label: string; icon: typeof Moon; bgClass: string; textClass: string }
> = {
  lobby: {
    label: 'Lobby',
    icon: Users,
    bgClass: 'bg-secondary',
    textClass: 'text-secondary-foreground',
  },
  setup: {
    label: 'Setup',
    icon: Users,
    bgClass: 'bg-secondary',
    textClass: 'text-secondary-foreground',
  },
  doppelganger: {
    label: 'Doppelganger',
    icon: Link2,
    bgClass: 'bg-purple-500/20',
    textClass: 'text-purple-400',
  },
  roleReveal: {
    label: 'Role Reveal',
    icon: Eye,
    bgClass: 'bg-secondary',
    textClass: 'text-secondary-foreground',
  },
  night: {
    label: 'Night',
    icon: Moon,
    bgClass: 'bg-night',
    textClass: 'text-blue-300',
  },
  day: {
    label: 'Day',
    icon: Sun,
    bgClass: 'bg-day',
    textClass: 'text-amber-200',
  },
  voting: {
    label: 'Voting',
    icon: Vote,
    bgClass: 'bg-primary/20',
    textClass: 'text-primary',
  },
  results: {
    label: 'Results',
    icon: Skull,
    bgClass: 'bg-destructive/20',
    textClass: 'text-destructive',
  },
  gameOver: {
    label: 'Game Over',
    icon: Trophy,
    bgClass: 'bg-primary',
    textClass: 'text-primary-foreground',
  },
};

export function PhaseIndicator({ phase, round }: PhaseIndicatorProps) {
  const config = phaseConfig[phase];
  const Icon = config.icon;

  return (
    <motion.div
      key={phase}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        'flex items-center gap-3 px-6 py-3 rounded-full',
        config.bgClass
      )}
    >
      <motion.div
        animate={phase === 'night' ? { rotate: [0, 10, -10, 0] } : {}}
        transition={{ repeat: Infinity, duration: 3 }}
      >
        <Icon className={cn('w-6 h-6', config.textClass)} />
      </motion.div>
      <div className="flex flex-col">
        <span className={cn('font-bold text-lg', config.textClass)}>
          {config.label}
        </span>
        {round > 0 && (
          <span className="text-xs text-muted-foreground">Round {round}</span>
        )}
      </div>
    </motion.div>
  );
}
