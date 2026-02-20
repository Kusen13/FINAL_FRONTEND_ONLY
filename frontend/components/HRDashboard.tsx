import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";
import { User } from "../App";
import {
  Shield,
  Users,
  FileCheck,
  Calendar,
  FileText,
  UserPlus,
  UserCircle,
  Clock,
  Clock3,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  MessageSquare,
  Settings,
  Briefcase,
  Baby,
  CreditCard,
  Plane,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
} from "lucide-react";
import EmployeeRecordsPage from "./hr/EmployeeRecordsPage";
import ValidationPage from "./hr/ValidationPage";
import HRReportsPage from "./hr/HRReportsPage";
import LoanManagementPage from "./hr/LoanManagementPage";
import TeamSchedulingPage from "./hr/TeamSchedulingPage"; // ✅ MOVED FROM SUPERVISOR FOLDER
import TeamAttendancePage from "./hr/TeamAttendancePage"; // ✅ MOVED FROM SUPERVISOR FOLDER
import {
  getAllLeaveRequests,
  getAllOvertimeRequests,
  getAllProfileUpdateRequests,
  getAllScheduleRequests,
} from "../utils/requestStorage";
import { getAllUsers, SystemUser } from "../utils/userStorage";
import { getAllLoanApplications } from "../utils/loanStorage";

// ✅ IMPORT EMPLOYEE COMPONENTS FOR "MY EMPLOYEE PROFILE"
import ProfilePage from "./employee/ProfilePage";
import TimekeepingPage from "./employee/TimekeepingPage";
import SchedulePage from "./employee/SchedulePage";
import LeavePage from "./employee/LeavePage";
import OvertimePage from "./employee/OvertimePage";
import PayrollPage from "./employee/PayrollPage";
import LoanPage from "./employee/LoanPage";

interface HRDashboardProps {
  user: User;
  onLogout: () => void;
}

function HRDashboard({ user, onLogout }: HRDashboardProps) {
  const [activeNav, setActiveNav] = useState("team-scheduling"); // ✅ DEFAULT: Employee Scheduling
  const [pendingCount, setPendingCount] = useState(0);
  const [currentSystemUser, setCurrentSystemUser] = useState<SystemUser | null>(null);
  const [stats, setStats] = useState({
    totalEmployees: 0,
    regularEmployees: 0,
    probationaryEmployees: 0,
    retiredEmployees: 0,
    newHiresThisMonth: 0,
  });

  // ✅ LOAD USER DATA
  const loadUserData = () => {
    const users = getAllUsers();
    const systemUser = users.find((u) => u.id === user.id);
    setCurrentSystemUser(systemUser || null);
    console.log('🔄 HRDashboard: Loaded user data', systemUser?.fullName);
  };

  // Load actual counts from localStorage and subscribe to updates
  useEffect(() => {
    loadCounts();
    loadEmployeeStats();
    loadUserData();
  }, [activeNav]);

  // ✅ LISTEN FOR EMPLOYEE DATA UPDATES (Real-time refresh)
  useEffect(() => {
    const handleEmployeeDataUpdate = (e: any) => {
      console.log('🔄 Employee data updated in HRDashboard - refreshing...', e.detail);
      loadUserData();
    };

    window.addEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
    return () => window.removeEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
  }, []);

  // ✅ Subscribe to notification updates for real-time badge updates (runs only once on mount)
  useEffect(() => {
    const handleNotificationUpdate = () => {
      loadCounts();
    };

    window.addEventListener('notificationUpdate', handleNotificationUpdate);

    return () => {
      window.removeEventListener('notificationUpdate', handleNotificationUpdate);
    };
  }, []); // Empty dependency array - only run on mount/unmount

  const loadCounts = () => {
    // Count pending profile updates
    const profileReqs = getAllProfileUpdateRequests().filter(
      (r) => r.status === "pending"
    );

    // ✅ UPDATED: Count PENDING leave requests (HR is now final approver)
    const leaveReqs = getAllLeaveRequests().filter(
      (r) => r.status === "pending"
    );

    // ✅ UPDATED: Count PENDING overtime requests (HR is now final approver)
    const otReqs = getAllOvertimeRequests().filter(
      (r) => r.status === "pending"
    );

    // ✅ UPDATED: Count PENDING shift requests (HR is now final approver)
    const shiftReqs = getAllScheduleRequests().filter(
      (r) => r.status === "pending"
    );

    const total =
      profileReqs.length + leaveReqs.length + otReqs.length + shiftReqs.length;
    setPendingCount(total);
  };

  const loadEmployeeStats = () => {
    const users = getAllUsers();

    // Count ALL active users as employees (including all roles)
    const allEmployees = users.filter((u) => u.status === "active");

    // Count by employment status
    const regular = allEmployees.filter(
      (e) => e.employmentStatus === "Regular" || !e.employmentStatus
    ).length;
    const probationary = allEmployees.filter(
      (e) => e.employmentStatus === "Probationary"
    ).length;
    const retired = allEmployees.filter(
      (e) => e.employmentStatus === "Retired"
    ).length;

    // Count new hires this month
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const newHires = allEmployees.filter((e) => {
      if (!e.hireDate) return false;
      const hireDate = new Date(e.hireDate);
      return (
        hireDate.getMonth() === currentMonth &&
        hireDate.getFullYear() === currentYear
      );
    }).length;

    setStats({
      totalEmployees: allEmployees.length,
      regularEmployees: regular,
      probationaryEmployees: probationary,
      retiredEmployees: retired,
      newHiresThisMonth: newHires,
    });
  };

  const navigation = [
    {
      id: "validation",
      label: "Pending Request",
      icon: <FileCheck className="w-5 h-5" />,
      badge: pendingCount,
    },
    {
      id: "team-scheduling",
      label: "Employee Scheduling",
      icon: <Calendar className="w-5 h-5" />,
    },
    {
      id: "team-attendance",
      label: "Employee Attendance",
      icon: <Clock className="w-5 h-5" />,
    },
    {
      id: "employees",
      label: "Employee Records",
      icon: <Users className="w-5 h-5" />,
    },
    {
      id: "loans",
      label: "Loan Management",
      icon: <CreditCard className="w-5 h-5" />,
    },
    {
      id: "reports",
      label: "HR Reports",
      icon: <FileText className="w-5 h-5" />,
    },
    { id: "divider", label: "divider", icon: null }, // ✅ DIVIDER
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
  ];

  const renderContent = () => {
    // ✅ MY EMPLOYEE PROFILE ROUTES
    if (activeNav === "my-profile") {
      return (
        <div>
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white">Employee View Mode</h3>
                <p className="text-gray-400 text-sm">
                  Viewing as: <span className="text-blue-400">{user.name}</span>{" "}
                  (HR Account)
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
                  (HR Account)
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
                  (HR Account)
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
                  (HR Account)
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
                  (HR Account)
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
                  (HR Account)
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
                  (HR Account)
                </p>
              </div>
            </div>
          </div>
          <LoanPage />
        </div>
      );
    }

    // ✅ HR DASHBOARD ROUTES
    switch (activeNav) {
      case "team-scheduling":
        return <TeamSchedulingPage />;
      case "team-attendance":
        return <TeamAttendancePage />;
      case "employees":
        return <EmployeeRecordsPage />;
      case "loans":
        return <LoanManagementPage />;
      case "validation":
        return <ValidationPage />;
      case "reports":
        return <HRReportsPage />;
      default:
        return (
          <div className="max-w-7xl mx-auto">
            <div className="mb-6">
              <h1 className="text-white mb-2">HR Dashboard</h1>
              <p className="text-gray-400">Human Resources Management</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <button
                onClick={() => setActiveNav("employees")}
                className="dashboard-card hover:border-purple-500/50 transition-all text-left"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-purple-500/10 rounded-lg flex items-center justify-center">
                    <Users className="w-6 h-6 text-purple-400" />
                  </div>
                </div>
                <h3 className="text-white mb-1">Total Employees</h3>
                <p className="text-gray-400 text-sm">
                  {stats.totalEmployees} active records
                </p>
              </button>

              <button
                onClick={() => setActiveNav("validation")}
                className="dashboard-card hover:border-yellow-500/50 transition-all text-left"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-yellow-500/10 rounded-lg flex items-center justify-center">
                    <FileCheck className="w-6 h-6 text-yellow-400" />
                  </div>
                  <span className="px-2 py-1 bg-yellow-500/10 text-yellow-400 text-xs rounded">
                    {pendingCount} New
                  </span>
                </div>
                <h3 className="text-white mb-1">Pending Validation</h3>
                <p className="text-gray-400 text-sm">Requires review</p>
              </button>

              <button
                onClick={() => setActiveNav("reports")}
                className="dashboard-card hover:border-blue-500/50 transition-all text-left"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center">
                    <FileText className="w-6 h-6 text-blue-400" />
                  </div>
                </div>
                <h3 className="text-white mb-1">Documents</h3>
                <p className="text-gray-400 text-sm">Manage records</p>
              </button>
            </div>

            {/* Quick Stats */}
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="dashboard-card bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
                <h4 className="text-white mb-2">Regular Employees</h4>
                <p className="text-3xl text-purple-400 mb-1">
                  {stats.regularEmployees}
                </p>
                <p className="text-gray-400 text-sm">
                  {stats.totalEmployees > 0
                    ? `${(
                        (stats.regularEmployees / stats.totalEmployees) *
                        100
                      ).toFixed(1)}% of workforce`
                    : "0% of workforce"}
                </p>
              </div>

              <div className="dashboard-card bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 border-yellow-500/20">
                <h4 className="text-white mb-2">Probationary</h4>
                <p className="text-3xl text-yellow-400 mb-1">
                  {stats.probationaryEmployees}
                </p>
                <p className="text-gray-400 text-sm">Under evaluation</p>
              </div>

              <div className="dashboard-card bg-gradient-to-br from-gray-500/10 to-gray-600/5 border-gray-500/20">
                <h4 className="text-white mb-2">Retired</h4>
                <p className="text-3xl text-gray-400 mb-1">
                  {stats.retiredEmployees}
                </p>
                <p className="text-gray-400 text-sm">Retired employees</p>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="mt-8 dashboard-card">
              <h3 className="text-white mb-4">Recent HR Activity</h3>
              {stats.newHiresThisMonth > 0 || pendingCount > 0 ? (
                <div className="space-y-3">
                  {stats.newHiresThisMonth > 0 && (
                    <div className="flex items-center gap-4 p-3 bg-gray-800/50 rounded-lg">
                      <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                        <UserPlus className="w-5 h-5 text-green-400" />
                      </div>
                      <div>
                        <p className="text-white text-sm">
                          {stats.newHiresThisMonth} new employee
                          {stats.newHiresThisMonth > 1 ? "s" : ""} onboarded
                        </p>
                        <p className="text-gray-400 text-xs">This month</p>
                      </div>
                    </div>
                  )}
                  {pendingCount > 0 && (
                    <div className="flex items-center gap-4 p-3 bg-gray-800/50 rounded-lg">
                      <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                        <FileCheck className="w-5 h-5 text-yellow-400" />
                      </div>
                      <div>
                        <p className="text-white text-sm">
                          {pendingCount} validation request
                          {pendingCount > 1 ? "s" : ""} pending
                        </p>
                        <p className="text-gray-400 text-xs">
                          Requires HR review
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-4 p-3 bg-gray-800/50 rounded-lg">
                    <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-white text-sm">
                        Scheduling system active
                      </p>
                      <p className="text-gray-400 text-xs">
                        Automated day/night shift rotation
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No recent activity</p>
                  <p className="text-sm mt-1">
                    Activity will appear here as events occur
                  </p>
                </div>
              )}
            </div>
          </div>
        );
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

export default HRDashboard;