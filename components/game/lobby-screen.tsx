'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { GameRoom } from '@/lib/game-types';
import { Users, Plus, LogIn, Copy, Check, Crown } from 'lucide-react';

interface LobbyScreenProps {
  room: GameRoom | null;
  currentPlayerId: string | null;
  onCreateRoom: (hostName: string) => void;
  onJoinRoom: (code: string, playerName: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
}

export function LobbyScreen({
  room,
  currentPlayerId,
  onCreateRoom,
  onJoinRoom,
  onStartGame,
  onLeaveRoom,
}: LobbyScreenProps) {
  const [mode, setMode] = useState<'menu' | 'create' | 'join'>('menu');
  const [hostName, setHostName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [copied, setCopied] = useState(false);

  const isHost = currentPlayerId === room?.hostId;
  const canStart = Boolean(room && room.players.length >= 4 && isHost);

  const copyCode = async () => {
    if (!room) return;
    await navigator.clipboard.writeText(room.code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  if (room) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="text-6xl mb-4">
            🎭
          </motion.div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Game Lobby</h1>
          <p className="text-muted-foreground">Room state now comes from the realtime backend.</p>
        </div>

        <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-muted-foreground">Room Code</span>
            <Button variant="outline" size="sm" onClick={() => void copyCode()} className="gap-2">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>
          <div className="text-4xl font-mono font-bold text-center tracking-widest text-primary">{room.code}</div>
          <p className="text-center text-sm text-muted-foreground mt-3">Classic roles only in this backend iteration: 1 mafia, 1 doctor, everyone else villagers.</p>
        </div>

        <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border p-6 mb-6">
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <Users className="w-5 h-5" />
            Players ({room.players.length})
          </h2>
          <div className="space-y-2">
            {room.players.map((player) => (
              <div key={player.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50">
                <div className="flex items-center gap-3">
                  {player.id === room.hostId && <Crown className="w-4 h-4 text-amber-400" />}
                  <span className="font-medium">
                    {player.name}
                    {player.id === currentPlayerId ? ' (You)' : ''}
                  </span>
                </div>
                <span className={player.connected ? 'text-emerald-400 text-sm' : 'text-muted-foreground text-sm'}>{player.connected ? 'Online' : 'Offline'}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {isHost ? (
            <Button size="lg" onClick={onStartGame} disabled={!canStart}>
              {room.players.length >= 4 ? 'Start Game' : `Need ${4 - room.players.length} more players`}
            </Button>
          ) : (
            <p className="text-center text-muted-foreground">Waiting for the host to start the game...</p>
          )}
          <Button variant="outline" onClick={onLeaveRoom}>
            Leave Lobby
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="text-6xl mb-4">
          🎭
        </motion.div>
        <h1 className="text-4xl font-bold text-foreground mb-2 text-balance">Mafia: The Game</h1>
        <p className="text-muted-foreground text-balance">Realtime multiplayer powered by Socket.IO.</p>
      </div>

      <div className="bg-card/50 backdrop-blur-sm rounded-2xl border border-border p-6">
        {mode === 'menu' && (
          <div className="space-y-4">
            <Button size="lg" className="w-full gap-2" onClick={() => setMode('create')}>
              <Plus className="w-5 h-5" />
              Create Game
            </Button>
            <Button size="lg" variant="outline" className="w-full gap-2" onClick={() => setMode('join')}>
              <LogIn className="w-5 h-5" />
              Join Game
            </Button>
          </div>
        )}

        {mode === 'create' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-center">Create Game</h2>
            <Input placeholder="Your name" value={hostName} onChange={(event) => setHostName(event.target.value)} className="text-center" />
            <p className="text-sm text-muted-foreground text-center">Creating a room joins you immediately as host and player.</p>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setMode('menu')}>
                Back
              </Button>
              <Button className="flex-1" disabled={!hostName.trim()} onClick={() => onCreateRoom(hostName.trim())}>
                Create
              </Button>
            </div>
          </div>
        )}

        {mode === 'join' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-center">Join Game</h2>
            <Input placeholder="Room code" value={roomCode} onChange={(event) => setRoomCode(event.target.value.toUpperCase())} className="text-center uppercase tracking-widest" />
            <Input placeholder="Your name" value={playerName} onChange={(event) => setPlayerName(event.target.value)} className="text-center" />
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setMode('menu')}>
                Back
              </Button>
              <Button className="flex-1" disabled={!roomCode.trim() || !playerName.trim()} onClick={() => onJoinRoom(roomCode.trim(), playerName.trim())}>
                Join
              </Button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
