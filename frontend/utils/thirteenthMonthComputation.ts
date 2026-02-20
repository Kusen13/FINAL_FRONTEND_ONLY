/**
 * 🧮 13TH MONTH PAY COMPUTATION ENGINE
 * 
 * Computation logic for 13th month pay based on Presidential Decree 851.
 * 
 * KEY FEATURES:
 * - Aggregates basicPay from all payroll records for a given year
 * - Pro-rates for mid-year hires and resigned employees
 * - Handles salary adjustments during the year automatically
 * - Includes ALL active employees (Admin, HR, Accounting, Employee roles)
 * 
 * LEGAL BASIS (PD 851):
 * - Formula: Total Basic Salary Earned ÷ 12
 * - Eligible: All rank-and-file employees who worked at least 1 month
 * - Excludes: OT pay, allowances, bonuses from computation
 * - Includes: Resigned employees (pro-rated)
 */

import { getAllUsers, SystemUser } from './userStorage';
import { getAllPayroll, PayrollRecord } from './payrollStorage';
import { 
  add13thMonthRecord, 
  ThirteenthMonthRecord,
  deleteAll13thMonthRecordsByYear 
} from './thirteenthMonthStorage';
import { getCurrentUser } from './userStorage';
import { getSystemDate } from './systemDateStorage'; // ✅ Import system date
import { getAllAttendance } from './attendanceStorage'; // ✅ Import attendance utility

// ==================== INTERFACES ====================

export interface ThirteenthMonthComputationResult {
  success: boolean;
  employeesProcessed: number;
  totalPayout: number;
  records: ThirteenthMonthRecord[];
  errors: string[];
  warnings: string[];
}

interface MonthsWorkedResult {
  monthsWorked: number;        // e.g., 7.50 months
  isProrated: boolean;
  prorateReason?: string;      // "Mid-year hire" | "Resigned" | "Both"
  startDate: Date;             // First day worked in year
  endDate: Date;               // Last day worked in year
}

// ==================== YEAR OPTIONS ====================

/**
 * ✅ Generate year options for dropdown
 * Shows only relevant years starting from system date year
 * 
 * REASONING:
 * - If system date is Feb 2026, the "system started" in 2026
 * - No point showing 2021-2025 because there's no payroll data for those years
 * - Only show: current year + 1 year forward
 * 
 * Example:
 * - System date: Feb 2026 → Show: 2027, 2026 only
 * - System date: Feb 2027 → Show: 2028, 2027 only
 * - This keeps dropdown clean and focused on available data
 */
export function generateYearOptions(): number[] {
  // ✅ Use system date year as the "starting year" for the system
  const systemDate = getSystemDate();
  const currentYear = systemDate.getFullYear();
  
  const years: number[] = [];
  
  // Add next year (for planning/testing ahead)
  years.push(currentYear + 1);
  
  // Add current year (the system's "starting year")
  years.push(currentYear);
  
  return years.sort((a, b) => b - a); // Descending: [2027, 2026]
}

/**
 * ✅ Get default year based on SYSTEM DATE (respects test mode)
 * 
 * LOGIC:
 * - December: Use CURRENT year (computing for current year)
 * - Jan-Nov: Use CURRENT year (NOT previous, because system started this year)
 * 
 * REASONING:
 * If system date is Feb 2026, the system "started" in 2026, so default to 2026
 * (not 2025, because there's no data for 2025)
 */
export function getDefault13thMonthYear(): number {
  // ✅ Use system date year as default
  const today = getSystemDate();
  return today.getFullYear(); // Always use current year
}

// ==================== ELIGIBILITY CHECKER ====================

/**
 * Check if employee is eligible for 13th month pay
 * 
 * ELIGIBILITY RULES (PD 851):
 * - Must have worked at least 1 month during the year
 * - ALL employment statuses eligible (Probationary, Regular, Project-based)
 * - ALL roles eligible (Admin, HR, Accounting, Employee)
 * - Must have payroll records with basicPay > 0
 */
export function isEligibleFor13thMonth(
  employee: SystemUser,
  year: number
): {
  eligible: boolean;
  reason?: string;
} {
  const yearStart = new Date(year, 0, 1); // Jan 1
  const yearEnd = new Date(year, 11, 31); // Dec 31
  
  // 1. Check hire date
  if (!employee.hireDate) {
    return { eligible: false, reason: 'No hire date on record' };
  }
  
  const hireDate = new Date(employee.hireDate);
  
  // If hired AFTER the year ended
  if (hireDate > yearEnd) {
    return { eligible: false, reason: `Not yet hired (hire date: ${employee.hireDate})` };
  }
  
  // 2. Check separation date (if resigned)
  if (employee.separationDate) {
    const separationDate = new Date(employee.separationDate);
    
    // If resigned BEFORE the year started
    if (separationDate < yearStart) {
      return { eligible: false, reason: `Already separated before ${year} (separation: ${employee.separationDate})` };
    }
  }
  
  // 3. Check employment status (optional - by law, all statuses are eligible)
  // We include AWOL/Suspended for now - can be filtered manually if needed
  
  return { eligible: true };
}

// ==================== MONTHS WORKED CALCULATOR ====================

/**
 * Calculate months worked with pro-rating logic
 * 
 * SCENARIOS:
 * 1. Full Year: Hired before Jan 1 and active on Dec 31 → 12.00 months
 * 2. Mid-Year Hire: Hired during the year → Pro-rated from hire date
 * 3. Resigned: Separated during the year → Pro-rated until separation
 * 4. Both: Hired and resigned in same year → Pro-rated for actual period
 */
export function calculateMonthsWorked(
  employee: SystemUser,
  year: number
): MonthsWorkedResult {
  const yearStart = new Date(year, 0, 1); // Jan 1
  const yearEnd = new Date(year, 11, 31, 23, 59, 59); // Dec 31 end of day
  
  const hireDate = new Date(employee.hireDate);
  const separationDate = employee.separationDate ? new Date(employee.separationDate) : null;
  
  // Determine actual start date
  let startDate: Date;
  let endDate: Date;
  let isProrated = false;
  let prorateReason: string | undefined;
  
  // Start date: Later of hire date or year start
  if (hireDate > yearStart) {
    startDate = hireDate;
    isProrated = true;
    prorateReason = 'Mid-year hire';
  } else {
    startDate = yearStart;
  }
  
  // End date: Earlier of separation date or year end
  if (separationDate && separationDate < yearEnd) {
    endDate = separationDate;
    isProrated = true;
    
    if (prorateReason === 'Mid-year hire') {
      prorateReason = 'Both (Mid-year hire & Resigned)';
    } else {
      prorateReason = 'Resigned';
    }
  } else {
    endDate = yearEnd;
  }
  
  // Calculate days worked
  const millisecondsPerDay = 1000 * 60 * 60 * 24;
  const daysWorked = Math.ceil((endDate.getTime() - startDate.getTime()) / millisecondsPerDay) + 1; // +1 to include both start and end day
  
  // Calculate months worked (365 days = 12 months)
  const daysInYear = isLeapYear(year) ? 366 : 365;
  const monthsWorked = parseFloat(((daysWorked / daysInYear) * 12).toFixed(2));
  
  return {
    monthsWorked: Math.max(monthsWorked, 0.03), // Minimum ~1 day = 0.03 months
    isProrated,
    prorateReason,
    startDate,
    endDate
  };
}

/**
 * Check if year is leap year
 */
function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

// ==================== MAIN BATCH COMPUTATION ====================

/**
 * 🚀 MAIN FUNCTION: Compute 13th month pay for all eligible employees
 * 
 * PROCESS:
 * 1. Get all active employees
 * 2. For each employee:
 *    a. Check eligibility
 *    b. Get all RELEASED payroll records for the year
 *    c. Sum basicPay values (excludes OT, allowances, etc.)
 *    d. Calculate months worked (pro-rating)
 *    e. Compute: totalBasicSalary / 12
 *    f. Store record
 * 3. Return summary
 */
export async function computeBatch13thMonthPay(
  year: number
): Promise<ThirteenthMonthComputationResult> {
  console.log('🚀 STARTING 13TH MONTH PAY COMPUTATION');
  console.log(`📅 Year: ${year}`);
  
  const result: ThirteenthMonthComputationResult = {
    success: false,
    employeesProcessed: 0,
    totalPayout: 0,
    records: [],
    errors: [],
    warnings: []
  };
  
  try {
    // Get current user for audit trail
    const currentUser = getCurrentUser();
    if (!currentUser) {
      result.errors.push('No user logged in');
      return result;
    }
    
    // 1. Get all users (including all roles: admin, hr, accounting, employee)
    const allUsers = getAllUsers();
    console.log(`👥 Total users in system: ${allUsers.length}`);
    
    // 2. Get all payroll records for the year
    const allPayroll = getAllPayroll();
    const yearPayroll = allPayroll.filter(p => {
      // Filter by year in period string (e.g., "January 1-15, 2026")
      return p.period.includes(year.toString()) && p.status === 'paid';
    });
    
    console.log(`💰 Found ${yearPayroll.length} RELEASED payroll records for ${year}`);
    
    if (yearPayroll.length === 0) {
      result.warnings.push(`No released payroll records found for ${year}. Make sure payroll has been processed and released.`);
    }
    
    // 3. Process each employee
    for (const employee of allUsers) {
      try {
        console.log(`\n👤 Processing: ${employee.fullName} (${employee.id})`);
        
        // A. Check eligibility
        const eligibility = isEligibleFor13thMonth(employee, year);
        if (!eligibility.eligible) {
          console.log(`   ⏭️  SKIPPED: ${eligibility.reason}`);
          result.warnings.push(`${employee.fullName} (${employee.id}): ${eligibility.reason}`);
          continue;
        }
        
        // B. Get payroll records for this employee
        const employeePayroll = yearPayroll.filter(p => p.employeeId === employee.id);
        
        if (employeePayroll.length === 0) {
          console.log(`   ⚠️  SKIPPED: No payroll records found for ${year}`);
          result.warnings.push(`${employee.fullName} (${employee.id}): No payroll records for ${year}`);
          continue;
        }
        
        console.log(`   📋 Found ${employeePayroll.length} payroll periods`);
        
        // C. Sum all basicPay values
        const totalBasicSalary = employeePayroll.reduce((sum, p) => sum + p.basicPay, 0);
        
        if (totalBasicSalary === 0) {
          console.log(`   ⚠️  SKIPPED: Total basic salary is ₱0.00`);
          result.warnings.push(`${employee.fullName} (${employee.id}): No basic salary paid in ${year}`);
          continue;
        }
        
        console.log(`   💵 Total Basic Salary: ₱${totalBasicSalary.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`);
        
        // D. Calculate months worked (pro-rating)
        const monthsData = calculateMonthsWorked(employee, year);
        
        // ✅ Calculate ACTUAL days worked from attendance records
        const millisecondsPerDay = 1000 * 60 * 60 * 24;
        let daysWorked = 0;
        
        // ✅ Get actual attendance data using proper utility function
        try {
          const allAttendance = getAllAttendance();
          
          if (allAttendance.length > 0) {
            const yearStart = `${year}-01-01`;
            const yearEnd = `${year}-12-31`;
            
            // Count days with actual attendance (NOT absent)
            const employeeAttendance = allAttendance.filter((att) => 
              att.employeeId === employee.id &&
              att.date >= yearStart &&
              att.date <= yearEnd &&
              att.status !== 'absent' // ✅ EXCLUDE ABSENT DAYS
            );
            
            daysWorked = employeeAttendance.length;
            
            if (daysWorked > 0) {
              console.log(`   📅 Actual Days Worked: ${daysWorked} days (from ${employeeAttendance.length} attendance records)`);
            } else {
              console.log(`   📅 No attendance records for this employee in ${year}`);
            }
          } else {
            console.log(`   📅 Attendance system is empty - Days Worked: 0`);
          }
        } catch (error) {
          console.log(`   📅 Error loading attendance data - Days Worked: 0`);
          console.error(error);
        }
        
        const totalDaysInYear = isLeapYear(year) ? 366 : 365;
        
        // ✅ Calculate ACTUAL months worked based on ATTENDANCE DAYS, not employment period
        const actualMonthsWorked = daysWorked === 0 
          ? 0 
          : parseFloat(((daysWorked / totalDaysInYear) * 12).toFixed(2));
        
        console.log(`   📆 Months Worked: ${actualMonthsWorked} ${monthsData.isProrated ? '(Pro-rated)' : '(Based on attendance)'}`);
        
        // E. Compute 13th month pay: totalBasicSalary / 12
        const thirteenthMonthAmount = parseFloat((totalBasicSalary / 12).toFixed(2));
        console.log(`   🎁 13th Month Pay: ₱${thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`);
        
        // F. Create breakdown
        const basicPayBreakdown = employeePayroll.map(p => ({
          period: p.period,
          basicPay: p.basicPay
        }));
        
        const payrollPeriodsIncluded = employeePayroll.map(p => p.period);
        
        // G. Create 13th month record
        const record: Omit<ThirteenthMonthRecord, 'id'> = {
          employeeId: employee.id,
          employeeName: employee.fullName,
          department: employee.department || 'N/A',
          position: employee.position || 'N/A',
          year,
          hireDate: employee.hireDate,
          separationDate: employee.separationDate,
          
          totalBasicSalary,
          monthsWorked: actualMonthsWorked, // ✅ Use ACTUAL months from attendance
          thirteenthMonthAmount,
          
          // ✅ Add detailed computation info
          periodStart: monthsData.startDate.toISOString(),
          periodEnd: monthsData.endDate.toISOString(),
          daysWorked, // ✅ Actual days from attendance (0 if walang records)
          totalDaysInYear,
          
          isProrated: monthsData.isProrated,
          prorateReason: monthsData.prorateReason,
          
          payrollPeriodsIncluded,
          basicPayBreakdown,
          
          status: 'computed',
          
          computedBy: currentUser.id,
          computedByName: currentUser.fullName,
          computedAt: new Date().toISOString()
        };
        
        // H. Save record
        const savedRecord = add13thMonthRecord(record);
        result.records.push(savedRecord);
        result.employeesProcessed++;
        result.totalPayout += thirteenthMonthAmount;
        
        console.log(`   ✅ Record created: ${savedRecord.id}`);
        
      } catch (error) {
        const errorMsg = `Error processing ${employee.fullName} (${employee.id}): ${error}`;
        console.error(`   ❌ ${errorMsg}`);
        result.errors.push(errorMsg);
      }
    }
    
    // 4. Final summary
    result.success = result.employeesProcessed > 0;
    
    console.log('\n📊 COMPUTATION COMPLETE');
    console.log(`   Employees Processed: ${result.employeesProcessed}`);
    console.log(`   Total Payout: ₱${result.totalPayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`);
    console.log(`   Errors: ${result.errors.length}`);
    console.log(`   Warnings: ${result.warnings.length}`);
    
    return result;
    
  } catch (error) {
    console.error('❌ BATCH COMPUTATION FAILED:', error);
    result.errors.push(`Fatal error: ${error}`);
    return result;
  }
}

// ==================== EXPORT ====================

export default {
  generateYearOptions,
  getDefault13thMonthYear,
  isEligibleFor13thMonth,
  calculateMonthsWorked,
  computeBatch13thMonthPay
};
