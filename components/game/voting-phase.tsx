'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Player } from '@/lib/game-types';
import { PlayerList } from './player-list';
import { Button } from '@/components/ui/button';
import { Vote, SkipForward, Check, Users, Loader2, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VotingPhaseProps {
  players: Player[];
  currentPlayer?: Player | null;
  showVotingResults: boolean;
  isHost: boolean;
  onVote: (targetId: string | 'skip') => void;
  onFinishVoting: () => void;
  onComplete: (eliminatedId: string | null) => void;
}

export function VotingPhase({ 
  players, 
  currentPlayer,
  showVotingResults,
  isHost,
  onVote,
  onFinishVoting,
  onComplete 
}: VotingPhaseProps) {
  const alivePlayers = players.filter((p) => p.isAlive);
  const myPlayer = currentPlayer ? players.find(p => p.id === currentPlayer.id) : null;
  const canVote = myPlayer?.isAlive && !myPlayer?.hasVoted;
  const votersCount = alivePlayers.filter(p => p.hasVoted).length;

  const calculateEliminatedId = () => {
    const voteCounts: Record<string, number> = {};
    players.forEach(p => {
      if (p.votes > 0) voteCounts[p.id] = p.votes;
    });

    const maxVotes = Math.max(...Object.values(voteCounts), 0);
    if (maxVotes === 0) return null;

    const topVoted = Object.entries(voteCounts).filter(([_, count]) => count === maxVotes);
    if (topVoted.length !== 1) return null; // Tie

    return topVoted[0][0];
  };

  const eliminatedId = showVotingResults ? calculateEliminatedId() : null;
  const eliminatedPlayer = eliminatedId ? players.find((p) => p.id === eliminatedId) : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full max-w-3xl mx-auto"
    >
      {/* Header */}
      <div className="text-center mb-8">
        <motion.div
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 rounded-full mb-4 border border-primary/30"
        >
          <Vote className="w-5 h-5 text-primary" />
          <span className="text-primary font-medium tracking-wide text-sm uppercase">Voting Phase</span>
        </motion.div>

        <AnimatePresence mode="wait">
          {!showVotingResults ? (
            <motion.div
              key="voting"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <h2 className="text-3xl font-bold text-foreground mb-2">
                Cast Your Votes
              </h2>
              <p className="text-muted-foreground text-lg">
                {votersCount} of {alivePlayers.length} players have voted
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <h2 className="text-3xl font-bold text-foreground mb-2 uppercase tracking-tight">
                Final Results
              </h2>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Progress bar */}
      {!showVotingResults && (
        <div className="mb-12">
          <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
            <motion.div
              className="h-full bg-primary shadow-[0_0_15px_rgba(59,130,246,0.5)]"
              initial={{ width: 0 }}
              animate={{
                width: `${(votersCount / alivePlayers.length) * 100}%`,
              }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      )}

      {/* Content */}
      <AnimatePresence mode="wait">
        {!showVotingResults ? (
          <motion.div
            key="voting-area"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-8"
          >
            {canVote && myPlayer?.isAlive ? (
              <div className="bg-card/30 p-8 rounded-3xl border border-border/50 backdrop-blur-sm">
                <PlayerList
                  players={alivePlayers}
                  selectable
                  onSelect={(id) => id && onVote(id)}
                  disabledIds={[myPlayer?.id || '']}
                  currentPlayerId={myPlayer?.id}
                />
                <div className="mt-8 flex justify-center">
                  <Button
                    variant="ghost"
                    size="lg"
                    onClick={() => onVote('skip')}
                    className="gap-2 text-muted-foreground hover:text-white hover:bg-white/5"
                  >
                    <SkipForward className="w-4 h-4" />
                    Skip My Vote
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-20 space-y-6 bg-black/20 rounded-3xl border border-white/5 backdrop-blur-lg">
                 <div className="flex justify-center">
                    {myPlayer?.isAlive && myPlayer?.hasVoted ? (
                      <div className="relative">
                        <Check className="w-16 h-16 text-emerald-400 opacity-20" />
                        <motion.div 
                          className="absolute inset-0 flex items-center justify-center"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                        >
                           <Check className="w-16 h-16 text-emerald-400" />
                        </motion.div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-3">
                        <EyeOff className="w-16 h-16 text-blue-400 opacity-40 shrink-0" />
                        <div className="px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full">
                          <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Observer Mode</span>
                        </div>
                      </div>
                    )}
                 </div>
                 <div className="space-y-2">
                    <h3 className="text-xl font-bold text-white/80">
                      {myPlayer?.isAlive ? 'Your Vote is Cast' : 'Eliminated Player'}
                    </h3>
                    <p className="text-muted-foreground max-w-sm mx-auto">
                      {myPlayer?.isAlive 
                        ? 'Waiting for other players to finish their deliberation.'
                        : 'You have been eliminated. You can no longer participate in votalions, but you can still watch the game unfold.'}
                    </p>
                 </div>
              </div>
            )}

            {isHost && (
              <div className="flex flex-col items-center gap-4">
                 <div className="px-4 py-1.5 bg-primary/10 border border-primary/20 rounded-full text-primary text-[10px] font-bold uppercase tracking-widest">
                    Host Control
                 </div>
                 <Button 
                    size="lg" 
                    onClick={onFinishVoting}
                    className="gap-2 px-10 py-7 rounded-2xl bg-primary shadow-2xl hover:scale-105 active:scale-95 transition-all"
                  >
                    <Users className="w-5 h-5" />
                    Finish Voting & Reveal
                 </Button>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="results-area"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-8"
          >
            {/* Results display */}
            <div className="bg-card/40 rounded-3xl border border-border/50 p-8 backdrop-blur-md">
              <div className="flex items-center gap-2 mb-6 opacity-60">
                <Users className="w-5 h-5" />
                <h3 className="font-bold uppercase tracking-widest text-xs">Vote Statistics</h3>
              </div>
              <div className="grid gap-4">
                {players
                  .filter(p => p.isAlive)
                  .sort((a, b) => b.votes - a.votes)
                  .map((player) => (
                    <div
                      key={player.id}
                      className={cn(
                        'flex items-center justify-between p-4 rounded-2xl transition-all duration-500',
                        player.id === eliminatedId
                          ? 'bg-red-500/20 border border-red-500/30'
                          : 'bg-white/5 border border-white/5'
                      )}
                    >
                      <div className="flex items-center gap-3">
                         <div className={cn(
                           "w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs",
                           player.id === eliminatedId ? "bg-red-500 text-white" : "bg-white/10 text-white/60"
                         )}>
                           {player.name[0]}
                         </div>
                         <span className="font-bold text-lg">{player.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                         <div className="text-right">
                            <div className="text-xs text-muted-foreground uppercase font-bold tracking-tighter">Votes</div>
                            <div className={cn(
                              "text-2xl font-black",
                              player.votes > 0 ? "text-primary" : "text-white/20"
                            )}>{player.votes}</div>
                         </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Elimination message */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className={cn(
                'rounded-3xl p-10 text-center border shadow-2xl',
                eliminatedPlayer
                  ? 'bg-red-500/10 border-red-500/30'
                  : 'bg-blue-500/10 border-blue-500/30'
              )}
            >
              {eliminatedPlayer ? (
                <div className="space-y-4">
                  <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                     <Vote className="w-10 h-10 text-red-500" />
                  </div>
                  <h3 className="text-3xl font-black text-red-400 mb-2 uppercase tracking-tighter">
                    {eliminatedPlayer.name} ELIMINATED
                  </h3>
                  <p className="text-muted-foreground text-lg max-w-md mx-auto">
                    The town has spoken. Your sacrifice will be remembered... or celebrated.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                   <div className="w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                     <SkipForward className="w-10 h-10 text-blue-400" />
                  </div>
                  <h3 className="text-3xl font-black text-blue-400 mb-2 uppercase tracking-tighter">
                    NO ELIMINATION
                  </h3>
                  <p className="text-muted-foreground text-lg max-w-md mx-auto">
                    Injustice was avoided today, but the threat remains among us.
                  </p>
                </div>
              )}
            </motion.div>

            {/* Host Continue */}
            {isHost && (
              <div className="flex justify-center pt-4">
                <Button
                  size="lg"
                  onClick={() => onComplete(eliminatedId)}
                  className="gap-3 px-10 py-7 rounded-2xl bg-white text-black hover:bg-white/90 shadow-2xl font-bold uppercase tracking-widest text-xs"
                >
                  Proceed to Night
                  <Check className="w-5 h-5" />
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
