/**
 * ========================================
 * 💰 DEDUCTION SUSPENSION STORAGE (STUB)
 * ========================================
 * Stub implementation to maintain compatibility with PayrollProcessingPage
 * Returns empty data to prevent errors
 */

// ========================================
// 📋 TYPE DEFINITIONS
// ========================================

export interface PaymentScheduleItem {
  installmentNumber: number;
  amount: number;
  dueDate: string;
  status: 'pending' | 'paid' | 'overdue';
  paidDate?: string;
  paidAmount?: number;
  paymentHistoryId?: string;
}

export interface EnhancedPaymentPlan {
  planId: string;
  installments: number;
  monthlyInstallment: number;
  totalAmount: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'cancelled';
  paymentSchedule: PaymentScheduleItem[];
}

export interface DeductionSuspension {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveRequestId: string;
  caseType: string;
  suspensionType: 'maternity-leave' | 'unpaid-leave' | 'manual';
  status: 'pending-accounting-approval' | 'pending-plan-approval' | 'active' | 'carry-forward' | 'in-payment' | 'matured' | 'cancelled' | 'completed' | 'employee-paid';
  
  suspendedAmount: number;
  deductionBreakdown: {
    sssContribution: number;
    philHealthContribution: number;
    pagIbigContribution: number;
    withholdingTax: number;
  };
  
  startDate: string;
  endDate: string;
  duration: number;
  
  employeeSelectedPlan?: {
    planType?: string;
    installmentMonths: number;
    monthlyInstallment: number;
    selectedAt: string;
    submittedDate?: string;
    employeeNotes?: string;
  };
  
  paymentPlan?: EnhancedPaymentPlan;
  
  accountingApproval?: {
    approvedBy: string;
    approvedAt: string;
    notes?: string;
  };
  
  planApproval?: {
    approvedBy: string;
    approvedAt: string;
    notes?: string;
  };
  
  statusHistory: {
    previousStatus: string;
    newStatus: string;
    changedBy: string;
    changedAt: string;
    reason?: string;
  }[];
  
  createdAt: string;
  createdDate: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  resolvedBy?: string;
  resolvedDate?: string;
  notes?: string;
}

export interface PaymentHistory {
  id: string;
  suspensionId: string;
  paymentPlanId: string;
  paymentNumber: number;
  amount: number;
  paymentDate: string;
  method: 'Salary Deduction' | 'Manual Payment';
  processedBy: string;
  notes?: string;
  createdAt: string;
}

export interface PaymentPlan {
  id: string;
  suspensionId: string;
  employeeId: string;
  totalAmount: number;
  installmentMonths: number;
  monthlyInstallment: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'cancelled';
  createdAt: string;
}

// ========================================
// 💾 STORAGE KEYS
// ========================================

const STORAGE_KEY = 'payroll_deduction_suspensions';
const PAYMENT_HISTORY_KEY = 'payroll_payment_history';
const PAYMENT_PLANS_KEY = 'payroll_payment_plans';

// ========================================
// 🔧 CORE STORAGE FUNCTIONS (STUB)
// ========================================

export function getAllDeductionSuspensions(): DeductionSuspension[] {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

export function getDeductionSuspensions(): DeductionSuspension[] {
  return getAllDeductionSuspensions();
}

function saveDeductionSuspensions(suspensions: DeductionSuspension[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(suspensions));
}

export function addDeductionSuspension(suspension: Partial<DeductionSuspension> & {
  employeeId: string;
  employeeName: string;
  leaveRequestId: string;
  startDate: string;
  endDate: string;
  duration: number;
  suspendedAmount: number;
  status: DeductionSuspension['status'];
  createdBy: string;
}): DeductionSuspension {
  const suspensions = getAllDeductionSuspensions();
  
  const existingSuspension = suspensions.find(s => s.leaveRequestId === suspension.leaveRequestId);
  if (existingSuspension) {
    return existingSuspension;
  }
  
  const now = new Date().toISOString();
  const id = suspension.id || `DS-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  let suspensionType: DeductionSuspension['suspensionType'] = 'maternity-leave';
  if (suspension.suspensionType) {
    suspensionType = suspension.suspensionType;
  } else if (suspension.caseType) {
    if (suspension.caseType.toLowerCase().includes('maternity')) {
      suspensionType = 'maternity-leave';
    } else if (suspension.caseType.toLowerCase().includes('unpaid')) {
      suspensionType = 'unpaid-leave';
    } else {
      suspensionType = 'manual';
    }
  }
  
  const fullSuspension: DeductionSuspension = {
    id,
    employeeId: suspension.employeeId,
    employeeName: suspension.employeeName,
    leaveRequestId: suspension.leaveRequestId,
    caseType: suspension.caseType || suspension.leaveRequestId.split('-')[0] || 'maternity-leave',
    suspensionType,
    status: suspension.status,
    suspendedAmount: suspension.suspendedAmount,
    deductionBreakdown: suspension.deductionBreakdown || {
      sssContribution: 0,
      philHealthContribution: 0,
      pagIbigContribution: 0,
      withholdingTax: 0
    },
    startDate: suspension.startDate,
    endDate: suspension.endDate,
    duration: suspension.duration,
    employeeSelectedPlan: suspension.employeeSelectedPlan,
    accountingApproval: suspension.accountingApproval,
    planApproval: suspension.planApproval,
    statusHistory: suspension.statusHistory || [{
      previousStatus: '',
      newStatus: suspension.status,
      changedBy: suspension.createdBy,
      changedAt: now,
      reason: `Initial creation with status: ${suspension.status}`
    }],
    createdAt: now,
    createdDate: now,
    createdBy: suspension.createdBy,
    updatedAt: now,
    updatedBy: suspension.createdBy,
    resolvedBy: suspension.resolvedBy,
    resolvedDate: suspension.resolvedDate,
    notes: suspension.notes
  };
  
  suspensions.push(fullSuspension);
  saveDeductionSuspensions(suspensions);
  return fullSuspension;
}

export function updateDeductionSuspension(id: string, updates: Partial<DeductionSuspension>): void {
  const suspensions = getAllDeductionSuspensions();
  const index = suspensions.findIndex(s => s.id === id);
  if (index !== -1) {
    suspensions[index] = { ...suspensions[index], ...updates, updatedAt: new Date().toISOString() };
    saveDeductionSuspensions(suspensions);
  }
}

export function deleteDeductionSuspension(id: string): void {
  const suspensions = getAllDeductionSuspensions();
  const filtered = suspensions.filter(s => s.id !== id);
  saveDeductionSuspensions(filtered);
}

// ========================================
// 🔍 QUERY FUNCTIONS
// ========================================

export function getSuspensionById(id: string): DeductionSuspension | undefined {
  return getAllDeductionSuspensions().find(s => s.id === id);
}

export function getSuspensionsByEmployee(employeeId: string): DeductionSuspension[] {
  return getAllDeductionSuspensions().filter(s => s.employeeId === employeeId);
}

export function getSuspensionsByStatus(status: DeductionSuspension['status']): DeductionSuspension[] {
  return getAllDeductionSuspensions().filter(s => s.status === status);
}

export function getActiveSuspensions(): DeductionSuspension[] {
  return getAllDeductionSuspensions().filter(s => 
    s.status === 'active' || s.status === 'carry-forward' || s.status === 'in-payment'
  );
}

// ========================================
// 💳 PAYMENT FUNCTIONS
// ========================================

function getAllPaymentHistory(): PaymentHistory[] {
  const data = localStorage.getItem(PAYMENT_HISTORY_KEY);
  return data ? JSON.parse(data) : [];
}

function savePaymentHistory(history: PaymentHistory[]): void {
  localStorage.setItem(PAYMENT_HISTORY_KEY, JSON.stringify(history));
}

export function getPaymentHistory(suspensionId: string): PaymentHistory[] {
  return getAllPaymentHistory()
    .filter(h => h.suspensionId === suspensionId)
    .sort((a, b) => new Date(a.paymentDate).getTime() - new Date(b.paymentDate).getTime());
}

function getAllPaymentPlans(): PaymentPlan[] {
  const data = localStorage.getItem(PAYMENT_PLANS_KEY);
  return data ? JSON.parse(data) : [];
}

export function getPaymentPlan(suspensionId: string): PaymentPlan | undefined {
  return getAllPaymentPlans().find(p => p.suspensionId === suspensionId);
}

// ========================================
// 💰 PAYROLL INTEGRATION
// ========================================

export function getDeferredDeductionForPayroll(employeeId: string, payrollDate?: string): {
  amount: number;
  totalAmount: number;
  suspensions: DeductionSuspension[];
} {
  const suspensions = getSuspensionsByEmployee(employeeId).filter(s => s.status === 'in-payment');
  
  let totalAmount = 0;
  
  suspensions.forEach(suspension => {
    if (suspension.employeeSelectedPlan?.installmentMonths) {
      const monthsCount = Math.ceil(suspension.duration / 30);
      const totalDeferred = suspension.suspendedAmount * monthsCount;
      const monthlyInstallment = totalDeferred / suspension.employeeSelectedPlan.installmentMonths;
      totalAmount += monthlyInstallment;
    }
  });
  
  return {
    amount: totalAmount,
    totalAmount: totalAmount,
    suspensions: suspensions
  };
}

export function processPayrollDeferredDeductions(
  employeeId: string,
  payrollPeriod: string,
  processedBy: string
): void {
  const suspensions = getSuspensionsByEmployee(employeeId).filter(s => s.status === 'in-payment');
  
  suspensions.forEach(suspension => {
    if (!suspension.employeeSelectedPlan) return;
    
    const existingPayments = getPaymentHistory(suspension.id);
    const paymentNumber = existingPayments.length + 1;
    
    if (paymentNumber <= suspension.employeeSelectedPlan.installmentMonths) {
      const monthsCount = Math.ceil(suspension.duration / 30);
      const totalDeferred = suspension.suspendedAmount * monthsCount;
      const monthlyInstallment = totalDeferred / suspension.employeeSelectedPlan.installmentMonths;
      
      const history = getAllPaymentHistory();
      const newPayment: PaymentHistory = {
        id: `PAYMENT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        suspensionId: suspension.id,
        paymentPlanId: `PLAN-${suspension.id}`,
        paymentNumber: paymentNumber,
        amount: monthlyInstallment,
        paymentDate: new Date().toISOString().split('T')[0],
        method: 'Salary Deduction',
        processedBy: processedBy,
        notes: `Payroll deduction for ${payrollPeriod}`,
        createdAt: new Date().toISOString()
      };
      history.push(newPayment);
      savePaymentHistory(history);
      
      if (paymentNumber === suspension.employeeSelectedPlan.installmentMonths) {
        updateDeductionSuspension(suspension.id, {
          status: 'completed'
        });
      }
    }
  });
}
