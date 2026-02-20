// 🔔 LEAVE LIMIT NOTIFICATIONS - Integration with System Notifications
// Triggers alerts when leave limits are approaching or reached

import { toast } from 'sonner';
import { 
  getLeaveLimitConfig, 
  getDepartmentDailyLimit 
} from './leaveLimitConfig';
import { getAllUsers } from './userStorage';
import { getAllLeaveRequests } from './requestStorage';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from './auditLogger';

/**
 * Check and notify if department is approaching leave limit
 * Called when a new leave request is submitted
 */
export function checkAndNotifyLeaveLimit(
  employeeId: string,
  department: string,
  date: string
): void {
  const config = getLeaveLimitConfig();
  
  if (!config.enabled) {
    return; // System disabled, no notifications needed
  }

  const dailyLimit = getDepartmentDailyLimit(department);
  
  // Count approved leaves for this date/department
  const allUsers = getAllUsers();
  const allLeaves = getAllLeaveRequests();
  
  const approvedLeavesForDate = allLeaves.filter(req => {
    if (req.status !== 'approved') return false;
    if (date < req.startDate || date > req.endDate) return false;
    
    const employee = allUsers.find(u => u.id === req.employeeId);
    return employee?.department === department;
  });

  const currentCount = approvedLeavesForDate.length;
  const utilizationPercentage = dailyLimit > 0 
    ? Math.round((currentCount / dailyLimit) * 100)
    : 0;

  // Trigger notifications based on thresholds
  if (utilizationPercentage >= 100) {
    toast.error(`🚫 ${department} - Leave Limit Reached`, {
      description: `${date}: ${currentCount}/${dailyLimit} employees on leave. No more slots available.`,
      duration: 5000,
    });
    
    addAuditLog(
      'system',
      'System',
      'Leave Limit Reached',
      AUDIT_MODULES.LEAVE_MANAGEMENT,
      `Department: ${department} | Date: ${date} | Utilization: ${utilizationPercentage}%`,
      { department, date, currentCount, dailyLimit, utilizationPercentage }
    );
  } else if (utilizationPercentage >= 90) {
    toast.warning(`⚠️ ${department} - Leave Limit Almost Full`, {
      description: `${date}: ${currentCount}/${dailyLimit} employees on leave (${utilizationPercentage}%). Only ${dailyLimit - currentCount} slot(s) remaining.`,
      duration: 5000,
    });
  } else if (utilizationPercentage >= 75) {
    toast.info(`📊 ${department} - Leave Limit Alert`, {
      description: `${date}: ${currentCount}/${dailyLimit} employees on leave (${utilizationPercentage}%). ${dailyLimit - currentCount} slot(s) remaining.`,
      duration: 4000,
    });
  }
}

/**
 * Notify HR when override is used
 */
export function notifyHROverride(
  hrUserId: string,
  hrName: string,
  employeeName: string,
  department: string,
  date: string,
  reason: string
): void {
  toast.warning(`⚠️ Leave Limit Override Used`, {
    description: `${hrName} approved ${employeeName}'s leave for ${date} (${department}) despite limit being reached.`,
    duration: 6000,
  });
  
  addAuditLog(
    hrUserId,
    hrName,
    'Leave Override Approved',
    AUDIT_MODULES.LEAVE_MANAGEMENT,
    `Employee: ${employeeName} | Department: ${department} | Date: ${date} | Reason: ${reason}`,
    { employeeName, department, date, reason }
  );
}

/**
 * Notify when FCFS ranking affects approval
 */
export function notifyFCFSRanking(
  employeeName: string,
  date: string,
  ranking: number,
  availableSlots: number
): void {
  if (ranking > availableSlots) {
    toast.error(`❌ FCFS - Request Not Prioritized`, {
      description: `${employeeName}'s request for ${date} is ranked #${ranking} but only ${availableSlots} slot(s) available. (First Come First Serve)`,
      duration: 5000,
    });
  }
}

/**
 * Send daily summary to Admin/HR (for future email integration)
 * Returns summary data that can be displayed or sent via email
 */
export function generateDailySummary(date: string): {
  date: string;
  totalOnLeave: number;
  departments: Array<{
    department: string;
    onLeave: number;
    limit: number;
    utilizationPercentage: number;
    status: 'healthy' | 'warning' | 'critical';
  }>;
} {
  const config = getLeaveLimitConfig();
  const allUsers = getAllUsers();
  const allLeaves = getAllLeaveRequests();
  
  const approvedLeavesForDate = allLeaves.filter(req => {
    if (req.status !== 'approved') return false;
    return date >= req.startDate && date <= req.endDate;
  });

  const totalOnLeave = approvedLeavesForDate.length;
  
  const departments = [...new Set(allUsers.map(u => u.department))];
  
  const departmentData = departments.map(dept => {
    const deptUsers = allUsers.filter(u => u.department === dept && u.status === 'active');
    const limit = getDepartmentDailyLimit(dept);
    
    const onLeave = approvedLeavesForDate.filter(leave => {
      const employee = allUsers.find(u => u.id === leave.employeeId);
      return employee?.department === dept;
    }).length;

    const utilizationPercentage = limit > 0 
      ? Math.round((onLeave / limit) * 100)
      : 0;

    let status: 'healthy' | 'warning' | 'critical';
    if (utilizationPercentage >= 100) {
      status = 'critical';
    } else if (utilizationPercentage >= 75) {
      status = 'warning';
    } else {
      status = 'healthy';
    }

    return {
      department: dept,
      onLeave,
      limit,
      utilizationPercentage,
      status,
    };
  });

  return {
    date,
    totalOnLeave,
    departments: departmentData,
  };
}

/**
 * Check if employee can still file leave for a date
 * Returns user-friendly message
 */
export function getLeaveEligibilityMessage(
  employeeId: string,
  department: string,
  date: string
): {
  canFile: boolean;
  message: string;
  details: string;
} {
  const config = getLeaveLimitConfig();
  
  if (!config.enabled) {
    return {
      canFile: true,
      message: 'You can file a leave request',
      details: 'Leave limit system is currently disabled.',
    };
  }

  const dailyLimit = getDepartmentDailyLimit(department);
  const allUsers = getAllUsers();
  const allLeaves = getAllLeaveRequests();
  
  const approvedLeavesForDate = allLeaves.filter(req => {
    if (req.status !== 'approved') return false;
    if (date < req.startDate || date > req.endDate) return false;
    
    const employee = allUsers.find(u => u.id === req.employeeId);
    return employee?.department === department;
  });

  const currentCount = approvedLeavesForDate.length;
  const remainingSlots = Math.max(0, dailyLimit - currentCount);
  const utilizationPercentage = dailyLimit > 0 
    ? Math.round((currentCount / dailyLimit) * 100)
    : 0;

  if (remainingSlots === 0) {
    return {
      canFile: false,
      message: 'Leave limit reached for this date',
      details: `${currentCount}/${dailyLimit} employees already on leave (${utilizationPercentage}%). No slots available.`,
    };
  } else if (utilizationPercentage >= 75) {
    return {
      canFile: true,
      message: 'Limited slots available',
      details: `${currentCount}/${dailyLimit} employees on leave (${utilizationPercentage}%). Only ${remainingSlots} slot(s) remaining. First Come First Serve applies.`,
    };
  } else {
    return {
      canFile: true,
      message: 'Slots available',
      details: `${currentCount}/${dailyLimit} employees on leave (${utilizationPercentage}%). ${remainingSlots} slot(s) remaining.`,
    };
  }
}
