'use client';

import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Player, Winner } from '@/lib/game-types';
import { ROLE_INFO, getEffectiveRole } from '@/lib/game-types';
import { Button } from '@/components/ui/button';
import { Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';

const Confetti = dynamic(() => import('react-confetti'), { ssr: false });

interface GameOverProps {
  winner: Winner;
  players: Player[];
  isHost: boolean;
  onPlayAgain?: () => void;
  onLeaveGame?: () => void;
}

const LOBBY_COUNTDOWN_SECONDS = 10;

export function GameOver({ winner, players, isHost, onPlayAgain, onLeaveGame }: GameOverProps) {
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [countdown, setCountdown] = useState(LOBBY_COUNTDOWN_SECONDS);
  const triggered = useRef(false);

  useEffect(() => {
    const updateViewport = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    updateViewport();
    window.addEventListener('resize', updateViewport, { passive: true });
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const returnToLobby = useCallback(() => {
    if (triggered.current) return;
    triggered.current = true;
    onPlayAgain?.();
  }, [onPlayAgain]);

  useEffect(() => {
    if (countdown === 0 && isHost) {
      returnToLobby();
    }
  }, [countdown, isHost, returnToLobby]);

  const config =
    winner === 'mafia'
      ? {
          title: 'Mafia Wins!',
          subtitle: 'The mafia has taken control of the town.',
          color: 'text-red-400',
          bgColor: 'from-red-900/30 to-red-950/50',
          confettiColors: ['#ef4444', '#dc2626', '#b91c1c', '#991b1b'],
        }
      : {
          title: 'Town Wins!',
          subtitle: 'The town eliminated every mafia member.',
          color: 'text-emerald-400',
          bgColor: 'from-emerald-900/30 to-emerald-950/50',
          confettiColors: ['#10b981', '#059669', '#047857', '#065f46'],
        };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-3xl mx-auto relative">
      <Confetti width={viewport.width} height={viewport.height} recycle={false} numberOfPieces={200} colors={config.confettiColors} />
      <div className={cn('fixed inset-0 bg-gradient-to-b -z-10 to-background', config.bgColor)} />

      <div className="text-center mb-8">
        <Trophy className={cn('w-24 h-24 mx-auto mb-6', config.color)} strokeWidth={1.5} />
        <h1 className={cn('text-4xl font-bold mb-2', config.color)}>{config.title}</h1>
        <p className="text-muted-foreground text-lg">{config.subtitle}</p>
      </div>

      <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border p-6 mb-8">
        <h3 className="font-semibold mb-4">Final Table</h3>
        <div className="space-y-2">
          {players.filter((player) => getEffectiveRole(player) !== 'spectator').map((player) => (
            <div key={player.id} className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/20 p-3">
              <div>
                <div className={cn('font-medium', !player.isAlive && 'line-through text-muted-foreground')}>{player.name}</div>
                <div className="text-sm text-muted-foreground">{player.isAlive ? 'Alive' : 'Eliminated'}</div>
              </div>
              <div className="text-sm text-right">
                {player.roleKnown ? (
                  <span className="inline-flex items-center gap-2">
                    <span>{ROLE_INFO[getEffectiveRole(player)].icon}</span>
                    {ROLE_INFO[getEffectiveRole(player)].name}
                  </span>
                ) : (
                  <span className="text-muted-foreground">Role hidden</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {(onPlayAgain || onLeaveGame) && (
        <div className="flex items-center justify-center gap-3">
          {isHost && onPlayAgain && (
            <Button onClick={returnToLobby} size="lg">
              Return to Lobby{countdown > 0 ? ` (${countdown}s)` : ''}
            </Button>
          )}
          {!isHost && (
            <p className="text-sm text-muted-foreground">Returning to lobby{countdown > 0 ? ` in ${countdown}s` : ''}...</p>
          )}
          {onLeaveGame && (
            <Button onClick={onLeaveGame} variant={isHost ? 'outline' : 'default'} size="lg">Leave Game</Button>
          )}
        </div>
      )}
    </motion.div>
  );
}
