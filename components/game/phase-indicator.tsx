'use client';

import { motion } from 'framer-motion';
import type { GamePhase } from '@/lib/game-types';
import { Moon, ShieldPlus, Vote, Trophy, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PhaseIndicatorProps {
  phase: GamePhase;
  round: number;
}

const phaseConfig: Record<string, { label: string; icon: typeof Moon; bgClass: string; textClass: string }> = {
  lobby: { label: 'Lobby', icon: Users, bgClass: 'bg-secondary', textClass: 'text-secondary-foreground' },
  night_mafia: { label: 'Mafia Turn', icon: Moon, bgClass: 'bg-night', textClass: 'text-blue-300' },
  night_doctor: { label: 'Doctor Turn', icon: ShieldPlus, bgClass: 'bg-emerald-500/15', textClass: 'text-emerald-300' },
  voting: { label: 'Voting', icon: Vote, bgClass: 'bg-primary/20', textClass: 'text-primary' },
  results: { label: 'Results', icon: Vote, bgClass: 'bg-primary/20', textClass: 'text-primary' },
  discussion: { label: 'Discussion', icon: Users, bgClass: 'bg-secondary', textClass: 'text-secondary-foreground' },
  game_over: { label: 'Game Over', icon: Trophy, bgClass: 'bg-primary', textClass: 'text-primary-foreground' },
  night: { label: 'Night', icon: Moon, bgClass: 'bg-night', textClass: 'text-blue-300' },
  day: { label: 'Day', icon: Users, bgClass: 'bg-secondary', textClass: 'text-secondary-foreground' },
  gameOver: { label: 'Game Over', icon: Trophy, bgClass: 'bg-primary', textClass: 'text-primary-foreground' },
  setup: { label: 'Setup', icon: Users, bgClass: 'bg-secondary', textClass: 'text-secondary-foreground' },
  doppelganger: { label: 'Doppelganger', icon: Users, bgClass: 'bg-secondary', textClass: 'text-secondary-foreground' },
  roleReveal: { label: 'Role Reveal', icon: Users, bgClass: 'bg-secondary', textClass: 'text-secondary-foreground' },
};

export function PhaseIndicator({ phase, round }: PhaseIndicatorProps) {
  const config = phaseConfig[phase] ?? phaseConfig.lobby;
  const Icon = config.icon;

  return (
    <motion.div key={phase} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={cn('flex items-center gap-3 px-6 py-3 rounded-full', config.bgClass)}>
      <Icon className={cn('w-6 h-6', config.textClass)} />
      <div className="flex flex-col">
        <span className={cn('font-bold text-lg', config.textClass)}>{config.label}</span>
        {round > 0 && <span className="text-xs text-muted-foreground">Round {round}</span>}
      </div>
    </motion.div>
  );
}
