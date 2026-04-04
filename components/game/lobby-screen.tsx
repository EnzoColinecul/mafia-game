'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { generateRoomCode, Player, GameRoom } from '@/lib/game-types';
import { Users, Plus, LogIn, Copy, Check, Crown, Trash2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';


interface LobbyScreenProps {
  room: GameRoom | null;
  currentPlayerId: string | null;
  onCreateRoom: (
    hostName: string,
    settings: {
      includeDoppelganger: boolean;
      allowMultipleDoctors: boolean;
      allowMultipleDetectives: boolean;
    }
  ) => void;

  onJoinRoom: (code: string, playerName: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onKickPlayer: (playerId: string) => void;
}

export function LobbyScreen({
  room,
  currentPlayerId,
  onCreateRoom,
  onJoinRoom,
  onStartGame,
  onLeaveRoom,
  onKickPlayer,
}: LobbyScreenProps) {
  const [mode, setMode] = useState<'menu' | 'create' | 'join'>('menu');
  const [hostName, setHostName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [includeDoppelganger, setIncludeDoppelganger] = useState(true);
  const [allowMultipleDoctors, setAllowMultipleDoctors] = useState(false);
  const [allowMultipleDetectives, setAllowMultipleDetectives] = useState(false);


  const [copied, setCopied] = useState(false);

  const isHost = currentPlayerId === room?.hostId;
  const canStart = room && room.players.length >= 4;

  const copyCode = () => {
    if (room) {
      navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (room) {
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
          <h1 className="text-4xl font-bold text-foreground mb-2">Game Lobby</h1>
          <p className="text-muted-foreground">Share the code with other players to join</p>
        </div>

        {/* Room Code */}
        <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-muted-foreground">Room Code</span>
            <Button
              variant="outline"
              size="sm"
              onClick={copyCode}
              className="gap-2"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>
          <div className="text-4xl font-mono font-bold text-center tracking-widest text-primary">
            {room.code}
          </div>
          {room.includeDoppelganger && (
            <p className="text-center text-sm text-purple-400 mt-2">
              Doppelganger role enabled
            </p>
          )}
        </div>

        {/* Players List */}
        <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border p-6 mb-6">
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <Users className="w-5 h-5" />
            Players ({room.players.length})
          </h2>
          <div className="space-y-2">
            {/* Host item if current user is host */}
            {isHost && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-primary/10 border border-primary/30">
                <div className="flex items-center gap-3">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span className="font-semibold">
                    Host (You - Spectator)
                  </span>
                </div>
              </div>
            )}

            {room.players.map((player) => (
              <div
                key={player.id}
                className={cn(
                  'flex items-center justify-between p-3 rounded-lg',
                  player.id === currentPlayerId ? 'bg-primary/10 border border-primary/30' : 'bg-muted/30'
                )}
              >
                <div className="flex items-center gap-3">
                  {player.id === room.hostId && <Crown className="w-4 h-4 text-amber-400" />}
                  <span className={player.id === currentPlayerId ? 'font-semibold' : ''}>
                    {player.name}
                    {player.id === currentPlayerId && ' (You)'}
                  </span>
                </div>
                {isHost && !player.isHost && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onKickPlayer(player.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          {isHost ? (
            <Button
              size="lg"
              onClick={onStartGame}
              disabled={!canStart}
              className="w-full"
            >
              {canStart ? 'Start Game' : `Need ${4 - room.players.length} more players`}
            </Button>
          ) : (
            <p className="text-center text-muted-foreground">
              Waiting for host to start the game...
            </p>
          )}
          <Button variant="outline" onClick={onLeaveRoom}>
            Leave Lobby
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md mx-auto"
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
          The classic social mystery game
        </p>
      </div>

      <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border p-6">
        {mode === 'menu' && (
          <div className="space-y-4">
            <Button
              size="lg"
              className="w-full gap-2"
              onClick={() => setMode('create')}
            >
              <Plus className="w-5 h-5" />
              Create Game
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full gap-2"
              onClick={() => setMode('join')}
            >
              <LogIn className="w-5 h-5" />
              Join Game
            </Button>
          </div>
        )}

        {mode === 'create' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-center">Create Game</h2>
            <Input
              placeholder="Your name"
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
              className="text-center"
            />
            <div className="space-y-4">
              {/* Doppelganger Toggle */}
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div>
                  <p className="font-medium">Include Doppelganger</p>
                  <p className="text-sm text-muted-foreground">Adds the neutral role</p>
                </div>
                <Switch
                  checked={includeDoppelganger}
                  onCheckedChange={setIncludeDoppelganger}
                />
              </div>

              {/* Doctor Settings */}
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div>
                  <p className="font-medium">Multiple Doctors</p>
                  <p className="text-sm text-muted-foreground">Randomized count (1-2+)</p>
                </div>
                <Switch
                  checked={allowMultipleDoctors}
                  onCheckedChange={setAllowMultipleDoctors}
                />
              </div>

              {/* Detective Settings */}
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div>
                  <p className="font-medium">Multiple Detectives</p>
                  <p className="text-sm text-muted-foreground">Randomized count (1-2+)</p>
                </div>
                <Switch
                  checked={allowMultipleDetectives}
                  onCheckedChange={setAllowMultipleDetectives}
                />
              </div>
            </div>

            <Button
              size="lg"
              className="w-full mt-6"
              disabled={!hostName.trim()}
              onClick={() => onCreateRoom(hostName.trim(), {
                includeDoppelganger,
                allowMultipleDoctors,
                allowMultipleDetectives,
              })}
            >
              Create Room
            </Button>

            <Button
              variant="ghost"
              className="w-full"
              onClick={() => setMode('menu')}
            >
              Back
            </Button>
          </div>
        )}

        {mode === 'join' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-center">Join Game</h2>
            <Input
              placeholder="Room code"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              className="text-center font-mono tracking-widest"
              maxLength={6}
            />
            <Input
              placeholder="Your name"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="text-center"
            />
            <Button
              size="lg"
              className="w-full"
              disabled={!roomCode.trim() || !playerName.trim() || roomCode.length !== 6}
              onClick={() => onJoinRoom(roomCode.trim(), playerName.trim())}
            >
              Join Room
            </Button>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => setMode('menu')}
            >
              Back
            </Button>
          </div>
        )}
      </div>

      {/* Role explanation */}
      <div className="mt-8 grid grid-cols-2 gap-4">
        {[
          { icon: '🎭', name: 'Mafia', desc: 'Eliminate villagers' },
          { icon: '⚕️', name: 'Doctor', desc: 'Save one person' },
          { icon: '🔍', name: 'Detective', desc: 'Investigate players' },
          { icon: '👤', name: 'Villager', desc: 'Vote out mafia' },
          { icon: '👥', name: 'Doppelganger', desc: 'Inherit a role' },
        ].map((role) => (
          <motion.div
            key={role.name}
            whileHover={{ scale: 1.05 }}
            className={cn(
              'bg-card/30 rounded-xl p-4 text-center border border-border/50',
              role.name === 'Doppelganger' && 'col-span-2'
            )}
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
