import { useState, useEffect } from 'react';
import { Calculator, Lock, Send, Eye, Download, AlertCircle, FileSpreadsheet, Printer, CheckCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { exportPayrollToExcel, generatePayslipPDF, generatePayrollSummaryPDF } from '../../utils/exportUtils';
import {
  getAllPayroll,
  updatePayroll,
  PayrollRecord,
  getPayrollByPeriod,
  deletePayroll,
  fixDuplicatePayrollIds,
} from '../../utils/payrollStorage';
import { 
  computeBatchPayroll, 
  generatePeriodOptions,
  getCurrentPayrollPeriod,
  PayrollComputationResult 
} from '../../utils/batchPayrollComputation';
import { getDeferredBalanceFromPreviousCutoff } from '../../utils/deferredBalanceCarryover';
import { getAllOvertimeRequests, updateOvertimeRequest } from '../../utils/requestStorage';
import { getSystemDate } from '../../utils/systemDateStorage';
import { getCurrentUser } from '../../utils/userStorage';
import { runPayrollDiagnostics } from '../../utils/payrollDiagnostics';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger';

function PayrollProcessingPage() {
  const [payrollPeriod, setPayrollPeriod] = useState('December 1-15, 2024');
  const [periodOptions, setPeriodOptions] = useState<string[]>([]);
  const [payrollStatus, setPayrollStatus] = useState<'draft' | 'computed' | 'locked' | 'released'>('draft');
  const [selectedEmployee, setSelectedEmployee] = useState<PayrollRecord | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([]);
  const [isComputing, setIsComputing] = useState(false);
  const [isLocking, setIsLocking] = useState(false);
  const [isReleasing, setIsReleasing] = useState(false);
  const [isBatchPrinting, setIsBatchPrinting] = useState(false);

  const user = getCurrentUser();

  // Initialize period options
  useEffect(() => {
    // ✅ FIX: Clean up duplicate payroll IDs on mount
    const fixedCount = fixDuplicatePayrollIds();
    if (fixedCount > 0) {
      console.log(`🔧 Fixed ${fixedCount} duplicate payroll IDs on mount`);
    }
    
    const systemDate = getSystemDate();
    const options = generatePeriodOptions(systemDate);
    
    console.log('📅 PAYROLL PERIOD GENERATION:');
    console.log('   System Date:', systemDate.toLocaleDateString());
    console.log('   Generated Options:', options);
    console.log('   Total Options:', options.length);
    console.log('   Unique Options:', new Set(options).size);
    
    setPeriodOptions(options);
    
    // ✅ FIX: Set current period based on system date (1-15 or 16-31)
    const currentPeriod = getCurrentPayrollPeriod(systemDate);
    
    console.log('   Current Period:', currentPeriod);
    console.log('   Day of Month:', systemDate.getDate());
    
    // Only set if current period exists in options
    if (options.includes(currentPeriod)) {
      setPayrollPeriod(currentPeriod);
    } else if (options.length > 0) {
      // Fallback to first option if current period not found
      setPayrollPeriod(options[0]);
    }
    
    // Expose diagnostic tool to console
    if (typeof window !== 'undefined') {
      (window as any).runPayrollDiagnostics = runPayrollDiagnostics;
      (window as any).fixDuplicatePayrollIds = fixDuplicatePayrollIds;
      console.log('💡 TIP: Run "runPayrollDiagnostics()" in console to check which employees have salary configurations');
      console.log('💡 TIP: Run "fixDuplicatePayrollIds()" in console to fix duplicate payroll IDs');
    }
  }, []);

  // Load payroll data when period changes
  useEffect(() => {
    loadPayrollRecords();
  }, [payrollPeriod]);

  // ✅ LISTEN FOR EMPLOYEE DATA UPDATES (Real-time refresh when employee info is updated)
  useEffect(() => {
    const handleEmployeeDataUpdate = (e: any) => {
      console.log('🔄 Employee data updated - refreshing payroll records...', e.detail);
      loadPayrollRecords();
    };

    window.addEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
    return () => window.removeEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
  }, [payrollPeriod]);

  // ✅ CLEANUP: Dismiss all toasts when component unmounts
  useEffect(() => {
    return () => {
      toast.dismiss();
    };
  }, []);

  const loadPayrollRecords = () => {
    const records = getPayrollByPeriod(payrollPeriod);
    setPayrollRecords(records);
    
    // Determine status based on records
    if (records.length > 0) {
      const allApproved = records.every(r => r.status === 'approved');
      const allPaid = records.every(r => r.status === 'paid');
      
      if (allPaid) {
        setPayrollStatus('released');
      } else if (allApproved) {
        setPayrollStatus('locked');
      } else {
        setPayrollStatus('computed');
      }
    } else {
      setPayrollStatus('draft');
    }
  };

  /**
   * ✅ STAGE 1: COMPUTE PAYROLL (REAL IMPLEMENTATION)
   */
  const handleComputePayroll = async () => {
    if (payrollRecords.length > 0) {
      const confirmRecompute = confirm(
        '⚠️ Payroll records already exist for this period.\n\n' +
        'This will DELETE all existing payroll records and recompute from scratch.\n\n' +
        'Are you sure you want to continue?'
      );
      
      if (!confirmRecompute) return;
      
      // Delete existing records
      payrollRecords.forEach(record => deletePayroll(record.id));
      setPayrollRecords([]);
    }

    // ✅ Dismiss any existing toasts before starting
    toast.dismiss();
    
    setIsComputing(true);
    
    // Show loading toast (declare outside try block)
    let loadingToast: string | number | undefined;
    
    try {
      console.log('🚀 Starting payroll computation...');
      
      loadingToast = toast.loading('Computing payroll...', {
        description: 'Processing all employees, calculating deductions and net pay'
      });

      // Call batch computation
      console.log('⏳ Calling computeBatchPayroll...');
      const result: PayrollComputationResult = await computeBatchPayroll(payrollPeriod);
      console.log('✅ computeBatchPayroll completed:', result);

      // Dismiss loading toast
      console.log('🔔 Dismissing loading toast...');
      toast.dismiss(loadingToast);
      console.log('✅ Loading toast dismissed');

      if (result.success) {
        // Show success toast with detailed summary
        toast.success('✅ Payroll Computed Successfully!', {
          description: `${result.employeesProcessed} employees processed. ` +
            `Total Net Pay: ₱${result.totalNetPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
        });

        // Show errors/warnings if any employees were skipped
        if (result.errors.length > 0) {
          setTimeout(() => {
            toast.warning(`⚠️ ${result.errors.length} Employee(s) Skipped`, {
              description: 'Some employees were not processed:\n' +
                result.errors.slice(0, 2).join('\n') + 
                (result.errors.length > 2 ? `\n...and ${result.errors.length - 2} more.\n\nCheck console (F12) for details or go to Employee Salary Management to add missing salaries.` : '\n\nPlease add salary configurations in Employee Salary Management.'),
              duration: 8000
            });
          }, 1500);
        }

        // Reload records
        loadPayrollRecords();
        
        // ✅ AUDIT LOG - Payroll Computed
        const currentUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
        addAuditLog(
          currentUser.username || 'acct001',
          currentUser.role || 'Accounting',
          AUDIT_ACTIONS.PAYROLL_COMPUTED,
          AUDIT_MODULES.PAYROLL,
          `Computed payroll for period: ${payrollPeriod} | ${result.successfulRecords} employees processed`,
          { period: payrollPeriod, recordCount: result.successfulRecords, status: 'computed' }
        );
        
      } else {
        // Show error toast
        toast.error('❌ Payroll Computation Failed', {
          description: result.errors.join('\n') || 'An unknown error occurred'
        });
      }

    } catch (error) {
      console.error('❌ Payroll computation error:', error);
      
      // ✅ Dismiss loading toast if it exists
      if (loadingToast !== undefined) {
        toast.dismiss(loadingToast);
      }
      
      toast.error('❌ Computation Error', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      });
    } finally {
      setIsComputing(false);
      
      // ✅ Extra safety: dismiss loading toast in finally block
      if (loadingToast !== undefined) {
        toast.dismiss(loadingToast);
      }
    }
  };

  /**
   * ✅ STAGE 2: LOCK PAYROLL (REAL IMPLEMENTATION)
   */
  const handleLockPayroll = async () => {
    const confirmLock = confirm(
      '🔒 Lock Payroll?\n\n' +
      'This will:\n' +
      '• Finalize all calculations\n' +
      '• Freeze payroll amounts\n' +
      '• Prevent further modifications\n' +
      '• Prepare for release\n\n' +
      'Note: Payslips will NOT be visible to employees until you click "Release Payroll".\n\n' +
      'Are you sure?'
    );
    
    if (!confirmLock) return;

    setIsLocking(true);

    try {
      console.log('🔒 Locking payroll...');
      
      let successCount = 0;
      let errorCount = 0;

      // Update all payroll records to 'approved' status (but NOT released yet)
      for (const record of payrollRecords) {
        const updated = updatePayroll(record.id, {
          status: 'approved',
          released: false, // ✅ DO NOT make visible to employees yet
        });

        if (updated) {
          successCount++;
        } else {
          errorCount++;
        }
      }

      if (successCount > 0) {
        toast.success('🔒 Payroll Locked!', {
          description: `${successCount} payslips finalized. Click "Release Payroll" to make them visible to employees.`
        });

        // Reload records
        loadPayrollRecords();
        
        // ✅ AUDIT LOG - Payroll Locked
        const currentUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
        addAuditLog(
          currentUser.username || 'acct001',
          currentUser.role || 'Accounting',
          AUDIT_ACTIONS.PAYROLL_LOCKED,
          AUDIT_MODULES.PAYROLL,
          `Locked payroll for period: ${payrollPeriod} | ${successCount} payslips finalized`,
          { period: payrollPeriod, recordCount: successCount, status: 'locked' }
        );
      }

      if (errorCount > 0) {
        toast.warning(`⚠️ ${errorCount} record(s) failed to update`);
      }

    } catch (error) {
      console.error('❌ Lock payroll error:', error);
      toast.error('❌ Lock Failed', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      });
    } finally {
      setIsLocking(false);
    }
  };

  /**
   * ✅ STAGE 3: RELEASE PAYROLL (REAL IMPLEMENTATION)
   */
  const handleReleasePayroll = async () => {
    const confirmRelease = confirm(
      '💸 Release Payroll?\n\n' +
      'This will:\n' +
      '• Mark payroll as PAID\n' +
      '• Make payslips visible to employees\n' +
      '• Update overtime requests to PAID status\n' +
      '• Record payment date\n' +
      '• Complete the payroll cycle\n\n' +
      'This action cannot be undone. Continue?'
    );
    
    if (!confirmRelease) return;

    setIsReleasing(true);

    try {
      console.log('💸 Releasing payroll...');
      
      const currentDate = getSystemDate().toISOString().split('T')[0];
      let successCount = 0;
      let errorCount = 0;

      // Update all payroll records to 'paid' status
      for (const record of payrollRecords) {
        const updated = updatePayroll(record.id, {
          status: 'paid',
          released: true,
          payDate: currentDate,
        });

        if (updated) {
          successCount++;
        } else {
          errorCount++;
        }
      }

      // Update all overtime requests for this period to 'paid' status
      const allOT = getAllOvertimeRequests();
      const periodOT = allOT.filter(ot => {
        const employeeRecord = payrollRecords.find(r => r.employeeId === ot.employeeId);
        return employeeRecord && (ot.status === 'approved' || ot.status === 'supervisor-approved');
      });

      for (const ot of periodOT) {
        updateOvertimeRequest(ot.id, { status: 'paid' });
      }

      if (successCount > 0) {
        toast.success('💸 Payroll Released!', {
          description: `${successCount} employees paid. Payment date: ${currentDate}. ${periodOT.length} overtime requests marked as paid.`
        });

        // Reload records
        loadPayrollRecords();
        
        // ✅ AUDIT LOG - Payroll Released
        const currentUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
        addAuditLog(
          currentUser.username || 'acct001',
          currentUser.role || 'Accounting',
          AUDIT_ACTIONS.PAYROLL_RELEASED,
          AUDIT_MODULES.PAYROLL,
          `Released payroll for period: ${payrollPeriod} | ${successCount} employees paid, ${periodOT.length} overtime requests marked as paid`,
          { period: payrollPeriod, recordCount: successCount, overtimeCount: periodOT.length, paymentDate: currentDate, status: 'released' }
        );
      }

      if (errorCount > 0) {
        toast.warning(`⚠️ ${errorCount} record(s) failed to update`);
      }

    } catch (error) {
      console.error('❌ Release payroll error:', error);
      toast.error('❌ Release Failed', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      });
    } finally {
      setIsReleasing(false);
    }
  };

  const handleViewDetails = (record: PayrollRecord) => {
    setSelectedEmployee(record);
    setShowDetailsModal(true);
  };

  /**
   * ✅ STAGE 4: DOWNLOAD PAYSLIPS (ALL-IN-ONE MULTI-PAGE PRINT)
   * Opens ONE print dialog with ALL payslips - user can select which pages to print
   */
  const handleDownloadPayslips = async () => {
    if (payrollRecords.length === 0) {
      toast.warning('No payroll records to download');
      return;
    }

    setIsBatchPrinting(true);

    try {
      toast.info('🖨️ Preparing All Payslips...', {
        description: `Generating ${payrollRecords.length} payslips in one document.`,
        duration: 3000
      });

      // Build array of all payslip data
      const allPayslips = payrollRecords.map(record => {
        // Calculate deferred balance from previous period
        const deferredBalance = getDeferredBalanceFromPreviousCutoff(record.employeeId, payrollPeriod);
        
        return {
          employeeId: record.employeeId,
          employeeName: record.employeeName,
          department: record.department,
          position: 'N/A',
          payPeriod: payrollPeriod,
          paymentDate: record.payDate || new Date().toLocaleDateString(),
          basicSalary: record.basicPay,
          overtimePay: record.overtimePay,
          nightDifferential: record.nightDiff || 0,
          leavePay: record.leavePay || 0,
          restDayPay: record.restDayPay || 0,
          restDayType: record.restDayType || null,
          restDayHasNightShift: record.restDayHasNightShift || false,
          holidayPay: record.holidayPay || 0,
          additionalShiftPay: record.additionalShiftPay || 0,
          additionalShiftBasePay: record.additionalShiftBasePay || 0,
          additionalShiftHolidayPay: record.additionalShiftHolidayPay || 0,
          additionalShiftNightDiff: record.additionalShiftNightDiff || 0,
          additionalShiftLateDeductions: record.additionalShiftLateDeductions || 0,
          additionalShiftUndertimeDeductions: record.additionalShiftUndertimeDeductions || 0,
          additionalShiftCount: record.additionalShiftCount || 0,
          allowances: (record.mealAllowance || 0) + (record.transportAllowance || 0),
          grossPay: record.grossPay,
          sss: record.sss,
          philHealth: record.philHealth,
          pagIbig: record.pagibig,
          withholdingTax: record.tax,
          lateUndertime: (record.lateDeductions || 0) + (record.undertimeDeductions || 0),
          otherDeductions: (record.loanDeductions || 0) + (record.companyDeductions || 0),
          deferredBalance: deferredBalance, // ✅ ADD DEFERRED BALANCE
          totalDeductions: record.totalDeductions,
          netPay: record.netPay
        };
      });

      console.log(`📄 Opening print dialog with ${allPayslips.length} payslips`);
      
      // ✅ Generate ONE multi-page document with ALL payslips
      await generatePayslipPDF(allPayslips);
      
      toast.success('✅ Print Dialog Opened!', {
        description: `All ${allPayslips.length} payslips ready. Select pages to print.`
      });

    } catch (error) {
      console.error('❌ Print error:', error);
      toast.error('❌ Print Failed', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      });
    } finally {
      setIsBatchPrinting(false);
    }
  };

  /**
   * ✅ PRINT PAYROLL SUMMARY
   * Generates a PDF summary of the entire payroll period
   */
  const handlePrintSummary = async () => {
    if (payrollRecords.length === 0) {
      toast.warning('No payroll data to print');
      return;
    }

    try {
      toast.info('🖨️ Generating Payroll Summary...', {
        description: 'Preparing PDF document',
        duration: 2000
      });

      const summaryData = {
        period: payrollPeriod,
        totalGrossPay,
        totalDeductions,
        totalNetPay,
        employeeCount: payrollRecords.length,
        totalSSS,
        totalPhilHealth,
        totalPagibig,
        totalTax,
        status: payrollStatus === 'draft' ? 'Draft' :
                payrollStatus === 'computed' ? 'Computed' :
                payrollStatus === 'locked' ? 'Locked' : 'Released',
        generatedDate: new Date().toLocaleString('en-PH', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      };

      await generatePayrollSummaryPDF(summaryData);
      
      toast.success('✅ Summary Ready!', {
        description: 'Print dialog opened'
      });
    } catch (error) {
      console.error('❌ Print error:', error);
      toast.error('❌ Print Failed', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      });
    }
  };

  const handleExportToExcel = () => {
    if (payrollRecords.length === 0) {
      toast.warning('No payroll records to export');
      return;
    }

    const excelData = payrollRecords.map(record => ({
      employeeId: record.employeeId,
      employeeName: record.employeeName,
      department: record.department,
      position: 'N/A',
      basicSalary: record.basicPay,
      overtimePay: record.overtimePay,
      nightDifferential: record.nightDiff || 0,
      allowances: (record.mealAllowance || 0) + (record.transportAllowance || 0),
      grossPay: record.grossPay,
      sss: record.sss,
      philHealth: record.philHealth,
      pagIbig: record.pagibig,
      withholdingTax: record.tax,
      lateUndertime: (record.lateDeductions || 0) + (record.undertimeDeductions || 0),
      loanDeductions: record.loanDeductions || 0,
      otherDeductions: record.companyDeductions || 0,
      totalDeductions: record.totalDeductions,
      netPay: record.netPay,
      status: record.status
    }));
    
    exportPayrollToExcel(excelData, `Payroll_${payrollPeriod.replace(/\s+/g, '_')}`);
    toast.success('📊 Payroll Exported to Excel!', {
      description: `${payrollRecords.length} employee records exported successfully`
    });
  };

  const handlePrintPayslip = (record: PayrollRecord) => {
    // Calculate deferred balance from previous period
    const deferredBalance = getDeferredBalanceFromPreviousCutoff(record.employeeId, payrollPeriod);
    
    const payslipData = {
      employeeId: record.employeeId,
      employeeName: record.employeeName,
      department: record.department,
      position: 'N/A',
      payPeriod: payrollPeriod,
      paymentDate: record.payDate || new Date().toLocaleDateString(),
      basicSalary: record.basicPay,
      overtimePay: record.overtimePay,
      nightDifferential: record.nightDiff || 0,
      leavePay: record.leavePay || 0,
      restDayPay: record.restDayPay || 0,
      restDayType: record.restDayType || null,
      restDayHasNightShift: record.restDayHasNightShift || false,
      holidayPay: record.holidayPay || 0,
      additionalShiftPay: record.additionalShiftPay || 0,
      additionalShiftBasePay: record.additionalShiftBasePay || 0,
      additionalShiftHolidayPay: record.additionalShiftHolidayPay || 0,
      additionalShiftNightDiff: record.additionalShiftNightDiff || 0,
      additionalShiftLateDeductions: record.additionalShiftLateDeductions || 0,
      additionalShiftUndertimeDeductions: record.additionalShiftUndertimeDeductions || 0,
      additionalShiftCount: record.additionalShiftCount || 0,
      allowances: (record.mealAllowance || 0) + (record.transportAllowance || 0),
      grossPay: record.grossPay,
      sss: record.sss,
      philHealth: record.philHealth,
      pagIbig: record.pagibig,
      withholdingTax: record.tax,
      lateUndertime: (record.lateDeductions || 0) + (record.undertimeDeductions || 0),
      otherDeductions: (record.loanDeductions || 0) + (record.companyDeductions || 0),
      deferredBalance: deferredBalance, // ✅ ADD DEFERRED BALANCE
      totalDeductions: record.totalDeductions,
      netPay: record.netPay
    };
    
    generatePayslipPDF(payslipData);
    toast.success('📄 Payslip Generated', {
      description: `PDF generated for ${record.employeeName}`
    });
  };

  const totalGrossPay = payrollRecords.reduce((sum, r) => sum + r.grossPay, 0);
  const totalDeductions = payrollRecords.reduce((sum, r) => sum + (r.appliedDeductions || r.totalDeductions), 0);
  const totalNetPay = payrollRecords.reduce((sum, r) => sum + r.netPay, 0);
  const totalSSS = payrollRecords.reduce((sum, r) => sum + r.sss, 0);
  const totalPhilHealth = payrollRecords.reduce((sum, r) => sum + r.philHealth, 0);
  const totalPagibig = payrollRecords.reduce((sum, r) => sum + r.pagibig, 0);
  const totalTax = payrollRecords.reduce((sum, r) => sum + r.tax, 0);
  const totalDeferredBalance = payrollRecords.reduce((sum, r) => sum + (r.deferredBalance || 0), 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white mb-2">Payroll Summary</h2>
          <p className="text-gray-400">Compute, lock, and release employee payroll</p>
        </div>
        <div className="flex items-center gap-3">
          {payrollStatus !== 'draft' && (
            <>
              <button
                onClick={handlePrintSummary}
                className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-blue-500/30"
              >
                <Printer className="w-4 h-4" />
                Print Summary
              </button>
              <button
                onClick={handleExportToExcel}
                className="flex items-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-400 rounded-lg transition-colors border border-green-500/30"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export to Excel
              </button>
            </>
          )}
          <span className={`px-3 py-1 rounded-full text-sm border ${
            payrollStatus === 'draft' ? 'bg-gray-500/10 text-gray-400 border-gray-500/30' :
            payrollStatus === 'computed' ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' :
            payrollStatus === 'locked' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30' :
            'bg-green-500/10 text-green-400 border-green-500/30'
          }`}>
            {payrollStatus === 'draft' ? 'Draft' :
             payrollStatus === 'computed' ? 'Computed' :
             payrollStatus === 'locked' ? 'Locked' : 'Released'}
          </span>
        </div>
      </div>

      {/* Period Selection */}
      <div className="dashboard-card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">Payroll Period</label>
            <select
              value={payrollPeriod}
              onChange={(e) => setPayrollPeriod(e.target.value)}
              disabled={payrollStatus === 'locked' || payrollStatus === 'released'}
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none disabled:opacity-50"
            >
              {periodOptions.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <button
          onClick={handleComputePayroll}
          disabled={isComputing || (payrollStatus !== 'draft' && payrollStatus !== 'computed')}
          className="dashboard-card hover:border-blue-500/50 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="flex items-center gap-3 mb-3">
            {isComputing ? (
              <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
            ) : (
              <Calculator className="w-6 h-6 text-blue-400" />
            )}
            <h4 className="text-white">Compute Payroll</h4>
          </div>
          <p className="text-gray-400 text-sm">
            {isComputing ? 'Computing...' : 'Calculate all deductions'}
          </p>
        </button>

        <button
          onClick={handleLockPayroll}
          disabled={isLocking || payrollStatus !== 'computed'}
          className="dashboard-card hover:border-yellow-500/50 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="flex items-center gap-3 mb-3">
            {isLocking ? (
              <Loader2 className="w-6 h-6 text-yellow-400 animate-spin" />
            ) : (
              <Lock className="w-6 h-6 text-yellow-400" />
            )}
            <h4 className="text-white">Lock Payroll</h4>
          </div>
          <p className="text-gray-400 text-sm">
            {isLocking ? 'Locking...' : 'Freeze amounts & prepare'}
          </p>
        </button>

        <button
          onClick={handleReleasePayroll}
          disabled={isReleasing || payrollStatus !== 'locked'}
          className="dashboard-card hover:border-green-500/50 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="flex items-center gap-3 mb-3">
            {isReleasing ? (
              <Loader2 className="w-6 h-6 text-green-400 animate-spin" />
            ) : (
              <Send className="w-6 h-6 text-green-400" />
            )}
            <h4 className="text-white">Release Payroll</h4>
          </div>
          <p className="text-gray-400 text-sm">
            {isReleasing ? 'Releasing...' : 'Confirm payment'}
          </p>
        </button>

        <button
          onClick={handleDownloadPayslips}
          disabled={payrollStatus === 'draft' || isBatchPrinting}
          className="dashboard-card hover:border-purple-500/50 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="flex items-center gap-3 mb-3">
            {isBatchPrinting ? (
              <Loader2 className="w-6 h-6 text-purple-400 animate-spin" />
            ) : (
              <Download className="w-6 h-6 text-purple-400" />
            )}
            <h4 className="text-white">Download Payslips</h4>
          </div>
          <p className="text-gray-400 text-sm">
            {isBatchPrinting ? 'Preparing payslips...' : 'Print all payslips'}
          </p>
        </button>
      </div>

      {/* Status Info */}
      {payrollStatus === 'draft' && (
        <div className="dashboard-card bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
          <div className="flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-blue-400 mt-1" />
            <div>
              <h4 className="text-white mb-2">Ready to Compute</h4>
              <p className="text-gray-400 text-sm">
                Click &quot;Compute Payroll&quot; to calculate all employee salaries, deductions, and net pay for this period.
                The system will automatically process: Basic Pay, Night Differential, Overtime, Allowances, 
                Government Deductions (SSS, PhilHealth, Pag-IBIG, Tax), Late/Undertime, and Loan Deductions.
              </p>
            </div>
          </div>
        </div>
      )}

      {payrollStatus === 'computed' && (
        <div className="dashboard-card bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 border-yellow-500/20">
          <div className="flex items-start gap-4">
            <CheckCircle className="w-6 h-6 text-yellow-400 mt-1" />
            <div>
              <h4 className="text-white mb-2">Payroll Computed</h4>
              <p className="text-gray-400 text-sm">
                Review the computations below. When ready, click &quot;Lock Payroll&quot; to finalize, then &quot;Release Payroll&quot; to make payslips visible to employees.
              </p>
            </div>
          </div>
        </div>
      )}

      {payrollStatus === 'locked' && (
        <div className="dashboard-card bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
          <div className="flex items-start gap-4">
            <Lock className="w-6 h-6 text-green-400 mt-1" />
            <div>
              <h4 className="text-white mb-2">Payroll Locked</h4>
              <p className="text-gray-400 text-sm">
                Payroll is finalized and frozen. Click &quot;Release Payroll&quot; to make payslips visible to employees and confirm payment processing.
              </p>
            </div>
          </div>
        </div>
      )}

      {payrollStatus === 'released' && (
        <div className="dashboard-card bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
          <div className="flex items-start gap-4">
            <CheckCircle className="w-6 h-6 text-purple-400 mt-1" />
            <div>
              <h4 className="text-white mb-2">Payroll Released</h4>
              <p className="text-gray-400 text-sm">
                Payroll has been released for payment. All overtime requests have been marked as paid. This period is complete.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="dashboard-card">
          <h4 className="text-white text-sm mb-2">Total Gross Pay</h4>
          <p className="text-3xl text-green-400 mb-1">₱{totalGrossPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <p className="text-gray-400 text-sm">Before deductions</p>
        </div>

        <div className="dashboard-card">
          <h4 className="text-white text-sm mb-2">Applied Deductions</h4>
          <p className="text-3xl text-red-400 mb-1">₱{totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <p className="text-gray-400 text-sm">Deducted this period</p>
        </div>

        <div className="dashboard-card">
          <h4 className="text-white text-sm mb-2">Total Net Pay</h4>
          <p className="text-3xl text-blue-400 mb-1">₱{totalNetPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <p className="text-gray-400 text-sm">To be paid out</p>
        </div>

        <div className="dashboard-card">
          <h4 className="text-white text-sm mb-2">Employees</h4>
          <p className="text-3xl text-purple-400 mb-1">{payrollRecords.length}</p>
          <p className="text-gray-400 text-sm">In this period</p>
        </div>
      </div>

      {/* Government Remittances Summary */}
      <div className="dashboard-card">
        <h3 className="text-white mb-4">Government Remittances Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/30">
            <p className="text-gray-400 text-sm mb-1">SSS Total</p>
            <p className="text-blue-400 text-xl">₱{totalSSS.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            <p className="text-gray-400 text-xs mt-1">Employee share (semi-monthly)</p>
          </div>
          <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/30">
            <p className="text-gray-400 text-sm mb-1">PhilHealth Total</p>
            <p className="text-green-400 text-xl">₱{totalPhilHealth.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            <p className="text-gray-400 text-xs mt-1">Employee share (semi-monthly)</p>
          </div>
          <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
            <p className="text-gray-400 text-sm mb-1">Pag-IBIG Total</p>
            <p className="text-yellow-400 text-xl">₱{totalPagibig.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            <p className="text-gray-400 text-xs mt-1">Employee share (semi-monthly)</p>
          </div>
          <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/30">
            <p className="text-gray-400 text-sm mb-1">Withholding Tax</p>
            <p className="text-red-400 text-xl">₱{totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            <p className="text-gray-400 text-xs mt-1">To be remitted to BIR (semi-monthly)</p>
          </div>
        </div>
      </div>

      {/* Payroll Records Table */}
      <div className="dashboard-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white">Employee Payroll Records</h3>
        </div>
        
        {payrollRecords.length === 0 ? (
          <div className="text-center py-12">
            <Calculator className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No payroll records for this period</p>
            <p className="text-gray-500 text-sm mt-1">Click &quot;Compute Payroll&quot; to generate records</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left py-3 px-4 text-gray-400">Employee</th>
                  <th className="text-right py-3 px-4 text-gray-400">Basic Pay</th>
                  <th className="text-right py-3 px-4 text-gray-400">Gross Pay</th>
                  <th className="text-right py-3 px-4 text-gray-400">Applied Deductions</th>
                  <th className="text-right py-3 px-4 text-gray-400">Previous Deferred</th>
                  <th className="text-right py-3 px-4 text-gray-400">Deferred Balance</th>
                  <th className="text-right py-3 px-4 text-gray-400">Net Pay</th>
                  <th className="text-center py-3 px-4 text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {payrollRecords.map((record, index) => (
                  <tr key={`${record.id}-${index}`} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div>
                        <p className="text-white">{record.employeeName}</p>
                        <p className="text-gray-400 text-xs">{record.employeeId}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right text-gray-300">
                      ₱{record.basicPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right text-green-400">
                      ₱{record.grossPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right text-red-400">
                      ₱{(record.appliedDeductions || record.totalDeductions).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {(() => {
                        const previousDeferred = getDeferredBalanceFromPreviousCutoff(record.employeeId, payrollPeriod);
                        return previousDeferred > 0 ? (
                          <span className="text-orange-400 font-semibold">
                            ₱{previousDeferred.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        ) : (
                          <span className="text-gray-500">-</span>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {record.deferredBalance && record.deferredBalance > 0 ? (
                        <span className="text-yellow-400 font-semibold">
                          ₱{record.deferredBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      ) : (
                        <span className="text-gray-500">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className={`font-semibold ${
                        record.hasDeferred && record.netPay < 500 
                          ? 'text-yellow-400' 
                          : 'text-blue-400'
                      }`}>
                        ₱{record.netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex gap-2 justify-center">
                        <button
                          onClick={() => handleViewDetails(record)}
                          className="p-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {payrollStatus !== 'draft' && (
                          <button
                            onClick={() => handlePrintPayslip(record)}
                            className="p-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 rounded-lg transition-colors"
                            title="Print Payslip"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payroll Details Modal */}
      {showDetailsModal && selectedEmployee && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a2332] border border-gray-700 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h3 className="text-white mb-1">Payroll Details</h3>
                <p className="text-gray-400 text-sm">{selectedEmployee.employeeName} ({selectedEmployee.employeeId})</p>
                <p className="text-gray-400 text-sm">Period: {payrollPeriod}</p>
              </div>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {/* Deductions */}
              <div>
                <h4 className="text-white mb-3">Deductions</h4>
                <div className="space-y-2">
                  {/* ✅ DEFERRED FROM PREVIOUS PERIOD - Inside Deductions */}
                  {(() => {
                    const previousDeferred = getDeferredBalanceFromPreviousCutoff(selectedEmployee.employeeId, payrollPeriod);
                    if (previousDeferred > 0) {
                      return (
                        <div className="p-4 bg-gradient-to-br from-orange-500/20 to-orange-600/10 rounded-lg border border-orange-500/30 mb-3">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-orange-400 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <h4 className="text-orange-400 font-semibold mb-2">📋 Deferred from Previous Period</h4>
                              <p className="text-gray-300 text-sm mb-3">
                                Unpaid deductions from the previous payroll period have been applied to this period's total deductions.
                              </p>
                              <div className="flex justify-between items-center p-3 bg-orange-500/10 rounded border border-orange-500/30">
                                <span className="text-orange-400 font-semibold">Previous Deferred Amount</span>
                                <span className="text-orange-400 text-xl font-bold">₱{previousDeferred.toFixed(2)}</span>
                              </div>
                              <p className="text-gray-400 text-xs mt-2">This amount is included in Total Deductions below</p>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                    <span className="text-gray-400">SSS Contribution</span>
                    <span className="text-red-400">₱{selectedEmployee.sss.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                    <span className="text-gray-400">PhilHealth Contribution</span>
                    <span className="text-red-400">₱{selectedEmployee.philHealth.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                    <span className="text-gray-400">Pag-IBIG Contribution</span>
                    <span className="text-red-400">₱{selectedEmployee.pagibig.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                    <span className="text-gray-400">Withholding Tax</span>
                    <span className="text-red-400">₱{selectedEmployee.tax.toFixed(2)}</span>
                  </div>
                  {(() => {
                    const tardinessTotal = (selectedEmployee.lateDeductions || 0) + (selectedEmployee.undertimeDeductions || 0) + (selectedEmployee.absentDeductions || 0);
                    if (tardinessTotal > 0) {
                      return (
                        <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                          <span className="text-gray-400">Tardiness</span>
                          <span className="text-red-400">₱{tardinessTotal.toFixed(2)}</span>
                        </div>
                      );
                    }
                    return null;
                  })()}
                  {(selectedEmployee.loanDeductions || 0) > 0 && (
                    <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                      <span className="text-gray-400">Loan Deductions</span>
                      <span className="text-red-400">₱{(selectedEmployee.loanDeductions || 0).toFixed(2)}</span>
                    </div>
                  )}
                  {(selectedEmployee.companyDeductions || 0) > 0 && (
                    <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                      <span className="text-gray-400">Other Deductions</span>
                      <span className="text-red-400">₱{(selectedEmployee.companyDeductions || 0).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between p-3 bg-red-500/20 rounded border border-red-500/30">
                    <span className="text-white font-semibold">Total Deductions</span>
                    <span className="text-red-400 text-lg font-bold">₱{selectedEmployee.totalDeductions.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Earnings */}
              <div>
                <h4 className="text-white mb-3">Earnings</h4>
                <div className="space-y-2">
                  <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                    <span className="text-gray-400">Basic Pay</span>
                    <span className="text-white">₱{selectedEmployee.basicPay.toFixed(2)}</span>
                  </div>
                  {selectedEmployee.overtimePay > 0 && (
                    <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                      <span className="text-gray-400">Overtime Pay</span>
                      <span className="text-white">₱{selectedEmployee.overtimePay.toFixed(2)}</span>
                    </div>
                  )}
                  {/* ✅ CONDITIONAL DISPLAY - Rest Day Pay OR Night Diff + Holiday Pay */}
                  {(() => {
                    const hasRestDayPay = (selectedEmployee.restDayPay || 0) > 0;
                    if (hasRestDayPay) {
                      // Show Rest Day Pay with formula
                      const restDayLabel = (() => {
                        if (selectedEmployee.restDayType === 'regular_holiday') {
                          return selectedEmployee.restDayHasNightShift 
                            ? 'Rest Day Pay (RH+RD+ND: 2.86×)' 
                            : 'Rest Day Pay (2.60×)';
                        } else if (selectedEmployee.restDayType === 'special_holiday') {
                          return selectedEmployee.restDayHasNightShift 
                            ? 'Rest Day Pay (SH+RD+ND: 1.65×)' 
                            : 'Rest Day Pay (1.50×)';
                        } else {
                          return selectedEmployee.restDayHasNightShift 
                            ? 'Rest Day Pay (RD+ND: 1.43×)' 
                            : 'Rest Day Pay (1.30×)';
                        }
                      })();
                      return (
                        <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                          <span className="text-gray-400">{restDayLabel}</span>
                          <span className="text-white">₱{selectedEmployee.restDayPay!.toFixed(2)}</span>
                        </div>
                      );
                    } else {
                      // Show Night Diff & Holiday Pay separately
                      return (
                        <>
                          {(selectedEmployee.nightDiff || 0) > 0 && (
                            <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                              <span className="text-gray-400">Night Differential</span>
                              <span className="text-white">₱{(selectedEmployee.nightDiff || 0).toFixed(2)}</span>
                            </div>
                          )}
                          {(selectedEmployee.holidayPay || 0) > 0 && (
                            <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                              <span className="text-gray-400">Holiday Pay</span>
                              <span className="text-white">₱{(selectedEmployee.holidayPay || 0).toFixed(2)}</span>
                            </div>
                          )}
                        </>
                      );
                    }
                  })()}
                  {/* ✅ LEAVE PAY */}
                  {(selectedEmployee.leavePay || 0) > 0 && (
                    <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                      <span className="text-gray-400">Leave Pay</span>
                      <span className="text-white">₱{selectedEmployee.leavePay!.toFixed(2)}</span>
                    </div>
                  )}
                  {/* ✅ ADDITIONAL SHIFT PAY */}
                  {(selectedEmployee.additionalShiftPay || 0) > 0 && (selectedEmployee.additionalShiftCount || 0) > 0 && (
                    <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                      <span className="text-gray-400">
                        Additional Shift Pay ({selectedEmployee.additionalShiftCount} shift{selectedEmployee.additionalShiftCount! > 1 ? 's' : ''})
                      </span>
                      <span className="text-white">₱{selectedEmployee.additionalShiftPay!.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between p-3 bg-green-500/20 rounded border border-green-500/30">
                    <span className="text-white font-semibold">Gross Pay</span>
                    <span className="text-green-400 text-lg font-bold">₱{selectedEmployee.grossPay.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* ✅ Deferred Balance Warning (if applicable) */}
              {selectedEmployee.hasDeferred && selectedEmployee.deferredBalance && selectedEmployee.deferredBalance > 0 && (
                <div className="p-4 bg-gradient-to-br from-yellow-500/20 to-yellow-600/10 rounded-lg border border-yellow-500/30">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <h4 className="text-yellow-400 font-semibold mb-2">⚠️ Deferred Deductions</h4>
                      <p className="text-gray-300 text-sm mb-3">
                        Insufficient gross pay. Government contributions and loans have been deferred to next period.
                      </p>
                      <div className="flex justify-between items-center p-3 bg-yellow-500/10 rounded border border-yellow-500/30">
                        <span className="text-yellow-400 font-semibold">Deferred Balance</span>
                        <span className="text-yellow-400 text-xl font-bold">₱{selectedEmployee.deferredBalance.toFixed(2)}</span>
                      </div>
                      <p className="text-gray-400 text-xs mt-2">To be applied in next payroll period</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Net Pay */}
              <div className={`p-4 bg-gradient-to-br rounded-lg border ${
                selectedEmployee.hasDeferred && selectedEmployee.netPay < 500
                  ? 'from-yellow-500/20 to-yellow-600/10 border-yellow-500/30'
                  : 'from-blue-500/20 to-blue-600/10 border-blue-500/30'
              }`}>
                <div className="flex justify-between items-center">
                  <span className="text-white text-lg font-semibold">Net Pay</span>
                  <span className={`text-2xl font-bold ${
                    selectedEmployee.hasDeferred && selectedEmployee.netPay < 500
                      ? 'text-yellow-400'
                      : 'text-blue-400'
                  }`}>
                    ₱{Math.round(selectedEmployee.netPay).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setShowDetailsModal(false)}
                className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PayrollProcessingPage;
