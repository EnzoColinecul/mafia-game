export type Role = 'mafia' | 'doctor' | 'villager' | 'detective' | 'spectator' | 'doppelganger';

export type ServerGamePhase =
  | 'lobby'
  | 'night_mafia'
  | 'night_detective'
  | 'night_doctor'
  | 'discussion'
  | 'voting'
  | 'results'
  | 'game_over';

export type LegacyGamePhase =
  | 'setup'
  | 'doppelganger'
  | 'roleReveal'
  | 'night'
  | 'day'
  | 'gameOver';

export type GamePhase = ServerGamePhase | LegacyGamePhase;
export type NightStep = 'mafia' | 'doctor' | 'detective' | 'complete';
export type Winner = 'mafia' | 'town' | 'villagers' | 'doppelganger';

export interface Player {
  id: string;
  name: string;
  role: Role;
  originalRole: Role;
  inheritedRole: Role | null;
  linkedPlayerId: string | null;
  isAlive: boolean;
  votes: number;
  connected?: boolean;
  isHost: boolean;
  hasSeenRole: boolean;
  hasVoted: boolean;
  isReady: boolean;
  roleKnown?: boolean;
}

export interface GameMessage {
  id: string;
  text: string;
  type: 'info' | 'death' | 'save' | 'vote' | 'win' | 'doppelganger';
}

export interface GameRoom {
  code: string;
  hostId: string;
  players: Player[];
  phase: GamePhase;
  round: number;
  mafiaTarget: string | null;
  doctorSave: string | null;
  lastDoctorSave: string | null;
  detectiveInquiry: string | null;
  detectiveResult: boolean | null;
  eliminatedPlayer: Player | null;
  savedByDoctor: boolean;
  winner: Winner | null;
  messages: GameMessage[];
  includeDoppelganger: boolean;
  allowMultipleDoctors: boolean;
  allowMultipleDetectives: boolean;
  mafiaCount: number;
  doctorCount: number;
  detectiveCount: number;
  doppelgangerTargetChosen: boolean;
  nightStep: NightStep;
  roleActionComplete: boolean;
  showVotingResults: boolean;
  myVoteTargetId?: string | null;
  nightActions?: {
    mafiaTarget: string | null;
    detectiveTarget: string | null;
    doctorTarget: string | null;
  } | null;
  version: number;
  updatedAt: string;
}

export type ServerVisiblePlayer = {
  playerId: string;
  name: string;
  alive: boolean;
  connected: boolean;
  role?: Role;
};

export type ServerHistoryEntry = {
  at: number;
  type: string;
  actorPlayerId?: string;
  targetPlayerId?: string;
  phase: ServerGamePhase;
};

export type ServerClientGameState = {
  roomId: string;
  version: number;
  status: 'waiting' | 'in_progress' | 'finished';
  phase: ServerGamePhase;
  phaseStartedAt: number;
  phaseDeadlineAt?: number;
  hostPlayerId: string;
  players: Record<string, ServerVisiblePlayer>;
  actions: {
    votes: {
      totalVotes?: Record<string, number>;
    };
  };
  derived: {
    alivePlayerIds: string[];
    aliveMafiaIds: string[];
    winner?: 'mafia' | 'town';
    eliminatedPlayerId?: string;
    savedPlayerId?: string;
  };
  history: ServerHistoryEntry[];
  detectiveResult?: { targetPlayerId: string; isMafia: boolean };
  hasActedThisPhase?: boolean;
  voterIds?: string[];
  myVoteTargetId?: string;
  nightActions?: {
    mafiaTargetId?: string;
    detectiveTargetId?: string;
    doctorTargetId?: string;
  };
};

const historyToMessages = (history: ServerHistoryEntry[], players: Player[]): GameMessage[] => {
  const byId = new Map(players.map((player) => [player.id, player]));

  return history.slice(-10).map((entry, index) => {
    const actor = entry.actorPlayerId ? byId.get(entry.actorPlayerId)?.name : undefined;
    const target = entry.targetPlayerId ? byId.get(entry.targetPlayerId)?.name : undefined;

    switch (entry.type) {
      case 'room_created':
        return { id: `${entry.at}-${index}`, text: 'Room created.', type: 'info' };
      case 'player_joined':
        return { id: `${entry.at}-${index}`, text: actor ? `${actor} joined the room.` : 'A player joined.', type: 'info' };
      case 'player_disconnected':
        return { id: `${entry.at}-${index}`, text: actor ? `${actor} disconnected.` : 'A player disconnected.', type: 'info' };
      case 'game_started':
        return { id: `${entry.at}-${index}`, text: 'The game has begun.', type: 'info' };
      case 'vote_resolved':
        return {
          id: `${entry.at}-${index}`,
          text: target ? `${target} was eliminated by the town vote.` : 'Voting resolved.',
          type: 'vote',
        };
      case 'vote_tied':
        return {
          id: `${entry.at}-${index}`,
          text: 'The vote was tied — nobody was eliminated.',
          type: 'vote',
        };
      case 'phase_change':
        return { id: `${entry.at}-${index}`, text: `Phase changed to ${entry.phase.replaceAll('_', ' ')}.`, type: 'info' };
      default:
        return { id: `${entry.at}-${index}`, text: entry.type.replaceAll('_', ' '), type: 'info' };
    }
  });
};

const countRound = (state: ServerClientGameState): number => {
  const nightTransitions = state.history.filter(
    (entry) => entry.type === 'phase_change' && entry.phase === 'night_mafia',
  ).length;

  return Math.max(1, nightTransitions || (state.phase === 'lobby' ? 0 : 1));
};

export const toGameRoom = (state: ServerClientGameState): GameRoom => {
  const players = Object.values(state.players)
    .map<Player>((player) => ({
      id: player.playerId,
      name: player.name,
      role: player.role ?? 'villager',
      originalRole: player.role ?? 'villager',
      inheritedRole: null,
      linkedPlayerId: null,
      isAlive: player.alive,
      votes: state.actions.votes.totalVotes?.[player.playerId] ?? 0,
      connected: player.connected,
      isHost: player.playerId === state.hostPlayerId,
      hasSeenRole: true,
      hasVoted: state.voterIds?.includes(player.playerId) ?? false,
      isReady: false,
      roleKnown: Boolean(player.role),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));

  const eliminatedPlayer = state.derived.eliminatedPlayerId
    ? players.find((player) => player.id === state.derived.eliminatedPlayerId) ?? null
    : null;

  const messages = historyToMessages(state.history, players);

  return {
    code: state.roomId,
    hostId: state.hostPlayerId,
    players,
    phase: state.phase,
    round: countRound(state),
    mafiaTarget: null,
    doctorSave: state.derived.savedPlayerId ?? null,
    lastDoctorSave: state.derived.savedPlayerId ?? null,
    detectiveInquiry: state.detectiveResult?.targetPlayerId ?? null,
    detectiveResult: state.detectiveResult?.isMafia ?? null,
    eliminatedPlayer,
    savedByDoctor: Boolean(state.derived.savedPlayerId && !state.derived.eliminatedPlayerId),
    winner: state.derived.winner ?? null,
    messages,
    includeDoppelganger: false,
    allowMultipleDoctors: false,
    allowMultipleDetectives: false,
    mafiaCount: players.filter((player) => player.roleKnown && player.role === 'mafia').length,
    doctorCount: players.filter((player) => player.roleKnown && player.role === 'doctor').length,
    detectiveCount: players.filter((player) => player.roleKnown && player.role === 'detective').length,
    doppelgangerTargetChosen: false,
    nightStep: state.phase === 'night_mafia' ? 'mafia' : state.phase === 'night_detective' ? 'detective' : state.phase === 'night_doctor' ? 'doctor' : 'complete',
    roleActionComplete: state.hasActedThisPhase ?? false,
    showVotingResults: state.phase === 'results' || state.phase === 'game_over',
    myVoteTargetId: state.myVoteTargetId ?? null,
    nightActions: state.nightActions
      ? {
        mafiaTarget: state.nightActions.mafiaTargetId ?? null,
        detectiveTarget: state.nightActions.detectiveTargetId ?? null,
        doctorTarget: state.nightActions.doctorTargetId ?? null,
      }
      : null,
    version: state.version,
    updatedAt: new Date(state.phaseStartedAt).toISOString(),
  };
};

export const ROLE_INFO: Record<Role, { name: string; description: string; icon: string; color: string }> = {
  mafia: {
    name: 'Mafia',
    description: 'Eliminate villagers at night without being caught.',
    icon: '🎭',
    color: 'from-red-900/80 to-red-950/90 border-red-700/50',
  },
  doctor: {
    name: 'Doctor',
    description: 'Protect one player each night from the mafia.',
    icon: '⚕️',
    color: 'from-emerald-900/80 to-emerald-950/90 border-emerald-700/50',
  },
  villager: {
    name: 'Villager',
    description: 'Work with the town to identify and eliminate the mafia.',
    icon: '👤',
    color: 'from-amber-900/80 to-amber-950/90 border-amber-700/50',
  },
  detective: {
    name: 'Detective',
    description: 'Investigate one player each night to learn if they are Mafia.',
    icon: '🔍',
    color: 'from-blue-900/80 to-blue-950/90 border-blue-700/50',
  },
  doppelganger: {
    name: 'Doppelganger',
    description: 'Not available in the current backend ruleset.',
    icon: '👥',
    color: 'from-purple-900/80 to-purple-950/90 border-purple-700/50',
  },
  spectator: {
    name: 'Spectator',
    description: 'You are the host. Observe the game and manage phase transitions.',
    icon: '👁️',
    color: 'from-gray-900/80 to-gray-950/90 border-gray-700/50',
  },
};

/** Unified theme tokens per role: badge, gradient, and text color classes. */
export const ROLE_THEME: Record<Role, { badge: string; gradient: string; text: string }> = {
  mafia: { badge: 'role-badge-mafia', gradient: 'role-gradient-mafia', text: 'role-text-mafia' },
  doctor: { badge: 'role-badge-doctor', gradient: 'role-gradient-doctor', text: 'role-text-doctor' },
  detective: { badge: 'role-badge-detective', gradient: 'role-gradient-detective', text: 'role-text-detective' },
  villager: { badge: 'role-badge-villager', gradient: 'role-gradient-villager', text: 'role-text-villager' },
  doppelganger: { badge: 'role-badge-doppelganger', gradient: 'role-gradient-doppelganger', text: 'role-text-doppelganger' },
  spectator: { badge: 'role-badge-spectator', gradient: 'role-gradient-spectator', text: 'role-text-spectator' },
};

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';

  for (let index = 0; index < 6; index += 1) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return code;
}

export function getEffectiveRole(player: Player): Role {
  if (player.originalRole === 'doppelganger' && player.inheritedRole) {
    return player.inheritedRole;
  }

  return player.role;
}
