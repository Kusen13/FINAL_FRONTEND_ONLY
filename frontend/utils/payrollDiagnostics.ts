/**
 * 🔍 PAYROLL DIAGNOSTICS - Debug Helper
 * 
 * Run this in browser console to see why employees are not being computed
 */

import { getAllUsers } from './userStorage';
import { getSalaryConfig } from './payrollStorage';

export function runPayrollDiagnostics() {
  console.log('🔍 ===== PAYROLL DIAGNOSTICS =====\n');
  
  const allUsers = getAllUsers();
  console.log(`📊 Total users in system: ${allUsers.length}\n`);
  
  // Active users (all roles - admin, hr, accounting, employee)
  const activeUsers = allUsers.filter(u => u.status === 'active');
  console.log(`✅ Active users (status='active', all roles): ${activeUsers.length}\n`);
  
  // Show role breakdown
  const roleBreakdown = activeUsers.reduce((acc, u) => {
    acc[u.role] = (acc[u.role] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  console.log('📋 Role breakdown:');
  Object.entries(roleBreakdown).forEach(([role, count]) => {
    console.log(`   ${role}: ${count}`);
  });
  console.log('\n');
  
  // Inactive users
  const inactiveUsers = allUsers.filter(u => u.status !== 'active');
  if (inactiveUsers.length > 0) {
    console.log(`❌ Inactive users: ${inactiveUsers.length}`);
    console.table(inactiveUsers.map(u => ({
      ID: u.id,
      Name: u.fullName,
      Status: u.status,
      Role: u.role
    })));
    console.log('\n');
  }
  
  // Check salary configurations for active users
  console.log('💰 SALARY CONFIGURATION CHECK:\n');
  
  const withSalaryConfig: any[] = [];
  const withBasicSalary: any[] = [];
  const noSalary: any[] = [];
  
  activeUsers.forEach(user => {
    const salaryConfig = getSalaryConfig(user.id);
    
    if (salaryConfig) {
      withSalaryConfig.push({
        ID: user.id,
        Name: user.fullName,
        Role: user.role,
        'Monthly Salary': `₱${salaryConfig.basicSalary.toLocaleString()}`,
        'Daily Rate': `₱${salaryConfig.dailyRate.toLocaleString()}`,
        'Hourly Rate': `₱${salaryConfig.hourlyRate.toLocaleString()}`,
        Source: 'Salary Config ✅'
      });
    } else if (user.basicSalary) {
      const monthlySalary = parseFloat(user.basicSalary);
      withBasicSalary.push({
        ID: user.id,
        Name: user.fullName,
        Role: user.role,
        'Monthly Salary': `₱${monthlySalary.toLocaleString()}`,
        'Daily Rate': `₱${(monthlySalary / 26).toLocaleString()}`,
        'Hourly Rate': `₱${(monthlySalary / 26 / 8).toLocaleString()}`,
        Source: 'User.basicSalary ⚠️'
      });
    } else {
      noSalary.push({
        ID: user.id,
        Name: user.fullName,
        Role: user.role,
        Status: user.status,
        'Has basicSalary?': user.basicSalary || 'NO',
        Problem: '❌ NO SALARY DATA'
      });
    }
  });
  
  // Display results
  if (withSalaryConfig.length > 0) {
    console.log(`✅ Users with Salary Config: ${withSalaryConfig.length}`);
    console.table(withSalaryConfig);
    console.log('\n');
  }
  
  if (withBasicSalary.length > 0) {
    console.log(`⚠️ Users with basicSalary field (no config): ${withBasicSalary.length}`);
    console.table(withBasicSalary);
    console.log('\n');
  }
  
  if (noSalary.length > 0) {
    console.log(`❌ Users WITHOUT salary data: ${noSalary.length}`);
    console.log('⚠️ THESE USERS WILL BE SKIPPED IN PAYROLL COMPUTATION!');
    console.table(noSalary);
    console.log('\n');
    console.log('📝 SOLUTION: Go to Accounting Dashboard → Employee Salary Management');
    console.log('   and add salary configurations for these users.\n');
  }
  
  // Summary
  console.log('📊 ===== SUMMARY =====');
  console.log(`Total Active Users: ${activeUsers.length}`);
  console.log(`✅ Will be computed: ${withSalaryConfig.length + withBasicSalary.length}`);
  console.log(`❌ Will be skipped: ${noSalary.length}`);
  console.log('\n');
  
  if (noSalary.length > 0) {
    console.log('⚠️ ACTION REQUIRED:');
    console.log('Add salary configurations for the following users:');
    noSalary.forEach(user => {
      console.log(`  - ${user.Name} (${user.ID}) - Role: ${user.Role}`);
    });
  } else {
    console.log('✅ All active users have salary data!');
  }
  
  console.log('\n🔍 ===== END DIAGNOSTICS =====');
  
  return {
    totalUsers: allUsers.length,
    activeUsers: activeUsers.length,
    withSalaryConfig: withSalaryConfig.length,
    withBasicSalary: withBasicSalary.length,
    noSalary: noSalary.length,
    usersWillBeComputed: withSalaryConfig.length + withBasicSalary.length,
    usersWillBeSkipped: noSalary.length,
    missingUsers: noSalary.map(e => ({ id: e.ID, name: e.Name, role: e.Role })),
    roleBreakdown
  };
}

// Make it available globally in console
if (typeof window !== 'undefined') {
  (window as any).runPayrollDiagnostics = runPayrollDiagnostics;
}
