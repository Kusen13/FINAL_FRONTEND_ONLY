/**
 * 🔧 FIX: Update attendance records to have correct scheduledStart/scheduledEnd times
 * 
 * PROBLEM: Day Shift attendance records showing Night Shift schedule times (22:00-06:00)
 * SOLUTION: Match attendance records to their correct schedule entries and update times
 */

export const fixAttendanceScheduledTimes = () => {
  console.log('');
  console.log('🔧 FIXING ATTENDANCE SCHEDULED TIMES...');
  console.log('═══════════════════════════════════════════════');
  
  const attendance = JSON.parse(localStorage.getItem('attendance') || '[]');
  const schedules = JSON.parse(localStorage.getItem('schedules') || '[]');
  
  console.log(`📊 Total attendance: ${attendance.length}`);
  console.log(`📊 Total schedules: ${schedules.length}`);
  console.log('');
  
  let fixed = 0;
  
  attendance.forEach((record: any, index: number) => {
    // Find matching schedule
    let matchingSchedule = null;
    
    // Try 1: Match by scheduleId (most reliable)
    if (record.scheduleId) {
      matchingSchedule = schedules.find((s: any) => s.id === record.scheduleId);
    }
    
    // Try 2: Match by date + employee + shiftType
    if (!matchingSchedule && record.shiftType) {
      matchingSchedule = schedules.find((s: any) => 
        s.date === record.date &&
        s.employeeId === record.employeeId &&
        s.shiftType === record.shiftType
      );
    }
    
    // Try 3: Match by date + employee + shift name similarity
    if (!matchingSchedule) {
      const recordShiftNormalized = record.shift.toLowerCase().replace(/\\s+/g, '');
      matchingSchedule = schedules.find((s: any) => {
        const scheduleShiftNormalized = s.shift.toLowerCase().replace(/\\s+/g, '');
        return s.date === record.date &&
               s.employeeId === record.employeeId &&
               (recordShiftNormalized.includes(scheduleShiftNormalized) ||
                scheduleShiftNormalized.includes(recordShiftNormalized));
      });
    }
    
    if (matchingSchedule) {
      const currentStart = record.scheduledStart;
      const currentEnd = record.scheduledEnd;
      const correctStart = matchingSchedule.startTime;
      const correctEnd = matchingSchedule.endTime;
      
      // Check if times are different
      if (currentStart !== correctStart || currentEnd !== correctEnd) {
        console.log(`🔧 ${record.employeeName} - ${record.date} - ${record.shift}`);
        console.log(`   scheduledStart: ${currentStart} → ${correctStart}`);
        console.log(`   scheduledEnd: ${currentEnd} → ${correctEnd}`);
        
        attendance[index].scheduledStart = correctStart;
        attendance[index].scheduledEnd = correctEnd;
        fixed++;
      }
    } else {
      // No matching schedule found - log warning
      if (record.timeIn) { // Only warn for non-absent records
        console.warn(`⚠️  No schedule found for: ${record.employeeName} - ${record.date} - ${record.shift}`);
      }
    }
  });
  
  // Save updated attendance
  localStorage.setItem('attendance', JSON.stringify(attendance));
  
  console.log('');
  console.log('═══════════════════════════════════════════════');
  console.log(`✅ FIXED ${fixed} attendance records`);
  console.log('═══════════════════════════════════════════════');
  console.log('');
  
  // Trigger refresh
  window.dispatchEvent(new Event('attendance-migrated'));
  
  return { fixed };
};

// Expose to window for console access
if (typeof window !== 'undefined') {
  (window as any).fixAttendanceScheduledTimes = fixAttendanceScheduledTimes;
  console.log('✅ Fix available: window.fixAttendanceScheduledTimes()');
}
