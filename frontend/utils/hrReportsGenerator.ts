// HR Reports Generator - Generate actual reports from system data
// ✅ Works with real data from the system
// ❌ Marks reports that need additional implementation

import { getAllUsers, User } from './userStorage';
import { getAllAttendance, AttendanceRecord } from './attendanceStorage';
import { getAllLeaveRequests, getAllOvertimeRequests, LeaveRequest, OvertimeRequest } from './requestStorage';
import { getAllPayroll, PayrollRecord } from './payrollStorage';
import { getAuditLogs } from './auditLogStorage';
import { get13thMonthRecordsByYear } from './thirteenthMonthStorage';
import { getAllLoanApplications, LoanApplication } from './loanStorage';

// ==================== DATA AVAILABILITY STATUS ====================

export interface ReportAvailability {
  id: string;
  title: string;
  available: boolean;
  reason?: string;
  needsImplementation?: string;
}

export const getReportAvailability = (): ReportAvailability[] => {
  return [
    {
      id: 'employee-masterlist',
      title: 'Employee Master List',
      available: true,
    },
    {
      id: 'headcount-report',
      title: 'Headcount Analysis',
      available: true,
    },
    {
      id: 'daily-attendance',
      title: 'Daily Time Record (DTR)',
      available: true,
    },
    {
      id: 'leave-records',
      title: 'Leave Credits Report',
      available: true,
    },
    {
      id: 'overtime-records',
      title: 'Overtime Records',
      available: true,
    },
    {
      id: 'tardiness-report',
      title: 'Tardiness & Absences Report',
      available: true,
    },
    {
      id: 'perfect-attendance',
      title: 'Perfect Attendance Report',
      available: true,
    },
    {
      id: 'payroll-register',
      title: 'Payroll Register',
      available: true,
    },
    {
      id: 'deductions-summary',
      title: 'Deductions Summary',
      available: true,
    },
    {
      id: 'new-hire-report',
      title: 'New Hire Report',
      available: true,
    },
    {
      id: 'probationary-tracking',
      title: 'Probationary Status Tracker',
      available: true,
    },
    {
      id: 'turnover-report',
      title: 'Employee Turnover Report',
      available: true,
    },
    // ✅ NOW AVAILABLE - 13th Month Pay
    {
      id: '13th-month-report',
      title: '13th Month Pay Report',
      available: true,
    },
    // ✅ NOW AVAILABLE - SSS Loans Summary
    {
      id: 'sss-loans-summary',
      title: 'SSS Loans Summary',
      available: true,
    },
    // ✅ NOW AVAILABLE - Pag-Ibig Loans Summary
    {
      id: 'pagibig-loans-summary',
      title: 'Pag-Ibig Loans Summary',
      available: true,
    },
    // ❌ NOT AVAILABLE - Need Implementation
    {
      id: 'bir-alphalist',
      title: 'BIR Alphalist of Employees',
      available: false,
      reason: 'No annual tax tracking system',
      needsImplementation: 'Need BIR Alphalist generator with annual compensation and withholding tax per employee'
    },
    {
      id: 'bir-2316',
      title: 'BIR Form 2316',
      available: false,
      reason: 'No withholding tax certificate system',
      needsImplementation: 'Need BIR Form 2316 generator with monthly tax breakdown per employee'
    },
    {
      id: 'sss-contributions',
      title: 'SSS Monthly Contribution Report (R3)',
      available: false,
      reason: 'No detailed SSS tracking per month',
      needsImplementation: 'Need SSS R3 report generator with employee and employer contributions breakdown'
    },
    {
      id: 'philhealth-contributions',
      title: 'PhilHealth Monthly Report (RF-1)',
      available: false,
      reason: 'No detailed PhilHealth tracking',
      needsImplementation: 'Need PhilHealth RF-1 report generator with contributions breakdown'
    },
    {
      id: 'pagibig-contributions',
      title: 'Pag-IBIG Monthly Report (MCRF)',
      available: false,
      reason: 'No detailed Pag-IBIG tracking',
      needsImplementation: 'Need Pag-IBIG MCRF report generator with contributions breakdown'
    },
    {
      id: 'dole-establishment',
      title: 'DOLE Establishment Report',
      available: false,
      reason: 'No DOLE report template',
      needsImplementation: 'Need DOLE Establishment Report template with company info, employee count, working conditions'
    },
    {
      id: 'dole-termination',
      title: 'DOLE Termination Report',
      available: false,
      reason: 'No termination tracking system',
      needsImplementation: 'Need termination/separation tracking with reasons and dates'
    },
  ];
};

// ==================== EMPLOYEE MASTER LIST ====================

export interface EmployeeMasterListData {
  employeeId: string;
  fullName: string;
  department: string;
  position: string;
  employmentStatus: string;
  hireDate: string;
  dateOfBirth?: string;
  gender?: string;
  civilStatus?: string;
  contactNumber?: string;
  email?: string;
  address?: string;
  sss?: string;
  philHealth?: string;
  pagIbig?: string;
  tin?: string;
}

export const generateEmployeeMasterList = (): EmployeeMasterListData[] => {
  const allUsers = getAllUsers();
  console.log('📊 GENERATING EMPLOYEE MASTER LIST:', {
    totalUsers: allUsers.length,
    allUsersRoles: allUsers.map(u => ({ id: u.id, name: u.name, role: u.role }))
  });
  
  // ✅ INCLUDE ALL USERS - Admin, HR, Accounting, and Employee are all company employees
  const users = allUsers;
  console.log('📊 ALL EMPLOYEES (INCLUDING ALL ROLES):', {
    count: users.length,
    employees: users.map(u => ({ id: u.id, name: u.name, role: u.role, employeeId: u.employeeId }))
  });
  
  const result = users.map(user => ({
    employeeId: user.id,
    fullName: user.fullName,
    department: user.department || 'N/A',
    position: user.position || 'N/A',
    employmentStatus: user.employmentStatus || 'N/A',
    hireDate: user.hireDate || 'N/A',
    dateOfBirth: user.birthDate || 'N/A',
    gender: user.gender || 'N/A',
    civilStatus: user.civilStatus || 'N/A',
    contactNumber: user.phone || 'N/A',
    email: user.email || 'N/A',
    address: user.currentAddress || 'N/A',
    sss: user.sss || 'N/A',
    philHealth: user.philhealth || 'N/A',
    pagIbig: user.pagibig || 'N/A',
    tin: user.tin || 'N/A',
  }));
  
  console.log('📊 EMPLOYEE MASTER LIST RESULT:', {
    resultLength: result.length,
    firstEmployee: result.length > 0 ? result[0] : null
  });
  
  return result;
};

// ==================== HEADCOUNT ANALYSIS ====================

export interface HeadcountData {
  totalEmployees: number;
  byDepartment: { department: string; count: number }[];
  byEmploymentStatus: { status: string; count: number }[];
  byGender: { gender: string; count: number }[];
  byPosition: { position: string; count: number }[];
}

export const generateHeadcountReport = (): HeadcountData => {
  // ✅ INCLUDE ALL USERS - Admin, HR, Accounting, and Employee are all company employees
  const users = getAllUsers();
  
  // By Department
  const deptMap = new Map<string, number>();
  users.forEach(u => {
    const dept = u.department || 'Unassigned';
    deptMap.set(dept, (deptMap.get(dept) || 0) + 1);
  });
  
  // By Employment Status
  const statusMap = new Map<string, number>();
  users.forEach(u => {
    const status = u.employmentStatus || 'N/A';
    statusMap.set(status, (statusMap.get(status) || 0) + 1);
  });
  
  // By Gender
  const genderMap = new Map<string, number>();
  users.forEach(u => {
    const gender = u.gender || 'Not Specified';
    genderMap.set(gender, (genderMap.get(gender) || 0) + 1);
  });
  
  // By Position
  const posMap = new Map<string, number>();
  users.forEach(u => {
    const pos = u.position || 'N/A';
    posMap.set(pos, (posMap.get(pos) || 0) + 1);
  });
  
  return {
    totalEmployees: users.length,
    byDepartment: Array.from(deptMap.entries()).map(([department, count]) => ({ department, count })),
    byEmploymentStatus: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
    byGender: Array.from(genderMap.entries()).map(([gender, count]) => ({ gender, count })),
    byPosition: Array.from(posMap.entries()).map(([position, count]) => ({ position, count })),
  };
};

// ==================== DTR (ATTENDANCE) REPORT ====================

export interface DTRData {
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  shift: string;
  timeIn?: string;
  timeOut?: string;
  hoursWorked: number;
  status: string;
  lateMinutes?: number;
  undertimeMinutes?: number;
}

export const generateDTRReport = (startDate: string, endDate: string): DTRData[] => {
  const attendance = getAllAttendance().filter(a => 
    a.date >= startDate && a.date <= endDate
  );
  
  const users = getAllUsers();
  const userMap = new Map(users.map(u => [u.id, u]));
  
  return attendance.map(record => {
    const user = userMap.get(record.employeeId);
    return {
      employeeId: record.employeeId,
      employeeName: user?.fullName || 'Unknown',
      department: user?.department || 'N/A',
      date: record.date,
      shift: record.shift || 'N/A',
      timeIn: record.timeIn,
      timeOut: record.timeOut,
      hoursWorked: record.hoursWorked || 0,
      status: record.status || 'N/A',
      lateMinutes: record.lateMinutes || 0,
      undertimeMinutes: record.undertimeMinutes || 0,
    };
  });
};

// ==================== LEAVE RECORDS REPORT ====================
// ✅ NEW: Shows LEAVE BALANCES per employee (Total, Used, Remaining)

export interface LeaveRecordData {
  employeeId: string;
  employeeName: string;
  department: string;
  
  // Vacation Leave
  totalVacationLeave: number;
  usedVacationLeave: number;
  remainingVacationLeave: number;
  
  // Sick Leave
  totalSickLeave: number;
  usedSickLeave: number;
  remainingSickLeave: number;
  
  // Emergency Leave (if any approved)
  usedEmergencyLeave: number;
  
  // Maternity/Paternity Leave (if any approved)
  usedMaternityPaternityLeave: number;
  
  // Total
  totalLeaveCredits: number;
  totalUsedLeave: number;
  totalRemainingLeave: number;
}

export const generateLeaveRecordsReport = (startDate: string, endDate: string): LeaveRecordData[] => {
  // ✅ INCLUDE ALL USERS - Admin, HR, Accounting, and Employee are all company employees
  const users = getAllUsers();
  const allLeaveRequests = getAllLeaveRequests();
  
  return users.map(user => {
    // Get all APPROVED leave requests for this employee within the date range
    const approvedLeaves = allLeaveRequests.filter(l => 
      l.employeeId === user.id &&
      l.status === 'Approved' &&
      l.startDate >= startDate && 
      l.startDate <= endDate
    );
    
    // Calculate used leaves by type
    let usedVacation = 0;
    let usedSick = 0;
    let usedEmergency = 0;
    let usedMaternityPaternity = 0;
    
    approvedLeaves.forEach(leave => {
      const days = leave.days || 0;
      
      if (leave.type === 'Vacation Leave') {
        usedVacation += days;
      } else if (leave.type === 'Sick Leave') {
        usedSick += days;
      } else if (leave.type === 'Emergency Leave') {
        usedEmergency += days;
      } else if (leave.type === 'Maternity Leave' || leave.type === 'Paternity Leave') {
        usedMaternityPaternity += days;
      }
    });
    
    // Get total leave credits from user profile
    const totalVacation = user.vacationLeaveCredits || 5;
    const totalSick = user.sickLeaveCredits || 5;
    
    // Calculate remaining
    const remainingVacation = totalVacation - usedVacation;
    const remainingSick = totalSick - usedSick;
    
    // Total calculations
    const totalCredits = totalVacation + totalSick;
    const totalUsed = usedVacation + usedSick + usedEmergency + usedMaternityPaternity;
    const totalRemaining = totalCredits - usedVacation - usedSick; // Emergency and Maternity don't deduct from credits
    
    return {
      employeeId: user.employeeId || user.id,
      employeeName: user.fullName,
      department: user.department || 'N/A',
      
      totalVacationLeave: totalVacation,
      usedVacationLeave: usedVacation,
      remainingVacationLeave: remainingVacation,
      
      totalSickLeave: totalSick,
      usedSickLeave: usedSick,
      remainingSickLeave: remainingSick,
      
      usedEmergencyLeave: usedEmergency,
      usedMaternityPaternityLeave: usedMaternityPaternity,
      
      totalLeaveCredits: totalCredits,
      totalUsedLeave: totalUsed,
      totalRemainingLeave: totalRemaining,
    };
  });
};

// ==================== OVERTIME RECORDS REPORT ====================

export interface OvertimeRecordData {
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  hours: number;
  reason: string;
  status: string;
  submittedDate: string;
}

export const generateOvertimeRecordsReport = (startDate: string, endDate: string): OvertimeRecordData[] => {
  const overtime = getAllOvertimeRequests().filter(ot => 
    ot.date >= startDate && ot.date <= endDate
  );
  
  const users = getAllUsers();
  const userMap = new Map(users.map(u => [u.id, u]));
  
  return overtime.map(ot => {
    const user = userMap.get(ot.employeeId);
    return {
      employeeId: ot.employeeId,
      employeeName: ot.employeeName,
      department: user?.department || 'N/A',
      date: ot.date,
      hours: ot.hours,
      reason: ot.reason,
      status: ot.status,
      submittedDate: ot.submittedDate,
    };
  });
};

// ==================== TARDINESS & ABSENCES REPORT ====================

export interface TardinessAbsenceData {
  employeeId: string;
  employeeName: string;
  department: string;
  totalLateMinutes: number;
  totalUndertimeMinutes: number;
  totalAbsences: number;
  lateDays: number;
  undertimeDays: number;
}

export const generateTardinessAbsenceReport = (startDate: string, endDate: string): TardinessAbsenceData[] => {
  const attendance = getAllAttendance().filter(a => 
    a.date >= startDate && a.date <= endDate
  );
  
  // ✅ INCLUDE ALL USERS - Admin, HR, Accounting, and Employee are all company employees
  const users = getAllUsers();
  const userMap = new Map(users.map(u => [u.id, u]));
  
  const employeeStats = new Map<string, {
    totalLateMinutes: number;
    totalUndertimeMinutes: number;
    totalAbsences: number;
    lateDays: number;
    undertimeDays: number;
  }>();
  
  // Initialize all employees
  users.forEach(user => {
    employeeStats.set(user.id, {
      totalLateMinutes: 0,
      totalUndertimeMinutes: 0,
      totalAbsences: 0,
      lateDays: 0,
      undertimeDays: 0,
    });
  });
  
  // Process attendance
  attendance.forEach(record => {
    const stats = employeeStats.get(record.employeeId);
    if (!stats) return;
    
    if (record.status === 'Absent') {
      stats.totalAbsences++;
    } else {
      const lateMin = record.lateMinutes || 0;
      const utMin = record.undertimeMinutes || 0;
      
      if (lateMin > 0) {
        stats.totalLateMinutes += lateMin;
        stats.lateDays++;
      }
      
      if (utMin > 0) {
        stats.totalUndertimeMinutes += utMin;
        stats.undertimeDays++;
      }
    }
  });
  
  return Array.from(employeeStats.entries()).map(([empId, stats]) => {
    const user = userMap.get(empId);
    return {
      employeeId: user?.employeeId || empId,
      employeeName: user?.fullName || 'Unknown',
      department: user?.department || 'N/A',
      ...stats,
    };
  });
};

// ==================== PERFECT ATTENDANCE REPORT ====================

export const generatePerfectAttendanceReport = (startDate: string, endDate: string) => {
  const report = generateTardinessAbsenceReport(startDate, endDate);
  return report.filter(emp => 
    emp.totalAbsences === 0 && 
    emp.lateDays === 0 && 
    emp.undertimeDays === 0
  );
};

// ==================== PAYROLL REGISTER ====================

export interface PayrollRegisterData {
  employeeId: string;
  employeeName: string;
  department: string;
  period: string;
  basicPay: number;
  overtimePay: number;
  allowances: number;
  grossPay: number;
  sss: number;
  philHealth: number;
  pagibig: number;
  tax: number;
  loanDeductions: number;
  lateDeductions: number;
  undertimeDeductions: number;
  totalDeductions: number;
  netPay: number;
  status: string;
}

export const generatePayrollRegister = (period: string): PayrollRegisterData[] => {
  // ✅ FIX: Support both exact match and partial match
  // Period can be "January 2026" (from report) or "January 16-31, 2026" (from payroll)
  const payrolls = getAllPayroll().filter(p => {
    // Try exact match first
    if (p.period === period) return true;
    
    // Try partial match (e.g., "January 16-31, 2026" includes "January 2026")
    if (p.period.includes(period)) return true;
    
    // Also try reverse (e.g., "January 2026" is part of "January 16-31, 2026")
    const periodParts = period.split(' '); // ["January", "2026"]
    if (periodParts.length >= 2) {
      const month = periodParts[0];
      const year = periodParts[1];
      return p.period.includes(month) && p.period.includes(year);
    }
    
    return false;
  });
  
  console.log('📊 PAYROLL REGISTER FILTER:', {
    searchPeriod: period,
    allPayrolls: getAllPayroll().length,
    filteredPayrolls: payrolls.length,
    allPeriods: getAllPayroll().map(p => p.period),
    matchedPeriods: payrolls.map(p => p.period)
  });
  
  // ✅ CHECK IF FULL MONTH (no date range like "1-15" or "16-31")
  const isFullMonth = !period.includes('-') || period.split(' ').length === 2;
  
  if (isFullMonth && payrolls.length > 0) {
    // ✅ AGGREGATE BY EMPLOYEE for Full Month view
    const employeeMap = new Map<string, PayrollRegisterData>();
    
    payrolls.forEach(pay => {
      const existing = employeeMap.get(pay.employeeId);
      
      if (existing) {
        // ✅ Combine amounts from both cutoffs
        existing.basicPay += pay.basicPay;
        existing.overtimePay += pay.overtimePay || 0;
        existing.allowances += pay.allowances || 0;
        existing.grossPay += pay.grossPay;
        existing.sss += pay.sss;
        existing.philHealth += pay.philHealth;
        existing.pagibig += pay.pagibig;
        existing.tax += pay.tax;
        existing.loanDeductions += pay.loanDeductions || 0;
        existing.lateDeductions += pay.lateDeductions || 0;
        existing.undertimeDeductions += pay.undertimeDeductions || 0;
        existing.totalDeductions += pay.totalDeductions;
        existing.netPay += pay.netPay;
      } else {
        // ✅ First record for this employee
        employeeMap.set(pay.employeeId, {
          employeeId: pay.employeeId,
          employeeName: pay.employeeName,
          department: pay.department,
          period: period, // Use the search period (e.g., "March 2026")
          basicPay: pay.basicPay,
          overtimePay: pay.overtimePay || 0,
          allowances: pay.allowances || 0,
          grossPay: pay.grossPay,
          sss: pay.sss,
          philHealth: pay.philHealth,
          pagibig: pay.pagibig,
          tax: pay.tax,
          loanDeductions: pay.loanDeductions || 0,
          lateDeductions: pay.lateDeductions || 0,
          undertimeDeductions: pay.undertimeDeductions || 0,
          totalDeductions: pay.totalDeductions,
          netPay: pay.netPay,
          status: pay.status,
        });
      }
    });
    
    console.log('📊 PAYROLL REGISTER AGGREGATION:', {
      totalRecords: payrolls.length,
      uniqueEmployees: employeeMap.size,
      isFullMonth
    });
    
    return Array.from(employeeMap.values());
  }
  
  // ✅ For specific cutoff periods, return as-is
  return payrolls.map(pay => ({
    employeeId: pay.employeeId,
    employeeName: pay.employeeName,
    department: pay.department,
    period: pay.period,
    basicPay: pay.basicPay,
    overtimePay: pay.overtimePay || 0,
    allowances: pay.allowances || 0,
    grossPay: pay.grossPay,
    sss: pay.sss,
    philHealth: pay.philHealth,
    pagibig: pay.pagibig,
    tax: pay.tax,
    loanDeductions: pay.loanDeductions || 0,
    lateDeductions: pay.lateDeductions || 0,
    undertimeDeductions: pay.undertimeDeductions || 0,
    totalDeductions: pay.totalDeductions,
    netPay: pay.netPay,
    status: pay.status,
  }));
};

// ==================== DEDUCTIONS SUMMARY ====================

export interface DeductionsSummaryData {
  totalSSS: number;
  totalPhilHealth: number;
  totalPagIbig: number;
  totalTax: number;
  totalLoanDeductions: number;
  totalLateDeductions: number;
  totalUndertimeDeductions: number;
  grandTotal: number;
}

export const generateDeductionsSummary = (period: string): DeductionsSummaryData => {
  // ✅ FIX: Support both exact match and partial match
  // Period can be "January 2026" (from report) or "January 16-31, 2026" (from payroll)
  const payrolls = getAllPayroll().filter(p => {
    // Try exact match first
    if (p.period === period) return true;
    
    // Try partial match (e.g., "January 16-31, 2026" includes "January 2026")
    if (p.period.includes(period)) return true;
    
    // Also try reverse (e.g., "January 2026" is part of "January 16-31, 2026")
    const periodParts = period.split(' '); // ["January", "2026"]
    if (periodParts.length >= 2) {
      const month = periodParts[0];
      const year = periodParts[1];
      return p.period.includes(month) && p.period.includes(year);
    }
    
    return false;
  });
  
  const summary = {
    totalSSS: 0,
    totalPhilHealth: 0,
    totalPagIbig: 0,
    totalTax: 0,
    totalLoanDeductions: 0,
    totalLateDeductions: 0,
    totalUndertimeDeductions: 0,
    grandTotal: 0,
  };
  
  payrolls.forEach(pay => {
    summary.totalSSS += pay.sss;
    summary.totalPhilHealth += pay.philHealth;
    summary.totalPagIbig += pay.pagibig;
    summary.totalTax += pay.tax;
    summary.totalLoanDeductions += pay.loanDeductions || 0;
    summary.totalLateDeductions += pay.lateDeductions || 0;
    summary.totalUndertimeDeductions += pay.undertimeDeductions || 0;
    summary.grandTotal += pay.totalDeductions;
  });
  
  return summary;
};

// ==================== NEW HIRE REPORT ====================

export interface NewHireData {
  employeeId: string;
  fullName: string;
  department: string;
  position: string;
  hireDate: string;
  employmentStatus: string;
  email: string;
}

export const generateNewHireReport = (startDate: string, endDate: string): NewHireData[] => {
  // ✅ INCLUDE ALL USERS - Admin, HR, Accounting, and Employee are all company employees
  const users = getAllUsers().filter(u => 
    u.hireDate && 
    u.hireDate >= startDate && 
    u.hireDate <= endDate
  );
  
  return users.map(user => ({
    employeeId: user.employeeId || user.id,
    fullName: user.fullName,
    department: user.department || 'N/A',
    position: user.position || 'N/A',
    hireDate: user.hireDate || 'N/A',
    employmentStatus: user.employmentStatus || 'N/A',
    email: user.email,
  }));
};

// ==================== PROBATIONARY STATUS TRACKER ====================

export interface ProbationaryTrackingData {
  employeeId: string;
  fullName: string;
  department: string;
  position: string;
  hireDate: string;
  employmentStatus: string;
  regularizationDate?: string;
  daysUntilRegularization?: number;
}

export const generateProbationaryTrackingReport = (): ProbationaryTrackingData[] => {
  // ✅ INCLUDE ALL USERS - Admin, HR, Accounting, and Employee are all company employees
  const users = getAllUsers().filter(u => 
    u.employmentStatus === 'Probationary'
  );
  
  const today = new Date();
  
  return users.map(user => {
    let daysUntilRegularization: number | undefined;
    
    if (user.regularizationDate) {
      const regDate = new Date(user.regularizationDate);
      const diffTime = regDate.getTime() - today.getTime();
      daysUntilRegularization = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }
    
    return {
      employeeId: user.employeeId || user.id,
      fullName: user.fullName,
      department: user.department || 'N/A',
      position: user.position || 'N/A',
      hireDate: user.hireDate || 'N/A',
      employmentStatus: user.employmentStatus || 'N/A',
      regularizationDate: user.regularizationDate,
      daysUntilRegularization,
    };
  });
};

// ==================== TURNOVER REPORT ====================

export interface TurnoverData {
  totalEmployees: number;
  activeEmployees: number;
  inactiveEmployees: number;
  newHires: number;
  separations: number;
  turnoverRate: number; // percentage
}

export const generateTurnoverReport = (startDate: string, endDate: string): TurnoverData => {
  // ✅ INCLUDE ALL USERS - Admin, HR, Accounting, and Employee are all company employees
  const allUsers = getAllUsers();
  const activeUsers = allUsers.filter(u => u.status === 'active');
  const inactiveUsers = allUsers.filter(u => u.status === 'inactive');
  
  const newHires = allUsers.filter(u => 
    u.hireDate && u.hireDate >= startDate && u.hireDate <= endDate
  ).length;
  
  // Count separations (users who became inactive during the period)
  // Note: This is an approximation since we don't have separation date tracking
  const separations = inactiveUsers.length;
  
  const turnoverRate = activeUsers.length > 0 
    ? (separations / activeUsers.length) * 100 
    : 0;
  
  return {
    totalEmployees: allUsers.length,
    activeEmployees: activeUsers.length,
    inactiveEmployees: inactiveUsers.length,
    newHires,
    separations,
    turnoverRate: parseFloat(turnoverRate.toFixed(2)),
  };
};

// ==================== 13TH MONTH PAY REPORT ====================

export interface ThirteenthMonthReportData {
  employeeId: string;
  employeeName: string;
  department: string;
  position: string;
  hireDate: string;
  separationDate?: string;
  monthsWorked: number;
  totalBasicSalary: number;
  thirteenthMonthPay: number;
  isProrated: boolean;
  prorateReason?: string;
  status: string;
}

export const generate13thMonthReport = (year: number): ThirteenthMonthReportData[] => {
  const records = get13thMonthRecordsByYear(year);
  
  return records.map(record => ({
    employeeId: record.employeeId,
    employeeName: record.employeeName,
    department: record.department,
    position: record.position,
    hireDate: record.hireDate,
    separationDate: record.separationDate,
    monthsWorked: record.monthsWorked,
    totalBasicSalary: record.totalBasicSalary,
    thirteenthMonthPay: record.thirteenthMonthAmount,
    isProrated: record.isProrated,
    prorateReason: record.prorateReason,
    status: record.status,
  }));
};

// ==================== SSS LOANS SUMMARY ====================

export interface SSSLoanData {
  employeeId: string;
  employeeName: string;
  department: string;
  loanAmount: number;
  monthlyAmortization: number;
  term: number;
  startDate: string;
  paymentsMade: number;
  remainingBalance: number;
  status: string;
  createdDate: string;
}

export const generateSSSLoansReport = (): SSSLoanData[] => {
  const allLoans = getAllLoanApplications();
  const users = getAllUsers();
  const userMap = new Map(users.map(u => [u.id, u]));
  
  // Filter only SSS loans
  const sssLoans = allLoans.filter(loan => loan.loanTypeId === 'sss');
  
  return sssLoans.map(loan => {
    const user = userMap.get(loan.employeeId);
    
    return {
      employeeId: loan.employeeId,
      employeeName: loan.employeeName,
      department: user?.department || 'N/A',
      loanAmount: loan.amount,
      monthlyAmortization: loan.monthlyAmortization,
      term: loan.term,
      startDate: loan.startDate,
      paymentsMade: loan.paymentsMade,
      remainingBalance: loan.remainingBalance,
      status: loan.status === 'completed' ? 'Completed' : 'Active',
      createdDate: loan.createdDate,
    };
  });
};

// ==================== PAG-IBIG LOANS SUMMARY ====================

export interface PagIbigLoanData {
  employeeId: string;
  employeeName: string;
  department: string;
  loanAmount: number;
  monthlyAmortization: number;
  term: number;
  startDate: string;
  paymentsMade: number;
  remainingBalance: number;
  status: string;
  createdDate: string;
}

export const generatePagIbigLoansReport = (): PagIbigLoanData[] => {
  const allLoans = getAllLoanApplications();
  const users = getAllUsers();
  const userMap = new Map(users.map(u => [u.id, u]));
  
  // Filter only PAG-IBIG loans
  const pagibigLoans = allLoans.filter(loan => loan.loanTypeId === 'pagibig');
  
  return pagibigLoans.map(loan => {
    const user = userMap.get(loan.employeeId);
    
    return {
      employeeId: loan.employeeId,
      employeeName: loan.employeeName,
      department: user?.department || 'N/A',
      loanAmount: loan.amount,
      monthlyAmortization: loan.monthlyAmortization,
      term: loan.term,
      startDate: loan.startDate,
      paymentsMade: loan.paymentsMade,
      remainingBalance: loan.remainingBalance,
      status: loan.status === 'completed' ? 'Completed' : 'Active',
      createdDate: loan.createdDate,
    };
  });
};
