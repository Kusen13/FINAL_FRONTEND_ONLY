/**
 * ✅ ONE-TIME MIGRATION: Fix old schedule format
 * 
 * PROBLEM: Old schedules saved as "Day Shift" / "Night Shift"
 * SOLUTION: Convert to "Day" / "Night" to match system standard
 * 
 * This migration runs automatically on app load and only executes once.
 */

export const migrateScheduleFormat = (): void => {
  const MIGRATION_KEY = 'schedule_format_migrated_v1';
  
  // ✅ Check if migration already ran
  if (localStorage.getItem(MIGRATION_KEY) === 'true') {
    console.log('✅ Schedule format migration already completed.');
    return;
  }
  
  console.log('🔄 Starting schedule format migration...');
  
  const schedulesRaw = localStorage.getItem('schedules');
  if (!schedulesRaw) {
    console.log('ℹ️ No schedules to migrate.');
    localStorage.setItem(MIGRATION_KEY, 'true');
    return;
  }
  
  try {
    const schedules = JSON.parse(schedulesRaw);
    let migratedCount = 0;
    
    const migratedSchedules = schedules.map((schedule: any) => {
      // ✅ Convert old format to new format
      if (schedule.shift === 'Day Shift') {
        migratedCount++;
        return { ...schedule, shift: 'Day' };
      } else if (schedule.shift === 'Night Shift') {
        migratedCount++;
        return { ...schedule, shift: 'Night' };
      }
      
      // ✅ Keep Rest Day as-is
      return schedule;
    });
    
    // ✅ Save migrated schedules
    if (migratedCount > 0) {
      localStorage.setItem('schedules', JSON.stringify(migratedSchedules));
      console.log(`✅ Migration complete! Fixed ${migratedCount} schedules.`);
      console.log(`   • "Day Shift" → "Day"`);
      console.log(`   • "Night Shift" → "Night"`);
    } else {
      console.log('✅ No schedules needed migration (already in correct format).');
    }
    
    // ✅ Mark migration as completed
    localStorage.setItem(MIGRATION_KEY, 'true');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
  }
};

/**
 * ✅ MANUAL MIGRATION TRIGGER (for testing/debugging)
 * Run this in console to force re-run migration:
 * 
 * ```javascript
 * localStorage.removeItem('schedule_format_migrated_v1');
 * window.location.reload();
 * ```
 */
export const resetMigration = (): void => {
  localStorage.removeItem('schedule_format_migrated_v1');
  console.log('✅ Migration flag reset. Reload page to re-run migration.');
};
