import React from 'react';

interface LogoProps {
  size?: number;
  className?: string;
  logoUrl?: string;
  alt?: string;
}

export const CompeteEduLogo: React.FC<LogoProps> = ({ size = 36, className = '', logoUrl, alt = 'Logo' }) => {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={alt}
        style={{ width: size, height: size }}
        className={`shrink-0 object-cover rounded-xl bg-white ${className}`}
      />
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id="ceEduLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="55%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
        <linearGradient id="ceEduLogoAccent" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#A5F3FC" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#ceEduLogoGrad)" />
      {/* Graduation Cap (Mortarboard) */}
      <path d="M32 14L12 23.5L32 33L52 23.5L32 14Z" fill="url(#ceEduLogoAccent)" />
      {/* Cap Crown */}
      <path
        d="M21 28.5V36.5C21 39.8 25.9 42.5 32 42.5C38.1 42.5 43 39.8 43 36.5V28.5"
        stroke="white"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Tassel */}
      <path d="M49 25V36.5" stroke="#67E8F9" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="49" cy="38.5" r="2.3" fill="#67E8F9" />
      {/* Open Book Pages */}
      <path
        d="M15 47.5C20.5 45.2 26.5 45.5 32 49C37.5 45.5 43.5 45.2 49 47.5"
        stroke="white"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
