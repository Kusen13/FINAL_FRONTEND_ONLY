import { useState, useEffect } from 'react';
import DashboardLayout from './DashboardLayout';
import { User } from '../App';
import {
  DollarSign,
  Settings,
  Calculator,
  FileText,
  Shield,
  UserCircle,
  Clock,
  Clock3,
  Calendar,
  CheckCircle,
  Eye,
  Users,
  TrendingDown,
  Baby,
  FolderOpen,
  Briefcase,
  TrendingUp,
  CreditCard,
  Plane,
  AlertCircle,
  LayoutDashboard,
  ClipboardList,
  Wallet,
  PauseCircle,
  Zap,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Gift,
} from 'lucide-react';
import PayrollProcessingPage from './accounting/PayrollProcessingPage';
import ThirteenthMonthPage from './accounting/ThirteenthMonthPage';
import GovernmentReportsPage from './accounting/GovernmentReportsPage';
import EmployeeSalaryManagementPage from './accounting/EmployeeSalaryManagementPage';
import EmployeePayrollPage from './accounting/EmployeePayrollPage';
import GovernmentDeductionsCalculatorPage from './accounting/GovernmentDeductionsCalculatorPage';

// ✅ IMPORT EMPLOYEE COMPONENTS FOR "MY EMPLOYEE PROFILE"
import ProfilePage from './employee/ProfilePage';
import TimekeepingPage from './employee/TimekeepingPage';
import SchedulePage from './employee/SchedulePage';
import LeavePage from './employee/LeavePage';
import OvertimePage from './employee/OvertimePage';
import PayrollPage from './employee/PayrollPage';
import LoanPage from './employee/LoanPage';



// ✅ IMPORT PAYROLL STORAGE FOR ACTUAL DATA
import { getAllPayroll, type PayrollRecord } from '../utils/payrollStorage';
import { getAllUsers, updateEmploymentStatus } from '../utils/userStorage';

interface AccountingDashboardProps {
  user: User;
  onLogout: () => void;
}

// ✅ DASHBOARD SUMMARY INTERFACE
interface DashboardSummary {
  totalEmployees: number;
  totalGrossPay: number;
  totalDeductions: number;
  totalNetPay: number;
  sssEmployee: number;
  sssEmployer: number;
  sssTotal: number;
  philHealthEmployee: number;
  philHealthEmployer: number;
  philHealthTotal: number;
  pagibigEmployee: number;
  pagibigEmployer: number;
  pagibigTotal: number;
  withholdingTax: number;
  currentPeriod: string;
}

function AccountingDashboard({ user, onLogout }: AccountingDashboardProps) {
  const [activeNav, setActiveNav] = useState('employee-payroll');
  const [dashboardSummary, setDashboardSummary] = useState<DashboardSummary>({
    totalEmployees: 0,
    totalGrossPay: 0,
    totalDeductions: 0,
    totalNetPay: 0,
    sssEmployee: 0,
    sssEmployer: 0,
    sssTotal: 0,
    philHealthEmployee: 0,
    philHealthEmployer: 0,
    philHealthTotal: 0,
    pagibigEmployee: 0,
    pagibigEmployer: 0,
    pagibigTotal: 0,
    withholdingTax: 0,
    currentPeriod: 'No payroll data',
  });

  // ✅ AUTO-UPDATE EMPLOYMENT STATUS ON DASHBOARD LOAD
  useEffect(() => {
    updateEmploymentStatus();
  }, []);

  // ✅ LOAD DASHBOARD SUMMARY
  useEffect(() => {
    loadDashboardSummary(); // ✅ Load actual dashboard data
  }, [activeNav]); // Reload when navigation changes



  // ✅ LOAD ACTUAL DASHBOARD DATA FROM LOCALSTORAGE
  const loadDashboardSummary = () => {
    const allPayroll = getAllPayroll();
    const allUsers = getAllUsers();

    // Get the most recent period
    const periods = [...new Set(allPayroll.map(p => p.period))].sort().reverse();
    const currentPeriod = periods.length > 0 ? periods[0] : 'No payroll data';

    // Filter by current period
    const currentPayroll = allPayroll.filter(p => p.period === currentPeriod);

    // Calculate totals
    let summary: DashboardSummary = {
      totalEmployees: new Set(currentPayroll.map(p => p.employeeId)).size,
      totalGrossPay: 0,
      totalDeductions: 0,
      totalNetPay: 0,
      sssEmployee: 0,
      sssEmployer: 0,
      sssTotal: 0,
      philHealthEmployee: 0,
      philHealthEmployer: 0,
      philHealthTotal: 0,
      pagibigEmployee: 0,
      pagibigEmployer: 0,
      pagibigTotal: 0,
      withholdingTax: 0,
      currentPeriod,
    };

    currentPayroll.forEach(record => {
      // Payroll totals
      summary.totalGrossPay += record.grossPay || 0;
      summary.totalDeductions += record.totalDeductions || 0;
      summary.totalNetPay += record.netPay || 0;

      // Government contributions
      const sssEmployee = record.sss || 0;
      const sssEmployer = sssEmployee * 2; // Employer pays 2x
      summary.sssEmployee += sssEmployee;
      summary.sssEmployer += sssEmployer;

      const philHealthEmployee = record.philHealth || 0;
      const philHealthEmployer = philHealthEmployee; // Equal share
      summary.philHealthEmployee += philHealthEmployee;
      summary.philHealthEmployer += philHealthEmployer;

      const pagibigEmployee = record.pagibig || 0;
      const pagibigEmployer = pagibigEmployee; // Equal share
      summary.pagibigEmployee += pagibigEmployee;
      summary.pagibigEmployer += pagibigEmployer;

      summary.withholdingTax += record.tax || 0;
    });

    summary.sssTotal = summary.sssEmployee + summary.sssEmployer;
    summary.philHealthTotal = summary.philHealthEmployee + summary.philHealthEmployer;
    summary.pagibigTotal = summary.pagibigEmployee + summary.pagibigEmployer;

    console.log('📊 Dashboard Summary (Actual Data):', summary);
    setDashboardSummary(summary);
  };

  // ✅ FORMAT CURRENCY HELPER
  const formatCurrency = (amount: number): string => {
    if (amount >= 1000000) {
      return `₱${(amount / 1000000).toFixed(1)}M`;
    } else if (amount >= 1000) {
      return `₱${(amount / 1000).toFixed(0)}K`;
    }
    return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatCurrencyFull = (amount: number): string => {
    return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const navigation = [
    { id: 'employee-payroll', label: 'Employee Payroll & DTR', icon: <ClipboardList className="w-5 h-5" /> },
    { id: 'employee-salary-management', label: 'Employee Salary Management', icon: <Wallet className="w-5 h-5" /> },
    { id: 'deductions-calculator', label: '🧮 Deductions Calculator', icon: <Calculator className="w-5 h-5" /> },
    { id: 'processing', label: 'Payroll Summary', icon: <Calculator className="w-5 h-5" /> },
    { id: 'thirteenth-month', label: '💰 13th Month Pay', icon: <Gift className="w-5 h-5" /> },
    { id: 'government', label: 'Government Reports', icon: <Shield className="w-5 h-5" /> },
    { id: 'divider', label: 'divider', icon: null },
    { id: 'my-profile-header', label: '👔 MY EMPLOYEE PROFILE', icon: <UserCircle className="w-5 h-5" />, isHeader: true },
    { id: 'my-profile', label: 'My Profile', icon: <UserCircle className="w-5 h-5" /> },
    { id: 'my-schedule', label: 'My Schedule', icon: <Calendar className="w-5 h-5" /> },
    { id: 'my-timekeeping', label: 'My Timekeeping', icon: <Clock className="w-5 h-5" /> },
    { id: 'my-leave', label: 'My Leave', icon: <Plane className="w-5 h-5" /> },
    { id: 'my-overtime', label: 'My Overtime', icon: <Clock3 className="w-5 h-5" /> },
    { id: 'my-payroll', label: 'My Payroll', icon: <DollarSign className="w-5 h-5" /> },
    { id: 'my-loans', label: 'My Loans', icon: <CreditCard className="w-5 h-5" /> },
  ];

  const renderContent = () => {
    // ✅ MY EMPLOYEE PROFILE ROUTES
    if (activeNav === 'my-profile') {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{user.name}</span> (Accounting Account)
                </p>
              </div>
            </div>
          </div>
          <ProfilePage />
        </div>
      );
    }
    if (activeNav === 'my-schedule') {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{user.name}</span> (Accounting Account)
                </p>
              </div>
            </div>
          </div>
          <SchedulePage />
        </div>
      );
    }
    if (activeNav === 'my-timekeeping') {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{user.name}</span> (Accounting Account)
                </p>
              </div>
            </div>
          </div>
          <TimekeepingPage />
        </div>
      );
    }
    if (activeNav === 'my-leave') {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{user.name}</span> (Accounting Account)
                </p>
              </div>
            </div>
          </div>
          <LeavePage />
        </div>
      );
    }
    if (activeNav === 'my-overtime') {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{user.name}</span> (Accounting Account)
                </p>
              </div>
            </div>
          </div>
          <OvertimePage />
        </div>
      );
    }
    if (activeNav === 'my-payroll') {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{user.name}</span> (Accounting Account)
                </p>
              </div>
            </div>
          </div>
          <PayrollPage />
        </div>
      );
    }

    if (activeNav === 'my-loans') {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{user.name}</span> (Accounting Account)
                </p>
              </div>
            </div>
          </div>
          <LoanPage />
        </div>
      );
    }

    // ✅ ACCOUNTING DASHBOARD ROUTES
    switch (activeNav) {
      case 'employee-payroll':
        return <EmployeePayrollPage />;
      case 'deductions-calculator':
        return <GovernmentDeductionsCalculatorPage />;
      case 'processing':
        return <PayrollProcessingPage />;
      case 'thirteenth-month':
        return <ThirteenthMonthPage />;
      case 'government':
        return <GovernmentReportsPage />;
      case 'employee-salary-management':
        return <EmployeeSalaryManagementPage />;
      default:
        return <EmployeePayrollPage />; // ✅ DEFAULT: Show Employee Payroll page
    }
  };

  return (
    <DashboardLayout
      user={user}
      onLogout={onLogout}
      navigation={navigation}
      activeNav={activeNav}
      onNavClick={setActiveNav}
    >
      {renderContent()}
    </DashboardLayout>
  );
}

export default AccountingDashboard;