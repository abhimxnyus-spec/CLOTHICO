import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Loader2, Check } from 'lucide-react';

export type SaveToggleStatus = 'idle' | 'loading' | 'success' | 'saved';

interface SaveToggleProps {
  size?: 'sm' | 'md' | 'lg';
  idleText?: string;
  savedText?: string;
  loadingDuration?: number;
  successDuration?: number;
  saved?: boolean;
  onToggle?: (nextSaved: boolean) => void;
  onStatusChange?: (status: SaveToggleStatus) => void;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SaveToggleProps['size']>, string> = {
  sm: 'h-9 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-12 px-4 text-xs font-semibold rounded-lg gap-2',
  lg: 'h-13 px-5 text-sm font-semibold rounded-xl gap-2',
};

export const SaveToggle: React.FC<SaveToggleProps> = ({
  size = 'md',
  idleText = 'Save',
  savedText = 'Saved',
  loadingDuration = 550,
  successDuration = 900,
  saved,
  onToggle,
  onStatusChange,
  className = '',
}) => {
  const isControlled = typeof saved === 'boolean';
  const [internalSaved, setInternalSaved] = useState(Boolean(saved));
  const isSaved = isControlled ? saved : internalSaved;
  const [phase, setPhase] = useState<SaveToggleStatus>(isSaved ? 'saved' : 'idle');
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (phase === 'loading' || phase === 'success') return;
    setPhase(isSaved ? 'saved' : 'idle');
  }, [isSaved, phase]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const updateStatus = (next: SaveToggleStatus) => {
    setPhase(next);
    onStatusChange?.(next);
  };

  const handleClick = () => {
    if (phase === 'loading') return;

    const nextSaved = !isSaved;
    if (!nextSaved) {
      if (!isControlled) setInternalSaved(false);
      onToggle?.(false);
      updateStatus('idle');
      return;
    }

    updateStatus('loading');
    const t1 = window.setTimeout(() => {
      if (!isControlled) setInternalSaved(true);
      onToggle?.(true);
      updateStatus('success');

      const t2 = window.setTimeout(() => {
        updateStatus('saved');
      }, successDuration);
      timersRef.current.push(t2);
    }, loadingDuration);
    timersRef.current.push(t1);
  };

  const styleClass =
    phase === 'success'
      ? 'border-[#34D399]/50 bg-[#13291E] text-[#34D399]'
      : phase === 'saved'
        ? 'border-[#FF4D1A] bg-[#241611] text-[#FF4D1A]'
        : phase === 'loading'
          ? 'border-[#38322D] bg-[#1F1A17] text-[#AAA398]'
          : 'border-[#322C28] bg-[#1B1816] hover:border-[#4A423C] text-[#EAE6E1]';

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      disabled={phase === 'loading'}
      whileTap={{ scale: 0.96 }}
      aria-pressed={isSaved}
      aria-label={isSaved ? savedText : idleText}
      className={`inline-flex items-center justify-center border transition-colors cursor-pointer shrink-0 disabled:cursor-wait ${SIZE_CLASSES[size]} ${styleClass} ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {phase === 'loading' && (
          <motion.span
            key="loading"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1.5"
          >
            <Loader2 className="w-4 h-4 animate-spin" />
          </motion.span>
        )}
        {phase === 'success' && (
          <motion.span
            key="success"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" strokeWidth={2.5} />
            <span className="hidden sm:inline">{savedText}</span>
          </motion.span>
        )}
        {phase === 'saved' && (
          <motion.span
            key="saved"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1.5"
          >
            <Heart className="w-4 h-4" strokeWidth={1.9} fill="currentColor" />
            <span className="hidden sm:inline">{savedText}</span>
          </motion.span>
        )}
        {phase === 'idle' && (
          <motion.span
            key="idle"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1.5"
          >
            <Heart className="w-4 h-4" strokeWidth={1.8} />
            <span className="hidden sm:inline">{idleText}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
};

export default SaveToggle;
