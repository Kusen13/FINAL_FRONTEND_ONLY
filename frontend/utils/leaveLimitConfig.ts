// Leave Limit Configuration Storage & Management
// Handles daily leave limits, per-shift limits, and minimum staffing thresholds

import { getAllUsers } from './userStorage';

// ==================== INTERFACES ====================

export interface DepartmentLimitConfig {
  percentage: number; // Custom percentage for this department (overrides global)
  fixedNumber?: number; // Alternative: fixed number instead of percentage
}

export interface LeaveLimitConfig {
  enabled: boolean; // Master toggle
  
  // Global Settings
  globalPercentage: number; // Default: 10%
  globalFixedNumber?: number; // Alternative: fixed number
  useDepartmentCustom: boolean; // Allow per-department overrides
  
  // Per-Department Custom Limits
  departmentLimits: {
    [departmentName: string]: DepartmentLimitConfig;
  };
  
  // Per-Shift Limits
  perShiftEnabled: boolean;
  dayShiftPercentage: number; // Default: 50% of department limit
  nightShiftPercentage: number; // Default: 50% of department limit
  
  // Minimum Staffing Threshold (for Emergency Leave warnings)
  minimumStaffingThreshold: number; // Default: 80%
  enableStaffingWarning: boolean;
  
  // FCFS Settings
  fcfsEnabled: boolean; // First Come First Serve for Vacation Leave
  
  // Override Permission
  allowHROverride: boolean; // Allow HR to override limits
  
  // Metadata
  lastUpdated: string;
  updatedBy: string;
}

const STORAGE_KEY = 'payroll_leave_limit_config';

// ==================== DEFAULT CONFIGURATION ====================

export const getDefaultLeaveLimitConfig = (): LeaveLimitConfig => ({
  enabled: true,
  globalPercentage: 10, // Industry standard
  useDepartmentCustom: false,
  departmentLimits: {},
  perShiftEnabled: true,
  dayShiftPercentage: 50, // 50% of department limit
  nightShiftPercentage: 50, // 50% of department limit
  minimumStaffingThreshold: 80, // 80% minimum staffing
  enableStaffingWarning: true,
  fcfsEnabled: true,
  allowHROverride: true,
  lastUpdated: new Date().toISOString(),
  updatedBy: 'System',
});

// ==================== STORAGE FUNCTIONS ====================

/**
 * Get Leave Limit Configuration
 */
export function getLeaveLimitConfig(): LeaveLimitConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const config = JSON.parse(saved);
      // Ensure all fields exist (for backward compatibility)
      return { ...getDefaultLeaveLimitConfig(), ...config };
    }
  } catch (error) {
    console.error('❌ Error loading leave limit config:', error);
  }
  return getDefaultLeaveLimitConfig();
}

/**
 * Save Leave Limit Configuration
 * @returns {boolean} true if save was successful, false otherwise
 */
export function saveLeaveLimitConfig(config: LeaveLimitConfig): boolean {
  try {
    config.lastUpdated = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    console.log('✅ Leave limit config saved:', config);
    return true; // ✅ Return success
  } catch (error) {
    console.error('❌ Error saving leave limit config:', error);
    return false; // ❌ Return failure
  }
}

/**
 * Initialize Leave Limit Configuration (one-time setup)
 */
export function initializeLeaveLimitConfig(): void {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (!existing) {
    const defaultConfig = getDefaultLeaveLimitConfig();
    saveLeaveLimitConfig(defaultConfig);
    console.log('🔧 Leave limit config initialized with defaults');
  } else {
    console.log('✅ Leave limit config already exists');
  }
}

// ==================== CALCULATION FUNCTIONS ====================

/**
 * Get Daily Leave Limit for a Department
 * Returns the maximum number of employees allowed on leave per day
 */
export function getDepartmentDailyLimit(department: string): number {
  const config = getLeaveLimitConfig();
  
  if (!config.enabled) {
    return Infinity; // No limit when disabled
  }
  
  // Get all active employees in department
  const allUsers = getAllUsers();
  const deptEmployees = allUsers.filter(
    u => u.department === department && u.status === 'active'
  );
  const totalEmployees = deptEmployees.length;
  
  if (totalEmployees === 0) {
    return 0;
  }
  
  // Check if department has custom limit
  if (config.useDepartmentCustom && config.departmentLimits[department]) {
    const deptConfig = config.departmentLimits[department];
    
    if (deptConfig.fixedNumber !== undefined) {
      return deptConfig.fixedNumber;
    }
    
    if (deptConfig.percentage) {
      const calculatedLimit = Math.floor((totalEmployees * deptConfig.percentage) / 100);
      // ✅ NEW RULE: Minimum daily limit is 2 for departments with < 20 employees
      return totalEmployees < 20 ? Math.max(2, calculatedLimit) : calculatedLimit;
    }
  }
  
  // Use global limit
  if (config.globalFixedNumber !== undefined) {
    return config.globalFixedNumber;
  }
  
  const calculatedLimit = Math.floor((totalEmployees * config.globalPercentage) / 100);
  // ✅ NEW RULE: Minimum daily limit is 2 for departments with < 20 employees
  return totalEmployees < 20 ? Math.max(2, calculatedLimit) : calculatedLimit;
}

/**
 * Get Per-Shift Leave Limit for a Department
 * Returns max employees per shift (Day/Night)
 */
export function getDepartmentShiftLimit(
  department: string,
  shift: 'Day' | 'Night'
): number {
  const config = getLeaveLimitConfig();
  
  if (!config.enabled || !config.perShiftEnabled) {
    return Infinity; // No shift limit
  }
  
  const dailyLimit = getDepartmentDailyLimit(department);
  const shiftPercentage =
    shift === 'Day' ? config.dayShiftPercentage : config.nightShiftPercentage;
  
  return Math.floor((dailyLimit * shiftPercentage) / 100);
}

/**
 * Get All Departments with Calculated Limits
 * Used for Admin preview table
 */
export function getAllDepartmentLimits(): Array<{
  department: string;
  totalEmployees: number;
  dailyLimit: number;
  dayShiftLimit: number;
  nightShiftLimit: number;
}> {
  const allUsers = getAllUsers();
  const departments = [...new Set(allUsers.map(u => u.department))].filter(Boolean);
  
  return departments.map(dept => {
    const deptEmployees = allUsers.filter(
      u => u.department === dept && u.status === 'active'
    );
    
    return {
      department: dept,
      totalEmployees: deptEmployees.length,
      dailyLimit: getDepartmentDailyLimit(dept),
      dayShiftLimit: getDepartmentShiftLimit(dept, 'Day'),
      nightShiftLimit: getDepartmentShiftLimit(dept, 'Night'),
    };
  });
}

/**
 * Check if configuration is valid
 */
export function validateLeaveLimitConfig(config: LeaveLimitConfig): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (config.globalPercentage < 1 || config.globalPercentage > 50) {
    errors.push('Global percentage must be between 1% and 50%');
  }
  
  if (config.dayShiftPercentage + config.nightShiftPercentage !== 100) {
    errors.push('Day Shift % + Night Shift % must equal 100%');
  }
  
  if (config.minimumStaffingThreshold < 50 || config.minimumStaffingThreshold > 100) {
    errors.push('Minimum staffing threshold must be between 50% and 100%');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}
