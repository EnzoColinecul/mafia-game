'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Player, ROLE_INFO, getEffectiveRole } from '@/lib/game-types';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, Crown, Skull, Link2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HostViewProps {
  players: Player[];
  isHost: boolean;
  onClose: () => void;
}

export function HostView({ players, isHost, onClose }: HostViewProps) {
  const [showRoles, setShowRoles] = useState(false);

  if (!isHost) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-2xl bg-card rounded-2xl border border-border p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <h2 className="text-xl font-bold">Host View</h2>
          </div>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="mb-4">
          <Button
            variant="outline"
            onClick={() => setShowRoles(!showRoles)}
            className="gap-2"
          >
            {showRoles ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showRoles ? 'Hide Roles' : 'Show All Roles'}
          </Button>
          <p className="text-sm text-muted-foreground mt-2">
            As the host, you can see all player roles. Keep this secret!
          </p>
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto">
          {players.map((player) => {
            const effectiveRole = getEffectiveRole(player);
            const roleInfo = ROLE_INFO[effectiveRole];
            const linkedPlayer = players.find((p) => p.id === player.linkedPlayerId);
            
            return (
              <div
                key={player.id}
                className={cn(
                  'flex items-center justify-between p-4 rounded-lg border',
                  !player.isAlive && 'opacity-50',
                  player.isHost ? 'bg-amber-500/10 border-amber-500/30' : 'bg-muted/30 border-border'
                )}
              >
                <div className="flex items-center gap-3">
                  {!player.isAlive && <Skull className="w-4 h-4 text-red-400" />}
                  <span className={cn(!player.isAlive && 'line-through')}>
                    {player.name}
                  </span>
                  {player.isHost && <Crown className="w-4 h-4 text-amber-400" />}
                </div>
                
                <AnimatePresence>
                  {showRoles && (
                    <motion.div
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="flex items-center gap-3"
                    >
                      {player.originalRole === 'doppelganger' && (
                        <div className="flex items-center gap-1 text-sm text-purple-400">
                          <Link2 className="w-3 h-3" />
                          {linkedPlayer ? linkedPlayer.name : 'No target yet'}
                          {player.inheritedRole && (
                            <span className="text-xs">
                              {' -> '}{ROLE_INFO[player.inheritedRole].icon}
                            </span>
                          )}
                        </div>
                      )}
                      <div className={cn(
                        'flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium',
                        effectiveRole === 'mafia' && 'bg-red-500/20 text-red-400',
                        effectiveRole === 'doctor' && 'bg-emerald-500/20 text-emerald-400',
                        effectiveRole === 'detective' && 'bg-blue-500/20 text-blue-400',
                        effectiveRole === 'villager' && 'bg-amber-500/20 text-amber-400',
                        effectiveRole === 'doppelganger' && 'bg-purple-500/20 text-purple-400',
                      )}>
                        <span>{roleInfo.icon}</span>
                        <span>{roleInfo.name}</span>
                        {player.originalRole === 'doppelganger' && !player.inheritedRole && (
                          <span className="text-xs opacity-60">(Original)</span>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {showRoles && (
          <div className="mt-4 p-4 bg-muted/30 rounded-lg">
            <h3 className="font-semibold mb-2">Role Summary</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {(['mafia', 'doctor', 'detective', 'villager', 'doppelganger'] as const).map((role) => {
                const count = players.filter((p) => getEffectiveRole(p) === role && p.isAlive).length;
                const total = players.filter((p) => p.role === role || p.originalRole === role).length;
                if (total === 0) return null;
                return (
                  <div key={role} className="flex items-center gap-2">
                    <span>{ROLE_INFO[role].icon}</span>
                    <span>{ROLE_INFO[role].name}:</span>
                    <span className="text-muted-foreground">{count} alive / {total}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
