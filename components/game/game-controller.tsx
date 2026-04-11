'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';
import { AlertCircle, ArrowRight, Check, Loader2, Skull, Heart, Wifi, WifiOff, Eye, EyeOff, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PlayerList } from './player-list';
import { LobbyScreen } from './lobby-screen';
import { PhaseIndicator } from './phase-indicator';
import { PersonalRoleView } from './personal-role-view';
import { GameOver } from './game-over';
import { VotingPhase } from './voting-phase';
import { RoleCard } from './role-card';
import { useGameSocket } from '@/hooks/use-game-socket';
import { getEffectiveRole, ROLE_INFO, type Player, type Role } from '@/lib/game-types';
import { cn } from '@/lib/utils';

const MessageLog = dynamic(() => import('./message-log').then((mod) => mod.MessageLog), { ssr: false });

const phaseTitles: Record<string, { title: string; subtitle: string }> = {
  night_mafia: {
    title: 'Mafia Turn',
    subtitle: 'The mafia chooses a target.',
  },
  night_detective: {
    title: 'Detective Turn',
    subtitle: 'The detective investigates a suspect.',
  },
  night_doctor: {
    title: 'Doctor Turn',
    subtitle: 'The doctor chooses who to protect.',
  },
  discussion: {
    title: 'Town Discussion',
    subtitle: 'Discuss what happened last night.',
  },
  voting: {
    title: 'Town Vote',
    subtitle: 'Every living player votes to eliminate a suspect.',
  },
  results: {
    title: 'Vote Results',
    subtitle: 'The town has spoken.',
  },
};

export function GameController() {
  const {
    room,
    currentPlayer,
    currentPlayerId,
    connectionStatus,
    errorMessage,
    isHydrating,
    createRoom,
    joinRoom,
    leaveRoom,
    startGame,
    mafiaKill,
    doctorSave,
    detectiveInvestigate,
    vote,
    advancePhase,
    playAgain,
    clearError,
  } = useGameSocket();

  const isHost = room ? room.hostId === currentPlayerId : false;

  const [roleRevealed, setRoleRevealed] = useState(false);
  const [showHostRoles, setShowHostRoles] = useState(false);

  // Reset role reveal state when returning to lobby (play again)
  const phase = room?.phase;
  if (phase === 'lobby' && roleRevealed) {
    setRoleRevealed(false);
  }

  const showingRoleReveal = room
    && room.phase === 'night_mafia'
    && room.round === 1
    && currentPlayer
    && getEffectiveRole(currentPlayer) !== 'spectator'
    && !roleRevealed;

  const alivePlayers = useMemo(() => room?.players.filter((player) => player.isAlive && getEffectiveRole(player) !== 'spectator') ?? [], [room?.players]);
  const participants = useMemo(() => room?.players.filter((player) => getEffectiveRole(player) !== 'spectator') ?? [], [room?.players]);
  const mafiaIds = useMemo(
    () => room?.players.filter((player) => getEffectiveRole(player) === 'mafia' && player.isAlive).map((player) => player.id) ?? [],
    [room?.players],
  );

  const actionState = useMemo(() => {
    if (!room || !currentPlayer || !currentPlayer.isAlive) {
      return { canAct: false, disabledIds: [] as string[], action: null as 'mafia' | 'doctor' | 'detective' | 'vote' | null };
    }

    if (room.roleActionComplete) {
      return { canAct: false, disabledIds: [] as string[], action: null as 'mafia' | 'doctor' | 'detective' | 'vote' | null };
    }

    const role = getEffectiveRole(currentPlayer);

    if (room.phase === 'night_mafia' && role === 'mafia') {
      return { canAct: true, disabledIds: mafiaIds, action: 'mafia' as const };
    }

    if (room.phase === 'night_detective' && role === 'detective') {
      return { canAct: true, disabledIds: [currentPlayer.id], action: 'detective' as const };
    }

    if (room.phase === 'night_doctor' && role === 'doctor') {
      return { canAct: true, disabledIds: [] as string[], action: 'doctor' as const };
    }

    if (room.phase === 'voting') {
      if (role === 'spectator') {
        return { canAct: false, disabledIds: [] as string[], action: null };
      }
      return { canAct: false, disabledIds: [currentPlayer.id], action: 'vote' as const };
    }

    return { canAct: false, disabledIds: [] as string[], action: null };
  }, [currentPlayer, mafiaIds, room]);

  const handleSelection = (targetId: string) => {
    if (actionState.action === 'mafia') {
      mafiaKill(targetId);
    } else if (actionState.action === 'detective') {
      detectiveInvestigate(targetId);
    } else if (actionState.action === 'doctor') {
      doctorSave(targetId);
    } else if (actionState.action === 'vote') {
      vote(targetId);
    }
  };

  const advanceLabel = useMemo(() => {
    if (!room) return 'Next';
    switch (room.phase) {
      case 'night_mafia':
      case 'night_detective':
        return 'Next Step';
      case 'night_doctor':
        return 'End Night';
      case 'discussion':
        return 'Start Voting';
      case 'results':
        return 'Next Round';
      default:
        return 'Next';
    }
  }, [room]);

  const connectionLabel =
    connectionStatus === 'connected'
      ? { text: 'Connected', icon: Wifi }
      : connectionStatus === 'reconnecting'
        ? { text: 'Reconnecting', icon: Loader2 }
        : { text: 'Offline', icon: WifiOff };

  const ConnectionIcon = connectionLabel.icon;

  return (
    <div className="min-h-screen bg-background">
      <div className="fixed left-4 top-4 z-40 flex items-center gap-2 rounded-full border border-border bg-card/80 px-4 py-2 text-sm backdrop-blur-sm">
        <ConnectionIcon className={connectionStatus === 'reconnecting' ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
        <span>{connectionLabel.text}</span>
      </div>

      {room && room.phase !== 'lobby' && room.phase !== 'game_over' && (
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="fixed left-1/2 top-4 z-30 -translate-x-1/2">
          <PhaseIndicator phase={room.phase} round={room.round} />
        </motion.div>
      )}

      {currentPlayer && room && room.phase !== 'lobby' && room.phase !== 'game_over' && (
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="fixed bottom-4 left-4 z-30 hidden w-72 lg:block">
          <PersonalRoleView player={currentPlayer} />
        </motion.div>
      )}

      {room && room.messages.length > 0 && room.phase !== 'lobby' && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="fixed bottom-4 right-4 z-30 hidden w-80 lg:block">
          <MessageLog messages={room.messages} />
        </motion.div>
      )}

      <main className="container mx-auto flex min-h-screen items-center justify-center px-4 py-20">
        <div className="w-full">
          {errorMessage && (
            <div className="mx-auto mb-6 flex max-w-3xl items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red-400" />
                <span>{errorMessage}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={clearError}>
                Dismiss
              </Button>
            </div>
          )}

          {isHydrating ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-4">
              <div className="text-6xl">🎭</div>
              <p className="text-xl font-medium">Connecting to your game...</p>
              <Loader2 className="h-6 w-6 animate-spin" />
            </motion.div>
          ) : !room || room.phase === 'lobby' ? (
            <LobbyScreen
              room={room}
              currentPlayerId={currentPlayerId}
              onCreateRoom={createRoom}
              onJoinRoom={joinRoom}
              onStartGame={startGame}
              onLeaveRoom={leaveRoom}
            />
          ) : room.phase === 'game_over' && room.winner ? (
            <GameOver winner={room.winner} players={room.players} isHost={isHost} onPlayAgain={playAgain} onLeaveGame={leaveRoom} />
          ) : (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-4xl">
              <AnimatePresence mode="wait">
              {showingRoleReveal ? (
                <motion.div
                  key="role-reveal"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center"
                >
                  <div className="text-center mb-8">
                    <div className="text-5xl mb-4">🎴</div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">Your Secret Role</h2>
                    <p className="text-muted-foreground">Tap the card to reveal your identity.</p>
                  </div>

                  <div className="flex justify-center mb-10">
                    <RoleCard
                      role={currentPlayer!.role}
                      playerName={currentPlayer!.name}
                      isRevealed={false}
                      onReveal={() => setRoleRevealed(true)}
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div key="game-phase" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="mb-8 text-center">
                <div className="mb-4 text-6xl">
                  {room.phase === 'night_mafia' ? '🌒' : room.phase === 'night_detective' ? '🔍' : room.phase === 'night_doctor' ? '⚕️' : room.phase === 'discussion' ? '💬' : room.phase === 'results' ? '📊' : '🗳️'}
                </div>
                <h1 className="text-4xl font-bold text-foreground">{phaseTitles[room.phase]?.title ?? 'Game In Progress'}</h1>
                <p className="mt-2 text-muted-foreground">{phaseTitles[room.phase]?.subtitle ?? 'Waiting for the next server update.'}</p>
              </div>

              <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="rounded-3xl border border-border/50 bg-card/40 p-6 backdrop-blur-sm">
                  {(room.phase === 'voting' || room.phase === 'results') ? (
                    <VotingPhase
                      players={alivePlayers}
                      currentPlayer={currentPlayer}
                      showVotingResults={room.showVotingResults}
                      isHost={isHost}
                      myVoteTargetId={room.myVoteTargetId}
                      onVote={vote}
                      onComplete={advancePhase}
                    />
                  ) : actionState.canAct ? (
                    <>
                      <h2 className="mb-4 text-lg font-semibold">
                        {actionState.action === 'mafia'
                          ? 'Select a victim'
                          : actionState.action === 'detective'
                            ? 'Choose who to investigate'
                            : actionState.action === 'doctor'
                              ? 'Choose who to protect'
                              : 'Cast your vote'}
                      </h2>
                      <PlayerList
                        players={alivePlayers}
                        selectable
                        onSelect={handleSelection}
                        disabledIds={actionState.disabledIds}
                        currentPlayerId={currentPlayerId ?? undefined}
                      />
                    </>
                  ) : room.roleActionComplete && currentPlayer && getEffectiveRole(currentPlayer) === 'detective' && room.phase === 'night_detective' && room.detectiveResult !== null ? (
                    <div className="flex min-h-72 flex-col items-center justify-center gap-4 text-center">
                      <div className="text-7xl">{room.detectiveResult ? '🎭' : '🛡️'}</div>
                      <p className="text-sm uppercase tracking-widest text-muted-foreground font-semibold">Investigation Result</p>
                      <h3 className={`text-4xl font-black uppercase tracking-tighter ${room.detectiveResult ? 'text-red-500' : 'text-emerald-500'}`}>
                        {room.detectiveResult ? 'MAFIA' : 'INNOCENT'}
                      </h3>
                      <p className="text-muted-foreground max-w-xs">
                        {room.detectiveResult
                          ? "You've successfully identified a member of the Mafia."
                          : 'This player appears to be a law-abiding citizen.'}
                      </p>
                    </div>
                  ) : (room.phase === 'discussion') ? (
                    <div className="flex min-h-72 flex-col items-center justify-center gap-4 text-center">
                      {room.savedByDoctor ? (
                        <>
                          <Heart className="h-16 w-16 text-emerald-400" />
                          <h2 className="text-xl font-semibold text-emerald-400">The Doctor Saved a Life!</h2>
                          <p className="text-muted-foreground">Someone was targeted by the Mafia, but the Doctor intervened.</p>
                        </>
                      ) : room.eliminatedPlayer ? (
                        <>
                          <Skull className="h-16 w-16 text-red-400" />
                          <h2 className="text-xl font-semibold text-red-400">{room.eliminatedPlayer.name} was eliminated</h2>
                          <p className="text-muted-foreground">The Mafia claimed a victim last night.</p>
                        </>
                      ) : (
                        <>
                          <Check className="h-16 w-16 text-blue-400" />
                          <h2 className="text-xl font-semibold text-blue-400">Peaceful Night</h2>
                          <p className="text-muted-foreground">No one was eliminated.</p>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="flex min-h-72 flex-col items-center justify-center gap-4 text-center">
                      <Loader2 className="h-10 w-10 animate-spin text-primary" />
                      <div>
                        <h2 className="text-xl font-semibold">Waiting on the server</h2>
                        <p className="mt-2 text-muted-foreground">
                          {currentPlayer?.isAlive === false
                            ? 'You have been eliminated and are now observing.'
                            : 'This phase belongs to another role or other players still need to act.'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div className="rounded-3xl border border-border/50 bg-card/40 p-6 backdrop-blur-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-lg font-semibold">Players</h2>
                      {isHost && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowHostRoles(!showHostRoles)}
                          className="gap-1.5 text-xs text-muted-foreground"
                        >
                          {showHostRoles ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {showHostRoles ? 'Hide' : 'Roles'}
                        </Button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {participants.map((player: Player) => {
                        const effectiveRole = getEffectiveRole(player);
                        const roleInfo = ROLE_INFO[effectiveRole];
                        return (
                        <div key={player.id} className={cn(
                          'flex items-center justify-between rounded-xl border px-3 py-2',
                          !player.isAlive ? 'border-border/20 bg-muted/10 opacity-60' : 'border-border/40 bg-muted/20',
                        )}>
                          <div>
                            <p className={player.isAlive ? 'font-medium' : 'font-medium line-through text-muted-foreground'}>
                              {player.name}
                              {player.id === currentPlayerId ? ' (You)' : ''}
                            </p>
                            <div className="flex items-center gap-2">
                              <p className="text-xs text-muted-foreground">{player.connected ? 'Online' : 'Offline'}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {room.phase === 'voting' && player.votes > 0 && (
                              <span className="text-xs text-primary font-semibold">{player.votes}v</span>
                            )}
                            <AnimatePresence>
                              {isHost && showHostRoles && player.roleKnown ? (
                                <motion.span
                                  initial={{ opacity: 0, x: 10 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  exit={{ opacity: 0, x: 10 }}
                                  className={cn(
                                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                                    effectiveRole === 'mafia' && 'bg-red-500/20 text-red-400',
                                    effectiveRole === 'doctor' && 'bg-emerald-500/20 text-emerald-400',
                                    effectiveRole === 'detective' && 'bg-blue-500/20 text-blue-400',
                                    effectiveRole === 'villager' && 'bg-amber-500/20 text-amber-400',
                                    effectiveRole === 'doppelganger' && 'bg-purple-500/20 text-purple-400',
                                    effectiveRole === 'spectator' && 'bg-gray-500/20 text-gray-400',
                                  )}
                                >
                                  <span>{roleInfo.icon}</span>
                                  {roleInfo.name}
                                </motion.span>
                              ) : (
                                <span className="text-xs text-muted-foreground">{player.isAlive ? 'Alive' : 'Dead'}</span>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                        );
                      })}
                    </div>
                    {isHost && showHostRoles && (
                      <div className="mt-4 pt-3 border-t border-border/30">
                        <p className="text-xs font-semibold text-muted-foreground mb-2">Role Summary</p>
                        <div className="grid grid-cols-2 gap-1 text-xs">
                          {(['mafia', 'doctor', 'detective', 'villager'] as const).map((role) => {
                            const alive = participants.filter((p) => getEffectiveRole(p) === role && p.isAlive).length;
                            const total = participants.filter((p) => getEffectiveRole(p) === role).length;
                            if (total === 0) return null;
                            return (
                              <div key={role} className="flex items-center gap-1 text-muted-foreground">
                                <span>{ROLE_INFO[role].icon}</span>
                                <span>{alive}/{total}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {isHost && room.nightActions && (room.phase === 'night_mafia' || room.phase === 'night_detective' || room.phase === 'night_doctor') && (
                    <div className="rounded-3xl border border-indigo-500/30 bg-indigo-500/10 p-4">
                      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-indigo-300">Night Actions</p>
                      <div className="space-y-2 text-sm">
                        {room.nightActions.mafiaTarget && (() => {
                          const target = room.players.find(p => p.id === room.nightActions?.mafiaTarget);
                          return (
                            <div className="flex items-center gap-2 text-red-400">
                              <span>🎭</span>
                              <span>Mafia → <strong>{target?.name ?? '???'}</strong></span>
                            </div>
                          );
                        })()}
                        {room.nightActions.detectiveTarget && (() => {
                          const target = room.players.find(p => p.id === room.nightActions?.detectiveTarget);
                          return (
                            <div className="flex items-center gap-2 text-blue-400">
                              <span>🔍</span>
                              <span>Detective → <strong>{target?.name ?? '???'}</strong></span>
                            </div>
                          );
                        })()}
                        {room.nightActions.doctorTarget && (() => {
                          const target = room.players.find(p => p.id === room.nightActions?.doctorTarget);
                          return (
                            <div className="flex items-center gap-2 text-emerald-400">
                              <span>⚕️</span>
                              <span>Doctor → <strong>{target?.name ?? '???'}</strong></span>
                            </div>
                          );
                        })()}
                        {!room.nightActions.mafiaTarget && !room.nightActions.detectiveTarget && !room.nightActions.doctorTarget && (
                          <p className="text-xs text-muted-foreground italic">Waiting for actions...</p>
                        )}
                      </div>
                    </div>
                  )}

                  {isHost && (
                    <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Crown className="h-4 w-4 text-amber-400" />
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-300">Host Controls</p>
                      </div>
                      <Button
                        size="lg"
                        onClick={advancePhase}
                        className="w-full gap-2 rounded-2xl bg-primary text-primary-foreground shadow-lg"
                      >
                        {advanceLabel}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              </motion.div>
              )}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
