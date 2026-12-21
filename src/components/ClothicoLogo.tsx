import React from 'react';

interface ClothicoLogoProps {
  size?: number;
  className?: string;
}

export const ClothicoLogo: React.FC<ClothicoLogoProps> = ({
  size = 44,
  className = '',
}) => {
  return (
    <img
      src="/images/clothico-logo.jpg"
      alt="CLOTHICO — Wear The Change"
      width={size}
      height={size}
      decoding="async"
      style={{ width: size, height: size }}
      className={`rounded-full object-cover border border-[#EFE9DE]/20 shrink-0 ${className}`}
    />
  );
};

export const InstagramIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);
