export type Role = 'mafia' | 'doctor' | 'detective' | 'villager' | 'doppelganger';

export type GamePhase = 'lobby' | 'setup' | 'doppelganger' | 'roleReveal' | 'night' | 'day' | 'voting' | 'results' | 'gameOver';

export interface Player {
  id: string;
  name: string;
  role: Role;
  originalRole: Role; // For tracking Doppelganger's starting role
  inheritedRole: Role | null; // The role Doppelganger inherits
  linkedPlayerId: string | null; // Who the Doppelganger is linked to
  isAlive: boolean;
  votes: number;
  isHost: boolean;
  hasSeenRole: boolean;
  hasVoted: boolean;
  isReady: boolean; // General ready state for phase transitions
}

export type NightStep = 'mafia' | 'doctor' | 'detective' | 'complete';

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
  winner: 'mafia' | 'villagers' | 'doppelganger' | null;
  messages: GameMessage[];
  includeDoppelganger: boolean;
  allowMultipleDoctors: boolean;
  allowMultipleDetectives: boolean;
  mafiaCount: number;
  doctorCount: number;
  detectiveCount: number;
  doppelgangerTargetChosen: boolean;
  nightStep: NightStep;
  roleActionComplete: boolean; // Tracks if the current active role has acted
  showVotingResults: boolean;
  version: number;
  updatedAt: string;
}


export interface GameMessage {
  id: string;
  text: string;
  type: 'info' | 'death' | 'save' | 'vote' | 'win' | 'doppelganger';
}

export const ROLE_INFO: Record<Role, { name: string; description: string; icon: string; color: string }> = {
  mafia: {
    name: 'Mafia',
    description: 'Eliminate villagers at night without being caught. Work together to outnumber the innocents.',
    icon: '🎭',
    color: 'from-red-900/80 to-red-950/90 border-red-700/50',
  },
  doctor: {
    name: 'Doctor',
    description: 'Save one person each night from the mafia. You cannot save the same person twice in a row.',
    icon: '⚕️',
    color: 'from-emerald-900/80 to-emerald-950/90 border-emerald-700/50',
  },
  detective: {
    name: 'Detective',
    description: 'Investigate one player each night to learn if they are mafia or not.',
    icon: '🔍',
    color: 'from-blue-900/80 to-blue-950/90 border-blue-700/50',
  },
  villager: {
    name: 'Villager',
    description: 'Work together during the day to identify and eliminate the mafia through voting.',
    icon: '👤',
    color: 'from-amber-900/80 to-amber-950/90 border-amber-700/50',
  },
  doppelganger: {
    name: 'Doppelganger',
    description: 'Choose a player at the start. If they die, you inherit their role. Survive and fulfill that role\'s win condition.',
    icon: '👥',
    color: 'from-purple-900/80 to-purple-950/90 border-purple-700/50',
  },
};

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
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
