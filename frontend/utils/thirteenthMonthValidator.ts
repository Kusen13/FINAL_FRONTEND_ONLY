/**
 * ✅ 13TH MONTH PAY VALIDATOR
 * 
 * Validation and error checking utilities for 13th month pay processing.
 * Ensures data integrity and prevents common issues.
 */

import { getAllPayroll } from './payrollStorage';
import { getAllUsers, SystemUser } from './userStorage';
import { 
  get13thMonthRecordsByYear, 
  ThirteenthMonthRecord 
} from './thirteenthMonthStorage';

// ==================== YEAR VALIDATION ====================

/**
 * Check if year has payroll data
 */
export function hasPayrollDataForYear(year: number): boolean {
  const allPayroll = getAllPayroll();
  const yearPayroll = allPayroll.filter(p => p.period.includes(year.toString()));
  return yearPayroll.length > 0;
}

/**
 * Count payroll records for a year
 */
export function countPayrollRecordsForYear(year: number): number {
  const allPayroll = getAllPayroll();
  return allPayroll.filter(p => p.period.includes(year.toString())).length;
}

/**
 * Count RELEASED payroll records for a year
 */
export function countReleasedPayrollRecordsForYear(year: number): number {
  const allPayroll = getAllPayroll();
  return allPayroll.filter(p => 
    p.period.includes(year.toString()) && p.status === 'paid'
  ).length;
}

/**
 * Validate year selection
 */
export function isValidYear(year: number): { 
  valid: boolean; 
  message?: string;
  warnings?: string[];
} {
  const currentYear = new Date().getFullYear();
  const warnings: string[] = [];
  
  // Check if year is in reasonable range
  if (year < 2020 || year > currentYear + 1) {
    return { 
      valid: false, 
      message: `Year ${year} is out of valid range (2020 - ${currentYear + 1})` 
    };
  }
  
  // Check if payroll data exists
  if (!hasPayrollDataForYear(year)) {
    return { 
      valid: false, 
      message: `No payroll data found for ${year}. Please process payroll first.` 
    };
  }
  
  // Check if enough data (at least 1 released payroll)
  const releasedCount = countReleasedPayrollRecordsForYear(year);
  if (releasedCount === 0) {
    return {
      valid: false,
      message: `No RELEASED payroll records found for ${year}. Make sure payroll has been released to employees.`
    };
  }
  
  // Warning if processing future year
  if (year > currentYear) {
    warnings.push(`You are processing 13th month pay for a future year (${year}). This is unusual.`);
  }
  
  // Warning if processing current year before December
  const today = new Date();
  if (year === currentYear && today.getMonth() < 11) {
    warnings.push(`You are processing 13th month pay for ${year} before December. The year is not yet complete.`);
  }
  
  return { 
    valid: true,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

// ==================== EMPLOYEE VALIDATION ====================

/**
 * Find employees without payroll records for the year
 */
export function findEmployeesWithoutPayroll(year: number): SystemUser[] {
  const allUsers = getAllUsers();
  const allPayroll = getAllPayroll();
  const yearPayroll = allPayroll.filter(p => 
    p.period.includes(year.toString()) && p.status === 'paid'
  );
  
  const employeesWithPayroll = new Set(yearPayroll.map(p => p.employeeId));
  
  return allUsers.filter(user => 
    !employeesWithPayroll.has(user.id) &&
    user.status === 'active'
  );
}

/**
 * Find employees with incomplete payroll data
 */
export function findEmployeesWithIncompletePayroll(year: number): {
  employeeId: string;
  employeeName: string;
  periodsFound: number;
  expectedPeriods: number;
  missingPeriods: string[];
}[] {
  const allUsers = getAllUsers();
  const allPayroll = getAllPayroll();
  const yearPayroll = allPayroll.filter(p => 
    p.period.includes(year.toString()) && p.status === 'paid'
  );
  
  // Expected periods for a full year (24 semi-monthly periods)
  const expectedPeriods = 24;
  
  const results: {
    employeeId: string;
    employeeName: string;
    periodsFound: number;
    expectedPeriods: number;
    missingPeriods: string[];
  }[] = [];
  
  // Check each active employee
  allUsers.filter(u => u.status === 'active').forEach(user => {
    const employeePayroll = yearPayroll.filter(p => p.employeeId === user.id);
    
    if (employeePayroll.length > 0 && employeePayroll.length < expectedPeriods) {
      // Employee has some payroll but not all periods
      // This might be normal (mid-year hire, resignation, etc.)
      // But flag it for review
      
      results.push({
        employeeId: user.id,
        employeeName: user.fullName,
        periodsFound: employeePayroll.length,
        expectedPeriods,
        missingPeriods: [] // Could calculate which specific periods are missing
      });
    }
  });
  
  return results;
}

// ==================== DUPLICATE DETECTION ====================

/**
 * Check if 13th month has already been computed for a year
 */
export function hasDuplicate13thMonth(year: number): boolean {
  const records = get13thMonthRecordsByYear(year);
  return records.length > 0;
}

/**
 * Get existing 13th month status for a year
 */
export function getExisting13thMonthStatus(year: number): {
  exists: boolean;
  status?: string;
  recordCount?: number;
  totalPayout?: number;
} {
  const records = get13thMonthRecordsByYear(year);
  
  if (records.length === 0) {
    return { exists: false };
  }
  
  const status = records[0]?.status || 'unknown';
  const totalPayout = records.reduce((sum, r) => sum + r.thirteenthMonthAmount, 0);
  
  return {
    exists: true,
    status,
    recordCount: records.length,
    totalPayout
  };
}

// ==================== COMPUTATION VALIDATION ====================

/**
 * Validate a single 13th month computation
 */
export function validate13thMonthComputation(
  record: ThirteenthMonthRecord
): { 
  valid: boolean; 
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // 1. Check required fields
  if (!record.employeeId) errors.push('Missing employee ID');
  if (!record.employeeName) errors.push('Missing employee name');
  if (!record.year) errors.push('Missing year');
  if (!record.totalBasicSalary) errors.push('Missing total basic salary');
  if (!record.thirteenthMonthAmount) errors.push('Missing 13th month amount');
  
  // 2. Validate amounts
  if (record.totalBasicSalary < 0) {
    errors.push('Total basic salary cannot be negative');
  }
  
  if (record.thirteenthMonthAmount < 0) {
    errors.push('13th month amount cannot be negative');
  }
  
  // 3. Validate computation formula
  const expectedAmount = record.totalBasicSalary / 12;
  const difference = Math.abs(expectedAmount - record.thirteenthMonthAmount);
  
  if (difference > 0.01) { // Allow 1 centavo rounding difference
    errors.push(`Computation mismatch: Expected ₱${expectedAmount.toFixed(2)}, got ₱${record.thirteenthMonthAmount.toFixed(2)}`);
  }
  
  // 4. Validate months worked
  if (record.monthsWorked < 0 || record.monthsWorked > 12) {
    errors.push(`Invalid months worked: ${record.monthsWorked} (must be 0-12)`);
  }
  
  // 5. Check pro-rating consistency
  if (record.isProrated && !record.prorateReason) {
    warnings.push('Pro-rated but no reason specified');
  }
  
  if (!record.isProrated && record.monthsWorked !== 12) {
    warnings.push(`Not marked as pro-rated but months worked is ${record.monthsWorked} (not 12)`);
  }
  
  // 6. Check payroll breakdown
  if (!record.basicPayBreakdown || record.basicPayBreakdown.length === 0) {
    warnings.push('No basic pay breakdown available');
  } else {
    const breakdownTotal = record.basicPayBreakdown.reduce((sum, item) => sum + item.basicPay, 0);
    const breakdownDifference = Math.abs(breakdownTotal - record.totalBasicSalary);
    
    if (breakdownDifference > 0.01) {
      errors.push(`Breakdown mismatch: Sum of breakdown (₱${breakdownTotal.toFixed(2)}) does not match total (₱${record.totalBasicSalary.toFixed(2)})`);
    }
  }
  
  // 7. Check dates
  if (record.hireDate) {
    const hireDate = new Date(record.hireDate);
    const yearStart = new Date(record.year, 0, 1);
    
    if (hireDate > yearStart) {
      // Mid-year hire - should be pro-rated
      if (!record.isProrated) {
        warnings.push('Hired mid-year but not marked as pro-rated');
      }
    }
  }
  
  if (record.separationDate) {
    const separationDate = new Date(record.separationDate);
    const yearEnd = new Date(record.year, 11, 31);
    
    if (separationDate < yearEnd) {
      // Resigned mid-year - should be pro-rated
      if (!record.isProrated) {
        warnings.push('Resigned mid-year but not marked as pro-rated');
      }
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Validate all computations for a year
 */
export function validateAll13thMonthComputations(year: number): {
  valid: boolean;
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  issues: {
    employeeId: string;
    employeeName: string;
    errors: string[];
    warnings: string[];
  }[];
} {
  const records = get13thMonthRecordsByYear(year);
  const issues: {
    employeeId: string;
    employeeName: string;
    errors: string[];
    warnings: string[];
  }[] = [];
  
  let validCount = 0;
  
  records.forEach(record => {
    const validation = validate13thMonthComputation(record);
    
    if (validation.valid) {
      validCount++;
    }
    
    if (validation.errors.length > 0 || validation.warnings.length > 0) {
      issues.push({
        employeeId: record.employeeId,
        employeeName: record.employeeName,
        errors: validation.errors,
        warnings: validation.warnings
      });
    }
  });
  
  return {
    valid: issues.filter(i => i.errors.length > 0).length === 0,
    totalRecords: records.length,
    validRecords: validCount,
    invalidRecords: records.length - validCount,
    issues
  };
}

// ==================== DEADLINE VALIDATION (PD 851) ====================

/**
 * ✅ CHECK DECEMBER 24 DEADLINE
 * Per PD 851, 13th month pay must be released on or before December 24
 */
export function checkDecember24Deadline(year: number): {
  isPastDeadline: boolean;
  isToday: boolean;
  isWithinWeek: boolean;
  isWithinMonth: boolean;
  daysUntilDeadline: number;
  deadline: Date;
  message: string;
  severity: 'ok' | 'info' | 'warning' | 'urgent' | 'overdue';
} {
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Reset to start of day
  
  const deadline = new Date(year, 11, 24); // December 24 of selected year
  deadline.setHours(23, 59, 59, 999); // End of day
  
  const daysUntilDeadline = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  const isPastDeadline = daysUntilDeadline < 0;
  const isToday = daysUntilDeadline === 0;
  const isWithinWeek = daysUntilDeadline > 0 && daysUntilDeadline <= 7;
  const isWithinMonth = daysUntilDeadline > 7 && daysUntilDeadline <= 30;
  
  let message = '';
  let severity: 'ok' | 'info' | 'warning' | 'urgent' | 'overdue' = 'ok';
  
  if (isPastDeadline) {
    const daysLate = Math.abs(daysUntilDeadline);
    message = `OVERDUE: ${daysLate} day${daysLate > 1 ? 's' : ''} past December 24 deadline`;
    severity = 'overdue';
  } else if (isToday) {
    message = `TODAY IS THE DEADLINE: Must release by end of December 24, ${year}`;
    severity = 'urgent';
  } else if (isWithinWeek) {
    message = `URGENT: ${daysUntilDeadline} day${daysUntilDeadline > 1 ? 's' : ''} until December 24 deadline`;
    severity = 'urgent';
  } else if (isWithinMonth) {
    message = `${daysUntilDeadline} days until December 24 deadline`;
    severity = 'warning';
  } else {
    message = `${daysUntilDeadline} days until December 24 deadline`;
    severity = 'info';
  }
  
  return {
    isPastDeadline,
    isToday,
    isWithinWeek,
    isWithinMonth,
    daysUntilDeadline,
    deadline,
    message,
    severity
  };
}

/**
 * Validate release date against December 24 deadline
 */
export function validateReleaseDate(year: number, releaseDate?: Date): {
  isValid: boolean;
  isLate: boolean;
  daysLate: number;
  warning?: string;
  error?: string;
} {
  const deadline = new Date(year, 11, 24, 23, 59, 59);
  const release = releaseDate || new Date();
  
  const isLate = release > deadline;
  const daysLate = isLate 
    ? Math.floor((release.getTime() - deadline.getTime()) / (1000 * 60 * 60 * 24))
    : 0;
  
  if (isLate) {
    return {
      isValid: false,
      isLate: true,
      daysLate,
      error: `Release date is ${daysLate} day${daysLate > 1 ? 's' : ''} past the December 24 deadline (PD 851)`,
      warning: 'This violates the legal requirement. Please document the reason for late release.'
    };
  }
  
  // Check if releasing too early (e.g., before November)
  const earliestDate = new Date(year, 10, 1); // November 1
  if (release < earliestDate) {
    return {
      isValid: true,
      isLate: false,
      daysLate: 0,
      warning: `Releasing 13th month pay before November is unusual. Ensure all payroll for ${year} is complete.`
    };
  }
  
  return {
    isValid: true,
    isLate: false,
    daysLate: 0
  };
}

// ==================== EXPORT ====================

export default {
  hasPayrollDataForYear,
  countPayrollRecordsForYear,
  countReleasedPayrollRecordsForYear,
  isValidYear,
  findEmployeesWithoutPayroll,
  findEmployeesWithIncompletePayroll,
  hasDuplicate13thMonth,
  getExisting13thMonthStatus,
  validate13thMonthComputation,
  validateAll13thMonthComputations,
  checkDecember24Deadline,
  validateReleaseDate
};
