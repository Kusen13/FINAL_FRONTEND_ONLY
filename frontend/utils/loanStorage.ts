// Loan Management Storage and Logic

import { getSystemDate } from './systemDateStorage';

export interface LoanType {
  id: string;
  name: string;
  description: string;
}

export interface LoanApplication {
  id: string;
  employeeId: string;
  employeeName: string;
  loanTypeId: string;
  loanTypeName: string;
  amount: number; // Total loan amount (principal)
  monthlyAmortization: number; // Fixed monthly deduction from SSS/PAG-IBIG
  term: number; // Number of months
  startDate: string; // First deduction date (YYYY-MM-DD)
  paymentsMade: number; // Number of payments already deducted
  remainingBalance: number; // Auto-calculated remaining balance
  status: 'active' | 'completed';
  createdDate: string; // When HR encoded this loan
  createdBy?: string; // HR staff who encoded
  completedDate?: string; // When loan was fully paid
}

export interface LoanPayment {
  id: string;
  loanId: string;
  employeeId: string;
  paymentNumber: number;
  dueDate: string;
  amount: number;
  principal: number;
  interest: number;
  status: 'pending' | 'paid' | 'overdue';
  paidDate?: string;
  paymentMethod?: string;
}

// ✅ SSS & PAG-IBIG LOAN TYPES ONLY
export const LOAN_TYPES: LoanType[] = [
  {
    id: 'sss',
    name: 'SSS Loan',
    description: 'SSS Salary Loan or Calamity Loan (approved by SSS)',
  },
  {
    id: 'pagibig',
    name: 'PAG-IBIG Loan',
    description: 'PAG-IBIG Multi-Purpose Loan or Calamity Loan (approved by PAG-IBIG)',
  },
];

// Color coding for loan types
export const LOAN_TYPE_COLORS: Record<string, { border: string; bg: string; badge: string; text: string }> = {
  sss: {
    border: 'border-l-4 border-blue-500',
    bg: 'bg-blue-500/5',
    badge: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    text: 'text-blue-400',
  },
  pagibig: {
    border: 'border-l-4 border-green-500',
    bg: 'bg-green-500/5',
    badge: 'bg-green-500/20 text-green-400 border-green-500/30',
    text: 'text-green-400',
  },
};

// Calculate remaining balance based on payments made
export function calculateRemainingBalance(
  loanAmount: number,
  monthlyAmortization: number,
  paymentsMade: number
): number {
  const totalPaid = monthlyAmortization * paymentsMade;
  const remaining = Math.max(0, loanAmount - totalPaid);
  return parseFloat(remaining.toFixed(2));
}

// Calculate progress percentage
export function calculateLoanProgress(
  paymentsMade: number,
  totalTerm: number
): number {
  return Math.round((paymentsMade / totalTerm) * 100);
}

// Storage functions
const LOAN_APPLICATIONS_KEY = 'loan_applications';
const LOAN_PAYMENTS_KEY = 'loan_payments';

export function getAllLoanApplications(): LoanApplication[] {
  const data = localStorage.getItem(LOAN_APPLICATIONS_KEY);
  if (!data) return [];
  
  try {
    const rawLoans = JSON.parse(data);
    
    // ✅ VALIDATION: Filter out invalid/old loan records and sanitize data
    const validLoans = rawLoans.filter((loan: any) => {
      // Must have essential fields
      if (!loan.id || !loan.employeeId || !loan.loanTypeId) {
        console.warn('🗑️ Removing invalid loan record (missing essential fields):', loan);
        return false;
      }
      
      // Must have valid numeric fields
      if (
        typeof loan.amount !== 'number' || 
        typeof loan.monthlyAmortization !== 'number' ||
        typeof loan.term !== 'number' ||
        isNaN(loan.amount) ||
        isNaN(loan.monthlyAmortization) ||
        isNaN(loan.term)
      ) {
        console.warn('🗑️ Removing invalid loan record (invalid numeric fields):', loan);
        return false;
      }
      
      return true;
    }).map((loan: any) => {
      // ✅ SANITIZATION: Ensure all required fields exist with proper types
      return {
        ...loan,
        amount: Number(loan.amount) || 0,
        monthlyAmortization: Number(loan.monthlyAmortization) || 0,
        term: Number(loan.term) || 0,
        paymentsMade: Number(loan.paymentsMade) || 0,
        remainingBalance: Number(loan.remainingBalance) >= 0 ? Number(loan.remainingBalance) : 
          calculateRemainingBalance(
            Number(loan.amount) || 0,
            Number(loan.monthlyAmortization) || 0,
            Number(loan.paymentsMade) || 0
          ),
        status: loan.status === 'completed' ? 'completed' : 'active',
        employeeName: loan.employeeName || 'Unknown Employee',
        loanTypeName: loan.loanTypeName || 'Unknown Type',
        startDate: loan.startDate || new Date().toISOString().split('T')[0],
        createdDate: loan.createdDate || new Date().toISOString()
      };
    });
    
    // ✅ CLEANUP: Save sanitized data back to localStorage
    if (validLoans.length !== rawLoans.length) {
      console.log(`🧹 Cleaned up ${rawLoans.length - validLoans.length} invalid loan records`);
      localStorage.setItem(LOAN_APPLICATIONS_KEY, JSON.stringify(validLoans));
    }
    
    return validLoans as LoanApplication[];
  } catch (error) {
    console.error('❌ Error parsing loan applications:', error);
    return [];
  }
}

export function getLoanApplicationsByEmployee(
  employeeId: string
): LoanApplication[] {
  return getAllLoanApplications().filter((app) => app.employeeId === employeeId);
}

export function getLoanApplicationById(id: string): LoanApplication | null {
  return getAllLoanApplications().find((app) => app.id === id) || null;
}

export function saveLoanApplication(application: LoanApplication): void {
  const applications = getAllLoanApplications();
  const existingIndex = applications.findIndex((app) => app.id === application.id);

  // Auto-calculate remaining balance before saving
  application.remainingBalance = calculateRemainingBalance(
    application.amount,
    application.monthlyAmortization,
    application.paymentsMade
  );

  // Auto-update status if fully paid
  if (application.remainingBalance === 0 && application.status === 'active') {
    application.status = 'completed';
    application.completedDate = new Date().toISOString();
  }

  if (existingIndex !== -1) {
    applications[existingIndex] = application;
  } else {
    applications.push(application);
  }

  localStorage.setItem(LOAN_APPLICATIONS_KEY, JSON.stringify(applications));
}

// Delete loan application
export function deleteLoanApplication(loanId: string): void {
  const applications = getAllLoanApplications();
  const filtered = applications.filter(app => app.id !== loanId);
  localStorage.setItem(LOAN_APPLICATIONS_KEY, JSON.stringify(filtered));
}

// Generate next Loan ID in LOAN-0001 format
export function generateLoanId(): string {
  const applications = getAllLoanApplications();
  const maxId = applications.reduce((max, app) => {
    const idNum = parseInt(app.id.replace('LOAN-', ''));
    return idNum > max ? idNum : max;
  }, 0);
  
  const nextId = maxId + 1;
  return `LOAN-${String(nextId).padStart(4, '0')}`;
}

export function getLoanTypeById(id: string): LoanType | undefined {
  return LOAN_TYPES.find((type) => type.id === id);
}

// Get active loans for an employee
export function getActiveLoansByEmployee(employeeId: string): LoanApplication[] {
  return getAllLoanApplications().filter(
    (app) => app.employeeId === employeeId && app.status === 'active'
  );
}

// Get active loans by type for payroll deduction
export function getActiveLoansByType(employeeId: string, loanTypeId: string): LoanApplication | null {
  const loans = getAllLoanApplications().filter(
    (app) => app.employeeId === employeeId && app.loanTypeId === loanTypeId && app.status === 'active'
  );
  return loans.length > 0 ? loans[0] : null;
}

// Process monthly loan deduction (called during payroll)
export function processMonthlyLoanDeduction(loanId: string): boolean {
  const loan = getLoanApplicationById(loanId);
  if (!loan || loan.status !== 'active') return false;

  loan.paymentsMade += 1;
  loan.remainingBalance = calculateRemainingBalance(
    loan.amount,
    loan.monthlyAmortization,
    loan.paymentsMade
  );

  // Auto-complete if fully paid
  if (loan.remainingBalance === 0) {
    loan.status = 'completed';
    loan.completedDate = new Date().toISOString();
  }

  saveLoanApplication(loan);
  return true;
}

/**
 * ✅ AUTO-UPDATE LOAN PAYMENTS BASED ON SYSTEM DATE
 * Called when system date changes to update loan payments automatically
 * This allows testing loan deductions by advancing the system date
 */
export function updateLoansBasedOnSystemDate(): void {
  const systemDate = getSystemDate();
  const loans = getAllLoanApplications();
  let hasChanges = false;

  loans.forEach(loan => {
    if (loan.status !== 'active') return;

    // Calculate how many payments should have been made based on system date
    const startDate = new Date(loan.startDate);
    
    // ✅ If system date is before start date, no payments yet
    if (systemDate < startDate) {
      // Reset payments if going back in time before start date
      if (loan.paymentsMade > 0) {
        loan.paymentsMade = 0;
        loan.remainingBalance = calculateRemainingBalance(
          loan.amount,
          loan.monthlyAmortization,
          0
        );
        loan.status = 'active';
        delete loan.completedDate;
        hasChanges = true;
      }
      return;
    }
    
    // ✅ System date >= start date, calculate payments
    const monthsDiff = getMonthsDifference(startDate, systemDate);
    
    // Expected payments = months passed + 1 (because first month counts as payment #1)
    // Example: Start Date = March 7, System Date = March 7 → 0 months diff + 1 = 1 payment
    // Example: Start Date = March 7, System Date = April 7 → 1 month diff + 1 = 2 payments
    const expectedPayments = Math.min(monthsDiff + 1, loan.term);

    // If system date shows we should have more payments, update it
    if (expectedPayments > loan.paymentsMade) {
      loan.paymentsMade = expectedPayments;
      loan.remainingBalance = calculateRemainingBalance(
        loan.amount,
        loan.monthlyAmortization,
        loan.paymentsMade
      );

      // Auto-complete if fully paid
      if (loan.remainingBalance === 0 || loan.paymentsMade >= loan.term) {
        loan.status = 'completed';
        loan.completedDate = systemDate.toISOString();
      }

      hasChanges = true;
    }
    // If system date is in the past (testing backwards), reset payments
    else if (expectedPayments < loan.paymentsMade) {
      loan.paymentsMade = expectedPayments;
      loan.remainingBalance = calculateRemainingBalance(
        loan.amount,
        loan.monthlyAmortization,
        loan.paymentsMade
      );

      // Reactivate if was completed but now has balance
      if (loan.remainingBalance > 0 && loan.status === 'completed') {
        loan.status = 'active';
        delete loan.completedDate;
      }

      hasChanges = true;
    }
  });

  // Save all changes at once
  if (hasChanges) {
    localStorage.setItem(LOAN_APPLICATIONS_KEY, JSON.stringify(loans));
  }
}

/**
 * ✅ Calculate months difference between two dates
 * Returns how many full months have passed
 */
function getMonthsDifference(startDate: Date, currentDate: Date): number {
  const start = new Date(startDate);
  const current = new Date(currentDate);
  
  // Set to first day of month for accurate comparison
  start.setDate(1);
  current.setDate(1);
  
  const yearsDiff = current.getFullYear() - start.getFullYear();
  const monthsDiff = current.getMonth() - start.getMonth();
  
  return yearsDiff * 12 + monthsDiff;
}