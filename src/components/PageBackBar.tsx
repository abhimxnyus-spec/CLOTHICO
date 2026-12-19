import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface PageBackBarProps {
  label?: string;
  onFallbackHome: () => void;
}

export const PageBackBar: React.FC<PageBackBarProps> = ({
  label = 'Back',
  onFallbackHome,
}) => {
  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      onFallbackHome();
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-22 pb-1">
      <button
        type="button"
        onClick={handleBack}
        className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-full bg-[#1C1A18] hover:bg-[#262421] active:scale-[0.98] border border-[#EFE9DE]/12 text-xs font-medium text-[#EFE9DE] transition-all cursor-pointer"
        aria-label={label}
      >
        <ArrowLeft className="w-4 h-4 text-[#FF4D1C]" strokeWidth={1.9} />
        <span>{label}</span>
      </button>
    </div>
  );
};
