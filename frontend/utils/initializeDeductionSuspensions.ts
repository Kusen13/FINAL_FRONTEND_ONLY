/**
 * Initialize deduction suspensions (STUB)
 * Empty initialization - no sample data created
 */

const INIT_FLAG_KEY = 'payroll_deduction_suspensions_initialized';

export function initializeDeductionSuspensions() {
  // ✅ Check if already initialized
  const hasBeenInitialized = localStorage.getItem(INIT_FLAG_KEY);
  
  if (hasBeenInitialized === 'true') {
    return;
  }

  // ✅ Set the initialization flag (no sample data created)
  localStorage.setItem(INIT_FLAG_KEY, 'true');
}

// ✅ Function to reset initialization (for testing/debugging)
export function resetDeductionSuspensionInitialization() {
  localStorage.removeItem(INIT_FLAG_KEY);
}
