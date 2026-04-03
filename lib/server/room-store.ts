import type { GameRoom } from '@/lib/game-types';
import { roomEnvelopeSchema } from '@/lib/room-schema';
import { ROOM_TTL_SECONDS } from './env';
import { kvGet, kvSet } from './kv';
import { hashHostToken, normalizeRoomCode, safeCompareHash } from './security';

const ROOM_KEY_PREFIX = 'room:';

function roomKey(code: string): string {
  return `${ROOM_KEY_PREFIX}${normalizeRoomCode(code)}`;
}

function withServerMetadata(room: Omit<GameRoom, 'version' | 'updatedAt'>, version: number): GameRoom {
  return {
    ...room,
    version,
    updatedAt: new Date().toISOString(),
  };
}

function stripServerMetadata(room: GameRoom): Omit<GameRoom, 'version' | 'updatedAt'> {
  const { version: _version, updatedAt: _updatedAt, ...rest } = room;
  return rest;
}

export async function getStoredRoom(code: string): Promise<GameRoom | null> {
  const raw = await kvGet(roomKey(code));
  if (!raw) return null;

  const parsed = roomEnvelopeSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    return null;
  }

  return parsed.data.room;
}

export async function createStoredRoom(input: {
  room: Omit<GameRoom, 'version' | 'updatedAt'>;
  hostToken: string;
}): Promise<GameRoom> {
  const normalizedCode = normalizeRoomCode(input.room.code);
  const roomWithMetadata = withServerMetadata({ ...input.room, code: normalizedCode }, 1);
  const envelope = {
    room: roomWithMetadata,
    hostTokenHash: hashHostToken(input.hostToken),
  };

  await kvSet(roomKey(normalizedCode), JSON.stringify(envelope), ROOM_TTL_SECONDS);
  return roomWithMetadata;
}

export async function replaceStoredRoom(input: {
  room: GameRoom;
  hostToken: string;
  expectedVersion: number;
}): Promise<{ room: GameRoom; stale: boolean; unauthorized: boolean }> {
  const normalizedCode = normalizeRoomCode(input.room.code);
  const raw = await kvGet(roomKey(normalizedCode));
  if (!raw) {
    return { room: input.room, stale: true, unauthorized: false };
  }

  const parsed = roomEnvelopeSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    return { room: input.room, stale: true, unauthorized: false };
  }

  const current = parsed.data;
  if (!safeCompareHash(input.hostToken, current.hostTokenHash)) {
    return { room: input.room, stale: false, unauthorized: true };
  }

  if (current.room.version !== input.expectedVersion) {
    return { room: current.room, stale: true, unauthorized: false };
  }

  const nextRoom = withServerMetadata(
    {
      ...stripServerMetadata(input.room),
      code: normalizedCode,
    },
    current.room.version + 1
  );

  const envelope = {
    room: nextRoom,
    hostTokenHash: current.hostTokenHash,
  };

  await kvSet(roomKey(normalizedCode), JSON.stringify(envelope), ROOM_TTL_SECONDS);
  return { room: nextRoom, stale: false, unauthorized: false };
}

export async function patchStoredRoom(input: {
  code: string;
  mutate: (current: GameRoom) => GameRoom;
}): Promise<GameRoom | null> {
  const normalizedCode = normalizeRoomCode(input.code);
  const raw = await kvGet(roomKey(normalizedCode));
  if (!raw) return null;

  const parsed = roomEnvelopeSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    return null;
  }

  const mutatedRoom = input.mutate(parsed.data.room);
  const nextRoom = withServerMetadata(
    stripServerMetadata(mutatedRoom),
    parsed.data.room.version + 1
  );

  const envelope = {
    room: nextRoom,
    hostTokenHash: parsed.data.hostTokenHash,
  };

  await kvSet(roomKey(normalizedCode), JSON.stringify(envelope), ROOM_TTL_SECONDS);
  return nextRoom;
}

export async function verifyHostToken(code: string, hostToken: string): Promise<boolean> {
  const raw = await kvGet(roomKey(code));
  if (!raw) return false;

  const parsed = roomEnvelopeSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    return false;
  }

  return safeCompareHash(hostToken, parsed.data.hostTokenHash);
}
