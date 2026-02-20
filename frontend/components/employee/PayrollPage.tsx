import { useState, useEffect } from 'react';
import { DollarSign, Download, Eye, Calendar, TrendingUp, TrendingDown, FileText, Trash2, AlertTriangle, Ban } from 'lucide-react';
import { toast } from 'sonner';
import { generatePayslipPDF } from '../../utils/exportUtils';
import { getPayrollByEmployee, PayrollRecord, deletePayroll } from '../../utils/payrollStorage';
import { isEmployeeSuspended, getDeferredBalanceFromPreviousCutoff } from '../../utils/deferredBalanceCarryover';

interface Payslip extends PayrollRecord {
  nightDiff?: number;
}

function PayrollPage() {
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [filteredPayslips, setFilteredPayslips] = useState<Payslip[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
  const [availableYears, setAvailableYears] = useState<string[]>([]);
  const [isSuspended, setIsSuspended] = useState(false);

  // Load payroll data
  useEffect(() => {
    const user = localStorage.getItem('currentUser');
    if (user) {
      const userData = JSON.parse(user);
      setCurrentUser(userData);
      loadPayrollData(userData.id);
      
      // ✅ Check if employee is suspended
      const suspended = isEmployeeSuspended(userData.employeeId);
      setIsSuspended(suspended);
    }
  }, []);

  // ✅ LISTEN FOR EMPLOYEE DATA UPDATES (Real-time refresh when employee info is updated)
  useEffect(() => {
    const handleEmployeeDataUpdate = (e: any) => {
      console.log('🔄 Employee data updated - refreshing payroll data...', e.detail);
      const user = localStorage.getItem('currentUser');
      if (user) {
        const userData = JSON.parse(user);
        setCurrentUser(userData);
        loadPayrollData(userData.id);
      }
    };

    window.addEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
    return () => window.removeEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
  }, []);

  // ✅ CHECK FOR SELECTED PAYSLIP DATE (from Timekeeping DTR click)
  useEffect(() => {
    const selectedDate = localStorage.getItem('selectedPayslipDate');
    if (selectedDate && payslips.length > 0) {
      // Find payslip that matches the selected date
      const matchingPayslip = payslips.find(p => {
        // Extract date from period (e.g., "November 1-15, 2024" -> "2024-11")
        // Or match by exact date if payroll record has date field
        return p.period.includes(selectedDate) || p.payDate === selectedDate;
      });

      if (matchingPayslip) {
        setSelectedPayslip(matchingPayslip);
        setShowBreakdown(true);
        toast.info('Payslip Found', {
          description: `Viewing payslip for ${selectedDate}`
        });
      } else {
        toast.warning('No Payslip Found', {
          description: `No payslip record for ${selectedDate}`
        });
      }

      // Clear the selected date from localStorage after handling
      localStorage.removeItem('selectedPayslipDate');
    }
  }, [payslips]);

  const loadPayrollData = (employeeId: string) => {
    // ✅ FILTER: Only show RELEASED payslips to employees
    const records = getPayrollByEmployee(employeeId).filter(p => p.released === true);
    setPayslips(records);
    setFilteredPayslips(records);
    
    // ✅ EXTRACT AVAILABLE YEARS from payslip records
    if (records.length > 0) {
      const years = records.map(record => {
        // Extract year from period (e.g., "February 1-15, 2025" -> "2025")
        const yearMatch = record.period.match(/\d{4}/);
        return yearMatch ? yearMatch[0] : new Date().getFullYear().toString();
      });
      
      // Get unique years and sort in descending order
      const uniqueYears = [...new Set(years)].sort((a, b) => parseInt(b) - parseInt(a));
      setAvailableYears(uniqueYears);
      
      // Set selected year to the most recent year if current selection is not available
      if (uniqueYears.length > 0 && !uniqueYears.includes(selectedYear)) {
        setSelectedYear(uniqueYears[0]);
      }
    } else {
      // No records - show current year only
      const currentYear = new Date().getFullYear().toString();
      setAvailableYears([currentYear]);
      setSelectedYear(currentYear);
    }
  };

  const handleViewPayslip = (payslip: Payslip) => {
    setSelectedPayslip(payslip);
    setShowBreakdown(true);
  };

  const handleDownloadPayslip = (payslip: Payslip) => {
    // ✅ USE ACTUAL EMPLOYEE INFORMATION from currentUser
    const payslipData = {
      employeeId: currentUser?.id || 'N/A',
      employeeName: currentUser?.fullName || 'N/A',
      department: currentUser?.department || 'N/A',
      position: currentUser?.position || 'N/A',
      payPeriod: payslip.period,
      paymentDate: payslip.payDate,
      basicSalary: payslip.basicPay || 0,
      overtimePay: payslip.overtime || payslip.overtimePay || 0,
      nightDifferential: payslip.nightDiff || 0,
      leavePay: payslip.leavePay || 0,
      restDayPay: payslip.restDayPay || 0,
      restDayType: payslip.restDayType || null,
      restDayHasNightShift: payslip.restDayHasNightShift || false,
      holidayPay: payslip.holidayPay || 0,
      additionalShiftPay: payslip.additionalShiftPay || 0,
      additionalShiftBasePay: payslip.additionalShiftBasePay || 0,
      additionalShiftHolidayPay: payslip.additionalShiftHolidayPay || 0,
      additionalShiftNightDiff: payslip.additionalShiftNightDiff || 0,
      additionalShiftLateDeductions: payslip.additionalShiftLateDeductions || 0,
      additionalShiftUndertimeDeductions: payslip.additionalShiftUndertimeDeductions || 0,
      additionalShiftCount: payslip.additionalShiftCount || 0,
      allowances: payslip.allowances || 0,
      grossPay: payslip.grossPay || 0,
      sss: payslip.sss || 0,
      philHealth: payslip.philHealth || 0,
      pagIbig: payslip.pagibig || 0,
      withholdingTax: payslip.tax || 0,
      lateUndertime: (payslip.lateDeductions || 0) + (payslip.undertimeDeductions || 0),
      otherDeductions: payslip.otherDeductions || 0,
      totalDeductions: payslip.totalDeductions || 0,
      netPay: payslip.netPay || 0
    };
    
    generatePayslipPDF(payslipData);
    toast.success('Payslip Downloaded!', {
      description: `Payslip for ${payslip.period} has been saved as PDF.`
    });
  };

  const handleDeletePayslip = (payslipId: string) => {
    // Implement the logic to delete the payslip
    // For example, you might call a function to remove the payslip from storage
    // and then update the state to reflect the change.
    // This is a placeholder for the actual deletion logic.
    deletePayroll(payslipId);
    setPayslips(payslips.filter(p => p.id !== payslipId));
    setFilteredPayslips(filteredPayslips.filter(p => p.id !== payslipId));
    toast.success('Payslip Deleted!', {
      description: 'The payslip has been successfully deleted.'
    });
  };

  const handleFilterPayslips = () => {
    if (selectedMonth === 'all') {
      setFilteredPayslips(payslips);
    } else {
      const filtered = payslips.filter(p => {
        // Period format: "November 1-15, 2024" or "December 16-31, 2024"
        const periodLower = p.period.toLowerCase();
        const monthLower = selectedMonth.toLowerCase();
        
        // Check if period contains the selected month and year
        return periodLower.includes(monthLower) && p.period.includes(selectedYear);
      });
      setFilteredPayslips(filtered);
    }
  };

  // ✅ AUTO-FILTER when month or year changes
  useEffect(() => {
    handleFilterPayslips();
  }, [selectedMonth, selectedYear, payslips]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-white mb-2">Payroll & Payslips</h2>
        <p className="text-gray-400">View your salary details and government contributions</p>
      </div>

      {/* 🚫 SUSPENSION NOTICE */}
      {isSuspended && (
        <div className="dashboard-card bg-gradient-to-br from-red-500/20 to-red-600/10 border-red-500/40">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-red-500/20 rounded-lg">
              <Ban className="w-8 h-8 text-red-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-red-400 font-bold text-lg mb-2">🚫 ACCOUNT SUSPENDED</h3>
              <p className="text-gray-300 mb-3">
                Your account has been suspended due to negative payroll balance during the 16th-End cutoff period.
              </p>
              <div className="p-3 bg-red-500/10 rounded-lg border border-red-500/30 mb-3">
                <p className="text-sm text-red-300">
                  <strong>Reason:</strong> Your deductions exceeded your gross pay, resulting in a negative net pay.
                  According to company policy, deferred balances are only allowed for 1st-15th cutoff periods.
                </p>
              </div>
              <p className="text-gray-400 text-sm">
                <strong className="text-red-400">Action Required:</strong> Please contact HR immediately to resolve this issue.
                Your account will remain suspended until the payroll balance is cleared.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Latest Payslip Summary */}
      {payslips.length > 0 && payslips[0] && (
        <div className="dashboard-card bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-white mb-1">Latest Payslip</h3>
              <p className="text-gray-400 text-sm">{payslips[0].period}</p>
            </div>
            <span className="px-3 py-1 bg-green-500/10 text-green-400 border border-green-500/30 rounded-full text-sm">
              ● Released
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-gray-800/50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-400" />
                <p className="text-gray-400 text-sm">Gross Pay</p>
              </div>
              <p className="text-2xl text-white">₱{(payslips[0].grossPay || 0).toLocaleString()}</p>
            </div>

            <div className="p-4 bg-gray-800/50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <TrendingDown className="w-4 h-4 text-red-400" />
                <p className="text-gray-400 text-sm">Total Deductions</p>
              </div>
              <p className="text-2xl text-white">₱{(payslips[0].totalDeductions || 0).toLocaleString()}</p>
            </div>

            <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/30">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-4 h-4 text-green-400" />
                <p className="text-green-400 text-sm">Net Pay</p>
              </div>
              <p className="text-3xl text-green-400">₱{(payslips[0].netPay || 0).toLocaleString()}</p>
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <button
              onClick={() => handleViewPayslip(payslips[0])}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-blue-500/30"
            >
              <Eye className="w-4 h-4" />
              View Breakdown
            </button>
            <button
              onClick={() => handleDownloadPayslip(payslips[0])}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 rounded-lg transition-colors border border-yellow-500/30"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
          </div>
        </div>
      )}

      {/* Payslip History */}
      <div className="dashboard-card">
        <h3 className="text-white mb-4">Payslip History</h3>
        <div className="space-y-3">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-2 flex-1">
              <Calendar className="w-4 h-4 text-gray-400" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-gray-800/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 flex-1"
              >
                <option value="all">All Months</option>
                <option value="January">January</option>
                <option value="February">February</option>
                <option value="March">March</option>
                <option value="April">April</option>
                <option value="May">May</option>
                <option value="June">June</option>
                <option value="July">July</option>
                <option value="August">August</option>
                <option value="September">September</option>
                <option value="October">October</option>
                <option value="November">November</option>
                <option value="December">December</option>
              </select>
            </div>
            <div className="flex items-center gap-2 flex-1">
              <Calendar className="w-4 h-4 text-gray-400" />
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="bg-gray-800/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 flex-1"
              >
                {availableYears.length > 0 ? (
                  availableYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))
                ) : (
                  <option value={new Date().getFullYear().toString()}>{new Date().getFullYear()}</option>
                )}
              </select>
            </div>
          </div>
          {filteredPayslips.length > 0 ? (
            filteredPayslips.map((payslip) => (
              <div
                key={payslip.id}
                className="flex items-center justify-between p-4 bg-gray-800/50 hover:bg-gray-800/70 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-green-400" />
                  </div>
                  <div>
                    <p className="text-white">{payslip.period}</p>
                    <p className="text-gray-400 text-sm">Pay Date: {payslip.payDate}</p>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-white">₱{(payslip.netPay || 0).toLocaleString()}</p>
                    <p className="text-gray-400 text-sm">Net Pay</p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleViewPayslip(payslip)}
                      className="p-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors"
                      title="View Breakdown"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownloadPayslip(payslip)}
                      className="p-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 rounded-lg transition-colors"
                      title="Download PDF"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeletePayslip(payslip.id)}
                      className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                      title="Delete Payslip"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-gray-500" />
              </div>
              <p className="text-gray-400 mb-1">No Payslips Available</p>
              <p className="text-gray-500 text-sm">Your payslips will appear here once released by Accounting</p>
            </div>
          )}
        </div>
      </div>

      {/* Detailed Breakdown Modal */}
      {showBreakdown && selectedPayslip && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a2332] border border-gray-700 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h3 className="text-white mb-1">Payslip Breakdown</h3>
                <p className="text-gray-400 text-sm">{selectedPayslip.period}</p>
              </div>
              <button
                onClick={() => setShowBreakdown(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Deductions */}
            <div className="mb-6">
              <h4 className="text-white mb-3">Deductions</h4>
              <div className="space-y-2">
                {/* ✅ DEFERRED FROM PREVIOUS PERIOD - Inside Deductions */}
                {(() => {
                  const previousDeferred = getDeferredBalanceFromPreviousCutoff(selectedPayslip.employeeId, selectedPayslip.period);
                  if (previousDeferred > 0) {
                    return (
                      <div className="p-4 bg-gradient-to-br from-orange-500/20 to-orange-600/10 rounded-lg border border-orange-500/30 mb-3">
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-orange-400 mt-0.5 flex-shrink-0" />
                          <div className="flex-1">
                            <h4 className="text-orange-400 font-semibold mb-2">📋 Deferred from Previous Period</h4>
                            <p className="text-gray-300 text-sm mb-3">
                              Unpaid deductions from the previous payroll period have been applied to this period's total deductions.
                            </p>
                            <div className="flex justify-between items-center p-3 bg-orange-500/10 rounded border border-orange-500/30">
                              <span className="text-orange-400 font-semibold">Previous Deferred Amount</span>
                              <span className="text-orange-400 text-xl font-bold">₱{previousDeferred.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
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
                  <span className="text-white">₱{(selectedPayslip.sss || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                  <span className="text-gray-400">PhilHealth</span>
                  <span className="text-white">₱{(selectedPayslip.philHealth || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                  <span className="text-gray-400">Pag-IBIG</span>
                  <span className="text-white">₱{(selectedPayslip.pagibig || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                  <span className="text-gray-400">Withholding Tax</span>
                  <span className="text-white">₱{(selectedPayslip.tax || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                  <span className="text-gray-400">Loans Deductions</span>
                  <span className="text-white">₱{(selectedPayslip.loanDeductions || 0).toLocaleString()}</span>
                </div>
                {(() => {
                  const tardinessTotal = (selectedPayslip.lateDeductions || 0) + (selectedPayslip.undertimeDeductions || 0) + (selectedPayslip.absentDeductions || 0);
                  if (tardinessTotal > 0) {
                    return (
                      <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                        <span className="text-gray-400">Tardiness</span>
                        <span className="text-white">₱{tardinessTotal.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                      </div>
                    );
                  }
                  return null;
                })()}
                {(selectedPayslip.otherDeductions || 0) > 0 && (
                  <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                    <span className="text-gray-400">Other Deductions</span>
                    <span className="text-white">₱{(selectedPayslip.otherDeductions || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="flex justify-between p-3 bg-red-500/10 rounded border border-red-500/30 mt-2">
                  <span className="text-red-400">Total Deductions</span>
                  <span className="text-red-400">₱{(selectedPayslip.totalDeductions || 0).toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Earnings */}
            <div className="mb-6">
              <h4 className="text-white mb-3">Earnings</h4>
              <div className="space-y-2">
                <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                  <span className="text-gray-400">Basic Pay</span>
                  <span className="text-white">₱{(selectedPayslip.basicPay || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                  <div className="flex flex-col">
                    <span className="text-gray-400">Overtime Pay</span>
                    {(selectedPayslip.overtime || 0) > 0 && (
                      <span className="text-gray-500 text-xs mt-1">
                        ✅ PAID - Ready for payroll
                      </span>
                    )}
                  </div>
                  <span className={(selectedPayslip.overtime || 0) > 0 ? "text-green-400" : "text-white"}>
                    ₱{(selectedPayslip.overtime || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {/* ✅ CONDITIONAL DISPLAY - Rest Day Pay OR Night Diff + Holiday Pay */}
                {(() => {
                  const hasRestDayPay = (selectedPayslip.restDayPay || 0) > 0;
                  if (hasRestDayPay) {
                    // Show Rest Day Pay with formula
                    const restDayLabel = (() => {
                      if (selectedPayslip.restDayType === 'regular_holiday') {
                        return selectedPayslip.restDayHasNightShift 
                          ? 'Rest Day Pay (RH+RD+ND: 2.86×)' 
                          : 'Rest Day Pay (2.60×)';
                      } else if (selectedPayslip.restDayType === 'special_holiday') {
                        return selectedPayslip.restDayHasNightShift 
                          ? 'Rest Day Pay (SH+RD+ND: 1.65×)' 
                          : 'Rest Day Pay (1.50×)';
                      } else {
                        return selectedPayslip.restDayHasNightShift 
                          ? 'Rest Day Pay (RD+ND: 1.43×)' 
                          : 'Rest Day Pay (1.30×)';
                      }
                    })();
                    return (
                      <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                        <span className="text-gray-400">{restDayLabel}</span>
                        <span className="text-white">₱{selectedPayslip.restDayPay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                      </div>
                    );
                  } else {
                    // Show Night Diff & Holiday Pay separately
                    return (
                      <>
                        {(selectedPayslip.nightDiff || 0) > 0 && (
                          <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                            <span className="text-gray-400">Night Differential</span>
                            <span className="text-white">₱{(selectedPayslip.nightDiff || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                          </div>
                        )}
                        {(selectedPayslip.holidayPay || 0) > 0 && (
                          <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                            <span className="text-gray-400">Holiday Pay</span>
                            <span className="text-white">₱{(selectedPayslip.holidayPay || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                          </div>
                        )}
                      </>
                    );
                  }
                })()}
                {/* ✅ LEAVE PAY */}
                {(selectedPayslip.leavePay || 0) > 0 && (
                  <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                    <span className="text-gray-400">Leave Pay</span>
                    <span className="text-white">₱{selectedPayslip.leavePay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                {/* ✅ ADDITIONAL SHIFT PAY */}
                {(selectedPayslip.additionalShiftPay || 0) > 0 && (selectedPayslip.additionalShiftCount || 0) > 0 && (
                  <div className="flex justify-between p-2 bg-gray-800/50 rounded">
                    <span className="text-gray-400">
                      Additional Shift Pay ({selectedPayslip.additionalShiftCount} shift{selectedPayslip.additionalShiftCount! > 1 ? 's' : ''})
                    </span>
                    <span className="text-white">₱{selectedPayslip.additionalShiftPay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="flex justify-between p-3 bg-green-500/10 rounded border border-green-500/30 mt-2">
                  <span className="text-green-400">Gross Pay</span>
                  <span className="text-green-400">₱{(selectedPayslip.grossPay || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            {/* Net Pay */}
            <div className="p-4 bg-gradient-to-r from-green-500/20 to-green-600/20 rounded-lg border border-green-500/30">
              <div className="flex justify-between items-center">
                <span className="text-white text-xl">Net Pay</span>
                <span className="text-green-400 text-3xl">₱{Math.round(selectedPayslip.netPay || 0).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
              </div>
            </div>

            <button
              onClick={() => setShowBreakdown(false)}
              className="w-full mt-6 bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default PayrollPage;