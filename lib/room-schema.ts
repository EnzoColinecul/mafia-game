import { z } from 'zod';

export const roleSchema = z.enum(['mafia', 'doctor', 'detective', 'villager', 'doppelganger']);
export const gamePhaseSchema = z.enum(['lobby', 'setup', 'doppelganger', 'roleReveal', 'night', 'day', 'voting', 'results', 'gameOver']);
export const messageTypeSchema = z.enum(['info', 'death', 'save', 'vote', 'win', 'doppelganger']);

export const playerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(40),
  role: roleSchema,
  originalRole: roleSchema,
  inheritedRole: roleSchema.nullable(),
  linkedPlayerId: z.string().nullable(),
  isAlive: z.boolean(),
  votes: z.number().int().min(0),
  isHost: z.boolean(),
  hasSeenRole: z.boolean(),
  hasVoted: z.boolean(),
  isReady: z.boolean(),
});

export const gameMessageSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  type: messageTypeSchema,
});

export const gameRoomSchema = z.object({
  code: z.string().min(4).max(12),
  hostId: z.string().min(1),
  players: z.array(playerSchema),
  phase: gamePhaseSchema,
  round: z.number().int().min(1),
  mafiaTarget: z.string().nullable(),
  doctorSave: z.string().nullable(),
  lastDoctorSave: z.string().nullable(),
  detectiveInquiry: z.string().nullable(),
  detectiveResult: z.boolean().nullable(),
  eliminatedPlayer: playerSchema.nullable(),
  savedByDoctor: z.boolean(),
  winner: z.enum(['mafia', 'villagers', 'doppelganger']).nullable(),
  messages: z.array(gameMessageSchema),
  includeDoppelganger: z.boolean(),
  doppelgangerTargetChosen: z.boolean(),
  nightStep: z.enum(['mafia', 'doctor', 'detective', 'complete']),
  roleActionComplete: z.boolean(),
  showVotingResults: z.boolean(),
  allowMultipleDoctors: z.boolean(),
  allowMultipleDetectives: z.boolean(),
  mafiaCount: z.number().int().min(1),
  doctorCount: z.number().int().min(1),
  detectiveCount: z.number().int().min(1),
  version: z.number().int().min(0),

  updatedAt: z.string().datetime(),
});

export const roomEnvelopeSchema = z.object({
  room: gameRoomSchema,
  hostTokenHash: z.string().min(8),
});

export const createRoomBodySchema = z.object({
  operation: z.literal('create'),
  room: gameRoomSchema.omit({ version: true, updatedAt: true }),
  hostToken: z.string().min(16),
});

export const replaceRoomBodySchema = z.object({
  operation: z.literal('replace'),
  room: gameRoomSchema,
  hostToken: z.string().min(16),
  expectedVersion: z.number().int().min(0),
});

export const joinRoomBodySchema = z.object({
  operation: z.literal('join'),
  code: z.string().min(4).max(12),
  playerName: z.string().min(1).max(40),
});

export const leaveRoomBodySchema = z.object({
  operation: z.literal('leave'),
  code: z.string().min(4).max(12),
  playerId: z.string().min(1),
});

export const postRoomBodySchema = z.union([
  createRoomBodySchema,
  replaceRoomBodySchema,
  joinRoomBodySchema,
  leaveRoomBodySchema,
]);

export const patchRoomBodySchema = z.union([
  z.object({
    action: z.literal('seen-role'),
    actorId: z.string().min(1),
  }),
  z.object({
    action: z.literal('vote'),
    actorId: z.string().min(1),
    targetId: z.union([z.string().min(1), z.literal('skip')]),
  }),
  z.object({
    action: z.literal('night-action'),
    actorId: z.string().min(1),
    actionType: z.enum(['mafia', 'doctor', 'detective']),
    targetId: z.string().nullable(),
  }),
]);
