'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Player, Role } from '@/lib/game-types';
import { Plus, Trash2, Play, Users, Shuffle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SetupScreenProps {
  onStartGame: (players: Player[]) => void;
}

const DEFAULT_NAMES = [
  'Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry',
  'Ivy', 'Jack', 'Kate', 'Leo', 'Maya', 'Noah', 'Olivia', 'Pete'
];

export function SetupScreen({ onStartGame }: SetupScreenProps) {
  const [playerNames, setPlayerNames] = useState<string[]>(['', '', '', '']);

  const addPlayer = () => {
    if (playerNames.length < 35) {
      setPlayerNames([...playerNames, '']);
    }
  };


  const removePlayer = (index: number) => {
    if (playerNames.length > 4) {
      setPlayerNames(playerNames.filter((_, i) => i !== index));
    }
  };

  const updatePlayer = (index: number, name: string) => {
    const updated = [...playerNames];
    updated[index] = name;
    setPlayerNames(updated);
  };

  const fillRandomNames = () => {
    const shuffled = [...DEFAULT_NAMES].sort(() => Math.random() - 0.5);
    setPlayerNames(playerNames.map((name, i) => name || shuffled[i] || `Player ${i + 1}`));
  };

  const assignRoles = (names: string[]): Player[] => {
    const playerCount = names.length;
    const mafiaCount = Math.max(1, Math.floor(playerCount / 4));
    
    const roles: Role[] = [
      ...Array(mafiaCount).fill('mafia' as Role),
      'doctor' as Role,
      'detective' as Role,
      ...Array(playerCount - mafiaCount - 2).fill('villager' as Role),
    ];

    // Shuffle roles
    for (let i = roles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [roles[i], roles[j]] = [roles[j], roles[i]];
    }

    return names.map((name, index) => ({
      id: `player-${index}`,
      name: name.trim(),
      role: roles[index],
      originalRole: roles[index],
      inheritedRole: null,
      linkedPlayerId: null,
      isAlive: true,
      votes: 0,
      isHost: false,
      hasSeenRole: false,
      hasVoted: false,
      isReady: false,
    }));
  };

  const handleStart = () => {
    const validNames = playerNames.filter((name) => name.trim());
    if (validNames.length >= 4) {
      onStartGame(assignRoles(validNames));
    }
  };

  const validPlayerCount = playerNames.filter((name) => name.trim()).length;
  const canStart = validPlayerCount >= 4;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-2xl mx-auto"
    >
      <div className="text-center mb-8">
        <motion.div
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="text-6xl mb-4"
        >
          🎭
        </motion.div>
        <h1 className="text-4xl font-bold text-foreground mb-2 text-balance">
          Mafia: The Game
        </h1>
        <p className="text-muted-foreground text-balance">
          The classic social mystery game. Add 4-35 players to begin.
        </p>

      </div>

      <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Users className="w-5 h-5" />
            Players ({validPlayerCount})
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={fillRandomNames}
            className="gap-2"
          >
            <Shuffle className="w-4 h-4" />
            Random Names
          </Button>
        </div>

        <div className="space-y-3 mb-6">
          <AnimatePresence mode="popLayout">
            {playerNames.map((name, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2"
              >
                <span className="text-muted-foreground w-6 text-sm">
                  {index + 1}.
                </span>
                <Input
                  value={name}
                  onChange={(e) => updatePlayer(index, e.target.value)}
                  placeholder={`Player ${index + 1}`}
                  className="flex-1"
                />
                {playerNames.length > 4 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removePlayer(index)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="outline"
            onClick={addPlayer}
            disabled={playerNames.length >= 35}
            className="flex-1 gap-2"
          >

            <Plus className="w-4 h-4" />
            Add Player
          </Button>
          <Button
            onClick={handleStart}
            disabled={!canStart}
            className={cn(
              'flex-1 gap-2',
              canStart && 'bg-primary hover:bg-primary/90'
            )}
          >
            <Play className="w-4 h-4" />
            Start Game
          </Button>
        </div>

        {!canStart && (
          <p className="text-sm text-muted-foreground text-center mt-4">
            Need at least 4 players to start
          </p>
        )}
      </div>

      {/* Role explanation */}
      <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: '🎭', name: 'Mafia', desc: 'Eliminate villagers' },
          { icon: '⚕️', name: 'Doctor', desc: 'Save one person' },
          { icon: '🔍', name: 'Detective', desc: 'Investigate players' },
          { icon: '👤', name: 'Villager', desc: 'Vote out mafia' },
        ].map((role) => (
          <motion.div
            key={role.name}
            whileHover={{ scale: 1.05 }}
            className="bg-card/30 rounded-xl p-4 text-center border border-border/50"
          >
            <div className="text-3xl mb-2">{role.icon}</div>
            <h3 className="font-semibold text-sm">{role.name}</h3>
            <p className="text-xs text-muted-foreground">{role.desc}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
