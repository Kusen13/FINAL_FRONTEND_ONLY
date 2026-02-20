// ✅ DYNAMIC WORKING DAYS CALCULATOR
// Calculates actual working days in a month based on employee's day-offs
// ✅ FOR MONTHLY EMPLOYEES: Working Days = Calendar Days - Day Offs ONLY
// ✅ HOLIDAYS ARE NOT DEDUCTED (Monthly employees are paid even on holidays)

import { getEmployeeDayOffs } from './dayOffStorage';

/**
 * Calculate actual working days for an employee in a specific month
 * @param year - Year (e.g., 2025)
 * @param month - Month (1-12, where 1 = January)
 * @param employeeId - Employee ID to check day-offs
 * @returns Number of actual working days (Calendar Days - Day Offs)
 * 
 * EXAMPLES:
 * - 31-day month with 4 day-offs = 27 working days
 * - 30-day month with 4 day-offs = 26 working days
 * - 28-day month with 4 day-offs = 24 working days
 */
export function calculateWorkingDaysInMonth(
  year: number,
  month: number,
  employeeId: string
): number {
  // Get employee's day-offs (e.g., ['Monday'] for once-a-week day-off)
  const employeeDayOffs = getEmployeeDayOffs(employeeId);
  
  // Get total days in the month
  const daysInMonth = new Date(year, month, 0).getDate();
  
  let workingDays = 0;
  
  // Loop through each day of the month
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month - 1, day); // month - 1 because JS months are 0-indexed
    const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    
    // Convert day number to day name
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = dayNames[dayOfWeek];
    
    // ✅ Count as working day if NOT a scheduled day-off
    // ✅ HOLIDAYS ARE NOT EXCLUDED - Monthly employees get paid on holidays
    if (!employeeDayOffs.includes(dayName)) {
      workingDays++;
    }
  }
  
  return workingDays;
}

/**
 * Calculate working days for a cutoff period
 * @param year - Year
 * @param month - Month (1-12)
 * @param cutoffPeriod - 'full-month', '1st-cutoff' (1-15), or '2nd-cutoff' (16-end)
 * @param employeeId - Employee ID
 * @returns Number of working days in the cutoff period
 */
export function calculateWorkingDaysForCutoff(
  year: number,
  month: number,
  cutoffPeriod: string,
  employeeId: string
): number {
  const employeeDayOffs = getEmployeeDayOffs(employeeId);
  
  let startDay = 1;
  let endDay = new Date(year, month, 0).getDate(); // Last day of month
  
  // Adjust range based on cutoff period
  if (cutoffPeriod === '1st-cutoff') {
    startDay = 1;
    endDay = 15;
  } else if (cutoffPeriod === '2nd-cutoff') {
    startDay = 16;
    endDay = new Date(year, month, 0).getDate();
  }
  
  let workingDays = 0;
  
  // Loop through the cutoff period
  for (let day = startDay; day <= endDay; day++) {
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = dayNames[dayOfWeek];
    
    // ✅ Count as working day if NOT a scheduled day-off
    // ✅ HOLIDAYS ARE NOT EXCLUDED - Monthly employees get paid on holidays
    if (!employeeDayOffs.includes(dayName)) {
      workingDays++;
    }
  }
  
  return workingDays;
}

/**
 * Get display text for working days calculation
 * @param year - Year
 * @param month - Month (1-12)
 * @param employeeId - Employee ID
 * @returns Formatted string explaining the calculation
 */
export function getWorkingDaysExplanation(
  year: number,
  month: number,
  employeeId: string
): string {
  const workingDays = calculateWorkingDaysInMonth(year, month, employeeId);
  const totalDays = new Date(year, month, 0).getDate();
  const dayOffs = getEmployeeDayOffs(employeeId);
  const dayOffCount = totalDays - workingDays;
  
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  const dayOffText = dayOffs.length > 0 ? dayOffs.join(', ') : 'None';
  
  return `${monthNames[month - 1]} ${year}: ${totalDays} days - ${dayOffCount} day-offs (${dayOffText}) = ${workingDays} working days`;
}
