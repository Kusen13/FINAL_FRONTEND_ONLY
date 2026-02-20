import { useState, useEffect } from 'react';
import { 
  Download, 
  Calendar,
  TrendingUp,
  Users,
  DollarSign,
  Clock,
  FileText,
  BarChart3,
  PieChart,
  Filter
} from 'lucide-react';
import { getAllUsers } from '../../utils/userStorage';
import { getAllLeaveRequests, getAllOvertimeRequests } from '../../utils/requestStorage';
import { logReportGeneration } from '../../utils/auditLogStorage';

type ReportType = 'payroll-summary' | 'overtime' | 'leave-pay' | 'department-costs' | 'trends';

interface PayrollSummary {
  department: string;
  employees: number;
  grossPay: number;
  deductions: number;
  netPay: number;
}

interface OvertimeCost {
  department: string;
  totalHours: number;
  regularOT: number;
  restDayOT: number;
  holidayOT: number;
  totalCost: number;
}

interface LeavePayCost {
  leaveType: string;
  count: number;
  totalDays: number;
  totalCost: number;
}

interface DepartmentCost {
  department: string;
  headcount: number;
  totalSalary: number;
  overtimeCost: number;
  benefits: number;
  totalCost: number;
}

function ReportsAnalyticsPage() {
  const [activeReport, setActiveReport] = useState<ReportType>('payroll-summary');
  const [selectedPeriod, setSelectedPeriod] = useState('current');
  const [payrollSummary, setPayrollSummary] = useState<PayrollSummary[]>([]);
  const [overtimeCosts, setOvertimeCosts] = useState<OvertimeCost[]>([]);
  const [leavePayCosts, setLeavePayCosts] = useState<LeavePayCost[]>([]);
  const [departmentCosts, setDepartmentCosts] = useState<DepartmentCost[]>([]);

  useEffect(() => {
    loadReportData();
  }, [selectedPeriod]);

  const loadReportData = () => {
    const users = getAllUsers().filter(u => u.status === 'active');
    const leaveRequests = getAllLeaveRequests().filter(l => l.status === 'accounting-approved');
    const overtimeRequests = getAllOvertimeRequests().filter(ot => ot.status === 'accounting-approved');

    // Group by department
    const departments = Array.from(new Set(users.map(u => u.department)));

    // Payroll Summary by Department
    const payrollData: PayrollSummary[] = departments.map(dept => {
      const deptUsers = users.filter(u => u.department === dept);
      const totalGross = deptUsers.reduce((sum, u) => {
        const monthlySalary = parseFloat(u.basicSalary || '25000');
        return sum + monthlySalary;
      }, 0);
      const totalDeductions = totalGross * 0.125; // 12.5% total deductions
      const totalNet = totalGross - totalDeductions;

      return {
        department: dept,
        employees: deptUsers.length,
        grossPay: totalGross,
        deductions: totalDeductions,
        netPay: totalNet
      };
    });

    // Overtime Costs by Department
    const overtimeData: OvertimeCost[] = departments.map(dept => {
      const deptOT = overtimeRequests.filter(ot => {
        const user = users.find(u => u.id === ot.employeeId);
        return user?.department === dept;
      });

      const totalHours = deptOT.reduce((sum, ot) => sum + ot.hours, 0);
      const regularOT = deptOT.filter(ot => ot.type === 'Regular OT').reduce((sum, ot) => sum + ot.estimatedPay, 0);
      const restDayOT = deptOT.filter(ot => ot.type === 'Rest Day OT').reduce((sum, ot) => sum + ot.estimatedPay, 0);
      const holidayOT = deptOT.filter(ot => ot.type === 'Holiday OT').reduce((sum, ot) => sum + ot.estimatedPay, 0);

      return {
        department: dept,
        totalHours,
        regularOT,
        restDayOT,
        holidayOT,
        totalCost: regularOT + restDayOT + holidayOT
      };
    });

    // Leave Pay Costs by Type
    const leaveTypes = Array.from(new Set(leaveRequests.map(l => l.type)));
    const leaveData: LeavePayCost[] = leaveTypes.map(type => {
      const typeLeaves = leaveRequests.filter(l => l.type === type);
      const totalDays = typeLeaves.reduce((sum, l) => sum + l.days, 0);
      const avgDailyRate = 1000; // Simplified average daily rate
      const totalCost = totalDays * avgDailyRate;

      return {
        leaveType: type,
        count: typeLeaves.length,
        totalDays,
        totalCost
      };
    });

    // Department Total Costs
    const deptCostData: DepartmentCost[] = departments.map(dept => {
      const summary = payrollData.find(p => p.department === dept);
      const otCost = overtimeData.find(o => o.department === dept);
      const headcount = summary?.employees || 0;
      const totalSalary = summary?.grossPay || 0;
      const overtimeCost = otCost?.totalCost || 0;
      const benefits = totalSalary * 0.15; // 15% benefits (SSS ER, PhilHealth ER, etc)
      const totalCost = totalSalary + overtimeCost + benefits;

      return {
        department: dept,
        headcount,
        totalSalary,
        overtimeCost,
        benefits,
        totalCost
      };
    });

    setPayrollSummary(payrollData);
    setOvertimeCosts(overtimeData);
    setLeavePayCosts(leaveData);
    setDepartmentCosts(deptCostData);
  };

  const handleExport = () => {
    let csvData: string[][] = [];
    let filename = '';

    switch (activeReport) {
      case 'payroll-summary':
        csvData = [
          ['Department', 'Employees', 'Gross Pay', 'Deductions', 'Net Pay'],
          ...payrollSummary.map(p => [
            p.department,
            p.employees.toString(),
            p.grossPay.toFixed(2),
            p.deductions.toFixed(2),
            p.netPay.toFixed(2)
          ])
        ];
        filename = 'payroll-summary';
        break;
      case 'overtime':
        csvData = [
          ['Department', 'Total Hours', 'Regular OT', 'Rest Day OT', 'Holiday OT', 'Total Cost'],
          ...overtimeCosts.map(o => [
            o.department,
            o.totalHours.toString(),
            o.regularOT.toFixed(2),
            o.restDayOT.toFixed(2),
            o.holidayOT.toFixed(2),
            o.totalCost.toFixed(2)
          ])
        ];
        filename = 'overtime-costs';
        break;
      case 'leave-pay':
        csvData = [
          ['Leave Type', 'Count', 'Total Days', 'Total Cost'],
          ...leavePayCosts.map(l => [
            l.leaveType,
            l.count.toString(),
            l.totalDays.toString(),
            l.totalCost.toFixed(2)
          ])
        ];
        filename = 'leave-pay-costs';
        break;
      case 'department-costs':
        csvData = [
          ['Department', 'Headcount', 'Total Salary', 'Overtime Cost', 'Benefits', 'Total Cost'],
          ...departmentCosts.map(d => [
            d.department,
            d.headcount.toString(),
            d.totalSalary.toFixed(2),
            d.overtimeCost.toFixed(2),
            d.benefits.toFixed(2),
            d.totalCost.toFixed(2)
          ])
        ];
        filename = 'department-costs';
        break;
    }

    const csv = csvData.map(row => row.join(',')).join('\\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();

    // Log the export activity
    logReportGeneration(activeReport, selectedPeriod);
  };

  const getTotalStats = () => {
    const totalEmployees = payrollSummary.reduce((sum, p) => sum + p.employees, 0);
    const totalGross = payrollSummary.reduce((sum, p) => sum + p.grossPay, 0);
    const totalOT = overtimeCosts.reduce((sum, o) => sum + o.totalCost, 0);
    const totalLeave = leavePayCosts.reduce((sum, l) => sum + l.totalCost, 0);

    return { totalEmployees, totalGross, totalOT, totalLeave };
  };

  const stats = getTotalStats();

  const reports = [
    { id: 'payroll-summary' as ReportType, label: 'Payroll Summary', icon: DollarSign, color: 'emerald' },
    { id: 'overtime' as ReportType, label: 'Overtime Analysis', icon: Clock, color: 'blue' },
    { id: 'leave-pay' as ReportType, label: 'Leave Pay Costs', icon: Calendar, color: 'purple' },
    { id: 'department-costs' as ReportType, label: 'Department Costs', icon: BarChart3, color: 'orange' },
    { id: 'trends' as ReportType, label: 'Trends & Insights', icon: TrendingUp, color: 'pink' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-white text-2xl mb-1">Reports & Analytics</h1>
          <p className="text-gray-400 text-sm">Comprehensive payroll and workforce cost analysis</p>
        </div>
        <button
          onClick={handleExport}
          className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/40 text-blue-400 rounded-lg transition-all"
        >
          <Download className="w-4 h-4 inline mr-2" />
          Export Report
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-2xl p-5 backdrop-blur-xl bg-[#252a42]/60 border border-emerald-500/40">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center mb-3 border border-emerald-500/30">
              <Users className="w-5 h-5 text-emerald-400" />
            </div>
            <p className="text-gray-400 text-xs mb-1">Total Employees</p>
            <p className="text-white text-2xl">{stats.totalEmployees}</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-5 backdrop-blur-xl bg-[#252a42]/60 border border-blue-500/40">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center mb-3 border border-blue-500/30">
              <DollarSign className="w-5 h-5 text-blue-400" />
            </div>
            <p className="text-gray-400 text-xs mb-1">Total Gross Pay</p>
            <p className="text-white text-2xl">₱{(stats.totalGross / 1000).toFixed(0)}k</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-5 backdrop-blur-xl bg-[#252a42]/60 border border-purple-500/40">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center mb-3 border border-purple-500/30">
              <Clock className="w-5 h-5 text-purple-400" />
            </div>
            <p className="text-gray-400 text-xs mb-1">Overtime Costs</p>
            <p className="text-white text-2xl">₱{(stats.totalOT / 1000).toFixed(0)}k</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-5 backdrop-blur-xl bg-[#252a42]/60 border border-orange-500/40">
          <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center mb-3 border border-orange-500/30">
              <Calendar className="w-5 h-5 text-orange-400" />
            </div>
            <p className="text-gray-400 text-xs mb-1">Leave Pay Costs</p>
            <p className="text-white text-2xl">₱{(stats.totalLeave / 1000).toFixed(0)}k</p>
          </div>
        </div>
      </div>

      {/* Period Filter */}
      <div className="bg-[#0d1117] border border-gray-800/50 rounded-xl p-4">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-gray-400" />
          <label className="text-gray-400 text-sm">Report Period:</label>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="bg-gray-900/50 border border-gray-700/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500/50"
          >
            <option value="current">Current Month</option>
            <option value="last-month">Last Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
          </select>
        </div>
      </div>

      {/* Report Type Tabs */}
      <div className="flex gap-2 border-b border-gray-800/50 pb-2 overflow-x-auto">
        {reports.map(report => (
          <button
            key={report.id}
            onClick={() => setActiveReport(report.id)}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeReport === report.id
                ? `bg-${report.color}-500/20 border border-${report.color}-500/40 text-${report.color}-400`
                : 'text-gray-400 hover:text-white hover:bg-gray-800/30'
            }`}
          >
            <report.icon className="w-4 h-4" />
            <span>{report.label}</span>
          </button>
        ))}
      </div>

      {/* Report Content */}
      {/* Payroll Summary */}
      {activeReport === 'payroll-summary' && (
        <div className="bg-[#0d1117] border border-gray-800/50 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800/50">
                  <th className="text-left p-4 text-gray-400 text-sm">Department</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Employees</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Gross Pay</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Deductions</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Net Pay</th>
                </tr>
              </thead>
              <tbody>
                {payrollSummary.map((summary, idx) => (
                  <tr key={idx} className="border-b border-gray-800/30 hover:bg-gray-800/20">
                    <td className="p-4 text-white">{summary.department}</td>
                    <td className="p-4 text-gray-300">{summary.employees}</td>
                    <td className="p-4 text-emerald-400">₱{summary.grossPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-4 text-red-400">₱{summary.deductions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-4 text-white">₱{summary.netPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                ))}
                <tr className="bg-gray-800/30">
                  <td className="p-4 text-white">TOTAL</td>
                  <td className="p-4 text-white">{payrollSummary.reduce((s, p) => s + p.employees, 0)}</td>
                  <td className="p-4 text-emerald-400">₱{payrollSummary.reduce((s, p) => s + p.grossPay, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="p-4 text-red-400">₱{payrollSummary.reduce((s, p) => s + p.deductions, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="p-4 text-white">₱{payrollSummary.reduce((s, p) => s + p.netPay, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Overtime Analysis */}
      {activeReport === 'overtime' && (
        <div className="bg-[#0d1117] border border-gray-800/50 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800/50">
                  <th className="text-left p-4 text-gray-400 text-sm">Department</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Total Hours</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Regular OT</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Rest Day OT</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Holiday OT</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Total Cost</th>
                </tr>
              </thead>
              <tbody>
                {overtimeCosts.map((ot, idx) => (
                  <tr key={idx} className="border-b border-gray-800/30 hover:bg-gray-800/20">
                    <td className="p-4 text-white">{ot.department}</td>
                    <td className="p-4 text-gray-300">{ot.totalHours} hrs</td>
                    <td className="p-4 text-blue-400">₱{ot.regularOT.toFixed(2)}</td>
                    <td className="p-4 text-purple-400">₱{ot.restDayOT.toFixed(2)}</td>
                    <td className="p-4 text-orange-400">₱{ot.holidayOT.toFixed(2)}</td>
                    <td className="p-4 text-emerald-400">₱{ot.totalCost.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Leave Pay Costs */}
      {activeReport === 'leave-pay' && (
        <div className="bg-[#0d1117] border border-gray-800/50 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800/50">
                  <th className="text-left p-4 text-gray-400 text-sm">Leave Type</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Request Count</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Total Days</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Total Cost</th>
                </tr>
              </thead>
              <tbody>
                {leavePayCosts.map((leave, idx) => (
                  <tr key={idx} className="border-b border-gray-800/30 hover:bg-gray-800/20">
                    <td className="p-4 text-white">{leave.leaveType}</td>
                    <td className="p-4 text-gray-300">{leave.count}</td>
                    <td className="p-4 text-blue-400">{leave.totalDays} days</td>
                    <td className="p-4 text-emerald-400">₱{leave.totalCost.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Department Costs */}
      {activeReport === 'department-costs' && (
        <div className="bg-[#0d1117] border border-gray-800/50 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800/50">
                  <th className="text-left p-4 text-gray-400 text-sm">Department</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Headcount</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Total Salary</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Overtime Cost</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Benefits (15%)</th>
                  <th className="text-left p-4 text-gray-400 text-sm">Total Cost</th>
                </tr>
              </thead>
              <tbody>
                {departmentCosts.map((dept, idx) => (
                  <tr key={idx} className="border-b border-gray-800/30 hover:bg-gray-800/20">
                    <td className="p-4 text-white">{dept.department}</td>
                    <td className="p-4 text-gray-300">{dept.headcount}</td>
                    <td className="p-4 text-blue-400">₱{dept.totalSalary.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-4 text-purple-400">₱{dept.overtimeCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-4 text-orange-400">₱{dept.benefits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-4 text-emerald-400">₱{dept.totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                ))}
                <tr className="bg-gray-800/30">
                  <td className="p-4 text-white">TOTAL</td>
                  <td className="p-4 text-white">{departmentCosts.reduce((s, d) => s + d.headcount, 0)}</td>
                  <td className="p-4 text-blue-400">₱{departmentCosts.reduce((s, d) => s + d.totalSalary, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="p-4 text-purple-400">₱{departmentCosts.reduce((s, d) => s + d.overtimeCost, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="p-4 text-orange-400">₱{departmentCosts.reduce((s, d) => s + d.benefits, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="p-4 text-emerald-400">₱{departmentCosts.reduce((s, d) => s + d.totalCost, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Trends & Insights */}
      {activeReport === 'trends' && (
        <div className="bg-[#0d1117] border border-gray-800/50 rounded-xl p-8 text-center">
          <div className="w-16 h-16 bg-pink-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <TrendingUp className="w-8 h-8 text-pink-400" />
          </div>
          <h3 className="text-white text-lg mb-2">Trends & Insights Coming Soon</h3>
          <p className="text-gray-400">Advanced analytics and trend visualization will be available in the next update</p>
        </div>
      )}
    </div>
  );
}

export default ReportsAnalyticsPage;
