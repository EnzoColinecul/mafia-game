'use client';

import { motion } from 'framer-motion';
import { Player, ROLE_INFO, ROLE_THEME, Role } from '@/lib/game-types';
import { Button } from '@/components/ui/button';
import { ArrowRight, Sparkles } from 'lucide-react';
import { ModalOverlay } from './modal-overlay';
import { cn } from '@/lib/utils';

interface RoleInheritanceModalProps {
  doppelganger: Player;
  deadPlayer: Player;
  inheritedRole: Role;
  onClose: () => void;
}

export function RoleInheritanceModal({
  doppelganger,
  deadPlayer,
  inheritedRole,
  onClose,
}: RoleInheritanceModalProps) {
  const roleInfo = ROLE_INFO[inheritedRole];

  return (
    <ModalOverlay onClose={onClose}>
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        className="w-full max-w-md"
      >
        {/* Sparkle effect */}
        <div className="relative">
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute"
              style={{
                left: `${50 + 40 * Math.cos((i * Math.PI * 2) / 12)}%`,
                top: `${50 + 40 * Math.sin((i * Math.PI * 2) / 12)}%`,
              }}
              animate={{
                scale: [0, 1, 0],
                opacity: [0, 1, 0],
              }}
              transition={{
                repeat: Infinity,
                duration: 2,
                delay: i * 0.15,
              }}
            >
              <Sparkles className="w-4 h-4 text-purple-400" />
            </motion.div>
          ))}
        </div>

        <div
          className={cn(
            'bg-gradient-to-br rounded-2xl border-2 p-8 text-center',
            ROLE_THEME[inheritedRole].gradient
          )}
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', delay: 0.2 }}
            className="mb-4"
          >
            <span className="text-6xl">{ROLE_INFO.doppelganger.icon}</span>
            <motion.div
              animate={{ x: [0, 10, 0] }}
              transition={{ repeat: 3, duration: 0.5 }}
              className="inline-block mx-4"
            >
              <ArrowRight className="w-8 h-8 text-foreground/50" />
            </motion.div>
            <span className="text-6xl">{roleInfo.icon}</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-2xl font-bold text-foreground mb-2"
          >
            Role Inherited!
          </motion.h2>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="space-y-4"
          >
            <p className="text-foreground/80">
              <span className="font-semibold">{deadPlayer.name}</span> has died.
              As the Doppelganger, you now inherit their role!
            </p>

            <div className="bg-black/30 rounded-lg p-4">
              <h3 className="text-xl font-bold text-foreground mb-1">
                You are now: {roleInfo.name}
              </h3>
              <p className="text-sm text-foreground/70">{roleInfo.description}</p>
            </div>

            <p className="text-sm text-foreground/60">
              Your win condition is now that of the {roleInfo.name}.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            <Button
              onClick={onClose}
              size="lg"
              className="mt-6"
            >
              I Understand
            </Button>
          </motion.div>
        </div>
      </motion.div>
    </ModalOverlay>
  );
}
