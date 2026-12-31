import React, { useState } from 'react';
import type { ChroniclePlateVariant } from './types';

interface ChroniclePlateProps {
  image?: string;
  imageAlt?: string;
  plateVariant?: ChroniclePlateVariant;
  accessionNumber: string;
  title: string;
  className?: string;
  priority?: boolean;
}

function ArchitecturalSvgPlate({
  variant,
  accessionNumber,
  title,
}: {
  variant: ChroniclePlateVariant;
  accessionNumber: string;
  title: string;
}) {
  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#0B0F18] flex items-center justify-center select-none"
      role="img"
      aria-label={`${title} — archival editorial plate`}
    >
      <svg
        viewBox="0 0 800 600"
        className="w-full h-full object-cover"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`goldGlow-${variant}`} cx="50%" cy="48%" r="55%">
            <stop offset="0%" stopColor="#D4AF6A" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#7C5E2A" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#07090F" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="800" height="600" fill="#0B0F18" />
        <rect width="800" height="600" fill={`url(#goldGlow-${variant})`} />

        {/* Subtle museum frame hairline */}
        <rect
          x="36"
          y="36"
          width="728"
          height="528"
          fill="none"
          stroke="#D4AF6A"
          strokeOpacity="0.18"
          strokeWidth="1"
        />

        {variant === 'vitalgarden' && (
          <g transform="translate(400 295)" stroke="#D4AF6A" fill="none">
            {[210, 168, 128, 90, 54].map((r, i) => (
              <circle
                key={r}
                r={r}
                strokeOpacity={0.14 + i * 0.1}
                strokeWidth={i === 2 ? 1.5 : 1}
              />
            ))}
            <line x1="-240" y1="0" x2="240" y2="0" strokeOpacity="0.12" />
            <line x1="0" y1="-220" x2="0" y2="220" strokeOpacity="0.12" />
            <path
              d="M0,-128 C48,-76 48,0 0,0 C-48,0 -48,-76 0,-128 Z"
              fill="#D4AF6A"
              fillOpacity="0.12"
              strokeOpacity="0.55"
            />
            <path
              d="M0,128 C48,76 48,0 0,0 C-48,0 -48,76 0,128 Z"
              strokeOpacity="0.32"
            />
            <circle r="7" fill="#E5C98E" stroke="none" />
          </g>
        )}

        {variant === 'carebridge' && (
          <g stroke="#D4AF6A" fill="none">
            {[150, 260, 370, 480, 590, 650].map((x) => (
              <line key={x} x1={x} y1="120" x2={x} y2="465" strokeOpacity="0.1" />
            ))}
            {[180, 290, 400].map((y) => (
              <line key={y} x1="120" y1={y} x2="680" y2={y} strokeOpacity="0.1" />
            ))}
            <path
              d="M170,400 L310,290 L490,290 L630,180"
              strokeOpacity="0.72"
              strokeWidth="1.75"
            />
            <path
              d="M170,290 L310,400 L490,180 L630,290"
              strokeOpacity="0.28"
              strokeDasharray="6 6"
            />
            {[
              [170, 400],
              [310, 290],
              [490, 290],
              [630, 180],
            ].map(([cx, cy], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r="18" fill="#0B0F18" strokeOpacity="0.55" />
                <circle cx={cx} cy={cy} r="4.5" fill="#E5C98E" stroke="none" />
              </g>
            ))}
          </g>
        )}

        {variant === 'clawops' && (
          <g stroke="#D4AF6A" fill="none">
            {[
              { x: 185, y: 155, label: 'CONFIG' },
              { x: 435, y: 155, label: 'AUTH' },
              { x: 185, y: 315, label: 'BRIDGE' },
              { x: 435, y: 315, label: 'GATEWAY' },
            ].map((cell) => (
              <g key={cell.label}>
                <rect
                  x={cell.x}
                  y={cell.y}
                  width="180"
                  height="112"
                  strokeOpacity="0.4"
                  fill="#D4AF6A"
                  fillOpacity="0.04"
                />
                <line
                  x1={cell.x + 20}
                  y1={cell.y + 32}
                  x2={cell.x + 110}
                  y2={cell.y + 32}
                  strokeOpacity="0.55"
                />
                <line
                  x1={cell.x + 20}
                  y1={cell.y + 78}
                  x2={cell.x + 150}
                  y2={cell.y + 78}
                  strokeOpacity="0.18"
                />
                <circle cx={cell.x + 156} cy={cell.y + 32} r="3.5" fill="#E5C98E" stroke="none" />
              </g>
            ))}
            <line x1="365" y1="211" x2="435" y2="211" strokeOpacity="0.5" />
            <line x1="365" y1="371" x2="435" y2="371" strokeOpacity="0.5" />
            <line x1="275" y1="267" x2="275" y2="315" strokeOpacity="0.5" />
            <line x1="525" y1="267" x2="525" y2="315" strokeOpacity="0.5" />
          </g>
        )}

        {variant === 'microbiz' && (
          <g stroke="#D4AF6A" fill="none">
            {[110, 175, 240, 305, 370, 435].map((y, i) => (
              <line
                key={y}
                x1="150"
                y1={y}
                x2={650 - (i % 2 === 0 ? 0 : 75)}
                y2={y}
                strokeOpacity={0.14 + (i === 2 ? 0.25 : 0)}
              />
            ))}
            {[210, 290, 370, 450, 530].map((x, idx) => {
              const h = [72, 128, 166, 208, 250][idx];
              return (
                <rect
                  key={x}
                  x={x}
                  y={435 - h}
                  width="36"
                  height={h}
                  fill="#D4AF6A"
                  fillOpacity={0.07 + idx * 0.035}
                  strokeOpacity="0.5"
                />
              );
            })}
            <polyline
              points="228,363 308,307 388,269 468,227 548,185"
              stroke="#E5C98E"
              strokeOpacity="0.85"
              strokeWidth="1.5"
            />
          </g>
        )}

        {variant === 'opencare' && (
          <g transform="translate(400 295)" stroke="#D4AF6A" fill="none">
            <ellipse rx="235" ry="125" strokeOpacity="0.18" />
            <ellipse rx="155" ry="205" strokeOpacity="0.14" transform="rotate(28)" />
            <ellipse rx="155" ry="205" strokeOpacity="0.14" transform="rotate(-28)" />
            {[
              [0, 0, 10],
              [-165, -45, 5],
              [-110, 88, 5],
              [145, -72, 5],
              [172, 46, 5],
              [18, -148, 4.5],
              [-18, 146, 4.5],
            ].map(([cx, cy, r], idx) => (
              <g key={idx}>
                {idx > 0 && (
                  <line x1="0" y1="0" x2={cx} y2={cy} strokeOpacity="0.3" strokeWidth="1" />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={r + 10}
                  fill="#0B0F18"
                  strokeOpacity={idx === 0 ? 0.72 : 0.4}
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={r * 0.48}
                  fill="#E5C98E"
                  stroke="none"
                />
              </g>
            ))}
          </g>
        )}

        <text
          x="64"
          y="78"
          fill="#D4AF6A"
          fillOpacity="0.68"
          fontFamily="JetBrains Mono, monospace"
          fontSize="13"
          letterSpacing="3"
        >
          {accessionNumber}
        </text>
        <text
          x="64"
          y="534"
          fill="#F4EFE6"
          fillOpacity="0.52"
          fontFamily="JetBrains Mono, monospace"
          fontSize="11"
          letterSpacing="2"
        >
          {title.toUpperCase().slice(0, 42)}
        </text>
      </svg>
    </div>
  );
}

export const ChroniclePlate: React.FC<ChroniclePlateProps> = ({
  image,
  imageAlt,
  plateVariant = 'opencare',
  accessionNumber,
  title,
  className = '',
  priority = false,
}) => {
  const [imageFailed, setImageFailed] = useState(false);

  if (image && !imageFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#0B0F18] ${className}`}>
        <img
          src={image}
          alt={imageAlt || title}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07090F]/70 via-transparent to-transparent"
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#0B0F18] ${className}`}>
      <ArchitecturalSvgPlate
        variant={plateVariant}
        accessionNumber={accessionNumber}
        title={title}
      />
    </div>
  );
};
