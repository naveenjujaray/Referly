import React from 'react';

export const ReferlyHeroSVG: React.FC = () => {
  return (
    <svg
      viewBox="0 0 1000 562.5"
      width="100%"
      height="100%"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto select-none drop-shadow-xl"
    >
      <defs>
        {/* Soft elegant linear and radial gradients */}
        <linearGradient id="indigoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1e40af" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>

        <linearGradient id="tealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#14b8a6" />
        </linearGradient>

        <linearGradient id="purpleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#a78bfa" />
        </linearGradient>

        <linearGradient id="pathGradient" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#10b981" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#14b8a6" />
        </linearGradient>

        <radialGradient id="ambientBlue" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="ambientTeal" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#14b8a6" stopOpacity="0" />
        </radialGradient>

        {/* Drop shadow filter for floating components */}
        <filter id="cardShadow" x="-10%" y="-10%" width="130%" height="130%" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="16" stdDeviation="24" floodColor="#0f172a" floodOpacity="0.08" />
          <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#0f172a" floodOpacity="0.03" />
        </filter>

        <filter id="glowEffect" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Ambient background glow blobs */}
      <circle cx="650" cy="250" r="320" fill="url(#ambientBlue)" />
      <circle cx="800" cy="180" r="240" fill="url(#ambientTeal)" />

      {/* Abstract Grid Pattern overlay */}
      <g opacity="0.3" className="dark:opacity-20">
        <path d="M500 50 L500 500" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="8 8" className="dark:stroke-slate-800" />
        <path d="M650 50 L650 500" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="8 8" className="dark:stroke-slate-800" />
        <path d="M800 50 L800 500" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="8 8" className="dark:stroke-slate-800" />
        <path d="M400 150 L900 150" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="8 8" className="dark:stroke-slate-800" />
        <path d="M400 300 L900 300" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="8 8" className="dark:stroke-slate-800" />
        <path d="M400 450 L900 450" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="8 8" className="dark:stroke-slate-800" />
      </g>

      {/* --- LEFT HAND WORDMARK & ADVERTISING BADGES --- */}
      <g transform="translate(60, 160)">
        {/* Referly Logo Symbol */}
        <rect width="54" height="54" rx="16" fill="url(#indigoGrad)" />
        <path d="M19 16 H35 C38 16 40 18 41 21 C41 24 39 26 36 27 L42 39 H34 L29 28 H25 V39 H19 V16 Z M25 21 V24 H33 C34 24 35 23 35 22.5 C35 22 34 21 33 21 H25 Z" fill="white" />
        
        {/* Title */}
        <text x="75" y="42" fontFamily="system-ui, -apple-system, sans-serif" fontSize="48" fontWeight="800" fill="#0f172a" className="dark:fill-white" letterSpacing="-1.5">
          Referly
        </text>

        {/* Tagline */}
        <text x="2" y="85" fontFamily="system-ui, -apple-system, sans-serif" fontSize="18" fontWeight="700" fill="#2563eb" letterSpacing="0.5">
          Built for your next opportunity.
        </text>

        {/* Dynamic value pills */}
        <g transform="translate(0, 120)">
          {/* Pill 1 */}
          <rect width="180" height="32" rx="16" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1" className="dark:fill-slate-900/80 dark:stroke-slate-800" />
          <circle cx="16" cy="16" r="5" fill="#3b82f6" />
          <text x="32" y="21" fontFamily="system-ui, -apple-system, sans-serif" fontSize="11" fontWeight="600" fill="#1e40af" className="dark:fill-blue-400">Verified Recruiting Managers</text>

          {/* Pill 2 */}
          <rect x="0" y="44" width="165" height="32" rx="16" fill="#f0fdfa" stroke="#99f6e4" strokeWidth="1" className="dark:fill-slate-900/80 dark:stroke-slate-800" />
          <path d="M14 62 L18 66 L24 58" stroke="#0d9488" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="32" y="65" fontFamily="system-ui, -apple-system, sans-serif" fontSize="11" fontWeight="600" fill="#0f766e" className="dark:fill-teal-400">Direct Fast-Track Referrals</text>
        </g>

        {/* Minimal illustrative UI mockup card */}
        <g transform="translate(0, 230)" opacity="0.8">
          <line x1="0" y1="0" x2="280" y2="0" stroke="#e2e8f0" strokeWidth="2" className="dark:stroke-slate-800" />
          <text x="0" y="24" fontFamily="system-ui, -apple-system, sans-serif" fontSize="11" fontWeight="700" fill="#94a3b8" letterSpacing="1">WORKSPACE MEMBERSHIP</text>
          <text x="0" y="48" fontFamily="system-ui, -apple-system, sans-serif" fontSize="13" fontWeight="500" fill="#475569" className="dark:fill-slate-400">Syncs with Google Auth Credentials.</text>
        </g>
      </g>

      {/* --- RIGHT HAND NETWORK / REFERRAL SYSTEM --- */}

      {/* Network Pathways (Connection Lines) */}
      <g>
        {/* Bottom Talent to Middle Connector */}
        <path d="M 520 400 Q 610 380 670 280" fill="none" stroke="#cbd5e1" strokeWidth="3" className="dark:stroke-slate-800" />
        
        {/* Left Side Connection to Middle Connector */}
        <path d="M 440 220 Q 560 210 670 280" fill="none" stroke="#cbd5e1" strokeWidth="2.5" className="dark:stroke-slate-800" />

        {/* Middle Connector to Gold Portal (The Prime Route) */}
        <path
          d="M 670 280 C 720 280, 750 200, 830 200"
          fill="none"
          stroke="url(#pathGradient)"
          strokeWidth="6"
          strokeLinecap="round"
          filter="url(#glowEffect)"
        />
        
        {/* Tiny animated dots representing referral transmission */}
        <circle cx="585" cy="350" r="4" fill="#3b82f6" />
        <circle cx="730" cy="254" r="5" fill="#10b981" />
        <circle cx="795" cy="207" r="4" fill="#14b8a6" />
      </g>

      {/* Nodes / Interconnected pathways */}
      <g>
        {/* Opportunity Portal Node (Ultimate Destination) */}
        <g transform="translate(830, 200)" filter="url(#glowEffect)">
          <circle r="22" fill="#14b8a6" />
          <circle r="14" fill="white" />
          <polygon points="0,-7 6,4 -6,4" fill="#0d9488" transform="translate(0, 1)" />
        </g>

        {/* Central Router Node */}
        <g transform="translate(670, 280)">
          <circle r="14" fill="#3b82f6" stroke="white" strokeWidth="3" filter="url(#cardShadow)" />
          <circle r="6" fill="white" />
        </g>
      </g>

      {/* --- FLOATING SaaS CARDS --- */}

      {/* CARD 1: Software Engineer (Applicant Talent Card) */}
      <g transform="translate(380, 310)" filter="url(#cardShadow)">
        <rect width="210" height="115" rx="20" fill="white" stroke="#f1f5f9" strokeWidth="1.5" className="dark:fill-slate-900 dark:stroke-slate-800" />
        
        {/* Person avatar */}
        <rect x="18" y="18" width="38" height="38" rx="10" fill="#eff6ff" />
        <text x="28" y="42" fontFamily="system-ui, -apple-system, sans-serif" fontSize="16" fontWeight="bold" fill="#2563eb">J</text>
        <circle cx="48" cy="48" r="5" fill="#10b981" stroke="white" strokeWidth="1.5" />

        {/* Details */}
        <text x="68" y="34" fontFamily="system-ui, -apple-system, sans-serif" fontSize="13" fontWeight="700" fill="#0f172a" className="dark:fill-white">John D.</text>
        <text x="68" y="48" fontFamily="system-ui, -apple-system, sans-serif" fontSize="10" fontWeight="600" fill="#64748b" className="dark:fill-slate-400">Software Engineer</text>

        {/* Separator line */}
        <line x1="18" y1="70" x2="192" y2="70" stroke="#f1f5f9" strokeWidth="1.5" className="dark:stroke-slate-800" />

        {/* Verified LinkedIn pill */}
        <rect x="18" y="80" width="134" height="20" rx="10" fill="#f0fdf4" className="dark:fill-emerald-950/30" />
        {/* Check circle inside badge */}
        <circle cx="28" cy="90" r="6" fill="#10b981" />
        <path d="M26 90 L27.5 91.5 L30 88.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
        <text x="39" y="93" fontFamily="system-ui, -apple-system, sans-serif" fontSize="9" fontWeight="700" fill="#15803d" className="dark:fill-emerald-400">LINKEDIN VERIFIED</text>

        {/* Company reference badge */}
        <rect x="157" y="80" width="35" height="20" rx="10" fill="#eff6ff" className="dark:fill-slate-800" />
        <text x="163" y="93" fontFamily="system-ui, -apple-system, sans-serif" fontSize="9" fontWeight="700" fill="#1e40af" className="dark:fill-blue-400">META</text>
      </g>

      {/* CARD 2: The Direct Connection Verified Recruiter (Google Manager Card) */}
      <g transform="translate(680, 50)" filter="url(#cardShadow)">
        <rect width="230" height="110" rx="22" fill="white" stroke="#f1f5f9" strokeWidth="1.5" className="dark:fill-slate-900 dark:stroke-slate-800" />
        
        {/* Google branding colored dot */}
        <rect x="18" y="18" width="36" height="36" rx="10" fill="#fcfcfc" stroke="#f1f5f9" strokeWidth="1" className="dark:fill-slate-950 dark:stroke-slate-800" />
        <path d="M30 36 C34.5 36 36.8 33 36.8 29.8 C36.8 28.5 36.7 27.5 36.4 26.5 H30 V29.8 H33.8 C33.5 31 32.5 32.8 30.5 32.8 C28.7 32.8 27.1 31.4 26.6 29.7 C26 28 27.3 26.2 29 26.2 C30 26.2 30.8 26.6 31.3 27 L33.6 24.8 C32.2 23.5 30.5 22.8 28.5 22.8 C24.4 22.8 21.2 26 21.2 30 C21.2 34 24.4 37.2 28.5 37.2 Z" fill="#4285F4" transform="scale(0.85) translate(8, 6)" />

        {/* Recruiter Identity */}
        <text x="64" y="34" fontFamily="system-ui, -apple-system, sans-serif" fontSize="13" fontWeight="700" fill="#0f172a" className="dark:fill-white">Google Recruiter</text>
        <text x="64" y="47" fontFamily="system-ui, -apple-system, sans-serif" fontSize="10" fontWeight="600" fill="#0d9488" className="dark:fill-teal-400">Active - Hiring Now</text>

        {/* Separator line */}
        <line x1="18" y1="66" x2="212" y2="66" stroke="#f1f5f9" strokeWidth="1.5" className="dark:stroke-slate-800" />

        {/* Connection Link status display */}
        <path d="M22 84 C22 81 24 79 27 79 H50 C53 79 55 81 55 84" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" />
        <text x="32" y="89" fontFamily="system-ui, -apple-system, sans-serif" fontSize="10" fontWeight="700" fill="#2563eb" className="dark:fill-blue-400">👍 98% RESPONSE</text>

        <rect x="138" y="75" width="74" height="20" rx="10" fill="#f0f9ff" className="dark:fill-sky-950/40" />
        <text x="145" y="88" fontFamily="system-ui, -apple-system, sans-serif" fontSize="9" fontWeight="bold" fill="#0369a1" className="dark:fill-sky-400 font-sans">Direct Message</text>
      </g>

      {/* CARD 3: Referly Status Badge (Small Stats Widget) */}
      <g transform="translate(620, 390)" filter="url(#cardShadow)">
        <rect width="180" height="75" rx="18" fill="white" stroke="#f1f5f9" strokeWidth="1.5" className="dark:fill-slate-900 dark:stroke-slate-800" />
        
        {/* Little mini bar chart indicator */}
        <path d="M 22 55 L 22 35 M 30 55 L 30 20 M 38 55 L 38 42 M 46 55 L 46 15" stroke="url(#tealGrad)" strokeWidth="4.5" strokeLinecap="round" />
        
        {/* Dynamic score */}
        <text x="64" y="32" fontFamily="system-ui, -apple-system, sans-serif" fontSize="10" fontWeight="700" fill="#94a3b8">SUCCESS INDEX</text>
        <text x="64" y="52" fontFamily="system-ui, -apple-system, sans-serif" fontSize="18" fontWeight="800" fill="#0f172a" className="dark:fill-white">+145%</text>
        <text x="118" y="50" fontFamily="system-ui, -apple-system, sans-serif" fontSize="9" fontWeight="600" fill="#10b981">Referral Boost</text>
      </g>

      {/* Sparkles / Dynamic design decorations */}
      <g>
        {/* Sparkle 1 */}
        <path d="M510,120 Q515,120 515,115 Q515,120 520,120 Q515,120 515,125 Q515,120 510,120 Z" fill="#eab308" />
        {/* Sparkle 2 */}
        <path d="M850,340 Q854,340 854,336 Q854,340 858,340 Q854,340 854,344 Q854,340 850,340 Z" fill="#14b8a6" />
        {/* Sparkle 3 */}
        <path d="M620,10 Q623,10 623,7 Q623,10 626,10 Q623,10 623,13 Q623,10 620,10 Z" fill="#3b82f6" />
      </g>
    </svg>
  );
};
