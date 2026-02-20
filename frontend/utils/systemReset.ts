/**
 * SYSTEM RESET UTILITIES
 * Helper functions for resetting the system to defaults (for testing/debugging)
 */

/**
 * ⚠️ DANGER ZONE: Full System Reset
 * This will DELETE ALL DATA and reset the system to factory defaults.
 * Use ONLY for testing or when explicitly requested by admin.
 */
export const resetSystemToDefaults = (): boolean => {
  const confirmed = confirm(
    '⚠️ FULL SYSTEM RESET ⚠️\n\n' +
    'This will DELETE ALL DATA including:\n' +
    '• All employee records\n' +
    '• All attendance & schedules\n' +
    '• All payroll records\n' +
    '• All leave requests\n' +
    '• All system settings\n\n' +
    'This action CANNOT BE UNDONE!\n\n' +
    'Are you absolutely sure you want to continue?'
  );

  if (!confirmed) {
    console.log('❌ System reset cancelled by user');
    return false;
  }

  // Double confirmation
  const doubleConfirm = confirm(
    '⚠️ FINAL CONFIRMATION ⚠️\n\n' +
    'Type "RESET" in the console to confirm:\n' +
    'window.confirmSystemReset()'
  );

  if (!doubleConfirm) {
    console.log('❌ System reset cancelled by user (2nd confirmation)');
    return false;
  }

  try {
    // Clear EVERYTHING except theme
    const theme = localStorage.getItem('theme');
    localStorage.clear();
    if (theme) {
      localStorage.setItem('theme', theme);
    }

    console.log('✅ System reset successful!');
    console.log('🔄 Please refresh the page to reinitialize with defaults');
    
    // Force page reload after 2 seconds
    setTimeout(() => {
      window.location.reload();
    }, 2000);

    return true;
  } catch (error) {
    console.error('❌ System reset failed:', error);
    return false;
  }
};

/**
 * 🔧 Development Tool: Force Re-initialization
 * Removes the initialization flag to force the system to re-run init functions
 * SAFE: Does not delete existing data, just allows init functions to run again
 */
export const forceReInitialization = (): boolean => {
  try {
    localStorage.removeItem('SYSTEM_FULLY_INITIALIZED');
    console.log('✅ Initialization flag removed');
    console.log('🔄 Refresh the page to re-run initialization');
    console.log('💡 TIP: Existing data will be preserved, init functions will check for existing data');
    return true;
  } catch (error) {
    console.error('❌ Failed to remove initialization flag:', error);
    return false;
  }
};

/**
 * 📊 System Info
 * Displays current system status and storage info
 */
export const getSystemInfo = () => {
  const info = {
    initialized: localStorage.getItem('SYSTEM_FULLY_INITIALIZED') === 'true',
    totalKeys: localStorage.length,
    storageSize: calculateStorageSize(),
    keys: Object.keys(localStorage),
  };

  console.log('═══════════════════════════════════════════════════════════');
  console.log('📊 SYSTEM INFORMATION');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('Initialized:', info.initialized ? '✅ Yes' : '❌ No');
  console.log('Total Keys:', info.totalKeys);
  console.log('Storage Size:', info.storageSize.toFixed(2), 'MB');
  console.log('');
  console.log('📦 Storage Keys:');
  info.keys.forEach((key, index) => {
    const value = localStorage.getItem(key);
    const size = value ? (value.length / 1024).toFixed(2) : '0';
    console.log(`  ${index + 1}. ${key} (${size} KB)`);
  });
  console.log('═══════════════════════════════════════════════════════════');
  
  return info;
};

/**
 * Calculate localStorage size in MB
 */
const calculateStorageSize = (): number => {
  let total = 0;
  for (let key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      total += localStorage[key].length + key.length;
    }
  }
  return total / (1024 * 1024); // Convert to MB
};

// ✅ Expose functions to window for console access
if (typeof window !== 'undefined') {
  (window as any).resetSystemToDefaults = resetSystemToDefaults;
  (window as any).forceReInitialization = forceReInitialization;
  (window as any).getSystemInfo = getSystemInfo;
  
  console.log('');
  console.log('🔧 SYSTEM UTILITIES LOADED');
  console.log('Available commands in console:');
  console.log('  • getSystemInfo() - View system status');
  console.log('  • forceReInitialization() - Force re-init (safe)');
  console.log('  • resetSystemToDefaults() - Full reset (⚠️ DANGER)');
  console.log('');
}
