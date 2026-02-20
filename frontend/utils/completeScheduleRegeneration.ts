/**
 * ═══════════════════════════════════════════════════════════
 * 💊 COMPLETE SCHEDULE REGENERATION WITH DAY OFF RESPECT
 * ═══════════════════════════════════════════════════════════
 * 
 * PURPOSE:
 * - Clear ALL schedules (nuclear option)
 * - Regenerate schedules that RESPECT individual day off configurations
 * - Fix the "Swapped Shift" badge issue permanently
 * 
 * USAGE (in browser console):
 * ```javascript
 * completeScheduleRegeneration();
 * ```
 * 
 * This will:
 * 1. Clear all existing schedules
 * 2. Generate fresh schedules for Jan-Dec 2026
 * 3. Respect each employee's configured day offs
 * 4. Use proper shift rotation logic
 */

import { calculateExpectedShift } from './scheduleRotationUtils';
import { getAllUsers } from './userStorage';
import { addSchedule, getAllSchedules } from './attendanceStorage';
import { getEmployeeDayOffs } from './dayOffStorage';

export function completeScheduleRegeneration() {
  console.log('💊 ═══════════════════════════════════════════════════');
  console.log('💊  COMPLETE SCHEDULE REGENERATION - STARTING');
  console.log('💊 ═══════════════════════════════════════════════════');
  
  // STEP 1: Clear existing schedules
  console.log('\n🗑️ STEP 1: Clearing existing schedules...');
  const existingCount = getAllSchedules().length;
  localStorage.removeItem('schedules');
  localStorage.removeItem('schedule_format_migrated_v1');
  console.log(`   ✅ Cleared ${existingCount} existing schedules`);
  
  // STEP 2: Get all users
  console.log('\n👥 STEP 2: Loading employee data...');
  const users = getAllUsers();
  console.log(`   ✅ Found ${users.length} employees`);
  
  // STEP 3: Log day off configurations
  console.log('\n📋 STEP 3: Checking day off configurations...');
  const usersWithDayOffs: Array<{id: string, name: string, dayOffs: string[]}> = [];
  users.forEach(user => {
    if (!user.id) return;
    const dayOffs = getEmployeeDayOffs(user.id);
    if (dayOffs.length > 0) {
      usersWithDayOffs.push({
        id: user.id,
        name: user.name || user.fullName || 'Unknown',
        dayOffs
      });
    }
  });
  
  console.log(`   ✅ ${usersWithDayOffs.length} employees have custom day offs`);
  if (usersWithDayOffs.length > 0) {
    console.log('\n   📌 Sample Day Off Configurations:');
    usersWithDayOffs.slice(0, 5).forEach(emp => {
      console.log(`      • ${emp.name} (${emp.id}): ${emp.dayOffs.join(', ')}`);
    });
    if (usersWithDayOffs.length > 5) {
      console.log(`      ... and ${usersWithDayOffs.length - 5} more`);
    }
  }
  
  // STEP 4: Generate schedules for entire 2026
  console.log('\n🗓️ STEP 4: Generating schedules for 2026...');
  const startDate = new Date('2026-01-01T00:00:00');
  const endDate = new Date('2026-12-31T23:59:59');
  
  let totalGenerated = 0;
  let dayOffCount = 0;
  let workDayCount = 0;
  
  users.forEach((user, userIndex) => {
    if (!user.id) return;
    
    let userGenerated = 0;
    let userDayOffs = 0;
    let userWorkDays = 0;
    
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      
      // Use the SHARED rotation logic that respects day off configurations
      const expectedShift = calculateExpectedShift(dateStr, user.id, 0, 0);
      
      // Create schedule entry
      addSchedule({
        employeeId: user.id,
        employeeName: user.name || user.fullName || 'Unknown',
        department: user.department || 'Unknown',
        position: user.position || 'Unknown',
        date: dateStr,
        shift: expectedShift.shift,
        startTime: expectedShift.shift === 'Off' ? '-' : (expectedShift.shift === 'Day' ? '08:00' : '22:00'),
        endTime: expectedShift.shift === 'Off' ? '-' : (expectedShift.shift === 'Day' ? '17:00' : '07:00'),
        status: expectedShift.shift === 'Off' ? 'off' : 'pending',
        createdAt: new Date().toISOString(),
        createdBy: 'System - Schedule Regeneration'
      });
      
      userGenerated++;
      totalGenerated++;
      
      if (expectedShift.shift === 'Off') {
        userDayOffs++;
        dayOffCount++;
      } else {
        userWorkDays++;
        workDayCount++;
      }
    }
    
    // Log progress every 10 employees
    if ((userIndex + 1) % 10 === 0) {
      console.log(`   ⏳ Progress: ${userIndex + 1}/${users.length} employees processed...`);
    }
  });
  
  console.log(`   ✅ Generated ${totalGenerated} schedule entries`);
  console.log(`      • ${workDayCount} work days`);
  console.log(`      • ${dayOffCount} day offs`);
  
  // STEP 5: Verification
  console.log('\n✅ STEP 5: Verification...');
  const finalSchedules = getAllSchedules();
  console.log(`   ✅ Total schedules in storage: ${finalSchedules.length}`);
  
  // Check Angelo Delacruz specifically
  const angeloSchedules = finalSchedules.filter(s => s.employeeId === 'U001');
  if (angeloSchedules.length > 0) {
    const angeloDayOffs = getEmployeeDayOffs('U001');
    const januarySchedules = angeloSchedules.filter(s => s.date.startsWith('2026-01'));
    const mondaySchedules = januarySchedules.filter(s => {
      const date = new Date(s.date + 'T12:00:00');
      return date.getDay() === 1; // Monday
    });
    
    console.log('\n   📌 Angelo Delacruz (U001) Verification:');
    console.log(`      • Configured Day Offs: ${angeloDayOffs.join(', ')}`);
    console.log(`      • Total January Schedules: ${januarySchedules.length}`);
    console.log(`      • January Mondays: ${mondaySchedules.length}`);
    console.log(`      • Monday Schedule Status:`);
    mondaySchedules.slice(0, 4).forEach(s => {
      console.log(`         ${s.date}: ${s.shift} (${s.status})`);
    });
  }
  
  console.log('\n💊 ═══════════════════════════════════════════════════');
  console.log('💊  COMPLETE SCHEDULE REGENERATION - COMPLETED');
  console.log('💊 ═══════════════════════════════════════════════════');
  console.log('\n📋 NEXT STEPS:');
  console.log('   1. ✅ REFRESH THE PAGE (Press F5)');
  console.log('   2. ✅ Check "My Schedule" page');
  console.log('   3. ✅ Verify NO "Swapped Shift" badges');
  console.log('   4. ✅ Verify day offs match configurations');
  console.log('\n💊 ═══════════════════════════════════════════════════');
}

// Make function available globally in console
if (typeof window !== 'undefined') {
  (window as any).completeScheduleRegeneration = completeScheduleRegeneration;
  console.log('✅ [COMPLETE REGENERATION] Function loaded: completeScheduleRegeneration()');
}
