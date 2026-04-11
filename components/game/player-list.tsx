'use client';

import { motion } from 'framer-motion';
import { Player, Role, ROLE_INFO, getEffectiveRole } from '@/lib/game-types';
import { cn } from '@/lib/utils';
import { Skull, User, Check } from 'lucide-react';

interface PlayerListProps {
  players: Player[];
  showRoles?: boolean;
  selectable?: boolean;
  onSelect?: (playerId: string) => void;
  selectedId?: string | null;
  disabledIds?: string[];
  currentPlayerId?: string;
}

export function PlayerList({
  players,
  showRoles = false,
  selectable = false,
  onSelect,
  selectedId,
  disabledIds = [],
  currentPlayerId,
}: PlayerListProps) {
  const roleColors: Record<Role, string> = {
    mafia: 'bg-red-500/20 border-red-500/50 text-red-400',
    doctor: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400',
    detective: 'bg-blue-500/20 border-blue-500/50 text-blue-400',
    villager: 'bg-amber-500/20 border-amber-500/50 text-amber-400',
    spectator: 'bg-gray-500/20 border-gray-500/50 text-gray-400',
    doppelganger: 'bg-purple-500/20 border-purple-500/50 text-purple-400',
  };

  const isLargeCount = players.length > 12;

  return (
    <div className={cn(
      "grid gap-3",
      isLargeCount 
        ? "grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6" 
        : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"
    )}>
      {players.map((player, index) => {
        const isDisabled = disabledIds.includes(player.id) || !player.isAlive;
        const isSelected = selectedId === player.id;
        const isCurrent = currentPlayerId === player.id;

        return (
          <motion.button
            key={player.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            disabled={!selectable || isDisabled}
            onClick={() => onSelect?.(player.id)}
            className={cn(
              'relative rounded-xl border-2 transition-all duration-200',
              'flex flex-col items-center gap-2',
              isLargeCount ? 'p-2' : 'p-4',
              player.isAlive
                ? 'bg-card border-border hover:border-primary/50'
                : 'bg-muted/30 border-muted',
              selectable && !isDisabled && 'cursor-pointer hover:scale-105',
              isSelected && 'border-primary ring-2 ring-primary/30',
              isDisabled && 'opacity-50 cursor-not-allowed',
              isCurrent && 'ring-2 ring-accent/50'
            )}
          >

            {/* Status indicator */}
            {!player.isAlive && (
              <div className="absolute -top-2 -right-2 p-1 bg-destructive rounded-full">
                <Skull className="w-4 h-4 text-destructive-foreground" />
              </div>
            )}
            {isSelected && (
              <div className="absolute -top-2 -right-2 p-1 bg-primary rounded-full">
                <Check className="w-4 h-4 text-primary-foreground" />
              </div>
            )}

            {/* Avatar */}
            <div
              className={cn(
                'w-12 h-12 rounded-full flex items-center justify-center',
                'bg-secondary text-secondary-foreground',
                showRoles && roleColors[getEffectiveRole(player)]
              )}
            >
              {showRoles ? (
                <span className="text-2xl">{ROLE_INFO[getEffectiveRole(player)].icon}</span>
              ) : (
                <User className="w-6 h-6" />
              )}
            </div>

            {/* Name */}
            <span
              className={cn(
                'font-medium text-sm text-center truncate w-full',
                !player.isAlive && 'line-through text-muted-foreground'
              )}
            >
              {player.name}
            </span>

            {/* Role badge */}
            {showRoles && (
              <span
                className={cn(
                  'text-xs px-2 py-0.5 rounded-full border',
                  roleColors[getEffectiveRole(player)]
                )}
              >
                {ROLE_INFO[getEffectiveRole(player)].name}
              </span>
            )}

            {/* Votes */}
            {player.votes > 0 && (
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-primary text-primary-foreground text-xs rounded-full font-bold">
                {player.votes} vote{player.votes > 1 ? 's' : ''}
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
