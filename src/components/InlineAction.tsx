import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Check, AlertCircle } from 'lucide-react';

interface InlineActionProps {
  label: string;
  icon: React.ReactNode;
  actionText: string;
  successText?: string;
  errorText?: string;
  onAction: () => Promise<void>;
}

type ActionState = 'idle' | 'loading' | 'success' | 'error';

export const InlineAction: React.FC<InlineActionProps> = ({
  label,
  icon,
  actionText,
  successText = 'Synced',
  errorText = 'Retry',
  onAction,
}) => {
  const [state, setState] = useState<ActionState>('idle');

  const handleClick = async () => {
    if (state === 'loading') return;
    setState('loading');
    try {
      await onAction();
      setState('success');
      window.setTimeout(() => setState('idle'), 2200);
    } catch {
      setState('error');
      window.setTimeout(() => setState('idle'), 2600);
    }
  };

  return (
    <div className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/10 px-4 py-3 shadow-sm">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#161513] border border-[#EFE9DE]/8 text-[#FF4D1C] flex items-center justify-center shrink-0">
          {icon}
        </div>
        <span className="text-sm font-semibold text-[#EFE9DE] truncate">{label}</span>
      </div>

      <button
        type="button"
        onClick={handleClick}
        disabled={state === 'loading'}
        aria-live="polite"
        className={`relative h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:cursor-wait ${
          state === 'success'
            ? 'bg-[#4CC38A]/15 border border-[#4CC38A]/40 text-[#4CC38A]'
            : state === 'error'
              ? 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
              : state === 'loading'
                ? 'bg-[#262421] border border-[#EFE9DE]/12 text-[#AAA398]'
                : 'bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F]'
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {state === 'idle' && (
            <motion.span
              key="idle"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
            >
              {actionText}
            </motion.span>
          )}
          {state === 'loading' && (
            <motion.span
              key="loading"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.16 }}
              className="inline-flex items-center gap-1.5"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Syncing...</span>
            </motion.span>
          )}
          {state === 'success' && (
            <motion.span
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.16 }}
              className="inline-flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span>{successText}</span>
            </motion.span>
          )}
          {state === 'error' && (
            <motion.span
              key="error"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.16 }}
              className="inline-flex items-center gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{errorText}</span>
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </div>
  );
};
