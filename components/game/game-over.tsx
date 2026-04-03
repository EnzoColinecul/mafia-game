'use client';

import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Player, ROLE_INFO, getEffectiveRole } from '@/lib/game-types';
import { Button } from '@/components/ui/button';
import { Trophy, RotateCcw, Users, Link2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const Confetti = dynamic(() => import('react-confetti'), { ssr: false });

interface GameOverProps {
  winner: 'mafia' | 'villagers' | 'doppelganger';
  players: Player[];
  onPlayAgain: () => void;
}

export function GameOver({ winner, players, onPlayAgain }: GameOverProps) {
  const [viewport, setViewport] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateViewport = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    updateViewport();
    window.addEventListener('resize', updateViewport, { passive: true });
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  const winnerConfig = {
    mafia: {
      title: 'Mafia Wins!',
      subtitle: 'The mafia has taken over the village.',
      color: 'text-red-400',
      bgColor: 'from-red-900/30 to-red-950/50',
      confettiColors: ['#ef4444', '#dc2626', '#b91c1c', '#991b1b'],
    },
    villagers: {
      title: 'Villagers Win!',
      subtitle: 'The village has successfully eliminated the mafia.',
      color: 'text-emerald-400',
      bgColor: 'from-emerald-900/30 to-emerald-950/50',
      confettiColors: ['#10b981', '#059669', '#047857', '#065f46'],
    },
    doppelganger: {
      title: 'Doppelganger Wins!',
      subtitle: 'The Doppelganger has survived and fulfilled their win condition.',
      color: 'text-purple-400',
      bgColor: 'from-purple-900/30 to-purple-950/50',
      confettiColors: ['#a855f7', '#9333ea', '#7e22ce', '#6b21a8'],
    },
  };

  const config = winnerConfig[winner];
  const mafia = players.filter((p) => getEffectiveRole(p) === 'mafia');
  const villagers = players.filter((p) => getEffectiveRole(p) !== 'mafia');

  const roleColors: Record<string, string> = {
    mafia: 'text-red-400 bg-red-500/10 border-red-500/30',
    doctor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    detective: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
    villager: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    doppelganger: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full max-w-3xl mx-auto relative"
    >
      <Confetti
        width={viewport.width}
        height={viewport.height}
        recycle={false}
        numberOfPieces={200}
        colors={config.confettiColors}
      />

      {/* Background gradient */}
      <div
        className={cn(
          'fixed inset-0 bg-gradient-to-b -z-10',
          config.bgColor,
          'to-background'
        )}
      />

      {/* Header */}
      <div className="text-center mb-8">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.2 }}
          className="mb-6"
        >
          <Trophy
            className={cn('w-24 h-24 mx-auto', config.color)}
            strokeWidth={1.5}
          />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className={cn('text-4xl font-bold mb-2', config.color)}
        >
          {config.title}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-muted-foreground text-lg"
        >
          {config.subtitle}
        </motion.p>
      </div>

      {/* Player reveal */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border p-6 mb-8"
      >
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-muted-foreground" />
          <h3 className="font-semibold">Role Reveal</h3>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Mafia team */}
          <div>
            <h4 className="text-sm font-medium text-red-400 mb-3 flex items-center gap-2">
              <span className="text-xl">🎭</span> The Mafia
            </h4>
            <div className="space-y-2">
              {mafia.map((player) => {
                const linkedPlayer = players.find((p) => p.id === player.linkedPlayerId);
                return (
                  <motion.div
                    key={player.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={cn(
                      'p-3 rounded-lg border flex flex-col gap-1',
                      roleColors[getEffectiveRole(player)],
                      !player.isAlive && 'opacity-50'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className={cn(!player.isAlive && 'line-through')}>
                        {player.name}
                      </span>
                      <span className="text-lg">{ROLE_INFO[getEffectiveRole(player)].icon}</span>
                    </div>
                    {player.originalRole === 'doppelganger' && (
                      <div className="text-xs flex items-center gap-1 text-purple-400">
                        <Link2 className="w-3 h-3" />
                        <span>
                          Doppelganger (inherited from {linkedPlayer?.name})
                        </span>
                      </div>
                    )}
                  </motion.div>
                );
              })}
              {mafia.length === 0 && (
                <p className="text-sm text-muted-foreground">All mafia eliminated</p>
              )}
            </div>
          </div>

          {/* Villagers team */}
          <div>
            <h4 className="text-sm font-medium text-emerald-400 mb-3 flex items-center gap-2">
              <span className="text-xl">👥</span> The Village
            </h4>
            <div className="space-y-2">
              {villagers.map((player) => {
                const linkedPlayer = players.find((p) => p.id === player.linkedPlayerId);
                return (
                  <motion.div
                    key={player.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={cn(
                      'p-3 rounded-lg border flex flex-col gap-1',
                      roleColors[getEffectiveRole(player)],
                      !player.isAlive && 'opacity-50'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className={cn(!player.isAlive && 'line-through')}>
                        {player.name}
                      </span>
                      <span className="text-lg">{ROLE_INFO[getEffectiveRole(player)].icon}</span>
                    </div>
                    {player.originalRole === 'doppelganger' && player.inheritedRole && (
                      <div className="text-xs flex items-center gap-1 text-purple-400">
                        <Link2 className="w-3 h-3" />
                        <span>
                          Doppelganger (inherited {ROLE_INFO[player.inheritedRole].name} from {linkedPlayer?.name})
                        </span>
                      </div>
                    )}
                    {player.originalRole === 'doppelganger' && !player.inheritedRole && (
                      <div className="text-xs flex items-center gap-1 text-purple-400">
                        <Link2 className="w-3 h-3" />
                        <span>
                          Doppelganger (linked to {linkedPlayer?.name}, never inherited)
                        </span>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Play again */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="flex justify-center"
      >
        <Button size="lg" onClick={onPlayAgain} className="gap-2">
          <RotateCcw className="w-5 h-5" />
          Play Again
        </Button>
      </motion.div>
    </motion.div>
  );
}
