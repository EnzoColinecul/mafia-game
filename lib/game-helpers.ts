import type { GameRoom, Player, Role } from '@/lib/game-types';
import { getEffectiveRole } from '@/lib/game-types';

export type ActionKind = 'mafia' | 'doctor' | 'detective' | 'vote';

export interface ActionState {
  canAct: boolean;
  disabledIds: string[];
  action: ActionKind | null;
}

/**
 * Derive the current action state from room + player state.
 * Pure function — no hooks, no side effects.
 */
export function getActionState(
  room: GameRoom | null,
  currentPlayer: Player | null | undefined,
  mafiaIds: string[],
): ActionState {
  const none: ActionState = { canAct: false, disabledIds: [], action: null };

  if (!room || !currentPlayer || !currentPlayer.isAlive) return none;
  if (room.roleActionComplete) return none;

  const role = getEffectiveRole(currentPlayer);

  if (room.phase === 'night_mafia' && role === 'mafia') {
    return { canAct: true, disabledIds: mafiaIds, action: 'mafia' };
  }
  if (room.phase === 'night_detective' && role === 'detective') {
    return { canAct: true, disabledIds: [currentPlayer.id], action: 'detective' };
  }
  if (room.phase === 'night_doctor' && role === 'doctor') {
    return { canAct: true, disabledIds: [], action: 'doctor' };
  }
  if (room.phase === 'voting') {
    if (role === 'spectator') return none;
    return { canAct: false, disabledIds: [currentPlayer.id], action: 'vote' };
  }

  return none;
}

export function getAdvanceLabel(phase: string | undefined): string {
  switch (phase) {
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
}

export const PHASE_TITLES: Record<string, { title: string; subtitle: string; icon: string }> = {
  night_mafia: {
    title: 'Mafia Turn',
    subtitle: 'The mafia chooses a target.',
    icon: '🌒',
  },
  night_detective: {
    title: 'Detective Turn',
    subtitle: 'The detective investigates a suspect.',
    icon: '🔍',
  },
  night_doctor: {
    title: 'Doctor Turn',
    subtitle: 'The doctor chooses who to protect.',
    icon: '⚕️',
  },
  discussion: {
    title: 'Town Discussion',
    subtitle: 'Discuss what happened last night.',
    icon: '💬',
  },
  voting: {
    title: 'Town Vote',
    subtitle: 'Every living player votes to eliminate a suspect.',
    icon: '🗳️',
  },
  results: {
    title: 'Vote Results',
    subtitle: 'The town has spoken.',
    icon: '📊',
  },
};
