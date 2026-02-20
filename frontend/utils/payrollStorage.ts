// Payroll Storage - Salary, Deductions, Government Contributions

// ✅ Import loan storage for automatic loan deductions
import { getActiveLoansByEmployee, processMonthlyLoanDeduction } from './loanStorage';
import { getSystemDate } from './systemDateStorage';
import { getAttendanceByEmployee } from './attendanceStorage';

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  period: string; // e.g., "December 1-15, 2024"
  basicPay: number;
  nightDiff?: number;
  leavePay?: number; // ✅ Leave pay for approved leaves
  restDayPay?: number; // ✅ Rest Day Pay (consolidated night diff + holiday pay)
  restDayType?: 'regular' | 'special_holiday' | 'regular_holiday' | null; // ✅ Rest day type
  restDayHasNightShift?: boolean; // ✅ Track if night shift was involved
  holidayPay?: number; // ✅ Holiday Pay (separate, if no rest day pay)
  additionalShiftPay?: number; // ✅ Additional Shift Pay (TOTAL)
  additionalShiftBasePay?: number; // ✅ Base pay for additional shifts
  additionalShiftHolidayPay?: number; // ✅ Holiday pay premium for additional shifts on holidays
  additionalShiftNightDiff?: number; // ✅ Night differential for additional shifts
  additionalShiftOvertimePay?: number; // ✅ Overtime pay for additional shifts
  additionalShiftLateDeductions?: number; // ✅ Late deductions for additional shifts
  additionalShiftUndertimeDeductions?: number; // ✅ Undertime deductions for additional shifts
  additionalShiftCount?: number; // ✅ Number of additional shifts
  overtimePay: number;
  mealAllowance?: number;
  transportAllowance?: number;
  allowances: number;
  grossPay: number;
  sss: number;
  philHealth: number;
  pagibig: number;
  tax: number;
  loanDeductions?: number; // ✅ Automatic loan deductions
  lateDeductions?: number; // ✅ Late deductions
  undertimeDeductions?: number; // ✅ Undertime deductions
  absentDeductions?: number; // ✅ Absent deductions
  companyDeductions?: number;
  otherDeductions: number;
  totalDeductions: number;
  netPay: number;
  status: 'pending' | 'approved' | 'paid';
  paymentDate: string;
  createdDate: string;
  released: boolean; // ✅ Track if payslip has been released to employee
  payDate: string; // ✅ Actual pay date for employee view
  overtime: number; // ✅ Alias for overtimePay (for employee view compatibility)
  // ✅ Deferred Deductions Support (for negative payroll prevention)
  appliedDeductions?: number; // Total deductions applied this period (attendance-based)
  deferredBalance?: number; // Total deductions deferred to next period (gov't contributions)
  hasDeferred?: boolean; // Flag to indicate if deductions were deferred
}

export interface EmployeeSalaryConfig {
  employeeId: string;
  basicSalary: number;
  dailyRate: number;
  hourlyRate: number;
  overtimeRate: number;
  allowances: {
    rice: number;
    transportation: number;
    communication: number;
  };
}

// ==================== PAYROLL RECORDS ====================

export const getAllPayroll = (): PayrollRecord[] => {
  const stored = localStorage.getItem('payroll');
  return stored ? JSON.parse(stored) : [];
};

export const getPayrollByEmployee = (employeeId: string): PayrollRecord[] => {
  return getAllPayroll().filter(p => p.employeeId === employeeId);
};

export const getPayrollByPeriod = (period: string): PayrollRecord[] => {
  return getAllPayroll().filter(p => p.period === period);
};

export const getPayrollByStatus = (status: 'pending' | 'approved' | 'paid'): PayrollRecord[] => {
  return getAllPayroll().filter(p => p.status === status);
};

export const addPayroll = (record: Omit<PayrollRecord, 'id'>): PayrollRecord => {
  const payroll = getAllPayroll();
  
  // Generate unique ID with timestamp + random suffix to prevent duplicates
  let uniqueId: string;
  let attempts = 0;
  do {
    uniqueId = `PAY${Date.now()}${Math.random().toString(36).substring(2, 7)}`;
    attempts++;
  } while (payroll.some(p => p.id === uniqueId) && attempts < 10);
  
  const newRecord = {
    ...record,
    id: uniqueId,
  };
  payroll.push(newRecord);
  localStorage.setItem('payroll', JSON.stringify(payroll));
  return newRecord;
};

export const updatePayroll = (id: string, updates: Partial<PayrollRecord>): boolean => {
  const payroll = getAllPayroll();
  const index = payroll.findIndex(p => p.id === id);
  if (index !== -1) {
    payroll[index] = { ...payroll[index], ...updates };
    localStorage.setItem('payroll', JSON.stringify(payroll));
    return true;
  }
  return false;
};

export const deletePayroll = (id: string): boolean => {
  const payroll = getAllPayroll();
  const filtered = payroll.filter(p => p.id !== id);
  localStorage.setItem('payroll', JSON.stringify(filtered));
  return true;
};

// Fix duplicate IDs in existing payroll records
export const fixDuplicatePayrollIds = (): number => {
  const payroll = getAllPayroll();
  const seenIds = new Set<string>();
  let fixedCount = 0;
  
  const fixedPayroll = payroll.map((record) => {
    if (seenIds.has(record.id)) {
      // Duplicate found! Generate new unique ID
      let newId: string;
      let attempts = 0;
      do {
        newId = `PAY${Date.now()}${Math.random().toString(36).substring(2, 7)}`;
        attempts++;
      } while (seenIds.has(newId) && attempts < 10);
      
      seenIds.add(newId);
      fixedCount++;
      console.log(`🔧 Fixed duplicate ID: ${record.id} → ${newId}`);
      return { ...record, id: newId };
    } else {
      seenIds.add(record.id);
      return record;
    }
  });
  
  if (fixedCount > 0) {
    localStorage.setItem('payroll', JSON.stringify(fixedPayroll));
    console.log(`✅ Fixed ${fixedCount} duplicate payroll IDs`);
  }
  
  return fixedCount;
};

// ==================== SALARY CONFIGURATIONS ====================

export const getSalaryConfig = (employeeId: string): EmployeeSalaryConfig | null => {
  const stored = localStorage.getItem('salaryConfigs');
  const configs: EmployeeSalaryConfig[] = stored ? JSON.parse(stored) : [];
  return configs.find(c => c.employeeId === employeeId) || null;
};

export const setSalaryConfig = (config: EmployeeSalaryConfig): void => {
  const stored = localStorage.getItem('salaryConfigs');
  let configs: EmployeeSalaryConfig[] = stored ? JSON.parse(stored) : [];
  
  const index = configs.findIndex(c => c.employeeId === config.employeeId);
  if (index !== -1) {
    configs[index] = config;
  } else {
    configs.push(config);
  }
  
  localStorage.setItem('salaryConfigs', JSON.stringify(configs));
};

// ==================== PAYROLL CALCULATIONS ====================

// ✅ Calculate late and undertime deductions for employee
export const calculateLateAndUndertimeDeductions = (
  employeeId: string, 
  periodStart: string, 
  periodEnd: string,
  hourlyRate: number,
  excludeAdditionalShifts: boolean = false // ✅ NEW: Option to exclude additional shifts
): { lateDeductions: number; undertimeDeductions: number; lateMinutes: number; undertimeMinutes: number } => {
  const attendance = getAttendanceByEmployee(employeeId);
  
  // Filter attendance within the period
  let periodAttendance = attendance.filter(record => {
    return record.date >= periodStart && record.date <= periodEnd;
  });
  
  // ✅ EXCLUDE additional shifts if requested (to avoid double counting)
  if (excludeAdditionalShifts) {
    const beforeCount = periodAttendance.length;
    periodAttendance = periodAttendance.filter(record => !record.isAdditionalShift);
    const afterCount = periodAttendance.length;
    const excludedCount = beforeCount - afterCount;
    console.log(`🔍 EXCLUDING ADDITIONAL SHIFTS:`);
    console.log(`   - Total records: ${beforeCount}`);
    console.log(`   - Additional shifts excluded: ${excludedCount}`);
    console.log(`   - Regular shifts remaining: ${afterCount}`);
  }

  // ✅ LOAD GRACE PERIOD FROM SYSTEM SETTINGS (Admin-controlled)
  const systemSettingsRaw = localStorage.getItem('payroll_system_settings');
  let gracePeriod = 10; // Default fallback
  
  if (systemSettingsRaw) {
    try {
      const systemSettings = JSON.parse(systemSettingsRaw);
      gracePeriod = systemSettings.attendance?.gracePeriodMinutes || 10;
    } catch (e) {
      console.warn('⚠️ Failed to parse system settings, using default grace period: 10 minutes');
    }
  }

  let totalLateMinutes = 0;
  let totalUndertimeMinutes = 0;
  
  console.log('🧮 CALCULATING LATE/UNDERTIME DEDUCTIONS:');
  console.log(`   Period: ${periodStart} to ${periodEnd}`);
  console.log(`   Grace Period: ${gracePeriod} minutes (from Admin System Settings)`);
  console.log(`   Hourly Rate: ₱${hourlyRate.toFixed(2)}`);

  periodAttendance.forEach(record => {
    if (!record.timeIn) return;
    
    console.log(`\n📅 Processing ${record.date}:`);
    console.log(`   Shift: ${record.shift}`);
    console.log(`   isAdditionalShift: ${record.isAdditionalShift || false}`);
    console.log(`   Time In: ${record.timeIn}`);
    console.log(`   Time Out: ${record.timeOut || 'N/A'}`);
    
    // ✅ PARSE TIME HELPER
    const parseTimeToMinutes = (timeStr: string): number | null => {
      if (!timeStr) return null;
      const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
      if (!match) return null;
      
      let hours = parseInt(match[1]);
      const minutes = parseInt(match[2]);
      const period = match[3]?.toUpperCase();
      
      if (period === 'PM' && hours !== 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;
      
      return hours * 60 + minutes;
    };
    
    // ✅ AUTO-DETECT CORRECT SCHEDULE based on shift type (IGNORE database values!)
    const shiftLower = (record.shift || '').toLowerCase();
    let correctScheduledStart = '';
    let correctScheduledEnd = '';
    
    if (shiftLower.includes('night')) {
      // Night Shift: 22:00 - 06:00
      correctScheduledStart = '22:00';
      correctScheduledEnd = '06:00';
      console.log(`   🌙 NIGHT SHIFT detected → Schedule: 22:00-06:00`);
    } else if (shiftLower.includes('day') || shiftLower.includes('morning')) {
      // Day Shift: 06:00 - 16:00
      correctScheduledStart = '06:00';
      correctScheduledEnd = '16:00';
      console.log(`   ☀️ DAY SHIFT detected → Schedule: 06:00-16:00`);
    } else {
      // Unknown shift - skip
      console.log(`   ⚠️ Unknown shift type, skipping Late/UT calculation`);
      return;
    }
    
    // ✅ CALCULATE LATE
    if (correctScheduledStart) {
      const actualStartMin = parseTimeToMinutes(record.timeIn);
      const schedStartMin = parseTimeToMinutes(correctScheduledStart);
      
      if (actualStartMin !== null && schedStartMin !== null) {
        let lateMin = actualStartMin - schedStartMin;
        
        // Handle overnight shifts (Night Shift: 22:00-06:00)
        if (lateMin < -720) { // More than 12 hours difference = crossed midnight
          lateMin += 1440; // Add 24 hours
        }
        
        // Apply grace period
        lateMin = Math.max(0, lateMin - gracePeriod);
        
        if (lateMin > 0) {
          console.log(`   ⏰ LATE: ${lateMin} minutes`);
          totalLateMinutes += lateMin;
        } else {
          console.log(`   ✅ ON TIME (Late: 0 minutes)`);
        }
      }
    }
    
    // ✅ CALCULATE UNDERTIME (NO GRACE PERIOD - STRICT)
    if (record.timeOut && correctScheduledEnd) {
      const actualEndMin = parseTimeToMinutes(record.timeOut);
      const schedEndMin = parseTimeToMinutes(correctScheduledEnd);
      
      if (actualEndMin !== null && schedEndMin !== null) {
        let undertimeMin = schedEndMin - actualEndMin;
        
        // Handle overnight shifts
        if (undertimeMin < -720) { // More than 12 hours difference = crossed midnight
          undertimeMin += 1440; // Add 24 hours
        }
        
        // ✅ NO GRACE PERIOD for undertime (strict - standard practice)
        undertimeMin = Math.max(0, undertimeMin);
        
        if (undertimeMin > 0) {
          console.log(`   ⏰ UNDERTIME: ${undertimeMin} minutes (NO GRACE PERIOD)`);
          totalUndertimeMinutes += undertimeMin;
        } else {
          console.log(`   ✅ NO UNDERTIME (Undertime: 0 minutes)`);
        }
      }
    }
  });
  
  console.log(`\n✅ TOTALS:`);
  console.log(`   Late: ${totalLateMinutes} minutes = ${(totalLateMinutes/60).toFixed(2)} hours`);
  console.log(`   Undertime: ${totalUndertimeMinutes} minutes = ${(totalUndertimeMinutes/60).toFixed(2)} hours`);

  // ✅ CORRECT FORMULA: Calculate minute rate first, then multiply by minutes
  // This avoids rounding errors from converting to hours first
  const minuteRate = hourlyRate / 60;
  
  console.log(`\n💰 DEDUCTION COMPUTATION:`);
  console.log(`   Hourly Rate: ₱${hourlyRate.toFixed(2)}`);
  console.log(`   Minute Rate: ₱${hourlyRate.toFixed(2)} ÷ 60 = ₱${minuteRate.toFixed(3)}`);
  
  const lateDeductions = parseFloat((totalLateMinutes * minuteRate).toFixed(2));
  const undertimeDeductions = parseFloat((totalUndertimeMinutes * minuteRate).toFixed(2));
  
  console.log(`   Late Deductions: ${totalLateMinutes} mins × ₱${minuteRate.toFixed(3)} = ₱${lateDeductions.toFixed(2)}`);
  console.log(`   Undertime Deductions: ${totalUndertimeMinutes} mins × ₱${minuteRate.toFixed(3)} = ₱${undertimeDeductions.toFixed(2)}`);

  return {
    lateDeductions,
    undertimeDeductions,
    lateMinutes: totalLateMinutes,
    undertimeMinutes: totalUndertimeMinutes,
  };
};

// ✅ Calculate loan deductions for employee (SSS & PAG-IBIG Loans Only)
// Note: This only calculates the amount. Actual payment processing happens after payroll is locked.
export const calculateLoanDeductions = (employeeId: string, payrollPeriodStart?: string, payrollPeriodEnd?: string): number => {
  const activeLoans = getActiveLoansByEmployee(employeeId);
  
  console.log(`💳 CALCULATING LOAN DEDUCTIONS FOR EMPLOYEE: ${employeeId}`);
  if (payrollPeriodStart && payrollPeriodEnd) {
    console.log(`   Payroll Period: ${payrollPeriodStart} to ${payrollPeriodEnd}`);
  }
  
  let totalLoanDeduction = 0;
  
  // Process each active loan (SSS and PAG-IBIG)
  activeLoans.forEach(loan => {
    // ✅ PARSE DATES PROPERLY (avoid timezone issues)
    const [startYear, startMonth, startDay] = loan.startDate.split('-').map(Number);
    const loanStartDate = new Date(startYear, startMonth - 1, startDay);
    
    // ✅ CALCULATE END DATE from start date + term months
    const loanEndDate = new Date(startYear, startMonth - 1, startDay);
    loanEndDate.setMonth(loanEndDate.getMonth() + loan.term);
    const endDateStr = `${loanEndDate.getFullYear()}-${String(loanEndDate.getMonth() + 1).padStart(2, '0')}-${String(loanEndDate.getDate()).padStart(2, '0')}`;
    
    console.log(`\n   📋 Loan #${loan.id}: ${loan.loanTypeName}`);
    console.log(`      Loan Period: ${loan.startDate} to ${endDateStr} (${loan.term} months)`);
    console.log(`      Payment Day: ${startDay}th of each month`);
    console.log(`      Monthly Amortization: ₱${loan.monthlyAmortization.toLocaleString()}`);
    console.log(`      Payments Made: ${loan.paymentsMade}/${loan.term}`);
    console.log(`      Remaining Balance: ₱${loan.remainingBalance.toLocaleString()}`);
    
    // ✅ CHECK 1: Check if maximum payments reached
    if (loan.paymentsMade >= loan.term) {
      console.log(`      ❌ All ${loan.term} payments completed - NO DEDUCTION`);
      return;
    }
    
    // ✅ CHECK 2: Check if loan still has balance
    if (loan.remainingBalance <= 0) {
      console.log(`      ❌ Balance fully paid - NO DEDUCTION`);
      return;
    }
    
    // ✅ CHECK 3: If payroll period is provided, check if payment date falls in this cutoff
    if (payrollPeriodStart && payrollPeriodEnd) {
      // Get the payment day (e.g., 12 from February 12, 2026)
      const paymentDay = startDay;
      
      // Parse cutoff dates properly
      const [cutoffStartYear, cutoffStartMonth, cutoffStartDay] = payrollPeriodStart.split('-').map(Number);
      const [cutoffEndYear, cutoffEndMonth, cutoffEndDay] = payrollPeriodEnd.split('-').map(Number);
      
      // Create the payment date for the current payroll month
      const paymentDateThisMonth = new Date(cutoffStartYear, cutoffStartMonth - 1, paymentDay);
      const paymentDateStr = `${paymentDateThisMonth.getFullYear()}-${String(paymentDateThisMonth.getMonth() + 1).padStart(2, '0')}-${String(paymentDateThisMonth.getDate()).padStart(2, '0')}`;
      
      console.log(`      🔍 Checking payment schedule:`);
      console.log(`         Payment Day: ${paymentDay}th of each month`);
      console.log(`         Payment Date This Month: ${paymentDateStr}`);
      console.log(`         Cutoff Period: ${payrollPeriodStart} to ${payrollPeriodEnd}`);
      
      // ✅ CHECK: Has the loan started yet?
      if (paymentDateStr < loan.startDate) {
        console.log(`      ❌ Loan not yet started (starts ${loan.startDate}) - NO DEDUCTION`);
        return;
      }
      
      // ✅ CHECK: Has the loan ended?
      if (paymentDateStr > endDateStr) {
        console.log(`      ❌ Loan already ended (ended ${endDateStr}) - NO DEDUCTION`);
        return;
      }
      
      // ✅ CHECK: Does payment day fall within current cutoff period?
      console.log(`         Cutoff Days: ${cutoffStartDay} to ${cutoffEndDay}`);
      console.log(`         Payment Day ${paymentDay} in range? ${paymentDay >= cutoffStartDay && paymentDay <= cutoffEndDay}`);
      
      if (paymentDay >= cutoffStartDay && paymentDay <= cutoffEndDay) {
        console.log(`      ✅ Payment day ${paymentDay} falls in cutoff ${cutoffStartDay}-${cutoffEndDay} - DEDUCT!`);
        totalLoanDeduction += loan.monthlyAmortization;
      } else {
        console.log(`      ❌ Payment day ${paymentDay} does NOT fall in cutoff ${cutoffStartDay}-${cutoffEndDay} - NO DEDUCTION`);
      }
    } else {
      // No payroll period provided, use old logic (for backward compatibility)
      const currentDate = getSystemDate().toISOString().split('T')[0];
      if (currentDate >= loan.startDate && currentDate <= endDateStr) {
        totalLoanDeduction += loan.monthlyAmortization;
        console.log(`      ✅ Deducting ₱${loan.monthlyAmortization.toLocaleString()}`);
      }
    }
  });
  
  console.log(`\n💰 TOTAL LOAN DEDUCTION: ₱${totalLoanDeduction.toFixed(2)}\n`);
  
  return parseFloat(totalLoanDeduction.toFixed(2));
};

// ✅ Process loan payments (increment paymentsMade counter) - called after payroll is LOCKED
export const processLoanPayments = (employeeId: string, payrollPeriodStart?: string, payrollPeriodEnd?: string): void => {
  const activeLoans = getActiveLoansByEmployee(employeeId);
  
  console.log(`💳 PROCESSING LOAN PAYMENTS FOR EMPLOYEE: ${employeeId}`);
  if (payrollPeriodStart && payrollPeriodEnd) {
    console.log(`   Payroll Period: ${payrollPeriodStart} to ${payrollPeriodEnd}`);
  }
  
  activeLoans.forEach(loan => {
    // ✅ PARSE DATES PROPERLY (avoid timezone issues)
    const [startYear, startMonth, startDay] = loan.startDate.split('-').map(Number);
    
    // ✅ CALCULATE END DATE from start date + term months
    const loanEndDate = new Date(startYear, startMonth - 1, startDay);
    loanEndDate.setMonth(loanEndDate.getMonth() + loan.term);
    const endDateStr = `${loanEndDate.getFullYear()}-${String(loanEndDate.getMonth() + 1).padStart(2, '0')}-${String(loanEndDate.getDate()).padStart(2, '0')}`;
    
    // ✅ CHECK 1: Check if maximum payments reached
    if (loan.paymentsMade >= loan.term) {
      console.log(`   ✅ Loan ${loan.id}: All payments completed`);
      return;
    }
    
    // ✅ CHECK 2: Check if balance is already zero
    if (loan.remainingBalance <= 0) {
      console.log(`   ✅ Loan ${loan.id}: Balance fully paid`);
      return;
    }
    
    // ✅ CHECK 3: If payroll period provided, check if payment day falls in cutoff
    if (payrollPeriodStart && payrollPeriodEnd) {
      const paymentDay = startDay;
      
      // Parse cutoff dates properly
      const [cutoffStartYear, cutoffStartMonth, cutoffStartDay] = payrollPeriodStart.split('-').map(Number);
      const [cutoffEndYear, cutoffEndMonth, cutoffEndDay] = payrollPeriodEnd.split('-').map(Number);
      
      // Create payment date for this month
      const paymentDateThisMonth = new Date(cutoffStartYear, cutoffStartMonth - 1, paymentDay);
      const paymentDateStr = `${paymentDateThisMonth.getFullYear()}-${String(paymentDateThisMonth.getMonth() + 1).padStart(2, '0')}-${String(paymentDateThisMonth.getDate()).padStart(2, '0')}`;
      
      // Check if loan has started and not ended
      if (paymentDateStr < loan.startDate) {
        console.log(`   ⏸️ Loan ${loan.id}: Not yet started`);
        return;
      }
      
      if (paymentDateStr > endDateStr) {
        console.log(`   ⏹️ Loan ${loan.id}: Already ended`);
        return;
      }
      
      // Check if payment day falls in cutoff
      if (paymentDay >= cutoffStartDay && paymentDay <= cutoffEndDay) {
        console.log(`   ✅ Processing payment for Loan ${loan.id} (${loan.loanTypeName})`);
        processMonthlyLoanDeduction(loan.id);
      } else {
        console.log(`   ⏭️ Loan ${loan.id}: Payment day ${paymentDay} not in cutoff ${cutoffStartDay}-${cutoffEndDay}`);
      }
    } else {
      // Backward compatibility - use old logic
      const currentDate = getSystemDate().toISOString().split('T')[0];
      if (currentDate >= loan.startDate && currentDate <= endDateStr) {
        console.log(`   ✅ Processing payment for Loan ${loan.id} (${loan.loanTypeName})`);
        processMonthlyLoanDeduction(loan.id);
      }
    }
  });
};

export const calculateGovernmentDeductions = (grossPay: number) => {
  // SSS Contribution (2024 rates)
  const sss = grossPay <= 4250 ? 180 : 
              grossPay <= 29750 ? Math.min(1350, grossPay * 0.045) : 
              1350;

  // PhilHealth (2024 rates - 5% of basic salary, capped)
  const philHealth = Math.min(5000, grossPay * 0.05);

  // Pag-IBIG (2024 rates)
  const pagIbig = grossPay <= 1500 ? grossPay * 0.01 :
                  grossPay <= 5000 ? grossPay * 0.02 :
                  100;

  // Withholding Tax (simplified 2024 rates)
  let tax = 0;
  const taxableIncome = grossPay - sss - philHealth - pagIbig;
  if (taxableIncome > 20833) {
    if (taxableIncome <= 33332) {
      tax = (taxableIncome - 20833) * 0.15;
    } else if (taxableIncome <= 66666) {
      tax = 1875 + (taxableIncome - 33332) * 0.20;
    } else if (taxableIncome <= 166666) {
      tax = 8541.80 + (taxableIncome - 66666) * 0.25;
    } else {
      tax = 33541.80 + (taxableIncome - 166666) * 0.30;
    }
  }

  return {
    sss: parseFloat(sss.toFixed(2)),
    philHealth: parseFloat(philHealth.toFixed(2)),
    pagIbig: parseFloat(pagIbig.toFixed(2)),
    tax: parseFloat(tax.toFixed(2)),
  };
};

export const generatePayroll = (
  employeeId: string,
  employeeName: string,
  department: string,
  period: string,
  periodStart: string, // ✅ NEW: Period start date (YYYY-MM-DD)
  periodEnd: string, // ✅ NEW: Period end date (YYYY-MM-DD)
  basicSalary: number,
  hourlyRate: number, // ✅ NEW: Hourly rate for late/undertime calculations
  overtimeHours: number,
  overtimeRate: number,
  allowances: number
): PayrollRecord => {
  const overtimePay = overtimeHours * overtimeRate;
  const grossPay = basicSalary + overtimePay + allowances;
  
  const deductions = calculateGovernmentDeductions(grossPay);
  
  // ✅ Calculate loan deductions using cutoff period dates
  const loanDeductions = calculateLoanDeductions(employeeId, periodStart, periodEnd);
  
  // ✅ Calculate late and undertime deductions (EXCLUDING additional shifts)
  const { lateDeductions, undertimeDeductions } = calculateLateAndUndertimeDeductions(
    employeeId,
    periodStart,
    periodEnd,
    hourlyRate,
    true  // ✅ EXCLUDE additional shifts from calculation
  );
  
  const totalDeductions = deductions.sss + deductions.philHealth + deductions.pagIbig + deductions.tax + loanDeductions + lateDeductions + undertimeDeductions;
  const netPay = grossPay - totalDeductions;

  return {
    id: `PAY${Date.now()}`,
    employeeId,
    employeeName,
    department,
    period,
    basicPay: basicSalary,
    overtimePay,
    allowances,
    grossPay,
    sss: deductions.sss,
    philHealth: deductions.philHealth,
    pagibig: deductions.pagIbig,
    tax: deductions.tax,
    loanDeductions: loanDeductions, // ✅ Loan deductions
    lateDeductions: lateDeductions, // ✅ Late deductions
    undertimeDeductions: undertimeDeductions, // ✅ Undertime deductions
    otherDeductions: 0,
    totalDeductions,
    netPay,
    status: 'pending',
    paymentDate: new Date().toISOString().split('T')[0],
    createdDate: new Date().toISOString().split('T')[0],
    released: false,
    payDate: '',
    overtime: overtimePay,
  };
};

// ==================== INITIALIZE SAMPLE DATA ====================

export const initializePayrollData = () => {
  // ✅ NO SAMPLE SALARY CONFIGS - Accounting/HR must create salary configs for each employee
  // This ensures only actual data is displayed in the system
  
  // Initialize empty storage if not exists
  const storedConfigs = localStorage.getItem('salaryConfigs');
  if (!storedConfigs) {
    localStorage.setItem('salaryConfigs', JSON.stringify([]));
  }

  // No sample payroll records - payroll is generated by Accounting department
  const storedPayrolls = localStorage.getItem('payrolls');
  if (!storedPayrolls) {
    localStorage.setItem('payrolls', JSON.stringify([]));
  }
};