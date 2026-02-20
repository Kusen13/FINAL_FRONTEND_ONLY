/**
 * 🔧 EMERGENCY FIX: Force fix double shift deduction issues
 * 
 * This script:
 * 1. Checks if schedules have isAdditionalShift flags
 * 2. Fixes attendance records to match schedules
 * 3. Forces immediate re-computation
 * 
 * Run from console: window.forceFixDoubleShiftDeductions()
 */

import { getAllSchedules, updateSchedule, ScheduleEntry } from './attendanceStorage';
import { getAllAttendance, updateAttendance, AttendanceRecord } from './attendanceStorage';

export const forceFixDoubleShiftDeductions = () => {
  console.log('');
  console.log('🔧🔧🔧 EMERGENCY FIX: Double Shift Deduction Issue 🔧🔧🔧');
  console.log('═══════════════════════════════════════════════════════');
  
  const allSchedules = getAllSchedules();
  const allAttendance = getAllAttendance();
  
  console.log('📊 Total Schedules:', allSchedules.length);
  console.log('📊 Total Attendance:', allAttendance.length);
  console.log('');
  
  // ✅ STEP 1: Check and fix schedules
  console.log('STEP 1: Checking schedules...');
  console.log('───────────────────────────────────────────────────────');
  
  const schedulesWithMultipleShiftsPerDay = new Map<string, ScheduleEntry[]>();
  
  // Group schedules by employee + date
  allSchedules.forEach(schedule => {
    const key = `${schedule.employeeId}_${schedule.date}`;
    if (!schedulesWithMultipleShiftsPerDay.has(key)) {
      schedulesWithMultipleShiftsPerDay.set(key, []);
    }
    schedulesWithMultipleShiftsPerDay.get(key)!.push(schedule);
  });
  
  let schedulesFixed = 0;
  
  schedulesWithMultipleShiftsPerDay.forEach((schedules, key) => {
    if (schedules.length > 1) {
      // Multiple shifts on same day!
      console.log('');
      console.log(`📅 Found ${schedules.length} shifts for ${key}:`);
      
      schedules.forEach((schedule, index) => {
        console.log(`   ${index + 1}. ${schedule.shift} (${schedule.startTime}-${schedule.endTime}) - isAdditionalShift: ${schedule.isAdditionalShift}`);
        
        // ✅ CRITICAL: Mark the SECOND shift as additional
        if (index > 0 && !schedule.isAdditionalShift) {
          console.log(`      ⚠️  FIXING: Setting isAdditionalShift = true`);
          updateSchedule({
            ...schedule,
            isAdditionalShift: true
          });
          schedulesFixed++;
        }
      });
    }
  });
  
  console.log('');
  console.log(`✅ Schedules fixed: ${schedulesFixed}`);
  console.log('');
  
  // ✅ STEP 2: Fix attendance records to match schedules
  console.log('STEP 2: Fixing attendance records...');
  console.log('───────────────────────────────────────────────────────');
  
  let attendanceFixed = 0;
  
  allAttendance.forEach(attendance => {
    // Find matching schedule
    let matchingSchedule: ScheduleEntry | undefined;
    
    // Try 1: Match by scheduleId
    if (attendance.scheduleId) {
      matchingSchedule = allSchedules.find(s => s.id === attendance.scheduleId);
    }
    
    // Try 2: Match by date + employee + shiftType
    if (!matchingSchedule && attendance.shiftType) {
      matchingSchedule = allSchedules.find(s => 
        s.date === attendance.date &&
        s.employeeId === attendance.employeeId &&
        s.shiftType === attendance.shiftType
      );
    }
    
    // Try 3: Match by date + employee + shift name contains
    if (!matchingSchedule) {
      matchingSchedule = allSchedules.find(s => 
        s.date === attendance.date &&
        s.employeeId === attendance.employeeId &&
        (attendance.shift.toLowerCase().includes(s.shift.toLowerCase().split(' ')[0]) ||
         s.shift.toLowerCase().includes(attendance.shift.toLowerCase().split(' ')[0]))
      );
    }
    
    if (matchingSchedule) {
      const currentFlag = attendance.isAdditionalShift;
      const correctFlag = matchingSchedule.isAdditionalShift || false;
      
      if (currentFlag !== correctFlag) {
        console.log(`🔧 ${attendance.employeeName} - ${attendance.date} - ${attendance.shift}`);
        console.log(`   Current: ${currentFlag} → New: ${correctFlag}`);
        
        updateAttendance({
          ...attendance,
          isAdditionalShift: correctFlag
        });
        
        attendanceFixed++;
      }
    }
  });
  
  console.log('');
  console.log(`✅ Attendance records fixed: ${attendanceFixed}`);
  console.log('');
  
  // ✅ STEP 3: Force refresh
  console.log('STEP 3: Triggering refresh...');
  console.log('───────────────────────────────────────────────────────');
  
  window.dispatchEvent(new Event('attendance-migrated'));
  
  console.log('✅ Refresh event dispatched');
  console.log('');
  console.log('═══════════════════════════════════════════════════════');
  console.log('🎉 FIX COMPLETE!');
  console.log(`   - Schedules fixed: ${schedulesFixed}`);
  console.log(`   - Attendance fixed: ${attendanceFixed}`);
  console.log('');
  console.log('📌 Next: Reload the payroll page or re-select employee');
  console.log('═══════════════════════════════════════════════════════');
  
  return { schedulesFixed, attendanceFixed };
};

// ✅ EXPOSE TO WINDOW for console access
if (typeof window !== 'undefined') {
  (window as any).forceFixDoubleShiftDeductions = forceFixDoubleShiftDeductions;
  console.log('✅ Emergency fix available: window.forceFixDoubleShiftDeductions()');
}
