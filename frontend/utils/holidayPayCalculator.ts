/**
 * 🇵🇭 PHILIPPINE HOLIDAY PAY CALCULATOR
 * 
 * Calculates holiday pay PREMIUM (additional pay on top of basic salary):
 * 
 * REGULAR HOLIDAYS (e.g., New Year, Independence Day):
 *   - If worked: Employee gets 200% TOTAL (100% basic + 100% premium)
 *   - Premium shown: 100% only (to avoid double-counting basic salary)
 *   - If not worked: No premium (already paid 100% in basic salary)
 * 
 * SPECIAL NON-WORKING HOLIDAYS (e.g., EDSA, Ninoy Aquino Day):
 *   - If worked: Employee gets 130% TOTAL (100% basic + 30% premium)
 *   - Premium shown: 30% only (to avoid double-counting basic salary)
 *   - If not worked: -100% deduction (No Work, No Pay)
 * 
 * ISLAMIC HOLIDAYS (e.g., Eid'l Fitr, Eid'l Adha):
 *   - Same as Special Non-Working Holidays (130% if worked, -100% if not)
 */

import { getPhilippineHolidays, Holiday, isHoliday } from './philippineHolidays';
import { getAttendanceByEmployee, AttendanceRecord } from './attendanceStorage';
import { isEmployeeOffOnDay } from './dayOffStorage';

export interface HolidayPayBreakdown {
  regularHolidayPremium: number;  // +100% premium for working on regular holidays (on top of 100% basic)
  specialHolidayPremium: number;  // +30% premium for working on special holidays (on top of 100% basic)
  specialHolidayDeduction: number; // -100% deduction for NOT working on special holidays (No Work, No Pay)
  totalHolidayPay: number;        // Net holiday pay = (premium - deduction)
  holidaysWorked: HolidayWorked[];
  holidaysNotWorked: HolidayNotWorked[];
}

export interface HolidayWorked {
  date: string;
  name: string;
  type: 'regular' | 'special' | 'islamic';
  premium: number;
  description: string;
}

export interface HolidayNotWorked {
  date: string;
  name: string;
  type: 'regular' | 'special' | 'islamic';
  deduction: number;
  description: string;
}

/**
 * Calculate holiday pay for an employee within a payroll period
 * @param employeeId - Employee ID
 * @param dailyRate - Pre-calculated daily rate for the period (from EmployeePayrollPage)
 * @param periodStart - Start date of payroll period
 * @param periodEnd - End date of payroll period
 */
export function calculateHolidayPay(
  employeeId: string,
  dailyRate: number,
  periodStart: Date,
  periodEnd: Date
): HolidayPayBreakdown {
  // ✅ Use the PASSED daily rate (already calculated for the correct cutoff period)
  const year = periodStart.getFullYear();
  
  console.log(`\n🎯 HOLIDAY PAY CALCULATOR - INPUT:`);
  console.log(`   Employee ID: ${employeeId}`);
  console.log(`   Daily Rate (passed): ₱${dailyRate.toFixed(2)}`);
  console.log(`   Period: ${periodStart.toLocaleDateString()} to ${periodEnd.toLocaleDateString()}`);
  
  const holidays = getPhilippineHolidays(year);
  
  // Get holidays within the payroll period
  const holidaysInPeriod = holidays.filter(h => {
    const holidayDate = new Date(h.date);
    return holidayDate >= periodStart && holidayDate <= periodEnd;
  });
  
  // Get attendance records for the period
  const attendanceRecords = getAttendanceByEmployee(employeeId);
  
  const holidaysWorked: HolidayWorked[] = [];
  const holidaysNotWorked: HolidayNotWorked[] = [];
  
  let regularHolidayPremium = 0;
  let specialHolidayPremium = 0;
  let specialHolidayDeduction = 0;
  
  holidaysInPeriod.forEach(holiday => {
    // Check if employee worked on this holiday
    const attendance = attendanceRecords.find(a => a.date === holiday.date);
    const worked = !!(attendance && attendance.timeIn && attendance.timeOut);
    
    // ✅ CHECK IF HOLIDAY FALLS ON EMPLOYEE'S SCHEDULED REST DAY
    const holidayDate = new Date(holiday.date + 'T12:00:00');
    const dayOfWeek = holidayDate.getDay();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = dayNames[dayOfWeek];
    const isRestDay = isEmployeeOffOnDay(employeeId, dayName);
    
    // ✅ FIX: Use only REGULAR hours (exclude OT) - cap at 8 hours
    const totalHours = attendance?.hoursWorked || 0;
    const overtimeHours = attendance?.overtimeHours || 0;
    const regularHoursWorked = Math.min(totalHours - overtimeHours, 8);
    
    // Calculate hourly rate
    const hourlyRate = dailyRate / 8;
    
    // ✅ COMPREHENSIVE DEBUG LOGGING
    if (worked) {
      console.log(`\n🔍 HOLIDAY PAY DEBUG - ${holiday.name} (${holiday.date})`);
      console.log(`   📊 Attendance Record:`, attendance);
      console.log(`   ⏰ Total Hours (from record): ${totalHours}h`);
      console.log(`   ⏰ OT Hours (from record): ${overtimeHours}h`);
      console.log(`   ⏰ Regular Hours (calculated): ${regularHoursWorked}h`);
      console.log(`   💰 Daily Rate: ₱${dailyRate.toFixed(2)}`);
      console.log(`   💰 Hourly Rate: ₱${hourlyRate.toFixed(2)}`);
      console.log(`   🏷️ Holiday Type: ${holiday.type}`);
      console.log(`   🏖️ Falls on Rest Day (${dayName}): ${isRestDay}`);
    }
    
    // ✅ SKIP HOLIDAY PREMIUM IF IT FALLS ON REST DAY
    // The Rest Day Pay calculation already handles the compound rate (1.50× or 2.60×)
    if (worked && isRestDay) {
      console.log(`   ⚠️ SKIPPING HOLIDAY PREMIUM - Already counted in Rest Day Pay (compound rate)`);
      return; // Skip this holiday, don't add to premium
    }
    
    if (holiday.type === 'regular') {
      // REGULAR HOLIDAY
      console.log(`   ⚠️ REGULAR HOLIDAY DETECTED (200% rate)`);
      if (worked) {
        // ✅ CORRECT LOGIC: For Regular Holidays (200% total rate)
        // Employee gets 200% total, but 100% is already in basic salary
        // So we only add the 100% PREMIUM to avoid double-counting
        const premium = dailyRate; // 100% premium (not 200%)
        
        console.log(`   🧮 Calculation (100% premium only):`);
        console.log(`      Daily Rate (100%) = ₱${dailyRate.toFixed(2)}`);
        console.log(`      Total Entitled (200%) = ₱${dailyRate.toFixed(2)} × 2 = ₱${(dailyRate * 2).toFixed(2)}`);
        console.log(`      Already in Basic Salary = ₱${dailyRate.toFixed(2)} (100%)`);
        console.log(`      Holiday Pay Premium = ₱${premium.toFixed(2)} (100% only)`);
        
        regularHolidayPremium += premium;
        
        holidaysWorked.push({
          date: holiday.date,
          name: holiday.name,
          type: 'regular',
          premium,
          description: '+100% premium (₱' + dailyRate.toFixed(2) + ' already in basic)',
        });
      } else {
        // Not worked on regular holiday: Already paid 100% in basic salary
        // No premium, no deduction
        holidaysNotWorked.push({
          date: holiday.date,
          name: holiday.name,
          type: 'regular',
          deduction: 0,
          description: '100% paid even if not working',
        });
      }
    } else {
      // SPECIAL NON-WORKING or ISLAMIC HOLIDAY
      console.log(`   ✅ SPECIAL HOLIDAY DETECTED (130% rate)`);
      if (worked) {
        // ✅ CORRECT LOGIC: For Special Holidays (130% total rate)
        // Employee gets 130% total, but 100% is already in basic salary
        // So we only add the 30% PREMIUM to avoid double-counting
        
        // Step 1: Base pay for regular hours = Hourly Rate × Regular Hours
        const basePayForHours = hourlyRate * regularHoursWorked;
        
        // Step 2: Calculate PREMIUM ONLY (30% additional)
        // Total = 130%, Already paid = 100%, Premium = 30%
        const premium = basePayForHours * 0.30;
        
        console.log(`   \n🧮 DETAILED Calculation (30% premium only):`);
        console.log(`      Step 1: Hourly Rate = ₱${hourlyRate.toFixed(2)}/hr`);
        console.log(`      Step 2: Regular Hours Worked = ${regularHoursWorked}h`);
        console.log(`      Step 3: Base Pay (100%) = ₱${hourlyRate.toFixed(2)} × ${regularHoursWorked}h = ₱${basePayForHours.toFixed(2)}`);
        console.log(`      Step 4: Total Entitled (130%) = ₱${basePayForHours.toFixed(2)} × 1.3 = ₱${(basePayForHours * 1.3).toFixed(2)}`);
        console.log(`      Step 5: Already in Basic Salary = ₱${basePayForHours.toFixed(2)} (100%)`);
        console.log(`      Step 6: Holiday Pay Premium = ₱${basePayForHours.toFixed(2)} × 0.30 = ₱${premium.toFixed(2)} (30% only)`);
        console.log(`      \n✅ FINAL PREMIUM TO ADD: ₱${premium.toFixed(2)}`);
        
        specialHolidayPremium += premium;
        console.log(`      📊 Running Total (Special Holiday Premium): ₱${specialHolidayPremium.toFixed(2)}`);
        
        holidaysWorked.push({
          date: holiday.date,
          name: holiday.name,
          type: holiday.type,
          premium,
          description: `+30% premium for ${regularHoursWorked}h worked (₱${basePayForHours.toFixed(2)} × 0.30)`,
        });
      } else {
        // ✅ NOT worked on special holiday: No pay, but NO DEDUCTION
        // "No Work, No Pay" means ₱0, NOT negative pay!
        // Absent deduction will handle the actual deduction separately
        holidaysNotWorked.push({
          date: holiday.date,
          name: holiday.name,
          type: holiday.type,
          deduction: 0, // ✅ No deduction, just ₱0
          description: 'No Work, No Pay (₱0)',
        });
      }
    }
  });
  
  // Net holiday pay = Premium - Deduction
  const totalHolidayPay = regularHolidayPremium + specialHolidayPremium - specialHolidayDeduction;
  
  return {
    regularHolidayPremium,
    specialHolidayPremium,
    specialHolidayDeduction,
    totalHolidayPay,
    holidaysWorked,
    holidaysNotWorked,
  };
}

/**
 * Format holiday pay breakdown for display
 */
export function formatHolidayPayBreakdown(breakdown: HolidayPayBreakdown): string {
  let output = '🇵🇭 HOLIDAY PAY BREAKDOWN:\n';
  output += '━'.repeat(60) + '\n\n';
  
  // Holidays worked
  if (breakdown.holidaysWorked.length > 0) {
    output += '✅ HOLIDAYS WORKED:\n';
    breakdown.holidaysWorked.forEach(h => {
      const date = new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      output += `  ${date} - ${h.name}\n`;
      output += `    Type: ${h.type.toUpperCase()}\n`;
      output += `    Premium: ₱${h.premium.toFixed(2)}\n`;
      output += `    ${h.description}\n\n`;
    });
  }
  
  // Holidays not worked
  if (breakdown.holidaysNotWorked.length > 0) {
    output += '📅 HOLIDAYS NOT WORKED:\n';
    breakdown.holidaysNotWorked.forEach(h => {
      const date = new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      output += `  ${date} - ${h.name}\n`;
      output += `    Type: ${h.type.toUpperCase()}\n`;
      if (h.deduction > 0) {
        output += `    Deduction: -₱${h.deduction.toFixed(2)}\n`;
      } else {
        output += `    Deduction: ₱0.00\n`;
      }
      output += `    ${h.description}\n\n`;
    });
  }
  
  output += '━'.repeat(60) + '\n';
  output += 'SUMMARY:\n';
  output += `  Regular Holiday Premium:    +₱${breakdown.regularHolidayPremium.toFixed(2)}\n`;
  output += `  Special Holiday Premium:    +₱${breakdown.specialHolidayPremium.toFixed(2)}\n`;
  output += `  Special Holiday Deduction:  -₱${breakdown.specialHolidayDeduction.toFixed(2)}\n`;
  output += '  ' + '─'.repeat(58) + '\n';
  output += `  TOTAL HOLIDAY PAY:          ${breakdown.totalHolidayPay >= 0 ? '+' : ''}₱${breakdown.totalHolidayPay.toFixed(2)}\n`;
  output += '━'.repeat(60);
  
  return output;
}

/**
 * Quick check if a date is a holiday and get pay rate
 */
export function getHolidayPayRate(dateStr: string): {
  isHoliday: boolean;
  name: string;
  type: 'regular' | 'special' | 'islamic' | null;
  workingRate: number; // Percentage (e.g., 200 for 200%)
  notWorkingRate: number;
} {
  const holiday = isHoliday(dateStr);
  
  if (!holiday) {
    return {
      isHoliday: false,
      name: '',
      type: null,
      workingRate: 100,
      notWorkingRate: 100,
    };
  }
  
  return {
    isHoliday: true,
    name: holiday.name,
    type: holiday.type,
    workingRate: holiday.workingRate,
    notWorkingRate: holiday.notWorkingRate,
  };
}