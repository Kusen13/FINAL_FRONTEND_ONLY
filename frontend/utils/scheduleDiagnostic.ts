/**
 * ═══════════════════════════════════════════════════════════
 * 🔍 SCHEDULE DIAGNOSTIC TOOL
 * ═══════════════════════════════════════════════════════════
 * 
 * PURPOSE:
 * - Diagnose schedule vs day off configuration mismatches
 * - Identify employees with incorrect schedules
 * - Provide fix recommendations
 */

import { getAllDayOffConfigs, getEmployeeDayOffs } from './dayOffStorage';
import { getAllSchedules } from './attendanceStorage';
import { getAllUsers } from './userStorage';

export interface DiagnosticResult {
  employeeId: string;
  employeeName: string;
  configuredDayOffs: string[];
  scheduleIssues: Array<{
    date: string;
    dayOfWeek: string;
    scheduledShift: string;
    expectedShift: string;
    issue: string;
  }>;
}

/**
 * Run comprehensive schedule diagnostic
 */
export function runScheduleDiagnostic(): DiagnosticResult[] {
  console.log('🔍 ═══════════════════════════════════════════════════');
  console.log('🔍  SCHEDULE DIAGNOSTIC - STARTING');
  console.log('🔍 ═══════════════════════════════════════════════════');
  
  const users = getAllUsers();
  const schedules = getAllSchedules();
  const dayOffConfigs = getAllDayOffConfigs();
  const results: DiagnosticResult[] = [];
  
  // Log day off configurations
  console.log('\n📋 DAY OFF CONFIGURATIONS:');
  dayOffConfigs.forEach(config => {
    if (config.employeeIds.length > 0) {
      console.log(`   ${config.day}: ${config.employeeIds.length} employees`);
    }
  });
  
  // Check each employee
  users.forEach(user => {
    if (!user.id) return;
    
    const configuredDayOffs = getEmployeeDayOffs(user.id);
    const employeeSchedules = schedules.filter(s => s.employeeId === user.id);
    const issues: DiagnosticResult['scheduleIssues'] = [];
    
    // Check each schedule against day off configuration
    employeeSchedules.forEach(schedule => {
      const date = new Date(schedule.date + 'T12:00:00');
      const dayOfWeek = date.getDay();
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dayName = dayNames[dayOfWeek];
      
      // Check if this day should be off
      const shouldBeOff = configuredDayOffs.includes(dayName);
      const isOff = schedule.shift.toLowerCase() === 'off' || schedule.status === 'off';
      
      // Detect mismatches
      if (shouldBeOff && !isOff) {
        issues.push({
          date: schedule.date,
          dayOfWeek: dayName,
          scheduledShift: schedule.shift,
          expectedShift: 'Off',
          issue: `Should be OFF (configured day off) but scheduled as ${schedule.shift}`
        });
      } else if (!shouldBeOff && isOff) {
        issues.push({
          date: schedule.date,
          dayOfWeek: dayName,
          scheduledShift: 'Off',
          expectedShift: 'Day/Night',
          issue: `Should be working but scheduled as OFF`
        });
      }
    });
    
    if (issues.length > 0 || configuredDayOffs.length > 0) {
      results.push({
        employeeId: user.id,
        employeeName: user.name || user.fullName || 'Unknown',
        configuredDayOffs,
        scheduleIssues: issues
      });
    }
  });
  
  // Log results
  console.log('\n📊 DIAGNOSTIC RESULTS:');
  console.log(`   Total Employees Checked: ${users.length}`);
  console.log(`   Employees with Day Off Configs: ${results.length}`);
  console.log(`   Employees with Schedule Issues: ${results.filter(r => r.scheduleIssues.length > 0).length}`);
  
  // Show detailed issues
  results.forEach(result => {
    if (result.scheduleIssues.length > 0) {
      console.log(`\n❌ ${result.employeeName} (${result.employeeId}):`);
      console.log(`   Configured Day Offs: ${result.configuredDayOffs.join(', ') || 'None'}`);
      console.log(`   Schedule Issues: ${result.scheduleIssues.length}`);
      result.scheduleIssues.slice(0, 3).forEach(issue => {
        console.log(`      • ${issue.date} (${issue.dayOfWeek}): ${issue.issue}`);
      });
      if (result.scheduleIssues.length > 3) {
        console.log(`      ... and ${result.scheduleIssues.length - 3} more issues`);
      }
    }
  });
  
  console.log('\n🔍 ═══════════════════════════════════════════════════');
  console.log('🔍  SCHEDULE DIAGNOSTIC - COMPLETED');
  console.log('🔍 ═══════════════════════════════════════════════════');
  
  return results;
}

/**
 * Quick check if there are any schedule issues
 */
export function hasScheduleIssues(): boolean {
  const results = runScheduleDiagnostic();
  return results.some(r => r.scheduleIssues.length > 0);
}

/**
 * Get total count of schedule issues across all employees
 */
export function getTotalIssueCount(): number {
  const results = runScheduleDiagnostic();
  return results.reduce((total, r) => total + r.scheduleIssues.length, 0);
}

// Make diagnostic available globally in console
if (typeof window !== 'undefined') {
  (window as any).runScheduleDiagnostic = runScheduleDiagnostic;
  (window as any).hasScheduleIssues = hasScheduleIssues;
  (window as any).getTotalIssueCount = getTotalIssueCount;
}
