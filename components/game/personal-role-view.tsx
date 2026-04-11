'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import type { Player } from '@/lib/game-types';
import { ROLE_INFO, getEffectiveRole } from '@/lib/game-types';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PersonalRoleViewProps {
  player: Player;
}

export function PersonalRoleView({ player }: PersonalRoleViewProps) {
  const [showRole, setShowRole] = useState(false);
  const effectiveRole = getEffectiveRole(player);
  const roleInfo = ROLE_INFO[effectiveRole];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cn('p-4 rounded-xl border-2 bg-card/70 backdrop-blur-sm', player.roleKnown ? 'border-primary/40' : 'border-border')}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Your Role</h3>
        <Button variant="ghost" size="sm" onClick={() => setShowRole((value) => !value)} className="gap-2">
          {showRole ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          {showRole ? 'Hide' : 'Show'}
        </Button>
      </div>

      {showRole ? (
        player.roleKnown ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{roleInfo.icon}</span>
              <div>
                <h4 className="text-lg font-bold">{roleInfo.name}</h4>
                <p className="text-sm text-muted-foreground">{player.isAlive ? 'Alive' : 'Eliminated'}</p>
              </div>
            </div>
            <p className="text-sm text-foreground/70">{roleInfo.description}</p>
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">Your role has not been revealed by the server in this view yet.</div>
        )
      ) : (
        <div className="text-center py-4 text-muted-foreground">
          <EyeOff className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Tap Show to view your role</p>
        </div>
      )}
    </motion.div>
  );
}
