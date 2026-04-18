'use client';

import type { GameRoom, ServerClientGameState } from '@/lib/game-types';
import { generateRoomCode, toGameRoom } from '@/lib/game-types';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

const STORAGE_KEYS = {
  roomId: 'mafia_room_code',
  playerId: 'mafia_player_id',
  playerName: 'mafia_player_name',
  sessionToken: 'mafia_session_token',
} as const;

type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

type StateUpdatePayload = {
  roomId: string;
  version: number;
  playerId?: string;
  sessionToken?: string;
  state: ServerClientGameState;
};

type ActionRejectedPayload = {
  roomId?: string;
  code: string;
  message: string;
};

type GameOverPayload = {
  roomId: string;
  version: number;
  winner: 'mafia' | 'town';
};

const getServerUrl = () =>
  process.env.NEXT_PUBLIC_GAME_SERVER_URL?.trim() || 'http://localhost:3001';

const loadStoredSession = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  const roomId = window.localStorage.getItem(STORAGE_KEYS.roomId);
  const playerId = window.localStorage.getItem(STORAGE_KEYS.playerId);
  const playerName = window.localStorage.getItem(STORAGE_KEYS.playerName);
  const sessionToken = window.localStorage.getItem(STORAGE_KEYS.sessionToken);

  if (!roomId || !playerName) {
    return null;
  }

  return { roomId, playerId: playerId ?? undefined, playerName, sessionToken: sessionToken ?? undefined };
};

const persistSession = (input: { roomId: string; playerId: string; playerName: string; sessionToken: string }) => {
  window.localStorage.setItem(STORAGE_KEYS.roomId, input.roomId);
  window.localStorage.setItem(STORAGE_KEYS.playerId, input.playerId);
  window.localStorage.setItem(STORAGE_KEYS.playerName, input.playerName);
  window.localStorage.setItem(STORAGE_KEYS.sessionToken, input.sessionToken);
};

const clearStoredSession = () => {
  window.localStorage.removeItem(STORAGE_KEYS.roomId);
  window.localStorage.removeItem(STORAGE_KEYS.playerId);
  window.localStorage.removeItem(STORAGE_KEYS.playerName);
  window.localStorage.removeItem(STORAGE_KEYS.sessionToken);
};

export function useGameSocket() {
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);
  const socketRef = useRef<Socket | null>(null);
  const rejoinRef = useRef<ReturnType<typeof loadStoredSession>>(null);
  const playerNameRef = useRef<string | null>(null);

  const syncRoom = useCallback((state: ServerClientGameState) => {
    setRoom(toGameRoom(state));
    setRoomId(state.roomId);
  }, []);

  const emitJoin = useCallback(
    (payload: { roomId: string; playerName: string; playerId?: string; sessionToken?: string }) => {
      const socket = socketRef.current;
      if (!socket) {
        throw new Error('Socket not initialized');
      }

      setErrorMessage(null);
      socket.emit('join_room', payload);
    },
    [],
  );

  useEffect(() => {
    const socket = io(getServerUrl(), {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
    });

    socketRef.current = socket;
    rejoinRef.current = loadStoredSession();

    socket.on('connect', () => {
      console.log('[GAME] Socket connected');
      setConnectionStatus('connected');

      if (rejoinRef.current) {
        console.log('[GAME] Attempting to rejoin room:', rejoinRef.current.roomId);
        emitJoin(rejoinRef.current);
      } else {
        setIsHydrating(false);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log('[GAME] Socket disconnected:', reason);
      setConnectionStatus('disconnected');
    });

    socket.io.on('reconnect_attempt', (attempt) => {
      console.log('[GAME] Reconnection attempt:', attempt);
      setConnectionStatus('reconnecting');
    });

    socket.on('state_update', (payload: StateUpdatePayload) => {
      console.log(`[GAME] State update [v${payload.version}]`, {
        roomId: payload.roomId,
        phase: payload.state.phase,
        status: payload.state.status
      });

      if (payload.playerId) {
        setPlayerId(payload.playerId);
      }

      if (payload.sessionToken) {
        setSessionToken(payload.sessionToken);
      }

      const nextPlayerName =
        payload.playerId && payload.state.players[payload.playerId]
          ? payload.state.players[payload.playerId].name
          : playerNameRef.current ?? rejoinRef.current?.playerName ?? null;

      if (nextPlayerName) {
        playerNameRef.current = nextPlayerName;
        setPlayerName(nextPlayerName);
      }

      if (payload.playerId && payload.sessionToken && nextPlayerName) {
        persistSession({
          roomId: payload.roomId,
          playerId: payload.playerId,
          playerName: nextPlayerName,
          sessionToken: payload.sessionToken,
        });
      }

      syncRoom(payload.state);
      setIsHydrating(false);
      rejoinRef.current = null;
    });

    socket.on('action_rejected', (payload: ActionRejectedPayload) => {
      console.error('[GAME] Action rejected:', payload);
      setErrorMessage(payload.message);
      setIsHydrating(false);
    });

    socket.on('game_over', (payload: GameOverPayload) => {
      console.log('[GAME] Game Over! Winner:', payload.winner);
      setRoom((previous) =>
        previous
          ? {
            ...previous,
            phase: 'game_over',
            winner: payload.winner,
          }
          : previous,
      );
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [emitJoin, syncRoom]);

  const createRoom = useCallback(
    (hostName: string) => {
      const nextRoomId = generateRoomCode();
      playerNameRef.current = hostName;
      setPlayerName(hostName);
      emitJoin({ roomId: nextRoomId, playerName: hostName });
      return nextRoomId;
    },
    [emitJoin],
  );

  const joinRoom = useCallback(
    (nextRoomId: string, nextPlayerName: string) => {
      playerNameRef.current = nextPlayerName;
      setPlayerName(nextPlayerName);
      emitJoin({ roomId: nextRoomId.trim().toUpperCase(), playerName: nextPlayerName });
    },
    [emitJoin],
  );

  const leaveRoom = useCallback(() => {
    const socket = socketRef.current;

    if (socket && roomId) {
      socket.emit('leave_room', { roomId });
    }

    clearStoredSession();
    rejoinRef.current = null;
    setRoom(null);
    setRoomId(null);
    setPlayerId(null);
    setPlayerName(null);
    playerNameRef.current = null;
    setSessionToken(null);
    setErrorMessage(null);
  }, [roomId]);

  const startGame = useCallback(() => {
    if (!roomId) return;
    console.log('[GAME] Sending: start_game');
    socketRef.current?.emit('start_game', { roomId });
  }, [roomId]);

  const mafiaKill = useCallback(
    (targetPlayerId: string) => {
      if (!roomId) return;
      console.log('[GAME] Sending: mafia_kill ->', targetPlayerId);
      socketRef.current?.emit('mafia_kill', { roomId, targetPlayerId });
    },
    [roomId],
  );

  const doctorSave = useCallback(
    (targetPlayerId: string) => {
      if (!roomId) return;
      console.log('[GAME] Sending: doctor_save ->', targetPlayerId);
      socketRef.current?.emit('doctor_save', { roomId, targetPlayerId });
    },
    [roomId],
  );

  const vote = useCallback(
    (targetPlayerId: string) => {
      if (!roomId) return;
      console.log('[GAME] Sending: vote ->', targetPlayerId);
      socketRef.current?.emit('vote', { roomId, targetPlayerId });
    },
    [roomId],
  );

  const detectiveInvestigate = useCallback(
    (targetPlayerId: string) => {
      if (!roomId) return;
      console.log('[GAME] Sending: detective_investigate ->', targetPlayerId);
      socketRef.current?.emit('detective_investigate', { roomId, targetPlayerId });
    },
    [roomId],
  );

  const advancePhase = useCallback(() => {
    if (!roomId) return;
    console.log('[GAME] Sending: advance_phase');
    socketRef.current?.emit('advance_phase', { roomId });
  }, [roomId]);

  const playAgain = useCallback(() => {
    if (!roomId) return;
    console.log('[GAME] Sending: play_again');
    socketRef.current?.emit('play_again', { roomId });
  }, [roomId]);

  const currentPlayer = useMemo(
    () => room?.players.find((player) => player.id === playerId) ?? null,
    [playerId, room],
  );

  return {
    room,
    currentPlayer,
    currentPlayerId: playerId,
    playerName,
    roomId,
    sessionToken,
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
    clearError: () => setErrorMessage(null),
  };
}
