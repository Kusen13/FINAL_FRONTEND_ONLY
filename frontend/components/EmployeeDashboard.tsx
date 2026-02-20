import { useState, useEffect } from 'react';
import DashboardLayout from './DashboardLayout';
import { User } from '../App';
import {
  Clock,
  Calendar,
  FileText,
  ClockIcon,
  DollarSign,
  UserCircle,
  CreditCard,
} from 'lucide-react';
import TimekeepingPage from './employee/TimekeepingPage';
import SchedulePage from './employee/SchedulePage';
import LeavePage from './employee/LeavePage';
import OvertimePage from './employee/OvertimePage';
import PayrollPage from './employee/PayrollPage';
import ProfilePage from './employee/ProfilePage';
import LoanPage from './employee/LoanPage';
import { getAttendanceByEmployee } from '../utils/attendanceStorage';
import { getLeaveRequestsByEmployee } from '../utils/requestStorage';
import { getOvertimeRequestsByEmployee } from '../utils/requestStorage';
import { getPayrollByEmployee } from '../utils/payrollStorage';
import { getLoanApplicationsByEmployee } from '../utils/loanStorage';
import { getUserById, updateEmploymentStatus } from '../utils/userStorage';
import { getSystemDate } from '../utils/systemDateStorage';

interface EmployeeDashboardProps {
  user: User;
  onLogout: () => void;
}

function EmployeeDashboard({ user, onLogout }: EmployeeDashboardProps) {
  const [activeNav, setActiveNav] = useState('schedule');
  const [dashboardStats, setDashboardStats] = useState({
    hoursThisWeek: 0,
    leaveBalance: 0,
    overtimeHours: 0,
    pendingLeaveCount: 0,
    todayShift: '',
    recentActivities: [] as any[],
    hasLatestPayslip: false,
  });
  const [regularizationNotification, setRegularizationNotification] = useState<any>(null);

  // ✅ CHECK IF EMPLOYEE IS APPROACHING REGULARIZATION (within 7 days)
  const checkRegularizationStatus = () => {
    const currentUser = getUserById(user.id);
    if (!currentUser || !currentUser.regularizationDate) {
      console.log('🔔 No regularization notification (no regularization date)');
      return null;
    }

    const systemDate = getSystemDate();
    const regularizationDate = new Date(currentUser.regularizationDate);
    const daysUntilRegularization = Math.ceil((regularizationDate.getTime() - systemDate.getTime()) / (1000 * 60 * 60 * 24));

    console.log('🔔 REGULARIZATION BADGE CHECK:');
    console.log('   - Status:', currentUser.employmentStatus);
    console.log('   - System Date:', systemDate.toISOString().split('T')[0]);
    console.log('   - Regularization Date:', currentUser.regularizationDate);
    console.log('   - Days Until:', daysUntilRegularization);

    // ✅ SHOW BADGE ONLY IF:
    // - Regular + Day 0 (congratulations notification)
    if (currentUser.employmentStatus === 'Regular' && daysUntilRegularization === 0) {
      console.log('   ✅ Showing badge (Regular, Day 0 - Congratulations!)');
      return {
        daysLeft: 0,
        regularizationDate: currentUser.regularizationDate,
      };
    }

    console.log('   ❌ No badge (no notification for Probationary employees)');
    return null;
  };

  useEffect(() => {
    // ✅ AUTO-UPDATE EMPLOYMENT STATUS FIRST (silently in background)
    const statusResult = updateEmploymentStatus();
    if (statusResult.updated > 0) {
      console.log(`🔄 AUTO-UPDATED ${statusResult.updated} employment status(es):`, statusResult.employees);
    }
    
    calculateDashboardStats();
    // ✅ Check regularization status on mount and when user changes
    setRegularizationNotification(checkRegularizationStatus());
  }, [user.id]);

  // ✅ Subscribe to notification updates for real-time updates on request status changes
  useEffect(() => {
    const handleNotificationUpdate = () => {
      calculateDashboardStats();
      setRegularizationNotification(checkRegularizationStatus());
    };

    window.addEventListener('notificationUpdate', handleNotificationUpdate);

    return () => {
      window.removeEventListener('notificationUpdate', handleNotificationUpdate);
    };
  }, []);
  
  // ✅ Recheck regularization status when navigating to profile
  useEffect(() => {
    if (activeNav === 'profile') {
      // ✅ Also update status when viewing profile
      const statusResult = updateEmploymentStatus();
      if (statusResult.updated > 0) {
        console.log(`🔄 AUTO-UPDATED when viewing profile:`, statusResult.employees);
      }
      setRegularizationNotification(checkRegularizationStatus());
    }
  }, [activeNav]);

  // ✅ LISTEN FOR NAVIGATION TO PAYROLL EVENT (from Timekeeping DTR click)
  useEffect(() => {
    const handleNavigateToPayroll = (event: any) => {
      const { date } = event.detail;
      console.log('📩 Navigating to Payroll page for date:', date);
      setActiveNav('payroll');
    };

    window.addEventListener('navigateToPayroll', handleNavigateToPayroll);
    return () => {
      window.removeEventListener('navigateToPayroll', handleNavigateToPayroll);
    };
  }, []);

  const calculateDashboardStats = () => {
    // Get attendance records for this week
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    monday.setHours(0, 0, 0, 0);

    const attendanceRecords = getAttendanceByEmployee(user.id);
    
    // Calculate hours this week
    const thisWeekRecords = attendanceRecords.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate >= monday && recordDate <= today;
    });
    
    const totalHours = thisWeekRecords.reduce((sum, record) => {
      if (record.timeIn && record.timeOut) {
        const timeIn = new Date(record.timeIn);
        const timeOut = new Date(record.timeOut);
        const hours = (timeOut.getTime() - timeIn.getTime()) / (1000 * 60 * 60);
        return sum + hours;
      }
      return sum;
    }, 0);

    // Get leave requests
    const leaveRequests = getLeaveRequestsByEmployee(user.id);
    const pendingLeaves = leaveRequests.filter(req => req.status === 'pending').length;
    const approvedLeaves = leaveRequests.filter(req => req.status === 'approved');
    
    // Calculate leave balance (assuming 15 days per year - approved leaves)
    const totalLeaveDays = approvedLeaves.reduce((sum, leave) => {
      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      return sum + days;
    }, 0);
    const leaveBalance = Math.max(0, 15 - totalLeaveDays);

    // Get overtime hours this month
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const overtimeRequests = getOvertimeRequestsByEmployee(user.id);
    const thisMonthOT = overtimeRequests.filter(ot => {
      const otDate = new Date(ot.date);
      return otDate >= firstDayOfMonth && otDate <= today && ot.status === 'approved';
    });
    
    const totalOTHours = thisMonthOT.reduce((sum, ot) => sum + ot.hours, 0);

    // Get today's shift from schedule (default to standard hours)
    const todaySchedule = '8:00 AM - 5:00 PM';

    // Get payroll records
    const payrollRecords = getPayrollByEmployee(user.id);
    const hasLatestPayslip = payrollRecords.length > 0;

    // Get loan applications
    const loanApplications = getLoanApplicationsByEmployee(user.id);
    const pendingLoans = loanApplications.filter(loan => loan.status === 'pending').length;

    // Build recent activities
    const recentActivities = [];
    
    // Latest attendance
    const latestAttendance = attendanceRecords
      .filter(a => a.timeIn)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    
    if (latestAttendance) {
      const timeInTime = new Date(latestAttendance.timeIn!);
      recentActivities.push({
        icon: <Clock className="w-5 h-5 text-green-400" />,
        bgColor: 'bg-green-500/20',
        title: `Clocked in at ${timeInTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`,
        subtitle: new Date(latestAttendance.date).toLocaleDateString('en-US', { 
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
        }),
      });
    }

    // Latest leave request
    const latestLeave = leaveRequests
      .sort((a, b) => new Date(b.submittedDate).getTime() - new Date(a.submittedDate).getTime())[0];
    
    if (latestLeave) {
      recentActivities.push({
        icon: <FileText className="w-5 h-5 text-yellow-400" />,
        bgColor: 'bg-yellow-500/20',
        title: `Leave request submitted (${latestLeave.status})`,
        subtitle: new Date(latestLeave.submittedDate).toLocaleDateString('en-US', { 
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
        }),
      });
    }

    // Latest payslip
    if (payrollRecords.length > 0) {
      const latestPayroll = payrollRecords
        .sort((a, b) => new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime())[0];
      
      recentActivities.push({
        icon: <DollarSign className="w-5 h-5 text-blue-400" />,
        bgColor: 'bg-blue-500/20',
        title: `Payslip available for ${latestPayroll.period}`,
        subtitle: new Date(latestPayroll.createdDate).toLocaleDateString('en-US', { 
          year: 'numeric', month: 'long', day: 'numeric' 
        }),
      });
    }

    setDashboardStats({
      hoursThisWeek: parseFloat(totalHours.toFixed(1)),
      leaveBalance,
      overtimeHours: totalOTHours,
      pendingLeaveCount: pendingLeaves,
      todayShift: todaySchedule,
      recentActivities,
      hasLatestPayslip,
    });
  };

  const navigation = [
    { id: 'schedule', label: 'My Schedule', icon: <Calendar className="w-5 h-5" /> },
    { id: 'timekeeping', label: 'Timekeeping', icon: <Clock className="w-5 h-5" /> },
    { 
      id: 'leave', 
      label: 'Leave Management', 
      icon: <FileText className="w-5 h-5" />, 
      badge: dashboardStats.pendingLeaveCount > 0 ? dashboardStats.pendingLeaveCount : undefined 
    },
    { id: 'overtime', label: 'Overtime', icon: <ClockIcon className="w-5 h-5" /> },
    { id: 'payroll', label: 'Payroll', icon: <DollarSign className="w-5 h-5" /> },
    { 
      id: 'profile', 
      label: 'My Profile', 
      icon: <UserCircle className="w-5 h-5" />,
      badge: regularizationNotification ? 1 : undefined // ✅ SHOW BADGE IF APPROACHING REGULARIZATION
    },
    { id: 'loans', label: 'Loans', icon: <CreditCard className="w-5 h-5" /> },
  ];

  const renderContent = () => {
    switch (activeNav) {
      case 'schedule':
        return <SchedulePage />;
      case 'timekeeping':
        return <TimekeepingPage />;
      case 'leave':
        return <LeavePage />;
      case 'overtime':
        return <OvertimePage />;
      case 'payroll':
        return <PayrollPage />;
      case 'profile':
        return <ProfilePage />;
      case 'loans':
        return <LoanPage />;
      default:
        return <SchedulePage />;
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

export default EmployeeDashboard;