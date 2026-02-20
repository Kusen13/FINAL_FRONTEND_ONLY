// ✅ GOVERNMENT DEDUCTIONS CALCULATOR - 2025 OFFICIAL RATES
// Centralized calculator for SSS, PhilHealth, Pag-IBIG, and Withholding Tax
// Updated with 2025 Philippine government standards

/**
 * ✅ SSS Contribution Calculator (2025 Official Rates - RA 11199)
 * As of 2025, SSS reached the mandated 15% total contribution rate
 * Employee Share: 5% of MSC (Monthly Salary Credit)
 * Employer Share: 10% of MSC
 * Maximum MSC: ₱35,000 (2025 adjustment)
 * 
 * Reference: SSS Law (RA 11199) - 15% implementation by 2025
 */
export function calculateSSSContribution(monthlySalary: number): {
  employeeShare: number;
  employerShare: number;
  total: number;
  msc: number;
} {
  // ✅ 2025 MSC Cap increased to ₱35,000
  const msc = Math.min(monthlySalary, 35000);
  
  // ✅ 2025 RATES: Final implementation of 15% total
  // Employee: 5% of MSC
  // Employer: 10% of MSC
  const employeeShare = msc * 0.05;
  const employerShare = msc * 0.10;
  const total = employeeShare + employerShare;
  
  return {
    employeeShare: Math.round(employeeShare * 100) / 100,
    employerShare: Math.round(employerShare * 100) / 100,
    total: Math.round(total * 100) / 100,
    msc: msc
  };
}

/**
 * ✅ PhilHealth Contribution Calculator (2025 Rates)
 * Premium rate: 5% of monthly basic salary (maintained from 2024)
 * Shared equally: 2.5% employee, 2.5% employer
 * Maximum monthly salary ceiling: ₱100,000
 * Minimum premium: ₱500 (₱250 each)
 * 
 * Reference: PhilHealth Circular 2025 (maintained 5% premium)
 */
export function calculatePhilHealthContribution(monthlySalary: number): {
  employeeShare: number;
  employerShare: number;
  total: number;
} {
  // Cap at ₱100,000 for PhilHealth
  const cappedSalary = Math.min(monthlySalary, 100000);
  
  // 5% premium rate, split equally (2.5% each)
  const totalPremium = cappedSalary * 0.05;
  const employeeShare = totalPremium / 2;
  const employerShare = totalPremium / 2;
  
  // Minimum monthly premium: ₱500 (₱250 each)
  const minEmployeeShare = 250;
  
  return {
    employeeShare: Math.max(employeeShare, minEmployeeShare),
    employerShare: Math.max(employerShare, minEmployeeShare),
    total: Math.max(totalPremium, 500)
  };
}

/**
 * ✅ Pag-IBIG Contribution Calculator (2025 Rates)
 * Employee: 2% of monthly basic salary, capped at ₱200/month
 * Employer: 2% of monthly basic salary, capped at ₱200/month
 * 
 * For ≤ ₱1,500: 1% employee / 2% employer
 * For > ₱1,500: 2% each
 * 
 * Reference: Pag-IBIG Fund Circular No. 460 (Effective February 2024)
 */
export function calculatePagIbigContribution(monthlySalary: number): {
  employeeContribution: number;
  employerContribution: number;
  total: number;
} {
  let employeeRate: number;
  let employerRate: number;
  
  if (monthlySalary <= 1500) {
    // For ≤ ₱1,500: 1% employee, 2% employer
    employeeRate = 0.01;
    employerRate = 0.02;
  } else {
    // For > ₱1,500: 2% each
    employeeRate = 0.02;
    employerRate = 0.02;
  }
  
  let employeeContribution = monthlySalary * employeeRate;
  let employerContribution = monthlySalary * employerRate;
  
  // ✅ Cap at ₱200 per month (both employee and employer) - Circular No. 460
  employeeContribution = Math.min(employeeContribution, 200);
  employerContribution = Math.min(employerContribution, 200);
  
  return {
    employeeContribution: Math.round(employeeContribution * 100) / 100,
    employerContribution: Math.round(employerContribution * 100) / 100,
    total: Math.round((employeeContribution + employerContribution) * 100) / 100
  };
}

/**
 * ✅ Withholding Tax Calculator (2025 TRAIN Law - maintained)
 * Uses graduated tax table with deductions
 * 
 * Monthly Tax Brackets (2025 - unchanged from TRAIN Law):
 * ₱0 - ₱20,833: 0%
 * ₱20,834 - ₱33,332: 15% of excess over ₱20,833
 * ₱33,333 - ₱66,666: ₱1,874.85 + 20% of excess over ₱33,333
 * ₱66,667 - ₱166,666: ₱8,541.51 + 25% of excess over ₱66,667
 * ₱166,667 - ₱666,666: ₱33,541.51 + 30% of excess over ₱166,667
 * ₱666,667+: ₱183,541.51 + 35% of excess over ₱666,667
 * 
 * Reference: BIR TRAIN Law (RA 10963) - maintained in 2025
 */
export function calculateWithholdingTax(
  monthlyGrossSalary: number,
  deductions: {
    sss: number;
    philhealth: number;
    pagibig: number;
  }
): number {
  // Calculate taxable income
  const totalDeductions = deductions.sss + deductions.philhealth + deductions.pagibig;
  const taxableIncome = monthlyGrossSalary - totalDeductions;
  
  // 2025 Monthly Tax Table (TRAIN Law - unchanged)
  let tax = 0;
  
  if (taxableIncome <= 20833) {
    // 0% tax bracket
    tax = 0;
  } else if (taxableIncome <= 33332) {
    // 15% of excess over ₱20,833
    tax = (taxableIncome - 20833) * 0.15;
  } else if (taxableIncome <= 66666) {
    // ₱1,874.85 + 20% of excess over ₱33,333
    tax = 1874.85 + (taxableIncome - 33332) * 0.20;
  } else if (taxableIncome <= 166666) {
    // ₱8,541.51 + 25% of excess over ₱66,667
    tax = 8541.51 + (taxableIncome - 66666) * 0.25;
  } else if (taxableIncome <= 666666) {
    // ₱33,541.51 + 30% of excess over ₱166,667
    tax = 33541.51 + (taxableIncome - 166666) * 0.30;
  } else {
    // ₱183,541.51 + 35% of excess over ₱666,667
    tax = 183541.51 + (taxableIncome - 666666) * 0.35;
  }
  
  return Math.max(0, Math.round(tax * 100) / 100); // Ensure non-negative
}

/**
 * ✅ Calculate all government deductions at once
 * Convenience function that returns all deductions (2025 rates)
 */
export function calculateAllGovernmentDeductions(monthlySalary: number): {
  sss: { employeeShare: number; employerShare: number; total: number; msc: number };
  philhealth: { employeeShare: number; employerShare: number; total: number };
  pagibig: { employeeContribution: number; employerContribution: number; total: number };
  tax: number;
  totalEmployeeDeductions: number;
  totalEmployerContributions: number;
  netPay: number;
} {
  const sss = calculateSSSContribution(monthlySalary);
  const philhealth = calculatePhilHealthContribution(monthlySalary);
  const pagibig = calculatePagIbigContribution(monthlySalary);
  
  const tax = calculateWithholdingTax(monthlySalary, {
    sss: sss.employeeShare,
    philhealth: philhealth.employeeShare,
    pagibig: pagibig.employeeContribution
  });
  
  const totalEmployeeDeductions = 
    sss.employeeShare + 
    philhealth.employeeShare + 
    pagibig.employeeContribution + 
    tax;
  
  const totalEmployerContributions = 
    sss.employerShare + 
    philhealth.employerShare + 
    pagibig.employerContribution;
  
  const netPay = monthlySalary - totalEmployeeDeductions;
  
  return {
    sss,
    philhealth,
    pagibig,
    tax,
    totalEmployeeDeductions: Math.round(totalEmployeeDeductions * 100) / 100,
    totalEmployerContributions: Math.round(totalEmployerContributions * 100) / 100,
    netPay: Math.round(netPay * 100) / 100
  };
}

/**
 * ✅ Get SSS Contribution Table for Reference (2025)
 * Returns the official 2025 SSS contribution brackets
 */
export function getSSSContributionTable(): Array<{
  range: string;
  msc: number;
  employeeShare: number;
  employerShare: number;
  total: number;
}> {
  const brackets = [
    { min: 0, max: 4250, msc: 4000 },
    { min: 4250, max: 4750, msc: 4500 },
    { min: 4750, max: 5250, msc: 5000 },
    { min: 5250, max: 5750, msc: 5500 },
    { min: 5750, max: 6250, msc: 6000 },
    { min: 6250, max: 6750, msc: 6500 },
    { min: 6750, max: 7250, msc: 7000 },
    { min: 7250, max: 7750, msc: 7500 },
    { min: 7750, max: 8250, msc: 8000 },
    { min: 8250, max: 8750, msc: 8500 },
    { min: 8750, max: 9250, msc: 9000 },
    { min: 9250, max: 9750, msc: 9500 },
    { min: 9750, max: 10250, msc: 10000 },
    { min: 10250, max: 10750, msc: 10500 },
    { min: 10750, max: 11250, msc: 11000 },
    { min: 11250, max: 11750, msc: 11500 },
    { min: 11750, max: 12250, msc: 12000 },
    { min: 12250, max: 12750, msc: 12500 },
    { min: 12750, max: 13250, msc: 13000 },
    { min: 13250, max: 13750, msc: 13500 },
    { min: 13750, max: 14250, msc: 14000 },
    { min: 14250, max: 14750, msc: 14500 },
    { min: 14750, max: 15250, msc: 15000 },
    { min: 15250, max: 15750, msc: 15500 },
    { min: 15750, max: 16250, msc: 16000 },
    { min: 16250, max: 16750, msc: 16500 },
    { min: 16750, max: 17250, msc: 17000 },
    { min: 17250, max: 17750, msc: 17500 },
    { min: 17750, max: 18250, msc: 18000 },
    { min: 18250, max: 18750, msc: 18500 },
    { min: 18750, max: 19250, msc: 19000 },
    { min: 19250, max: 19750, msc: 19500 },
    { min: 19750, max: 20250, msc: 20000 },
    { min: 20250, max: 20750, msc: 20500 },
    { min: 20750, max: 21250, msc: 21000 },
    { min: 21250, max: 21750, msc: 21500 },
    { min: 21750, max: 22250, msc: 22000 },
    { min: 22250, max: 22750, msc: 22500 },
    { min: 22750, max: 23250, msc: 23000 },
    { min: 23250, max: 23750, msc: 23500 },
    { min: 23750, max: 24250, msc: 24000 },
    { min: 24250, max: 24750, msc: 24500 },
    { min: 24750, max: 25250, msc: 25000 },
    { min: 25250, max: 25750, msc: 25500 },
    { min: 25750, max: 26250, msc: 26000 },
    { min: 26250, max: 26750, msc: 26500 },
    { min: 26750, max: 27250, msc: 27000 },
    { min: 27250, max: 27750, msc: 27500 },
    { min: 27750, max: 28250, msc: 28000 },
    { min: 28250, max: 28750, msc: 28500 },
    { min: 28750, max: 29250, msc: 29000 },
    { min: 29250, max: 29750, msc: 29500 },
    { min: 29750, max: 30250, msc: 30000 },
    { min: 30250, max: 30750, msc: 30500 },
    { min: 30750, max: 31250, msc: 31000 },
    { min: 31250, max: 31750, msc: 31500 },
    { min: 31750, max: 32250, msc: 32000 },
    { min: 32250, max: 32750, msc: 32500 },
    { min: 32750, max: 33250, msc: 33000 },
    { min: 33250, max: 33750, msc: 33500 },
    { min: 33750, max: 34250, msc: 34000 },
    { min: 34250, max: 34750, msc: 34500 },
    { min: 34750, max: Infinity, msc: 35000 } // ✅ 2025: Increased to ₱35,000
  ];

  return brackets.map(bracket => {
    const employeeShare = bracket.msc * 0.05; // ✅ 2025: 5%
    const employerShare = bracket.msc * 0.10; // ✅ 2025: 10%
    return {
      range: bracket.max === Infinity 
        ? `₱${bracket.min.toLocaleString()}+`
        : `₱${bracket.min.toLocaleString()} - ₱${bracket.max.toLocaleString()}`,
      msc: bracket.msc,
      employeeShare: Math.round(employeeShare * 100) / 100,
      employerShare: Math.round(employerShare * 100) / 100,
      total: Math.round((employeeShare + employerShare) * 100) / 100
    };
  });
}