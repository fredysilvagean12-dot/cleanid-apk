import React from 'react';

interface BrandShieldLogoProps {
  size?: number;
  className?: string;
}

export const BrandShieldLogo: React.FC<BrandShieldLogoProps> = ({
  size = 36,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="CleanID Shield"
  >
    <defs>
      <linearGradient id="cleanid-grad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#06B6D4" />
      </linearGradient>
    </defs>
    <path
      d="M32 4L56 17.5V46.5L32 60L8 46.5V17.5L32 4Z"
      fill="#0B1626"
      stroke="url(#cleanid-grad)"
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <path
      d="M32 14L47 22.5V41.5L32 50L17 41.5V22.5L32 14Z"
      fill="#080D16"
      stroke="rgba(16,185,129,0.28)"
      strokeWidth="1.5"
    />
    <path
      d="M32 22.5C28.41 22.5 25.5 25.41 25.5 29C25.5 31.35 26.75 33.41 28.62 34.55L27 42.5H37L35.38 34.55C37.25 33.41 38.5 31.35 38.5 29C38.5 25.41 35.59 22.5 32 22.5Z"
      stroke="url(#cleanid-grad)"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <path
      d="M32 25.8L32.85 28.15L35.2 29L32.85 29.85L32 32.2L31.15 29.85L28.8 29L31.15 28.15L32 25.8Z"
      fill="#67E8F9"
    />
  </svg>
);
