import React, { useState, useMemo } from 'react';
import { Treemap, ResponsiveContainer, Tooltip } from 'recharts';
import { 
  Building2, 
  HelpCircle, 
  Layers, 
  Activity, 
  Filter, 
  CheckCircle2, 
  AlertCircle,
  Search,
  Sparkles
} from 'lucide-react';
import { Contact } from '../types';

interface CompanyTreemapProps {
  contacts: Contact[];
}

export const CompanyTreemap: React.FC<CompanyTreemapProps> = ({ contacts }) => {
  // Configurable states
  const [filterActiveOnly, setFilterActiveOnly] = useState<boolean>(false);
  const [limitCount, setLimitCount] = useState<number>(10);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Mobile viewport detection
  const [isMobile, setIsMobile] = React.useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 640;
  });

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      setIsMobile(window.innerWidth < 640);
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Normalize, group and compute statistics for companies
  const treemapData = useMemo(() => {
    const companyCounts: Record<string, { total: number; active: number; emails: string[] }> = {};

    contacts.forEach(contact => {
      // Cleanup and standardize company name
      const rawCompany = contact.company || '';
      const companyClean = rawCompany.trim();
      if (!companyClean) return;

      // Case-insensitive matching grouping (use first key casing encountered)
      const key = Object.keys(companyCounts).find(
        k => k.toLowerCase() === companyClean.toLowerCase()
      ) || companyClean;

      if (!companyCounts[key]) {
        companyCounts[key] = { total: 0, active: 0, emails: [] };
      }

      companyCounts[key].total += 1;
      if (contact.active) {
        companyCounts[key].active += 1;
      }
      if (contact.email) {
        companyCounts[key].emails.push(contact.email);
      }
    });

    // Map into flat array suitable for Recharts Treemap
    let dataList = Object.entries(companyCounts).map(([name, stats]) => {
      const displayValue = filterActiveOnly ? stats.active : stats.total;
      return {
        name,
        value: displayValue,
        total: stats.total,
        active: stats.active,
        emailsCount: stats.emails.length,
        // Calculate an activity ratio
        activityRate: stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0
      };
    });

    // Filter out zero values (e.g. if active only and has 0 active. Treemap fails if there are non-positive values)
    dataList = dataList.filter(item => item.value > 0);

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      dataList = dataList.filter(item => item.name.toLowerCase().includes(query));
    }

    // Sort descending by value (highest contact concentration first)
    dataList.sort((a, b) => b.value - a.value);

    // Slice to the requested limit
    if (limitCount > 0) {
      dataList = dataList.slice(0, limitCount);
    }

    return dataList;
  }, [contacts, filterActiveOnly, limitCount, searchQuery]);

  // General company statistics
  const statsSummary = useMemo(() => {
    const activeCompanies = new Set(contacts.map(c => (c.company || '').trim().toLowerCase()).filter(Boolean));
    const activeOnlyCompanies = new Set(
      contacts
        .filter(c => c.active)
        .map(c => (c.company || '').trim().toLowerCase())
        .filter(Boolean)
    );

    return {
      totalCompanies: activeCompanies.size,
      activeCompaniesCount: activeOnlyCompanies.size,
      mostPopulatedCompany: treemapData[0]?.name || 'N/A',
      highestPopulatedValue: treemapData[0]?.value || 0
    };
  }, [contacts, treemapData]);

  // Premium color pool specifically configured to fit beautifully with light/dark tailwind designs
  const COLOR_PALETTE = [
    '#2563eb', // Indigo Blue
    '#3b82f6', // Bright Blue
    '#6366f1', // Royal Purple
    '#4f46e5', // Deep Violet
    '#10b981', // Emerald Mint
    '#0d9488', // Deep Teal
    '#14b8a6', // Soft Teal
    '#06b6d4', // Sky Cyan
    '#8b5cf6', // Medium Violet
    '#ec4899', // Cotton Pink
  ];

  // Customized Recharts Treemap Item renderer
  const CustomTreemapItem = (props: any) => {
    const { x, y, width, height, index, name, value, total, active, activityRate } = props;
    
    // Choose color from palette based on index
    const baseColor = COLOR_PALETTE[index % COLOR_PALETTE.length];

    if (width < 25 || height < 15) return null;

    const isLarge = width > 100 && height > 50;
    const isMedium = width > 45 && height > 22;

    const fontSizeName = isLarge ? 12 : (width < 65 || height < 30 ? 8.5 : 10);
    const charLimit = Math.max(3, Math.floor(width / 6.5));
    
    // For mobile screen render only ranking number "1", "2", etc.
    const displayName = isMobile 
      ? `${index + 1}` 
      : (name.length > charLimit ? `${name.substring(0, charLimit - 1)}…` : name);

    const contactsLabel = width > 130 ? (value === 1 ? 'contact' : 'contacts') : 'cnt';

    const showPrimary = isMobile ? (width > 15 && height > 15) : isMedium;
    const showSecondary = !isMobile && isLarge;

    return (
      <g>
        {/* Rounded interactive SVGs */}
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          rx={6}
          ry={6}
          fill={baseColor}
          stroke="#ffffff"
          strokeWidth={1.5}
          strokeOpacity={0.15}
          className="transition-all duration-300 hover:brightness-105 active:scale-99"
          style={{ cursor: 'pointer' }}
        />
        {showPrimary && (
          <text
            x={x + width / 2}
            y={y + height / 2 + (showSecondary ? -5 : 3)}
            textAnchor="middle"
            fill="#ffffff"
            fontSize={fontSizeName}
            fontWeight="800"
            className="select-none pointer-events-none drop-shadow-[0_1.5px_4px_rgba(0,0,0,0.8)] font-sans"
            style={{ letterSpacing: '0.06em' }}
          >
            {displayName}
          </text>
        )}
        {showSecondary && (
          <text
            x={x + width / 2}
            y={y + height / 2 + 11}
            textAnchor="middle"
            fill="rgba(255, 255, 255, 0.95)"
            fontSize={9}
            fontWeight="600"
            className="select-none pointer-events-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)] font-mono"
            style={{ letterSpacing: '0.04em' }}
          >
            {value} {contactsLabel} ({activityRate}%)
          </text>
        )}
      </g>
    );
  };

  return (
    <div id="admin-company-treemap-card" className="bg-white dark:bg-transparent dark:premium-glass-card border border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] rounded-3xl p-6 shadow-sm dark:shadow-2xl space-y-6">
      
      {/* Visual Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-150/80 dark:border-white/5 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <Building2 className="w-5.5 h-5.5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-850 dark:text-slate-100 font-sans tracking-tight">
              Company Ecosystem Treemap
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              Comparative volume map of referenced recruiter companies
            </p>
          </div>
        </div>

        {/* Filters and Search controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Active only filter */}
          <button
            id="admin-treemap-toggle-active-only"
            onClick={() => setFilterActiveOnly(p => !p)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
              filterActiveOnly 
                ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-200 dark:border-blue-450/30 text-blue-700 dark:text-blue-400 shadow-xs' 
                : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-330 hover:bg-slate-50 dark:hover:bg-white/10'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Active Only</span>
          </button>

          {/* Limit selector */}
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-white/10 p-0.5 bg-slate-55 dark:bg-white/5 overflow-hidden">
            {[5, 10, 20].map((num) => (
              <button
                key={num}
                onClick={() => setLimitCount(num)}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer transition-all ${
                  limitCount === num
                    ? 'bg-white dark:bg-white/15 text-blue-600 dark:text-blue-400 shadow-xs font-bold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                Top {num}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dynamic Key Stat Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-3.5 rounded-2xl bg-white/50 dark:bg-transparent dark:premium-glass-card border border-slate-150/80 dark:border-white/5 shadow-xs transition-all duration-300 hover:translate-y-[-2px] hover:shadow-md cursor-default">
          <span className="block text-[10px] uppercase font-mono tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
            Total Companies
          </span>
          <span className="text-base font-bold text-slate-700 dark:text-slate-200">
            {statsSummary.totalCompanies}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white/50 dark:bg-transparent dark:premium-glass-card border border-slate-150/80 dark:border-white/5 shadow-xs transition-all duration-300 hover:translate-y-[-2px] hover:shadow-md cursor-default">
          <span className="block text-[10px] uppercase font-mono tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
            With Active Agents
          </span>
          <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
            {statsSummary.activeCompaniesCount}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white/50 dark:bg-transparent dark:premium-glass-card border border-slate-150/80 dark:border-white/5 shadow-xs transition-all duration-300 hover:translate-y-[-2px] hover:shadow-md cursor-default">
          <span className="block text-[10px] uppercase font-mono tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
            Leading Company
          </span>
          <span className="text-base font-bold text-slate-700 dark:text-slate-200 truncate block">
            {statsSummary.mostPopulatedCompany}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white/50 dark:bg-transparent dark:premium-glass-card border border-slate-150/80 dark:border-white/5 shadow-xs transition-all duration-300 hover:translate-y-[-2px] hover:shadow-md cursor-default">
          <span className="block text-[10px] uppercase font-mono tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
            Top Entity Density
          </span>
          <span className="text-base font-bold text-blue-600 dark:text-blue-400">
            {statsSummary.highestPopulatedValue} contacts
          </span>
        </div>
      </div>

      {/* Instant Search Bar */}
      <div className="relative">
        <Search className="absolute left-3.5 top-2.5 w-4.5 h-4.5 text-slate-400 dark:text-slate-500 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter treemap companies by name..."
          className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/5 text-xs focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100 outline-hidden transition-all placeholder-slate-400"
        />
      </div>

      {/* Main Treemap Visualization Port */}
      {treemapData.length === 0 ? (
        <div className="h-64 border-2 border-dashed border-slate-150 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center text-center p-6 bg-slate-50/50 dark:bg-slate-850/10">
          <AlertCircle className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-2" />
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">No active company data matched filters</p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Try toggling Active Only filter or clearing search phrase.</p>
        </div>
      ) : (
        <div className="h-72 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-2 bg-slate-50/20 dark:bg-slate-950/20 shadow-inner overflow-hidden relative">
          
          <ResponsiveContainer width="100%" height="100%">
            <Treemap
              data={treemapData}
              dataKey="value"
              aspectRatio={4 / 3}
              stroke="#fff"
              content={<CustomTreemapItem />}
            >
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-slate-900/95 dark:bg-slate-950/95 text-white p-3.5 rounded-xl shadow-xl border border-slate-800/50 text-xs space-y-1.5 backdrop-blur-md max-w-sm">
                        <div className="flex items-center gap-1.5 font-bold border-b border-white/10 pb-1.5 text-blue-300">
                          <Building2 className="w-4 h-4 shrink-0" />
                          <span className="truncate">{data.name}</span>
                        </div>
                        <div className="space-y-1 text-slate-200 font-medium">
                          <div className="flex justify-between gap-6">
                            <span className="text-slate-400">Total Directory Records:</span>
                            <span className="font-bold">{data.total}</span>
                          </div>
                          <div className="flex justify-between gap-6">
                            <span className="text-slate-400">Marked Active Recruits:</span>
                            <span className="font-bold text-emerald-400">{data.active}</span>
                          </div>
                          <div className="flex justify-between gap-6">
                            <span className="text-slate-400">Activation Ratio:</span>
                            <span className="font-mono text-blue-400 font-bold">{data.activityRate}%</span>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </Treemap>
          </ResponsiveContainer>

          {/* Quick info-tag overlay */}
          <div className="absolute bottom-3 right-3 bg-white/90 dark:bg-slate-900/90 text-[10px] text-slate-400 dark:text-slate-500 px-2 py-1 rounded-md shadow-xs flex items-center gap-1 font-semibold border border-slate-200 dark:border-slate-800 select-none pointer-events-none">
            <Sparkles className="w-3.5 h-3.5 text-yellow-500" />
            <span>Interactive Blocks: Hover to preview detailed analytics</span>
          </div>
        </div>
      )}
    </div>
  );
};
