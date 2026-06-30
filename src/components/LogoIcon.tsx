import React from "react";

export function LogoIcon({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={className}
    >
      <defs>
        <linearGradient id="gradTop" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D67BAA" />
          <stop offset="100%" stopColor="#B05C8A" />
        </linearGradient>
        <linearGradient id="gradRight" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#B05C8A" />
          <stop offset="100%" stopColor="#883B65" />
        </linearGradient>
        <linearGradient id="gradBottom" x1="100%" y1="0%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#883B65" />
          <stop offset="100%" stopColor="#5C2744" />
        </linearGradient>
        <linearGradient id="gradLeft" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#5C2744" />
          <stop offset="100%" stopColor="#D67BAA" />
        </linearGradient>
        <clipPath id="clipTopLeft">
          <rect x="0" y="0" width="50" height="50" />
        </clipPath>
      </defs>
      
      <rect x="10" y="10" width="24" height="80" rx="12" fill="url(#gradLeft)" />
      <rect x="10" y="66" width="80" height="24" rx="12" fill="url(#gradBottom)" />
      <rect x="66" y="10" width="24" height="80" rx="12" fill="url(#gradRight)" />
      <rect x="10" y="10" width="80" height="24" rx="12" fill="url(#gradTop)" />
      <rect x="10" y="10" width="24" height="80" rx="12" fill="url(#gradLeft)" clipPath="url(#clipTopLeft)" />
    </svg>
  );
}
