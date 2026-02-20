/**
 * ✅ SCHEDULE FORMAT DEBUGGER
 * 
 * Helps diagnose schedule format issues and "Swapped Shift" badge problems
 */

interface ScheduleDebugReport {
  totalSchedules: number;
  uniqueShiftFormats: string[];
  oldFormatCount: number;
  newFormatCount: number;
  restDayCount: number;
  hasOldFormat: boolean;
  sampleOldFormat: any[];
  sampleNewFormat: any[];
}

/**
 * Analyze all schedules in localStorage and generate detailed report
 */
export const debugScheduleFormats = (): ScheduleDebugReport => {
  const schedulesRaw = localStorage.getItem('schedules');
  
  if (!schedulesRaw) {
    console.log('ℹ️ No schedules found in localStorage');
    return {
      totalSchedules: 0,
      uniqueShiftFormats: [],
      oldFormatCount: 0,
      newFormatCount: 0,
      restDayCount: 0,
      hasOldFormat: false,
      sampleOldFormat: [],
      sampleNewFormat: []
    };
  }
  
  const schedules = JSON.parse(schedulesRaw);
  const shiftCounts = new Map<string, number>();
  const sampleOldFormat: any[] = [];
  const sampleNewFormat: any[] = [];
  
  let oldFormatCount = 0;
  let newFormatCount = 0;
  let restDayCount = 0;
  
  schedules.forEach((schedule: any) => {
    const shift = schedule.shift;
    shiftCounts.set(shift, (shiftCounts.get(shift) || 0) + 1);
    
    if (shift === 'Day Shift' || shift === 'Night Shift') {
      oldFormatCount++;
      if (sampleOldFormat.length < 3) {
        sampleOldFormat.push({
          date: schedule.date,
          shift: schedule.shift,
          employeeName: schedule.employeeName
        });
      }
    } else if (shift === 'Day' || shift === 'Night') {
      newFormatCount++;
      if (sampleNewFormat.length < 3) {
        sampleNewFormat.push({
          date: schedule.date,
          shift: schedule.shift,
          employeeName: schedule.employeeName
        });
      }
    } else if (shift === 'Rest Day') {
      restDayCount++;
    }
  });
  
  const uniqueShiftFormats = Array.from(shiftCounts.keys());
  const hasOldFormat = oldFormatCount > 0;
  
  const report: ScheduleDebugReport = {
    totalSchedules: schedules.length,
    uniqueShiftFormats,
    oldFormatCount,
    newFormatCount,
    restDayCount,
    hasOldFormat,
    sampleOldFormat,
    sampleNewFormat
  };
  
  // ✅ CONSOLE OUTPUT
  console.log('═══════════════════════════════════════════════════════════');
  console.log('🔍 SCHEDULE FORMAT DEBUG REPORT');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`📊 Total Schedules: ${report.totalSchedules}`);
  console.log(`\n📋 Shift Format Distribution:`);
  
  shiftCounts.forEach((count, shift) => {
    const icon = shift === 'Day Shift' || shift === 'Night Shift' ? '❌' : '✅';
    console.log(`   ${icon} "${shift}": ${count} schedules`);
  });
  
  console.log(`\n🎯 Format Summary:`);
  console.log(`   ✅ New Format (Day/Night): ${report.newFormatCount}`);
  console.log(`   ❌ Old Format (Day Shift/Night Shift): ${report.oldFormatCount}`);
  console.log(`   📅 Rest Days: ${report.restDayCount}`);
  
  if (hasOldFormat) {
    console.log(`\n⚠️ PROBLEM DETECTED: ${oldFormatCount} schedules use OLD format!`);
    console.log(`   This causes "Swapped Shift" badge issues.`);
    console.log(`\n💡 SOLUTION: Run migration to fix:`);
    console.log(`   migrateScheduleFormat();`);
    
    if (sampleOldFormat.length > 0) {
      console.log(`\n🔴 Sample OLD format schedules:`);
      sampleOldFormat.forEach(s => {
        console.log(`   • ${s.date}: ${s.employeeName} - "${s.shift}"`);
      });
    }
  } else {
    console.log(`\n✅ ALL CLEAR: No old format schedules detected!`);
    console.log(`   All schedules use correct format.`);
  }
  
  if (sampleNewFormat.length > 0) {
    console.log(`\n✅ Sample NEW format schedules:`);
    sampleNewFormat.forEach(s => {
      console.log(`   • ${s.date}: ${s.employeeName} - "${s.shift}"`);
    });
  }
  
  console.log('═══════════════════════════════════════════════════════════\n');
  
  return report;
};

/**
 * Quick check - returns true if any old format schedules exist
 */
export const hasOldFormatSchedules = (): boolean => {
  const schedulesRaw = localStorage.getItem('schedules');
  if (!schedulesRaw) return false;
  
  const schedules = JSON.parse(schedulesRaw);
  return schedules.some((s: any) => s.shift === 'Day Shift' || s.shift === 'Night Shift');
};

// ✅ EXPOSE TO CONSOLE FOR EASY ACCESS
if (typeof window !== 'undefined') {
  (window as any).debugScheduleFormats = debugScheduleFormats;
  (window as any).hasOldFormatSchedules = hasOldFormatSchedules;
}
