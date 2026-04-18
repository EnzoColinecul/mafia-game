'use client';

import { Wifi, WifiOff, Loader2 } from 'lucide-react';

type ConnectionStatus = 'connected' | 'reconnecting' | 'disconnected' | 'connecting';

const STATUS_CONFIG: Record<ConnectionStatus, { text: string; icon: typeof Wifi }> = {
  connected:     { text: 'Connected',    icon: Wifi },
  reconnecting:  { text: 'Reconnecting', icon: Loader2 },
  disconnected:  { text: 'Offline',      icon: WifiOff },
  connecting:    { text: 'Connecting',   icon: Loader2 },
};

interface ConnectionStatusBadgeProps {
  status: ConnectionStatus;
}

export function ConnectionStatusBadge({ status }: ConnectionStatusBadgeProps) {
  const { text, icon: Icon } = STATUS_CONFIG[status];

  return (
    <div className="fixed left-4 top-4 z-40 flex items-center gap-2 rounded-full border border-border bg-card/80 px-4 py-2 text-sm backdrop-blur-sm">
      <Icon className={status === 'reconnecting' || status === 'connecting' ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
      <span>{text}</span>
    </div>
  );
}
