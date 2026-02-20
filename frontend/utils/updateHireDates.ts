/**
 * 🔧 UTILITY: Update All Employee Hire Dates to March 2026 onwards
 * 
 * This script updates all employee hire dates in localStorage
 * Run this ONCE to migrate all hire dates to 2026
 */

import { getAllUsers, saveAllUsers } from './userStorage';

export function updateAllHireDatesTo2026(): void {
  console.log('🔧 Starting hire date migration to 2026...');
  
  const users = getAllUsers();
  let updatedCount = 0;
  
  const updatedUsers = users.map((user, index) => {
    // Calculate new hire date
    // Distribute employees across March-December 2026
    const monthIndex = (index % 10) + 3; // 3-12 (March to December)
    const day = ((index % 28) + 1).toString().padStart(2, '0'); // 01-28
    const month = monthIndex.toString().padStart(2, '0');
    
    const newHireDate = `2026-${month}-${day}`;
    
    // Update hire date and created date
    if (user.hireDate !== newHireDate) {
      updatedCount++;
      return {
        ...user,
        hireDate: newHireDate,
        createdDate: newHireDate
      };
    }
    
    return user;
  });
  
  // Save updated users
  saveAllUsers(updatedUsers);
  
  console.log(`✅ Migration complete! Updated ${updatedCount} employees.`);
  console.log(`📅 All hire dates now range from March 2026 to December 2026`);
}

// Auto-run on import (for manual execution)
if (typeof window !== 'undefined') {
  // Make it available globally for console access
  (window as any).updateHireDates2026 = updateAllHireDatesTo2026;
  console.log('💡 Run updateHireDates2026() in console to migrate all hire dates');
}
