// ============================================================
// DEFERRED DEDUCTIONS STORAGE
// ============================================================
// Manages deductions that are deferred when employee has 
// insufficient gross pay. Deductions are carried forward to
// the next available payroll period.
// ============================================================

export interface DeferredDeduction {
  period: string; // "December 16-31, 2025"
  deferredDate: string; // "2025-12-31"
  deductions: {
    sss: number;
    philhealth: number;
    pagibig: number;
    withholdingTax: number;
    loan: number;
  };
  totalDeferred: number;
  status: 'pending' | 'applied' | 'partially_applied';
  appliedAmount: number;
  remainingBalance: number;
  appliedPeriods?: Array<{
    period: string;
    date: string;
    amount: number;
  }>;
}

export interface DeferredDeductionsRecord {
  [employeeId: string]: DeferredDeduction[];
}

// ✅ GET ALL DEFERRED DEDUCTIONS
export const getAllDeferredDeductions = (): DeferredDeductionsRecord => {
  try {
    const data = localStorage.getItem('deferredDeductions');
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('❌ Error reading deferred deductions:', error);
    return {};
  }
};

// ✅ GET DEFERRED DEDUCTIONS FOR EMPLOYEE
export const getDeferredDeductionsForEmployee = (employeeId: string): DeferredDeduction[] => {
  const allDeferred = getAllDeferredDeductions();
  return allDeferred[employeeId] || [];
};

// ✅ GET PENDING DEFERRED BALANCE FOR EMPLOYEE
export const getPendingDeferredBalance = (employeeId: string): number => {
  const employeeDeferred = getDeferredDeductionsForEmployee(employeeId);
  return employeeDeferred
    .filter(d => d.status === 'pending' || d.status === 'partially_applied')
    .reduce((sum, d) => sum + d.remainingBalance, 0);
};

// ✅ SAVE DEFERRED DEDUCTION
export const saveDeferredDeduction = (
  employeeId: string,
  period: string,
  deductions: {
    sss: number;
    philhealth: number;
    pagibig: number;
    withholdingTax: number;
    loan: number;
  }
): void => {
  try {
    const allDeferred = getAllDeferredDeductions();
    const totalDeferred = Object.values(deductions).reduce((sum, val) => sum + val, 0);

    const newDeferral: DeferredDeduction = {
      period,
      deferredDate: new Date().toISOString().split('T')[0],
      deductions,
      totalDeferred,
      status: 'pending',
      appliedAmount: 0,
      remainingBalance: totalDeferred,
      appliedPeriods: []
    };

    if (!allDeferred[employeeId]) {
      allDeferred[employeeId] = [];
    }

    allDeferred[employeeId].push(newDeferral);

    localStorage.setItem('deferredDeductions', JSON.stringify(allDeferred));

    console.log('✅ Deferred deduction saved:', {
      employeeId,
      period,
      totalDeferred
    });
  } catch (error) {
    console.error('❌ Error saving deferred deduction:', error);
  }
};

// ✅ APPLY DEFERRED DEDUCTION
export const applyDeferredDeduction = (
  employeeId: string,
  currentPeriod: string,
  amountApplied: number
): { success: boolean; message: string } => {
  try {
    const allDeferred = getAllDeferredDeductions();
    const employeeDeferred = allDeferred[employeeId] || [];

    if (employeeDeferred.length === 0) {
      return { success: true, message: 'No deferred deductions to apply' };
    }

    // Find oldest pending deferral (FIFO)
    const pendingDeferrals = employeeDeferred.filter(
      d => d.status === 'pending' || d.status === 'partially_applied'
    );

    if (pendingDeferrals.length === 0) {
      return { success: true, message: 'No pending deferred deductions' };
    }

    let remainingAmount = amountApplied;

    for (const deferral of pendingDeferrals) {
      if (remainingAmount <= 0) break;

      const amountToApply = Math.min(remainingAmount, deferral.remainingBalance);

      deferral.appliedAmount += amountToApply;
      deferral.remainingBalance -= amountToApply;
      remainingAmount -= amountToApply;

      // Update status
      if (deferral.remainingBalance === 0) {
        deferral.status = 'applied';
      } else {
        deferral.status = 'partially_applied';
      }

      // Record application
      if (!deferral.appliedPeriods) {
        deferral.appliedPeriods = [];
      }
      deferral.appliedPeriods.push({
        period: currentPeriod,
        date: new Date().toISOString().split('T')[0],
        amount: amountToApply
      });

      console.log('✅ Applied deferred deduction:', {
        employeeId,
        period: deferral.period,
        amountApplied: amountToApply,
        remainingBalance: deferral.remainingBalance,
        status: deferral.status
      });
    }

    localStorage.setItem('deferredDeductions', JSON.stringify(allDeferred));

    return {
      success: true,
      message: `Applied ₱${amountApplied.toFixed(2)} to deferred deductions`
    };
  } catch (error) {
    console.error('❌ Error applying deferred deduction:', error);
    return { success: false, message: 'Error applying deferred deduction' };
  }
};

// ✅ CLEAR DEFERRED DEDUCTIONS FOR EMPLOYEE
export const clearDeferredDeductionsForEmployee = (employeeId: string): void => {
  try {
    const allDeferred = getAllDeferredDeductions();
    delete allDeferred[employeeId];
    localStorage.setItem('deferredDeductions', JSON.stringify(allDeferred));
    console.log('✅ Cleared deferred deductions for employee:', employeeId);
  } catch (error) {
    console.error('❌ Error clearing deferred deductions:', error);
  }
};

// ✅ CLEAR ALL DEFERRED DEDUCTIONS
export const clearAllDeferredDeductions = (): void => {
  try {
    localStorage.removeItem('deferredDeductions');
    console.log('✅ Cleared all deferred deductions');
  } catch (error) {
    console.error('❌ Error clearing all deferred deductions:', error);
  }
};

// ✅ GET DEFERRED DEDUCTIONS SUMMARY FOR ALL EMPLOYEES
export const getDeferredDeductionsSummary = (): {
  totalEmployeesWithDeferrals: number;
  totalDeferredAmount: number;
  employeesList: Array<{
    employeeId: string;
    totalDeferred: number;
    oldestPeriod: string;
  }>;
} => {
  const allDeferred = getAllDeferredDeductions();
  const employeesList: Array<{
    employeeId: string;
    totalDeferred: number;
    oldestPeriod: string;
  }> = [];

  let totalDeferredAmount = 0;

  Object.entries(allDeferred).forEach(([employeeId, deferrals]) => {
    const pendingDeferrals = deferrals.filter(
      d => d.status === 'pending' || d.status === 'partially_applied'
    );

    if (pendingDeferrals.length > 0) {
      const totalDeferred = pendingDeferrals.reduce(
        (sum, d) => sum + d.remainingBalance,
        0
      );

      const oldestPeriod = pendingDeferrals.sort(
        (a, b) => new Date(a.deferredDate).getTime() - new Date(b.deferredDate).getTime()
      )[0].period;

      employeesList.push({
        employeeId,
        totalDeferred,
        oldestPeriod
      });

      totalDeferredAmount += totalDeferred;
    }
  });

  return {
    totalEmployeesWithDeferrals: employeesList.length,
    totalDeferredAmount,
    employeesList
  };
};

// ✅ DEBUG HELPER - LOG DEFERRED DEDUCTIONS
export const logDeferredDeductions = (): void => {
  const allDeferred = getAllDeferredDeductions();
  console.log('📊 DEFERRED DEDUCTIONS REPORT:');
  console.log('================================');
  
  if (Object.keys(allDeferred).length === 0) {
    console.log('No deferred deductions found');
    return;
  }

  Object.entries(allDeferred).forEach(([employeeId, deferrals]) => {
    console.log(`\nEmployee ID: ${employeeId}`);
    console.log(`Total Deferrals: ${deferrals.length}`);
    
    deferrals.forEach((deferral, index) => {
      console.log(`\n  Deferral #${index + 1}:`);
      console.log(`    Period: ${deferral.period}`);
      console.log(`    Date: ${deferral.deferredDate}`);
      console.log(`    Total Deferred: ₱${deferral.totalDeferred.toFixed(2)}`);
      console.log(`    Status: ${deferral.status}`);
      console.log(`    Applied: ₱${deferral.appliedAmount.toFixed(2)}`);
      console.log(`    Remaining: ₱${deferral.remainingBalance.toFixed(2)}`);
      console.log(`    Breakdown:`);
      console.log(`      - SSS: ₱${deferral.deductions.sss.toFixed(2)}`);
      console.log(`      - PhilHealth: ₱${deferral.deductions.philhealth.toFixed(2)}`);
      console.log(`      - Pag-IBIG: ₱${deferral.deductions.pagibig.toFixed(2)}`);
      console.log(`      - Tax: ₱${deferral.deductions.withholdingTax.toFixed(2)}`);
      console.log(`      - Loan: ₱${deferral.deductions.loan.toFixed(2)}`);
    });
  });

  const summary = getDeferredDeductionsSummary();
  console.log('\n================================');
  console.log('SUMMARY:');
  console.log(`Total Employees with Deferrals: ${summary.totalEmployeesWithDeferrals}`);
  console.log(`Total Deferred Amount: ₱${summary.totalDeferredAmount.toFixed(2)}`);
  console.log('================================');
};

// ✅ EXPOSE FUNCTIONS TO WINDOW FOR CONSOLE ACCESS
if (typeof window !== 'undefined') {
  (window as any).logDeferredDeductions = logDeferredDeductions;
  (window as any).getDeferredDeductionsSummary = getDeferredDeductionsSummary;
  (window as any).clearAllDeferredDeductions = clearAllDeferredDeductions;
}
