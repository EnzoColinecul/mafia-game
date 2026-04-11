'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Player } from '@/lib/game-types';
import { Button } from '@/components/ui/button';
import { Vote, SkipForward, Check, Users, EyeOff, ArrowRight, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VotingPhaseProps {
  players: Player[];
  currentPlayer?: Player | null;
  showVotingResults: boolean;
  isHost: boolean;
  myVoteTargetId?: string | null;
  onVote: (targetId: string) => void;
  onComplete: () => void;
}

export function VotingPhase({
  players,
  currentPlayer,
  showVotingResults,
  isHost,
  myVoteTargetId,
  onVote,
  onComplete,
}: VotingPhaseProps) {
  const alivePlayers = players.filter((p) => p.isAlive);
  const myPlayer = currentPlayer ? players.find((p) => p.id === currentPlayer.id) : null;
  const canVote = myPlayer?.isAlive && !showVotingResults;
  const votersCount = alivePlayers.filter((p) => p.hasVoted).length;

  const calculateEliminatedId = () => {
    const voteCounts: Record<string, number> = {};
    players.forEach((p) => {
      if (p.votes > 0) voteCounts[p.id] = p.votes;
    });

    const maxVotes = Math.max(...Object.values(voteCounts), 0);
    if (maxVotes === 0) return null;

    const topVoted = Object.entries(voteCounts).filter(([, count]) => count === maxVotes);
    if (topVoted.length !== 1) return null;

    return topVoted[0][0];
  };

  const eliminatedId = showVotingResults ? calculateEliminatedId() : null;
  const eliminatedPlayer = eliminatedId ? players.find((p) => p.id === eliminatedId) : null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <AnimatePresence mode="wait">
        {!showVotingResults ? (
          <motion.div
            key="voting-area"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Progress */}
            <div>
              <p className="mb-2 text-sm text-muted-foreground">
                {votersCount} of {alivePlayers.length} players have voted
              </p>
              <div className="h-2 rounded-full border border-white/5 bg-white/5 overflow-hidden">
                <motion.div
                  className="h-full bg-primary shadow-[0_0_15px_rgba(59,130,246,0.5)]"
                  initial={{ width: 0 }}
                  animate={{ width: `${alivePlayers.length > 0 ? (votersCount / alivePlayers.length) * 100 : 0}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>

            {canVote ? (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold">
                  {myVoteTargetId ? 'Change your vote' : 'Cast your vote'}
                </h2>
                <div className="grid gap-2">
                  {alivePlayers.map((player) => {
                    const isMe = player.id === myPlayer?.id;
                    const isMyTarget = player.id === myVoteTargetId;
                    return (
                      <button
                        key={player.id}
                        disabled={isMe}
                        onClick={() => onVote(player.id)}
                        className={cn(
                          'flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all',
                          isMe
                            ? 'cursor-not-allowed border-border/20 bg-muted/10 opacity-40'
                            : isMyTarget
                              ? 'border-primary bg-primary/20 ring-1 ring-primary/40'
                              : 'border-border/40 bg-muted/20 hover:border-primary/50 hover:bg-primary/10',
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold',
                              isMyTarget ? 'bg-primary text-white' : 'bg-white/10 text-white/60',
                            )}
                          >
                            {player.name[0]}
                          </div>
                          <span className="font-medium">
                            {player.name}
                            {isMe ? ' (You)' : ''}
                          </span>
                          {isMyTarget && (
                            <span className="rounded-full bg-primary/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                              Your Vote
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          {player.votes > 0 && (
                            <span className="text-sm font-semibold text-primary">
                              {player.votes} vote{player.votes === 1 ? '' : 's'}
                            </span>
                          )}
                          {!isMe && isMyTarget && (
                            <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border border-white/5 bg-black/20 py-16 text-center backdrop-blur-lg">
                <div className="flex justify-center">
                  <div className="flex flex-col items-center gap-3">
                    <EyeOff className="h-16 w-16 shrink-0 text-blue-400 opacity-40" />
                    <div className="rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">
                        Observer Mode
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-6 space-y-2">
                  <h3 className="text-xl font-bold text-white/80">Eliminated Player</h3>
                  <p className="mx-auto max-w-sm text-muted-foreground">
                    You have been eliminated. You can no longer vote, but you can still watch the game unfold.
                  </p>
                </div>
              </div>
            )}

            {/* Live tally overview */}
            {alivePlayers.some((p) => p.votes > 0) && (
              <div className="rounded-2xl border border-border/30 bg-card/30 p-4">
                <div className="mb-3 flex items-center gap-2 opacity-60">
                  <Users className="h-4 w-4" />
                  <h3 className="text-xs font-bold uppercase tracking-widest">Live Tally</h3>
                </div>
                <div className="grid gap-2">
                  {alivePlayers
                    .filter((p) => p.votes > 0)
                    .sort((a, b) => b.votes - a.votes)
                    .map((player) => (
                      <div key={player.id} className="flex items-center justify-between text-sm">
                        <span className="font-medium">{player.name}</span>
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                            <motion.div
                              className="h-full rounded-full bg-primary"
                              initial={{ width: 0 }}
                              animate={{ width: `${(player.votes / alivePlayers.length) * 100}%` }}
                            />
                          </div>
                          <span className="w-8 text-right font-bold text-primary">{player.votes}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="results-area"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            {/* Results display */}
            <div className="rounded-3xl border border-border/50 bg-card/40 p-8 backdrop-blur-md">
              <div className="mb-6 flex items-center gap-2 opacity-60">
                <Users className="h-5 w-5" />
                <h3 className="text-xs font-bold uppercase tracking-widest">Vote Statistics</h3>
              </div>
              <div className="grid gap-4">
                {alivePlayers
                  .sort((a, b) => b.votes - a.votes)
                  .map((player) => (
                    <div
                      key={player.id}
                      className={cn(
                        'flex items-center justify-between rounded-2xl p-4 transition-all duration-500',
                        player.id === eliminatedId
                          ? 'border border-red-500/30 bg-red-500/20'
                          : 'border border-white/5 bg-white/5',
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold',
                            player.id === eliminatedId ? 'bg-red-500 text-white' : 'bg-white/10 text-white/60',
                          )}
                        >
                          {player.name[0]}
                        </div>
                        <span className="text-lg font-bold">{player.name}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-bold uppercase tracking-tighter text-muted-foreground">Votes</div>
                        <div className={cn('text-2xl font-black', player.votes > 0 ? 'text-primary' : 'text-white/20')}>
                          {player.votes}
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
                'rounded-3xl border p-10 text-center shadow-2xl',
                eliminatedPlayer ? 'border-red-500/30 bg-red-500/10' : 'border-blue-500/30 bg-blue-500/10',
              )}
            >
              {eliminatedPlayer ? (
                <div className="space-y-4">
                  <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-500/20">
                    <Vote className="h-10 w-10 text-red-500" />
                  </div>
                  <h3 className="mb-2 text-3xl font-black uppercase tracking-tighter text-red-400">
                    {eliminatedPlayer.name} ELIMINATED
                  </h3>
                  <p className="mx-auto max-w-md text-lg text-muted-foreground">
                    The town has spoken. Your sacrifice will be remembered... or celebrated.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-blue-500/20">
                    <SkipForward className="h-10 w-10 text-blue-400" />
                  </div>
                  <h3 className="mb-2 text-3xl font-black uppercase tracking-tighter text-blue-400">NO ELIMINATION</h3>
                  <p className="mx-auto max-w-md text-lg text-muted-foreground">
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
                  onClick={onComplete}
                  className="gap-3 rounded-2xl bg-white px-10 py-7 text-xs font-bold uppercase tracking-widest text-black shadow-2xl hover:bg-white/90"
                >
                  Proceed to Night
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
