/**
 * 💰 PAYROLL CONFIGURATION STORAGE
 * Centralized configuration for payroll calculations and work schedules
 * Used by HR to configure company-wide payroll settings
 */

export interface PayrollConfig {
  // ⏰ WORKING HOURS CONFIGURATION
  standardWorkingHoursPerDay: number;        // e.g., 8 hours
  standardWorkingDaysPerMonth: number;       // e.g., 26 days (Philippine standard)
  
  // 📅 SHIFT DEFINITIONS
  shifts: {
    dayShift: {
      name: string;
      startTime: string;  // e.g., "08:00"
      endTime: string;    // e.g., "17:00"
      nightDiffStartTime: string | null;  // If day shift has partial night diff
    };
    nightShift: {
      name: string;
      startTime: string;  // e.g., "22:00"
      endTime: string;    // e.g., "06:00"
      nightDiffStartTime: string;  // e.g., "22:00"
      nightDiffEndTime: string;    // e.g., "06:00"
    };
  };
  
  // ☕ BREAK TIME CONFIGURATION
  breakTime: {
    duration: number;         // in minutes, e.g., 60 (1 hour)
    frequency: number;        // how many breaks per day, e.g., 1
    isPaid: boolean;          // is break time paid or unpaid
    deductFromWorkHours: boolean;  // deduct break time from total hours worked
    appliesTo: 'day-shift' | 'night-shift' | 'both-shifts';  // ✅ NEW: which shift gets break time
  };
  
  // 🌙 NIGHT DIFFERENTIAL
  nightDifferential: {
    enabled: boolean;
    startTime: string;        // e.g., "22:00" (10:00 PM)
    endTime: string;          // e.g., "06:00" (6:00 AM)
    multiplier: number;       // e.g., 0.10 (10% additional)
  };
  
  // 📊 COMPUTATION SETTINGS
  computation: {
    roundingMethod: 'round' | 'floor' | 'ceil';  // How to round final amounts
    decimalPlaces: number;    // e.g., 2 decimal places
    dailyRateFormula: 'monthly/26' | 'monthly/22' | 'monthly/working-days';
    hourlyRateFormula: 'daily/8' | 'daily/working-hours';
  };
  
  // 🔄 LAST UPDATED
  lastUpdatedBy: string;
  lastUpdatedDate: string;
}

const DEFAULT_PAYROLL_CONFIG: PayrollConfig = {
  standardWorkingHoursPerDay: 8,
  standardWorkingDaysPerMonth: 26,
  
  shifts: {
    dayShift: {
      name: "Day Shift",
      startTime: "06:00",      // ✅ 6:00 AM (Fast Services Corp)
      endTime: "16:00",        // ✅ 4:00 PM (10 hours total)
      nightDiffStartTime: null,
    },
    nightShift: {
      name: "Night Shift",
      startTime: "22:00",      // ✅ 10:00 PM
      endTime: "06:00",        // ✅ 6:00 AM (8 hours total)
      nightDiffStartTime: "22:00",
      nightDiffEndTime: "06:00",
    },
  },
  
  breakTime: {
    duration: 120,           // ✅ 2 hours break (for day shift)
    frequency: 1,            // ✅ 1 break per day
    isPaid: false,           // ✅ Unpaid break
    deductFromWorkHours: true,  // ✅ Deduct from work hours
    appliesTo: 'day-shift',  // ✅ DAY SHIFT ONLY
  },
  
  nightDifferential: {
    enabled: true,
    startTime: "22:00",     // 10:00 PM
    endTime: "06:00",       // 6:00 AM
    multiplier: 0.10,       // 10% additional pay
  },
  
  computation: {
    roundingMethod: 'round',
    decimalPlaces: 2,
    dailyRateFormula: 'monthly/26',
    hourlyRateFormula: 'daily/8',
  },
  
  lastUpdatedBy: 'System',
  lastUpdatedDate: new Date().toISOString(),
};

const STORAGE_KEY = 'payroll_config';

/**
 * ✅ GET PAYROLL CONFIGURATION
 */
export function getPayrollConfig(): PayrollConfig {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    // Initialize with defaults if not exists
    savePayrollConfig(DEFAULT_PAYROLL_CONFIG);
    return DEFAULT_PAYROLL_CONFIG;
  }
  
  try {
    const config = JSON.parse(stored);
    
    // ✅ DEEP MERGE: Merge nested objects to ensure backward compatibility
    const merged: PayrollConfig = {
      ...DEFAULT_PAYROLL_CONFIG,
      ...config,
      // Merge nested objects individually
      shifts: {
        dayShift: {
          ...DEFAULT_PAYROLL_CONFIG.shifts.dayShift,
          ...(config.shifts?.dayShift || {})
        },
        nightShift: {
          ...DEFAULT_PAYROLL_CONFIG.shifts.nightShift,
          ...(config.shifts?.nightShift || {})
        }
      },
      breakTime: {
        ...DEFAULT_PAYROLL_CONFIG.breakTime,
        ...(config.breakTime || {})
      },
      nightDifferential: {
        ...DEFAULT_PAYROLL_CONFIG.nightDifferential,
        ...(config.nightDifferential || {})
      },
      computation: {
        ...DEFAULT_PAYROLL_CONFIG.computation,
        ...(config.computation || {})
      }
    };
    
    return merged;
  } catch (error) {
    console.error('❌ Error parsing payroll config:', error);
    return DEFAULT_PAYROLL_CONFIG;
  }
}

/**
 * 💾 SAVE PAYROLL CONFIGURATION
 */
export function savePayrollConfig(config: PayrollConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    console.log('✅ Payroll config saved:', config);
  } catch (error) {
    console.error('❌ Error saving payroll config:', error);
    throw error;
  }
}

/**
 * 🔄 UPDATE PAYROLL CONFIGURATION
 */
export function updatePayrollConfig(
  updates: Partial<PayrollConfig>,
  updatedBy: string
): PayrollConfig {
  const current = getPayrollConfig();
  const updated: PayrollConfig = {
    ...current,
    ...updates,
    lastUpdatedBy: updatedBy,
    lastUpdatedDate: new Date().toISOString(),
  };
  
  savePayrollConfig(updated);
  return updated;
}

/**
 * 🔢 CALCULATE DAILY RATE FROM MONTHLY SALARY
 */
export function calculateDailyRate(monthlySalary: number): number {
  const config = getPayrollConfig();
  const workingDays = config.standardWorkingDaysPerMonth;
  
  switch (config.computation.dailyRateFormula) {
    case 'monthly/26':
      return monthlySalary / 26;
    case 'monthly/22':
      return monthlySalary / 22;
    case 'monthly/working-days':
      return monthlySalary / workingDays;
    default:
      return monthlySalary / 26;
  }
}

/**
 * 🔢 CALCULATE HOURLY RATE FROM DAILY RATE
 */
export function calculateHourlyRate(dailyRate: number): number {
  const config = getPayrollConfig();
  const workingHours = config.standardWorkingHoursPerDay;
  
  switch (config.computation.hourlyRateFormula) {
    case 'daily/8':
      return dailyRate / 8;
    case 'daily/working-hours':
      return dailyRate / workingHours;
    default:
      return dailyRate / 8;
  }
}

/**
 * 🔢 CALCULATE BOTH RATES FROM MONTHLY SALARY
 */
export function calculateRatesFromMonthlySalary(monthlySalary: number): {
  dailyRate: number;
  hourlyRate: number;
} {
  const dailyRate = calculateDailyRate(monthlySalary);
  const hourlyRate = calculateHourlyRate(dailyRate);
  
  return {
    dailyRate: parseFloat(dailyRate.toFixed(2)),
    hourlyRate: parseFloat(hourlyRate.toFixed(2)),
  };
}

/**
 * 🌙 CHECK IF TIME IS WITHIN NIGHT DIFFERENTIAL HOURS
 */
export function isNightDifferentialTime(time: string): boolean {
  const config = getPayrollConfig();
  if (!config.nightDifferential.enabled) {
    return false;
  }
  
  const [hours, minutes] = time.split(':').map(Number);
  const timeInMinutes = hours * 60 + minutes;
  
  const [startHours, startMinutes] = config.nightDifferential.startTime.split(':').map(Number);
  const startInMinutes = startHours * 60 + startMinutes;
  
  const [endHours, endMinutes] = config.nightDifferential.endTime.split(':').map(Number);
  const endInMinutes = endHours * 60 + endMinutes;
  
  // Handle overnight shifts (e.g., 22:00 to 06:00)
  if (startInMinutes > endInMinutes) {
    return timeInMinutes >= startInMinutes || timeInMinutes <= endInMinutes;
  }
  
  return timeInMinutes >= startInMinutes && timeInMinutes <= endInMinutes;
}

/**
 * 🔄 RESET TO DEFAULT CONFIGURATION
 */
export function resetPayrollConfigToDefaults(): PayrollConfig {
  savePayrollConfig(DEFAULT_PAYROLL_CONFIG);
  return DEFAULT_PAYROLL_CONFIG;
}

/**
 * ⏰ CALCULATE ACTUAL WORKING HOURS (after deducting break time)
 * @param totalHours - Total hours from Clock In to Clock Out
 * @param shift - Shift type (e.g., "Day Shift (6AM-4PM)" or "Night Shift (10PM-6AM)")
 * @returns Actual working hours after break deduction
 */
export function calculateActualWorkingHours(totalHours: number, shift: string): number {
  const config = getPayrollConfig();
  
  console.log('🔍 === BREAK TIME CALCULATION DEBUG ===');
  console.log('   📊 Input Total Hours:', totalHours);
  console.log('   🏢 Shift:', shift);
  console.log('   ⚙️ Config appliesTo:', config.breakTime.appliesTo);
  console.log('   ⏱️ Break Duration:', config.breakTime.duration, 'minutes');
  console.log('   🔢 Break Frequency:', config.breakTime.frequency);
  console.log('   💰 Is Paid:', config.breakTime.isPaid);
  console.log('   ➖ Deduct From Work Hours:', config.breakTime.deductFromWorkHours);
  
  // Determine if shift is Day or Night based on shift string
  const isDayShift = shift.toLowerCase().includes('day');
  const isNightShift = shift.toLowerCase().includes('night');
  
  console.log('   🌞 Is Day Shift?', isDayShift);
  console.log('   🌙 Is Night Shift?', isNightShift);
  
  // ⚠️ CRITICAL POLICY: Never deduct break from Night Shift (Fast Services Corp policy)
  // This is a HARD RULE that overrides any configuration
  if (isNightShift) {
    console.log('   🌙 NIGHT SHIFT DETECTED: No break deduction per company policy');
    console.log('   ✅ FINAL HOURS (no break deduction):', totalHours);
    console.log('🔍 === END DEBUG ===\n');
    return totalHours;
  }
  
  // Check if break time should be deducted for this shift
  let shouldDeductBreak = false;
  
  if (config.breakTime.appliesTo === 'day-shift' && isDayShift) {
    shouldDeductBreak = true;
    console.log('   ✅ MATCHED: Break applies to Day Shift, and this IS Day Shift');
  } else if (config.breakTime.appliesTo === 'night-shift' && isNightShift) {
    // This should never happen due to the hard rule above, but keep for safety
    shouldDeductBreak = false;
    console.log('   ⚠️ Config says apply to Night Shift, but company policy overrides: NO BREAK');
  } else if (config.breakTime.appliesTo === 'both-shifts') {
    // Only apply to Day Shift even if config says both
    shouldDeductBreak = isDayShift;
    console.log('   ⚙️ Config says both shifts, but only applying to Day Shift per policy');
  } else {
    console.log('   ❌ NO MATCH: Break does not apply to this shift');
  }
  
  console.log('   🎯 Should Deduct Break?', shouldDeductBreak);
  
  // If break should be deducted and it's configured to deduct from work hours
  if (shouldDeductBreak && config.breakTime.deductFromWorkHours && !config.breakTime.isPaid) {
    const breakHours = (config.breakTime.duration * config.breakTime.frequency) / 60;
    const actualHours = Math.max(0, totalHours - breakHours);
    
    console.log('   ⏰ Total Break Time (hours):', breakHours);
    console.log('   🧮 Calculation:', totalHours, '-', breakHours, '=', actualHours);
    console.log('   ✅ FINAL HOURS (after break):', actualHours);
    console.log('🔍 === END DEBUG ===\n');
    
    return actualHours; // Ensure non-negative
  }
  
  console.log('   ⚠️ No deduction applied. Returning original hours:', totalHours);
  console.log('🔍 === END DEBUG ===\n');
  
  return totalHours;
}