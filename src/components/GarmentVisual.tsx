import React from 'react';
import type { ColorOption, GarmentType, PrintThemeId } from '../data/products';

interface GarmentVisualProps {
  garmentType: GarmentType;
  color: ColorOption;
  themeId: PrintThemeId;
  customText?: string;
  view?: 'front' | 'back';
  uploadedImage?: string | null;
  className?: string;
}

export const GarmentVisual: React.FC<GarmentVisualProps> = ({
  garmentType,
  color,
  themeId,
  customText,
  view = 'back',
  uploadedImage,
  className = '',
}) => {
  const isHoodie =
    garmentType === 'hoodie' ||
    garmentType === 'double-zipper' ||
    garmentType === 'acid-wash';
  const isZipper = garmentType === 'double-zipper';
  const isAcid = garmentType === 'acid-wash';
  const isWaffle = garmentType === 'waffle-tee';
  const isBag = garmentType === 'tote-bag';

  const inkColor = color.textContrast === 'dark' ? '#111111' : '#F2EBD5';
  const accentColor = '#FF4D1C';

  const renderGraphic = () => {
    if (uploadedImage) {
      return (
        <g>
          <defs>
            <clipPath id="artClip">
              <rect x="115" y="128" width="90" height="105" rx="6" />
            </clipPath>
          </defs>
          <image
            href={uploadedImage}
            x="115"
            y="128"
            width="90"
            height="105"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#artClip)"
          />
          <rect
            x="115"
            y="128"
            width="90"
            height="105"
            rx="6"
            fill="none"
            stroke={inkColor}
            strokeOpacity="0.25"
            strokeWidth="1.5"
          />
          {customText && (
            <text
              x="160"
              y="250"
              textAnchor="middle"
              fill={inkColor}
              fontFamily="Syne, sans-serif"
              fontWeight="800"
              fontSize="11"
              letterSpacing="1.2"
            >
              {customText.slice(0, 22).toUpperCase()}
            </text>
          )}
        </g>
      );
    }

    if (view === 'front' && isZipper) {
      // Small chest crest on front of zipper
      return (
        <g transform="translate(178, 132)">
          <circle cx="14" cy="14" r="13" stroke={accentColor} strokeWidth="1.5" fill="none" />
          <text
            x="14"
            y="18"
            textAnchor="middle"
            fill={inkColor}
            fontFamily="Syne, sans-serif"
            fontWeight="800"
            fontSize="12"
          >
            C
          </text>
        </g>
      );
    }

    switch (themeId) {
      case 'dogra':
        return (
          <g>
            {/* Geometric Tawi / Mountain Crest */}
            <polygon
              points="160,124 196,178 124,178"
              fill="none"
              stroke={accentColor}
              strokeWidth="2.8"
            />
            <polygon
              points="160,138 184,178 136,178"
              fill={accentColor}
              fillOpacity="0.18"
              stroke={inkColor}
              strokeWidth="1.4"
            />
            <circle cx="160" cy="116" r="5" fill={accentColor} />
            <text
              x="160"
              y="198"
              textAnchor="middle"
              fill={inkColor}
              fontFamily="Noto Sans Devanagari, Syne, sans-serif"
              fontWeight="800"
              fontSize="16"
            >
              जम्मू
            </text>
            <text
              x="160"
              y="216"
              textAnchor="middle"
              fill={inkColor}
              fontFamily="Space Grotesk, sans-serif"
              fontWeight="700"
              fontSize="10"
              letterSpacing="2.4"
            >
              {customText ? customText.slice(0, 22).toUpperCase() : 'JAMMU DE DOGRE'}
            </text>
            <text
              x="160"
              y="230"
              textAnchor="middle"
              fill={accentColor}
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              fontSize="6.5"
              letterSpacing="1.6"
            >
              KHAND MITHE LOK DOGRE
            </text>
          </g>
        );
      case 'mahakal':
        return (
          <g>
            {/* Trishul + Crescent motif */}
            <line x1="160" y1="118" x2="160" y2="188" stroke={accentColor} strokeWidth="3" strokeLinecap="round" />
            <path
              d="M142 132 C142 152, 178 152, 178 132"
              fill="none"
              stroke={accentColor}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle cx="160" cy="160" r="16" stroke={inkColor} strokeOpacity="0.35" strokeWidth="1.2" fill="none" />
            <text
              x="160"
              y="208"
              textAnchor="middle"
              fill={inkColor}
              fontFamily="Noto Sans Devanagari, sans-serif"
              fontWeight="800"
              fontSize="15"
            >
              महाकाल • रुद्र
            </text>
            <text
              x="160"
              y="225"
              textAnchor="middle"
              fill={accentColor}
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              fontSize="7"
              letterSpacing="2"
            >
              {customText ? customText.slice(0, 22).toUpperCase() : 'HAR HAR MAHAKAL'}
            </text>
          </g>
        );
      case 'vintage':
        return (
          <g>
            <rect
              x="114"
              y="136"
              width="92"
              height="68"
              rx="4"
              fill="none"
              stroke={inkColor}
              strokeWidth="2"
            />
            <text
              x="160"
              y="162"
              textAnchor="middle"
              fill={inkColor}
              fontFamily="Syne, sans-serif"
              fontWeight="800"
              fontSize="13"
              letterSpacing="1.5"
            >
              KEEP CLASSIC
            </text>
            <text
              x="160"
              y="180"
              textAnchor="middle"
              fill={accentColor}
              fontFamily="Syne, sans-serif"
              fontWeight="800"
              fontSize="15"
              letterSpacing="2"
            >
              ALIVE
            </text>
            <text
              x="160"
              y="196"
              textAnchor="middle"
              fill={inkColor}
              fontFamily="JetBrains Mono, monospace"
              fontSize="7"
              letterSpacing="2"
            >
              {customText ? customText.slice(0, 22).toUpperCase() : 'EST. JAMMU • 450 GSM'}
            </text>
          </g>
        );
      case 'crest':
      case 'custom':
      default:
        return (
          <g>
            <circle cx="160" cy="158" r="28" fill="none" stroke={inkColor} strokeWidth="2" />
            <circle cx="160" cy="158" r="23" fill="none" stroke={accentColor} strokeWidth="1" strokeDasharray="3 3" />
            <text
              x="160"
              y="166"
              textAnchor="middle"
              fill={inkColor}
              fontFamily="Syne, sans-serif"
              fontWeight="800"
              fontSize="24"
            >
              C
            </text>
            <text
              x="160"
              y="204"
              textAnchor="middle"
              fill={inkColor}
              fontFamily="Syne, sans-serif"
              fontWeight="800"
              fontSize="11"
              letterSpacing="2"
            >
              {customText ? customText.slice(0, 20).toUpperCase() : 'CLOTHICO'}
            </text>
            <text
              x="160"
              y="219"
              textAnchor="middle"
              fill={accentColor}
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              fontSize="6.8"
              letterSpacing="1.6"
            >
              WEAR THE CHANGE
            </text>
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 320 340"
      className={`w-full h-full drop-shadow-[0_24px_38px_rgba(0,0,0,0.65)] ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="garmentShade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="50%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
        </linearGradient>
        <filter id="acidNoise">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" result="noise" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.22" />
          </feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <pattern id="wafflePattern" width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M 8 0 L 0 0 0 8" fill="none" stroke="#000000" strokeOpacity="0.16" strokeWidth="1" />
        </pattern>
      </defs>

      {isBag ? (
        <g>
          {/* Tote Straps */}
          <path
            d="M118 118 C118 54, 202 54, 202 118"
            fill="none"
            stroke={color.hex}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M118 118 C118 54, 202 54, 202 118"
            fill="none"
            stroke="#000000"
            strokeOpacity="0.22"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Tote Body */}
          <path
            d="M78 116 L242 116 L252 302 Q160 310 68 302 Z"
            fill={color.hex}
            stroke="#000000"
            strokeOpacity="0.28"
            strokeWidth="1.5"
          />
          <path
            d="M78 124 L242 124"
            stroke="#000000"
            strokeOpacity="0.18"
            strokeWidth="1.2"
          />
          <path
            d="M78 116 L242 116 L252 302 Q160 310 68 302 Z"
            fill="url(#garmentShade)"
            pointerEvents="none"
          />
        </g>
      ) : isHoodie ? (
        <g>
          {/* Left & Right Drop-Shoulder Sleeves */}
          <path
            d="M84 90 L30 142 L56 248 L86 246 L96 155 Z"
            fill={color.hex}
            stroke="#000000"
            strokeOpacity="0.25"
            strokeWidth="1.5"
          />
          <path
            d="M236 90 L290 142 L264 248 L234 246 L224 155 Z"
            fill={color.hex}
            stroke="#000000"
            strokeOpacity="0.25"
            strokeWidth="1.5"
          />
          {/* Main Torso */}
          <path
            d="M84 90 Q160 72 236 90 L236 278 Q160 286 84 278 Z"
            fill={color.hex}
            stroke="#000000"
            strokeOpacity="0.25"
            strokeWidth="1.5"
          />
          {/* Ribbed Waistband & Cuffs */}
          <path d="M84 274 Q160 282 236 274 L234 294 Q160 300 86 294 Z" fill={color.hex} />
          <path d="M84 274 Q160 282 236 274 L234 294 Q160 300 86 294 Z" fill="#000000" fillOpacity="0.14" />
          <rect x="55" y="246" width="31" height="14" rx="2" fill={color.hex} />
          <rect x="55" y="246" width="31" height="14" rx="2" fill="#000000" fillOpacity="0.14" />
          <rect x="234" y="246" width="31" height="14" rx="2" fill={color.hex} />
          <rect x="234" y="246" width="31" height="14" rx="2" fill="#000000" fillOpacity="0.14" />

          {/* Hood */}
          {view === 'back' ? (
            <path
              d="M112 84 C112 36, 208 36, 208 84 C196 102, 124 102, 112 84 Z"
              fill={color.hex}
              stroke="#000000"
              strokeOpacity="0.25"
              strokeWidth="1.5"
            />
          ) : (
            <g>
              <path
                d="M112 84 C112 40, 208 40, 208 84 C190 105, 130 105, 112 84 Z"
                fill={color.hex}
                stroke="#000000"
                strokeOpacity="0.25"
                strokeWidth="1.5"
              />
              <path
                d="M126 84 C135 58, 185 58, 194 84 C180 96, 140 96, 126 84 Z"
                fill="#000000"
                fillOpacity="0.28"
              />
              {/* Drawstrings */}
              {!isZipper && (
                <>
                  <line x1="148" y1="96" x2="146" y2="136" stroke={inkColor} strokeOpacity="0.7" strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="172" y1="96" x2="174" y2="136" stroke={inkColor} strokeOpacity="0.7" strokeWidth="2.5" strokeLinecap="round" />
                </>
              )}
              {/* Kangaroo Pocket */}
              <path
                d="M114 212 L206 212 L214 256 L106 256 Z"
                fill="#000000"
                fillOpacity="0.1"
                stroke="#000000"
                strokeOpacity="0.2"
                strokeWidth="1.2"
              />
            </g>
          )}

          {/* Double Zipper Metallic Line */}
          {isZipper && view === 'front' && (
            <g>
              <line x1="160" y1="96" x2="160" y2="294" stroke="#D4D4D8" strokeWidth="3" strokeDasharray="3 2" />
              <rect x="155" y="114" width="10" height="14" rx="2" fill="#E4E4E7" stroke="#18181B" strokeWidth="1" />
              <rect x="155" y="256" width="10" height="14" rx="2" fill="#E4E4E7" stroke="#18181B" strokeWidth="1" />
            </g>
          )}

          {/* Acid wash overlay */}
          {isAcid && (
            <path
              d="M84 90 Q160 72 236 90 L236 278 Q160 286 84 278 Z"
              fill="#FFFFFF"
              filter="url(#acidNoise)"
            />
          )}

          {/* Studio lighting shading */}
          <path
            d="M84 90 Q160 72 236 90 L236 278 Q160 286 84 278 Z"
            fill="url(#garmentShade)"
            pointerEvents="none"
          />
        </g>
      ) : (
        /* Oversized Tee & Waffle Tee */
        <g>
          {/* Dropped Sleeves */}
          <path
            d="M84 78 L24 128 L52 174 L88 152 Z"
            fill={color.hex}
            stroke="#000000"
            strokeOpacity="0.25"
            strokeWidth="1.5"
          />
          <path
            d="M236 78 L296 128 L268 174 L232 152 Z"
            fill={color.hex}
            stroke="#000000"
            strokeOpacity="0.25"
            strokeWidth="1.5"
          />
          {/* Boxy Torso */}
          <path
            d="M84 78 Q160 66 236 78 L238 292 Q160 298 82 292 Z"
            fill={color.hex}
            stroke="#000000"
            strokeOpacity="0.25"
            strokeWidth="1.5"
          />
          {/* Ribbed Crew Neck */}
          <path
            d="M126 74 Q160 96 194 74"
            fill="none"
            stroke="#000000"
            strokeOpacity="0.35"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M126 74 Q160 96 194 74"
            fill="none"
            stroke={color.hex}
            strokeWidth="4"
            strokeLinecap="round"
          />
          {isWaffle && (
            <path
              d="M84 78 Q160 66 236 78 L238 292 Q160 298 82 292 Z"
              fill="url(#wafflePattern)"
            />
          )}
          <path
            d="M84 78 Q160 66 236 78 L238 292 Q160 298 82 292 Z"
            fill="url(#garmentShade)"
            pointerEvents="none"
          />
        </g>
      )}

      {/* Print Artwork */}
      {renderGraphic()}
    </svg>
  );
};
