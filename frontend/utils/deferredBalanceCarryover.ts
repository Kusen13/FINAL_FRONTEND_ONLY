// ============================================================
// DEFERRED BALANCE CARRYOVER & SUSPENSION SYSTEM
// ============================================================
// Business Rules:
// 1. 1st-15th cutoff: Allowed to have deferred balance (carry to 16th-End)
// 2. 16th-End cutoff: NOT allowed to have deferred balance
//    - If Net Pay < 0: System alerts HR with suspension recommendation
//    - HR must MANUALLY suspend employee account (no auto-suspension)
// 3. Warning system: Show warning/recommendation to HR for manual action
// ============================================================

import { getDeferredDeductionsForEmployee, saveDeferredDeduction } from './deferredDeductionsStorage';
import { getAllUsers, updateUser } from './userStorage';
import { addAuditLog } from './auditLogger';

export interface DeferredCarryover {
  employeeId: string;
  fromPeriod: string; // "January 1-15, 2026"
  toPeriod: string;   // "January 16-31, 2026"
  amount: number;
  appliedDate: string;
  status: 'pending' | 'applied';
}

export interface SuspensionWarning {
  employeeId: string;
  period: string;
  currentGrossPay: number;
  totalDeductions: number; // Normal deductions + deferred from 1st-15th
  deferredFrom1st15th: number;
  projectedNetPay: number;
  minimumDaysNeeded: number;
  dailyRate: number;
  warningDate: string;
  workingDaysLeft: number;
}

// ✅ GET DEFERRED BALANCE FROM PREVIOUS CUTOFF (1st-15th → 16th-End)
export const getDeferredBalanceFromPreviousCutoff = (
  employeeId: string,
  currentPeriod: string
): number => {
  // Check if current period is 16th-End
  const is16thEnd = currentPeriod.includes('16-') || currentPeriod.includes('16th');
  
  if (!is16thEnd) {
    return 0; // Only carry forward to 16th-End periods
  }

  // Get all deferred deductions for employee
  const deferrals = getDeferredDeductionsForEmployee(employeeId);
  
  // Find deferred balance from corresponding 1st-15th period
  // Example: "January 16-31, 2026" should look for "January 1-15, 2026"
  const month = currentPeriod.split(' ')[0]; // "January"
  const year = currentPeriod.split(', ')[1]; // "2026"
  const previous1st15th = `${month} 1-15, ${year}`;
  
  const deferralFrom1st15th = deferrals.find(
    d => d.period === previous1st15th && (d.status === 'pending' || d.status === 'partially_applied')
  );
  
  if (deferralFrom1st15th) {
    console.log(`✅ Found deferred balance from ${previous1st15th}:`, {
      employeeId,
      amount: deferralFrom1st15th.remainingBalance,
      period: deferralFrom1st15th.period
    });
    return deferralFrom1st15th.remainingBalance;
  }
  
  return 0;
};

// ✅ CHECK IF EMPLOYEE SHOULD BE RECOMMENDED FOR SUSPENSION (16th-End with negative Net Pay)
// NOTE: This function only checks and returns recommendation. HR must manually suspend.
export const checkForSuspension = (
  employeeId: string,
  period: string,
  grossPay: number,
  totalDeductions: number, // Including deferred from 1st-15th
  deferredFrom1st15th: number
): { shouldSuspend: boolean; reason: string; details: any } => {
  // Only check suspension for 16th-End periods
  const is16thEnd = period.includes('16-') || period.includes('16th');
  
  if (!is16thEnd) {
    return {
      shouldSuspend: false,
      reason: 'Not 16th-End period',
      details: null
    };
  }

  const netPay = grossPay - totalDeductions;
  
  if (netPay < 0) {
    // ⚠️ NEGATIVE NET PAY - RECOMMEND SUSPENSION (HR must manually suspend)
    return {
      shouldSuspend: true,
      reason: 'Negative Net Pay during 16th-End cutoff (Manual suspension recommended)',
      details: {
        period,
        grossPay,
        totalDeductions,
        deferredFrom1st15th,
        netPay,
        deficit: Math.abs(netPay)
      }
    };
  }
  
  return {
    shouldSuspend: false,
    reason: 'Net Pay is positive',
    details: null
  };
};

// ✅ SUSPEND EMPLOYEE ACCOUNT (Manual HR action only - not called automatically)
export const suspendEmployeeAccount = (
  employeeId: string,
  reason: string,
  details: any
): boolean => {
  try {
    const users = getAllUsers();
    const user = users.find(u => u.employeeId === employeeId);
    
    if (!user) {
      console.error('❌ User not found:', employeeId);
      return false;
    }

    // Update employment status to "Suspended"
    const updatedUser = {
      ...user,
      employmentStatus: 'Suspended' as const
    };

    updateUser(user.id, updatedUser);

    // Log audit event
    addAuditLog(
      'HR',
      'HR',
      'ACCOUNT_SUSPENDED',
      'Employee Records',
      `Employee ${user.fullName} (${employeeId}) account manually suspended by HR: ${reason}`,
      {
        employeeId,
        employeeName: user.fullName,
        reason,
        details,
        suspendedDate: new Date().toISOString(),
        suspendedBy: 'HR (Manual Action)'
      }
    );

    console.log('🚫 ACCOUNT SUSPENDED (MANUAL):', {
      employeeId,
      employeeName: user.fullName,
      reason,
      details
    });

    return true;
  } catch (error) {
    console.error('❌ Error suspending employee account:', error);
    return false;
  }
};

// ✅ CALCULATE SUSPENSION WARNING (Show 5+ days before suspension)
export const calculateSuspensionWarning = (
  employeeId: string,
  period: string,
  currentGrossPay: number,
  totalNormalDeductions: number, // SSS, PhilHealth, Pag-IBIG, Tax, Loans
  deferredFrom1st15th: number,
  dailyRate: number,
  workingDaysInPeriod: number,
  workDaysCompleted: number
): SuspensionWarning | null => {
  // Only show warning for 16th-End periods
  const is16thEnd = period.includes('16-') || period.includes('16th');
  
  if (!is16thEnd) {
    return null;
  }

  // If no deferred balance from 1st-15th, no warning needed
  if (deferredFrom1st15th === 0) {
    return null;
  }

  // Calculate total deductions (normal + deferred from 1st-15th)
  const totalDeductions = totalNormalDeductions + deferredFrom1st15th;
  
  // Calculate projected net pay with current gross pay
  const projectedNetPay = currentGrossPay - totalDeductions;
  
  // If already positive, no warning needed
  if (projectedNetPay >= 0) {
    return null;
  }

  // Calculate minimum gross pay needed to avoid negative net pay
  const minimumGrossPayNeeded = totalDeductions;
  
  // Calculate minimum days needed to work
  const minimumDaysNeeded = Math.ceil(minimumGrossPayNeeded / dailyRate);
  
  // Calculate working days left
  const workingDaysLeft = workingDaysInPeriod - workDaysCompleted;
  
  // Show warning if:
  // 1. Employee needs to work MORE days than what's left, OR
  // 2. Employee has 5 or fewer days to avoid suspension
  const shouldShowWarning = 
    (minimumDaysNeeded > workDaysCompleted && workingDaysLeft <= 5) ||
    (minimumDaysNeeded - workDaysCompleted >= 5);
  
  if (!shouldShowWarning) {
    return null;
  }

  return {
    employeeId,
    period,
    currentGrossPay,
    totalDeductions,
    deferredFrom1st15th,
    projectedNetPay,
    minimumDaysNeeded,
    dailyRate,
    warningDate: new Date().toISOString().split('T')[0],
    workingDaysLeft
  };
};

// ✅ UNSUSPEND EMPLOYEE ACCOUNT (HR Override or when Net Pay becomes positive)
export const unsuspendEmployeeAccount = (
  employeeId: string,
  unsuspendedBy: string,
  reason: string
): boolean => {
  try {
    const users = getAllUsers();
    const user = users.find(u => u.employeeId === employeeId);
    
    if (!user) {
      console.error('❌ User not found:', employeeId);
      return false;
    }

    // Update employment status back to previous status (assume Regular)
    const updatedUser = {
      ...user,
      employmentStatus: 'Regular' as const
    };

    updateUser(user.id, updatedUser);

    // Log audit event
    addAuditLog(
      unsuspendedBy,
      'HR',
      'ACCOUNT_UNSUSPENDED',
      'Payroll',
      `Employee ${user.fullName} (${employeeId}) account unsuspended: ${reason}`,
      {
        employeeId,
        employeeName: user.fullName,
        reason,
        unsuspendedDate: new Date().toISOString()
      }
    );

    console.log('✅ ACCOUNT UNSUSPENDED:', {
      employeeId,
      employeeName: user.fullName,
      unsuspendedBy,
      reason
    });

    return true;
  } catch (error) {
    console.error('❌ Error unsuspending employee account:', error);
    return false;
  }
};

// ✅ CHECK IF EMPLOYEE IS SUSPENDED
export const isEmployeeSuspended = (employeeId: string): boolean => {
  const users = getAllUsers();
  // ✅ FIX: Check both u.employeeId AND u.id (currentUser from localStorage uses 'id' field)
  const user = users.find(u => u.employeeId === employeeId || u.id === employeeId);
  return user?.employmentStatus === 'Suspended';
};

// ✅ EXPOSE FUNCTIONS TO WINDOW FOR CONSOLE ACCESS
if (typeof window !== 'undefined') {
  (window as any).getDeferredBalanceFromPreviousCutoff = getDeferredBalanceFromPreviousCutoff;
  (window as any).suspendEmployeeAccount = suspendEmployeeAccount;
  (window as any).unsuspendEmployeeAccount = unsuspendEmployeeAccount;
  (window as any).isEmployeeSuspended = isEmployeeSuspended;
  (window as any).calculateSuspensionWarning = calculateSuspensionWarning;
}
