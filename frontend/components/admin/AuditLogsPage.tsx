import { useState, useEffect } from 'react';
import { FileText, Download, Filter, User, Shield, DollarSign, Calendar, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { 
  getAllAuditLogs, 
  getLogsByModule, 
  getLogsByDateRange,
  downloadLogsAsCSV,
  clearAuditLogs,
  AuditLog 
} from '../../utils/auditLogger';

function AuditLogsPage() {
  const [filterModule, setFilterModule] = useState('all');
  const [filterDate, setFilterDate] = useState('today');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // ✅ LOAD AUDIT LOGS ON MOUNT
  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = () => {
    const logs = getAllAuditLogs();
    
    // ✅ SANITIZE LOGS - Ensure all fields are strings, not objects
    const sanitizedLogs = logs.map(log => ({
      ...log,
      user: typeof log.user === 'string' ? log.user : String(log.user || 'Unknown'),
      role: typeof log.role === 'string' ? log.role : String(log.role || 'Unknown'),
      action: typeof log.action === 'string' ? log.action : String(log.action || 'Unknown'),
      module: typeof log.module === 'string' ? log.module : String(log.module || 'Unknown'),
      details: typeof log.details === 'string' ? log.details : JSON.stringify(log.details || {}),
      ipAddress: typeof log.ipAddress === 'string' ? log.ipAddress : String(log.ipAddress || 'N/A'),
      timestamp: typeof log.timestamp === 'string' ? log.timestamp : String(log.timestamp || new Date().toISOString()),
    }));
    
    setAuditLogs(sanitizedLogs);
  };

  // ✅ DUMMY DATA FOR INITIAL TESTING (Remove after real logs start coming in)
  const [dummyLogs] = useState<AuditLog[]>([
    {
      id: 'LOG001',
      timestamp: '2024-12-05 09:15:23',
      user: 'admin',
      role: 'Admin',
      action: 'User Created',
      module: 'User Management',
      details: 'Created new user: emp150 (Employee)',
      ipAddress: '192.168.1.50',
    },
    {
      id: 'LOG002',
      timestamp: '2024-12-05 09:00:15',
      user: 'acct001',
      role: 'Accounting',
      action: 'Payroll Locked',
      module: 'Payroll',
      details: 'Locked payroll for period: Dec 1-15, 2024',
      ipAddress: '192.168.1.45',
    },
    {
      id: 'LOG003',
      timestamp: '2024-12-05 08:45:30',
      user: 'hr001',
      role: 'HR',
      action: 'Leave Validated',
      module: 'Leave Management',
      details: 'Validated leave request LV002 (Pedro Garcia)',
      ipAddress: '192.168.1.42',
    },
    {
      id: 'LOG004',
      timestamp: '2024-12-05 08:30:12',
      user: 'sup001',
      role: 'Supervisor',
      action: 'Schedule Confirmed',
      module: 'Scheduling',
      details: 'Confirmed weekly schedule for Dec 9-15, 2024',
      ipAddress: '192.168.1.40',
    },
    {
      id: 'LOG005',
      timestamp: '2024-12-05 08:15:45',
      user: 'emp001',
      role: 'Employee',
      action: 'Clock In',
      module: 'Attendance',
      details: 'Clocked in via biometric device',
      ipAddress: '192.168.1.100',
    },
    {
      id: 'LOG006',
      timestamp: '2024-12-05 08:10:22',
      user: 'acct001',
      role: 'Accounting',
      action: 'Config Updated',
      module: 'Payroll Configuration',
      details: 'Updated PhilHealth contribution rate',
      ipAddress: '192.168.1.45',
    },
    {
      id: 'LOG007',
      timestamp: '2024-12-05 07:55:10',
      user: 'hr001',
      role: 'HR',
      action: 'Employee Updated',
      module: 'Employee Records',
      details: 'Updated employment status: EMP025 (Regular)',
      ipAddress: '192.168.1.42',
    },
    {
      id: 'LOG008',
      timestamp: '2024-12-05 07:45:33',
      user: 'sup001',
      role: 'Supervisor',
      action: 'Leave Approved',
      module: 'Leave Management',
      details: 'Approved leave request LV003 (Anna Santos)',
      ipAddress: '192.168.1.40',
    },
    {
      id: 'LOG009',
      timestamp: '2024-12-04 17:30:15',
      user: 'acct001',
      role: 'Accounting',
      action: 'Payroll Computed',
      module: 'Payroll',
      details: 'Computed payroll for 150 employees',
      ipAddress: '192.168.1.45',
    },
    {
      id: 'LOG010',
      timestamp: '2024-12-04 16:20:45',
      user: 'admin',
      role: 'Admin',
      action: 'System Backup',
      module: 'System Settings',
      details: 'Manual database backup created (24.5 MB)',
      ipAddress: '192.168.1.50',
    },
  ]);

  const handleDownloadLogs = () => {
    const logsToExport = filteredLogs.length > 0 ? filteredLogs : auditLogs;
    downloadLogsAsCSV(logsToExport);
    toast.success('Audit Logs Downloaded!', {
      description: `Exported ${logsToExport.length} logs | Format: CSV | Date Range: ${filterDate} | Module: ${filterModule === 'all' ? 'All Modules' : filterModule}`
    });
  };

  const handleClearLogs = () => {
    clearAuditLogs();
    loadLogs();
    setShowClearConfirm(false);
    toast.success('Audit Logs Cleared', {
      description: 'All audit logs have been permanently deleted.'
    });
  };

  const getModuleIcon = (module?: string) => {
    if (!module) return <FileText className="w-4 h-4 text-gray-400" />;
    
    switch (module) {
      case 'User Management':
        return <User className="w-4 h-4 text-blue-400" />;
      case 'Payroll':
      case 'Payroll Configuration':
        return <DollarSign className="w-4 h-4 text-green-400" />;
      case 'Leave Management':
      case 'Scheduling':
        return <Calendar className="w-4 h-4 text-purple-400" />;
      case 'System Settings':
        return <Shield className="w-4 h-4 text-red-400" />;
      default:
        return <FileText className="w-4 h-4 text-gray-400" />;
    }
  };

  const getActionBadge = (action?: string) => {
    if (!action) return 'bg-gray-500/10 text-gray-400 border-gray-500/30';
    
    if (action.includes('Created') || action.includes('Approved') || action.includes('Clock In')) {
      return 'bg-green-500/10 text-green-400 border-green-500/30';
    }
    if (action.includes('Deleted') || action.includes('Rejected') || action.includes('Clock Out')) {
      return 'bg-red-500/10 text-red-400 border-red-500/30';
    }
    if (action.includes('Updated') || action.includes('Modified')) {
      return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30';
    }
    return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
  };

  // ✅ USE REAL LOGS IF AVAILABLE, OTHERWISE SHOW DUMMY DATA
  const displayLogs = auditLogs.length > 0 ? auditLogs : dummyLogs;

  // ✅ APPLY FILTERS
  let filteredLogs = displayLogs;

  // Filter by module
  if (filterModule !== 'all') {
    filteredLogs = filteredLogs.filter(log => log.module && log.module === filterModule);
  }

  // Filter by date range
  filteredLogs = getLogsByDateRange(filterDate).filter(log => {
    if (filterModule !== 'all') {
      return log.module && log.module === filterModule;
    }
    return true;
  });

  // If no real logs exist, use dummy logs with module filter only
  if (auditLogs.length === 0) {
    filteredLogs = dummyLogs.filter(log => {
      if (filterModule !== 'all' && (!log.module || log.module !== filterModule)) return false;
      return true;
    });
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white mb-2">Audit Logs</h2>
          <p className="text-gray-400">Track all system activities and user actions</p>
        </div>
        <div className="flex items-center gap-3">
          {auditLogs.length > 0 && (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/30"
            >
              <Trash2 className="w-5 h-5" />
              Clear Logs
            </button>
          )}
          <button
            onClick={handleDownloadLogs}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-blue-500/30"
          >
            <Download className="w-5 h-5" />
            Download Logs
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Total Logs</h4>
            <FileText className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-3xl text-blue-400">{displayLogs.length}</p>
          <p className="text-gray-400 text-sm mt-1">Recent activities</p>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">User Actions</h4>
            <User className="w-5 h-5 text-green-400" />
          </div>
          <p className="text-3xl text-green-400">{displayLogs.filter(l => l.module && (l.module === 'User Management' || l.module === 'Authentication')).length}</p>
          <p className="text-gray-400 text-sm mt-1">Account changes</p>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Payroll Actions</h4>
            <DollarSign className="w-5 h-5 text-purple-400" />
          </div>
          <p className="text-3xl text-purple-400">{displayLogs.filter(l => l.module && l.module.includes('Payroll')).length}</p>
          <p className="text-gray-400 text-sm mt-1">Payroll operations</p>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">System Changes</h4>
            <Shield className="w-5 h-5 text-red-400" />
          </div>
          <p className="text-3xl text-red-400">{displayLogs.filter(l => l.module && (l.module === 'System Settings' || l.module === 'System Management')).length}</p>
          <p className="text-gray-400 text-sm mt-1">Config updates</p>
        </div>
      </div>

      {/* Filters */}
      <div className="dashboard-card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">
              <Filter className="w-4 h-4 inline mr-1" />
              Filter by Module
            </label>
            <select
              value={filterModule}
              onChange={(e) => setFilterModule(e.target.value)}
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All Modules</option>
              <option value="User Management">User Management</option>
              <option value="Payroll">Payroll</option>
              <option value="Payroll Configuration">Payroll Configuration</option>
              <option value="Leave Management">Leave Management</option>
              <option value="Scheduling">Scheduling</option>
              <option value="Attendance">Attendance</option>
              <option value="Employee Records">Employee Records</option>
              <option value="System Settings">System Settings</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Date Range</label>
            <select
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="all">All Time</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Results</label>
            <div className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white">
              {filteredLogs.length} log(s)
            </div>
          </div>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="dashboard-card">
        <h3 className="text-white mb-4">Activity Log</h3>
        
        <div className="space-y-3">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="p-4 bg-gray-800/50 rounded-lg border border-gray-700 hover:bg-gray-800/70 transition-colors"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-3">
                  {getModuleIcon(log.module)}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-white">{log.action || 'Unknown Action'}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-xs border ${getActionBadge(log.action)}`}>
                        {log.module || 'Unknown Module'}
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm">
                      {typeof log.details === 'string' 
                        ? log.details 
                        : JSON.stringify(log.details || 'No details available')
                      }
                    </p>
                  </div>
                </div>
                <span className="text-gray-400 text-sm whitespace-nowrap">
                  {typeof log.timestamp === 'string' ? log.timestamp : 'N/A'}
                </span>
              </div>

              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <User className="w-3 h-3 text-gray-400" />
                  <span className="text-gray-400">User:</span>
                  <span className="text-white">{typeof log.user === 'string' ? log.user : 'Unknown'}</span>
                  <span className="px-2 py-0.5 bg-gray-700 text-gray-300 rounded text-xs">
                    {typeof log.role === 'string' ? log.role : 'Unknown'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">IP:</span>
                  <span className="text-white">{typeof log.ipAddress === 'string' ? log.ipAddress : 'N/A'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Info Card */}
      <div className="dashboard-card bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
        <div className="flex items-start gap-4">
          <Shield className="w-6 h-6 text-blue-400 mt-1" />
          <div>
            <h4 className="text-white mb-2">About Audit Logs</h4>
            <p className="text-gray-400 text-sm">
              Audit logs track all critical system activities including user logins, data modifications, 
              payroll operations, and configuration changes. Logs are retained for compliance and security purposes.
            </p>
          </div>
        </div>
      </div>

      {/* Clear Logs Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a2332] border border-red-500/30 rounded-2xl p-6 max-w-md w-full">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center">
                <Trash2 className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <h3 className="text-white text-lg">Clear All Audit Logs?</h3>
                <p className="text-gray-400 text-sm">This action cannot be undone</p>
              </div>
            </div>

            <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-4 mb-6">
              <p className="text-red-400 text-sm">
                ⚠️ Warning: You are about to permanently delete all {auditLogs.length} audit logs. 
                This will remove all historical activity records from the system.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleClearLogs}
                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
              >
                Yes, Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AuditLogsPage;
