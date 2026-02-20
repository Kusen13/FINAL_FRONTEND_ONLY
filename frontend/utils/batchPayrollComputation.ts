/**
 * 🧮 BATCH PAYROLL COMPUTATION ENGINE
 * 
 * Comprehensive payroll calculation system that processes ALL employees
 * for a given payroll period, calculating:
 * - Basic Pay (semi-monthly)
 * - Night Differential (from attendance records)
 * - Overtime Pay (from approved overtime requests)
 * - Allowances (meal, transportation, etc.)
 * - Government Deductions (SSS, PhilHealth, Pag-IBIG, Withholding Tax)
 * - Late/Undertime Deductions
 * - Loan Deductions
 * 
 * Usage: Called by Accounting when clicking "Compute Payroll"
 */

import { getAllUsers, SystemUser } from './userStorage';
import { getAttendanceByDateRange } from './attendanceStorage';
import { getAllOvertimeRequests, getLeaveRequestsByEmployee } from './requestStorage';
import { getEmployeeDayOffs, getDayNameFromNumber } from './dayOffStorage';
import { addPayroll, PayrollRecord, getSalaryConfig } from './payrollStorage';
import { getPayrollConfig } from './payrollConfigStorage';
import { 
  calculateSSSContribution,
  calculatePhilHealthContribution,
  calculatePagIbigContribution,
  calculateWithholdingTax,
  calculateAllGovernmentDeductions
} from './governmentDeductionsCalculator';
import { calculateLateAndUndertimeDeductions, calculateLoanDeductions } from './payrollStorage';
import { getSystemDate } from './systemDateStorage';
import { getOTMultipliers } from './payrollComputation';
import { 
  getDeferredBalanceFromPreviousCutoff, 
  checkForSuspension,
  calculateSuspensionWarning 
} from './deferredBalanceCarryover';
import { saveDeferredDeduction, getPendingDeferredBalance } from './deferredDeductionsStorage';

export interface PayrollComputationResult {
  success: boolean;
  employeesProcessed: number;
  totalGrossPay: number;
  totalDeductions: number;
  totalNetPay: number;
  records: PayrollRecord[];
  errors: string[];
}

export interface PayrollPeriodDates {
  periodLabel: string; // e.g., "December 1-15, 2024"
  startDate: string;   // YYYY-MM-DD
  endDate: string;     // YYYY-MM-DD
  month: number;       // 1-12
  year: number;
  cutoff: 1 | 2;       // 1 = 1-15, 2 = 16-end
}

/**
 * ✅ CALCULATE NIGHT DIFFERENTIAL PAY FROM ATTENDANCE
 * 🌙 STRICT DOLE COMPLIANCE: Only 10 PM - 6 AM hours get night differential
 */
function calculateNightDifferential(
  employeeId: string,
  startDate: string,
  endDate: string,
  hourlyRate: number
): number {
  const config = getPayrollConfig();
  if (!config.nightDifferential.enabled) return 0;

  const attendance = getAttendanceByDateRange(startDate, endDate);
  const employeeAttendance = attendance.filter(a => a.employeeId === employeeId);

  let totalNightDiffHours = 0;

  employeeAttendance.forEach(record => {
    // Only Night Shift gets night differential
    if (record.shift !== 'Night Shift') return;
    if (!record.timeIn || !record.timeOut) return;

    // ✅ STRICT DOLE COMPLIANCE: Calculate ONLY hours between 10 PM - 6 AM
    // Article 86, Labor Code: Night Differential applies 10:00 PM - 6:00 AM only
    const nightDiffHours = calculateNightDiffHoursStrict(record.timeIn, record.timeOut);
    totalNightDiffHours += nightDiffHours;
  });

  const nightDiffPay = totalNightDiffHours * hourlyRate * config.nightDifferential.multiplier;
  
  console.log(`🌙 Night Differential for ${employeeId}:`, {
    totalNightDiffHours,
    hourlyRate,
    multiplier: config.nightDifferential.multiplier,
    nightDiffPay: nightDiffPay.toFixed(2),
    compliance: 'STRICT DOLE (10 PM - 6 AM only)'
  });

  return parseFloat(nightDiffPay.toFixed(2));
}

/**
 * 🌙 Calculate STRICT night differential hours (10 PM - 6 AM only)
 * Based on Article 86, Labor Code of the Philippines
 * 
 * Example: 22:00 - 10:00 (12 hours) = 8 hours night diff (22:00-06:00 only)
 */
function calculateNightDiffHoursStrict(timeIn: string, timeOut: string): number {
  // Convert time strings (HH:MM) to minutes since midnight
  const parseTime = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + (minutes || 0);
  };

  let timeInMinutes = parseTime(timeIn);
  let timeOutMinutes = parseTime(timeOut);

  // Night differential window: 22:00 (10 PM) - 06:00 (6 AM)
  const NIGHT_START = 22 * 60; // 1320 minutes (10 PM)
  const NIGHT_END = 6 * 60;    // 360 minutes (6 AM)

  let nightDiffMinutes = 0;

  // If time out is less than time in, shift crosses midnight
  // Example: 22:00 (1320) - 10:00 (600) → crosses midnight
  if (timeOutMinutes <= timeInMinutes) {
    // Add 24 hours to timeOut to handle overnight shift
    timeOutMinutes += 24 * 60;
  }

  // Calculate night differential in two parts:
  
  // PART 1: Evening period (10 PM - Midnight)
  if (timeInMinutes < 24 * 60) {
    const eveningStart = Math.max(timeInMinutes, NIGHT_START);
    const eveningEnd = Math.min(timeOutMinutes, 24 * 60);
    
    if (eveningStart < eveningEnd && eveningStart >= NIGHT_START) {
      nightDiffMinutes += eveningEnd - eveningStart;
    }
  }

  // PART 2: Morning period (Midnight - 6 AM)
  if (timeOutMinutes > 24 * 60) {
    // Shift extends past midnight
    const morningStart = 24 * 60; // Midnight
    const morningEnd = Math.min(timeOutMinutes, 24 * 60 + NIGHT_END);
    
    if (morningEnd > morningStart) {
      nightDiffMinutes += morningEnd - morningStart;
    }
  } else if (timeInMinutes < NIGHT_END) {
    // Shift is in early morning (before 6 AM)
    const morningStart = Math.max(timeInMinutes, 0);
    const morningEnd = Math.min(timeOutMinutes, NIGHT_END);
    
    if (morningEnd > morningStart) {
      nightDiffMinutes += morningEnd - morningStart;
    }
  }

  // Convert minutes to hours (rounded to 2 decimal places)
  const nightDiffHours = nightDiffMinutes / 60;
  
  console.log(`   🌙 Shift: ${timeIn} - ${timeOut} → Night Diff: ${nightDiffHours.toFixed(2)} hrs (10PM-6AM only)`);
  
  return parseFloat(nightDiffHours.toFixed(2));
}

/**
 * ✅ CALCULATE OVERTIME PAY FROM APPROVED OT REQUESTS
 */
function calculateOvertimePay(
  employeeId: string,
  startDate: string,
  endDate: string,
  overtimeRate: number
): { hours: number; pay: number } {
  const allOT = getAllOvertimeRequests();
  
  // Get approved OT requests within the period that haven't been paid yet
  const approvedOT = allOT.filter(ot => 
    ot.employeeId === employeeId &&
    ot.date >= startDate &&
    ot.date <= endDate &&
    (ot.status === 'approved' || ot.status === 'supervisor-approved')
  );

  const totalHours = approvedOT.reduce((sum, ot) => sum + ot.hours, 0);
  const totalPay = totalHours * overtimeRate;

  console.log(`⏰ Overtime for ${employeeId}:`, {
    approvedRequests: approvedOT.length,
    totalHours,
    overtimeRate,
    totalPay: totalPay.toFixed(2)
  });

  return {
    hours: totalHours,
    pay: parseFloat(totalPay.toFixed(2))
  };
}

/**
 * ✅ CALCULATE LEAVE PAY FROM APPROVED LEAVE REQUESTS
 * ⚠️ EXCLUDES MATERNITY LEAVE - Benefit paid by SSS, not company
 */
function calculateLeavePay(
  employeeId: string,
  startDate: string,
  endDate: string,
  dailyRate: number
): { days: number; pay: number } {
  const leaveRequests = getLeaveRequestsByEmployee(employeeId);
  
  // Get approved leave requests within the period
  // ⚠️ EXCLUDE MATERNITY LEAVE - SSS pays this benefit, not the company
  const approvedLeaves = leaveRequests.filter(leave => 
    leave.status === 'approved' && 
    !leave.type.toLowerCase().includes('maternity')
  );
  
  let totalLeaveDays = 0;
  
  for (const leave of approvedLeaves) {
    const leaveStart = new Date(leave.startDate);
    const leaveEnd = new Date(leave.endDate);
    const periodStart = new Date(startDate);
    const periodEnd = new Date(endDate);
    
    // Calculate overlap between leave period and payroll period
    const overlapStart = leaveStart > periodStart ? leaveStart : periodStart;
    const overlapEnd = leaveEnd < periodEnd ? leaveEnd : periodEnd;
    
    if (overlapStart <= overlapEnd) {
      // Count days in the overlap (inclusive)
      const days = Math.floor((overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      totalLeaveDays += days;
    }
  }
  
  const totalPay = totalLeaveDays * dailyRate;
  
  console.log(`🏖️ Leave Pay for ${employeeId}:`, {
    approvedLeaves: approvedLeaves.length,
    totalLeaveDays,
    dailyRate,
    totalPay: totalPay.toFixed(2),
    note: 'Maternity Leave excluded (SSS benefit)'
  });
  
  return {
    days: totalLeaveDays,
    pay: parseFloat(totalPay.toFixed(2))
  };
}

/**
 * ✅ GET PERIOD DATES FROM PERIOD LABEL
 */
export function getPeriodDates(periodLabel: string): PayrollPeriodDates {
  // Parse "December 1-15, 2024" or "December 16-31, 2024"
  const match = periodLabel.match(/^(\w+)\s+(\d+)-(\d+),\s+(\d{4})$/);
  
  if (!match) {
    throw new Error(`Invalid period format: ${periodLabel}`);
  }

  const [, monthName, startDay, endDay, yearStr] = match;
  const year = parseInt(yearStr);
  
  const monthMap: { [key: string]: number } = {
    'January': 1, 'February': 2, 'March': 3, 'April': 4,
    'May': 5, 'June': 6, 'July': 7, 'August': 8,
    'September': 9, 'October': 10, 'November': 11, 'December': 12
  };
  
  const month = monthMap[monthName];
  if (!month) {
    throw new Error(`Invalid month: ${monthName}`);
  }

  const start = parseInt(startDay);
  const cutoff = start === 1 ? 1 : 2;

  // Format dates as YYYY-MM-DD
  const startDate = `${year}-${month.toString().padStart(2, '0')}-${startDay.padStart(2, '0')}`;
  const endDate = `${year}-${month.toString().padStart(2, '0')}-${endDay.padStart(2, '0')}`;

  return {
    periodLabel,
    startDate,
    endDate,
    month,
    year,
    cutoff
  };
}

/**
 * ✅ GENERATE PERIOD OPTIONS FOR DROPDOWN
 */
export function generatePeriodOptions(currentDate: Date = new Date()): string[] {
  const options: string[] = [];
  
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Generate last 6 months of periods (both cutoffs)
  for (let i = 0; i < 6; i++) {
    const date = new Date(currentDate);
    date.setMonth(date.getMonth() - i);
    
    const year = date.getFullYear();
    const month = date.getMonth();
    const monthName = monthNames[month];
    
    // Get last day of month
    const lastDay = new Date(year, month + 1, 0).getDate();
    
    // ✅ FIX: Put 1st cutoff FIRST (so current period detection works correctly)
    // Cutoff 1: 1-15
    options.push(`${monthName} 1-15, ${year}`);
    
    // Cutoff 2: 16-end of month
    options.push(`${monthName} 16-${lastDay}, ${year}`);
  }

  // ✅ Remove duplicates using Set (in case of any edge cases)
  return Array.from(new Set(options));
}

/**
 * ✅ GET CURRENT PAYROLL PERIOD BASED ON DATE
 * Returns the correct cutoff period based on the day of the month
 */
export function getCurrentPayrollPeriod(currentDate: Date = new Date()): string {
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const day = currentDate.getDate();
  const monthName = monthNames[month];
  const lastDay = new Date(year, month + 1, 0).getDate();

  // ✅ Determine which cutoff based on day
  if (day >= 1 && day <= 15) {
    // 1st Cutoff: Days 1-15
    return `${monthName} 1-15, ${year}`;
  } else {
    // 2nd Cutoff: Days 16-end of month
    return `${monthName} 16-${lastDay}, ${year}`;
  }
}

/**
 * 🚀 MAIN BATCH PAYROLL COMPUTATION FUNCTION
 */
export async function computeBatchPayroll(
  periodLabel: string
): Promise<PayrollComputationResult> {
  console.log('🚀 STARTING BATCH PAYROLL COMPUTATION');
  console.log(`📅 Period: ${periodLabel}`);

  const result: PayrollComputationResult = {
    success: false,
    employeesProcessed: 0,
    totalGrossPay: 0,
    totalDeductions: 0,
    totalNetPay: 0,
    records: [],
    errors: []
  };

  try {
    // 1. Parse period dates
    const period = getPeriodDates(periodLabel);
    console.log(`   Start: ${period.startDate}`);
    console.log(`   End: ${period.endDate}`);

    // 2. Get all active users (including admin, hr, accounting roles)
    // Because they are also employees who need to be paid!
    const allUsers = getAllUsers();
    console.log(`📊 Total users in system: ${allUsers.length}`);
    
    // ✅ UPDATED: Include ALL active users with salary configurations
    // Not just role='employee', but also 'admin', 'hr', 'accounting'
    const activeEmployees = allUsers.filter(u => u.status === 'active');

    console.log(`👥 Found ${activeEmployees.length} active users (status='active', all roles)`);
    
    // Debug: Show role breakdown
    const roleBreakdown = activeEmployees.reduce((acc, u) => {
      acc[u.role] = (acc[u.role] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    console.log('📋 Role breakdown:', roleBreakdown);
    
    // Debug: Show inactive users
    const inactiveUsers = allUsers.filter(u => u.status !== 'active');
    if (inactiveUsers.length > 0) {
      console.log(`⚠️ ${inactiveUsers.length} inactive users (not included):`, 
        inactiveUsers.map(u => `${u.fullName} (${u.status})`).join(', '));
    }

    if (activeEmployees.length === 0) {
      result.errors.push('No active users found');
      return result;
    }

    // 3. Get payroll configuration
    const config = getPayrollConfig();

    // 4. Process each employee
    for (const employee of activeEmployees) {
      try {
        console.log(`\n👤 Processing: ${employee.fullName} (${employee.id})`);

        // A. Get salary configuration
        const salaryConfig = getSalaryConfig(employee.id);
        let monthlySalary = 0;
        let dailyRate = 0;
        let hourlyRate = 0;
        let overtimeRate = 0;
        let allowances = 0;

        if (salaryConfig) {
          console.log(`   ✅ Salary config found`);
          monthlySalary = salaryConfig.basicSalary;
          dailyRate = salaryConfig.dailyRate;
          hourlyRate = salaryConfig.hourlyRate;
          overtimeRate = salaryConfig.overtimeRate;
          allowances = salaryConfig.allowances.rice + 
                      salaryConfig.allowances.transportation + 
                      salaryConfig.allowances.communication;
        } else if (employee.basicSalary) {
          console.log(`   ⚠️ No salary config, using employee.basicSalary field`);
          // Fallback to employee's basic salary field
          monthlySalary = parseFloat(employee.basicSalary) || 0;
          dailyRate = monthlySalary / 26; // Standard Philippine computation
          hourlyRate = dailyRate / 8;
          // ✅ Use System Settings for OT rate
          const multipliers = getOTMultipliers();
          overtimeRate = hourlyRate * multipliers.REST_DAY_OT; // Dynamic OT multiplier from System Settings

          // Get allowances from employee fields
          const meal = parseFloat(employee.mealAllowance || '0') || 0;
          const transport = parseFloat(employee.transportationAllowance || '0') || 0;
          const housing = parseFloat(employee.housingAllowance || '0') || 0;
          const other = parseFloat(employee.otherAllowances || '0') || 0;
          allowances = meal + transport + housing + other;
        } else {
          console.log(`   ❌ No salary data found (no config AND no basicSalary field)`);
        }

        // ⚠️ IMPORTANT: Don't skip employees with no salary - include them with ₱0 values
        // This maintains payroll record visibility and transparency
        if (monthlySalary === 0) {
          console.log(`   ⚠️ WARNING: No salary configured for ${employee.fullName} (${employee.id})`);
          console.log(`   ℹ️ Processing with ₱0 values - please add salary in Employee Salary Management`);
          result.errors.push(`${employee.fullName} (${employee.id}): No salary configured - payroll record created with ₱0`);
          
          // Create a minimal payroll record with all ₱0 values
          const emptyPayrollRecord: PayrollRecord = {
            id: `PAY${Date.now()}_${employee.id}`,
            employeeId: employee.id,
            employeeName: employee.fullName,
            department: employee.department || 'N/A',
            period: periodLabel,
            basicPay: 0,
            nightDiff: 0,
            leavePay: 0,
            overtimePay: 0,
            mealAllowance: 0,
            transportAllowance: 0,
            allowances: 0,
            grossPay: 0,
            sss: 0,
            philHealth: 0,
            pagibig: 0,
            tax: 0,
            loanDeductions: 0,
            lateDeductions: 0,
            undertimeDeductions: 0,
            absentDeductions: 0,
            companyDeductions: 0,
            otherDeductions: 0,
            totalDeductions: 0,
            netPay: 0,
            status: 'computed',
            computedDate: new Date().toISOString().split('T')[0],
            deferredBalance: 0
          };
          
          // Add to storage and track in result
          addPayroll(emptyPayrollRecord);
          result.records.push(emptyPayrollRecord);
          result.employeesProcessed++;
          
          console.log(`   ✅ Created payroll record with ₱0 values\n`);
          continue;
        }

        // B. Calculate semi-monthly basic pay
        // For semi-monthly, divide monthly salary by 2
        const basicPay = monthlySalary / 2;

        console.log(`   💰 Monthly Salary: ₱${monthlySalary.toLocaleString()}`);
        console.log(`   💰 Basic Pay (Semi-Monthly): ₱${basicPay.toLocaleString()}`);
        console.log(`   💰 Daily Rate: ₱${dailyRate.toLocaleString()}`);
        console.log(`   💰 Hourly Rate: ₱${hourlyRate.toLocaleString()}`);

        // C. Calculate Night Differential
        const nightDiff = calculateNightDifferential(
          employee.id,
          period.startDate,
          period.endDate,
          hourlyRate
        );

        // D. Calculate Overtime Pay
        const overtime = calculateOvertimePay(
          employee.id,
          period.startDate,
          period.endDate,
          overtimeRate
        );

        // E. Calculate Leave Pay
        const leavePay = calculateLeavePay(
          employee.id,
          period.startDate,
          period.endDate,
          dailyRate
        );

        // F. Calculate semi-monthly allowances (divide by 2)
        const semiMonthlyAllowances = allowances / 2;

        // G. Calculate GROSS PAY (including leave pay)
        const grossPay = basicPay + nightDiff + overtime.pay + leavePay.pay + semiMonthlyAllowances;

        console.log(`   📊 GROSS PAY BREAKDOWN:`);
        console.log(`      Basic Pay: ₱${basicPay.toFixed(2)}`);
        console.log(`      Night Diff: ₱${nightDiff.toFixed(2)}`);
        console.log(`      Overtime: ₱${overtime.pay.toFixed(2)}`);
        console.log(`      Leave Pay: ₱${leavePay.pay.toFixed(2)} (${leavePay.days} days)`);
        console.log(`      Allowances: ₱${semiMonthlyAllowances.toFixed(2)}`);
        console.log(`      TOTAL GROSS: ₱${grossPay.toFixed(2)}`);

        // H. ✅ Calculate Government Deductions WITH PRORATION (same as EmployeePayrollPage)
        // ✅ FIX: Use calculateAllGovernmentDeductions to get proper monthly deductions including tax
        const monthlyAllDeductions = calculateAllGovernmentDeductions(monthlySalary);
        
        const monthlyDeductions = {
          sss: monthlyAllDeductions.sss,
          philHealth: monthlyAllDeductions.philhealth,
          pagibig: monthlyAllDeductions.pagibig,
          tax: monthlyAllDeductions.tax  // ✅ ADDED: Monthly tax from full calculation
        };

        // ✅ STEP 1: Apply cutoff factor (0.5 for semi-monthly/kinsenas)
        const cutoffFactor = 0.5;

        // Base deductions after cutoff factor (BEFORE proration)
        const baseDeductions = {
          sss: monthlyDeductions.sss.employeeShare * cutoffFactor,
          philhealth: monthlyDeductions.philHealth.employeeShare * cutoffFactor,
          pagibig: monthlyDeductions.pagibig.employeeContribution * cutoffFactor,
          tax: monthlyDeductions.tax * cutoffFactor  // ✅ FIXED: Base tax from monthly calculation
        };

        // ✅ STEP 2: Calculate proration based on attendance
        // ✅ Get employee attendance records (will be reused for absent calculation below)
        const employeeAttendance = getAttendanceByDateRange(period.startDate, period.endDate)
          .filter(att => att.employeeId === employee.id);
        
        // Calculate expected working days (excluding employee's rest days)
        const employeeRestDays = getEmployeeDayOffs(employee.id) || [];
        const periodStart = new Date(period.startDate);
        const periodEnd = new Date(period.endDate);
        let expectedWorkingDays = 0;
        const currentDate = new Date(periodStart);
        
        while (currentDate <= periodEnd) {
          const dayOfWeek = currentDate.getDay();
          const dayName = getDayNameFromNumber(dayOfWeek);
          if (!employeeRestDays.includes(dayName)) {
            expectedWorkingDays++;
          }
          currentDate.setDate(currentDate.getDate() + 1);
        }
        
        const actualDaysWorked = employeeAttendance.length;
        const prorationFactor = actualDaysWorked / expectedWorkingDays;

        // ✅ STEP 3: Apply proration to get final deductions
        const sssDeduction = baseDeductions.sss * prorationFactor;
        const philHealthDeduction = baseDeductions.philhealth * prorationFactor;
        const pagibigDeduction = baseDeductions.pagibig * prorationFactor;

        // ✅ FIXED: Use baseTax from baseDeductions (already calculated above)
        const baseTax = baseDeductions.tax;  // ✅ This is now correct: monthlyTax * cutoffFactor
        const semiMonthlyTax = baseTax * prorationFactor;

        console.log(`   🏛️ GOVERNMENT DEDUCTIONS (WITH PRORATION):`);
        console.log(`      Cutoff Factor: ${cutoffFactor} (Kinsenas)`);
        console.log(`      Expected Working Days: ${expectedWorkingDays}`);
        console.log(`      Actual Days Worked: ${actualDaysWorked}`);
        console.log(`      Proration: ${actualDaysWorked}/${expectedWorkingDays} = ${(prorationFactor * 100).toFixed(2)}%`);
        console.log(`      SSS: ₱${sssDeduction.toFixed(2)} (Base: ₱${baseDeductions.sss.toFixed(2)})`);
        console.log(`      PhilHealth: ₱${philHealthDeduction.toFixed(2)} (Base: ₱${baseDeductions.philhealth.toFixed(2)})`);
        console.log(`      Pag-IBIG: ₱${pagibigDeduction.toFixed(2)} (Base: ₱${baseDeductions.pagibig.toFixed(2)})`);
        console.log(`      Tax: ₱${semiMonthlyTax.toFixed(2)} (Base: ₱${baseTax.toFixed(2)})`);

        // I. Calculate Late/Undertime Deductions
        // ✅ Calculate late/undertime for REGULAR SHIFTS ONLY (excluding additional shifts)
        const lateUndertime = calculateLateAndUndertimeDeductions(
          employee.id,
          period.startDate,
          period.endDate,
          hourlyRate,
          true  // ✅ EXCLUDE additional shifts from calculation
        );

        console.log(`   ⏰ LATE/UNDERTIME DEDUCTIONS:`);
        console.log(`      Late: ₱${lateUndertime.lateDeductions.toFixed(2)}`);
        console.log(`      Undertime: ₱${lateUndertime.undertimeDeductions.toFixed(2)}`);

        // J. ✅ Calculate Absent Deductions (from ATTENDANCE RECORDS with status='absent')
        // Reuse employeeAttendance from proration calculation above
        const absentRecords = employeeAttendance.filter(r => r.status === 'absent');
        const absentDays = absentRecords.length;
        let absentDeductions = 0;
        
        if (absentDays > 0) {
          absentDeductions = absentDays * dailyRate;
        }

        console.log(`   🚫 ABSENT DEDUCTIONS:`);
        console.log(`      Absent Days: ${absentDays}`);
        console.log(`      Daily Rate: ₱${dailyRate.toFixed(2)}`);
        console.log(`      Total: ₱${absentDeductions.toFixed(2)}`);

        // K. Calculate Loan Deductions
        const loanDeductions = calculateLoanDeductions(employee.id);

        console.log(`   💳 LOAN DEDUCTIONS: ₱${loanDeductions.toFixed(2)}`);

        // K.1 ✅ GET DEFERRED BALANCE FROM PREVIOUS 1st-15th CUTOFF (if current is 16th-End)
        const deferredFromPrevious = getDeferredBalanceFromPreviousCutoff(employee.id, periodLabel);
        
        if (deferredFromPrevious > 0) {
          console.log(`\\n📋 ===== DEFERRED BALANCE CARRYOVER =====`);
          console.log(`Employee: ${employee.fullName} (${employee.id})`);
          console.log(`Period: ${periodLabel}`);
          console.log(`Deferred from previous 1st-15th: ₱${deferredFromPrevious.toFixed(2)}`);
          console.log(`This amount will be added to total deductions`);
          console.log(`=========================================\\n`);
        }

        // L. ✅ DEFERRED DEDUCTIONS LOGIC - PREVENT NEGATIVE PAYROLL
        const totalGovDeductions = sssDeduction + philHealthDeduction + pagibigDeduction + semiMonthlyTax + loanDeductions + deferredFromPrevious;
        const totalAttendanceDeductions = lateUndertime.lateDeductions + lateUndertime.undertimeDeductions + absentDeductions;
        const wouldBeNetPay = grossPay - (totalGovDeductions + totalAttendanceDeductions);

        let appliedDeductions = totalGovDeductions + totalAttendanceDeductions; // Default: all deductions
        let deferredBalance = 0;
        let hasDeferred = false;
        let finalNetPay = wouldBeNetPay;
        let finalTotalDeductions = totalGovDeductions + totalAttendanceDeductions;

        console.log(`\n🔍 ===== DEDUCTION DEFERRAL CHECK =====`);
        console.log(`Employee: ${employee.fullName} (${employee.id})`);
        console.log(`Gross Pay: ₱${grossPay.toFixed(2)}`);
        console.log(`Government Deductions:`);
        console.log(`   - SSS: ₱${sssDeduction.toFixed(2)}`);
        console.log(`   - PhilHealth: ₱${philHealthDeduction.toFixed(2)}`);
        console.log(`   - Pag-IBIG: ₱${pagibigDeduction.toFixed(2)}`);
        console.log(`   - Tax: ₱${semiMonthlyTax.toFixed(2)}`);
        console.log(`   - Loans: ₱${loanDeductions.toFixed(2)}`);
        if (deferredFromPrevious > 0) {
          console.log(`   - Deferred from 1st-15th: ₱${deferredFromPrevious.toFixed(2)}`);
        }
        console.log(`   = TOTAL: ₱${totalGovDeductions.toFixed(2)}`);
        console.log(`Attendance Deductions:`);
        console.log(`   - Late: ₱${lateUndertime.lateDeductions.toFixed(2)}`);
        console.log(`   - Undertime: ₱${lateUndertime.undertimeDeductions.toFixed(2)}`);
        console.log(`   - Absent: ₱${absentDeductions.toFixed(2)}`);
        console.log(`   = TOTAL: ₱${totalAttendanceDeductions.toFixed(2)}`);
        console.log(`Would-be Net Pay: ₱${wouldBeNetPay.toFixed(2)}`);

        if (wouldBeNetPay < 0) {
          console.log(`\n⚠️ INSUFFICIENT GROSS PAY!`);
          console.log(`🔄 DEFERRING ALL GOVERNMENT DEDUCTIONS...`);

          hasDeferred = true;
          
          // ✅ IMPORTANT: Defer BASE deductions (after cutoff, BEFORE proration)
          // This matches EmployeePayrollPage behavior where full semi-monthly amounts are deferred
          deferredBalance = baseDeductions.sss + baseDeductions.philhealth + baseDeductions.pagibig + baseTax + loanDeductions;
          appliedDeductions = totalAttendanceDeductions; // ✅ ONLY attendance deductions applied

          // ✅ CORRECT: Net pay = Gross Pay - ONLY Attendance Deductions
          finalNetPay = grossPay - totalAttendanceDeductions;
          finalTotalDeductions = totalAttendanceDeductions;

          console.log(`\n📊 DEFERRAL RESULT:`);
          console.log(`  ⚠️ Deferred SSS: ₱${baseDeductions.sss.toFixed(2)}`);
          console.log(`  ⚠️ Deferred PhilHealth: ₱${baseDeductions.philhealth.toFixed(2)}`);
          console.log(`  ⚠️ Deferred Pag-IBIG: ₱${baseDeductions.pagibig.toFixed(2)}`);
          console.log(`  ⚠️ Deferred Tax: ₱${baseTax.toFixed(2)}`);
          console.log(`  ⚠️ Deferred Loans: ₱${loanDeductions.toFixed(2)}`);
          console.log(`  ⚠️ TOTAL DEFERRED: ₱${deferredBalance.toFixed(2)}`);
          console.log(`  ✅ Applied Deductions: ₱${appliedDeductions.toFixed(2)}`);
          console.log(`  ✅ Final Net Pay: ₱${finalNetPay.toFixed(2)}`);
        } else {
          console.log(`✅ SUFFICIENT GROSS PAY - All deductions applied normally`);
          console.log(`  ✅ Applied Deductions: ₱${appliedDeductions.toFixed(2)}`);
          console.log(`  ✅ Net Pay: ₱${finalNetPay.toFixed(2)}`);
        }
        console.log(`=====================================\n`);

        const totalDeductions = finalTotalDeductions;
        const netPay = finalNetPay;

        console.log(`   💵 NET PAY: ₱${netPay.toFixed(2)}`);

        // L.1 ✅ SAVE DEFERRED DEDUCTIONS TO LOCALSTORAGE
        if (hasDeferred && deferredBalance > 0) {
          saveDeferredDeduction(
            employee.id,
            periodLabel,
            {
              sss: baseDeductions.sss,
              philhealth: baseDeductions.philhealth,
              pagibig: baseDeductions.pagibig,
              withholdingTax: baseTax,
              loan: loanDeductions
            }
          );
        }

        // L.2 ⚠️ SUSPENSION WARNING: Only for 16th-End periods with negative net pay
        // NOTE: System does NOT auto-suspend. HR must manually suspend through Employee Records.
        const suspensionCheck = checkForSuspension(
          employee.id,
          periodLabel,
          grossPay,
          totalGovDeductions + totalAttendanceDeductions,
          deferredFromPrevious
        );

        if (suspensionCheck.shouldSuspend) {
          console.log(`\n⚠️ ===== SUSPENSION RECOMMENDED (MANUAL ACTION REQUIRED) =====`);
          console.log(`Employee: ${employee.fullName} (${employee.id})`);
          console.log(`Reason: ${suspensionCheck.reason}`);
          console.log(`Net Pay: ₱${suspensionCheck.details.netPay.toFixed(2)}`);
          console.log(`Deficit: ₱${suspensionCheck.details.deficit.toFixed(2)}`);
          console.log(`⚠️ ACTION: HR should manually suspend this account in Employee Records`);
          console.log(`===========================================================\n`);

          // ❌ REMOVED: Automatic suspension
          // HR must manually suspend through Employee Records page
        }

        // M. Create Payroll Record
        const payrollRecord: PayrollRecord = {
          id: `PAY${Date.now()}_${employee.id}`,
          employeeId: employee.id,
          employeeName: employee.fullName,
          department: employee.department || 'N/A',
          period: periodLabel,
          basicPay: parseFloat(basicPay.toFixed(2)),
          nightDiff: parseFloat(nightDiff.toFixed(2)),
          leavePay: parseFloat(leavePay.pay.toFixed(2)),
          overtimePay: parseFloat(overtime.pay.toFixed(2)),
          mealAllowance: parseFloat((semiMonthlyAllowances / 2).toFixed(2)), // Split equally
          transportAllowance: parseFloat((semiMonthlyAllowances / 2).toFixed(2)), // Split equally
          allowances: parseFloat(semiMonthlyAllowances.toFixed(2)),
          grossPay: parseFloat(grossPay.toFixed(2)),
          sss: hasDeferred ? 0 : parseFloat(sssDeduction.toFixed(2)),
          philHealth: hasDeferred ? 0 : parseFloat(philHealthDeduction.toFixed(2)),
          pagibig: hasDeferred ? 0 : parseFloat(pagibigDeduction.toFixed(2)),
          tax: hasDeferred ? 0 : parseFloat(semiMonthlyTax.toFixed(2)),
          loanDeductions: hasDeferred ? 0 : parseFloat(loanDeductions.toFixed(2)),
          lateDeductions: parseFloat(lateUndertime.lateDeductions.toFixed(2)),
          undertimeDeductions: parseFloat(lateUndertime.undertimeDeductions.toFixed(2)),
          absentDeductions: parseFloat(absentDeductions.toFixed(2)),
          companyDeductions: 0,
          otherDeductions: 0,
          totalDeductions: parseFloat(totalDeductions.toFixed(2)),
          netPay: parseFloat(netPay.toFixed(2)),
          status: 'pending',
          paymentDate: new Date().toISOString().split('T')[0],
          createdDate: new Date().toISOString().split('T')[0],
          released: false,
          payDate: '',
          overtime: parseFloat(overtime.pay.toFixed(2)),
          // ✅ NEW: Deferred deductions fields
          appliedDeductions: parseFloat(appliedDeductions.toFixed(2)),
          deferredBalance: parseFloat(deferredBalance.toFixed(2)),
          hasDeferred: hasDeferred
        };

        // N. Save to database
        const savedRecord = addPayroll(payrollRecord);
        result.records.push(savedRecord);

        // O. Update totals
        result.employeesProcessed++;
        result.totalGrossPay += grossPay;
        result.totalDeductions += totalDeductions;
        result.totalNetPay += netPay;

        console.log(`   ✅ Payroll record created: ${savedRecord.id}`);

      } catch (employeeError) {
        const errorMsg = `${employee.fullName}: ${employeeError instanceof Error ? employeeError.message : 'Unknown error'}`;
        console.error(`   ❌ Error processing employee:`, employeeError);
        result.errors.push(errorMsg);
      }
    }

    // All done!
    result.success = true;
    console.log(`\n✅ BATCH PAYROLL COMPUTATION COMPLETE`);
    console.log(`   Employees Processed: ${result.employeesProcessed}`);
    console.log(`   Total Gross Pay: ₱${result.totalGrossPay.toLocaleString()}`);
    console.log(`   Total Deductions: ₱${result.totalDeductions.toLocaleString()}`);
    console.log(`   Total Net Pay: ₱${result.totalNetPay.toLocaleString()}`);
    
    if (result.errors.length > 0) {
      console.log(`   ⚠️ Errors: ${result.errors.length}`);
      result.errors.forEach(err => console.log(`      - ${err}`));
    }

  } catch (error) {
    console.error('❌ BATCH PAYROLL COMPUTATION FAILED:', error);
    result.success = false;
    result.errors.push(error instanceof Error ? error.message : 'Unknown error');
  }

  return result;
}
