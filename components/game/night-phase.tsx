'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Player, ROLE_INFO, getEffectiveRole, NightStep } from '@/lib/game-types';
import { PlayerList } from './player-list';
import { Button } from '@/components/ui/button';
import { Moon, ArrowRight, Eye, EyeOff, Loader2, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NightPhaseProps {
  players: Player[];
  currentPlayer?: Player | null;
  isHost: boolean;
  lastDoctorSave: string | null;
  nightStep: NightStep;
  detectiveResult: boolean | null;
  roleActionComplete: boolean;
  onAction: (actionType: 'mafia' | 'doctor' | 'detective', targetId: string | null) => void;
  onNextStep: () => void;
  onComplete: (
    mafiaTarget: string | null,
    doctorSave: string | null,
    detectiveInquiry: string | null
  ) => void;
}

export function NightPhase({ 
  players, 
  currentPlayer,
  isHost,
  lastDoctorSave, 
  nightStep,
  detectiveResult,
  roleActionComplete,
  onAction,
  onNextStep,
  onComplete 
}: NightPhaseProps) {
  const starPositions = useMemo(
    () =>
      Array.from({ length: 50 }, () => ({
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 50}%`,
      })),
    []
  );

  const alivePlayers = players.filter((p) => p.isAlive);
  const myRole = currentPlayer ? getEffectiveRole(currentPlayer) : null;

  // Check if it's my turn to act
  const isMyTurn = currentPlayer?.isAlive && (
                   (nightStep === 'mafia' && myRole === 'mafia') ||
                   (nightStep === 'doctor' && myRole === 'doctor') ||
                   (nightStep === 'detective' && myRole === 'detective'));

  const mafia = players.find((p) => getEffectiveRole(p) === 'mafia' && p.isAlive);
  const doctor = players.find((p) => getEffectiveRole(p) === 'doctor' && p.isAlive);
  const detective = players.find((p) => getEffectiveRole(p) === 'detective' && p.isAlive);
  const mafiaMembers = players.filter((p) => getEffectiveRole(p) === 'mafia');

  const getStepContent = () => {
    switch (nightStep) {
      case 'mafia':
        return {
          title: 'Mafia Awakens',
          subtitle: mafia ? 'Choose the next target' : 'The Mafia has been eliminated',
          icon: '🎭',
          color: 'text-red-400',
        };
      case 'doctor':
        return {
          title: 'Doctor Awakens',
          subtitle: doctor ? 'Choose who to save tonight' : 'The Doctor has been eliminated',
          icon: '⚕️',
          color: 'text-emerald-400',
        };
      case 'detective':
        return {
          title: 'Detective Awakens',
          subtitle: detective ? 'Choose who to investigate' : 'The Detective has been eliminated',
          icon: '🔍',
          color: 'text-blue-400',
        };
      default:
        return { title: 'Dawn is Approaching', subtitle: 'The night is almost over', icon: '🌅', color: 'text-amber-400' };
    }
  };

  const content = getStepContent();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full max-w-3xl mx-auto"
    >
      {/* Night sky effect */}
      <div className="fixed inset-0 bg-gradient-to-b from-night via-background to-background -z-10">
        <div className="absolute inset-0 opacity-30">
          {starPositions.map((position, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-white rounded-full animate-pulse"
              style={position}
            />
          ))}
        </div>
      </div>

      {/* Header */}
      <div className="text-center mb-12">
        <motion.div
          animate={{ rotate: [0, 5, -5, 0] }}
          transition={{ repeat: Infinity, duration: 4 }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-night/50 rounded-full mb-6 border border-blue-500/20"
        >
          <Moon className="w-5 h-5 text-blue-300" />
          <span className="text-blue-300 font-medium tracking-wide text-sm">NIGHT PHASE</span>
        </motion.div>

        <AnimatePresence mode="wait">
          <motion.div
            key={nightStep}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="space-y-4"
          >
            <div className={cn('text-6xl filter drop-shadow-[0_0_10px_rgba(0,0,0,0.5)]', content.color)}>{content.icon}</div>
            <h2 className={cn('text-3xl font-bold tracking-tight uppercase', content.color)}>{content.title}</h2>
            <p className="text-muted-foreground text-lg">{content.subtitle}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Main Gameplay Area */}
      <div className="min-h-[400px] flex flex-col items-center">
        {isMyTurn ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full"
          >
            {roleActionComplete ? (
              <div className="text-center py-20 space-y-6 bg-card/40 rounded-3xl border border-border/50 backdrop-blur-md">
                {myRole === 'detective' && detectiveResult !== null ? (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-6"
                  >
                    <div className="text-7xl mb-4">
                      {detectiveResult ? '🎭' : '🛡️'}
                    </div>
                    <div className="space-y-2">
                        <p className="text-sm uppercase tracking-widest text-muted-foreground font-semibold">Investigation Result</p>
                        <h3 className={cn(
                          "text-4xl font-black uppercase tracking-tighter",
                          detectiveResult ? "text-red-500" : "text-emerald-500"
                        )}>
                          {detectiveResult ? 'MAFIA' : 'INNOCENT'}
                        </h3>
                    </div>
                    <p className="text-muted-foreground max-w-xs mx-auto">
                        {detectiveResult 
                          ? "You've successfully identified a member of the Mafia." 
                          : "This player appears to be a law-abiding citizen."}
                    </p>
                  </motion.div>
                ) : (
                  <>
                    <div className="relative inline-block">
                      <Check className="w-16 h-16 text-emerald-400 mx-auto" />
                      <motion.div 
                        className="absolute inset-0 bg-emerald-400/20 rounded-full"
                        animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                      />
                    </div>
                    <p className="text-xl font-medium text-emerald-400">Action Confirmed!</p>
                    <p className="text-muted-foreground">Waiting for the next role or dawn...</p>
                  </>
                )}
              </div>
            ) : (
              <div className="bg-card/30 p-8 rounded-3xl border border-border/50 backdrop-blur-sm">
                {nightStep === 'mafia' && (
                  <PlayerList
                    players={alivePlayers}
                    selectable
                    onSelect={(id) => id && onAction('mafia', id)}
                    disabledIds={mafiaMembers.map((p) => p.id)}
                  />
                )}
                {nightStep === 'doctor' && (
                  <PlayerList
                    players={alivePlayers}
                    selectable
                    onSelect={(id) => id && onAction('doctor', id)}
                    disabledIds={[]} // Allow saving anyone, including themselves and previous target
                    currentPlayerId={currentPlayer?.id}
                  />
                )}
                {nightStep === 'detective' && (
                  <PlayerList
                    players={alivePlayers}
                    selectable
                    onSelect={(id) => id && onAction('detective', id)}
                    disabledIds={[currentPlayer?.id || '']}
                    currentPlayerId={currentPlayer?.id}
                  />
                )}
              </div>
            )}
          </motion.div>
        ) : (
          <div className="w-full text-center py-20 space-y-8 bg-black/20 rounded-3xl border border-white/5 backdrop-blur-lg">
            <div className="flex justify-center">
              <div className="relative">
                <Moon className="w-20 h-20 text-blue-300/30" />
                <motion.div
                  className="absolute inset-0 flex items-center justify-center"
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ repeat: Infinity, duration: 3 }}
                >
                  <Loader2 className="w-10 h-10 text-white animate-spin opacity-40" />
                </motion.div>
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="text-2xl font-bold text-white/80">The Town is Sleeping</h3>
              <p className="text-blue-300/60 max-w-sm mx-auto text-balance">
                The town is currently closed for the night. Please wait for your turn or for dawn to break.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Host Controls */}
      {isHost && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-12 flex flex-col items-center gap-4"
        >
          <div className="px-4 py-2 bg-primary/10 border border-primary/20 rounded-full text-primary text-xs font-bold uppercase tracking-wider">
            Host View
          </div>
          <Button
            size="lg"
            onClick={roleActionComplete || !((nightStep==='mafia'&&mafia)||(nightStep==='doctor'&&doctor)||(nightStep==='detective'&&detective)) ? onNextStep : undefined}
            disabled={!(roleActionComplete || !((nightStep==='mafia'&&mafia)||(nightStep==='doctor'&&doctor)||(nightStep==='detective'&&detective)))}
            className="gap-2 px-8 py-6 rounded-2xl bg-primary text-primary-foreground shadow-2xl hover:scale-105 transition-all disabled:opacity-50 disabled:hover:scale-100"
          >
            {nightStep === 'detective' ? 'End Night' : 'Next Step'}
            <ArrowRight className="w-5 h-5" />
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
