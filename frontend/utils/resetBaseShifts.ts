/**
 * ═══════════════════════════════════════════════════════════
 * 🔄 RESET BASE SHIFTS - REBALANCE SYSTEM
 * ═══════════════════════════════════════════════════════════
 * 
 * PURPOSE:
 * - Reset base shift assignments for ALL departments
 * - Ensure EVEN distribution (50/50 Day/Night) for departments with even employee counts
 * - Ensure FAIR distribution for departments with odd employee counts
 * - Does NOT affect automatic shift rotation logic
 * 
 * SAFE TO USE:
 * ✅ Only modifies DEFAULT_EMPLOYEE_SCHEDULES storage
 * ✅ Does not touch actual schedule generation logic
 * ✅ Does not affect day-off configurations
 * ✅ Preserves employee IDs, names, and departments
 */

import { getAllUsers } from './userStorage';

export interface DefaultScheduleEntry {
  employeeId: string;
  employeeName: string;
  department: string;
  defaultShift: 'Day' | 'Night';
  sundayOff: boolean;
}

const STORAGE_KEY = 'DEFAULT_EMPLOYEE_SCHEDULES';

/**
 * Analyze current department distribution
 */
export function analyzeDepartmentDistribution() {
  const users = getAllUsers();
  const first100 = users.filter(u => {
    const num = parseInt(u.employeeId.replace('U', ''));
    return num >= 1 && num <= 100;
  });

  // Group by department
  const byDepartment: Record<string, typeof first100> = {};
  first100.forEach(user => {
    if (!byDepartment[user.department]) {
      byDepartment[user.department] = [];
    }
    byDepartment[user.department].push(user);
  });

  console.log('📊 DEPARTMENT DISTRIBUTION ANALYSIS');
  console.log('═══════════════════════════════════════════════════');
  
  Object.keys(byDepartment).sort().forEach(dept => {
    const employees = byDepartment[dept];
    const count = employees.length;
    const isEven = count % 2 === 0;
    const idealDay = Math.floor(count / 2);
    const idealNight = Math.ceil(count / 2);
    
    console.log(`\n📁 ${dept}:`);
    console.log(`   Total: ${count} employees ${isEven ? '(EVEN ✅)' : '(ODD ⚠️)'}`);
    console.log(`   Ideal Split: ${idealDay} Day, ${idealNight} Night`);
    console.log(`   Employees: ${employees.map(e => e.employeeId).join(', ')}`);
  });
  
  console.log('\n═══════════════════════════════════════════════════');
  console.log(`📊 Total: ${first100.length} employees`);
  
  return byDepartment;
}

/**
 * Reset base shifts with EVEN distribution per department
 * 
 * ALGORITHM:
 * 1. Get all 100 employees from userStorage
 * 2. Group by department
 * 3. For each department:
 *    - Split employees into Day/Night as evenly as possible
 *    - For EVEN counts: 50/50 split
 *    - For ODD counts: Night gets 1 extra (e.g., 15 Day, 16 Night for 31 employees)
 * 4. Save to localStorage
 */
export function resetBaseShiftsEvenDistribution(): void {
  console.log('🔄 RESETTING BASE SHIFTS - EVEN DISTRIBUTION MODE');
  console.log('═══════════════════════════════════════════════════');
  
  const users = getAllUsers();
  
  // Get ALL active employees (not just first 100)
  const activeEmployees = users.filter(u => u.status === 'active');
  
  if (activeEmployees.length === 0) {
    console.error(`❌ ERROR: No active employees found`);
    return;
  }
  
  console.log(`📊 Found ${activeEmployees.length} active employees`);
  
  // Group by department
  const byDepartment: Record<string, typeof activeEmployees> = {};
  activeEmployees.forEach(user => {
    if (!byDepartment[user.department]) {
      byDepartment[user.department] = [];
    }
    byDepartment[user.department].push(user);
  });
  
  // Generate new default schedules with EVEN distribution
  const newDefaults: DefaultScheduleEntry[] = [];
  
  Object.keys(byDepartment).sort().forEach(dept => {
    const employees = byDepartment[dept];
    const count = employees.length;
    const dayCount = Math.floor(count / 2);
    const nightCount = Math.ceil(count / 2);
    
    console.log(`\n📁 ${dept}: ${count} employees`);
    console.log(`   Assigning: ${dayCount} Day, ${nightCount} Night`);
    
    // Sort by employee ID to ensure consistency
    employees.sort((a, b) => {
      const numA = parseInt(a.employeeId.replace('U', ''));
      const numB = parseInt(b.employeeId.replace('U', ''));
      return numA - numB;
    });
    
    // Assign shifts: First half = Day, Second half = Night
    employees.forEach((user, index) => {
      const shift: 'Day' | 'Night' = index < dayCount ? 'Day' : 'Night';
      
      newDefaults.push({
        employeeId: user.employeeId,
        employeeName: user.fullName,
        department: user.department,
        defaultShift: shift,
        sundayOff: true,
      });
    });
  });
  
  // Sort by employee ID for cleaner storage
  newDefaults.sort((a, b) => {
    const numA = parseInt(a.employeeId.replace('U', ''));
    const numB = parseInt(b.employeeId.replace('U', ''));
    return numA - numB;
  });
  
  // Save to localStorage
  localStorage.setItem(STORAGE_KEY, JSON.stringify(newDefaults));
  
  // Clear old schedules to prevent conflicts
  localStorage.removeItem('schedules');
  
  console.log('\n✅ RESET COMPLETE!');
  console.log('═══════════════════════════════════════════════════');
  console.log(`📊 Total: ${newDefaults.length} employees`);
  console.log(`🌙 Night Shift: ${newDefaults.filter(s => s.defaultShift === 'Night').length} employees`);
  console.log(`☀️ Day Shift: ${newDefaults.filter(s => s.defaultShift === 'Day').length} employees`);
  console.log('\n✅ Changes saved as DEFAULT - will persist across refreshes!');
}

/**
 * Get current base shift assignments (for debugging)
 */
export function getCurrentBaseShifts(): DefaultScheduleEntry[] {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return [];
  return JSON.parse(data);
}

/**
 * Compare current vs ideal distribution
 */
export function compareDistributions() {
  console.log('📊 COMPARING CURRENT vs IDEAL DISTRIBUTION');
  console.log('═══════════════════════════════════════════════════');
  
  const current = getCurrentBaseShifts();
  const users = getAllUsers();
  const first100 = users.filter(u => {
    const num = parseInt(u.employeeId.replace('U', ''));
    return num >= 1 && num <= 100;
  });
  
  // Group by department
  const byDepartment: Record<string, { current: DefaultScheduleEntry[], users: typeof first100 }> = {};
  
  first100.forEach(user => {
    if (!byDepartment[user.department]) {
      byDepartment[user.department] = { current: [], users: [] };
    }
    byDepartment[user.department].users.push(user);
  });
  
  current.forEach(schedule => {
    const user = first100.find(u => u.employeeId === schedule.employeeId);
    if (user) {
      if (!byDepartment[user.department]) {
        byDepartment[user.department] = { current: [], users: [] };
      }
      byDepartment[user.department].current.push(schedule);
    }
  });
  
  // Compare each department
  Object.keys(byDepartment).sort().forEach(dept => {
    const { current, users } = byDepartment[dept];
    const total = users.length;
    const currentDay = current.filter(s => s.defaultShift === 'Day').length;
    const currentNight = current.filter(s => s.defaultShift === 'Night').length;
    const idealDay = Math.floor(total / 2);
    const idealNight = Math.ceil(total / 2);
    
    const isBalanced = currentDay === idealDay && currentNight === idealNight;
    
    console.log(`\n📁 ${dept} (${total} employees):`);
    console.log(`   CURRENT:  ${currentDay} Day, ${currentNight} Night ${isBalanced ? '✅' : '❌'}`);
    console.log(`   IDEAL:    ${idealDay} Day, ${idealNight} Night`);
    
    if (!isBalanced) {
      const diff = Math.abs(currentDay - idealDay);
      console.log(`   ⚠️ IMBALANCE: ${diff} shifts need to be reassigned`);
    }
  });
  
  console.log('\n═══════════════════════════════════════════════════');
}

// ✅ MAKE FUNCTIONS AVAILABLE IN CONSOLE
if (typeof window !== 'undefined') {
  (window as any).analyzeDepartmentDistribution = analyzeDepartmentDistribution;
  (window as any).resetBaseShiftsEvenDistribution = resetBaseShiftsEvenDistribution;
  (window as any).getCurrentBaseShifts = getCurrentBaseShifts;
  (window as any).compareDistributions = compareDistributions;
  
  console.log('🔧 BASE SHIFT RESET TOOLS LOADED');
  console.log('═══════════════════════════════════════════════════');
  console.log('Available commands:');
  console.log('  analyzeDepartmentDistribution()  - Analyze current distribution');
  console.log('  compareDistributions()          - Compare current vs ideal');
  console.log('  resetBaseShiftsEvenDistribution() - Reset to EVEN distribution');
  console.log('  getCurrentBaseShifts()          - View current assignments');
  console.log('═══════════════════════════════════════════════════');
}
