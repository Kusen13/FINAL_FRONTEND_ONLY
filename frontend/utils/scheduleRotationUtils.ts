/**
 * ✅ SHARED SCHEDULE ROTATION UTILITIES
 * 
 * This module provides consistent schedule rotation logic across:
 * - TeamSchedulingPage (HR/Admin view)
 * - SchedulePage (Employee view)
 * 
 * ROTATION LOGIC:
 * - Original 100 employees (U001-U100): Use DEFAULT SCHEDULE + weekly rotation
 * - New employees (U101+): Use alternating assignment (ODD=Night, EVEN=Day)
 * - EVEN weeks: Use default shift as-is
 * - ODD weeks: FLIP the default shift (Day ↔ Night)
 * - Maintains 50/50 Day/Night distribution
 */

import { isEmployeeOffOnDay } from './dayOffStorage';
import { getDefaultScheduleForEmployee } from './scheduleStorage';

/**
 * Calculate week number from reference date (Jan 6, 2026)
 */
export function getWeekNumber(date: Date): number {
  const referenceDate = new Date('2026-01-06T00:00:00'); // First Monday of 2026
  const targetDate = new Date(date);
  
  // Get Monday of the target week
  const dayOfWeek = targetDate.getDay();
  const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  targetDate.setDate(targetDate.getDate() + daysToMonday);
  
  // Calculate days difference
  const daysDiff = Math.floor((targetDate.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
  const weekNumber = Math.floor(daysDiff / 7);
  
  return weekNumber;
}

/**
 * Check if a week is even (for rotation)
 */
export function isEvenWeek(weekNumber: number): boolean {
  return weekNumber % 2 === 0;
}

/**
 * Calculate expected shift for an employee on a specific date
 * 
 * @param dateStr - Date string in YYYY-MM-DD format
 * @param employeeId - Employee ID
 * @param employeeIndex - Employee's index within their department (0-based, NOT USED for original 100)
 * @param totalInDept - Total employees in the department (NOT USED for original 100)
 * @returns Shift information { shift: 'Day' | 'Night' | 'Off', time: string }
 */
export function calculateExpectedShift(
  dateStr: string,
  employeeId: string,
  employeeIndex: number,
  totalInDept: number
): { shift: string; time: string } {
  const date = new Date(dateStr + 'T12:00:00');
  const dayOfWeek = date.getDay();
  
  // ✅ CHECK DAY OFF CONFIGURATION - ONLY SOURCE OF TRUTH FOR DAY OFFS
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = dayNames[dayOfWeek];
  
  if (isEmployeeOffOnDay(employeeId, dayName)) {
    return { shift: 'Off', time: '-' };
  }

  // ✅ CALCULATE WEEK NUMBER FOR ROTATION
  const weekNumber = getWeekNumber(date);
  const isEven = isEvenWeek(weekNumber);

  // ✅ PRIORITY 1: CHECK DEFAULT SCHEDULE (for original 100 employees U001-U100)
  // This ensures consistency between HR Dashboard and Employee Dashboard!
  const defaultSchedule = getDefaultScheduleForEmployee(employeeId);
  
  if (defaultSchedule) {
    // ✅ ORIGINAL EMPLOYEE - Use DEFAULT SCHEDULE + WEEKLY ROTATION
    // EVEN weeks (0, 2, 4...): Use default shift as-is
    // ODD weeks (1, 3, 5...): FLIP the default shift (Day ↔ Night)
    
    let shift: 'Day' | 'Night' = defaultSchedule.defaultShift;
    
    if (!isEven) {
      // ODD WEEK - FLIP the shift!
      shift = defaultSchedule.defaultShift === 'Day' ? 'Night' : 'Day';
    }
    
    // ✅ ENHANCED LOGGING FOR DEBUG (especially for Feb 10)
    if (dateStr === '2026-02-10' || dateStr.includes('2026-02-10')) {
      console.log('🔍 [ROTATION DEBUG] calculateExpectedShift():', {
        employeeId,
        dateStr,
        weekNumber,
        isEvenWeek: isEven,
        defaultShiftFromDB: defaultSchedule.defaultShift,
        finalShiftAfterRotation: shift,
        rotationApplied: !isEven ? `FLIPPED (${defaultSchedule.defaultShift} → ${shift})` : 'NO FLIP (using default)',
        time: shift === 'Day' ? '08:00-17:00' : '22:00-07:00'
      });
    }
    
    return {
      shift,
      time: shift === 'Day' ? '08:00-17:00' : '22:00-07:00'
    };
  }

  // ✅ PRIORITY 2: ALTERNATING ASSIGNMENT (for NEW employees U101+)
  // NEW employees should ALTERNATE between Day and Night shifts
  // ODD employee numbers (U101, U103...) = Night Shift
  // EVEN employee numbers (U102, U104...) = Day Shift
  
  const employeeNumber = parseInt(employeeId.replace('U', ''));
  const shift = (employeeNumber % 2 === 1) ? 'Night' : 'Day';
  
  // ✅ Reduced logging to prevent console spam
  // console.log(`🆕 [NEW EMPLOYEE] ${employeeId} - ALTERNATING: ${shift} Shift (Employee #${employeeNumber} is ${employeeNumber % 2 === 1 ? 'ODD' : 'EVEN'})`);
  
  return {
    shift,
    time: shift === 'Day' ? '06:00-16:00' : '22:00-06:00' // ✅ CORRECT SCHEDULE
  };
}

/**
 * Get formatted time range from shift name
 * ✅ CORRECT SCHEDULE:
 * - Day Shift: 06:00 (6:00 AM) - 16:00 (4:00 PM)
 * - Night Shift: 22:00 (10:00 PM) - 06:00 (6:00 AM)
 */
export function getShiftTime(shift: string): { startTime: string; endTime: string } {
  if (shift === 'Day') {
    return { startTime: '06:00', endTime: '16:00' }; // ✅ Day Shift: 6 AM - 4 PM
  } else if (shift === 'Night') {
    return { startTime: '22:00', endTime: '06:00' }; // ✅ Night Shift: 10 PM - 6 AM
  } else {
    return { startTime: '-', endTime: '-' };
  }
}

/**
 * Get Monday of any given week
 */
export function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

/**
 * Format date for storage (YYYY-MM-DD)
 */
export function formatDateForStorage(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get week label for display (e.g., "Jan 12 - Jan 18, 2026")
 */
export function getWeekLabel(monday: Date): string {
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  return `${monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
}