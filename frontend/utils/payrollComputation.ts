// ==================== PHILIPPINE PAYROLL COMPUTATION (2025) ====================
// Based on: SSS 2025 (5%), PhilHealth 2024, Pag-IBIG 2024, TRAIN Law Tax Table

import { SystemUser } from './userStorage';
import { OvertimeRequest, LeaveRequest } from './requestStorage';
import { calculateAllGovernmentDeductions } from './governmentDeductionsCalculator';
import { calculateHolidayPay } from './holidayPayCalculator';
import { getEmployeeWorkingDaysInMonth, getAttendanceByEmployee, getSchedulesByEmployeeAndDate } from './attendanceStorage';

// ==================== INTERFACES ====================

export interface PayrollBreakdown {
  // EARNINGS
  basicPay: number;
  additionalShiftPay: number; // ✅ NEW: Extra pay for double shifts (includes night differential)
  additionalShiftDetails?: string; // ✅ NEW: Breakdown details (e.g., "Night Shift - Feb 10, 12")
  regularOT: number;
  restDayOT: number;
  holidayOT: number;
  holidayPay: number; // ✅ NEW: Holiday pay premium
  leavePay: number; // ✅ NEW: Leave pay for approved leaves
  nightDifferential: number;
  riceAllowance: number;
  mealAllowance: number;
  totalEarnings: number;
  grossPay: number;

  // DEDUCTIONS
  sssEE: number;
  sssER: number;
  philhealthEE: number;
  philhealthER: number;
  pagibigEE: number;
  pagibigER: number;
  withholdingTax: number;
  lateDeductions: number;
  loanDeductions: number;
  totalDeductions: number;

  // NET PAY
  netPay: number;
}

export interface GovernmentContribution {
  // SSS
  sssEE: number;
  sssER: number;
  sssEC: number; // Employer's Compensation
  sssTotal: number;

  // PhilHealth
  philhealthEE: number;
  philhealthER: number;
  philhealthTotal: number;

  // Pag-IBIG
  pagibigEE: number;
  pagibigER: number;
  pagibigTotal: number;

  // Tax
  withholdingTax: number;

  // Grand Total
  totalEmployeeShare: number;
  totalEmployerShare: number;
  totalContribution: number;
}

// ==================== CONSTANTS ====================

// Standard working days and hours
export const WORKING_DAYS_PER_MONTH = 26;
export const WORKING_HOURS_PER_DAY = 8;
export const WORKING_DAYS_PER_SEMI_MONTHLY = 13;

// ✅ DYNAMIC: Get OT multipliers from System Settings
import { getSystemSettings } from './systemSettingsStorage';

// Overtime Multipliers (Labor Code of the Philippines - DOLE Standard)
// ✅ These are DEFAULT values - actual values come from System Settings
export const OT_MULTIPLIERS = {
  REGULAR_OT: 1.25,        // Regular day OT (beyond 8 hours) = 125%
  REST_DAY_OT: 1.30,       // Rest day OT = 130%
  SPECIAL_HOLIDAY: 1.30,   // Special Holiday OT = 130%
  REGULAR_HOLIDAY: 2.00,   // Regular Holiday OT = 200%
  NIGHT_DIFFERENTIAL: 0.10 // 10% of hourly rate (10PM-6AM)
};

// ✅ Get actual multipliers from System Settings
export const getOTMultipliers = () => {
  const settings = getSystemSettings();
  return {
    REGULAR_OT: settings.payroll.overtimeMultipliers.regular,
    REST_DAY_OT: settings.payroll.overtimeMultipliers.restDay,
    SPECIAL_HOLIDAY: settings.payroll.overtimeMultipliers.specialHoliday,
    REGULAR_HOLIDAY: settings.payroll.overtimeMultipliers.regularHoliday,
    NIGHT_DIFFERENTIAL: settings.payroll.nightShiftDifferential / 100, // Convert % to decimal
    NIGHT_SHIFT_OT: settings.payroll.overtimeMultipliers.nightShift
  };
};

// Night Differential Hours
export const NIGHT_DIFF_START = 22; // 10:00 PM
export const NIGHT_DIFF_END = 6;    // 6:00 AM

// Allowances (Non-taxable if within de minimis limits)
// ⚠️ DISABLED - Not used in Fast Services Corp payroll
export const ALLOWANCES = {
  RICE_SUBSIDY: 0,         // Disabled
  MEAL_ALLOWANCE: 0,       // Disabled
  TRANSPORTATION: 0,       // Disabled
  TELCO_ALLOWANCE: 0       // Disabled
};

// ==================== SSS CONTRIBUTION TABLE 2024 ====================

interface SSSBracket {
  min: number;
  max: number;
  employeeShare: number;
  employerShare: number;
  ec: number; // Employer's Compensation
}

const SSS_TABLE_2024: SSSBracket[] = [
  { min: 0, max: 4249.99, employeeShare: 180, employerShare: 380, ec: 10 },
  { min: 4250, max: 4749.99, employeeShare: 202.50, employerShare: 427.50, ec: 10 },
  { min: 4750, max: 5249.99, employeeShare: 225, employerShare: 475, ec: 10 },
  { min: 5250, max: 5749.99, employeeShare: 247.50, employerShare: 522.50, ec: 10 },
  { min: 5750, max: 6249.99, employeeShare: 270, employerShare: 570, ec: 10 },
  { min: 6250, max: 6749.99, employeeShare: 292.50, employerShare: 617.50, ec: 10 },
  { min: 6750, max: 7249.99, employeeShare: 315, employerShare: 665, ec: 10 },
  { min: 7250, max: 7749.99, employeeShare: 337.50, employerShare: 712.50, ec: 10 },
  { min: 7750, max: 8249.99, employeeShare: 360, employerShare: 760, ec: 10 },
  { min: 8250, max: 8749.99, employeeShare: 382.50, employerShare: 807.50, ec: 10 },
  { min: 8750, max: 9249.99, employeeShare: 405, employerShare: 855, ec: 10 },
  { min: 9250, max: 9749.99, employeeShare: 427.50, employerShare: 902.50, ec: 10 },
  { min: 9750, max: 10249.99, employeeShare: 450, employerShare: 950, ec: 10 },
  { min: 10250, max: 10749.99, employeeShare: 472.50, employerShare: 997.50, ec: 10 },
  { min: 10750, max: 11249.99, employeeShare: 495, employerShare: 1045, ec: 10 },
  { min: 11250, max: 11749.99, employeeShare: 517.50, employerShare: 1092.50, ec: 10 },
  { min: 11750, max: 12249.99, employeeShare: 540, employerShare: 1140, ec: 10 },
  { min: 12250, max: 12749.99, employeeShare: 562.50, employerShare: 1187.50, ec: 10 },
  { min: 12750, max: 13249.99, employeeShare: 585, employerShare: 1235, ec: 10 },
  { min: 13250, max: 13749.99, employeeShare: 607.50, employerShare: 1282.50, ec: 10 },
  { min: 13750, max: 14249.99, employeeShare: 630, employerShare: 1330, ec: 10 },
  { min: 14250, max: 14749.99, employeeShare: 652.50, employerShare: 1377.50, ec: 10 },
  { min: 14750, max: 15249.99, employeeShare: 675, employerShare: 1425, ec: 10 },
  { min: 15250, max: 15749.99, employeeShare: 697.50, employerShare: 1472.50, ec: 10 },
  { min: 15750, max: 16249.99, employeeShare: 720, employerShare: 1520, ec: 10 },
  { min: 16250, max: 16749.99, employeeShare: 742.50, employerShare: 1567.50, ec: 10 },
  { min: 16750, max: 17249.99, employeeShare: 765, employerShare: 1615, ec: 10 },
  { min: 17250, max: 17749.99, employeeShare: 787.50, employerShare: 1662.50, ec: 10 },
  { min: 17750, max: 18249.99, employeeShare: 810, employerShare: 1710, ec: 10 },
  { min: 18250, max: 18749.99, employeeShare: 832.50, employerShare: 1757.50, ec: 10 },
  { min: 18750, max: 19249.99, employeeShare: 855, employerShare: 1805, ec: 10 },
  { min: 19250, max: 19749.99, employeeShare: 877.50, employerShare: 1852.50, ec: 10 },
  { min: 19750, max: 20249.99, employeeShare: 900, employerShare: 1900, ec: 10 },
  { min: 20250, max: 24999.99, employeeShare: 900, employerShare: 1900, ec: 10 },
  { min: 25000, max: 29999.99, employeeShare: 1125, employerShare: 2375, ec: 10 },
  { min: 30000, max: 999999, employeeShare: 1350, employerShare: 2850, ec: 10 }
];

// ==================== SSS COMPUTATION ====================

export const computeSSS = (monthlySalary: number): { ee: number; er: number; ec: number } => {
  const bracket = SSS_TABLE_2024.find(b => monthlySalary >= b.min && monthlySalary <= b.max);
  
  if (!bracket) {
    // Default to highest bracket if salary exceeds table
    const highest = SSS_TABLE_2024[SSS_TABLE_2024.length - 1];
    return { ee: highest.employeeShare, er: highest.employerShare, ec: highest.ec };
  }

  return { ee: bracket.employeeShare, er: bracket.employerShare, ec: bracket.ec };
};

// ==================== PHILHEALTH COMPUTATION 2024 ====================

export const computePhilHealth = (monthlySalary: number): { ee: number; er: number } => {
  // PhilHealth 2024-2025: 5% premium rate (2.5% EE, 2.5% ER)
  // Minimum: ₱10,000, Maximum: ₱100,000
  
  const baseSalary = Math.max(10000, Math.min(monthlySalary, 100000));
  const totalContribution = baseSalary * 0.05; // 5% total premium
  const employeeShare = totalContribution / 2; // 2.5%
  const employerShare = totalContribution / 2; // 2.5%

  return { ee: employeeShare, er: employerShare };
};

// ==================== PAG-IBIG COMPUTATION 2024 ====================

export const computePagIbig = (monthlySalary: number): { ee: number; er: number } => {
  // Pag-IBIG 2024: 
  // If salary ≤ ₱1,500: 1% EE, 2% ER
  // If salary > ₱1,500: 2% EE, 2% ER
  // Maximum EE contribution: ₱100/month

  let employeeRate = monthlySalary <= 1500 ? 0.01 : 0.02;
  let employeeShare = monthlySalary * employeeRate;
  
  // Cap employee share at ₱100
  employeeShare = Math.min(employeeShare, 100);
  
  // Employer share is always 2%
  let employerShare = monthlySalary * 0.02;

  return { ee: employeeShare, er: employerShare };
};

// ==================== WITHHOLDING TAX COMPUTATION (TRAIN LAW 2024) ====================

export const computeWithholdingTax = (
  monthlySalary: number,
  taxableAllowances: number = 0
): number => {
  // TRAIN Law Tax Table (Annualized, converted to monthly)
  // Tax-exempt: Up to ₱250,000/year (₱20,833.33/month)
  
  const monthlyTaxableIncome = monthlySalary + taxableAllowances;
  const annualTaxableIncome = monthlyTaxableIncome * 12;

  let annualTax = 0;

  if (annualTaxableIncome <= 250000) {
    annualTax = 0; // Tax-exempt
  } else if (annualTaxableIncome <= 400000) {
    annualTax = (annualTaxableIncome - 250000) * 0.15;
  } else if (annualTaxableIncome <= 800000) {
    annualTax = 22500 + (annualTaxableIncome - 400000) * 0.20;
  } else if (annualTaxableIncome <= 2000000) {
    annualTax = 102500 + (annualTaxableIncome - 800000) * 0.25;
  } else if (annualTaxableIncome <= 8000000) {
    annualTax = 402500 + (annualTaxableIncome - 2000000) * 0.30;
  } else {
    annualTax = 2202500 + (annualTaxableIncome - 8000000) * 0.35;
  }

  // Convert to monthly
  return annualTax / 12;
};

// ==================== HOURLY RATE COMPUTATION ====================

export const computeHourlyRate = (monthlySalary: number): number => {
  // Hourly Rate = Monthly Salary / (Working Days × Hours per Day)
  return monthlySalary / (WORKING_DAYS_PER_MONTH * WORKING_HOURS_PER_DAY);
};

export const computeDailyRate = (monthlySalary: number): number => {
  // Daily Rate = Monthly Salary / Working Days (Fixed 26 days)
  // ⚠️ Use computeDynamicDailyRate() for employee-specific calculation
  return monthlySalary / WORKING_DAYS_PER_MONTH;
};

/**
 * ✅ DYNAMIC DAILY RATE COMPUTATION
 * Calculates daily rate based on employee's actual working days in the month
 * @param monthlySalary - Employee's monthly salary
 * @param employeeId - Employee ID to get schedule
 * @param month - Month (1-12)
 * @param year - Year (e.g., 2026)
 * @returns Daily rate based on actual working days
 */
export const computeDynamicDailyRate = (
  monthlySalary: number,
  employeeId: string,
  month: number,
  year: number
): number => {
  const actualWorkingDays = getEmployeeWorkingDaysInMonth(employeeId, month, year);
  
  console.log(`\n💰 DYNAMIC DAILY RATE COMPUTATION:`);
  console.log(`   Employee ID: ${employeeId}`);
  console.log(`   Period: ${year}-${String(month).padStart(2, '0')}`);
  console.log(`   Monthly Salary: ₱${monthlySalary.toLocaleString()}`);
  console.log(`   Working Days: ${actualWorkingDays} days`);
  console.log(`   Daily Rate: ₱${(monthlySalary / actualWorkingDays).toFixed(2)}`);
  
  // Dynamic Daily Rate = Monthly Salary / Actual Working Days
  return monthlySalary / actualWorkingDays;
};

// ==================== OVERTIME COMPUTATION ====================

export const computeOvertimePay = (
  monthlySalary: number,
  hours: number,
  type: 'Regular OT' | 'Rest Day OT' | 'Special Holiday OT' | 'Regular Holiday OT'
): number => {
  const hourlyRate = computeHourlyRate(monthlySalary);
  const multipliers = getOTMultipliers(); // ✅ Get from System Settings
  
  let multiplier: number;
  switch (type) {
    case 'Regular OT':
      multiplier = multipliers.REGULAR_OT;
      break;
    case 'Rest Day OT':
      multiplier = multipliers.REST_DAY_OT;
      break;
    case 'Special Holiday OT':
      multiplier = multipliers.SPECIAL_HOLIDAY;
      break;
    case 'Regular Holiday OT':
      multiplier = multipliers.REGULAR_HOLIDAY;
      break;
    default:
      multiplier = multipliers.REGULAR_OT;
  }

  return hourlyRate * hours * multiplier;
};

// ==================== NIGHT DIFFERENTIAL COMPUTATION ====================

export const computeNightDifferential = (
  monthlySalary: number,
  hours: number
): number => {
  const hourlyRate = computeHourlyRate(monthlySalary);
  const multipliers = getOTMultipliers(); // ✅ Get from System Settings
  return hourlyRate * hours * multipliers.NIGHT_DIFFERENTIAL;
};

// ==================== ADDITIONAL SHIFT PAY COMPUTATION ====================

/**
 * Calculate additional shift pay for double shifts
 * When employee works multiple shifts on same day, extra shifts are paid at daily rate
 * Night shifts include 10% night differential
 */
export const calculateAdditionalShiftPay = (
  employeeId: string,
  monthlySalary: number,
  periodStart: Date,
  periodEnd: Date
): { totalPay: number; details: string } => {
  // Get all attendance records for this period
  const allAttendance = getAttendanceByEmployee(employeeId);
  const periodAttendance = allAttendance.filter(record => {
    const recordDate = new Date(record.date);
    return recordDate >= periodStart && recordDate <= periodEnd && record.timeIn;
  });

  // Group attendance by date
  const attendanceByDate = new Map<string, typeof periodAttendance>();
  periodAttendance.forEach(record => {
    const existing = attendanceByDate.get(record.date) || [];
    existing.push(record);
    attendanceByDate.set(record.date, existing);
  });

  let totalAdditionalPay = 0;
  const detailsArray: string[] = [];

  // Check each date for multiple shifts
  attendanceByDate.forEach((records, date) => {
    if (records.length > 1) {
      // Multiple shifts on same day - get schedules to determine which is additional
      const schedules = getSchedulesByEmployeeAndDate(employeeId, date);
      const additionalSchedules = schedules.filter(s => s.isAdditionalShift);

      // Calculate pay for additional shifts
      additionalSchedules.forEach(schedule => {
        // Find matching attendance record
        const attendanceRecord = records.find(r => r.scheduleId === schedule.id);
        
        if (attendanceRecord) {
          // Calculate daily rate
          const dailyRate = computeDailyRate(monthlySalary);
          
          // Check if night shift (includes 10% night differential)
          const isNightShift = schedule.shift?.toLowerCase().includes('night');
          const nightDiffMultiplier = isNightShift ? 0.10 : 0; // 10% for night shifts
          
          const shiftPay = dailyRate * (1 + nightDiffMultiplier);
          totalAdditionalPay += shiftPay;
          
          // Add to details
          const dateFormatted = new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          const shiftType = isNightShift ? 'Night Shift' : schedule.shift || 'Day Shift';
          detailsArray.push(`${shiftType} - ${dateFormatted}`);
          
          console.log(`💰 Additional Shift: ${date} | ${shiftType} | ₱${shiftPay.toFixed(2)}`);
        }
      });
    }
  });

  return {
    totalPay: totalAdditionalPay,
    details: detailsArray.length > 0 ? detailsArray.join(', ') : ''
  };
};

// ==================== COMPREHENSIVE PAYROLL COMPUTATION ====================

export const computePayroll = (
  employee: SystemUser,
  periodStart: Date,
  periodEnd: Date,
  overtimeRequests: OvertimeRequest[] = [],
  leaveRequests: LeaveRequest[] = [],
  lateMinutes: number = 0,
  loanDeductions: number = 0
): PayrollBreakdown => {
  const monthlySalary = parseFloat(employee.basicSalary || '25000');
  const semiMonthlyBasic = monthlySalary / 2;

  // ==================== EARNINGS ====================

  // Overtime breakdown by type
  const regularOT = overtimeRequests
    .filter(ot => ot.type === 'Regular OT')
    .reduce((sum, ot) => sum + computeOvertimePay(monthlySalary, ot.hours, 'Regular OT'), 0);

  const restDayOT = overtimeRequests
    .filter(ot => ot.type === 'Rest Day OT')
    .reduce((sum, ot) => sum + computeOvertimePay(monthlySalary, ot.hours, 'Rest Day OT'), 0);

  const holidayOT = overtimeRequests
    .filter(ot => ot.type === 'Holiday OT')
    .reduce((sum, ot) => sum + computeOvertimePay(monthlySalary, ot.hours, 'Regular Holiday OT'), 0);

  // Night differential (assuming 0 for now - can be enhanced)
  const nightDifferential = 0;

  // ⚠️ ALLOWANCES DISABLED - Fast Services Corp payroll
  const riceAllowance = 0; // Disabled
  const mealAllowance = 0; // Disabled

  // ✅ HOLIDAY PAY CALCULATION
  const holidayPayBreakdown = calculateHolidayPay(employee.id, monthlySalary, periodStart, periodEnd);
  const holidayPay = holidayPayBreakdown.totalHolidayPay;
  
  // Log holiday pay breakdown for debugging
  console.log(`🇵🇭 Holiday Pay for ${employee.fullName}:`, {
    regularPremium: holidayPayBreakdown.regularHolidayPremium,
    specialPremium: holidayPayBreakdown.specialHolidayPremium,
    specialDeduction: holidayPayBreakdown.specialHolidayDeduction,
    totalHolidayPay: holidayPay,
    holidaysWorked: holidayPayBreakdown.holidaysWorked.length,
    holidaysNotWorked: holidayPayBreakdown.holidaysNotWorked.length,
  });

  // ✅ LEAVE PAY CALCULATION (for paid leaves: Sick, Vacation, Emergency)
  const dailyRate = computeDailyRate(monthlySalary);
  const paidLeaveDays = leaveRequests
    .filter(leave => leave.status === 'approved' && leave.type !== 'Unpaid Leave')
    .reduce((sum, leave) => {
      // Calculate days within the payroll period
      const leaveStart = new Date(leave.startDate);
      const leaveEnd = new Date(leave.endDate);
      const overlapStart = leaveStart > periodStart ? leaveStart : periodStart;
      const overlapEnd = leaveEnd < periodEnd ? leaveEnd : periodEnd;
      
      if (overlapStart <= overlapEnd) {
        const days = Math.floor((overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        return sum + days;
      }
      return sum;
    }, 0);
  const leavePay = dailyRate * paidLeaveDays;

  console.log(`🏖️ Leave Pay for ${employee.fullName}:`, {
    paidLeaveDays,
    dailyRate,
    leavePay
  });

  // ✅ ADDITIONAL SHIFT PAY CALCULATION (Double Shift Support)
  const additionalShiftResult = calculateAdditionalShiftPay(
    employee.id,
    monthlySalary,
    periodStart,
    periodEnd
  );
  const additionalShiftPay = additionalShiftResult.totalPay;
  const additionalShiftDetails = additionalShiftResult.details;

  console.log(`🌙 Additional Shift Pay for ${employee.fullName}:`, {
    totalPay: additionalShiftPay,
    details: additionalShiftDetails
  });

  const totalEarnings = semiMonthlyBasic + additionalShiftPay + regularOT + restDayOT + holidayOT + holidayPay + leavePay + nightDifferential;
  const grossPay = totalEarnings; // No allowances added

  // ==================== DEDUCTIONS ====================

  // Government contributions (semi-monthly = monthly / 2)
  const sss = computeSSS(monthlySalary);
  const sssEE = sss.ee / 2;
  const sssER = sss.er / 2;

  const philhealth = computePhilHealth(monthlySalary);
  const philhealthEE = philhealth.ee / 2;
  const philhealthER = philhealth.er / 2;

  const pagibig = computePagIbig(monthlySalary);
  const pagibigEE = pagibig.ee / 2;
  const pagibigER = pagibig.er / 2;

  // Withholding tax (monthly, then divide by 2)
  const monthlyTax = computeWithholdingTax(monthlySalary, 0);
  const withholdingTax = monthlyTax / 2;

  // Late deductions (Daily Rate / 8 hours × minutes / 60)
  // ✅ dailyRate already declared above for leave pay calculation
  const hourlyRate = computeHourlyRate(monthlySalary);
  const lateDeductions = (hourlyRate * lateMinutes) / 60;

  // Unpaid leave deductions
  const unpaidLeaveDays = leaveRequests
    .filter(leave => leave.type === 'Unpaid Leave')
    .reduce((sum, leave) => sum + leave.days, 0);
  const unpaidLeaveDeduction = dailyRate * unpaidLeaveDays;

  const totalDeductions = sssEE + philhealthEE + pagibigEE + withholdingTax + lateDeductions + unpaidLeaveDeduction + loanDeductions;

  // ==================== NET PAY ====================

  const netPay = grossPay - totalDeductions;

  return {
    // EARNINGS
    basicPay: semiMonthlyBasic,
    additionalShiftPay,
    additionalShiftDetails,
    regularOT,
    restDayOT,
    holidayOT,
    holidayPay,
    leavePay,
    nightDifferential,
    riceAllowance,
    mealAllowance,
    totalEarnings,
    grossPay,

    // DEDUCTIONS
    sssEE,
    sssER,
    philhealthEE,
    philhealthER,
    pagibigEE,
    pagibigER,
    withholdingTax,
    lateDeductions: lateDeductions + unpaidLeaveDeduction,
    loanDeductions,
    totalDeductions,

    // NET PAY
    netPay
  };
};

// ==================== GOVERNMENT CONTRIBUTION SUMMARY ====================

// ✅ UPDATED TO USE 2025 CENTRALIZED CALCULATOR
export const computeGovernmentContributions = (
  employee: SystemUser
): GovernmentContribution => {
  const monthlySalary = parseFloat(employee.basicSalary || '25000');

  // ✅ USE CENTRALIZED 2025 CALCULATOR
  const deductions = calculateAllGovernmentDeductions(monthlySalary);

  return {
    // SSS
    sssEE: deductions.sss.employeeShare,
    sssER: deductions.sss.employerShare,
    sssEC: 0, // SSS EC (Employees' Compensation) is separate
    sssTotal: deductions.sss.total,

    // PhilHealth
    philhealthEE: deductions.philhealth.employeeShare,
    philhealthER: deductions.philhealth.employerShare,
    philhealthTotal: deductions.philhealth.total,

    // Pag-IBIG
    pagibigEE: deductions.pagibig.employeeContribution,
    pagibigER: deductions.pagibig.employerContribution,
    pagibigTotal: deductions.pagibig.total,

    // Tax
    withholdingTax: deductions.tax, // ✅ FIXED: Changed from deductions.withholdingTax to deductions.tax

    // Totals
    totalEmployeeShare: deductions.totalEmployeeDeductions,
    totalEmployerShare: deductions.totalEmployerContributions,
    totalContribution: deductions.totalEmployeeDeductions + deductions.totalEmployerContributions
  };
};

// ==================== EXPORT ALL ====================

export default {
  computeSSS,
  computePhilHealth,
  computePagIbig,
  computeWithholdingTax,
  computeHourlyRate,
  computeDailyRate,
  computeDynamicDailyRate, // ✅ NEW: Dynamic daily rate based on actual working days
  computeOvertimePay,
  computeNightDifferential,
  computePayroll,
  computeGovernmentContributions,
  OT_MULTIPLIERS,
  getOTMultipliers, // ✅ NEW: Get dynamic OT multipliers from System Settings
  WORKING_DAYS_PER_MONTH,
  WORKING_HOURS_PER_DAY,
  ALLOWANCES
};