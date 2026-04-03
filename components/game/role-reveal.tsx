'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Player, ROLE_INFO } from '@/lib/game-types';
import { RoleCard } from './role-card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Eye, EyeOff, Check } from 'lucide-react';

interface RoleRevealProps {
  players: Player[];
  currentPlayer?: Player | null;
  hostId: string;
  onSeenRole: (playerId: string) => void;
  onComplete: () => void;
}

export function RoleReveal({ 
  players, 
  currentPlayer, 
  hostId, 
  onSeenRole, 
  onComplete 
}: RoleRevealProps) {
  const [revealed, setRevealed] = useState(false);
  
  // Host is spectator if they aren't in the players list
  const isHost = currentPlayer?.id === hostId || !currentPlayer; 
  const playerInGame = players.find(p => p.id === currentPlayer?.id);
  const hasSeen = playerInGame?.hasSeenRole ?? false;

  const linkedPlayerName = playerInGame?.linkedPlayerId
    ? players.find((p) => p.id === playerInGame.linkedPlayerId)?.name
    : undefined;

  // Host View: Dashboard showing who has seen their role
  if (isHost && !playerInGame) {
    const revealedCount = players.filter(p => p.hasSeenRole).length;
    const allSeen = revealedCount === players.length && players.length > 0;

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="w-full max-w-2xl mx-auto"
      >
        <div className="text-center mb-8">
          <div className="text-5xl mb-4">🔮</div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Role Reveal Status</h2>
          <p className="text-muted-foreground">Players are private checking their roles on their devices.</p>
        </div>

        <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border p-6 mb-8">
          <div className="flex justify-between items-center mb-6">
            <span className="text-sm font-medium">Revealed Status</span>
            <span className="text-sm text-muted-foreground font-mono">{revealedCount} / {players.length}</span>
          </div>
          <div className="h-3 bg-muted rounded-full overflow-hidden mb-8">
            <motion.div
              className="h-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${(revealedCount / (players.length || 1)) * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {players.map(player => (
              <div key={player.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border/50">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${player.hasSeenRole ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-amber-500 animate-pulse'}`} />
                  <span className="font-medium">{player.name}</span>
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  {player.hasSeenRole ? (
                    <div className="flex items-center gap-1.5 text-emerald-400">
                      <Check className="w-3.5 h-3.5" />
                      <span>Ready (<strong>{player.role}</strong>)</span>
                    </div>
                  ) : (
                    <span className="italic">Viewing...</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {allSeen && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <Button size="lg" onClick={onComplete} className="gap-2 px-8 py-6 rounded-xl shadow-xl shadow-primary/20 hover:scale-105 transition-transform">
              Start Night Phase
              <ArrowRight className="w-4 h-4" />
            </Button>
          </motion.div>
        )}
      </motion.div>
    );
  }

  // Player View: Their own role reveal
  if (playerInGame) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="w-full max-w-2xl mx-auto"
      >
        <div className="text-center mb-8">
          <div className="text-5xl mb-4">🎴</div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Secret Role</h2>
          <p className="text-muted-foreground">
            {hasSeen ? "Your identity is confirmed." : "Identity assignment complete. Tap the card to reveal your role."}
          </p>
        </div>

        <div className="flex justify-center mb-10">
          <RoleCard
            role={playerInGame.role}
            playerName={playerInGame.name}
            isRevealed={hasSeen || revealed}
            onReveal={() => {
              if (!hasSeen) {
                setRevealed(true);
                onSeenRole(playerInGame.id);
              }
            }}
            linkedPlayerName={linkedPlayerName}
          />
        </div>

        <div className="text-center">
          {hasSeen ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="px-6 py-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-400 inline-flex items-center gap-3"
            >
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-medium text-lg">Safe! Waiting for the others...</span>
            </motion.div>
          ) : (
            <div className="flex items-center justify-center gap-2 text-muted-foreground animate-bounce">
              <Eye className="w-5 h-5" />
              <span className="text-lg">Reveal Identity</span>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <div className="text-center py-20">
      <p className="text-muted-foreground">Spectating Game Initialization...</p>
    </div>
  );
}
