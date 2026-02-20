/**
 * ✅ EMERGENCY SCHEDULE FORMAT FIX
 * 
 * This is a standalone script to fix schedule formats
 * Copy-paste this entire function into the browser console and run it!
 */

export const emergencyFixSchedules = () => {
  console.log('🚨 EMERGENCY SCHEDULE FORMAT FIX - STARTING...');
  console.log('═══════════════════════════════════════════════════════════');
  
  const schedulesRaw = localStorage.getItem('schedules');
  
  if (!schedulesRaw) {
    console.log('❌ No schedules found!');
    return;
  }
  
  const schedules = JSON.parse(schedulesRaw);
  console.log(`📊 Found ${schedules.length} schedules`);
  
  // Count current formats
  const beforeCounts = {
    'Day Shift': 0,
    'Night Shift': 0,
    'Day': 0,
    'Night': 0,
    'Rest Day': 0,
    'Other': 0
  };
  
  schedules.forEach((s: any) => {
    if (beforeCounts[s.shift as keyof typeof beforeCounts] !== undefined) {
      beforeCounts[s.shift as keyof typeof beforeCounts]++;
    } else {
      beforeCounts['Other']++;
    }
  });
  
  console.log('\n📋 BEFORE FIX:');
  Object.entries(beforeCounts).forEach(([shift, count]) => {
    if (count > 0) {
      const icon = shift === 'Day Shift' || shift === 'Night Shift' ? '❌' : '✅';
      console.log(`   ${icon} "${shift}": ${count}`);
    }
  });
  
  // FIX THE FORMATS
  let fixedCount = 0;
  const fixedSchedules = schedules.map((schedule: any) => {
    if (schedule.shift === 'Day Shift') {
      fixedCount++;
      return { ...schedule, shift: 'Day' };
    } else if (schedule.shift === 'Night Shift') {
      fixedCount++;
      return { ...schedule, shift: 'Night' };
    }
    return schedule;
  });
  
  // Count after fix
  const afterCounts = {
    'Day Shift': 0,
    'Night Shift': 0,
    'Day': 0,
    'Night': 0,
    'Rest Day': 0,
    'Other': 0
  };
  
  fixedSchedules.forEach((s: any) => {
    if (afterCounts[s.shift as keyof typeof afterCounts] !== undefined) {
      afterCounts[s.shift as keyof typeof afterCounts]++;
    } else {
      afterCounts['Other']++;
    }
  });
  
  console.log('\n📋 AFTER FIX:');
  Object.entries(afterCounts).forEach(([shift, count]) => {
    if (count > 0) {
      const icon = shift === 'Day Shift' || shift === 'Night Shift' ? '❌' : '✅';
      console.log(`   ${icon} "${shift}": ${count}`);
    }
  });
  
  // SAVE FIXED SCHEDULES
  if (fixedCount > 0) {
    localStorage.setItem('schedules', JSON.stringify(fixedSchedules));
    console.log(`\n✅ SUCCESS! Fixed ${fixedCount} schedules!`);
    console.log(`   • "Day Shift" → "Day"`);
    console.log(`   • "Night Shift" → "Night"`);
    console.log('\n🔄 PLEASE REFRESH THE PAGE (F5) to see changes!');
  } else {
    console.log('\nℹ️ No schedules needed fixing (already correct format)');
  }
  
  console.log('═══════════════════════════════════════════════════════════');
  
  return {
    totalSchedules: schedules.length,
    fixedCount,
    beforeCounts,
    afterCounts
  };
};

// ✅ EXPOSE TO WINDOW
if (typeof window !== 'undefined') {
  (window as any).emergencyFixSchedules = emergencyFixSchedules;
}
