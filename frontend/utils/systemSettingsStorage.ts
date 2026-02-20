/**
 * SYSTEM SETTINGS STORAGE
 * Centralized storage for all system-wide configuration settings
 */

export interface SystemSettings {
  // Biometric Integration
  biometric: {
    ipAddress: string;
    port: string;
    connected: boolean;
    lastSync: string;
  };

  // Database Backup
  backup: {
    autoBackup: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    lastBackup: string;
    retentionDays: number;
  };

  // System Date Control (Test Mode)
  systemDate: {
    testModeEnabled: boolean;
    testDate: string;
  };

  // Payroll Computation Rules
  payroll: {
    nightShiftDifferential: number; // percentage (default: 10)
    overtimeMultipliers: {
      regular: number; // default: 1.25
      restDay: number; // default: 1.3
      regularHoliday: number; // default: 2.0
      specialHoliday: number; // default: 1.3
      nightShift: number; // default: 0.10 (10% additional only)
    };
    thirteenthMonthMethod: 'basic_divided_12' | 'total_basic_earned';
  };

  // Attendance & Leave Rules
  attendance: {
    gracePeriodMinutes: number; // default: 10
    annualLeaveCredits: {
      regular: number; // default: 15
    };
    maxConsecutiveLeaveDays: number; // default: 5
    leaveCarryOver: boolean; // default: false
  };

  // Session & Security
  security: {
    autoLogoutMinutes: number; // default: 30
    allowConcurrentLogin: boolean; // default: false
    auditLogRetentionDays: number; // default: 90
    passwordExpiryDays: number; // default: 0 (disabled)
  };

  // System Maintenance
  maintenance: {
    lastCacheCleared: string;
    lastArchive: string;
    storageSize: number; // in MB
  };
}

const STORAGE_KEY = 'payroll_system_settings';

// Default settings
const DEFAULT_SETTINGS: SystemSettings = {
  biometric: {
    ipAddress: '192.168.1.100',
    port: '4370',
    connected: true,
    lastSync: new Date().toISOString(),
  },
  backup: {
    autoBackup: true,
    frequency: 'daily',
    lastBackup: new Date().toISOString(),
    retentionDays: 30,
  },
  systemDate: {
    testModeEnabled: false,
    testDate: new Date().toISOString().split('T')[0],
  },
  payroll: {
    nightShiftDifferential: 10,
    overtimeMultipliers: {
      regular: 1.25,
      restDay: 1.3,
      regularHoliday: 2.0,
      specialHoliday: 1.3,
      nightShift: 0.10,
    },
    thirteenthMonthMethod: 'basic_divided_12',
  },
  attendance: {
    gracePeriodMinutes: 10,
    annualLeaveCredits: {
      regular: 15,
    },
    maxConsecutiveLeaveDays: 5,
    leaveCarryOver: false,
  },
  security: {
    autoLogoutMinutes: 30,
    allowConcurrentLogin: false,
    auditLogRetentionDays: 90,
    passwordExpiryDays: 0,
  },
  maintenance: {
    lastCacheCleared: new Date().toISOString(),
    lastArchive: new Date().toISOString(),
    storageSize: 0,
  },
};

// Get system settings
export const getSystemSettings = (): SystemSettings => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Deep merge with defaults to ensure all nested fields exist
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        payroll: {
          ...DEFAULT_SETTINGS.payroll,
          ...parsed.payroll,
          overtimeMultipliers: {
            ...DEFAULT_SETTINGS.payroll.overtimeMultipliers,
            ...parsed.payroll?.overtimeMultipliers
          }
        },
        attendance: {
          ...DEFAULT_SETTINGS.attendance,
          ...parsed.attendance,
          annualLeaveCredits: {
            ...DEFAULT_SETTINGS.attendance.annualLeaveCredits,
            ...parsed.attendance?.annualLeaveCredits
          }
        }
      };
    }
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('❌ Failed to load system settings:', error);
    return DEFAULT_SETTINGS;
  }
};

// Save system settings
export const saveSystemSettings = (settings: SystemSettings): boolean => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    console.log('✅ System settings saved successfully');
    return true;
  } catch (error) {
    console.error('❌ Failed to save system settings:', error);
    return false;
  }
};

// Update specific section
export const updateSystemSettings = <K extends keyof SystemSettings>(
  section: K,
  data: Partial<SystemSettings[K]>
): boolean => {
  try {
    const settings = getSystemSettings();
    settings[section] = { ...settings[section], ...data } as SystemSettings[K];
    return saveSystemSettings(settings);
  } catch (error) {
    console.error(`❌ Failed to update ${section} settings:`, error);
    return false;
  }
};

// Reset to defaults
export const resetSystemSettings = (): boolean => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
    console.log('✅ System settings reset to defaults');
    return true;
  } catch (error) {
    console.error('❌ Failed to reset system settings:', error);
    return false;
  }
};

// Calculate localStorage size
export const calculateStorageSize = (): number => {
  let total = 0;
  for (let key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      total += localStorage[key].length + key.length;
    }
  }
  return total / (1024 * 1024); // Convert to MB
};

// Clear system cache
export const clearSystemCache = (): boolean => {
  try {
    // Clear only cache-related items, preserve user data
    const keysToKeep = [
      // ✅ USER DATA (CRITICAL - NEVER DELETE)
      'system_users',
      'fast_services_current_user',
      'SYSTEM_FULLY_INITIALIZED',
      'USER_UPGRADED_TO_277',
      'EMPLOYEE_INFO_COMPLETED',
      
      // ✅ PAYROLL DATA
      'payroll_users',
      'payroll_attendance',
      'payroll_records',
      'payroll_loans',
      'payroll_departments',
      'payroll_branches',
      'payroll_positions',
      'payroll_system_settings',
      'payroll_audit_logs',
      
      // ✅ ORGANIZATION DATA
      'organization_departments',
      'organization_branches',
      'organization_positions',
      
      // ✅ ATTENDANCE & SCHEDULING
      'schedules',
      'attendance_records',
      'day_off_configurations',
      
      // ✅ REQUESTS & LEAVES
      'requests',
      'leaves',
      'leave_requests',
      
      // ✅ SETTINGS
      'systemSettings',
      'payroll_system_settings',
      'overtime_types',
      
      // ✅ HOLIDAYS
      'philippine_holidays',
      
      // ✅ THEME & UI
      'theme',
    ];

    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && !keysToKeep.includes(key)) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach(key => localStorage.removeItem(key));

    // Update maintenance timestamp
    updateSystemSettings('maintenance', {
      lastCacheCleared: new Date().toISOString(),
    });

    console.log(`✅ Cleared ${keysToRemove.length} cache items`);
    console.log(`🔒 Protected ${keysToKeep.length} critical data keys`);
    if (keysToRemove.length > 0) {
      console.log('🗑️ Removed keys:', keysToRemove);
    }
    return true;
  } catch (error) {
    console.error('❌ Failed to clear cache:', error);
    return false;
  }
};

// Initialize settings on first load
export const initializeSystemSettings = (): void => {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (!existing) {
    saveSystemSettings(DEFAULT_SETTINGS);
    console.log('✅ System settings initialized with defaults');
  } else {
    // Ensure all fields exist (in case new fields were added)
    const current = getSystemSettings();
    const hasAllOTFields = 
      current.payroll.overtimeMultipliers.regularHoliday !== undefined &&
      current.payroll.overtimeMultipliers.specialHoliday !== undefined;
    
    if (!hasAllOTFields) {
      console.log('⚠️ Missing overtime fields, updating...');
      saveSystemSettings(current); // This will trigger deep merge
    }
  }
};
