import { useState, useEffect } from 'react';
import { 
  Search,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  ChevronDown,
  ChevronRight,
  Download,
  Eye
} from 'lucide-react';
import { getAllUsers, SystemUser } from '../../utils/userStorage';
import { 
  getAllLeaveRequests, 
  getAllOvertimeRequests 
} from '../../utils/requestStorage';
import { computePayroll, computeGovernmentContributions } from '../../utils/payrollComputation'; // ✅ REAL PH PAYROLL

type ViewTab = 'history' | 'breakdown' | 'government';

interface PayrollRecord {
  id: string;
  period: string;
  periodStart: string;
  periodEnd: string;
  grossPay: number;
  totalDeductions: number;
  netPay: number;
  status: 'paid' | 'processing';
}

interface PayrollBreakdown {
  earnings: {
    basicPay: number;
    additionalShiftPay: number; // ✅ NEW: Double shift pay
    additionalShiftDetails?: string; // ✅ NEW: Details breakdown
    overtime: number;
    nightDiff: number;
    leavePay: number;
    holidayPay: number;
    allowances: number;
  };
  deductions: {
    sss: number;
    philhealth: number;
    pagibig: number;
    tax: number;
    loans: number;
    other: number;
  };
}

interface GovernmentContribution {
  period: string;
  sss: { employee: number; employer: number };
  philhealth: { employee: number; employer: number };
  pagibig: { employee: number; employer: number };
  tax: number;
}

function EmployeePayrollHistoryPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<SystemUser | null>(null);
  const [activeTab, setActiveTab] = useState<ViewTab>('history');
  const [expandedRecord, setExpandedRecord] = useState<string | null>(null);
  const [showEmployeeList, setShowEmployeeList] = useState(false);
  const [employees, setEmployees] = useState<SystemUser[]>([]);
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([]);

  useEffect(() => {
    loadEmployees();
  }, []);

  useEffect(() => {
    if (selectedEmployee) {
      computePayrollHistory(selectedEmployee);
    }
  }, [selectedEmployee]);

  const loadEmployees = () => {
    const allUsers = getAllUsers().filter(u => u.status === 'active');
    setEmployees(allUsers);
  };

  const computePayrollHistory = (employee: SystemUser) => {
    // Generate payroll for last 6 periods (semi-monthly: 1-15, 16-end)
    const records: PayrollRecord[] = [];
    const today = new Date();
    
    for (let i = 0; i < 6; i++) {
      const month = new Date(today.getFullYear(), today.getMonth() - Math.floor(i / 2), 1);
      const isFirstHalf = i % 2 === 0;
      
      const periodStart = isFirstHalf 
        ? new Date(month.getFullYear(), month.getMonth(), 1)
        : new Date(month.getFullYear(), month.getMonth(), 16);
      
      const periodEnd = isFirstHalf
        ? new Date(month.getFullYear(), month.getMonth(), 15)
        : new Date(month.getFullYear(), month.getMonth() + 1, 0);

      // ✅ GET REAL APPROVED REQUESTS FOR THIS PERIOD
      const overtimeRequests = getAllOvertimeRequests().filter(ot => 
        ot.employeeId === employee.id &&
        ot.status === 'approved' &&
        new Date(ot.date) >= periodStart &&
        new Date(ot.date) <= periodEnd
      );

      const leaveRequests = getAllLeaveRequests().filter(leave =>
        leave.employeeId === employee.id &&
        leave.status === 'accounting-approved' &&
        new Date(leave.startDate) >= periodStart &&
        new Date(leave.endDate) <= periodEnd
      );

      // ✅ USE REAL PH PAYROLL COMPUTATION
      const payrollData = computePayroll(
        employee,
        periodStart,
        periodEnd,
        overtimeRequests,
        leaveRequests,
        0, // late minutes (can be enhanced later)
        0  // loan deductions (can be enhanced later)
      );

      records.push({
        id: `PR${Date.now()}-${i}`,
        period: `${periodStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${periodEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
        periodStart: periodStart.toISOString().split('T')[0],
        periodEnd: periodEnd.toISOString().split('T')[0],
        grossPay: payrollData.grossPay,
        totalDeductions: payrollData.totalDeductions,
        netPay: payrollData.netPay,
        status: i === 0 ? 'processing' : 'paid'
      });
    }

    setPayrollRecords(records);
  };

  const getPayrollBreakdown = (record: PayrollRecord): PayrollBreakdown => {
    if (!selectedEmployee) {
      return {
        earnings: { basicPay: 0, additionalShiftPay: 0, overtime: 0, nightDiff: 0, leavePay: 0, holidayPay: 0, allowances: 0 },
        deductions: { sss: 0, philhealth: 0, pagibig: 0, tax: 0, loans: 0, other: 0 }
      };
    }

    // ✅ RECOMPUTE REAL PAYROLL FOR THIS PERIOD
    const periodStart = new Date(record.periodStart);
    const periodEnd = new Date(record.periodEnd);

    const overtimeRequests = getAllOvertimeRequests().filter(ot => 
      ot.employeeId === selectedEmployee.id &&
      ot.status === 'approved' &&
      ot.date >= record.periodStart &&
      ot.date <= record.periodEnd
    );

    const leaveRequests = getAllLeaveRequests().filter(leave =>
      leave.employeeId === selectedEmployee.id &&
      leave.status === 'accounting-approved' &&
      leave.startDate >= record.periodStart &&
      leave.endDate <= record.periodEnd
    );

    const payrollData = computePayroll(
      selectedEmployee,
      periodStart,
      periodEnd,
      overtimeRequests,
      leaveRequests,
      0,
      0
    );

    return {
      earnings: {
        basicPay: payrollData.basicPay,
        additionalShiftPay: payrollData.additionalShiftPay || 0,
        additionalShiftDetails: payrollData.additionalShiftDetails,
        overtime: payrollData.regularOT + payrollData.restDayOT + payrollData.holidayOT,
        nightDiff: payrollData.nightDifferential,
        leavePay: payrollData.leavePay || 0,
        holidayPay: payrollData.holidayOT,
        allowances: payrollData.riceAllowance + payrollData.mealAllowance
      },
      deductions: {
        sss: payrollData.sssEE,
        philhealth: payrollData.philhealthEE,
        pagibig: payrollData.pagibigEE,
        tax: payrollData.withholdingTax,
        loans: payrollData.loanDeductions,
        other: payrollData.lateDeductions
      }
    };
  };

  const getGovernmentContributions = (): GovernmentContribution[] => {
    if (!selectedEmployee) return [];

    // ✅ USE REAL PH GOVERNMENT CONTRIBUTION COMPUTATION
    const govContrib = computeGovernmentContributions(selectedEmployee);

    return payrollRecords.map(record => {
      return {
        period: record.period,
        sss: { employee: govContrib.sssEE / 2, employer: govContrib.sssER / 2 }, // Semi-monthly
        philhealth: { employee: govContrib.philhealthEE / 2, employer: govContrib.philhealthER / 2 },
        pagibig: { employee: govContrib.pagibigEE / 2, employer: govContrib.pagibigER / 2 },
        tax: govContrib.withholdingTax / 2
      };
    });
  };

  const filteredEmployees = employees.filter(emp =>
    emp.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleExport = () => {
    if (!selectedEmployee) return;

    const csv = [
      ['Period', 'Gross Pay', 'Deductions', 'Net Pay', 'Status'],
      ...payrollRecords.map(record => [
        record.period,
        record.grossPay.toFixed(2),
        record.totalDeductions.toFixed(2),
        record.netPay.toFixed(2),
        record.status
      ])
    ].map(row => row.join(',')).join('\\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payroll-history-${selectedEmployee.id}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-white text-2xl mb-1">Employee Payroll History</h1>
          <p className="text-gray-400 text-sm">View detailed payroll records per employee</p>
        </div>
        {selectedEmployee && (
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/40 text-blue-400 rounded-lg transition-all"
          >
            <Download className="w-4 h-4 inline mr-2" />
            Export History
          </button>
        )}
      </div>

      {/* Employee Selector */}
      <div className="bg-[#0d1117] border border-gray-800/50 rounded-xl p-5">
        <label className="text-gray-400 text-sm mb-3 block">Select Employee</label>
        <div className="relative">
          <button
            onClick={() => setShowEmployeeList(!showEmployeeList)}
            className="w-full bg-gray-900/50 border border-gray-700/50 rounded-lg px-4 py-3 text-left flex items-center justify-between hover:border-blue-500/50 transition-colors"
          >
            {selectedEmployee ? (
              <div>
                <p className="text-white">{selectedEmployee.fullName}</p>
                <p className="text-gray-400 text-sm">{selectedEmployee.id} • {selectedEmployee.department}</p>
              </div>
            ) : (
              <p className="text-gray-500">Choose an employee to view payroll history</p>
            )}
            <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showEmployeeList ? 'rotate-180' : ''}`} />
          </button>

          {showEmployeeList && (
            <div className="absolute z-10 w-full mt-2 bg-[#1a2332] border border-gray-700/50 rounded-lg shadow-xl max-h-80 overflow-y-auto">
              <div className="p-3 border-b border-gray-800/50">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, ID, or department..."
                    autoComplete="off"
                    className="w-full bg-gray-900/50 border border-gray-700/50 rounded-lg pl-10 pr-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/50"
                  />
                </div>
              </div>

              <div className="p-2">
                {filteredEmployees.length > 0 ? (
                  filteredEmployees.map(emp => (
                    <button
                      key={emp.id}
                      onClick={() => {
                        setSelectedEmployee(emp);
                        setShowEmployeeList(false);
                        setSearchQuery('');
                      }}
                      className="w-full text-left p-3 hover:bg-gray-800/50 rounded-lg transition-colors"
                    >
                      <p className="text-white">{emp.fullName}</p>
                      <p className="text-gray-400 text-sm">{emp.id} • {emp.department} • {emp.position}</p>
                    </button>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-4">No employees found</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Content - Only show if employee selected */}
      {selectedEmployee ? (
        <>
          {/* Stats Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative overflow-hidden rounded-2xl p-5 backdrop-blur-xl bg-[#252a42]/60 border border-emerald-500/40">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent"></div>
              <div className="relative z-10">
                <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center mb-3 border border-emerald-500/30">
                  <DollarSign className="w-5 h-5 text-emerald-400" />
                </div>
                <p className="text-gray-400 text-xs mb-1">Total Earned (6 months)</p>
                <p className="text-white text-2xl">
                  ₱{payrollRecords.reduce((sum, r) => sum + r.netPay, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl p-5 backdrop-blur-xl bg-[#252a42]/60 border border-blue-500/40">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent"></div>
              <div className="relative z-10">
                <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center mb-3 border border-blue-500/30">
                  <TrendingUp className="w-5 h-5 text-blue-400" />
                </div>
                <p className="text-gray-400 text-xs mb-1">Avg Monthly Gross</p>
                <p className="text-white text-2xl">
                  ₱{(payrollRecords.reduce((sum, r) => sum + r.grossPay, 0) / 3).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl p-5 backdrop-blur-xl bg-[#252a42]/60 border border-orange-500/40">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-transparent"></div>
              <div className="relative z-10">
                <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center mb-3 border border-orange-500/30">
                  <TrendingDown className="w-5 h-5 text-orange-400" />
                </div>
                <p className="text-gray-400 text-xs mb-1">Total Deductions</p>
                <p className="text-white text-2xl">
                  ₱{payrollRecords.reduce((sum, r) => sum + r.totalDeductions, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 border-b border-gray-800/50 pb-2">
            {[
              { id: 'history' as ViewTab, label: 'Payroll History', icon: Calendar },
              { id: 'breakdown' as ViewTab, label: 'Earnings & Deductions', icon: DollarSign },
              { id: 'government' as ViewTab, label: 'Government Contributions', icon: Eye }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${
                  activeTab === tab.id
                    ? 'bg-blue-500/20 border border-blue-500/40 text-blue-400'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800/30'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Payroll History Tab */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              {payrollRecords.map(record => (
                <div
                  key={record.id}
                  className="bg-[#0d1117] border border-gray-800/50 rounded-xl overflow-hidden hover:border-blue-500/30 transition-all"
                >
                  <div className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center border border-blue-500/30">
                          <Calendar className="w-5 h-5 text-blue-400" />
                        </div>
                        <div>
                          <h3 className="text-white">{record.period}</h3>
                          <p className="text-gray-400 text-sm">{record.periodStart} to {record.periodEnd}</p>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm ${
                        record.status === 'paid'
                          ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400'
                          : 'bg-orange-500/20 border border-orange-500/30 text-orange-400'
                      }`}>
                        {record.status === 'paid' ? 'Paid' : 'Processing'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-gray-500 text-xs mb-1">Gross Pay</p>
                        <p className="text-emerald-400">₱{record.grossPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 text-xs mb-1">Deductions</p>
                        <p className="text-red-400">-₱{record.totalDeductions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 text-xs mb-1">Net Pay</p>
                        <p className="text-white">₱{record.netPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Breakdown Tab */}
          {activeTab === 'breakdown' && (
            <div className="space-y-3">
              {payrollRecords.map(record => {
                const breakdown = getPayrollBreakdown(record);
                const isExpanded = expandedRecord === record.id;

                return (
                  <div
                    key={record.id}
                    className="bg-[#0d1117] border border-gray-800/50 rounded-xl overflow-hidden"
                  >
                    <button
                      onClick={() => setExpandedRecord(isExpanded ? null : record.id)}
                      className="w-full p-5 flex items-center justify-between hover:bg-gray-800/20 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                        <div className="text-left">
                          <h3 className="text-white">{record.period}</h3>
                          <p className="text-gray-400 text-sm">Click to view detailed breakdown</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-emerald-400">₱{record.grossPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                        <p className="text-gray-400 text-sm">Gross Pay</p>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-gray-800/50 p-5 space-y-4">
                        {/* Deductions */}
                        <div>
                          <h4 className="text-red-400 mb-3 flex items-center gap-2">
                            <TrendingDown className="w-4 h-4" />
                            Deductions
                          </h4>
                          <div className="grid grid-cols-2 gap-3 pl-6">
                            <div className="flex justify-between">
                              <span className="text-gray-400 text-sm">SSS:</span>
                              <span className="text-white">₱{breakdown.deductions.sss.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400 text-sm">PhilHealth:</span>
                              <span className="text-white">₱{breakdown.deductions.philhealth.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400 text-sm">Pag-IBIG:</span>
                              <span className="text-white">₱{breakdown.deductions.pagibig.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400 text-sm">Withholding Tax:</span>
                              <span className="text-white">₱{breakdown.deductions.tax.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                          </div>
                        </div>

                        {/* Earnings */}
                        <div>
                          <h4 className="text-emerald-400 mb-3 flex items-center gap-2">
                            <TrendingUp className="w-4 h-4" />
                            Earnings
                          </h4>
                          <div className="grid grid-cols-2 gap-3 pl-6">
                            <div className="flex justify-between">
                              <span className="text-gray-400 text-sm">Basic Pay:</span>
                              <span className="text-white">₱{breakdown.earnings.basicPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                            {breakdown.earnings.additionalShiftPay > 0 && (
                              <div className="flex justify-between">
                                <span className="text-gray-400 text-sm">
                                  Additional Shift Pay:
                                  {breakdown.earnings.additionalShiftDetails && (
                                    <span className="block text-xs text-gray-500 mt-0.5">
                                      ({breakdown.earnings.additionalShiftDetails})
                                    </span>
                                  )}
                                </span>
                                <span className="text-green-400 font-semibold">
                                  ₱{breakdown.earnings.additionalShiftPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <span className="text-gray-400 text-sm">Overtime:</span>
                              <span className="text-white">₱{breakdown.earnings.overtime.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400 text-sm">Night Differential:</span>
                              <span className="text-white">₱{breakdown.earnings.nightDiff.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400 text-sm">Leave Pay:</span>
                              <span className="text-white">₱{breakdown.earnings.leavePay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400 text-sm">Holiday Pay:</span>
                              <span className="text-white">₱{breakdown.earnings.holidayPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                          </div>
                        </div>

                        {/* Summary */}
                        <div className="pt-3 border-t border-gray-800/50">
                          <div className="flex justify-between text-lg">
                            <span className="text-gray-400">Net Pay:</span>
                            <span className="text-emerald-400">₱{record.netPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Government Contributions Tab */}
          {activeTab === 'government' && (
            <div className="bg-[#0d1117] border border-gray-800/50 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-800/50">
                      <th className="text-left p-4 text-gray-400 text-sm">Period</th>
                      <th className="text-left p-4 text-gray-400 text-sm">SSS (EE/ER)</th>
                      <th className="text-left p-4 text-gray-400 text-sm">PhilHealth (EE/ER)</th>
                      <th className="text-left p-4 text-gray-400 text-sm">Pag-IBIG (EE/ER)</th>
                      <th className="text-left p-4 text-gray-400 text-sm">Withholding Tax</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getGovernmentContributions().map((contrib, idx) => (
                      <tr key={idx} className="border-b border-gray-800/30 hover:bg-gray-800/20">
                        <td className="p-4 text-white">{contrib.period}</td>
                        <td className="p-4">
                          <p className="text-white text-sm">₱{contrib.sss.employee.toFixed(2)} / ₱{contrib.sss.employer.toFixed(2)}</p>
                        </td>
                        <td className="p-4">
                          <p className="text-white text-sm">₱{contrib.philhealth.employee.toFixed(2)} / ₱{contrib.philhealth.employer.toFixed(2)}</p>
                        </td>
                        <td className="p-4">
                          <p className="text-white text-sm">₱{contrib.pagibig.employee.toFixed(2)} / ₱{contrib.pagibig.employer.toFixed(2)}</p>
                        </td>
                        <td className="p-4 text-white">₱{contrib.tax.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-[#0d1117] border border-gray-800/50 rounded-xl p-12 text-center">
          <div className="w-16 h-16 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-gray-600" />
          </div>
          <h3 className="text-white text-lg mb-2">Select an Employee</h3>
          <p className="text-gray-400">Choose an employee from the dropdown above to view their payroll history</p>
        </div>
      )}
    </div>
  );
}

export default EmployeePayrollHistoryPage;