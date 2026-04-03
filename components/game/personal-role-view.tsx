'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Player, ROLE_INFO, getEffectiveRole } from '@/lib/game-types';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, Link2, ArrowRight, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PersonalRoleViewProps {
  player: Player;
  linkedPlayer?: Player;
  showInheritanceNotification?: boolean;
  onDismissInheritance?: () => void;
}

export function PersonalRoleView({
  player,
  linkedPlayer,
  showInheritanceNotification,
  onDismissInheritance,
}: PersonalRoleViewProps) {
  const [showRole, setShowRole] = useState(false);
  const effectiveRole = getEffectiveRole(player);
  const roleInfo = ROLE_INFO[effectiveRole];
  const originalRoleInfo = ROLE_INFO[player.originalRole];

  const roleColors: Record<string, string> = {
    mafia: 'bg-red-500/20 border-red-500/50 text-red-400',
    doctor: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400',
    detective: 'bg-blue-500/20 border-blue-500/50 text-blue-400',
    villager: 'bg-amber-500/20 border-amber-500/50 text-amber-400',
    doppelganger: 'bg-purple-500/20 border-purple-500/50 text-purple-400',
  };

  return (
    <div className="relative">
      {/* Inheritance notification overlay */}
      <AnimatePresence>
        {showInheritanceNotification && player.inheritedRole && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="w-full max-w-md bg-gradient-to-br from-purple-900/80 to-purple-950/90 border-2 border-purple-500 rounded-2xl p-8 text-center"
            >
              {/* Sparkle effect */}
              <div className="relative mb-4">
                {[...Array(8)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute left-1/2 top-1/2"
                    style={{
                      x: `${30 * Math.cos((i * Math.PI * 2) / 8)}px`,
                      y: `${30 * Math.sin((i * Math.PI * 2) / 8)}px`,
                    }}
                    animate={{
                      scale: [0, 1, 0],
                      opacity: [0, 1, 0],
                    }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.5,
                      delay: i * 0.15,
                    }}
                  >
                    <Sparkles className="w-4 h-4 text-purple-400" />
                  </motion.div>
                ))}
                <div className="flex items-center justify-center gap-4">
                  <span className="text-5xl">{originalRoleInfo.icon}</span>
                  <ArrowRight className="w-8 h-8 text-foreground/50" />
                  <span className="text-5xl">{roleInfo.icon}</span>
                </div>
              </div>

              <h2 className="text-2xl font-bold text-foreground mb-2">
                Role Inherited!
              </h2>
              <p className="text-foreground/80 mb-4">
                <span className="font-semibold">{linkedPlayer?.name}</span> has died.
                You now inherit their role!
              </p>
              <div className="bg-black/30 rounded-lg p-4 mb-6">
                <h3 className="text-xl font-bold text-foreground mb-1">
                  You are now: {roleInfo.name}
                </h3>
                <p className="text-sm text-foreground/70">{roleInfo.description}</p>
              </div>
              <Button onClick={onDismissInheritance} size="lg">
                I Understand
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Role card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          'p-4 rounded-xl border-2 transition-all',
          roleColors[effectiveRole]
        )}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Your Role</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowRole(!showRole)}
            className="gap-2"
          >
            {showRole ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showRole ? 'Hide' : 'Show'}
          </Button>
        </div>

        <AnimatePresence mode="wait">
          {showRole ? (
            <motion.div
              key="revealed"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="space-y-3"
            >
              <div className="flex items-center gap-3">
                <span className="text-4xl">{roleInfo.icon}</span>
                <div>
                  <h4 className="text-lg font-bold">{roleInfo.name}</h4>
                  {player.originalRole === 'doppelganger' && player.inheritedRole && (
                    <p className="text-xs text-purple-400">
                      Inherited from Doppelganger
                    </p>
                  )}
                </div>
              </div>
              <p className="text-sm text-foreground/70">{roleInfo.description}</p>
              
              {/* Doppelganger link info */}
              {player.originalRole === 'doppelganger' && linkedPlayer && !player.inheritedRole && (
                <div className="flex items-center gap-2 p-2 bg-purple-500/20 rounded-lg text-sm">
                  <Link2 className="w-4 h-4 text-purple-400" />
                  <span>Linked to: <strong>{linkedPlayer.name}</strong></span>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-4 text-muted-foreground"
            >
              <EyeOff className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Tap Show to view your role</p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
