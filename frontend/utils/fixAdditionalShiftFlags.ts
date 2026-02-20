/**
 * ✅ MIGRATION: Fix isAdditionalShift flags in existing attendance records
 * 
 * Problem: Existing attendance records don't have isAdditionalShift flag set,
 * causing double deductions in payroll (late/undertime counted in both
 * main deductions AND additional shift pay sections)
 * 
 * Solution: Match attendance records with their corresponding schedules
 * and copy the isAdditionalShift flag
 */

import { getAllAttendance, updateAttendance, AttendanceRecord } from './attendanceStorage';
import { getAllSchedules, ScheduleEntry } from './attendanceStorage';

export const fixAdditionalShiftFlags = (): number => {
  console.log('🔧 MIGRATION: Fixing isAdditionalShift flags in attendance records...');
  
  const allAttendance = getAllAttendance();
  const allSchedules = getAllSchedules();
  
  let fixedCount = 0;
  let alreadyCorrectCount = 0;
  
  allAttendance.forEach((attendance: AttendanceRecord) => {
    // Skip if already has the flag set correctly
    if (attendance.isAdditionalShift !== undefined) {
      alreadyCorrectCount++;
      return;
    }
    
    // Try to find matching schedule
    let matchingSchedule: ScheduleEntry | undefined;
    
    // First try: Match by scheduleId (if present)
    if (attendance.scheduleId) {
      matchingSchedule = allSchedules.find(s => s.id === attendance.scheduleId);
    }
    
    // Second try: Match by date + employee + shift type
    if (!matchingSchedule) {
      matchingSchedule = allSchedules.find(s => 
        s.date === attendance.date &&
        s.employeeId === attendance.employeeId &&
        s.shiftType === attendance.shiftType
      );
    }
    
    // Third try: Match by date + employee + shift name
    if (!matchingSchedule) {
      matchingSchedule = allSchedules.find(s => 
        s.date === attendance.date &&
        s.employeeId === attendance.employeeId &&
        attendance.shift.toLowerCase().includes(s.shift.toLowerCase())
      );
    }
    
    // Update the attendance record
    if (matchingSchedule) {
      const updatedRecord = {
        ...attendance,
        isAdditionalShift: matchingSchedule.isAdditionalShift || false
      };
      
      updateAttendance(updatedRecord);
      fixedCount++;
      
      console.log(`✅ Fixed: ${attendance.employeeName} - ${attendance.date} - ${attendance.shift} → isAdditionalShift: ${matchingSchedule.isAdditionalShift || false}`);
    } else {
      // No matching schedule found - assume it's NOT an additional shift (regular shift)
      const updatedRecord = {
        ...attendance,
        isAdditionalShift: false
      };
      
      updateAttendance(updatedRecord);
      fixedCount++;
      
      console.log(`⚠️  No schedule match: ${attendance.employeeName} - ${attendance.date} - ${attendance.shift} → defaulting to isAdditionalShift: false`);
    }
  });
  
  console.log('');
  console.log('📊 MIGRATION RESULTS:');
  console.log(`   - Fixed: ${fixedCount} records`);
  console.log(`   - Already correct: ${alreadyCorrectCount} records`);
  console.log(`   - Total processed: ${allAttendance.length} records`);
  console.log('✅ Migration complete!');
  
  return fixedCount;
};

// ✅ AUTO-RUN MIGRATION IMMEDIATELY ON IMPORT
const runMigration = () => {
  const migrationFlag = localStorage.getItem('ADDITIONAL_SHIFT_FLAGS_MIGRATED_V2');
  
  if (!migrationFlag) {
    console.log('');
    console.log('🔧 AUTO-MIGRATION: Fixing isAdditionalShift flags...');
    const fixedCount = fixAdditionalShiftFlags();
    
    if (fixedCount > 0) {
      localStorage.setItem('ADDITIONAL_SHIFT_FLAGS_MIGRATED_V2', 'true');
      console.log('✅ Migration flag set - will not run again');
      
      // ✅ FORCE IMMEDIATE DATA REFRESH
      window.dispatchEvent(new Event('attendance-migrated'));
      console.log('✅ Data refresh triggered - changes are LIVE!');
    } else {
      console.log('ℹ️  No records needed fixing');
    }
  } else {
    console.log('ℹ️  isAdditionalShift migration already completed');
  }
};

// ✅ RUN IMMEDIATELY
runMigration();
