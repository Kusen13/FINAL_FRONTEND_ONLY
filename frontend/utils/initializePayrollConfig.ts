// Initialize Payroll Configuration with default values
// This ensures data is always available even if user hasn't visited Payroll Config page
// ✅ NOW SYNCS WITH SYSTEM SETTINGS - Changes in System Settings automatically reflect here!

export function initializePayrollConfig() {
  const hasLeaveTypes = localStorage.getItem('payroll_leave_types');
  const hasOvertimeRates = localStorage.getItem('payroll_overtime_rates');
  const hasHolidays = localStorage.getItem('payroll_holidays');
  const hasAttendanceConfig = localStorage.getItem('payroll_attendance_config');

  // Default Leave Types (6 types)
  if (!hasLeaveTypes) {
    const defaultLeaveTypes = [
      { id: 'sick-leave', name: 'Sick Leave', isPaid: true, maxDaysPerYear: 5, accrualRate: 0.42, requiresApproval: true, description: 'For illness or medical appointments', color: '#f97316' }, // ✅ ORANGE - Changed to 5 days
      { id: 'vacation-leave', name: 'Vacation Leave', isPaid: true, maxDaysPerYear: 5, accrualRate: 0.42, requiresApproval: true, description: 'For rest and recreation', color: '#3b82f6' }, // ✅ BLUE - Changed to 5 days
      { id: 'emergency-leave', name: 'Emergency Leave', isPaid: true, maxDaysPerYear: 5, requiresApproval: true, description: 'For unforeseen emergencies', color: '#ef4444' }, // ✅ RED - Already 5 days
      
      // ✅ Maternity Leave - Only Normal Delivery (105 days)
      { id: 'maternity-normal', name: 'Maternity Leave (Normal Delivery)', isPaid: true, maxDaysPerYear: 105, requiresApproval: true, description: 'Normal Delivery / C-Section — 105 days with pay (SSS)', color: '#ec4899' }, // ✅ PINK
      
      { id: 'paternity-leave', name: 'Paternity Leave', isPaid: true, maxDaysPerYear: 7, requiresApproval: true, description: 'For male employees (7 days)', color: '#8b5cf6' }, // ✅ VIOLET
      { id: 'unpaid-leave', name: 'Unpaid Leave', isPaid: false, maxDaysPerYear: 365, requiresApproval: true, description: 'Leave without pay', color: '#6b7280' }
    ];
    localStorage.setItem('payroll_leave_types', JSON.stringify(defaultLeaveTypes));
    console.log('✅ Initialized 6 default leave types (Sick=5, Vacation=5, Emergency=5)');
  } else {
    // ✅ MIGRATION: Always check and clean up old maternity types
    const types = JSON.parse(hasLeaveTypes);
    const maternityTypes = types.filter((lt: any) => 
      lt.name.toLowerCase().includes('maternity')
    );
    
    // If we have more than 1 maternity type, clean up
    if (maternityTypes.length > 1) {
      console.log(`🔄 MIGRATION: Found ${maternityTypes.length} maternity types. Cleaning up...`);
      
      // Remove Solo Parent and Miscarriage
      const cleanedTypes = types.filter((lt: any) => 
        !lt.name.toLowerCase().includes('solo parent') &&
        !lt.name.toLowerCase().includes('miscarriage')
      );
      
      // Ensure Normal Delivery exists
      const hasNormalDelivery = cleanedTypes.some((lt: any) => 
        lt.name === 'Maternity Leave (Normal Delivery)'
      );
      
      if (!hasNormalDelivery) {
        cleanedTypes.push({
          id: 'maternity-normal',
          name: 'Maternity Leave (Normal Delivery)',
          isPaid: true,
          maxDaysPerYear: 105,
          requiresApproval: true,
          description: 'Normal Delivery / C-Section — 105 days with pay (SSS)',
          color: '#ec4899'
        });
      }
      
      localStorage.setItem('payroll_leave_types', JSON.stringify(cleanedTypes));
      console.log('✅ MIGRATION COMPLETE: Now showing only 1 maternity type (Normal Delivery)');
    }
    
    // ✅ NEW MIGRATION: Update leave credits to 5/5/5 (from old 15/15/5)
    const needsLeaveUpdate = types.some((lt: any) => 
      (lt.name.toLowerCase().includes('sick') && lt.maxDaysPerYear === 15) ||
      (lt.name.toLowerCase().includes('vacation') && lt.maxDaysPerYear === 15)
    );
    
    if (needsLeaveUpdate) {
      console.log('🔄 MIGRATION: Updating leave credits from 15/15/5 to 5/5/5...');
      
      const updatedTypes = types.map((lt: any) => {
        if (lt.name.toLowerCase().includes('sick') && lt.maxDaysPerYear === 15) {
          console.log(`  • Sick Leave: 15 days → 5 days`);
          return { ...lt, maxDaysPerYear: 5, accrualRate: 0.42 };
        }
        if (lt.name.toLowerCase().includes('vacation') && lt.maxDaysPerYear === 15) {
          console.log(`  • Vacation Leave: 15 days → 5 days`);
          return { ...lt, maxDaysPerYear: 5, accrualRate: 0.42 };
        }
        return lt;
      });
      
      localStorage.setItem('payroll_leave_types', JSON.stringify(updatedTypes));
      console.log('✅ MIGRATION COMPLETE: Leave credits updated to 5/5/5 (Total: 15 days/year)');
    }
  }
  // ❌ REMOVED: Color migration - This was overriding user's custom colors!
  // Now, once leave types are created, HR can customize colors freely without being reset

  // Default Overtime Rates (5 rates) - Synced with System Settings
  // ✅ ALWAYS sync with System Settings to ensure consistency
  const systemSettings = localStorage.getItem('payroll_system_settings');
  let multipliers = {
    regular: 1.25,
    restDay: 1.3,
    regularHoliday: 2.0,
    specialHoliday: 1.3,
    nightShift: 0.10
  };
  
  if (systemSettings) {
    try {
      const settings = JSON.parse(systemSettings);
      multipliers = settings.payroll.overtimeMultipliers;
    } catch (e) {
      console.warn('Failed to parse system settings, using defaults');
    }
  }

  // Initialize or update overtime rates with System Settings values
  const syncedOTRates = [
    { id: 'regular-ot', name: 'Regular Overtime', multiplier: multipliers.regular, description: 'Work beyond 8 hours on regular workday', isActive: true },
    { id: 'restday-ot', name: 'Rest Day Overtime', multiplier: multipliers.restDay, description: 'Work on rest day', isActive: true },
    { id: 'regular-holiday', name: 'Regular Holiday', multiplier: multipliers.regularHoliday, description: 'Work on regular holiday', isActive: true },
    { id: 'special-holiday', name: 'Special Holiday', multiplier: multipliers.specialHoliday, description: 'Work on special non-working holiday', isActive: true },
    { id: 'night-differential', name: 'Night Differential', multiplier: multipliers.nightShift, description: 'Work between 10:00 PM - 6:00 AM (additional 10% only)', isActive: true }
  ];
  
  localStorage.setItem('payroll_overtime_rates', JSON.stringify(syncedOTRates));
  console.log('✅ Synced overtime rates with System Settings:', multipliers);

  // Default Philippine Holidays 2025 (16 holidays)
  if (!hasHolidays) {
    const defaultHolidays = [
      { id: 'ny2025', name: 'New Year\'s Day', date: '2025-01-01', category: 'regular', payMultiplier: 2.0 },
      { id: 'cny2025', name: 'Chinese New Year', date: '2025-01-29', category: 'special-nonworking', payMultiplier: 1.3 },
      { id: 'edsa2025', name: 'EDSA People Power Revolution Anniversary', date: '2025-02-25', category: 'special-working', payMultiplier: 1.0 },
      { id: 'araw2025', name: 'Araw ng Kagitingan', date: '2025-04-09', category: 'regular', payMultiplier: 2.0 },
      { id: 'mt2025', name: 'Maundy Thursday', date: '2025-04-17', category: 'regular', payMultiplier: 2.0 },
      { id: 'gf2025', name: 'Good Friday', date: '2025-04-18', category: 'regular', payMultiplier: 2.0 },
      { id: 'bs2025', name: 'Black Saturday', date: '2025-04-19', category: 'special-nonworking', payMultiplier: 1.3 },
      { id: 'labor2025', name: 'Labor Day', date: '2025-05-01', category: 'regular', payMultiplier: 2.0 },
      { id: 'ind2025', name: 'Independence Day', date: '2025-06-12', category: 'regular', payMultiplier: 2.0 },
      { id: 'eidfitr2025', name: 'Eid al-Fitr', date: '2025-06-28', category: 'islamic', payMultiplier: 1.3 },
      { id: 'ninoy2025', name: 'Ninoy Aquino Day', date: '2025-08-21', category: 'special-nonworking', payMultiplier: 1.3 },
      { id: 'heroes2025', name: 'National Heroes Day', date: '2025-08-25', category: 'regular', payMultiplier: 2.0 },
      { id: 'bonifacio2025', name: 'Bonifacio Day', date: '2025-11-30', category: 'regular', payMultiplier: 2.0 },
      { id: 'xmas2025', name: 'Christmas Day', date: '2025-12-25', category: 'regular', payMultiplier: 2.0 },
      { id: 'rizal2025', name: 'Rizal Day', date: '2025-12-30', category: 'regular', payMultiplier: 2.0 },
      { id: 'nye2025', name: 'New Year\'s Eve', date: '2025-12-31', category: 'special-nonworking', payMultiplier: 1.3 }
    ];
    localStorage.setItem('payroll_holidays', JSON.stringify(defaultHolidays));
    console.log('✅ Initialized 16 default holidays');
  }

  // ✅ Default Attendance Configuration
  if (!hasAttendanceConfig) {
    const defaultAttendanceConfig = {
      lateGracePeriodMinutes: 15,
      lateDeductionMethod: 'per-hour',
      lateFixedAmount: 50,
      absentDeductionMethod: 'per-day',
      undertimeEnabled: true,
      undertimeDeductionMethod: 'per-hour'
    };
    localStorage.setItem('payroll_attendance_config', JSON.stringify(defaultAttendanceConfig));
    console.log('✅ Initialized default attendance configuration');
  }
}