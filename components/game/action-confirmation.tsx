'use client';

import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface ActionConfirmationProps {
  message?: string;
  description?: string;
}

export function ActionConfirmation({
  message = 'Action Confirmed!',
  description = 'Waiting for the next role or dawn...',
}: ActionConfirmationProps) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <div className="relative inline-block">
        <Check className="mx-auto h-16 w-16 text-emerald-400" />
        <motion.div
          className="absolute inset-0 rounded-full bg-emerald-400/20"
          animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
        />
      </div>
      <p className="text-xl font-medium text-emerald-400">{message}</p>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
