// Leave Limit Checker - FCFS Logic & Availability Validation
// Checks daily limits, shift limits, and FCFS ranking for leave requests

import { getAllUsers } from './userStorage';
import { getAllLeaveRequests, LeaveRequest } from './requestStorage';
import { getScheduleByEmployee } from './attendanceStorage';
import {
  getLeaveLimitConfig,
  getDepartmentDailyLimit,
  getDepartmentShiftLimit,
} from './leaveLimitConfig';
import { calculateExpectedShift } from './scheduleRotationUtils';
import { isEmployeeOffOnDay } from './dayOffStorage';

// ==================== INTERFACES ====================

export interface LeaveAvailability {
  date: string;
  status: 'available' | 'limited' | 'full';
  approvedCount: number;
  dailyLimit: number;
  remainingSlots: number;
  percentage: number;
  shift?: 'Day' | 'Night';
  shiftApprovedCount?: number;
  shiftLimit?: number;
  shiftRemainingSlots?: number;
}

export interface LeaveLimitCheckResult {
  allowed: boolean;
  reason?: string;
  recommendation?: 'approve' | 'reject' | 'review';
  details: {
    date: string;
    dailyLimit: number;
    currentCount: number;
    shiftLimit?: number;
    shiftCount?: number;
    fcfsRanking?: number;
  }[];
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Get employee's shift for a specific date
 * ✅ USES DEFAULT SCHEDULE + ROTATION as fallback if no saved schedule exists
 */
function getEmployeeShiftForDate(employeeId: string, date: string): 'Day' | 'Night' | 'Off' {
  const schedules = getScheduleByEmployee(employeeId);
  const schedule = schedules.find(s => s.date === date);
  
  if (schedule) {
    // ✅ Parse shift string to handle both "Day" and "Day Shift" formats
    const shiftStr = schedule.shift.toLowerCase();
    
    if (shiftStr.includes('day')) {
      return 'Day';
    } else if (shiftStr.includes('night')) {
      return 'Night';
    } else {
      return 'Off';
    }
  }
  
  // ✅ FALLBACK: If no saved schedule, use DEFAULT SCHEDULE + ROTATION
  // This ensures leave limits work correctly even before HR generates schedules!
  
  // Check if employee is off on this day
  const dayOfWeek = new Date(date + 'T12:00:00').getDay();
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = dayNames[dayOfWeek];
  
  if (isEmployeeOffOnDay(employeeId, dayName)) {
    return 'Off';
  }
  
  // Calculate expected shift using rotation
  const expectedShift = calculateExpectedShift(date, employeeId, 0, 0);
  
  console.log(`⚠️ [FALLBACK] No saved schedule for ${employeeId} on ${date}, using rotation: ${expectedShift.shift}`);
  
  if (expectedShift.shift === 'Day' || expectedShift.shift === 'Night') {
    return expectedShift.shift as 'Day' | 'Night';
  }
  
  return 'Off';
}

/**
 * Get employee's department
 */
function getEmployeeDepartment(employeeId: string): string {
  const allUsers = getAllUsers();
  const employee = allUsers.find(u => u.id === employeeId);
  return employee?.department || 'Unknown';
}

/**
 * Get all approved leave requests for a specific date and department
 */
function getApprovedLeavesForDate(
  date: string,
  department: string,
  shift?: 'Day' | 'Night'
): LeaveRequest[] {
  const allRequests = getAllLeaveRequests();
  
  const filtered = allRequests.filter(req => {
    // Must be approved
    if (req.status !== 'approved') {
      return false;
    }
    
    // Must be in date range
    const reqStartDate = req.startDate;
    const reqEndDate = req.endDate;
    if (date < reqStartDate || date > reqEndDate) {
      return false;
    }
    
    // Must be same department
    const reqDepartment = getEmployeeDepartment(req.employeeId);
    if (reqDepartment !== department) {
      return false;
    }
    
    // If shift specified, must match
    if (shift) {
      const reqShift = getEmployeeShiftForDate(req.employeeId, date);
      
      // ✅ DEBUG LOG for shift matching
      console.log(`🔍 [LEAVE PER SHIFT] Checking approved leave for ${date}:`, {
        employeeId: req.employeeId,
        employeeName: req.employeeName,
        department: reqDepartment,
        detectedShift: reqShift,
        requiredShift: shift,
        matches: reqShift === shift
      });
      
      if (reqShift !== shift) {
        return false;
      }
    }
    
    return true;
  });
  
  // ✅ DEBUG LOG summary
  if (shift) {
    console.log(`📊 [LEAVE PER SHIFT] Found ${filtered.length} approved ${shift} shift leaves for ${department} on ${date}`);
  }
  
  return filtered;
}

/**
 * Get all pending leave requests for a specific date (for FCFS)
 */
function getPendingLeavesForDate(
  date: string,
  department: string,
  shift?: 'Day' | 'Night'
): LeaveRequest[] {
  const allRequests = getAllLeaveRequests();
  
  return allRequests.filter(req => {
    // Must be pending
    if (req.status !== 'pending') {
      return false;
    }
    
    // Must be in date range
    if (date < req.startDate || date > req.endDate) {
      return false;
    }
    
    // Must be same department
    const reqDepartment = getEmployeeDepartment(req.employeeId);
    if (reqDepartment !== department) {
      return false;
    }
    
    // If shift specified, must match
    if (shift) {
      const reqShift = getEmployeeShiftForDate(req.employeeId, date);
      if (reqShift !== shift) {
        return false;
      }
    }
    
    return true;
  });
}

// ==================== AVAILABILITY CHECK ====================

/**
 * Check leave availability for a specific date
 * Returns status (available/limited/full) and slot counts
 */
export function checkLeaveAvailability(
  date: string,
  employeeId: string
): LeaveAvailability {
  const config = getLeaveLimitConfig();
  const department = getEmployeeDepartment(employeeId);
  const shift = getEmployeeShiftForDate(employeeId, date);
  
  // If system disabled, always available
  if (!config.enabled) {
    return {
      date,
      status: 'available',
      approvedCount: 0,
      dailyLimit: Infinity,
      remainingSlots: Infinity,
      percentage: 0,
    };
  }
  
  // Get limits
  const dailyLimit = getDepartmentDailyLimit(department);
  const shiftLimit = config.perShiftEnabled && shift !== 'Off'
    ? getDepartmentShiftLimit(department, shift)
    : undefined;
  
  // Count approved leaves
  const approvedLeaves = getApprovedLeavesForDate(date, department);
  const approvedCount = approvedLeaves.length;
  
  // Count shift-specific approved leaves
  let shiftApprovedCount: number | undefined;
  let shiftRemainingSlots: number | undefined;
  if (shift !== 'Off' && shiftLimit !== undefined) {
    const shiftApprovedLeaves = getApprovedLeavesForDate(date, department, shift);
    shiftApprovedCount = shiftApprovedLeaves.length;
    shiftRemainingSlots = Math.max(0, shiftLimit - shiftApprovedCount);
  }
  
  // ✅ FIX: Handle zero limit scenario
  // If daily limit is 0, automatically mark as 'full' regardless of approved count
  if (dailyLimit === 0) {
    return {
      date,
      status: 'full',
      approvedCount,
      dailyLimit: 0,
      remainingSlots: 0,
      percentage: 100, // Show as 100% full
      shift: shift !== 'Off' ? shift : undefined,
      shiftApprovedCount,
      shiftLimit,
      shiftRemainingSlots: shiftLimit === 0 ? 0 : shiftRemainingSlots,
    };
  }
  
  // Calculate availability
  const remainingSlots = Math.max(0, dailyLimit - approvedCount);
  const percentage = dailyLimit > 0 ? Math.round((approvedCount / dailyLimit) * 100) : 100;
  
  // Determine status
  let status: 'available' | 'limited' | 'full';
  
  // ✅ FIX: Check shift limit first (more restrictive)
  if (shift !== 'Off' && shiftLimit !== undefined && shiftApprovedCount !== undefined) {
    // Handle zero shift limit
    if (shiftLimit === 0) {
      status = 'full';
    } else if (shiftApprovedCount >= shiftLimit) {
      status = 'full';
    } else if (shiftApprovedCount / shiftLimit >= 0.75) {
      status = 'limited';
    } else {
      status = 'available';
    }
  } else {
    // Check daily limit
    if (approvedCount >= dailyLimit) {
      status = 'full';
    } else if (percentage >= 75) {
      status = 'limited';
    } else {
      status = 'available';
    }
  }
  
  return {
    date,
    status,
    approvedCount,
    dailyLimit,
    remainingSlots,
    percentage,
    shift: shift !== 'Off' ? shift : undefined,
    shiftApprovedCount,
    shiftLimit,
    shiftRemainingSlots,
  };
}

/**
 * Check leave availability for multiple dates
 */
export function checkMultipleDatesAvailability(
  startDate: string,
  endDate: string,
  employeeId: string
): LeaveAvailability[] {
  const results: LeaveAvailability[] = [];
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    const availability = checkLeaveAvailability(dateStr, employeeId);
    results.push(availability);
  }
  
  return results;
}

// ==================== LIMIT VALIDATION ====================

/**
 * Validate if a leave request can be submitted (with FCFS logic)
 * Used for Vacation Leave only
 */
export function validateVacationLeaveRequest(
  startDate: string,
  endDate: string,
  employeeId: string,
  submittedDate: string = new Date().toISOString()
): LeaveLimitCheckResult {
  const config = getLeaveLimitConfig();
  const department = getEmployeeDepartment(employeeId);
  
  // If system disabled, always allow
  if (!config.enabled) {
    return {
      allowed: true,
      recommendation: 'approve',
      details: [],
    };
  }
  
  // Check each date in range
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  const details: LeaveLimitCheckResult['details'] = [];
  let allAllowed = true;
  let firstBlockedDate: string | null = null;
  
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    const shift = getEmployeeShiftForDate(employeeId, dateStr);
    
    if (shift === 'Off') {
      continue; // Skip day-offs
    }
    
    // Get limits
    const dailyLimit = getDepartmentDailyLimit(department);
    const shiftLimit = config.perShiftEnabled
      ? getDepartmentShiftLimit(department, shift)
      : undefined;
    
    // Count approved + pending leaves (FCFS check)
    const approvedLeaves = getApprovedLeavesForDate(dateStr, department);
    const pendingLeaves = getPendingLeavesForDate(dateStr, department);
    
    // Sort pending by submission time (FCFS)
    const sortedPending = [...pendingLeaves].sort((a, b) => {
      const timeA = new Date(a.submittedDate).getTime();
      const timeB = new Date(b.submittedDate).getTime();
      return timeA - timeB;
    });
    
    // Find current request's ranking
    const currentRequestTime = new Date(submittedDate).getTime();
    let fcfsRanking = 1;
    for (const pending of sortedPending) {
      const pendingTime = new Date(pending.submittedDate).getTime();
      if (pendingTime < currentRequestTime) {
        fcfsRanking++;
      }
    }
    
    // Calculate available slots considering FCFS
    const currentCount = approvedLeaves.length;
    const availableSlots = dailyLimit - currentCount;
    
    // Check if within limit
    if (fcfsRanking > availableSlots) {
      allAllowed = false;
      if (!firstBlockedDate) {
        firstBlockedDate = dateStr;
      }
    }
    
    // Check shift limit if enabled
    let shiftCount: number | undefined;
    if (config.perShiftEnabled && shiftLimit !== undefined) {
      const shiftApprovedLeaves = getApprovedLeavesForDate(dateStr, department, shift);
      const shiftPendingLeaves = getPendingLeavesForDate(dateStr, department, shift);
      
      shiftCount = shiftApprovedLeaves.length;
      const shiftAvailableSlots = shiftLimit - shiftCount;
      
      // Recalculate FCFS for shift
      let shiftFCFSRanking = 1;
      for (const pending of shiftPendingLeaves) {
        const pendingTime = new Date(pending.submittedDate).getTime();
        if (pendingTime < currentRequestTime) {
          shiftFCFSRanking++;
        }
      }
      
      if (shiftFCFSRanking > shiftAvailableSlots) {
        allAllowed = false;
        if (!firstBlockedDate) {
          firstBlockedDate = dateStr;
        }
      }
    }
    
    details.push({
      date: dateStr,
      dailyLimit,
      currentCount,
      shiftLimit,
      shiftCount,
      fcfsRanking,
    });
  }
  
  // Generate result
  if (allAllowed) {
    return {
      allowed: true,
      recommendation: 'approve',
      reason: 'Slots available - FCFS validated',
      details,
    };
  } else {
    const blockedDetail = details.find(d => d.date === firstBlockedDate);
    return {
      allowed: false,
      recommendation: 'reject',
      reason: blockedDetail
        ? `Daily leave limit reached for ${firstBlockedDate}. Approved: ${blockedDetail.currentCount}/${blockedDetail.dailyLimit}. You are ranked #${blockedDetail.fcfsRanking} but only ${blockedDetail.dailyLimit - blockedDetail.currentCount} slots available. (First Come First Serve)`
        : 'Daily leave limit reached for one or more dates',
      details,
    };
  }
}

/**
 * Generate recommendation for HR (to display in validation page)
 */
export function generateHRRecommendation(
  leaveRequest: LeaveRequest
): {
  recommendation: 'approve' | 'reject' | 'review';
  reason: string;
  details: LeaveAvailability[];
} {
  const config = getLeaveLimitConfig();
  
  // Check leave type
  if (leaveRequest.type === 'Sick Leave' || leaveRequest.type === 'Emergency Leave') {
    // Always recommend review for Sick/Emergency
    return {
      recommendation: 'review',
      reason: 'Manual review required for Sick/Emergency leave',
      details: [],
    };
  }
  
  if (
    leaveRequest.type === 'Maternity Leave' ||
    leaveRequest.type === 'Paternity Leave'
  ) {
    // Always review for long-term leaves
    return {
      recommendation: 'review',
      reason: 'Manual review required for Maternity/Paternity leave',
      details: [],
    };
  }
  
  // Vacation Leave - check limits
  const availability = checkMultipleDatesAvailability(
    leaveRequest.startDate,
    leaveRequest.endDate,
    leaveRequest.employeeId
  );
  
  // ✅ FIX: Check for zero limit first - strongest recommendation to reject
  const hasZeroLimit = availability.some(a => a.dailyLimit === 0);
  if (hasZeroLimit) {
    return {
      recommendation: 'reject',
      reason: '⚠️ Zero Limit Department - Insufficient staff for leave limits (Daily limit: 0). Override only for critical emergencies.',
      details: availability,
    };
  }
  
  const anyFull = availability.some(a => a.status === 'full');
  const anyLimited = availability.some(a => a.status === 'limited');
  
  if (anyFull) {
    return {
      recommendation: 'reject',
      reason: 'Daily leave limit reached for one or more dates',
      details: availability,
    };
  } else if (anyLimited) {
    return {
      recommendation: 'review',
      reason: 'Limited slots available - review recommended',
      details: availability,
    };
  } else {
    return {
      recommendation: 'approve',
      reason: 'Slots available - recommended for approval',
      details: availability,
    };
  }
}

// ==================== MINIMUM STAFFING CHECK ====================

/**
 * Calculate staffing level for Emergency Leave approval
 */
export function calculateStaffingLevel(
  date: string,
  shift: 'Day' | 'Night',
  department: string,
  excludeEmployeeId?: string
): {
  totalEmployees: number;
  onLeave: number;
  available: number;
  percentage: number;
  belowThreshold: boolean;
} {
  const config = getLeaveLimitConfig();
  
  // Get all employees in department for this shift
  const allUsers = getAllUsers();
  const deptEmployees = allUsers.filter(
    u => u.department === department && u.status === 'active'
  );
  
  // Count employees assigned to this shift on this date
  let totalForShift = 0;
  for (const emp of deptEmployees) {
    const empShift = getEmployeeShiftForDate(emp.id, date);
    if (empShift === shift) {
      totalForShift++;
    }
  }
  
  // Count approved leaves for this shift
  const approvedLeaves = getApprovedLeavesForDate(date, department, shift);
  let onLeave = approvedLeaves.length;
  
  // Add 1 if simulating new leave
  if (excludeEmployeeId) {
    onLeave += 1;
  }
  
  const available = totalForShift - onLeave;
  const percentage = totalForShift > 0 ? Math.round((available / totalForShift) * 100) : 100;
  const belowThreshold = percentage < config.minimumStaffingThreshold;
  
  return {
    totalEmployees: totalForShift,
    onLeave,
    available,
    percentage,
    belowThreshold,
  };
}

// ==================== HR DASHBOARD UTILITIES ====================

/**
 * Get department-level leave statistics for a specific date
 * Used by HR to see overall availability
 */
export interface DepartmentLeaveStats {
  department: string;
  date: string;
  dailyLimit: number;
  approvedCount: number;
  pendingCount: number;
  remainingSlots: number;
  dayShift?: {
    limit: number;
    approved: number;
    pending: number;
    remaining: number;
  };
  nightShift?: {
    limit: number;
    approved: number;
    pending: number;
    remaining: number;
  };
}

/**
 * Get comprehensive stats for a department on a specific date
 */
export function getDepartmentLeaveStats(
  department: string,
  date: string
): DepartmentLeaveStats {
  const config = getLeaveLimitConfig();
  const dailyLimit = getDepartmentDailyLimit(department);
  
  // Count approved and pending leaves
  const approvedLeaves = getApprovedLeavesForDate(date, department);
  const pendingLeaves = getPendingLeavesForDate(date, department);
  
  const stats: DepartmentLeaveStats = {
    department,
    date,
    dailyLimit,
    approvedCount: approvedLeaves.length,
    pendingCount: pendingLeaves.length,
    remainingSlots: Math.max(0, dailyLimit - approvedLeaves.length),
  };
  
  // Add shift-specific stats if enabled
  if (config.perShiftEnabled) {
    const dayShiftLimit = getDepartmentShiftLimit(department, 'Day');
    const nightShiftLimit = getDepartmentShiftLimit(department, 'Night');
    
    const dayApproved = getApprovedLeavesForDate(date, department, 'Day');
    const dayPending = getPendingLeavesForDate(date, department, 'Day');
    
    const nightApproved = getApprovedLeavesForDate(date, department, 'Night');
    const nightPending = getPendingLeavesForDate(date, department, 'Night');
    
    stats.dayShift = {
      limit: dayShiftLimit,
      approved: dayApproved.length,
      pending: dayPending.length,
      remaining: Math.max(0, dayShiftLimit - dayApproved.length),
    };
    
    stats.nightShift = {
      limit: nightShiftLimit,
      approved: nightApproved.length,
      pending: nightPending.length,
      remaining: Math.max(0, nightShiftLimit - nightApproved.length),
    };
  }
  
  return stats;
}

/**
 * Get leave stats for multiple departments on a date
 */
export function getAllDepartmentsLeaveStats(date: string): DepartmentLeaveStats[] {
  const config = getLeaveLimitConfig();
  const departments = Array.from(new Set(
    config.departmentLimits.map(dl => dl.department)
  ));
  
  return departments.map(dept => getDepartmentLeaveStats(dept, date));
}
