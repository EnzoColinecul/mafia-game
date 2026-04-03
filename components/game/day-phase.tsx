'use client';

import { Button } from '@/components/ui/button';
import { Player } from '@/lib/game-types';
import { motion } from 'framer-motion';
import { Heart, Loader2, Skull, Sun, Vote } from 'lucide-react';

interface DayPhaseProps {
  players: Player[];
  currentPlayer?: Player | null;
  eliminatedPlayer: Player | null;
  savedByDoctor: boolean;
  round: number;
  isHost: boolean;
  onStartVoting: () => void;
}

export function DayPhase({
  players,
  currentPlayer,
  eliminatedPlayer,
  savedByDoctor,
  round,
  isHost,
  onStartVoting,
}: DayPhaseProps) {
  const alivePlayers = players.filter((p) => p.isAlive);
  const deadPlayers = players.filter((p) => !p.isAlive);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full max-w-3xl mx-auto"
    >
      {/* Day sky effect */}
      <div className="fixed inset-0 bg-gradient-to-b from-day via-background to-background -z-10" />

      {/* Header */}
      <div className="text-center mb-8">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 3 }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-day/30 rounded-full mb-4"
        >
          <Sun className="w-5 h-5 text-amber-300" />
          <span className="text-amber-300 font-medium">Day {round}</span>
        </motion.div>

        <h2 className="text-3xl font-bold text-foreground mb-4 text-balance">
          The Village Awakens
        </h2>
      </div>

      {/* Night results */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mb-8"
      >
        {savedByDoctor ? (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-6 text-center">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ repeat: 3, duration: 0.5 }}
            >
              <Heart className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
            </motion.div>
            <h3 className="text-xl font-bold text-emerald-400 mb-2">
              The Doctor Saved a Life!
            </h3>
            <p className="text-muted-foreground">
              {eliminatedPlayer?.name} was targeted by the mafia, but the doctor arrived just in time.
            </p>
          </div>
        ) : eliminatedPlayer ? (
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 text-center">
            <motion.div
              initial={{ rotate: 0 }}
              animate={{ rotate: [0, -10, 10, -10, 0] }}
              transition={{ duration: 0.5 }}
            >
              <Skull className="w-12 h-12 text-red-400 mx-auto mb-4" />
            </motion.div>
            <h3 className="text-xl font-bold text-red-400 mb-2">
              {eliminatedPlayer.name} was killed in the night
            </h3>
            <p className="text-muted-foreground">
              The mafia struck silently while the village slept.
            </p>
          </div>
        ) : (
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-6 text-center">
            <Sun className="w-12 h-12 text-blue-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-blue-400 mb-2">
              A Peaceful Night
            </h3>
            <p className="text-muted-foreground">
              Everyone survived the night. The mafia must have laid low.
            </p>
          </div>
        )}
      </motion.div>

      {/* Player stats */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-card/50 rounded-xl p-4 text-center border border-border"
        >
          <p className="text-3xl font-bold text-emerald-400">{alivePlayers.length}</p>
          <p className="text-sm text-muted-foreground">Players Alive</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-card/50 rounded-xl p-4 text-center border border-border"
        >
          <p className="text-3xl font-bold text-red-400">{deadPlayers.length}</p>
          <p className="text-sm text-muted-foreground">Eliminated</p>
        </motion.div>
      </div>

      {/* Discussion prompt */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="bg-card/30 rounded-xl p-6 text-center border border-border/50 mb-8"
      >
        <h3 className="text-lg font-semibold mb-2">Discussion Time</h3>
        <p className="text-muted-foreground mb-6 text-balance">
          Discuss amongst yourselves. Who do you think is the mafia? 
          {isHost ? ' When ready, proceed to voting.' : ' Wait for the host to start the voting phase.'}
        </p>
        
        {(isHost && currentPlayer?.isAlive !== false) ? (
          <Button size="lg" onClick={onStartVoting} className="gap-2 px-8 py-6 rounded-2xl shadow-xl hover:scale-105 transition-all">
            <Vote className="w-5 h-5" />
            Start Voting
          </Button>
        ) : isHost ? (
           <div className="flex flex-col items-center gap-3 opacity-60">
            <p className="text-sm font-medium">You are observing the discussion.</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 opacity-60">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm font-medium">Discussion in progress...</p>
          </div>
        )}
        
        {isHost && (
          <div className="mt-4 px-3 py-1 bg-primary/10 rounded-full inline-block">
             <span className="text-[10px] font-bold text-primary uppercase tracking-widest">Host Controls</span>
          </div>
        )}
      </motion.div>

      {/* Dead players */}
      {deadPlayers.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="text-center"
        >
          <p className="text-sm text-muted-foreground mb-2">Eliminated Players</p>
          <div className="flex flex-wrap justify-center gap-2">
            {deadPlayers.map((player) => (
              <span
                key={player.id}
                className="px-3 py-1 bg-muted/30 rounded-full text-sm text-muted-foreground line-through"
              >
                {player.name}
              </span>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
