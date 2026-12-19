import React from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { type AppRoute } from '../App';

interface AnnouncementBarProps {
  visible: boolean;
  onDismiss: () => void;
  onNavigate: (to: AppRoute) => void;
}

export const AnnouncementBar: React.FC<AnnouncementBarProps> = ({
  visible,
  onDismiss,
  onNavigate,
}) => {
  if (!visible) return null;

  return (
    <div className="fixed top-0 inset-x-0 z-50 h-10 bg-[#12110F] border-b border-[#FF4D1C]/60 px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="mx-auto flex min-w-0 max-w-7xl flex-1 items-center justify-center gap-2.5 text-xs sm:text-sm">
        <span className="shrink-0 rounded-md bg-[#FF4D1C] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium text-[#12110F]">
          TESTING
        </span>

        <p className="truncate text-[#AAA398]">
          This is a testing preview — official CLOTHICO website will be live after brand owner approval.
        </p>

        <a
          href="/founder"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/founder');
          }}
          className="group hidden sm:inline-flex shrink-0 items-center gap-1 font-medium text-[#FF4D1C] cursor-pointer"
        >
          <span className="relative before:absolute before:-bottom-0.5 before:left-0 before:h-px before:w-full before:origin-right before:scale-x-0 before:bg-[#FF4D1C] before:transition-transform before:duration-300 before:ease-out group-hover:before:scale-x-100">
            Owner review
          </span>
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            strokeWidth={1.5}
          />
        </a>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss announcement"
        className="h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-lg text-[#FF4D1C] hover:text-[#FF4D1C]/70 transition-colors cursor-pointer"
      >
        <X className="h-4 w-4" strokeWidth={1.5} />
      </button>
    </div>
  );
};
