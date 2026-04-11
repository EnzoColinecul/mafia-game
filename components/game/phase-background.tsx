'use client';

import { cn } from '@/lib/utils';

const STAR_POSITIONS = Array.from({ length: 50 }, () => ({
  left: `${Math.random() * 100}%`,
  top: `${Math.random() * 50}%`,
}));

interface PhaseBackgroundProps {
  phase: 'night' | 'day';
}

export function PhaseBackground({ phase }: PhaseBackgroundProps) {
  return (
    <div
      className={cn(
        'fixed inset-0 -z-10 bg-gradient-to-b via-background to-background',
        phase === 'night' ? 'from-night' : 'from-day',
      )}
    >
      {phase === 'night' && (
        <div className="absolute inset-0 opacity-30">
          {STAR_POSITIONS.map((position, i) => (
            <div
              key={i}
              className="absolute h-1 w-1 animate-pulse rounded-full bg-white"
              style={position}
            />
          ))}
        </div>
      )}
    </div>
  );
}
