import React from 'react';

export default function SabiRemixLogo({
  size = 'md',
  siteName = 'SabiRemix',
}: {
  size?: 'sm' | 'md' | 'lg';
  siteName?: string;
}) {
  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDim} shrink-0 drop-shadow-sm`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="srx-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="#0E1522" stroke="#1D293D" strokeWidth="1.5" />
        {/* Left split ticket half */}
        <path
          d="M10 12C10 10.8954 10.8954 10 12 10H18.5L15.5 30H12C10.8954 30 10 29.1046 10 28V12Z"
          fill="#10B981"
        />
        {/* Right split ticket half */}
        <path
          d="M22.5 10H28C29.1046 10 30 10.8954 30 12V28C30 29.1046 29.1046 30 28 30H19.5L22.5 10Z"
          fill="url(#srx-grad)"
        />
        {/* Diagonal remix cut line */}
        <path d="M20.5 7L17.5 33" stroke="#070B12" strokeWidth="2.2" strokeLinecap="round" />
      </svg>

      <span className={`${textSize} font-black tracking-tight text-white flex items-center gap-1.5`}>
        <span>{siteName}</span>
        <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-black tracking-wider text-emerald-400">
          PRO
        </span>
      </span>
    </span>
  );
}
