/**
 * ═══════════════════════════════════════════════════════════
 * 🗓️ DEFAULT SCHEDULE INITIALIZATION SYSTEM
 * ═══════════════════════════════════════════════════════════
 * 
 * PURPOSE:
 * - Generate DEFAULT schedules for ALL active employees (one-time)
 * - Store as "ORIGINAL" reference schedules
 * - Preserve existing employees' schedules when adding new employees
 * - Allow system to reset to DEFAULT after refresh
 * 
 * RULES:
 * 1. ALL active employees = DEFAULT schedules (generated dynamically)
 * 2. Day Off configurations = Stored separately in dayOffStorage.ts
 * 3. Balanced shift distribution: ~50% Day Shift, ~50% Night Shift per department
 */

export interface DefaultScheduleEntry {
  employeeId: string;
  employeeName: string;
  department: string;
  defaultShift: 'Day' | 'Night'; // Their assigned shift for Mon-Sat
  sundayOff: boolean; // Always true for all employees
}

const STORAGE_KEY = 'DEFAULT_EMPLOYEE_SCHEDULES';

/**
 * Generate DEFAULT schedules for all active employees
 * Called ONCE during system initialization
 */
export function initializeDefaultSchedules(): void {
  const existing = localStorage.getItem(STORAGE_KEY);
  
  if (existing) {
    console.log('✅ [DEFAULT SCHEDULES] Already initialized - skipping');
    return;
  }
  
  console.log('🔵 [DEFAULT SCHEDULES] Generating default schedules for all active employees...');
  
  // ✅ Instead of hardcoding employees, call resetBaseShiftsEvenDistribution
  // This will automatically generate schedules for ALL active employees with 50/50 distribution
  import('./resetBaseShifts').then(({ resetBaseShiftsEvenDistribution }) => {
    resetBaseShiftsEvenDistribution();
    console.log('✅ [DEFAULT SCHEDULES] Initialization complete!');
  });
}

/**
 * Get default schedule for a specific employee
 */
export function getDefaultScheduleForEmployee(employeeId: string): DefaultScheduleEntry | null {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return null;
  
  const schedules: DefaultScheduleEntry[] = JSON.parse(data);
  return schedules.find(s => s.employeeId === employeeId) || null;
}

/**
 * Get ALL default schedules
 */
export function getAllDefaultSchedules(): DefaultScheduleEntry[] {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return [];
  
  return JSON.parse(data);
}

/**
 * Check if an employee has a default schedule
 */
export function isOriginalEmployee(employeeId: string): boolean {
  return getDefaultScheduleForEmployee(employeeId) !== null;
}

/**
 * Save/Update default schedules (Makes configuration permanent)
 * Use this to save the result of "Auto-Assign Day Offs" and "Reset Shift Base"
 */
export function saveDefaultSchedules(schedules: DefaultScheduleEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(schedules));
    console.log(`✅ [DEFAULT SCHEDULES] Saved ${schedules.length} employees as default`);
  } catch (error) {
    console.error('❌ [DEFAULT SCHEDULES] Save failed:', error);
  }
}

/**
 * Reset/clear default schedules (for testing/debugging only)
 */
export function resetDefaultSchedules(): void {
  localStorage.removeItem(STORAGE_KEY);
  console.log('⚠️ [DEFAULT SCHEDULES] Cleared - will regenerate on next init');
}
