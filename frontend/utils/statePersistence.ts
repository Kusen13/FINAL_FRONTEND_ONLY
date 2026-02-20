/**
 * STATE PERSISTENCE UTILITY
 * 
 * This utility manages the complete state persistence system for the Payroll application.
 * All data is automatically saved to localStorage, but this provides:
 * - Manual backup/export functionality
 * - State restoration from backup
 * - State verification and health checks
 * - Data statistics and insights
 */

// 📦 ALL LOCALSTORAGE KEYS USED IN THE SYSTEM
export const STORAGE_KEYS = {
  // Authentication & User
  currentUser: 'currentUser',
  selectedRole: 'selectedRole',
  system_users: 'system_users',
  
  // Theme
  theme: 'theme',
  
  // Requests & Workflows
  requests: 'requests',
  tickets: 'tickets',
  paymentPlanRequests: 'paymentPlanRequests',
  
  // Payroll System
  payroll_configurations: 'payroll_configurations',
  payroll_leave_types: 'payroll_leave_types',
  payroll_overtime_rates: 'payroll_overtime_rates',
  payroll_holidays: 'payroll_holidays',
  payroll_configs: 'payroll_configs',
  payroll_runs: 'payroll_runs',
  payroll_deduction_suspensions: 'payroll_deduction_suspensions',
  payment_plans: 'payment_plans',
  payment_history: 'payment_history',
  
  // SSS & Government Benefits
  sss_config: 'sss_config',
  sss_maternity_benefits: 'sss_maternity_benefits',
  
  // Organization Structure
  departments: 'departments',
  branches: 'branches',
  positions: 'positions',
  
  // Attendance & Scheduling
  attendance: 'attendance',
  schedules: 'schedules',
  
  // Documents
  employeeDocuments: 'employeeDocuments',
  
  // Audit & Logs
  auditLogs: 'auditLogs',
  
  // Testing & Simulation
  systemDate: 'systemDate',
  
  // Configuration
  dayOffConfigs: 'dayOffConfigs',
} as const;

export interface StateSnapshot {
  timestamp: string;
  version: string;
  data: Record<string, any>;
  metadata: {
    totalKeys: number;
    totalSize: number; // in bytes
    keysWithData: string[];
    emptyKeys: string[];
  };
}

export interface StateStatistics {
  totalItems: number;
  totalSize: number;
  storageUsed: string;
  lastBackup: string | null;
  categories: {
    name: string;
    keys: string[];
    itemCount: number;
    size: number;
  }[];
}

/**
 * Gets the current state of all localStorage data
 */
export function getCurrentState(): StateSnapshot {
  const data: Record<string, any> = {};
  const keysWithData: string[] = [];
  const emptyKeys: string[] = [];
  let totalSize = 0;

  // Read all known storage keys
  Object.values(STORAGE_KEYS).forEach((key) => {
    const value = localStorage.getItem(key);
    if (value) {
      try {
        data[key] = JSON.parse(value);
        keysWithData.push(key);
        totalSize += value.length;
      } catch (e) {
        // If not JSON, store as string
        data[key] = value;
        keysWithData.push(key);
        totalSize += value.length;
      }
    } else {
      emptyKeys.push(key);
    }
  });

  return {
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    data,
    metadata: {
      totalKeys: Object.keys(STORAGE_KEYS).length,
      totalSize,
      keysWithData,
      emptyKeys,
    },
  };
}

/**
 * Exports the current state as a downloadable JSON file
 */
export function exportStateToFile(): void {
  const snapshot = getCurrentState();
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `payroll-state-backup-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  // Save last backup timestamp
  localStorage.setItem('lastBackupTimestamp', new Date().toISOString());
}

/**
 * Imports state from a snapshot
 */
export function importStateFromSnapshot(snapshot: StateSnapshot): boolean {
  try {
    // Verify snapshot structure
    if (!snapshot.data || !snapshot.timestamp) {
      throw new Error('Invalid snapshot format');
    }

    // Restore all data
    Object.entries(snapshot.data).forEach(([key, value]) => {
      localStorage.setItem(key, JSON.stringify(value));
    });

    console.log('✅ State restored successfully from snapshot:', snapshot.timestamp);
    return true;
  } catch (error) {
    console.error('❌ Failed to restore state:', error);
    return false;
  }
}

/**
 * Imports state from a file upload
 */
export function importStateFromFile(file: File): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const snapshot = JSON.parse(content) as StateSnapshot;
        const success = importStateFromSnapshot(snapshot);
        resolve(success);
      } catch (error) {
        console.error('Failed to parse backup file:', error);
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsText(file);
  });
}

/**
 * Gets statistics about the current state
 */
export function getStateStatistics(): StateStatistics {
  const snapshot = getCurrentState();
  
  // Calculate storage usage
  const storageUsedBytes = snapshot.metadata.totalSize;
  const storageUsedKB = (storageUsedBytes / 1024).toFixed(2);
  const storageUsedMB = (storageUsedBytes / (1024 * 1024)).toFixed(2);
  const storageUsed = storageUsedBytes > 1024 * 1024 
    ? `${storageUsedMB} MB`
    : `${storageUsedKB} KB`;

  // Get last backup timestamp
  const lastBackup = localStorage.getItem('lastBackupTimestamp');

  // Count items per category
  const categories = [
    {
      name: 'Users & Authentication',
      keys: ['currentUser', 'selectedRole', 'system_users'],
    },
    {
      name: 'Requests & Workflows',
      keys: ['requests', 'tickets', 'paymentPlanRequests'],
    },
    {
      name: 'Payroll System',
      keys: [
        'payroll_configurations',
        'payroll_leave_types',
        'payroll_overtime_rates',
        'payroll_holidays',
        'payroll_configs',
        'payroll_runs',
        'payroll_deduction_suspensions',
        'payment_plans',
        'payment_history',
      ],
    },
    {
      name: 'SSS & Benefits',
      keys: ['sss_config', 'sss_maternity_benefits'],
    },
    {
      name: 'Organization',
      keys: ['departments', 'branches', 'positions'],
    },
    {
      name: 'Attendance & Scheduling',
      keys: ['attendance', 'schedules'],
    },
    {
      name: 'Documents & Audit',
      keys: ['employeeDocuments', 'auditLogs'],
    },
    {
      name: 'Configuration & Testing',
      keys: ['dayOffConfigs', 'systemDate', 'theme'],
    },
  ];

  const categoriesWithData = categories.map((category) => {
    let itemCount = 0;
    let size = 0;

    category.keys.forEach((key) => {
      const value = localStorage.getItem(key);
      if (value) {
        try {
          const parsed = JSON.parse(value);
          if (Array.isArray(parsed)) {
            itemCount += parsed.length;
          } else if (typeof parsed === 'object') {
            itemCount += Object.keys(parsed).length;
          } else {
            itemCount += 1;
          }
        } catch (e) {
          itemCount += 1;
        }
        size += value.length;
      }
    });

    return {
      ...category,
      itemCount,
      size,
    };
  });

  return {
    totalItems: categoriesWithData.reduce((sum, cat) => sum + cat.itemCount, 0),
    totalSize: storageUsedBytes,
    storageUsed,
    lastBackup,
    categories: categoriesWithData,
  };
}

/**
 * Verifies the health of the current state
 */
export function verifyStateHealth(): {
  isHealthy: boolean;
  issues: string[];
  warnings: string[];
} {
  const issues: string[] = [];
  const warnings: string[] = [];

  // Check if critical data exists
  const criticalKeys = ['system_users', 'departments'];
  criticalKeys.forEach((key) => {
    const value = localStorage.getItem(key);
    if (!value) {
      issues.push(`Missing critical data: ${key}`);
    }
  });

  // Check for data corruption
  Object.values(STORAGE_KEYS).forEach((key) => {
    const value = localStorage.getItem(key);
    if (value) {
      try {
        JSON.parse(value);
      } catch (e) {
        issues.push(`Corrupted data in key: ${key}`);
      }
    }
  });

  // Check storage size
  const stats = getStateStatistics();
  if (stats.totalSize > 5 * 1024 * 1024) {
    // 5MB warning
    warnings.push('Storage usage is high (>5MB). Consider cleaning old data.');
  }

  // Check if backup is old
  const lastBackup = localStorage.getItem('lastBackupTimestamp');
  if (lastBackup) {
    const daysSinceBackup = (Date.now() - new Date(lastBackup).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceBackup > 7) {
      warnings.push(`Last backup was ${Math.floor(daysSinceBackup)} days ago`);
    }
  } else {
    warnings.push('No backup has been created yet');
  }

  return {
    isHealthy: issues.length === 0,
    issues,
    warnings,
  };
}

/**
 * Clears all application data (DANGEROUS - use with caution)
 */
export function clearAllData(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    localStorage.removeItem(key);
  });
  localStorage.removeItem('lastBackupTimestamp');
  console.log('🗑️ All application data cleared');
}

/**
 * Creates an automatic backup on important actions
 */
export function createAutoBackup(reason: string): void {
  const snapshot = getCurrentState();
  const backupKey = `autoBackup_${reason}_${Date.now()}`;
  
  // Store in localStorage with auto-cleanup (keep only last 5)
  const autoBackups = getAutoBackups();
  autoBackups.push({
    key: backupKey,
    reason,
    timestamp: snapshot.timestamp,
  });
  
  // Keep only last 5 auto-backups
  if (autoBackups.length > 5) {
    const toRemove = autoBackups.shift();
    if (toRemove) {
      localStorage.removeItem(toRemove.key);
    }
  }
  
  localStorage.setItem(backupKey, JSON.stringify(snapshot));
  localStorage.setItem('autoBackups', JSON.stringify(autoBackups));
  
  console.log(`📦 Auto-backup created: ${reason}`);
}

interface AutoBackup {
  key: string;
  reason: string;
  timestamp: string;
}

function getAutoBackups(): AutoBackup[] {
  const stored = localStorage.getItem('autoBackups');
  return stored ? JSON.parse(stored) : [];
}

/**
 * Gets all auto-backups
 */
export function getAllAutoBackups(): AutoBackup[] {
  return getAutoBackups();
}

/**
 * Restores from an auto-backup
 */
export function restoreFromAutoBackup(backupKey: string): boolean {
  const snapshotStr = localStorage.getItem(backupKey);
  if (!snapshotStr) {
    console.error('Backup not found:', backupKey);
    return false;
  }
  
  try {
    const snapshot = JSON.parse(snapshotStr) as StateSnapshot;
    return importStateFromSnapshot(snapshot);
  } catch (error) {
    console.error('Failed to restore from auto-backup:', error);
    return false;
  }
}

/**
 * Format bytes to human-readable format
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}
