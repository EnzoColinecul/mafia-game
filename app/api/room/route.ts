import { NextResponse } from 'next/server';
import { getEffectiveRole, Player } from '@/lib/game-types';
import { gameRoomSchema, patchRoomBodySchema, postRoomBodySchema } from '@/lib/room-schema';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { createStoredRoom, getStoredRoom, patchStoredRoom, replaceStoredRoom } from '@/lib/server/room-store';
import { normalizeRoomCode } from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip') || 'unknown';
}

function tooManyRequests(): NextResponse {
  return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
}

function badRequest(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 400 });
}

function generatePlayerId(): string {
  return `player-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createJoiningPlayer(playerName: string): Player {
  return {
    id: generatePlayerId(),
    name: playerName,
    role: 'villager',
    originalRole: 'villager',
    inheritedRole: null,
    linkedPlayerId: null,
    isAlive: true,
    votes: 0,
    isHost: false,
    hasSeenRole: false,
    hasVoted: false,
    isReady: false,
  };
}

export async function GET(request: Request) {
  const ip = getIp(request);
  if (!(await checkRateLimit({ ip, route: 'room:get', limit: 300 }))) {
    return tooManyRequests();
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (!code) {
    return badRequest('Room code is required');
  }

  const room = await getStoredRoom(code);
  if (!room) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  }

  return NextResponse.json(room, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  const ip = getIp(request);
  if (!(await checkRateLimit({ ip, route: 'room:post', limit: 120 }))) {
    return tooManyRequests();
  }

  const bodyRaw: unknown = await request.json().catch(() => null);
  const parsedBody = postRoomBodySchema.safeParse(bodyRaw);

  if (!parsedBody.success) {
    return badRequest('Invalid request payload');
  }

  const body = parsedBody.data;

  if (body.operation === 'create') {
    const code = normalizeRoomCode(body.room.code);
    const existing = await getStoredRoom(code);
    if (existing) {
      return NextResponse.json({ error: 'Room code already exists' }, { status: 409 });
    }

    const room = await createStoredRoom({
      room: {
        ...body.room,
        code,
      },
      hostToken: body.hostToken,
    });

    return NextResponse.json({ room }, { status: 201 });
  }

  if (body.operation === 'replace') {
    const roomValidation = gameRoomSchema.safeParse(body.room);
    if (!roomValidation.success) {
      return badRequest('Invalid room shape');
    }

    const result = await replaceStoredRoom({
      room: roomValidation.data,
      hostToken: body.hostToken,
      expectedVersion: body.expectedVersion,
    });

    if (result.unauthorized) {
      return NextResponse.json({ error: 'Unauthorized host action' }, { status: 403 });
    }

    if (result.stale) {
      return NextResponse.json({ error: 'Stale room version', room: result.room }, { status: 409 });
    }

    return NextResponse.json({ room: result.room });
  }

  if (body.operation === 'join') {
    const code = normalizeRoomCode(body.code);
    if (!(await checkRateLimit({ ip, route: 'room:join', roomCode: code, limit: 30 }))) {
      return tooManyRequests();
    }

    const current = await getStoredRoom(code);
    if (!current) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    const existingPlayer = current.players.find(
      (player) => player.name.trim().toLowerCase() === body.playerName.trim().toLowerCase()
    );

    if (existingPlayer) {
      return NextResponse.json({ room: current, playerId: existingPlayer.id });
    }

    const nextRoom = await patchStoredRoom({
      code,
      mutate: (room) => ({
        ...room,
        players: [...room.players, createJoiningPlayer(body.playerName.trim())],
      }),
    });

    if (!nextRoom) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    const joinedPlayer = nextRoom.players.find(
      (player) => player.name.trim().toLowerCase() === body.playerName.trim().toLowerCase()
    );

    return NextResponse.json({ room: nextRoom, playerId: joinedPlayer?.id ?? null });
  }

  if (body.operation === 'leave') {
    const code = normalizeRoomCode(body.code);
    if (!(await checkRateLimit({ ip, route: 'room:leave', roomCode: code, limit: 40 }))) {
      return tooManyRequests();
    }

    const nextRoom = await patchStoredRoom({
      code,
      mutate: (room) => {
        const updatedPlayers = room.players.filter((player) => player.id !== body.playerId);

        if (room.hostId === body.playerId && updatedPlayers.length > 0) {
          const [nextHost, ...rest] = updatedPlayers;
          const hostMarked = { ...nextHost, isHost: true };
          return {
            ...room,
            hostId: hostMarked.id,
            players: [hostMarked, ...rest],
          };
        }

        return {
          ...room,
          players: updatedPlayers,
        };
      },
    });

    if (!nextRoom) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    return NextResponse.json({ room: nextRoom });
  }

  return badRequest('Unsupported operation');
}

export async function PATCH(request: Request) {
  const ip = getIp(request);
  if (!(await checkRateLimit({ ip, route: 'room:patch', limit: 240 }))) {
    return tooManyRequests();
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (!code) {
    return badRequest('Room code is required');
  }

  if (!(await checkRateLimit({ ip, route: 'room:patch-room', roomCode: code, limit: 150 }))) {
    return tooManyRequests();
  }

  const bodyRaw: unknown = await request.json().catch(() => null);
  const parsedBody = patchRoomBodySchema.safeParse(bodyRaw);

  if (!parsedBody.success) {
    return badRequest('Invalid patch payload');
  }

  const patchBody = parsedBody.data;

  const nextRoom = await patchStoredRoom({
    code,
    mutate: (room) => {
      const actor = room.players.find((player) => player.id === patchBody.actorId);
      if (!actor) {
        throw new Error('Actor not found');
      }

      if (patchBody.action === 'seen-role') {
        if (room.phase !== 'roleReveal') {
          throw new Error('Invalid phase for seen-role');
        }

        const updatedPlayers = room.players.map((player) =>
          player.id === actor.id ? { ...player, hasSeenRole: true } : player
        );

        const allSeen = updatedPlayers.every((player) => player.hasSeenRole);
        return {
          ...room,
          players: updatedPlayers,
          phase: allSeen ? 'night' : room.phase,
        };
      }

      if (patchBody.action === 'vote') {
        if (room.phase !== 'voting') {
          throw new Error('Invalid phase for vote');
        }

        if (!actor.isAlive || actor.hasVoted) {
          throw new Error('Actor cannot vote');
        }

        if (patchBody.targetId !== 'skip' && !room.players.some((player) => player.id === patchBody.targetId && player.isAlive)) {
          throw new Error('Invalid vote target');
        }

        const updatedPlayers = room.players.map((player) => {
          if (player.id === actor.id) {
            return { ...player, hasVoted: true };
          }

          if (patchBody.targetId !== 'skip' && player.id === patchBody.targetId) {
            return { ...player, votes: player.votes + 1 };
          }

          return player;
        });

        return {
          ...room,
          players: updatedPlayers,
        };
      }

      if (patchBody.action === 'night-action') {
        if (room.phase !== 'night') {
          throw new Error('Invalid phase for night action');
        }

        if (!actor.isAlive || getEffectiveRole(actor) !== patchBody.actionType) {
          throw new Error('Actor role mismatch');
        }

        const targetPlayer = patchBody.targetId
          ? room.players.find((player) => player.id === patchBody.targetId)
          : null;

        if (patchBody.targetId && !targetPlayer) {
          throw new Error('Invalid night target');
        }

        const detectiveResult =
          patchBody.actionType === 'detective' && targetPlayer
            ? getEffectiveRole(targetPlayer) === 'mafia'
            : room.detectiveResult;

        return {
          ...room,
          mafiaTarget: patchBody.actionType === 'mafia' ? patchBody.targetId : room.mafiaTarget,
          doctorSave: patchBody.actionType === 'doctor' ? patchBody.targetId : room.doctorSave,
          detectiveInquiry:
            patchBody.actionType === 'detective' ? patchBody.targetId : room.detectiveInquiry,
          detectiveResult,
          roleActionComplete: true,
        };
      }

      return room;
    },
  }).catch((error: unknown) => {
    if (error instanceof Error) {
      return error;
    }
    throw error;
  });

  if (nextRoom instanceof Error) {
    return badRequest(nextRoom.message);
  }

  if (!nextRoom) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  }

  return NextResponse.json({ room: nextRoom });
}
