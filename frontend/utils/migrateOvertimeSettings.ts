/**
 * OVERTIME SETTINGS MIGRATION SCRIPT
 * Migrates old "Holiday OT" and "Holiday Rate Multiplier" to new structure:
 * - Regular Holiday (2.0x)
 * - Special Holiday (1.3x)
 * - Night Shift (0.10)
 */

import { getSystemSettings, saveSystemSettings } from './systemSettingsStorage';

export function migrateOvertimeSettings() {
  console.log('🔄 Starting Overtime Settings Migration...');
  
  const settings = getSystemSettings();
  const oldStructure = settings.payroll.overtimeMultipliers as any;
  
  // Check if migration is needed OR if new fields are missing
  const needsMigration = 
    'holiday' in oldStructure || 
    'holidayRateMultiplier' in settings.payroll ||
    !('regularHoliday' in oldStructure) ||
    !('specialHoliday' in oldStructure) ||
    oldStructure.nightShift === 1.375 || // Old wrong value
    oldStructure.nightShift > 1; // Any value > 1 is likely wrong
  
  if (needsMigration) {
    console.log('📦 Old structure detected or missing fields. Migrating...');
    
    // Get old values with fallbacks
    const oldHolidayValue = oldStructure.holiday || 2.0;
    const oldHolidayRateMultiplier = (settings.payroll as any).holidayRateMultiplier || 2.0;
    
    // Create new structure with guaranteed values
    const migratedSettings = {
      ...settings,
      payroll: {
        ...settings.payroll,
        overtimeMultipliers: {
          regular: oldStructure.regular ?? 1.25,
          restDay: oldStructure.restDay ?? 1.3,
          regularHoliday: oldStructure.regularHoliday ?? oldHolidayRateMultiplier ?? 2.0,
          specialHoliday: oldStructure.specialHoliday ?? 1.3,
          nightShift: (oldStructure.nightShift > 1 ? 0.10 : (oldStructure.nightShift ?? 0.10))
        }
      }
    };
    
    // Remove old fields if they exist
    delete (migratedSettings.payroll as any).holidayRateMultiplier;
    delete (migratedSettings.payroll.overtimeMultipliers as any).holiday;
    
    // Save migrated settings
    const success = saveSystemSettings(migratedSettings);
    
    if (success) {
      console.log('✅ Migration successful!');
      console.log('   Regular Holiday:', migratedSettings.payroll.overtimeMultipliers.regularHoliday);
      console.log('   Special Holiday:', migratedSettings.payroll.overtimeMultipliers.specialHoliday);
      console.log('   Night Shift:', migratedSettings.payroll.overtimeMultipliers.nightShift);
      
      return true;
    } else {
      console.error('❌ Migration failed!');
      return false;
    }
  } else {
    console.log('✅ Already using new structure with all fields. No migration needed.');
    
    // Even if no migration needed, ensure all fields are present
    const hasAllFields = 
      'regularHoliday' in oldStructure &&
      'specialHoliday' in oldStructure &&
      oldStructure.nightShift <= 1;
    
    if (!hasAllFields) {
      console.log('⚠️ Some fields missing, ensuring defaults...');
      const ensuredSettings = {
        ...settings,
        payroll: {
          ...settings.payroll,
          overtimeMultipliers: {
            regular: oldStructure.regular ?? 1.25,
            restDay: oldStructure.restDay ?? 1.3,
            regularHoliday: oldStructure.regularHoliday ?? 2.0,
            specialHoliday: oldStructure.specialHoliday ?? 1.3,
            nightShift: oldStructure.nightShift ?? 0.10
          }
        }
      };
      saveSystemSettings(ensuredSettings);
    }
    
    return true;
  }
}

/**
 * Force refresh overtime rates in localStorage to match System Settings
 */
export function syncOvertimeRatesWithSystemSettings() {
  console.log('🔄 Syncing overtime rates with System Settings...');
  
  const settings = getSystemSettings();
  const multipliers = settings.payroll.overtimeMultipliers;
  
  // Update overtime rates
  const syncedOTRates = [
    { 
      id: 'regular-ot', 
      name: 'Regular Overtime', 
      multiplier: multipliers.regular, 
      description: 'Work beyond 8 hours on regular workday', 
      isActive: true 
    },
    { 
      id: 'restday-ot', 
      name: 'Rest Day Overtime', 
      multiplier: multipliers.restDay, 
      description: 'Work on rest day', 
      isActive: true 
    },
    { 
      id: 'regular-holiday', 
      name: 'Regular Holiday', 
      multiplier: multipliers.regularHoliday, 
      description: 'Work on regular holiday', 
      isActive: true 
    },
    { 
      id: 'special-holiday', 
      name: 'Special Holiday', 
      multiplier: multipliers.specialHoliday, 
      description: 'Work on special non-working holiday', 
      isActive: true 
    },
    { 
      id: 'night-differential', 
      name: 'Night Differential', 
      multiplier: multipliers.nightShift, 
      description: 'Work between 10:00 PM - 6:00 AM (additional 10% only)', 
      isActive: true 
    }
  ];
  
  localStorage.setItem('payroll_overtime_rates', JSON.stringify(syncedOTRates));
  
  console.log('✅ Overtime rates synced successfully:', multipliers);
  
  return syncedOTRates;
}
