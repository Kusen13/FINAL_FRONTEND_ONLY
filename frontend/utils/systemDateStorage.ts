/**
 * ✅ SYSTEM DATE MANAGEMENT
 * Centralized date system for testing without waiting months
 * Use this instead of new Date() throughout the system
 */

const STORAGE_KEY = 'system_test_date';
const TEST_MODE_KEY = 'system_test_mode_enabled';

/**
 * ✅ Check if test mode is enabled
 */
export function isTestModeEnabled(): boolean {
  const enabled = localStorage.getItem(TEST_MODE_KEY);
  return enabled === 'true';
}

/**
 * ✅ Enable/disable test mode
 */
export function setTestMode(enabled: boolean): void {
  localStorage.setItem(TEST_MODE_KEY, enabled ? 'true' : 'false');
  if (!enabled) {
    // Reset to real date when disabling
    localStorage.removeItem(STORAGE_KEY);
  }
  
  // ✅ Broadcast change event for same-window listeners
  window.dispatchEvent(new CustomEvent('systemDateChanged', { 
    detail: { enabled } 
  }));
}

/**
 * ✅ Get current system date
 * Returns test date if test mode is on, otherwise real date
 */
export function getSystemDate(): Date {
  if (isTestModeEnabled()) {
    const testDate = localStorage.getItem(STORAGE_KEY);
    if (testDate) {
      return new Date(testDate);
    }
  }
  return new Date();
}

/**
 * ✅ Set test date
 */
export function setTestDate(date: Date | string): void {
  const dateStr = typeof date === 'string' ? date : date.toISOString();
  localStorage.setItem(STORAGE_KEY, dateStr);
  localStorage.setItem(TEST_MODE_KEY, 'true');
  
  // ✅ Broadcast change event for same-window listeners
  window.dispatchEvent(new CustomEvent('systemDateChanged', { 
    detail: { date: dateStr } 
  }));
}

/**
 * ✅ Get test date (for display in UI)
 */
export function getTestDate(): string | null {
  if (isTestModeEnabled()) {
    return localStorage.getItem(STORAGE_KEY);
  }
  return null;
}

/**
 * ✅ Format date to YYYY-MM-DD
 */
export function formatDateYYYYMMDD(date: Date = getSystemDate()): string {
  return date.toISOString().split('T')[0];
}

/**
 * ✅ Get date string for display
 */
export function getDateDisplay(): string {
  const date = getSystemDate();
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * ✅ Check if date1 is after date2
 */
export function isDateAfter(date1: Date | string, date2: Date | string): boolean {
  const d1 = typeof date1 === 'string' ? new Date(date1) : date1;
  const d2 = typeof date2 === 'string' ? new Date(date2) : date2;
  return d1.getTime() > d2.getTime();
}

/**
 * ✅ Check if date is before today (system date)
 */
export function isDateBeforeToday(date: Date | string): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const today = getSystemDate();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return d.getTime() < today.getTime();
}

/**
 * ✅ Check if date is today (system date)
 */
export function isToday(date: Date | string): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const today = getSystemDate();
  return d.toDateString() === today.toDateString();
}

/**
 * ✅ Get days between two dates
 */
export function getDaysBetween(date1: Date | string, date2: Date | string): number {
  const d1 = typeof date1 === 'string' ? new Date(date1) : date1;
  const d2 = typeof date2 === 'string' ? new Date(date2) : date2;
  const diffTime = Math.abs(d2.getTime() - d1.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * ✅ Add days to date
 */
export function addDays(date: Date | string, days: number): Date {
  const d = typeof date === 'string' ? new Date(date) : date;
  const result = new Date(d);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * ✅ Fast forward time (for testing)
 */
export function fastForward(days: number): void {
  const currentDate = getSystemDate();
  const newDate = addDays(currentDate, days);
  setTestDate(newDate);
}

/**
 * ✅ Reset to real date
 */
export function resetToRealDate(): void {
  setTestMode(false);
}
