'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Player, ROLE_INFO } from '@/lib/game-types';
import { PlayerList } from './player-list';
import { Button } from '@/components/ui/button';
import { ArrowRight, Link2, Loader2 } from 'lucide-react';

interface DoppelgangerPhaseProps {
  players: Player[];
  doppelganger: Player;
  currentPlayer?: Player | null;
  onComplete: (targetId: string) => void;
}

export function DoppelgangerPhase({ 
  players, 
  doppelganger, 
  currentPlayer,
  onComplete 
}: DoppelgangerPhaseProps) {
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);

  const isDoppelganger = currentPlayer?.id === doppelganger.id;
  const otherPlayers = players.filter((p) => p.id !== doppelganger.id);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full max-w-3xl mx-auto"
    >
      {/* Purple glow effect */}
      <div className="fixed inset-0 bg-gradient-to-b from-purple-950/30 via-background to-background -z-10" />

      {/* Header */}
      <div className="text-center mb-8">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full mb-4"
        >
          <Link2 className="w-5 h-5 text-purple-400" />
          <span className="text-purple-400 font-medium">Doppelganger Phase</span>
        </motion.div>

        {isDoppelganger ? (
          <div className="space-y-2">
            <div className="text-5xl">{ROLE_INFO.doppelganger.icon}</div>
            <h2 className="text-2xl font-bold text-purple-400">
              {doppelganger.name}, Choose Your Link
            </h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Select a player to link with. If they die during the game, you will inherit their role
              and must fulfill their win condition.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative inline-block">
               <div className="text-5xl opacity-40">{ROLE_INFO.doppelganger.icon}</div>
               <motion.div 
                 className="absolute inset-0 flex items-center justify-center"
                 animate={{ rotate: 360 }}
                 transition={{ repeat: Infinity, duration: 10, ease: "linear" }}
               >
                 <Loader2 className="w-12 h-12 text-purple-500/30" />
               </motion.div>
            </div>
            <h2 className="text-2xl font-bold text-white/80">The Doppelganger is Choosing</h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Please wait while the Doppelganger selects their link. Keep your device private.
            </p>
          </div>
        )}
      </div>

      {isDoppelganger ? (
        <>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <PlayerList
              players={otherPlayers}
              selectable
              onSelect={setSelectedTarget}
              selectedId={selectedTarget}
              disabledIds={[doppelganger.id]}
            />
          </motion.div>

          <div className="mt-8 flex flex-col items-center gap-4">
            {selectedTarget && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-purple-400"
              >
                You will be linked to{' '}
                <span className="font-bold">
                  {players.find((p) => p.id === selectedTarget)?.name}
                </span>
              </motion.p>
            )}
            <Button
              size="lg"
              onClick={() => selectedTarget && onComplete(selectedTarget)}
              disabled={!selectedTarget}
              className="gap-2 bg-purple-600 hover:bg-purple-700"
            >
              Confirm Link
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </>
      ) : (
        <div className="h-64 flex items-center justify-center bg-purple-500/5 rounded-3xl border border-purple-500/10 backdrop-blur-sm">
           <div className="text-center space-y-2">
             <div className="text-purple-400/50 italic">Waiting...</div>
             <p className="text-sm text-muted-foreground">The game will proceed automatically</p>
           </div>
        </div>
      )}

      {/* Warning */}
      {isDoppelganger && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg text-center"
        >
          <p className="text-sm text-purple-300">
            Keep your choice secret! Other players should not see who you link to.
          </p>
        </motion.div>
      )}
    </motion.div>
  );
}
