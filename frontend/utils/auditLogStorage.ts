// Audit Log Storage - Tracks all system activities for compliance
import { getCurrentUser } from './userStorage';

// ==================== INTERFACES ====================

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string; // 'view', 'create', 'update', 'delete', 'approve', 'reject', 'process', 'export'
  module: string; // 'payroll', 'leave', 'overtime', 'attendance', 'employee', 'settings'
  description: string;
  affectedId?: string; // ID of the record affected
  affectedData?: string; // JSON string of changed data
  ipAddress: string;
  status: 'success' | 'failed';
}

// ==================== CRUD OPERATIONS ====================

export const getAllAuditLogs = (): AuditLog[] => {
  const stored = localStorage.getItem('auditLogs');
  return stored ? JSON.parse(stored) : [];
};

export const getAuditLogsByUser = (userId: string): AuditLog[] => {
  return getAllAuditLogs().filter(log => log.userId === userId);
};

export const getAuditLogsByModule = (module: string): AuditLog[] => {
  return getAllAuditLogs().filter(log => log.module === module);
};

export const getAuditLogsByDateRange = (startDate: string, endDate: string): AuditLog[] => {
  return getAllAuditLogs().filter(log => {
    const logDate = new Date(log.timestamp);
    return logDate >= new Date(startDate) && logDate <= new Date(endDate);
  });
};

export const addAuditLog = (log: Omit<AuditLog, 'id' | 'timestamp'>): AuditLog => {
  const logs = getAllAuditLogs();
  const newLog: AuditLog = {
    ...log,
    id: `AL${Date.now()}`,
    timestamp: new Date().toISOString(),
  };
  logs.push(newLog);
  localStorage.setItem('auditLogs', JSON.stringify(logs));
  return newLog;
};

export const clearOldAuditLogs = (daysToKeep: number = 730): void => {
  // Keep logs for 2 years (730 days) by default for compliance
  const logs = getAllAuditLogs();
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
  
  const filteredLogs = logs.filter(log => new Date(log.timestamp) >= cutoffDate);
  localStorage.setItem('auditLogs', JSON.stringify(filteredLogs));
  console.log(`Cleared audit logs older than ${daysToKeep} days`);
};

// ==================== HELPER FUNCTIONS ====================

export const logActivity = (
  action: string,
  module: string,
  description: string,
  affectedId?: string,
  affectedData?: any,
  status: 'success' | 'failed' = 'success'
): void => {
  const user = getCurrentUser();
  if (!user) {
    console.warn('Cannot log activity: No user logged in');
    return;
  }

  // Get IP address (in real app, this would come from server)
  const ipAddress = '127.0.0.1'; // Mock IP for frontend-only app

  addAuditLog({
    userId: user.id,
    userName: user.fullName,
    userRole: user.role,
    action,
    module,
    description,
    affectedId,
    affectedData: affectedData ? JSON.stringify(affectedData) : undefined,
    ipAddress,
    status,
  });
};

// ==================== SPECIFIC ACTIVITY LOGGERS ====================

export const logPayrollProcessing = (payrollPeriod: string, employeeCount: number): void => {
  logActivity(
    'process',
    'payroll',
    `Processed payroll for ${employeeCount} employees for period: ${payrollPeriod}`,
    undefined,
    { payrollPeriod, employeeCount }
  );
};

export const logLeaveApproval = (leaveId: string, employeeName: string, decision: 'approved' | 'rejected'): void => {
  logActivity(
    decision === 'approved' ? 'approve' : 'reject',
    'leave',
    `${decision === 'approved' ? 'Approved' : 'Rejected'} leave request for ${employeeName}`,
    leaveId,
    { employeeName, decision }
  );
};

export const logOvertimeApproval = (otId: string, employeeName: string, hours: number, decision: 'approved' | 'rejected'): void => {
  logActivity(
    decision === 'approved' ? 'approve' : 'reject',
    'overtime',
    `${decision === 'approved' ? 'Approved' : 'Rejected'} ${hours}hr overtime for ${employeeName}`,
    otId,
    { employeeName, hours, decision }
  );
};

export const logAttendanceCorrectionApproval = (acId: string, employeeName: string, date: string, decision: 'approved' | 'rejected'): void => {
  logActivity(
    decision === 'approved' ? 'approve' : 'reject',
    'attendance',
    `${decision === 'approved' ? 'Approved' : 'Rejected'} attendance correction for ${employeeName} on ${date}`,
    acId,
    { employeeName, date, decision }
  );
};

export const logConfigurationChange = (setting: string, oldValue: any, newValue: any): void => {
  logActivity(
    'update',
    'settings',
    `Updated ${setting} configuration`,
    undefined,
    { setting, oldValue, newValue }
  );
};

export const logDataExport = (exportType: string, recordCount: number): void => {
  logActivity(
    'export',
    'payroll',
    `Exported ${recordCount} records as ${exportType}`,
    undefined,
    { exportType, recordCount }
  );
};

export const logEmployeeUpdate = (employeeId: string, employeeName: string, fieldsUpdated: string[]): void => {
  logActivity(
    'update',
    'employee',
    `Updated employee record for ${employeeName}: ${fieldsUpdated.join(', ')}`,
    employeeId,
    { employeeName, fieldsUpdated }
  );
};

export const logReportGeneration = (reportType: string, dateRange: string): void => {
  logActivity(
    'view',
    'payroll',
    `Generated ${reportType} report for ${dateRange}`,
    undefined,
    { reportType, dateRange }
  );
};

// ==================== CLEAR ALL DATA ====================

export const clearAllAuditLogs = (): void => {
  localStorage.removeItem('auditLogs');
  console.log('All audit logs cleared from localStorage');
};
