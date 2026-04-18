'use client';

import { motion } from 'framer-motion';
import { Role, ROLE_INFO, ROLE_THEME } from '@/lib/game-types';
import { cn } from '@/lib/utils';

interface RoleCardProps {
  role: Role;
  playerName: string;
  isRevealed?: boolean;
  onReveal?: () => void;
  linkedPlayerName?: string;
}

export function RoleCard({ role, playerName, isRevealed = false, onReveal, linkedPlayerName }: RoleCardProps) {
  const roleInfo = ROLE_INFO[role];

  const handleClick = () => {
    if (!isRevealed) {
      onReveal?.();
    }
  };

  return (
    <div className="perspective-1000">
      <motion.div
        className="relative w-64 h-96 cursor-pointer preserve-3d"
        onClick={handleClick}
        animate={{ rotateY: isRevealed ? 180 : 0 }}
        transition={{ duration: 0.6, type: 'spring', stiffness: 100 }}
      >
        {/* Card Back */}
        <div
          className={cn(
            'absolute inset-0 backface-hidden rounded-2xl border-2 border-border',
            'bg-gradient-to-br from-secondary to-muted',
            'flex flex-col items-center justify-center gap-4',
            'shadow-2xl shadow-black/50'
          )}
        >
          <div className="text-6xl opacity-30">🎴</div>
          <p className="text-lg font-medium text-muted-foreground">Tap to reveal</p>
          <p className="text-sm text-muted-foreground/70">{playerName}</p>
        </div>

        {/* Card Front */}
        <div
          className={cn(
            'absolute inset-0 backface-hidden rounded-2xl border-2',
            'bg-gradient-to-br flex flex-col items-center justify-center gap-4',
            'shadow-2xl shadow-black/50',
            ROLE_THEME[role].gradient,
            'rotate-y-180'
          )}
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={isRevealed ? { scale: 1 } : { scale: 0 }}
            transition={{ delay: 0.3, type: 'spring' }}
            className="text-7xl"
          >
            {roleInfo.icon}
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ delay: 0.4 }}
            className="text-2xl font-bold text-foreground"
          >
            {roleInfo.name}
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={isRevealed ? { opacity: 1 } : { opacity: 0 }}
            transition={{ delay: 0.5 }}
            className="text-sm text-center px-6 text-foreground/80"
          >
            {roleInfo.description}
          </motion.p>
          {role === 'doppelganger' && linkedPlayerName && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={isRevealed ? { opacity: 1 } : { opacity: 0 }}
              transition={{ delay: 0.55 }}
              className="text-xs text-center px-4 text-purple-300"
            >
              Linked to: {linkedPlayerName}
            </motion.p>
          )}
          <motion.p
            initial={{ opacity: 0 }}
            animate={isRevealed ? { opacity: 1 } : { opacity: 0 }}
            transition={{ delay: 0.6 }}
            className="text-xs text-foreground/60 mt-4"
          >
            {playerName}
          </motion.p>
        </div>
      </motion.div>
    </div>
  );
}
