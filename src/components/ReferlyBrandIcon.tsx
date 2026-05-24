import React from 'react';

interface ReferlyBrandIconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
  size?: number | string;
}

export const ReferlyBrandIcon: React.FC<ReferlyBrandIconProps> = ({
  className = '',
  size,
  ...props
}) => {
  return (
    <svg
      width={size || "1024"}
      height={size || "1024"}
      viewBox="0 0 1024 1024"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} transition-all duration-300`}
      {...props}
    >
      <defs>
        <linearGradient id="gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#60a5fa" />
        </linearGradient>
        
        {/* Soft elegant neon drop shadow */}
        <filter id="iconGlow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="8" stdDeviation="12" floodColor="#2563eb" floodOpacity="0.15" />
        </filter>
      </defs>

      {/* Styled stylized geometric network "Referly R" */}
      <g filter="url(#iconGlow)">
        {/* Background Accent Element - Deep blue network ring */}
        <path 
          d="M 512 128 C 300 128 128 300 128 512 C 128 724 300 896 512 896 L 512 820 C 342 820 204 682 204 512 C 204 342 342 204 512 204 C 682 204 820 342 820 512 C 820 597 785 674 729 729 L 783 783 C 856 710 900 609 900 512 C 900 300 728 128 512 128 Z" 
          fill="#0f172a" 
          className="dark:fill-slate-200"
          opacity="0.15"
        />

        {/* Dynamic Connected Node 1 - Top Right Opportunity node */}
        <circle cx="750" cy="274" r="32" fill="#10b981" />
        <circle cx="750" cy="274" r="16" fill="white" />

        {/* Dynamic Connected Node 2 - Bottom Left Origin Node */}
        <circle cx="274" cy="750" r="28" fill="#3b82f6" />
        <circle cx="274" cy="750" r="12" fill="white" />

        {/* Prime Opportunity Referral Arc Pathway */}
        <path 
          d="M 274 750 C 440 680 580 620 750 274" 
          stroke="url(#gradient)" 
          strokeWidth="16" 
          strokeLinecap="round" 
          strokeDasharray="16 12"
        />

        {/* Styled Professional "Referly" Logo Mark ("R") in pure gradients */}
        <path 
          d="M 320 280 H 580 C 670 280 740 350 740 440 C 740 530 670 600 580 600 H 420 v 220 H 320 V 280 Z M 420 380 V 500 H 580 C 613 500 640 473 640 440 C 640 407 613 380 580 380 H 420 Z" 
          fill="url(#gradient)" 
        />

        {/* Elegant Overlapping Loop signifying infinite referrals */}
        <path 
          d="M 520 600 L 710 820 H 840 L 620 570 C 580 585 550 595 520 600 Z" 
          fill="#0f172a" 
          className="dark:fill-slate-100" 
        />
      </g>
    </svg>
  );
};
