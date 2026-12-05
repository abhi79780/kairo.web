import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Exact original Kairo 8-ray blue starburst application icon.
 */
export const KairoAppIcon: React.FC<IconProps & { withTile?: boolean }> = ({
  className = '',
  size = 28,
  withTile = false,
}) => {
  const img = (
    <img
      src="/kairo-icon.png"
      alt="Kairo"
      width={size}
      height={size}
      draggable={false}
      style={{ width: size, height: size }}
      className={`object-contain select-none pointer-events-none ${withTile ? '' : className}`}
    />
  );

  if (!withTile) return img;

  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl bg-white shadow-sm border border-slate-200/80 p-1.5 ${className}`}
    >
      {img}
    </div>
  );
};

/**
 * Crisp 4-pane Windows logo.
 */
export const WindowsLogo: React.FC<IconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M2 3.5L10.8 2.3V11.2H2V3.5ZM12 2.1L22 0.7V11.2H12V2.1ZM2 12.4H10.8V21.5L2 20.3V12.4ZM12 12.4H22V23.1L12 21.7V12.4Z" />
  </svg>
);

/**
 * Original Kairo cloud-shaped blue mascot image with transparent background.
 */
export const KairoMascot: React.FC<{
  size?: number;
  className?: string;
  animateIdle?: boolean;
  isThinking?: boolean;
}> = ({ size = 84, className = '', animateIdle = true, isThinking = false }) => {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = animateIdle && !prefersReducedMotion;

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
      animate={
        isThinking && !prefersReducedMotion
          ? {
              y: [0, -4, 0],
              scale: [1, 1.03, 1],
            }
          : shouldAnimate
            ? {
                y: [0, -5, 0],
              }
            : undefined
      }
      transition={
        isThinking && !prefersReducedMotion
          ? {
              duration: 1.1,
              repeat: Infinity,
              ease: 'easeInOut',
            }
          : shouldAnimate
            ? {
                duration: 3.4,
                repeat: Infinity,
                ease: 'easeInOut',
              }
            : undefined
      }
    >
      <img
        src="/kairo-mascot.png"
        alt="Kairo mascot"
        draggable={false}
        className="h-full w-full object-contain pointer-events-none select-none"
      />
    </motion.div>
  );
};

/**
 * Realistic Windows cursor arrow with optional click ripple.
 */
export const RealisticCursor: React.FC<{
  clicking?: boolean;
  className?: string;
}> = ({ clicking = false, className = '' }) => (
  <div className={`relative pointer-events-none select-none ${className}`}>
    {clicking && (
      <motion.span
        initial={{ scale: 0.4, opacity: 0.9 }}
        animate={{ scale: 2.1, opacity: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="absolute -left-2 -top-2 w-6 h-6 rounded-full border-2 border-[#38BDF8] bg-[#1E6BFF]/25"
      />
    )}
    <motion.svg
      width="22"
      height="26"
      viewBox="0 0 22 26"
      fill="none"
      animate={{ scale: clicking ? 0.86 : 1 }}
      transition={{ duration: 0.12 }}
      style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.38))' }}
    >
      <path
        d="M2 2L2 20.5L6.8 15.8L10.3 23.2L13.1 21.8L9.6 14.5L16.5 14.5L2 2Z"
        fill="#FFFFFF"
        stroke="#0B1221"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </motion.svg>
  </div>
);
