import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";
import { User } from "../App";
import {
  Shield,
  Users,
  Settings,
  Activity,
  Database,
  Wifi,
  Building2,
  MapPin,
  UserCircle,
  Clock,
  Clock3,
  Calendar,
  FileText,
  DollarSign,
  Briefcase,
  HardDrive,
  FolderOpen,
  TrendingUp,
  MessageSquare,
  Baby,
  CreditCard,
  Plane,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  FileCheck,
  Calculator,
  LayoutDashboard,
  ClipboardList,
  Wallet,
  Zap,
  Eye,
  Gift,
} from "lucide-react";
import DepartmentManagementPage from "./admin/DepartmentManagementPage";
import BranchManagementPage from "./admin/BranchManagementPage";
import PositionManagementPage from "./admin/PositionManagementPage";
import SystemSettingsPage from "./admin/SystemSettingsPage";
import AuditLogsPage from "./admin/AuditLogsPage";

import { getAllUsers, updateEmploymentStatus } from "../utils/userStorage";
import { 
  getAllProfileUpdateRequests,
  getAllLeaveRequests,
  getAllOvertimeRequests,
  getAllScheduleRequests,
} from "../utils/requestStorage"; // ✅ IMPORT REQUEST FUNCTIONS

// ✅ IMPORT EMPLOYEE COMPONENTS FOR "MY EMPLOYEE PROFILE" SECTION
import ProfilePage from "./employee/ProfilePage";
import TimekeepingPage from "./employee/TimekeepingPage";
import SchedulePage from "./employee/SchedulePage";
import LeavePage from "./employee/LeavePage";
import OvertimePage from "./employee/OvertimePage";
import PayrollPage from "./employee/PayrollPage";
import LoanPage from "./employee/LoanPage";

// ✅ IMPORT HR DASHBOARD COMPONENTS
import EmployeeRecordsPage from "./hr/EmployeeRecordsPage";
import ValidationPage from "./hr/ValidationPage";
import HRReportsPage from "./hr/HRReportsPage";
import TeamSchedulingPage from "./hr/TeamSchedulingPage"; // ✅ MOVED FROM SUPERVISOR FOLDER
import TeamAttendancePage from "./hr/TeamAttendancePage"; // ✅ MOVED FROM SUPERVISOR FOLDER
import LoanManagementPage from "./hr/LoanManagementPage";

// ✅ IMPORT ACCOUNTING DASHBOARD COMPONENTS
import PayrollProcessingPage from "./accounting/PayrollProcessingPage";
import ThirteenthMonthPage from "./accounting/ThirteenthMonthPage";
import GovernmentReportsPage from "./accounting/GovernmentReportsPage";
import EmployeeSalaryManagementPage from "./accounting/EmployeeSalaryManagementPage";
import EmployeePayrollPage from "./accounting/EmployeePayrollPage";
import GovernmentDeductionsCalculatorPage from "./accounting/GovernmentDeductionsCalculatorPage";

interface AdminDashboardProps {
  user: User;
  onLogout: () => void;
}

function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  const [activeNav, setActiveNav] = useState("departments");
  const [hrExpanded, setHrExpanded] = useState(false);
  const [accountingExpanded, setAccountingExpanded] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [currentSystemUser, setCurrentSystemUser] = useState<any>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);

  // ✅ LOAD USER DATA
  const loadUserData = () => {
    const users = getAllUsers();
    setAllUsers(users);
    const systemUser = users.find((u) => u.id === user.id);
    setCurrentSystemUser(systemUser);
    console.log('🔄 AdminDashboard: Loaded user data', systemUser?.fullName);
  };

  // ✅ AUTO-UPDATE EMPLOYMENT STATUS ON DASHBOARD LOAD
  useEffect(() => {
    updateEmploymentStatus();
    loadUserData();
  }, []);

  // ✅ LISTEN FOR EMPLOYEE DATA UPDATES (Real-time refresh)
  useEffect(() => {
    const handleEmployeeDataUpdate = (e: any) => {
      console.log('🔄 Employee data updated in AdminDashboard - refreshing...', e.detail);
      loadUserData();
    };

    window.addEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
    return () => window.removeEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
  }, []);

  // Get actual user count from localStorage
  const totalUsers = allUsers.length;

  // ✅ CALCULATE PENDING REQUEST COUNT FOR BADGE
  const loadPendingCount = () => {
    const profileReqs = getAllProfileUpdateRequests().filter(
      (r) => r.status === "pending"
    );
    const leaveReqs = getAllLeaveRequests().filter(
      (r) => r.status === "pending"
    );
    const otReqs = getAllOvertimeRequests().filter((r) => r.status === "pending");
    const shiftReqs = getAllScheduleRequests().filter(
      (r) => r.status === "pending"
    );
    setPendingCount(profileReqs.length + leaveReqs.length + otReqs.length + shiftReqs.length);
  };

  // Load pending count on mount
  useEffect(() => {
    loadPendingCount();
  }, []);

  // ✅ Subscribe to notification updates for real-time badge updates
  useEffect(() => {
    const handleNotificationUpdate = () => {
      loadPendingCount();
    };

    window.addEventListener('notificationUpdate', handleNotificationUpdate);

    return () => {
      window.removeEventListener('notificationUpdate', handleNotificationUpdate);
    };
  }, []);

  // Get current date for last backup
  const currentDate = new Date();
  const lastBackupDate = `${currentDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })}, ${currentDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })}`;

  // Generate recent system activities based on actual users
  const getRecentActivities = () => {
    const activities = [];

    // Get latest created user
    const sortedUsers = [...allUsers].sort(
      (a, b) =>
        new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime()
    );

    if (sortedUsers.length > 0) {
      const latestUser = sortedUsers[0];
      const daysSinceCreation = Math.floor(
        (currentDate.getTime() - new Date(latestUser.createdDate).getTime()) /
          (1000 * 60 * 60 * 24)
      );
      const timeAgo =
        daysSinceCreation === 0
          ? "Today"
          : daysSinceCreation === 1
          ? "Yesterday"
          : `${daysSinceCreation} days ago`;

      activities.push({
        icon: <Users className="w-5 h-5 text-blue-400" />,
        bgColor: "bg-blue-500/20",
        title: `User account created: ${latestUser.fullName}`,
        subtitle: `${currentSystemUser?.fullName || user.name} - ${timeAgo}`,
      });
    }

    // Database backup activity
    activities.push({
      icon: <Database className="w-5 h-5 text-green-400" />,
      bgColor: "bg-green-500/20",
      title: "Database backup completed",
      subtitle: "System - Today",
    });

    // System login activity
    const recentlyLoggedIn = [...allUsers]
      .filter((u) => u.lastLogin !== "Never")
      .sort((a, b) => {
        if (a.lastLogin === "Never") return 1;
        if (b.lastLogin === "Never") return -1;
        return (
          new Date(b.lastLogin).getTime() - new Date(a.lastLogin).getTime()
        );
      })[0];

    if (recentlyLoggedIn) {
      activities.push({
        icon: <Shield className="w-5 h-5 text-purple-400" />,
        bgColor: "bg-purple-500/20",
        title: `User login: ${recentlyLoggedIn.fullName}`,
        subtitle: `${recentlyLoggedIn.lastLogin}`,
      });
    }

    return activities;
  };

  const recentActivities = getRecentActivities();

  const navigation = [
    {
      id: "departments",
      label: "Departments",
      icon: <Building2 className="w-5 h-5" />,
    },
    { id: "branches", label: "Branches", icon: <MapPin className="w-5 h-5" /> },
    {
      id: "positions",
      label: "Positions",
      icon: <Briefcase className="w-5 h-5" />,
    },
    {
      id: "settings",
      label: "System Settings",
      icon: <Settings className="w-5 h-5" />,
    },
    {
      id: "audit",
      label: "Audit Logs",
      icon: <Activity className="w-5 h-5" />,
    },
    {
      id: "my-profile-header",
      label: "👔 MY EMPLOYEE PROFILE",
      icon: <UserCircle className="w-5 h-5" />,
      isHeader: true,
    },
    {
      id: "my-profile",
      label: "My Profile",
      icon: <UserCircle className="w-5 h-5" />,
    },
    {
      id: "my-schedule",
      label: "My Schedule",
      icon: <Calendar className="w-5 h-5" />,
    },
    {
      id: "my-timekeeping",
      label: "My Timekeeping",
      icon: <Clock className="w-5 h-5" />,
    },
    { id: "my-leave", label: "My Leave", icon: <Plane className="w-5 h-5" /> },
    {
      id: "my-overtime",
      label: "My Overtime",
      icon: <Clock3 className="w-5 h-5" />,
    },
    {
      id: "my-payroll",
      label: "My Payroll",
      icon: <DollarSign className="w-5 h-5" />,
    },
    {
      id: "my-loans",
      label: "My Loans",
      icon: <CreditCard className="w-5 h-5" />,
    },
    {
      id: "hr-dashboard-header",
      label: "🛡️ HR DASHBOARD",
      icon: <Shield className="w-5 h-5" />,
      isHeader: true,
    },
    {
      id: "hr-validation",
      label: "Pending Request",
      icon: <FileCheck className="w-5 h-5" />,
      badge: pendingCount,
    },
    {
      id: "hr-team-scheduling",
      label: "Employee Scheduling",
      icon: <Calendar className="w-5 h-5" />,
    },
    {
      id: "hr-team-attendance",
      label: "Employee Attendance",
      icon: <Clock className="w-5 h-5" />,
    },
    {
      id: "hr-employees",
      label: "Employee Records",
      icon: <Users className="w-5 h-5" />,
    },
    {
      id: "hr-loans",
      label: "Loan Management",
      icon: <CreditCard className="w-5 h-5" />,
    },
    {
      id: "hr-reports",
      label: "HR Reports",
      icon: <FileText className="w-5 h-5" />,
    },
    {
      id: "accounting-dashboard-header",
      label: "💰 ACCOUNTING DASHBOARD",
      icon: <DollarSign className="w-5 h-5" />,
      isHeader: true,
    },
    {
      id: "acc-employee-payroll",
      label: "Employee Payroll & DTR",
      icon: <ClipboardList className="w-5 h-5" />,
    },
    {
      id: "acc-salary-management",
      label: "Employee Salary Management",
      icon: <Wallet className="w-5 h-5" />,
    },
    {
      id: "acc-deductions-calculator",
      label: "🧮 Deductions Calculator",
      icon: <Calculator className="w-5 h-5" />,
    },
    {
      id: "acc-processing",
      label: "Payroll Summary",
      icon: <Calculator className="w-5 h-5" />,
    },
    {
      id: "acc-thirteenth-month",
      label: "💰 13th Month Pay",
      icon: <Gift className="w-5 h-5" />,
    },
    {
      id: "acc-government",
      label: "Government Reports",
      icon: <Shield className="w-5 h-5" />,
    },
  ];

  const renderContent = () => {
    // ✅ MY EMPLOYEE PROFILE ROUTES
    if (activeNav === "my-profile") {
      return (
        <div>
          {/* ✅ EMPLOYEE VIEW BANNER */}
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{user.name}</span>{" "}
                  (Admin Account)
                </p>
              </div>
            </div>
          </div>
          <ProfilePage />
        </div>
      );
    }
    if (activeNav === "my-timekeeping") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{currentSystemUser?.fullName || user.name}</span>{" "}
                  (Admin Account)
                </p>
              </div>
            </div>
          </div>
          <TimekeepingPage />
        </div>
      );
    }
    if (activeNav === "my-schedule") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{currentSystemUser?.fullName || user.name}</span>{" "}
                  (Admin Account)
                </p>
              </div>
            </div>
          </div>
          <SchedulePage />
        </div>
      );
    }
    if (activeNav === "my-leave") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{currentSystemUser?.fullName || user.name}</span>{" "}
                  (Admin Account)
                </p>
              </div>
            </div>
          </div>
          <LeavePage />
        </div>
      );
    }
    if (activeNav === "my-overtime") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{currentSystemUser?.fullName || user.name}</span>{" "}
                  (Admin Account)
                </p>
              </div>
            </div>
          </div>
          <OvertimePage />
        </div>
      );
    }
    if (activeNav === "my-payroll") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{currentSystemUser?.fullName || user.name}</span>{" "}
                  (Admin Account)
                </p>
              </div>
            </div>
          </div>
          <PayrollPage />
        </div>
      );
    }

    if (activeNav === "my-loans") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{currentSystemUser?.fullName || user.name}</span>{" "}
                  (Admin Account)
                </p>
              </div>
            </div>
          </div>
          <LoanPage />
        </div>
      );
    }
    if (activeNav === "my-deductions-calculator") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{currentSystemUser?.fullName || user.name}</span>{" "}
                  (Admin Account)
                </p>
              </div>
            </div>
          </div>
          <GovernmentDeductionsCalculatorPage />
        </div>
      );
    }

    // ✅ HR DASHBOARD ROUTES
    if (activeNav === "hr-validation") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-green-500/20 to-blue-500/20 border border-green-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-green-400" />
              <div>
                <h3 className="text-white">HR Dashboard - Admin Access</h3>
                <p className="text-gray-400 text-sm">
                  Accessing HR features as:{" "}
                  <span className="text-green-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <ValidationPage />
        </div>
      );
    }
    if (activeNav === "hr-team-scheduling") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-green-500/20 to-blue-500/20 border border-green-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-green-400" />
              <div>
                <h3 className="text-white">HR Dashboard - Admin Access</h3>
                <p className="text-gray-400 text-sm">
                  Accessing HR features as:{" "}
                  <span className="text-green-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <TeamSchedulingPage />
        </div>
      );
    }
    if (activeNav === "hr-team-attendance") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-green-500/20 to-blue-500/20 border border-green-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-green-400" />
              <div>
                <h3 className="text-white">HR Dashboard - Admin Access</h3>
                <p className="text-gray-400 text-sm">
                  Accessing HR features as:{" "}
                  <span className="text-green-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <TeamAttendancePage />
        </div>
      );
    }
    if (activeNav === "hr-employees") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-green-500/20 to-blue-500/20 border border-green-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-green-400" />
              <div>
                <h3 className="text-white">HR Dashboard - Admin Access</h3>
                <p className="text-gray-400 text-sm">
                  Accessing HR features as:{" "}
                  <span className="text-green-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <EmployeeRecordsPage />
        </div>
      );
    }
    if (activeNav === "hr-loans") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-green-500/20 to-blue-500/20 border border-green-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-green-400" />
              <div>
                <h3 className="text-white">HR Dashboard - Admin Access</h3>
                <p className="text-gray-400 text-sm">
                  Accessing HR features as:{" "}
                  <span className="text-green-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <LoanManagementPage />
        </div>
      );
    }

    if (activeNav === "hr-reports") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-green-500/20 to-blue-500/20 border border-green-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-green-400" />
              <div>
                <h3 className="text-white">HR Dashboard - Admin Access</h3>
                <p className="text-gray-400 text-sm">
                  Accessing HR features as:{" "}
                  <span className="text-green-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <HRReportsPage />
        </div>
      );
    }

    // ✅ ACCOUNTING DASHBOARD ROUTES
    if (activeNav === "acc-employee-payroll") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <DollarSign className="w-6 h-6 text-yellow-400" />
              <div>
                <h3 className="text-white">
                  Accounting Dashboard - Admin Access
                </h3>
                <p className="text-gray-400 text-sm">
                  Accessing Accounting features as:{" "}
                  <span className="text-yellow-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <EmployeePayrollPage />
        </div>
      );
    }
    if (activeNav === "acc-salary-management") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <DollarSign className="w-6 h-6 text-yellow-400" />
              <div>
                <h3 className="text-white">
                  Accounting Dashboard - Admin Access
                </h3>
                <p className="text-gray-400 text-sm">
                  Accessing Accounting features as:{" "}
                  <span className="text-yellow-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <EmployeeSalaryManagementPage />
        </div>
      );
    }

    if (activeNav === "acc-deductions-calculator") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <DollarSign className="w-6 h-6 text-yellow-400" />
              <div>
                <h3 className="text-white">
                  Accounting Dashboard - Admin Access
                </h3>
                <p className="text-gray-400 text-sm">
                  Accessing Accounting features as:{" "}
                  <span className="text-yellow-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <GovernmentDeductionsCalculatorPage />
        </div>
      );
    }
    if (activeNav === "acc-processing") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <DollarSign className="w-6 h-6 text-yellow-400" />
              <div>
                <h3 className="text-white">
                  Accounting Dashboard - Admin Access
                </h3>
                <p className="text-gray-400 text-sm">
                  Accessing Accounting features as:{" "}
                  <span className="text-yellow-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <PayrollProcessingPage />
        </div>
      );
    }
    if (activeNav === "acc-thirteenth-month") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <DollarSign className="w-6 h-6 text-yellow-400" />
              <div>
                <h3 className="text-white">
                  Accounting Dashboard - Admin Access
                </h3>
                <p className="text-gray-400 text-sm">
                  Accessing Accounting features as:{" "}
                  <span className="text-yellow-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <ThirteenthMonthPage />
        </div>
      );
    }
    if (activeNav === "acc-government") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <DollarSign className="w-6 h-6 text-yellow-400" />
              <div>
                <h3 className="text-white">
                  Accounting Dashboard - Admin Access
                </h3>
                <p className="text-gray-400 text-sm">
                  Accessing Accounting features as:{" "}
                  <span className="text-yellow-400">{currentSystemUser?.fullName || user.name}</span>
                </p>
              </div>
            </div>
          </div>
          <GovernmentReportsPage />
        </div>
      );
    }

    // ✅ ADMIN DASHBOARD ROUTES
    switch (activeNav) {
      case "departments":
        return <DepartmentManagementPage />;
      case "branches":
        return <BranchManagementPage />;
      case "positions":
        return <PositionManagementPage />;
      case "settings":
        return <SystemSettingsPage />;
      case "audit":
        return <AuditLogsPage />;
      default:
        return <DepartmentManagementPage />;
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

export default AdminDashboard;