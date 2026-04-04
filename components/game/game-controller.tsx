'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';
import { generateRoomCode, Player, GameRoom, Role, getEffectiveRole, NightStep, GameMessage } from '@/lib/game-types';
import { createHostTokenClient, useRoomSync } from '@/hooks/use-room-sync';
import { LobbyScreen } from './lobby-screen';
import { DoppelgangerPhase } from './doppelganger-phase';
import { RoleReveal } from './role-reveal';
import { NightPhase } from './night-phase';
import { DayPhase } from './day-phase';
import { VotingPhase } from './voting-phase';
import { GameOver } from './game-over';
import { PhaseIndicator } from './phase-indicator';
import { PersonalRoleView } from './personal-role-view';
import { Button } from '@/components/ui/button';
import { Crown } from 'lucide-react';

const MessageLog = dynamic(() => import('./message-log').then((mod) => mod.MessageLog), { ssr: false });
const HostView = dynamic(() => import('./host-view').then((mod) => mod.HostView), { ssr: false });

const PLAYER_ID_KEY = 'mafia_player_id';
const ROOM_CODE_KEY = 'mafia_room_code';
const HOST_TOKEN_KEY = 'mafia_host_token';

const createInitialRoom = (): GameRoom => ({
  code: '',
  hostId: '',
  players: [],
  phase: 'lobby',
  round: 1,
  mafiaTarget: null,
  doctorSave: null,
  lastDoctorSave: null,
  detectiveInquiry: null,
  detectiveResult: null,
  eliminatedPlayer: null,
  savedByDoctor: false,
  winner: null,
  messages: [],
  includeDoppelganger: true,
  allowMultipleDoctors: false,
  allowMultipleDetectives: false,
  mafiaCount: 1,
  doctorCount: 1,
  detectiveCount: 1,
  doppelgangerTargetChosen: false,
  nightStep: 'mafia',
  roleActionComplete: false,
  showVotingResults: false,
  version: 0,
  updatedAt: new Date(0).toISOString(),
});


export function GameController() {
  const {
    fetchRoom,
    createRoom,
    replaceRoom,
    joinRoom,
    leaveRoom,
    sendSeenRole,
    sendVote,
    sendNightAction,
    subscribeToRoom,
    stopRealtime,
  } = useRoomSync();
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
  const [isRejoining, setIsRejoining] = useState(false);
  const [showHostView, setShowHostView] = useState(false);

  const [pendingInheritance, setPendingInheritance] = useState<{
    doppelgangerId: string;
    deadPlayerId: string;
  } | null>(null);
  const hostTokenRef = useRef<string | null>(null);
  const roomVersionRef = useRef(0);

  const currentPlayer = room?.players.find((p) => p.id === currentPlayerId);
  const isHost = room ? room.hostId === currentPlayerId : false;

  // Initialize state from localStorage on mount
  useEffect(() => {
    const savedPlayerId = localStorage.getItem(PLAYER_ID_KEY);
    const savedRoomCode = localStorage.getItem(ROOM_CODE_KEY);
    const savedHostToken = localStorage.getItem(HOST_TOKEN_KEY);
    
    if (savedPlayerId) {
      setCurrentPlayerId(savedPlayerId);
    }
    if (savedHostToken) {
      hostTokenRef.current = savedHostToken;
    }

    if (savedRoomCode) {
      const rejoin = async () => {
        setIsRejoining(true);
        try {
          const remoteRoom = await fetchRoom(savedRoomCode);
          roomVersionRef.current = remoteRoom.version;
          setRoom(remoteRoom);
        } catch (e) {
          console.error('Failed to rejoin room', e);
          localStorage.removeItem(ROOM_CODE_KEY);
        } finally {
          setIsRejoining(false);
        }
      };
      void rejoin();
    }
  }, [fetchRoom]);


  // Save state to localStorage
  useEffect(() => {
    if (currentPlayerId) {
      localStorage.setItem(PLAYER_ID_KEY, currentPlayerId);
    }
    if (room?.code) {
      localStorage.setItem(ROOM_CODE_KEY, room.code);
    } else {
      localStorage.removeItem(ROOM_CODE_KEY);
    }
  }, [currentPlayerId, room?.code]);

  useEffect(() => {
    if (!room?.code) {
      stopRealtime();
      return;
    }

    return subscribeToRoom(
      room.code,
      (remoteRoom) => {
        setRoom((previous) => {
          if (!previous) return remoteRoom;
          if (remoteRoom.version > previous.version) {
            roomVersionRef.current = remoteRoom.version;
            console.log(`[GameLog] Room updated to version ${remoteRoom.version}. Phase: ${remoteRoom.phase}`);
            return remoteRoom;
          }
          return previous;
        });
      },
      (error) => {
        console.error('Realtime sync failed', error);
      }
    );
  }, [room?.code, stopRealtime, subscribeToRoom]);

  const buildMessage = useCallback((text: string, type: GameMessage['type']): GameMessage => {
    return {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text,
      type,
    };
  }, []);

  const pushHostRoom = useCallback(
    async (nextRoom: GameRoom) => {
      const hostToken = hostTokenRef.current;
      if (!hostToken) {
        throw new Error('Missing host token');
      }

      try {
        const syncedRoom = await replaceRoom({
          room: nextRoom,
          hostToken,
          expectedVersion: roomVersionRef.current,
        });
        roomVersionRef.current = syncedRoom.version;
        setRoom(syncedRoom);
      } catch (error) {
        const knownError = error as Error & { status?: number; room?: GameRoom };
        if (knownError.status === 409 && knownError.room) {
          roomVersionRef.current = knownError.room.version;
          setRoom(knownError.room);
        }
        throw error;
      }
    },
    [replaceRoom]
  );

  const checkWinCondition = useCallback(
    (players: Player[]): 'mafia' | 'villagers' | 'doppelganger' | null => {
      const aliveMafia = players.filter(
        (p: Player) => p.isAlive && getEffectiveRole(p) === 'mafia'
      ).length;
      const aliveNonMafia = players.filter(
        (p: Player) => p.isAlive && getEffectiveRole(p) !== 'mafia'
      ).length;

      if (aliveMafia === 0) return 'villagers';
      if (aliveMafia >= aliveNonMafia) return 'mafia';
      return null;
    },
    []
  );

  const handleCreateRoom = useCallback(
    (hostName: string, settings: { includeDoppelganger: boolean; allowMultipleDoctors: boolean; allowMultipleDetectives: boolean }) => {
      void (async () => {
        try {
          const playerId = `host-${Date.now()}`;
          const hostToken = createHostTokenClient();
          const draftRoom: Omit<GameRoom, 'version' | 'updatedAt'> = {
            ...createInitialRoom(),
            code: generateRoomCode(),
            hostId: playerId,
            players: [], // Host is a spectator and not in the players list
            ...settings,
            mafiaCount: 1, // Default, will be recalculated on start
            doctorCount: 1,
            detectiveCount: 1,
          };
// ... rest of handleCreateRoom


          const createdRoom = await createRoom({
            room: draftRoom,
            hostToken,
          });

          hostTokenRef.current = hostToken;
          roomVersionRef.current = createdRoom.version;
          localStorage.setItem(HOST_TOKEN_KEY, hostToken);
          setRoom(createdRoom);
          setCurrentPlayerId(playerId);
        } catch (error) {
          console.error('Failed to create room', error);
          alert('Unable to create room right now. Please try again.');
        }
      })();
    },
    [createRoom]
  );

  const handleJoinRoom = useCallback(
    async (code: string, playerName: string) => {
      try {
        const joined = await joinRoom(code, playerName);
        if (!joined.playerId) {
          alert('Could not join this room.');
          return;
        }
        roomVersionRef.current = joined.room.version;
        setRoom(joined.room);
        setCurrentPlayerId(joined.playerId);
      } catch (e) {
        console.error('Failed to join room', e);
        alert('An error occurred while joining the room.');
      }
    },
    [joinRoom]
  );

  const handleLeaveRoom = useCallback(() => {
    if (!currentPlayerId || !room) return;

    void leaveRoom(room.code, currentPlayerId).catch((error) => {
      console.error('Failed to leave room', error);
    });

    if (room.hostId === currentPlayerId) {
      localStorage.removeItem(HOST_TOKEN_KEY);
      hostTokenRef.current = null;
    }

    setCurrentPlayerId(null);
    setRoom(null);
    stopRealtime();
  }, [currentPlayerId, leaveRoom, room, stopRealtime]);

  const handleKickPlayer = useCallback((playerId: string) => {
    setRoom((prev) => {
      if (!prev) return prev;
      const updatedRoom = {
        ...prev,
        players: prev.players.filter((p) => p.id !== playerId),
      };
      void pushHostRoom(updatedRoom).catch((error) => {
        console.error('Failed to kick player', error);
      });
      return updatedRoom;
    });
  }, [pushHostRoom]);

  const assignRoles = useCallback(
    (
      players: Player[],
      settings: {
        includeDoppelganger: boolean;
        allowMultipleDoctors: boolean;
        allowMultipleDetectives: boolean;
      }
    ): { players: Player[]; roleCounts: { mafia: number; doctor: number; detective: number } } => {
      const playerCount = players.length;
      
      // Mafia: range between floor(count / 6) and floor(count / 4)
      const minMafia = Math.max(1, Math.floor(playerCount / 6));
      const maxMafia = Math.max(1, Math.floor(playerCount / 4));
      const actualMafiaCount = Math.floor(Math.random() * (maxMafia - minMafia + 1)) + minMafia;

      // Doctors: 1, or 1-2 (random) if multiple enabled. 1-3 for larger groups
      const docMax = settings.allowMultipleDoctors ? (playerCount >= 20 ? 3 : 2) : 1;
      const actualDoctorCount = settings.allowMultipleDoctors 
        ? Math.floor(Math.random() * docMax) + 1 
        : 1;

      const detMax = settings.allowMultipleDetectives ? (playerCount >= 20 ? 3 : 2) : 1;
      const actualDetectiveCount = settings.allowMultipleDetectives 
        ? Math.floor(Math.random() * detMax) + 1 
        : 1;

      const roles: Role[] = [
        ...Array(actualMafiaCount).fill('mafia' as Role),
        ...Array(actualDoctorCount).fill('doctor' as Role),
        ...Array(actualDetectiveCount).fill('detective' as Role),
      ];

      // Add doppelganger if enabled and enough players
      if (settings.includeDoppelganger && playerCount >= roles.length + 1) {
        roles.push('doppelganger' as Role);
      }

      // Fill rest with villagers
      while (roles.length < playerCount) {
        roles.push('villager' as Role);
      }

      // Shuffle roles
      for (let i = roles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [roles[i], roles[j]] = [roles[j], roles[i]];
      }

      const assignedPlayers = players.map((player, index) => ({
        ...player,
        role: roles[index],
        originalRole: roles[index],
        inheritedRole: null,
        linkedPlayerId: null,
        hasSeenRole: false,
      }));

      return {
        players: assignedPlayers,
        roleCounts: {
          mafia: actualMafiaCount,
          doctor: actualDoctorCount,
          detective: actualDetectiveCount,
        }
      };
    },
    []
  );


  const handleStartGame = useCallback(() => {
    if (!room) return;
    
    // Role counts will be randomly determined during assignment
    const { players: assignedPlayers, roleCounts } = assignRoles(room.players, {
      includeDoppelganger: room.includeDoppelganger,
      allowMultipleDoctors: room.allowMultipleDoctors,
      allowMultipleDetectives: room.allowMultipleDetectives,
    });
    
    const hasDoppelganger = assignedPlayers.some((p) => p.role === 'doppelganger');

    setRoom((prev) => {
      if (!prev) return prev;
      const updatedRoom = {
        ...prev,
        players: assignedPlayers,
        mafiaCount: roleCounts.mafia,
        doctorCount: roleCounts.doctor,
        detectiveCount: roleCounts.detective,
        phase: hasDoppelganger ? ('doppelganger' as const) : ('roleReveal' as const),
        round: 1,
        messages: [
          buildMessage('The game has begun!', 'info'),
        ],
      };

      void pushHostRoom(updatedRoom).catch((error) => {
        console.error('Failed to start game', error);
      });
      return updatedRoom;
    });
  }, [room, assignRoles, buildMessage, pushHostRoom]);

  const handleDoppelgangerChoice = useCallback((targetId: string) => {
    setRoom((prev) => {
      if (!prev) return prev;
      const updatedPlayers = prev.players.map((p) =>
        p.role === 'doppelganger' ? { ...p, linkedPlayerId: targetId } : p
      );
      
      const updatedRoom = {
        ...prev,
        players: updatedPlayers,
        phase: 'roleReveal' as const,
        doppelgangerTargetChosen: true,
        messages: [...prev.messages, buildMessage('The Doppelganger has chosen their link...', 'doppelganger')],
      };

      void pushHostRoom(updatedRoom).catch((error) => {
        console.error('Failed to sync doppelganger choice', error);
      });

      return updatedRoom;
    });
  }, [buildMessage, pushHostRoom]);

  const handleSeenRole = useCallback((playerId: string) => {
    if (!room?.code) return;
    void sendSeenRole(room.code, playerId).then((nextRoom) => {
      roomVersionRef.current = nextRoom.version;
      setRoom(nextRoom);
    }).catch((error) => {
      console.error('Failed to sync role seen status', error);
    });
  }, [room?.code, sendSeenRole]);

  const handleRoleRevealComplete = useCallback(() => {
    setRoom((prev) => {
      if (!prev) return null;
      const updatedRoom = {
        ...prev,
        phase: 'night' as const,
        messages: [...prev.messages, buildMessage('Night falls...', 'info')],
      };
      void pushHostRoom(updatedRoom).catch((error) => {
        console.error('Failed to sync role reveal complete', error);
      });

      return updatedRoom;
    });
  }, [buildMessage, pushHostRoom]);

  const handleRoleInheritance = useCallback(
    (deadPlayerId: string, updatedPlayers: Player[]) => {
      const doppelganger = updatedPlayers.find(
        (p) => p.originalRole === 'doppelganger' && p.linkedPlayerId === deadPlayerId && p.isAlive
      );

      if (doppelganger && !doppelganger.inheritedRole) {
        const deadPlayer = updatedPlayers.find((p) => p.id === deadPlayerId);
        if (deadPlayer) {
          const inheritedRole = deadPlayer.originalRole === 'doppelganger' 
            ? 'villager' 
            : deadPlayer.originalRole;
          
          // Update the doppelganger's role
          const newPlayers = updatedPlayers.map((p) =>
            p.id === doppelganger.id
              ? { ...p, role: inheritedRole, inheritedRole }
              : p
          );

          setPendingInheritance({
            doppelgangerId: doppelganger.id,
            deadPlayerId: deadPlayerId,
          });

          return newPlayers;
        }
      }
      return updatedPlayers;
    },
    []
  );

  const handleNightAction = useCallback((actionType: 'mafia' | 'doctor' | 'detective', targetId: string | null) => {
    if (!room?.code || !currentPlayerId) return;
    console.log(`[GameLog] Player ${currentPlayerId} performing night action: ${actionType} on ${targetId}`);
    void sendNightAction(room.code, currentPlayerId, actionType, targetId).then((nextRoom) => {
      roomVersionRef.current = nextRoom.version;
      setRoom(nextRoom);
    }).catch((error) => {
      console.error('Failed to sync night action', error);
    });
  }, [currentPlayerId, room?.code, sendNightAction]);

  const handleNightComplete = useCallback(
    (
      mafiaTarget: string | null,
      doctorSave: string | null,
      detectiveInquiry: string | null
    ) => {
      setRoom((prev) => {
        if (!prev) return null;

        const updatedMessages = [...prev.messages];
        let eliminated: Player | null = null;
        let savedByDoctor = false;

        // Calculate results
        if (mafiaTarget) {
          if (mafiaTarget === doctorSave) {
            savedByDoctor = true;
            updatedMessages.push(buildMessage('The Doctor saved someone tonight!', 'save'));
          } else {
            const victim = prev.players.find((p) => p.id === mafiaTarget);
            if (victim) {
              eliminated = victim;
              updatedMessages.push(buildMessage(`${victim.name} was eliminated during the night.`, 'death'));
            }
          }
        }

        const detectiveResult = detectiveInquiry
          ? getEffectiveRole(prev.players.find((p) => p.id === detectiveInquiry)!) ===
            'mafia'
          : null;

        let updatedPlayers = prev.players.map((p) => {
          if (eliminated && p.id === eliminated.id) {
            return { ...p, isAlive: false };
          }
          return p;
        });

        // Handle doppelganger inheritance if someone was eliminated
        if (eliminated) {
          const inheritedBefore = prev.players.some(
            (player) => player.originalRole === 'doppelganger' && Boolean(player.inheritedRole)
          );
          updatedPlayers = handleRoleInheritance(eliminated.id, updatedPlayers);
          const inheritedAfter = updatedPlayers.some(
            (player) => player.originalRole === 'doppelganger' && Boolean(player.inheritedRole)
          );
          if (!inheritedBefore && inheritedAfter) {
            updatedMessages.push(buildMessage('The Doppelganger has inherited a new role...', 'doppelganger'));
          }
        }

        const nextPhase = checkWinCondition(updatedPlayers);
        if (!nextPhase) {
          updatedMessages.push(buildMessage('Sun rises... A new day begins.', 'info'));
        }

        const updatedRoom: GameRoom = {
          ...prev,
          players: updatedPlayers,
          phase: nextPhase ? 'gameOver' : 'day',
          winner: nextPhase,
          round: prev.round,
          mafiaTarget,
          doctorSave,
          lastDoctorSave: doctorSave,
          detectiveInquiry,
          detectiveResult,
          savedByDoctor,
          eliminatedPlayer: eliminated,
          messages: updatedMessages,
          nightStep: 'mafia' as const, // Reset for next night
          roleActionComplete: false,
        };

        void pushHostRoom(updatedRoom).catch((error) => {
          console.error('Failed to sync night complete', error);
        });

        return updatedRoom;
      });
    },
    [buildMessage, checkWinCondition, handleRoleInheritance, pushHostRoom]
  );

  const handleNightNextStep = useCallback(() => {
    setRoom((prev) => {
      if (!prev) return prev;
      
      const getNext = (current: NightStep): NightStep => {
        if (current === 'mafia') return 'doctor';
        if (current === 'doctor') return 'detective';
        return 'complete';
      };

      let candidate = getNext(prev.nightStep);
      
      // Auto-skip logic: keep going to next step if the role is dead
      while (candidate !== 'complete') {
        const roleAlive = prev.players.some(p => p.isAlive && getEffectiveRole(p) === (candidate as Role));
        if (roleAlive) break;
        
        console.log(`[GameLog] Skipping dead role: ${candidate}`);
        candidate = getNext(candidate);
      }

      if (candidate === 'complete') {
        console.log('[GameLog] Night steps reached completion state');
      } else {
        console.log(`[GameLog] Advancing to night step: ${candidate}`);
      }

      const updatedRoom = {
        ...prev,
        nightStep: candidate,
        roleActionComplete: false,
        messages: candidate !== 'complete' 
          ? [...prev.messages, buildMessage(`The ${candidate.charAt(0).toUpperCase() + candidate.slice(1)} is waking up...`, 'info')]
          : prev.messages,
      };

      void pushHostRoom(updatedRoom).catch((error) => {
        console.error('Failed to sync night step', error);
      });

      return updatedRoom;
    });
  }, [pushHostRoom, buildMessage]);

  // Effect to handle Night Phase transitions (Auto-skip and Completion)
  useEffect(() => {
    if (room?.phase === 'night' && isHost) {
      const { nightStep, players, mafiaTarget, doctorSave, detectiveInquiry } = room;
      
      // If the night steps are complete, finalize the phase
      if (nightStep === 'complete') {
        console.log('[GameLog] Night steps are complete. Finalizing night phase.');
        handleNightComplete(mafiaTarget, doctorSave, detectiveInquiry);
        return;
      }

      // Check if the current role is alive. If not, auto-skip.
      const isAlive = players.some(p => p.isAlive && getEffectiveRole(p) === (nightStep as Role));
      if (!isAlive) {
        console.log(`[GameLog] Current role ${nightStep} is dead. Auto-skipping...`);
        handleNightNextStep();
      }
    }
  }, [
    room?.phase, 
    room?.nightStep, 
    room?.players, 
    room?.mafiaTarget,
    room?.doctorSave,
    room?.detectiveInquiry,
    isHost, 
    handleNightNextStep, 
    handleNightComplete
  ]);

  const handleStartVoting = useCallback(() => {
    setRoom((prev) => {
      if (!prev) return prev;
      const updatedRoom = {
        ...prev,
        phase: 'voting' as const,
        messages: [...prev.messages, buildMessage('Voting has begun. Who will be eliminated?', 'vote')],
      };
      void pushHostRoom(updatedRoom).catch((error) => {
        console.error('Failed to sync start voting', error);
      });

      return updatedRoom;
    });
  }, [buildMessage, pushHostRoom]);

  const handleVote = useCallback((targetId: string | 'skip') => {
    if (!room?.code || !currentPlayerId) return;
    console.log(`[GameLog] Player ${currentPlayerId} casting vote for: ${targetId}`);
    void sendVote(room.code, currentPlayerId, targetId).then((nextRoom) => {
      roomVersionRef.current = nextRoom.version;
      setRoom(nextRoom);
    }).catch((error) => {
      console.error('Failed to sync vote', error);
    });
  }, [currentPlayerId, room?.code, sendVote]);

  const handleFinishVoting = useCallback(() => {
    setRoom((prev) => {
      if (!prev) return prev;
      const updatedRoom = { ...prev, showVotingResults: true };
      void pushHostRoom(updatedRoom).catch((error) => {
        console.error('Failed to sync finish voting', error);
      });

      return updatedRoom;
    });
  }, [pushHostRoom]);

  const handleVotingComplete = useCallback(
    (eliminatedId: string | null) => {
      setRoom((prev) => {
        if (!prev) return prev;
        
        const updatedMessages = [...prev.messages];
        let eliminated: Player | null = null;

        if (eliminatedId) {
          const victim = prev.players.find((p) => p.id === eliminatedId);
          if (victim) {
            eliminated = victim;
            updatedMessages.push(buildMessage(`${victim.name} was eliminated by the town vote.`, 'death'));
          }
        } else {
          updatedMessages.push(buildMessage('The town decided not to eliminate anyone today.', 'info'));
        }

        let updatedPlayers = prev.players.map((p) => {
          if (eliminated && p.id === eliminated.id) {
            return { ...p, isAlive: false, votes: 0 };
          }
          return { ...p, votes: 0, hasVoted: false }; // Reset votes for next round
        });

        if (eliminated) {
          updatedPlayers = handleRoleInheritance(eliminated.id, updatedPlayers);
        }

        const winner = checkWinCondition(updatedPlayers);

        const updatedRoom: GameRoom = {
          ...prev,
          players: updatedPlayers,
          phase: winner ? 'gameOver' : 'night',
          round: winner ? prev.round : prev.round + 1,
          eliminatedPlayer: eliminated,
          winner,
          messages: updatedMessages,
          showVotingResults: false,
          nightStep: 'mafia',
          mafiaTarget: null,
          doctorSave: null,
          detectiveInquiry: null,
          detectiveResult: null,
          roleActionComplete: false,
          savedByDoctor: false,
        };

        console.log(`[GameLog] Voting complete. Next phase: ${updatedRoom.phase}. Round: ${updatedRoom.round}`);
        
        void pushHostRoom(updatedRoom).catch((error) => {
          console.error('Failed to sync voting complete', error);
        });

        return updatedRoom;
      });
    },
    [buildMessage, checkWinCondition, handleRoleInheritance, pushHostRoom]
  );

  const handlePlayAgain = useCallback(() => {
    setRoom((prev) => {
      if (!prev) return null;
      const updatedRoom: GameRoom = {
        ...prev,
        phase: 'lobby',
        round: 1,
        winner: null,
        mafiaTarget: null,
        doctorSave: null,
        lastDoctorSave: null,
        detectiveInquiry: null,
        detectiveResult: null,
        eliminatedPlayer: null,
        savedByDoctor: false,
        doppelgangerTargetChosen: false,
        nightStep: 'mafia',
        roleActionComplete: false,
        showVotingResults: false,
        messages: [
          buildMessage('A new game has been started!', 'info'),
        ],
        players: prev.players.map((p) => ({
          ...p,
          role: 'villager' as Role,
          originalRole: 'villager' as Role,
          inheritedRole: null,
          linkedPlayerId: null,
          isAlive: true,
          votes: 0,
          hasSeenRole: false,
          hasVoted: false,
          isReady: false,
        })),
        // Preserve all settings:
        includeDoppelganger: prev.includeDoppelganger,
        allowMultipleDoctors: prev.allowMultipleDoctors,
        allowMultipleDetectives: prev.allowMultipleDetectives,
        mafiaCount: 1, // Reset to default, will be recalculated
        doctorCount: 1,
        detectiveCount: 1,
      };

      void pushHostRoom(updatedRoom).catch((error) => {
        console.error('Failed to sync play again', error);
      });

      return updatedRoom;
    });
  }, [pushHostRoom, buildMessage]);


  const handleDismissInheritance = useCallback(() => {
    setPendingInheritance(null);
  }, []);

  const doppelganger = room?.players.find((p) => p.originalRole === 'doppelganger');
  const linkedPlayer = room?.players.find((p) => p.id === currentPlayer?.linkedPlayerId);

  return (
    <div className="min-h-screen bg-background">
      {/* Host view toggle */}
      {room && room.phase !== 'lobby' && isHost && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowHostView(true)}
          className="fixed top-4 right-4 z-40 gap-2"
        >
          <Crown className="w-4 h-4 text-amber-400" />
          Host View
        </Button>
      )}

      {/* Host view modal */}
      <AnimatePresence>
        {showHostView && room && (
          <HostView
            players={room.players}
            isHost={isHost}
            onClose={() => setShowHostView(false)}
          />
        )}
      </AnimatePresence>

      {/* Phase indicator */}
      {room && room.phase !== 'lobby' && room.phase !== 'gameOver' && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-30"
        >
          <PhaseIndicator phase={room.phase} round={room.round} />
        </motion.div>
      )}

      {/* Personal role view */}
      {room &&
        currentPlayer &&
        !isHost &&
        room.phase !== 'lobby' &&
        room.phase !== 'doppelganger' &&
        room.phase !== 'roleReveal' &&
        room.phase !== 'gameOver' && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="fixed bottom-4 left-4 w-72 z-30 hidden lg:block"
          >
            <PersonalRoleView
              player={currentPlayer}
              linkedPlayer={linkedPlayer}
              showInheritanceNotification={
                pendingInheritance?.doppelgangerId === currentPlayerId
              }
              onDismissInheritance={handleDismissInheritance}
            />
          </motion.div>
        )}

      {/* Game log */}
      {room && room.phase !== 'lobby' && room.messages.length > 0 && (
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="fixed bottom-4 right-4 w-80 z-30 hidden lg:block"
        >
          <MessageLog messages={room.messages} />
        </motion.div>
      )}

      {/* Main content */}
      <main className="container mx-auto px-4 py-20 min-h-screen flex items-center justify-center">
        <AnimatePresence mode="wait">
          {isRejoining && (
            <motion.div
              key="rejoining"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4"
            >
              <div className="text-6xl animate-bounce">🎭</div>
              <p className="text-xl font-medium">Reconnecting to your game...</p>
              <div className="flex gap-1">
                <motion.div
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ repeat: Infinity, duration: 1.5, delay: 0 }}
                  className="w-1 h-1 bg-primary rounded-full"
                />
                <motion.div
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }}
                  className="w-1 h-1 bg-primary rounded-full"
                />
                <motion.div
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }}
                  className="w-1 h-1 bg-primary rounded-full"
                />
              </div>
            </motion.div>
          )}

          {!isRejoining && (!room || room.phase === 'lobby') && (

            <motion.div
              key="lobby"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <LobbyScreen
                room={room}
                currentPlayerId={currentPlayerId}
                onCreateRoom={handleCreateRoom}
                onJoinRoom={handleJoinRoom}
                onStartGame={handleStartGame}
                onLeaveRoom={handleLeaveRoom}
                onKickPlayer={handleKickPlayer}
              />
            </motion.div>
          )}

          {room && room.phase === 'doppelganger' && doppelganger && (
            <motion.div
              key="doppelganger"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <DoppelgangerPhase
                players={room.players}
                doppelganger={doppelganger}
                currentPlayer={currentPlayer}
                onComplete={handleDoppelgangerChoice}
              />
            </motion.div>
          )}

          {room && room.phase === 'roleReveal' && (
            <motion.div
              key="role-reveal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <RoleReveal
                players={room.players}
                currentPlayer={currentPlayer}
                hostId={room.hostId}
                onSeenRole={handleSeenRole}
                onComplete={handleRoleRevealComplete}
              />
            </motion.div>
          )}

          {room && room.phase === 'night' && (
            <motion.div
              key="night"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <NightPhase
                players={room.players}
                currentPlayer={currentPlayer}
                isHost={isHost}
                lastDoctorSave={room.lastDoctorSave}
                nightStep={room.nightStep}
                detectiveResult={room.detectiveResult}
                roleActionComplete={room.roleActionComplete}
                onAction={handleNightAction}
                onNextStep={handleNightNextStep}
                onComplete={handleNightComplete}
              />
            </motion.div>
          )}

          {room && room.phase === 'day' && (
            <motion.div
              key="day"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <DayPhase
                players={room.players}
                currentPlayer={currentPlayer}
                isHost={isHost}
                eliminatedPlayer={room.eliminatedPlayer}
                savedByDoctor={room.savedByDoctor}
                round={room.round}
                onStartVoting={handleStartVoting}
              />
            </motion.div>
          )}

          {room && room.phase === 'voting' && (
            <motion.div
              key="voting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <VotingPhase
                players={room.players}
                currentPlayer={currentPlayer}
                isHost={isHost}
                showVotingResults={room.showVotingResults}
                onVote={handleVote}
                onFinishVoting={handleFinishVoting}
                onComplete={handleVotingComplete}
              />
            </motion.div>
          )}

          {room && room.phase === 'gameOver' && room.winner && (
            <motion.div
              key="game-over"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <GameOver
                winner={room.winner}
                players={room.players}
                onPlayAgain={handlePlayAgain}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
