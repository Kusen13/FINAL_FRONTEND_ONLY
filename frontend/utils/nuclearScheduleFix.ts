/**
 * 🚨 NUCLEAR SCHEDULE FIX
 * 
 * This utility COMPLETELY RESETS the schedule system to fix:
 * - Old "Day Shift"/"Night Shift" format schedules
 * - Incorrect shift assignments
 * - "Swapped Shift" badge issues
 * 
 * HOW IT WORKS:
 * 1. Deletes ALL schedules from localStorage
 * 2. Clears migration flags
 * 3. Forces fresh regeneration on next page load
 * 
 * SAFE TO USE: Only affects schedules, not user data or attendance
 */

export const nuclearScheduleFix = () => {
  console.log('🚨 ═══════════════════════════════════════════════════');
  console.log('🚨  NUCLEAR SCHEDULE FIX - STARTING');
  console.log('🚨 ═══════════════════════════════════════════════════');
  
  // Step 1: Check what exists
  const schedulesRaw = localStorage.getItem('schedules');
  const scheduleCount = schedulesRaw ? JSON.parse(schedulesRaw).length : 0;
  
  console.log(`\n📊 CURRENT STATE:`);
  console.log(`   • Total Schedules: ${scheduleCount}`);
  
  if (scheduleCount > 0) {
    const schedules = JSON.parse(schedulesRaw!);
    const formats = schedules.reduce((acc: any, s: any) => {
      acc[s.shift] = (acc[s.shift] || 0) + 1;
      return acc;
    }, {});
    
    console.log(`   • Shift Formats:`, formats);
    
    const hasOldFormat = schedules.some((s: any) => s.shift === 'Day Shift' || s.shift === 'Night Shift');
    if (hasOldFormat) {
      console.log(`   ❌ OLD FORMAT DETECTED!`);
    } else {
      console.log(`   ✅ Format looks correct`);
    }
  }
  
  // Step 2: DELETE EVERYTHING
  console.log(`\n🗑️ DELETING ALL SCHEDULES...`);
  localStorage.removeItem('schedules');
  localStorage.removeItem('schedule_format_migrated_v1');
  
  console.log(`   ✅ Deleted: schedules`);
  console.log(`   ✅ Deleted: migration flag`);
  
  // Step 3: Verify deletion
  const afterCheck = localStorage.getItem('schedules');
  if (afterCheck === null) {
    console.log(`\n✅ SUCCESS! All schedules cleared.`);
  } else {
    console.log(`\n❌ ERROR: Schedules still exist!`);
  }
  
  // Step 4: Instructions
  console.log(`\n📋 NEXT STEPS:`);
  console.log(`   1. REFRESH THE PAGE (Press F5)`);
  console.log(`   2. System will AUTO-GENERATE fresh schedules`);
  console.log(`   3. Check "My Schedule" page`);
  console.log(`   4. Verify NO "Swapped Shift" badges`);
  
  console.log(`\n🚨 ═══════════════════════════════════════════════════`);
  console.log(`🚨  NUCLEAR SCHEDULE FIX - COMPLETED`);
  console.log(`🚨 ═══════════════════════════════════════════════════\n`);
  
  return {
    deletedCount: scheduleCount,
    success: true
  };
};

// ✅ EXPOSE TO WINDOW
if (typeof window !== 'undefined') {
  (window as any).nuclearScheduleFix = nuclearScheduleFix;
  console.log('💣 Nuclear Schedule Fix Tool Loaded!');
  console.log('   Run: nuclearScheduleFix()');
}
