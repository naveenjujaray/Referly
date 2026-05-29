import React, { useState, useMemo } from 'react';
import { ActivityLog } from '../types';
import { RefreshCw, Search, Filter, ShieldAlert, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { useToast } from './ToastContainer';

interface ActivityLogsTableProps {
  logs: ActivityLog[];
  isLoading: boolean;
  onRefresh: () => void;
  isAdmin: boolean;
}

export const ActivityLogsTable: React.FC<ActivityLogsTableProps> = ({
  logs,
  isLoading,
  onRefresh,
  isAdmin,
}) => {
  const [filterAction, setFilterAction] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Date range state
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const logsPerPage = 100;
  
  const { showToast } = useToast();

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/85">
        <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Access Denied</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Only the administrator can access the audit log dashboard.
        </p>
      </div>
    );
  }

  // Filter and search logic
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const actionMatch = filterAction === 'all' || log.action === filterAction;
      
      // Date range filter
      let dateMatch = true;
      if (startDate || endDate) {
        let logDateString = '';
        if (log.timestamp) {
          const d = log.timestamp.toDate ? log.timestamp.toDate() : new Date(log.timestamp);
          // format to YYYY-MM-DD
          logDateString = d.toISOString().split('T')[0];
        }
        
        if (startDate && logDateString < startDate) {
          dateMatch = false;
        }
        if (endDate && logDateString > endDate) {
          dateMatch = false;
        }
      }
      
      // Search by contactName, company, action, or userId
      const q = searchQuery.toLowerCase().trim();
      let termMatch = true;
      if (q) {
        termMatch =
          log.contactName.toLowerCase().includes(q) ||
          log.company.toLowerCase().includes(q) ||
          log.userId.toLowerCase().includes(q) ||
          log.action.toLowerCase().includes(q);
      }

      return actionMatch && termMatch && dateMatch;
    });
  }, [logs, filterAction, searchQuery, startDate, endDate]);

  // Pagination logic
  const totalPages = Math.ceil(filteredLogs.length / logsPerPage);
  const currentLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * logsPerPage;
    return filteredLogs.slice(startIndex, startIndex + logsPerPage);
  }, [filteredLogs, currentPage]);

  // Reset to page 1 if filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [filterAction, searchQuery, startDate, endDate]);

  // Export to CSV
  const handleExportCSV = () => {
    try {
      if (filteredLogs.length === 0) {
        showToast('info', 'No logs to export');
        return;
      }
      
      const headers = ['Timestamp', 'Operator Name', 'Operator Email', 'Operation', 'Target Contact', 'Associated Firm'];
      const csvData = filteredLogs.map((log) => {
        return [
          getLogFormattedDate(log.timestamp).replace(/,/g, ''),
          log.userName || 'Anonymous',
          log.userId,
          log.action,
          log.contactName || 'Multiple',
          log.company || '—',
        ];
      });

      const csvContent = [headers.join(','), ...csvData.map(row => row.map(v => `"${v}"`).join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `referly_audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('success', 'Audit logs exported successfully');
    } catch (e) {
      showToast('error', 'Failed to export logs');
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'created':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20';
      case 'updated':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20';
      case 'deleted':
        return 'bg-red-50 text-red-700 border-red-205 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20';
      case 'bulk_deleted':
        return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20';
      case 'bulk_updated':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20';
      case 'thumbs_up':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20';
      case 'thumbs_down':
        return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20';
      default:
        return 'bg-slate-50 text-slate-750 dark:bg-slate-700 dark:text-slate-200';
    }
  };

  const getLogFormattedDate = (timestamp: any) => {
    if (!timestamp) return '—';
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZoneName: 'short'
      });
    } catch (e) {
      return String(timestamp);
    }
  };

  return (
    <div className="space-y-4" id="activity-logs-section">
      {/* Top Banner Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col flex-1 mb-2 lg:mb-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            System Operations Audit Log
          </h2>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Real-time auditable stream of administrator & community contact mutations.
          </p>
        </div>

        {/* Search & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Date Range Selector */}
          <div className="flex items-center gap-1">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="py-1.5 px-3 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs rounded-xl outline-none dark:text-slate-100 cursor-pointer text-slate-600 font-mono"
            />
            <span className="text-slate-400 text-xs font-medium">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="py-1.5 px-3 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs rounded-xl outline-none dark:text-slate-100 cursor-pointer text-slate-600 font-mono"
            />
          </div>

          {/* Action Filter */}
          <div className="relative">
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="py-1.5 pl-3 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 outline-none appearance-none cursor-pointer"
            >
              <option value="all">All Actions</option>
              <option value="created">Created</option>
              <option value="updated">Updated</option>
              <option value="deleted">Deleted</option>
              <option value="bulk_deleted">Bulk Deleted</option>
              <option value="thumbs_up">Thumbs Up (Active)</option>
              <option value="thumbs_down">Thumbs Down (Stale)</option>
            </select>
            <Filter className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          {/* Text search */}
          <div className="relative w-full sm:w-48">
            <input
              type="text"
              placeholder="Search audit trail..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-1.5 pl-8 pr-3 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs rounded-xl outline-none dark:text-slate-100"
            />
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0 justify-end">
            {/* Export CSV button */}
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Export filtered logs to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
            
            {/* Refresh button */}
            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="p-1.5 text-slate-500 hover:text-slate-700 dark:hover:text-slate-350 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-700 hover:scale-105 active:scale-95 transition-all text-sm shrink-0 cursor-pointer"
              title="Refresh logs"
              id="activity-logs-refresh-btn"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#2563eb]' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Logs Table Presentation */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col" id="logs-container">
        {isLoading && filteredLogs.length === 0 ? (
          <div className="p-8 text-center" id="logs-loading-msg">
            <div className="animate-pulse space-y-3">
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/4 mx-auto" />
              <div className="h-4 bg-slate-100 dark:bg-slate-700/50 rounded w-1/2 mx-auto" />
            </div>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-400 dark:text-slate-500" id="logs-empty-msg">
            <p className="text-sm font-sans font-medium">No activity items match the query criteria.</p>
            <p className="text-xs font-mono mt-1">Audit database empty or zero entries recovered.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse" id="logs-table">
                <thead>
                  <tr className="bg-slate-50/75 dark:bg-slate-900/40 border-b border-slate-100 dark:border-slate-700 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-6">Timestamp</th>
                    <th className="py-3 px-6">Operator Name & Email</th>
                    <th className="py-3 px-6">Operation</th>
                    <th className="py-3 px-6">Target Contact</th>
                    <th className="py-3 px-6">Associated Firm</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50 text-sm">
                  {currentLogs.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-900/20 transition-colors font-sans"
                    >
                      <td className="py-3.5 px-6 whitespace-nowrap text-xs text-slate-400 dark:text-slate-500 font-mono">
                        {getLogFormattedDate(log.timestamp)}
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {log.userName || 'Anonymous'}
                          </span>
                          <span className="text-xs text-slate-400 dark:text-slate-500 font-mono select-all">
                            {log.userId}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-xs font-bold border rounded-full uppercase tracking-wider ${getActionColor(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 font-medium text-slate-800 dark:text-slate-150">
                        {log.contactName || 'Multiple'}
                      </td>
                      <td className="py-3.5 px-6 text-slate-500 dark:text-slate-400">
                        {log.company || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="border-t border-slate-100 dark:border-slate-700/80 p-4 flex items-center justify-between text-xs lg:text-sm bg-slate-50/30 dark:bg-slate-900/10">
                <div className="text-slate-500 dark:text-slate-400">
                  Showing <span className="font-semibold text-slate-700 dark:text-slate-300">{((currentPage - 1) * logsPerPage) + 1}</span> to <span className="font-semibold text-slate-700 dark:text-slate-300">{Math.min(currentPage * logsPerPage, filteredLogs.length)}</span> of <span className="font-semibold text-slate-700 dark:text-slate-300">{filteredLogs.length}</span> logs
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-mono text-slate-600 dark:text-slate-300">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
