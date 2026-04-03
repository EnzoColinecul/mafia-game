'use client';

import { useCallback, useRef } from 'react';
import type { GameRoom } from '@/lib/game-types';

const POLL_INTERVAL_MS = 5000;

async function requestJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => ({}))) as T & { error?: string; room?: GameRoom };

  if (!response.ok) {
    const message = typeof payload?.error === 'string' ? payload.error : `Request failed: ${response.status}`;
    const error = new Error(message) as Error & { status?: number; room?: GameRoom };
    error.status = response.status;
    if (payload.room) {
      error.room = payload.room;
    }
    throw error;
  }

  return payload;
}

export function createHostTokenClient(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${crypto.randomUUID()}-${crypto.randomUUID()}`;
  }

  return `host-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useRoomSync() {
  const pollTimerRef = useRef<number | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const stopRealtime = useCallback(() => {
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  const fetchRoom = useCallback(async (code: string) => {
    return requestJson<GameRoom>(`/api/room?code=${encodeURIComponent(code)}`, {
      method: 'GET',
      cache: 'no-store',
    });
  }, []);

  const createRoom = useCallback(async (input: {
    room: Omit<GameRoom, 'version' | 'updatedAt'>;
    hostToken: string;
  }) => {
    const payload = await requestJson<{ room: GameRoom }>('/api/room', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'create',
        room: input.room,
        hostToken: input.hostToken,
      }),
    });

    return payload.room;
  }, []);

  const replaceRoom = useCallback(async (input: {
    room: GameRoom;
    hostToken: string;
    expectedVersion: number;
  }) => {
    const payload = await requestJson<{ room: GameRoom }>('/api/room', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'replace',
        room: input.room,
        hostToken: input.hostToken,
        expectedVersion: input.expectedVersion,
      }),
    });

    return payload.room;
  }, []);

  const joinRoom = useCallback(async (code: string, playerName: string) => {
    const payload = await requestJson<{ room: GameRoom; playerId: string | null }>('/api/room', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'join',
        code,
        playerName,
      }),
    });

    return payload;
  }, []);

  const leaveRoom = useCallback(async (code: string, playerId: string) => {
    const payload = await requestJson<{ room: GameRoom }>('/api/room', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'leave',
        code,
        playerId,
      }),
    });

    return payload.room;
  }, []);

  const sendSeenRole = useCallback(async (code: string, actorId: string) => {
    const payload = await requestJson<{ room: GameRoom }>(`/api/room?code=${encodeURIComponent(code)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        action: 'seen-role',
        actorId,
      }),
    });

    return payload.room;
  }, []);

  const sendVote = useCallback(async (code: string, actorId: string, targetId: string | 'skip') => {
    const payload = await requestJson<{ room: GameRoom }>(`/api/room?code=${encodeURIComponent(code)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        action: 'vote',
        actorId,
        targetId,
      }),
    });

    return payload.room;
  }, []);

  const sendNightAction = useCallback(
    async (
      code: string,
      actorId: string,
      actionType: 'mafia' | 'doctor' | 'detective',
      targetId: string | null
    ) => {
      const payload = await requestJson<{ room: GameRoom }>(`/api/room?code=${encodeURIComponent(code)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'night-action',
          actorId,
          actionType,
          targetId,
        }),
      });

      return payload.room;
    },
    []
  );

  const subscribeToRoom = useCallback(
    (roomCode: string, onRoom: (room: GameRoom) => void, onError: (error: unknown) => void) => {
      stopRealtime();
      let sseConnected = false;

      const poll = async () => {
        // If SSE already connected, we don't need to poll
        if (sseConnected) return;
        
        try {
          const room = await fetchRoom(roomCode);
          onRoom(room);
        } catch (error) {
          onError(error);
        }
      };

      // Only start polling if SSE is not enabled or after a short delay if SSE hasn't fired
      const useSSE = typeof window !== 'undefined' && 'EventSource' in window && process.env.NEXT_PUBLIC_USE_ROOM_SSE !== '0';
      
      if (!useSSE) {
        pollTimerRef.current = window.setInterval(poll, POLL_INTERVAL_MS);
        void poll();
      } else {
        const eventSource = new EventSource(`/api/room/events?code=${encodeURIComponent(roomCode)}`);

        eventSource.addEventListener('room', (event) => {
          sseConnected = true;
          // When SSE works, stop any fallback polling
          if (pollTimerRef.current) {
            window.clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
          }
          
          try {
            const payload = JSON.parse((event as MessageEvent).data) as { room: GameRoom };
            if (payload.room) {
              onRoom(payload.room);
            }
          } catch (error) {
            onError(error);
          }
        });

        eventSource.onerror = () => {
          // If SSE fails, immediately start polling as a fallback
          if (!pollTimerRef.current && !sseConnected) {
            pollTimerRef.current = window.setInterval(poll, POLL_INTERVAL_MS);
            void poll();
          }
          eventSource.close();
        };

        eventSourceRef.current = eventSource;

        // Safety fallback: if no SSE message within 3s, start polling
        setTimeout(() => {
          if (!sseConnected && !pollTimerRef.current) {
            pollTimerRef.current = window.setInterval(poll, POLL_INTERVAL_MS);
            void poll();
          }
        }, 3000);
      }

      return stopRealtime;
    },
    [fetchRoom, stopRealtime]
  );

  return {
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
  };
}
