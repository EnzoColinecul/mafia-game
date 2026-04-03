'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { GameMessage } from '@/lib/game-types';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Info, Skull, Heart, Vote, Trophy, Link2 } from 'lucide-react';

interface MessageLogProps {
  messages: GameMessage[];
}

const messageConfig: Record<
  GameMessage['type'],
  { icon: typeof Info; colorClass: string }
> = {
  info: { icon: Info, colorClass: 'text-blue-400 bg-blue-500/10' },
  death: { icon: Skull, colorClass: 'text-red-400 bg-red-500/10' },
  save: { icon: Heart, colorClass: 'text-emerald-400 bg-emerald-500/10' },
  vote: { icon: Vote, colorClass: 'text-amber-400 bg-amber-500/10' },
  win: { icon: Trophy, colorClass: 'text-primary bg-primary/10' },
  doppelganger: { icon: Link2, colorClass: 'text-purple-400 bg-purple-500/10' },
};

export function MessageLog({ messages }: MessageLogProps) {
  return (
    <div className="bg-card/50 backdrop-blur-sm rounded-xl border border-border p-4">
      <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
        <Info className="w-4 h-4" />
        Game Log
      </h3>
      <ScrollArea className="h-48">
        <AnimatePresence mode="popLayout">
          <div className="space-y-2">
            {messages.map((message) => {
              const config = messageConfig[message.type];
              const Icon = config.icon;

              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className={cn(
                    'flex items-start gap-2 p-2 rounded-lg text-sm',
                    config.colorClass
                  )}
                >
                  <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{message.text}</span>
                </motion.div>
              );
            })}
          </div>
        </AnimatePresence>
      </ScrollArea>
    </div>
  );
}
