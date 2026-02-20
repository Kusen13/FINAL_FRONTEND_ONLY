// ============================================
// AUDIT LOGGING SYSTEM
// Tracks ALL system activities for compliance
// ============================================

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  module: string;
  details: string;
  ipAddress: string;
  metadata?: any;
}

const AUDIT_LOGS_KEY = 'fast_services_audit_logs';

// ✅ GET MOCK IP ADDRESS (In production, get from server)
function getMockIPAddress(): string {
  // Simulate different IP addresses for different actions
  const ips = [
    '192.168.1.50',
    '192.168.1.45',
    '192.168.1.42',
    '192.168.1.40',
    '192.168.1.100',
    '192.168.1.101',
    '192.168.1.102',
  ];
  return ips[Math.floor(Math.random() * ips.length)];
}

// ✅ GENERATE UNIQUE LOG ID
function generateLogId(): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `LOG${timestamp}${random}`;
}

// ✅ GET ALL AUDIT LOGS
export function getAllAuditLogs(): AuditLog[] {
  try {
    const stored = localStorage.getItem(AUDIT_LOGS_KEY);
    if (!stored) return [];
    
    const logs = JSON.parse(stored);
    
    // ✅ SANITIZE LOGS - Ensure all fields are proper types
    return logs.map((log: any) => ({
      id: log.id || generateLogId(),
      timestamp: typeof log.timestamp === 'string' ? log.timestamp : new Date().toISOString().replace('T', ' ').substring(0, 19),
      user: typeof log.user === 'string' ? log.user : String(log.user || 'Unknown'),
      role: typeof log.role === 'string' ? log.role : String(log.role || 'Unknown'),
      action: typeof log.action === 'string' ? log.action : String(log.action || 'Unknown'),
      module: typeof log.module === 'string' ? log.module : String(log.module || 'Unknown'),
      details: typeof log.details === 'string' ? log.details : JSON.stringify(log.details || {}),
      ipAddress: typeof log.ipAddress === 'string' ? log.ipAddress : getMockIPAddress(),
      metadata: log.metadata,
    }));
  } catch (error) {
    console.error('Error loading audit logs:', error);
    return [];
  }
}

// ✅ ADD NEW AUDIT LOG
export function addAuditLog(
  user: string,
  role: string,
  action: string,
  module: string,
  details: string,
  metadata?: any
): void {
  try {
    const logs = getAllAuditLogs();
    
    const newLog: AuditLog = {
      id: generateLogId(),
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      user,
      role,
      action,
      module,
      details,
      ipAddress: getMockIPAddress(),
      metadata,
    };

    // Add to beginning of array (most recent first)
    logs.unshift(newLog);

    // Keep only last 500 logs (prevent storage overflow)
    const trimmedLogs = logs.slice(0, 500);

    localStorage.setItem(AUDIT_LOGS_KEY, JSON.stringify(trimmedLogs));
  } catch (error) {
    console.error('Error adding audit log:', error);
  }
}

// ✅ CLEAR ALL AUDIT LOGS (Admin only)
export function clearAuditLogs(): void {
  try {
    localStorage.removeItem(AUDIT_LOGS_KEY);
  } catch (error) {
    console.error('Error clearing audit logs:', error);
  }
}

// ✅ FILTER LOGS BY MODULE
export function getLogsByModule(module: string): AuditLog[] {
  const logs = getAllAuditLogs();
  if (module === 'all') return logs;
  return logs.filter(log => log.module === module);
}

// ✅ FILTER LOGS BY DATE RANGE
export function getLogsByDateRange(range: string): AuditLog[] {
  const logs = getAllAuditLogs();
  const now = new Date();
  
  let startDate: Date;
  
  switch (range) {
    case 'today':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case 'yesterday':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return logs.filter(log => {
        const logDate = new Date(log.timestamp);
        return logDate >= startDate && logDate < endDate;
      });
    case 'week':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'all':
      return logs;
    default:
      return logs;
  }
  
  return logs.filter(log => new Date(log.timestamp) >= startDate);
}

// ✅ EXPORT LOGS TO CSV
export function exportLogsToCSV(logs: AuditLog[]): string {
  const headers = ['ID', 'Timestamp', 'User', 'Role', 'Action', 'Module', 'Details', 'IP Address'];
  const rows = logs.map(log => [
    log.id,
    log.timestamp,
    log.user,
    log.role,
    log.action,
    log.module,
    `"${log.details.replace(/"/g, '""')}"`, // Escape quotes
    log.ipAddress,
  ]);
  
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(',')),
  ].join('\n');
  
  return csvContent;
}

// ✅ DOWNLOAD LOGS AS CSV FILE
export function downloadLogsAsCSV(logs: AuditLog[], filename?: string): void {
  const csv = exportLogsToCSV(logs);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  const fname = filename || `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
  
  link.setAttribute('href', url);
  link.setAttribute('download', fname);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ============================================
// AUDIT LOG ACTION CONSTANTS
// ============================================

export const AUDIT_ACTIONS = {
  // USER MANAGEMENT
  USER_CREATED: 'User Created',
  USER_UPDATED: 'User Updated',
  USER_DELETED: 'User Deleted',
  USER_BIOMETRIC_ENROLLED: 'Biometric Enrolled',
  USER_BIOMETRIC_REENROLLED: 'Biometric Re-enrolled',
  USER_PASSWORD_CHANGED: 'Password Changed',
  USER_STATUS_CHANGED: 'Status Changed',
  
  // AUTHENTICATION
  LOGIN: 'Login',
  LOGOUT: 'Logout',
  LOGIN_FAILED: 'Login Failed',
  
  // EMPLOYEE MANAGEMENT
  EMPLOYEE_STATUS_UPDATED: 'Employment Status Updated',
  EMPLOYEE_PROMOTED: 'Employee Promoted',
  EMPLOYEE_REGULARIZED: 'Employee Regularized',
  
  // PAYROLL
  PAYROLL_COMPUTED: 'Payroll Computed',
  PAYROLL_LOCKED: 'Payroll Locked',
  PAYROLL_RELEASED: 'Payroll Released',
  PAYROLL_DOWNLOADED: 'Payroll Downloaded',
  PAYROLL_UNLOCKED: 'Payroll Unlocked',
  
  // 13TH MONTH PAY
  THIRTEENTH_MONTH_COMPUTED: '13th Month Pay Computed',
  THIRTEENTH_MONTH_LOCKED: '13th Month Pay Locked',
  THIRTEENTH_MONTH_RELEASED: '13th Month Pay Released',
  THIRTEENTH_MONTH_DOWNLOADED: '13th Month Pay Downloaded',
  THIRTEENTH_MONTH_DELETED: '13th Month Pay Deleted',
  
  // LEAVE MANAGEMENT
  LEAVE_SUBMITTED: 'Leave Submitted',
  LEAVE_APPROVED: 'Leave Approved',
  LEAVE_REJECTED: 'Leave Rejected',
  LEAVE_VALIDATED: 'Leave Validated',
  LEAVE_CANCELLED: 'Leave Cancelled',
  
  // OVERTIME
  OVERTIME_SUBMITTED: 'Overtime Submitted',
  OVERTIME_APPROVED: 'Overtime Approved',
  OVERTIME_REJECTED: 'Overtime Rejected',
  
  // ATTENDANCE
  CLOCK_IN: 'Clock In',
  CLOCK_OUT: 'Clock Out',
  ATTENDANCE_CORRECTED: 'Attendance Corrected',
  
  // SCHEDULING
  SCHEDULE_CREATED: 'Schedule Created',
  SCHEDULE_UPDATED: 'Schedule Updated',
  SCHEDULE_CONFIRMED: 'Schedule Confirmed',
  
  // PROFILE
  PROFILE_UPDATED: 'Profile Updated',
  PROFILE_UPDATE_REQUESTED: 'Profile Update Requested',
  PROFILE_UPDATE_APPROVED: 'Profile Update Approved',
  PROFILE_UPDATE_REJECTED: 'Profile Update Rejected',
  
  // DEPARTMENTS & BRANCHES
  DEPARTMENT_CREATED: 'Department Created',
  DEPARTMENT_UPDATED: 'Department Updated',
  DEPARTMENT_DELETED: 'Department Deleted',
  BRANCH_CREATED: 'Branch Created',
  BRANCH_UPDATED: 'Branch Updated',
  BRANCH_DELETED: 'Branch Deleted',
  POSITION_CREATED: 'Position Created',
  POSITION_UPDATED: 'Position Updated',
  POSITION_DELETED: 'Position Deleted',
  
  // SYSTEM
  CONFIG_UPDATED: 'Config Updated',
  SYSTEM_BACKUP: 'System Backup',
  SYSTEM_RESTORE: 'System Restore',
  SETTINGS_CHANGED: 'Settings Changed',
};

export const AUDIT_MODULES = {
  USER_MANAGEMENT: 'User Management',
  AUTHENTICATION: 'Authentication',
  EMPLOYEE_RECORDS: 'Employee Records',
  PAYROLL: 'Payroll',
  PAYROLL_CONFIG: 'Payroll Configuration',
  LEAVE_MANAGEMENT: 'Leave Management',
  OVERTIME: 'Overtime Management',
  ATTENDANCE: 'Attendance',
  SCHEDULING: 'Scheduling',
  PROFILE: 'Profile Management',
  DEPARTMENTS: 'Department Management',
  BRANCHES: 'Branch Management',
  POSITIONS: 'Position Management',
  SYSTEM_SETTINGS: 'System Settings',
};
