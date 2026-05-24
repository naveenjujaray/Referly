import React from 'react';

export const SkeletonLoader: React.FC = () => {
  return (
    <div className="w-full space-y-4" id="skeleton-loader-container">
      {/* Mobile-style Card Skeletons (visible on mobile only) */}
      <div className="block sm:hidden space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="p-4 border border-slate-200 dark:border-slate-700/50 rounded-xl bg-white dark:bg-slate-800 animate-pulse space-y-3"
          >
            <div className="flex justify-between items-center">
              <div className="h-5 w-1/3 bg-slate-200 dark:bg-slate-700 rounded" />
              <div className="h-5 w-16 bg-slate-200 dark:bg-slate-700 rounded-full" />
            </div>
            <div className="h-4 w-1/2 bg-slate-100 dark:bg-slate-700/50 rounded" />
            <div className="h-4 w-2/3 bg-slate-100 dark:bg-slate-700/50 rounded" />
            <div className="flex gap-2 pt-2">
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-700 rounded" />
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-700 rounded" />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop-style Table Skeletons (visible on sm and larger) */}
      <div className="hidden sm:block border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-800 shadow-sm animate-pulse">
        <div className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 h-12 flex items-center px-6">
          <div className="grid grid-cols-6 w-full gap-4">
            <div className="h-4 bg-slate-300 dark:bg-slate-700/80 rounded col-span-1" />
            <div className="h-4 bg-slate-200 dark:bg-slate-700/50 rounded col-span-1" />
            <div className="h-4 bg-slate-200 dark:bg-slate-700/50 rounded col-span-1.5" />
            <div className="h-4 bg-slate-200 dark:bg-slate-700/50 rounded col-span-1" />
            <div className="h-4 bg-slate-200 dark:bg-slate-700/50 rounded col-span-1" />
            <div className="h-4 bg-slate-200 dark:bg-slate-700/50 rounded col-span-0.5" />
          </div>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 flex items-center px-6">
              <div className="grid grid-cols-6 w-full gap-4">
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded col-span-1" />
                <div className="h-4 bg-slate-150 dark:bg-slate-750 rounded col-span-1" />
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded col-span-1.5" />
                <div className="h-4 bg-slate-150 dark:bg-slate-750 y rounded col-span-1" />
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded col-span-1" />
                <div className="h-4 bg-slate-150 dark:bg-slate-750 rounded col-span-0.5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
