import { useState, useEffect, useRef } from 'react';
import { Users, Calendar, Clock, DollarSign, FileText, Search, Filter, Download, ChevronRight, X, CalendarDays, Printer, Send } from 'lucide-react';
import { toast } from 'sonner';
import { getAttendanceByEmployee, getScheduleByDateRange, autoGenerateAbsentRecords } from '../../utils/attendanceStorage';
import { getAllUsers, SystemUser } from '../../utils/userStorage';
import { getEmployeeDayOffs, getDayNameFromNumber, isEmployeeOffOnDay } from '../../utils/dayOffStorage';
import { calculateExpectedShift, getShiftTime } from '../../utils/scheduleRotationUtils';
import { PayslipPreviewModal } from './PayslipPreviewModal';
import { calculateAllGovernmentDeductions } from '../../utils/governmentDeductionsCalculator';
import { getAllLeaveRequests, getAllOvertimeRequests, getLeaveRequestsByEmployee } from '../../utils/requestStorage';
import { getOvertimeConfigForDepartment } from '../hr/OvertimeConfigurationTab'; // ✅ IMPORT OT CONFIG FROM HR
import { getSystemDate } from '../../utils/systemDateStorage'; // ✅ IMPORT CENTRALIZED TEST DATE
import { addPayroll, updatePayroll, getPayrollByEmployee, calculateLoanDeductions, calculateLateAndUndertimeDeductions } from '../../utils/payrollStorage'; // ✅ IMPORT PAYROLL STORAGE + LOAN DEDUCTIONS + LATE/UNDERTIME
import { calculateRatesFromMonthlySalary, getPayrollConfig } from '../../utils/payrollConfigStorage'; // ✅ PAYROLL CONFIG
import { calculateHolidayPay } from '../../utils/holidayPayCalculator'; // ✅ IMPORT HOLIDAY PAY CALCULATOR
import { isHoliday } from '../../utils/philippineHolidays'; // ✅ IMPORT HOLIDAY CHECKER
import { calculateWorkingDaysInMonth, calculateWorkingDaysForCutoff, getWorkingDaysExplanation } from '../../utils/workingDaysCalculator'; // ✅ DYNAMIC WORKING DAYS CALCULATOR
import { saveDeferredDeduction, getPendingDeferredBalance } from '../../utils/deferredDeductionsStorage'; // ✅ DEFERRED DEDUCTIONS
import { getDeferredBalanceFromPreviousCutoff, calculateSuspensionWarning, isEmployeeSuspended, unsuspendEmployeeAccount } from '../../utils/deferredBalanceCarryover'; // ✅ DEFERRED CARRYOVER & SUSPENSION

// ✅ HELPER: Format employee name to "Last Name, First Name" (no middle name)
const formatEmployeeName = (user: SystemUser): string => {
  // Extract first name and last name only
  const firstName = user.firstName || '';
  const lastName = user.lastName || '';
  
  // If we have structured data, use it
  if (firstName && lastName) {
    return `${lastName}, ${firstName}`;
  }
  
  // Fallback: If fullName exists, try to parse it
  if (user.fullName) {
    // Assuming format is "Last name, First name Middle name"
    const parts = user.fullName.split(',');
    if (parts.length >= 2) {
      const lastName = parts[0].trim();
      const firstAndMiddle = parts[1].trim().split(' ');
      const firstName = firstAndMiddle[0]; // Just get first name, ignore middle
      return `${lastName}, ${firstName}`;
    }
  }
  
  // Final fallback: use fullName as-is
  return user.fullName || user.name || 'Unknown Employee';
};

// ✅ HELPER: Format currency to exactly 2 decimal places (Philippine standard)
const formatCurrency = (amount: number): string => {
  // Round to 2 decimal places first
  const rounded = Math.round(amount * 100) / 100;
  return rounded.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

// ✅ HELPER: Format Net Pay (whole number, no decimals)
const formatNetPay = (amount: number): string => {
  // Round to whole number
  const rounded = Math.round(amount);
  return rounded.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
};

// ✅ HELPER: Format date to YYYY-MM-DD without timezone issues
const formatDateLocal = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// ✅ HELPER: Get dynamic leave type color
const getLeaveTypeColor = (leaveTypeName?: string): { bg: string; text: string; border: string } => {
  if (!leaveTypeName) return { bg: 'rgba(249, 115, 22, 0.2)', text: '#fb923c', border: 'rgba(249, 115, 22, 0.3)' }; // Default orange
  
  const savedLeaveTypes = localStorage.getItem('payroll_leave_types');
  if (!savedLeaveTypes) return { bg: 'rgba(249, 115, 22, 0.2)', text: '#fb923c', border: 'rgba(249, 115, 22, 0.3)' }; // Default orange
  
  try {
    const leaveTypes = JSON.parse(savedLeaveTypes);
    const leaveType = leaveTypes.find((lt: any) => 
      lt.name === leaveTypeName || 
      lt.name.toLowerCase().includes(leaveTypeName.toLowerCase())
    );
    
    if (leaveType?.color) {
      // Convert hex to RGB
      const hex = leaveType.color.replace('#', '');
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      
      return {
        bg: `rgba(${r}, ${g}, ${b}, 0.2)`,
        text: leaveType.color,
        border: `rgba(${r}, ${g}, ${b}, 0.3)`
      };
    }
  } catch (error) {
    console.error('Error parsing leave types:', error);
  }
  
  return { bg: 'rgba(249, 115, 22, 0.2)', text: '#fb923c', border: 'rgba(249, 115, 22, 0.3)' }; // Default orange
};

// ✅ HELPER: Calculate STRICT night differential hours (10 PM - 6 AM only)
// Based on Article 86, Labor Code of the Philippines - DOLE COMPLIANCE
const calculateStrictNightDiffHours = (timeIn: string | null, timeOut: string | null): number => {
  if (!timeIn || !timeOut) return 0;

  // Convert time strings (HH:MM) to minutes since midnight
  const parseTime = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + (minutes || 0);
  };

  let timeInMinutes = parseTime(timeIn);
  let timeOutMinutes = parseTime(timeOut);

  // Night differential window: 22:00 (10 PM) - 06:00 (6 AM)
  const NIGHT_START = 22 * 60; // 1320 minutes (10 PM)
  const NIGHT_END = 6 * 60;    // 360 minutes (6 AM)

  let nightDiffMinutes = 0;

  // If time out is less than time in, shift crosses midnight
  if (timeOutMinutes <= timeInMinutes) {
    // Add 24 hours to timeOut to handle overnight shift
    timeOutMinutes += 24 * 60;
  }

  // Calculate night differential in two parts:
  
  // PART 1: Evening period (10 PM - Midnight)
  if (timeInMinutes < 24 * 60) {
    const eveningStart = Math.max(timeInMinutes, NIGHT_START);
    const eveningEnd = Math.min(timeOutMinutes, 24 * 60);
    
    if (eveningStart < eveningEnd && eveningStart >= NIGHT_START) {
      nightDiffMinutes += eveningEnd - eveningStart;
    }
  }

  // PART 2: Morning period (Midnight - 6 AM)
  if (timeOutMinutes > 24 * 60) {
    // Shift extends past midnight
    const morningStart = 24 * 60; // Midnight
    const morningEnd = Math.min(timeOutMinutes, 24 * 60 + NIGHT_END);
    
    if (morningEnd > morningStart) {
      nightDiffMinutes += morningEnd - morningStart;
    }
  } else if (timeInMinutes < NIGHT_END) {
    // Shift is in early morning (before 6 AM)
    const morningStart = Math.max(timeInMinutes, 0);
    const morningEnd = Math.min(timeOutMinutes, NIGHT_END);
    
    if (morningEnd > morningStart) {
      nightDiffMinutes += morningEnd - morningStart;
    }
  }

  // Convert minutes to hours (rounded to 2 decimal places)
  const nightDiffHours = nightDiffMinutes / 60;
  
  return parseFloat(nightDiffHours.toFixed(2));
};

interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  position: string;
  employmentType: string;
  salary: number;
  status: string;
}

interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  timeIn: string | null;
  timeOut: string | null;
  shift: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  status: string;
  hoursWorked: number;
}

interface PayrollComputation {
  basicPay: number;
  daysWorked: number;
  regularHours: number;
  overtimeHours: number;
  overtimePay: number;
  holidayPay: number;
  leavePay?: number; // ✅ NEW: Leave pay for approved leaves
  restDayPay?: number; // ✅ Rest Day Pay
  restDayType?: 'regular' | 'special_holiday' | 'regular_holiday' | null; // ✅ NEW: Track rest day type
  restDayHasNightShift?: boolean; // ✅ NEW: Track if rest day work included night shift
  additionalShiftPay?: number; // ✅ NEW: Additional shift pay
  additionalShiftBasePay?: number; // ✅ NEW: Base pay for additional shifts
  additionalShiftHolidayPay?: number; // ✅ NEW: Holiday pay premium for additional shifts
  additionalShiftNightDiff?: number; // ✅ NEW: Night differential for additional shifts
  additionalShiftOvertimePay?: number; // ✅ NEW: Overtime pay for additional shifts
  additionalShiftLateDeductions?: number; // ✅ NEW: Late deductions for additional shifts
  additionalShiftUndertimeDeductions?: number; // ✅ NEW: Undertime deductions for additional shifts
  additionalShiftCount?: number; // ✅ NEW: Number of additional shifts
  nightDiffPay: number;
  lateDeductions: number;
  undertimeDeductions: number; // ✅ NEW: Undertime deductions
  undertimeHours: number; // ✅ NEW: Total undertime hours
  absentDeductions: number;
  leaveDeductions: number;
  loanDeductions: number; // ✅ Loan deductions
  grossPay: number;
  sssContribution: number;
  philHealthContribution: number;
  pagIbigContribution: number;
  withholdingTax: number;
  totalDeductions: number;
  netPay: number;
  // ✅ ADD RATES USED IN COMPUTATION
  dailyRate: number;
  hourlyRate: number;
  // ✅ ADD LEAVE STATUS
  isOnLeave: boolean;
  leaveType: string | null;
  deductionsSuspended: boolean;
  leaveStartDate: string | undefined;
  leaveEndDate: string | undefined;
  // ✅ ADD OT APPROVAL STATUS
  overtimeStatus: 'auto-approved' | 'approved' | 'paid' | 'pending' | 'rejected' | 'none';
  overtimeApprovedHours: number;
  overtimePendingHours: number;
  overtimeRejectedHours: number;
  // ✅ DEFERRED DEDUCTIONS
  hasDeferred: boolean;
  deferredDeductions: {
    sss: number;
    philhealth: number;
    pagibig: number;
    withholdingTax: number;
    loan: number;
    total: number;
  };
  appliedDeductions: {
    sss: number;
    philhealth: number;
    pagibig: number;
    withholdingTax: number;
    loan: number;
    total: number;
  };
}

function EmployeePayrollPage() {
  // ✅ CONVERT TO 24-HOUR MILITARY TIME FORMAT
  const convertTo24Hour = (time12h: string | null | undefined): string => {
    if (!time12h) return '';
    
    // Check if already in 24-hour format (no AM/PM)
    if (!time12h.match(/AM|PM/i)) return time12h;
    
    const match = time12h.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return time12h;
    
    let hours = parseInt(match[1]);
    const minutes = match[2];
    const period = match[3].toUpperCase();
    
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    
    return `${hours.toString().padStart(2, '0')}:${minutes}`;
  };

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [payrollComputation, setPayrollComputation] = useState<PayrollComputation | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [dtrMonth, setDtrMonth] = useState(() => {
    // ✅ RESTORE DTR Month from localStorage OR use system date
    const saved = localStorage.getItem('accounting_dtr_month');
    return saved ? JSON.parse(saved) : getSystemDate().getMonth();
  });
  const [dtrYear, setDtrYear] = useState(() => {
    // ✅ RESTORE DTR Year from localStorage OR use system date
    const saved = localStorage.getItem('accounting_dtr_year');
    return saved ? JSON.parse(saved) : getSystemDate().getFullYear();
  });
  const [selectedMonth, setSelectedMonth] = useState(getSystemDate().getMonth());
  const [selectedYear, setSelectedYear] = useState(getSystemDate().getFullYear());
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [cutoffPeriod, setCutoffPeriod] = useState<'first-half' | 'second-half' | 'full-month'>(() => {
    // ✅ RESTORE Cutoff Period from localStorage
    const saved = localStorage.getItem('accounting_cutoff_period');
    return (saved as 'first-half' | 'second-half' | 'full-month') || 'first-half';
  });
  const [showDebugPanel, setShowDebugPanel] = useState(false); // ✅ TOGGLE FOR DEBUG PANEL
  const [debugInfo, setDebugInfo] = useState<any>(null); // ✅ STORE DEBUG INFO
  const [showLateUTDebugPanel, setShowLateUTDebugPanel] = useState(false); // ✅ LATE/UT DEBUG PANEL
  const [lateUTDebugInfo, setLateUTDebugInfo] = useState<any>(null); // ✅ LATE/UT DEBUG INFO
  
  // ✅ TRACK MANUAL CUTOFF SELECTION (prevents auto-override)
  const manualCutoffSelectionRef = useRef(false);
  const manualMonthSelectionRef = useRef(false); // ✅ NEW: Track manual month changes
  const previousTestingDateRef = useRef<string | null>(null);

  // ✅ GET CURRENT DAY INFO
  const systemDate = getSystemDate();
  const currentDayNumber = systemDate.getDate();
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const currentDayName = dayNames[systemDate.getDay()];

  // ✅ PERSIST DTR Month to localStorage
  useEffect(() => {
    localStorage.setItem('accounting_dtr_month', JSON.stringify(dtrMonth));
  }, [dtrMonth]);

  // ✅ TRIGGER REFRESH AFTER MIGRATION (with slight delay to ensure migration completes first)
  useEffect(() => {
    if (selectedEmployee) {
      // Small delay to ensure any pending migrations complete
      const timer = setTimeout(() => {
        loadDTRForMonth(selectedEmployee);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [selectedEmployee]); // Re-run when employee changes

  // ✅ PERSIST DTR Year to localStorage
  useEffect(() => {
    localStorage.setItem('accounting_dtr_year', JSON.stringify(dtrYear));
  }, [dtrYear]);

  // ✅ PERSIST Cutoff Period to localStorage
  useEffect(() => {
    localStorage.setItem('accounting_cutoff_period', cutoffPeriod);
  }, [cutoffPeriod]);

  // ✅ SYNC WITH TESTING MODE DATE (if enabled)
  useEffect(() => {
    const syncWithTestingMode = () => {
      const testingModeEnabled = localStorage.getItem('employee_testing_mode');
      const testingDate = localStorage.getItem('employee_testing_date');
      
      if (testingModeEnabled === 'true' && testingDate) {
        // ✅ CHECK IF TESTING DATE ACTUALLY CHANGED
        if (testingDate !== previousTestingDateRef.current) {
          console.log('📅 Testing date CHANGED from', previousTestingDateRef.current, 'to', testingDate);
          previousTestingDateRef.current = testingDate;
          manualCutoffSelectionRef.current = false; // ✅ Reset manual flag on date change
          manualMonthSelectionRef.current = false; // ✅ Reset manual month flag on date change
        }
        
        // Parse the testing date (format: YYYY-MM-DD)
        const [year, month, day] = testingDate.split('-').map(Number);
        
        console.log('🧪 TESTING MODE ACTIVE - Syncing DTR with:', testingDate);
        console.log('   - Year:', year);
        console.log('   - Month:', month - 1, '(0-indexed)');
        console.log('   - Day:', day);
        
        // ✅ ONLY SET MONTH/YEAR IF USER HASN'T MANUALLY SELECTED
        if (!manualMonthSelectionRef.current) {
          setDtrMonth(month - 1); // month is 0-indexed
          setDtrYear(year);
          console.log('   - Auto-synced month/year');
        } else {
          console.log('   - Skipping month/year sync (user manually selected)');
        }
        
        // Auto-select cutoff period based on day (ONLY if user hasn't manually selected)
        if (!manualCutoffSelectionRef.current) {
          if (day >= 1 && day <= 15) {
            setCutoffPeriod('first-half');
            console.log('   - Auto-selected: 1st-15th Cutoff');
          } else {
            setCutoffPeriod('second-half');
            console.log('   - Auto-selected: 16th-End Cutoff');
          }
        } else {
          console.log('   - Skipping auto-select (user manually selected cutoff)');
        }
      }
    };
    
    // Run on mount
    syncWithTestingMode();
    
    // Listen for storage changes (when testing mode is updated in another tab/component)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'employee_testing_mode' || e.key === 'employee_testing_date') {
        if (e.key === 'employee_testing_date') {
          // Reset manual flags when testing date changes from another tab
          manualCutoffSelectionRef.current = false;
          manualMonthSelectionRef.current = false; // ✅ Also reset month flag
          console.log('🔄 Testing date changed from another tab - resetting manual flags');
        }
        syncWithTestingMode();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // ✅ NO INTERVAL NEEDED - sync runs on mount and on storage changes only
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []); // Run once on mount

  // Load employees from localStorage
  useEffect(() => {
    // ✅ USE getAllUsers() to get ACTUAL system users
    const systemUsers = getAllUsers();
    
    console.log('🔍 ALL SYSTEM USERS:', systemUsers);
    console.log('📊 Total users in system:', systemUsers.length);
    
    // ✅ Convert SystemUser to Employee format and show ALL users
    // Format: "Last Name, First Name" (no middle name)
    const employeeList: Employee[] = systemUsers.map(user => ({
      id: user.id,
      name: formatEmployeeName(user), // ✅ USE "Last Name, First Name" format
      email: user.email,
      role: user.role,
      department: user.department,
      position: user.position,
      employmentType: user.employmentStatus || user.employmentType || 'Regular',
      salary: parseInt(user.basicSalary || '0') || 25000, // Default ₱25,000 if no salary
      status: user.status
    }));
    
    console.log('✅ Loaded ACTUAL employees for payroll:', employeeList.length);
    console.log('📋 Employee list:', employeeList);
    console.log('🏢 Departments:', employeeList.map(e => e.department));
    
    setEmployees(employeeList);
    setFilteredEmployees(employeeList);
  }, []);

  // ✅ LISTEN FOR LEAVE DELETION EVENTS - Refresh payroll computation
  useEffect(() => {
    const handleScheduleUpdate = () => {
      console.log('🔄 Leave request deleted - Refreshing payroll computation...');
      // Re-trigger payroll calculation if employee is selected
      if (selectedEmployee) {
        console.log('🔄 Reloading attendance for employee:', selectedEmployee.name);
        const monthStart = new Date(selectedYear, selectedMonth, 1);
        const monthEnd = new Date(selectedYear, selectedMonth + 1, 0);
        const startDate = formatDateLocal(monthStart);
        const endDate = formatDateLocal(monthEnd);
        
        const attendance = getAttendanceByEmployee(selectedEmployee.id).filter(a => 
          a.date >= startDate && a.date <= endDate
        );
        setAttendanceRecords(attendance);
      }
    };

    window.addEventListener('scheduleUpdated', handleScheduleUpdate);
    
    return () => {
      window.removeEventListener('scheduleUpdated', handleScheduleUpdate);
    };
  }, [selectedEmployee, selectedMonth, selectedYear]);

  // Filter employees by search and department
  useEffect(() => {
    let filtered = employees;

    console.log('🔍 FILTERING - Starting with employees:', filtered.length);
    console.log('🔍 Search Query:', searchQuery);
    console.log('�� Department Filter:', departmentFilter);

    if (searchQuery) {
      filtered = filtered.filter(emp => 
        emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.position.toLowerCase().includes(searchQuery.toLowerCase())
      );
      console.log('🔍 After search filter:', filtered.length);
    }

    if (departmentFilter !== 'all') {
      console.log('🔍 Filtering by department:', departmentFilter);
      console.log('🔍 Available departments:', filtered.map(e => `${e.name} - ${e.department}`));
      filtered = filtered.filter(emp => emp.department === departmentFilter);
      console.log('🔍 After department filter:', filtered.length);
      console.log('🔍 Filtered employees:', filtered.map(e => e.name));
    }

    console.log('✅ FINAL FILTERED LIST:', filtered);
    setFilteredEmployees(filtered);
  }, [searchQuery, departmentFilter, employees]);

  // Load employee DTR and compute payroll
  const handleSelectEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    loadDTRForMonth(employee);
  };

  // Load DTR for selected month/year
  const loadDTRForMonth = (employee: Employee) => {
    // ✅ Calculate date range based on CUTOFF PERIOD
    let startDate: string;
    let endDate: string;
    
    if (cutoffPeriod === 'first-half') {
      // 1st - 15th Cutoff
      const firstDay = new Date(dtrYear, dtrMonth, 1);
      const fifteenthDay = new Date(dtrYear, dtrMonth, 15);
      startDate = formatDateLocal(firstDay);
      endDate = formatDateLocal(fifteenthDay);
    } else if (cutoffPeriod === 'second-half') {
      // 16th - End of Month Cutoff
      const sixteenthDay = new Date(dtrYear, dtrMonth, 16);
      const lastDay = new Date(dtrYear, dtrMonth + 1, 0);
      startDate = formatDateLocal(sixteenthDay);
      endDate = formatDateLocal(lastDay);
    } else {
      // Full Month
      const firstDay = new Date(dtrYear, dtrMonth, 1);
      const lastDay = new Date(dtrYear, dtrMonth + 1, 0);
      startDate = formatDateLocal(firstDay);
      endDate = formatDateLocal(lastDay);
    }
    
    // ✅ AUTO-GENERATE ABSENT RECORDS (for dates between first work day and today)
    const currentSystemDate = formatDateLocal(getSystemDate());
    const generatedAbsent = autoGenerateAbsentRecords(
      employee.id,
      employee.name,
      currentSystemDate,
      getEmployeeDayOffs
    );
    
    if (generatedAbsent > 0) {
      console.log(`✅ Auto-generated ${generatedAbsent} absent records for ${employee.name}`);
    }
    
    // Load attendance records for DTR period
    const allAttendance = getAttendanceByEmployee(employee.id);
    
    console.log('📅 DTR Date Range:', { startDate, endDate, dtrMonth, dtrYear, cutoffPeriod });
    console.log('📊 All Attendance:', allAttendance.length, allAttendance.map(r => r.date));
    
    // ✅ CUTOFF FILTER: For payroll computation only
    const periodAttendance = allAttendance.filter(record => {
      const isInRange = record.date >= startDate && record.date <= endDate;
      if (!isInRange) {
        console.log(`❌ Filtered out: ${record.date} (not in range ${startDate} to ${endDate})`);
      }
      return isInRange;
    });
    
    // ✅ FULL MONTH FILTER: For DTR display (show ALL records in selected month)
    const fullMonthStart = formatDateLocal(new Date(dtrYear, dtrMonth, 1));
    const fullMonthEnd = formatDateLocal(new Date(dtrYear, dtrMonth + 1, 0));
    const fullMonthAttendance = allAttendance.filter(record => {
      return record.date >= fullMonthStart && record.date <= fullMonthEnd;
    });
    
    console.log('✅ Filtered Records (Payroll):', periodAttendance.length, periodAttendance.map(r => r.date));
    console.log('✅ Full Month Records (DTR Display):', fullMonthAttendance.length, fullMonthAttendance.map(r => r.date));
    
    // ✅ GET ACTUAL SCHEDULES from schedule database (full month for DTR display)
    const actualSchedules = getScheduleByDateRange(fullMonthStart, fullMonthEnd);
    const employeeSchedules = actualSchedules.filter(s => s.employeeId === employee.id);
    
    // 🔍 DEBUG: Show employee schedules
    console.log(`🔍 EMPLOYEE SCHEDULES for ${employee.name} (${fullMonthStart} to ${fullMonthEnd}):`, 
      employeeSchedules.map(s => ({
        date: s.date,
        shift: s.shift,
        shiftType: s.shiftType,
        times: `${s.startTime}-${s.endTime}`
      }))
    );
    
    // ✅ HELPER FUNCTION: Enhance attendance records with schedule data
    const enhanceAttendanceRecords = (records: AttendanceRecord[]) => records.map(record => {
      // Find ALL schedules for this date (there might be multiple!)
      const schedulesForDate = employeeSchedules.filter(s => s.date === record.date);
      
      // 🔍 DEBUG: If multiple schedules exist for same date
      if (schedulesForDate.length > 1) {
        console.log(`🔍 MULTIPLE SCHEDULES for ${record.date}:`, schedulesForDate);
      }
      
      // ✅ FIX: Match by SHIFT TYPE to get the correct schedule
      let scheduleForDate = null;
      
      if (record.shiftType) {
        // Try to match by shiftType first (most accurate)
        scheduleForDate = schedulesForDate.find(s => s.shiftType === record.shiftType);
      }
      
      if (!scheduleForDate && record.shift) {
        // Fallback: Match by shift name similarity
        const recordShiftNorm = record.shift.toLowerCase().replace(/\s+/g, '').replace('shift', '');
        scheduleForDate = schedulesForDate.find(s => {
          const schedShiftNorm = s.shift.toLowerCase().replace(/\s+/g, '');
          return recordShiftNorm.includes(schedShiftNorm) || schedShiftNorm.includes(recordShiftNorm);
        });
      }
      
      // ❌ REMOVED: Don't use first schedule as fallback - it causes wrong shift times!
      // If no matching schedule found, derive times from shift name instead (see below)
      
      // 🔍 DEBUG: Check what schedule we're matching
      if (record.timeIn && record.shift) {
        const isDayShift = record.shift.toLowerCase().includes('day');
        const isNightShift = record.shift.toLowerCase().includes('night');
        
        if (scheduleForDate) {
          console.log(`🔍 SCHEDULE MATCH for ${record.date}:`, {
            attendanceShift: record.shift,
            attendanceShiftType: record.shiftType,
            scheduleShift: scheduleForDate.shift,
            scheduleShiftType: scheduleForDate.shiftType,
            scheduleTimes: `${scheduleForDate.startTime}-${scheduleForDate.endTime}`,
            isDayShift,
            isNightShift
          });
        } else {
          console.log(`⚠️ NO SCHEDULE FOUND for ${record.date} - ${record.employeeName}`);
        }
      }
      
      // ✅ PRIORITY: Use attendance record's shift (source of truth for actual clock-in)
      // Only use schedule as fallback if no shift in attendance record
      let shift = (record.shift && record.shift !== '-') ? record.shift : (scheduleForDate?.shift); // ✅ Attendance record first!
      let scheduledStart = '';
      let scheduledEnd = '';
      
      if (scheduleForDate) {
        // Use the schedule data for START/END times only (not shift name!)
        scheduledStart = scheduleForDate.startTime;
        scheduledEnd = scheduleForDate.endTime;
      } else if (!record.shift || record.shift === '-') {
        // ✅ FALLBACK: Only use rotation if NO shift in attendance record
        // ✅ FALLBACK: Use rotation calculation (same as TimekeepingPage and SchedulePage)
        const date = new Date(record.date + 'T12:00:00');
        const dayOfWeek = date.getDay();
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayName = dayNames[dayOfWeek];
        
        // Check if day off
        if (!isEmployeeOffOnDay(employee.id, dayName)) {
          // Calculate rotation (now uses DEFAULT SCHEDULE!)
          const rotatedShift = calculateExpectedShift(record.date, employee.id, 0, 0);
          const times = getShiftTime(rotatedShift.shift);
          shift = `${rotatedShift.shift} Shift`;
          scheduledStart = times.startTime;
          scheduledEnd = times.endTime;
        } else {
          // It's a day off
          shift = 'Off';
          scheduledStart = '-';
          scheduledEnd = '-';
        }
        
        // If rotation failed, try to extract from shift string
        if (!scheduledStart || scheduledStart === '') {
          const match1 = record.shift.match(/\((\d{2}):?(\d{2})\s*-\s*(\d{2}):?(\d{2})\)/);
          if (match1) {
            scheduledStart = `${match1[1]}:${match1[2]}`;
            scheduledEnd = `${match1[3]}:${match1[4]}`;
          } else {
            const match2 = record.shift.match(/(\d{4})\s*-\s*(\d{4})/);
            if (match2) {
              scheduledStart = `${match2[1].substring(0, 2)}:${match2[1].substring(2, 4)}`;
              scheduledEnd = `${match2[2].substring(0, 2)}:${match2[2].substring(2, 4)}`;
            }
          }
        }
      }
      
      // ✅ FIX: If attendance has a shift but scheduledStart/End are still empty, derive from shift name
      if (shift && shift !== '-' && shift !== 'Off' && (!scheduledStart || scheduledStart === '')) {
        const shiftLower = shift.toLowerCase();
        
        if (shiftLower.includes('night')) {
          const times = getShiftTime('Night');
          scheduledStart = times.startTime;
          scheduledEnd = times.endTime;
        } else if (shiftLower.includes('day')) {
          const times = getShiftTime('Day');
          scheduledStart = times.startTime;
          scheduledEnd = times.endTime;
        } else {
          // Try to extract from shift string pattern (e.g., "Shift (06:00 - 14:00)")
          const match1 = shift.match(/\((\d{2}):?(\d{2})\s*-\s*(\d{2}):?(\d{2})\)/);
          if (match1) {
            scheduledStart = `${match1[1]}:${match1[2]}`;
            scheduledEnd = `${match1[3]}:${match1[4]}`;
          } else {
            const match2 = shift.match(/(\d{4})\s*-\s*(\d{4})/);
            if (match2) {
              scheduledStart = `${match2[1].substring(0, 2)}:${match2[1].substring(2, 4)}`;
              scheduledEnd = `${match2[2].substring(0, 2)}:${match2[2].substring(2, 4)}`;
            }
          }
        }
      }
      
      // 🔍 DEBUG: Log shift source for Feb 11
      if (record.date === '2026-02-11') {
        console.log('🔍 [PAYROLL PAGE DTR] Feb 11 Shift Source:', {
          date: record.date,
          recordShift: record.shift,
          scheduleShift: scheduleForDate?.shift,
          finalShift: shift,
          timeIn: record.timeIn
        });
      }
      
      // ✅ DETECT ADDITIONAL SHIFT (same logic as payroll computation)
      let isAdditionalShift = false;
      
      if (record.timeIn && shift) {
        // Get expected shift for this date
        const expectedRotation = calculateExpectedShift(record.date, employee.id, 0, 0);
        const expectedShift = `${expectedRotation.shift} Shift`;
        
        // Normalize both shifts for comparison
        const normalizeShift = (shiftStr: string): string => {
          return shiftStr.toLowerCase()
            .replace(/\s+/g, '')
            .replace('shift', '')
            .replace(/[()]/g, '')
            .trim();
        };
        
        const normalizedExpected = normalizeShift(expectedShift);
        const normalizedActual = normalizeShift(shift);
        
        // Check if shifts match
        const isMatch = 
          normalizedExpected.includes(normalizedActual) || 
          normalizedActual.includes(normalizedExpected);
        
        // If NOT a match = Additional Shift
        if (!isMatch) {
          isAdditionalShift = true;
          console.log(`🔍 DETECTED ADDITIONAL SHIFT: ${record.date} - Expected: ${expectedShift}, Actual: ${shift}`);
          
          // Check if flag was missing before
          if (!record.isAdditionalShift) {
            console.log(`   ⚠️ FLAG WAS MISSING! Setting isAdditionalShift = true`);
          }
        } else if (record.isAdditionalShift) {
          // Was marked as additional but actually matches expected shift - clear flag
          console.log(`⚠️ ${record.date} was marked as additional but matches expected shift - clearing flag`);
          isAdditionalShift = false;
        }
      }
      
      return {
        ...record,
        shift, // ✅ Use attendance record's shift (source of truth!)
        scheduledStart,
        scheduledEnd,
        isAdditionalShift // ✅ SET isAdditionalShift flag based on detection
      } as AttendanceRecord;
    });
    
    // ✅ ENHANCE BOTH: Full month for DTR display, Period for payroll computation
    const enhancedFullMonthAttendance = enhanceAttendanceRecords(fullMonthAttendance);
    const enhancedPeriodAttendance = enhanceAttendanceRecords(periodAttendance);
    
    // ✅ UPDATE ATTENDANCE IN LOCALSTORAGE with corrected isAdditionalShift flags (use full month)
    const allAttendanceData = JSON.parse(localStorage.getItem('attendance') || '[]');
    let flagsUpdated = 0;
    let additionalShiftCount = 0;
    
    enhancedFullMonthAttendance.forEach(enhanced => {
      const index = allAttendanceData.findIndex((a: any) => a.id === enhanced.id);
      if (index !== -1) {
        const before = allAttendanceData[index].isAdditionalShift;
        const after = enhanced.isAdditionalShift;
        
        // Update the isAdditionalShift flag
        allAttendanceData[index] = {
          ...allAttendanceData[index],
          isAdditionalShift: enhanced.isAdditionalShift,
          scheduledStart: enhanced.scheduledStart,
          scheduledEnd: enhanced.scheduledEnd
        };
        
        if (before !== after) {
          flagsUpdated++;
          console.log(`   🔧 Fixed ${enhanced.date}: isAdditionalShift ${before} → ${after}`);
        }
        
        if (after === true) {
          additionalShiftCount++;
        }
      }
    });
    
    localStorage.setItem('attendance', JSON.stringify(allAttendanceData));
    
    if (flagsUpdated > 0) {
      console.log(`✅ FIXED ${flagsUpdated} attendance record(s) with incorrect isAdditionalShift flags`);
    }
    console.log(`📊 Total additional shifts in full month: ${additionalShiftCount}`);
    
    // ✅ SET DTR DISPLAY to RESPECT CUTOFF PERIOD FILTER
    // Use enhancedPeriodAttendance to show only records in the selected cutoff period
    setAttendanceRecords(enhancedPeriodAttendance);
    
    // ✅ Compute payroll using CUTOFF FILTERED attendance
    computePayroll(employee, enhancedPeriodAttendance, startDate, endDate);
  };

  // When DTR month/year/cutoff changes, reload DTR
  useEffect(() => {
    if (selectedEmployee) {
      loadDTRForMonth(selectedEmployee);
    }
  }, [dtrMonth, dtrYear, cutoffPeriod]);

  // ✅ INSTANT RE-COMPUTATION: Listen for storage changes (e.g., migration fixes)
  useEffect(() => {
    const handleStorageChange = () => {
      // Re-compute payroll when attendance data changes
      if (selectedEmployee) {
        console.log('🔄 Storage changed - re-computing payroll...');
        loadDTRForMonth(selectedEmployee);
      }
    };

    // Listen for both storage events and custom migration events
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('attendance-migrated', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('attendance-migrated', handleStorageChange);
    };
  }, [selectedEmployee, dtrMonth, dtrYear, cutoffPeriod]);

  // ✅ PERSONALIZED: Count working days based on EMPLOYEE'S ACTUAL REST DAY CONFIGURATION
  const countDTRWorkingDays = () => {
    if (!selectedEmployee) return 0;
    
    const firstDay = new Date(dtrYear, dtrMonth, 1);
    const lastDay = new Date(dtrYear, dtrMonth + 1, 0);
    
    // ✅ ADJUST DATE RANGE BASED ON CUTOFF PERIOD
    let rangeStart = new Date(firstDay);
    let rangeEnd = new Date(lastDay);
    
    if (cutoffPeriod === 'first-half') {
      // 1st - 15th
      rangeEnd = new Date(dtrYear, dtrMonth, 15);
    } else if (cutoffPeriod === 'second-half') {
      // 16th - End
      rangeStart = new Date(dtrYear, dtrMonth, 16);
    }
    // else full-month uses full range
    
    const startDate = formatDateLocal(rangeStart);
    const endDate = formatDateLocal(rangeEnd);
    const totalDaysInRange = Math.floor((rangeEnd.getTime() - rangeStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    // ✅ STEP 1: TRY TO GET ACTUAL SCHEDULE FROM STORAGE
    const schedules = getScheduleByDateRange(startDate, endDate);
    const employeeSchedules = schedules.filter(s => s.employeeId === selectedEmployee.id);
    
    // ✅ CRITICAL FIX: Only use schedule data if it's COMPLETE (covers most/all days of the range)
    const scheduleCompleteness = (employeeSchedules.length / totalDaysInRange) * 100;
    const isScheduleComplete = scheduleCompleteness >= 80; // At least 80% coverage
    
    if (employeeSchedules.length > 0 && isScheduleComplete) {
      // ✅ BEST CASE: ACTUAL COMPLETE SCHEDULE EXISTS
      const workingDays = employeeSchedules.filter(s => 
        s.shift.toLowerCase() !== 'off'
      ).length;
      
      const offDays = employeeSchedules.filter(s => s.shift.toLowerCase() === 'off').length;
      
      console.log(`✅ [${selectedEmployee.name}] Working Days (FROM COMPLETE SCHEDULE):`, workingDays);
      console.log(`📅 Cutoff Period:`, cutoffPeriod);
      console.log(`📅 Date Range:`, startDate, 'to', endDate);
      console.log(`📅 Total schedule entries:`, employeeSchedules.length);
      console.log(`🔴 Off days:`, offDays);
      console.log(`📊 Total days in range:`, totalDaysInRange);
      console.log(`📈 Schedule completeness:`, scheduleCompleteness.toFixed(1) + '%');
      
      return workingDays;
    } else {
      // ✅ STEP 2: INCOMPLETE/NO SCHEDULE DATA - USE EMPLOYEE'S REST DAY CONFIGURATION
      if (employeeSchedules.length > 0) {
        console.log(`⚠️ Schedule for ${selectedEmployee.name} is INCOMPLETE (${scheduleCompleteness.toFixed(1)}% coverage) - using Day Off Configuration instead`);
      } else {
        console.log(`⚠️ No schedule found for ${selectedEmployee.name} - using Day Off Configuration`);
      }
      
      // Get employee's configured rest days (e.g., ["Monday", "Tuesday", "Sunday"])
      const employeeRestDays = getEmployeeDayOffs(selectedEmployee.id);
      
      console.log(`📋 Rest Days Configuration for ${selectedEmployee.name}:`, employeeRestDays);
      
      // Calculate working days by counting calendar days that are NOT rest days
      let workingDays = 0;
      const current = new Date(rangeStart);
      
      while (current <= rangeEnd) {
        const dayOfWeek = current.getDay(); // 0=Sunday, 1=Monday, ..., 6=Saturday
        const dayName = getDayNameFromNumber(dayOfWeek); // "Sunday", "Monday", etc.
        
        // If this day is NOT in the employee's rest days list, it's a working day
        if (!employeeRestDays.includes(dayName)) {
          workingDays++;
        }
        
        current.setDate(current.getDate() + 1);
      }
      
      console.log(`✅ [${selectedEmployee.name}] Working Days (FROM REST DAY CONFIG):`, workingDays);
      console.log(`📅 Cutoff Period:`, cutoffPeriod);
      console.log(`📅 Date Range:`, startDate, 'to', endDate);
      console.log(`📅 Total days in range: ${totalDaysInRange}`);
      console.log(`🔴 Rest days: ${totalDaysInRange - workingDays} (${employeeRestDays.join(', ')})`);
      
      return workingDays;
    }
  };

  const dtrWorkingDays = countDTRWorkingDays();
  // ✅ FIX: Count UNIQUE dates, not total records (for double shift scenarios)
  const daysPresent = new Set(
    attendanceRecords
      .filter(r => r.timeIn !== null)
      .map(r => r.date)
  ).size;

  // Compute complete payroll breakdown
  const computePayroll = (employee: Employee, attendance: AttendanceRecord[], startDate: string, endDate: string) => {
    // ✅ LOAD GRACE PERIOD FROM SYSTEM SETTINGS (Admin-controlled)
    const systemSettingsRaw = localStorage.getItem('payroll_system_settings');
    let gracePeriodMinutes = 10; // Default fallback
    
    if (systemSettingsRaw) {
      try {
        const systemSettings = JSON.parse(systemSettingsRaw);
        gracePeriodMinutes = systemSettings.attendance?.gracePeriodMinutes || 10;
      } catch (e) {
        console.warn('⚠️ Failed to parse system settings, using default grace period: 10 minutes');
      }
    }
    
    // ✅ Create attendance config object for compatibility
    const attendanceConfig = {
      lateGracePeriodMinutes: gracePeriodMinutes,
      lateDeductionMethod: 'per-hour',
      lateFixedAmount: 50,
      absentDeductionMethod: 'per-day',
      undertimeEnabled: true,
      undertimeDeductionMethod: 'per-hour'
    };
    
    console.log(`📋 Grace Period: ${gracePeriodMinutes} minutes (from Admin System Settings)`);

    // ✅ CALCULATE BASIC PAY & DAILY RATE BASED ON CUTOFF PERIOD
    // Get cutoff period from localStorage to determine if semi-monthly or full-month
    const cutoffPeriod = localStorage.getItem('accounting_cutoff_period') || 'full-month';
    
    // ✅ EXTRACT YEAR AND MONTH FROM START DATE
    const startDateObj = new Date(startDate + 'T00:00:00');
    const payrollYear = startDateObj.getFullYear();
    const payrollMonth = startDateObj.getMonth() + 1; // 1-12
    
    let basicPayForPeriod = employee.salary; // Default: Full month salary
    let workingDaysInCutoff = 26; // Working days in the cutoff period (for reference only)
    
    // ✅ CALCULATE FULL MONTH WORKING DAYS (for daily/hourly/minute rate calculation)
    const workingDaysInFullMonth = calculateWorkingDaysInMonth(payrollYear, payrollMonth, employee.id);
    
    // ✅ CALCULATE DYNAMIC WORKING DAYS BASED ON EMPLOYEE'S SCHEDULE
    if (cutoffPeriod === 'full-month') {
      // Full month: Calculate working days for the entire month
      workingDaysInCutoff = calculateWorkingDaysInMonth(payrollYear, payrollMonth, employee.id);
      basicPayForPeriod = employee.salary;
    } else if (cutoffPeriod === 'first-half') {
      // ✅ First cutoff (1-15): Calculate based on actual working days
      workingDaysInCutoff = calculateWorkingDaysForCutoff(payrollYear, payrollMonth, '1st-cutoff', employee.id);
      const dailyRateForBasic = employee.salary / workingDaysInFullMonth;
      basicPayForPeriod = dailyRateForBasic * workingDaysInCutoff;
      
      // ✅ Add rounding adjustment to ensure both cutoffs total exactly to monthly salary
      const workingDaysSecondHalf = calculateWorkingDaysForCutoff(payrollYear, payrollMonth, '2nd-cutoff', employee.id);
      const firstHalfPay = dailyRateForBasic * workingDaysInCutoff;
      const secondHalfPay = dailyRateForBasic * workingDaysSecondHalf;
      const roundingDifference = employee.salary - (firstHalfPay + secondHalfPay);
      basicPayForPeriod += roundingDifference / 2;
    } else if (cutoffPeriod === 'second-half') {
      // ✅ Second cutoff (16-end): Calculate based on actual working days
      workingDaysInCutoff = calculateWorkingDaysForCutoff(payrollYear, payrollMonth, '2nd-cutoff', employee.id);
      const dailyRateForBasic = employee.salary / workingDaysInFullMonth;
      basicPayForPeriod = dailyRateForBasic * workingDaysInCutoff;
      
      // ✅ Add rounding adjustment to ensure both cutoffs total exactly to monthly salary
      const workingDaysFirstHalf = calculateWorkingDaysForCutoff(payrollYear, payrollMonth, '1st-cutoff', employee.id);
      const firstHalfPay = dailyRateForBasic * workingDaysFirstHalf;
      const secondHalfPay = dailyRateForBasic * workingDaysInCutoff;
      const roundingDifference = employee.salary - (firstHalfPay + secondHalfPay);
      basicPayForPeriod += roundingDifference / 2;
    }
    
    // ✅ USE CENTRALIZED PAYROLL CONFIG FOR CALCULATIONS
    const payrollConfig = getPayrollConfig();
    const rates = calculateRatesFromMonthlySalary(employee.salary);
    
    // ✅ DYNAMIC DAILY RATE CALCULATION - ALWAYS USE FULL MONTH WORKING DAYS
    // This ensures consistent deduction rates regardless of cutoff period
    const dailyRate = employee.salary / workingDaysInFullMonth;
    const hourlyRate = dailyRate / payrollConfig.standardWorkingHoursPerDay;
    const minuteRate = hourlyRate / 60;
    
    console.log('💰 PAY PERIOD CALCULATION (DYNAMIC):');
    console.log('   - Cutoff Period:', cutoffPeriod);
    console.log('   - Payroll Year-Month:', payrollYear, '-', payrollMonth);
    console.log('   - Monthly Salary: ₱' + employee.salary.toLocaleString());
    console.log('   - Basic Pay for Period: ₱' + basicPayForPeriod.toLocaleString());
    console.log('   - Working Days Explanation:', getWorkingDaysExplanation(payrollYear, payrollMonth, employee.id));
    console.log('   - Working Days in Cutoff Period:', workingDaysInCutoff);
    console.log('   - Working Days in FULL MONTH:', workingDaysInFullMonth, '(used for rate calculation)');
    console.log('   - FORMULA: ₱' + employee.salary.toLocaleString() + ' ÷ ' + workingDaysInFullMonth + ' days = ₱' + dailyRate.toFixed(2) + ' per day');
    console.log('   - Daily Rate: ₱' + dailyRate.toFixed(2));
    console.log('   - Hourly Rate: ₱' + hourlyRate.toFixed(2) + ' (Daily ÷ 8)');
    console.log('   - Minute Rate: ₱' + minuteRate.toFixed(3) + ' (Hourly ÷ 60)');
    
    // ✅ CHECK IF EMPLOYEE IS ON LEAVE - BASE ON ACTUAL SCHEDULE ONLY
    console.log('🔍 CHECKING LEAVE STATUS FROM SCHEDULE...');
    
    // Get employee's schedule for the payroll period
    const schedules = getScheduleByDateRange(startDate, endDate);
    const employeeSchedules = schedules.filter(s => s.employeeId === employee.id);
    
    console.log('📅 Employee Schedules:', employeeSchedules);
    
    // Check if any schedule entry has "Leave" in the shift
    const leaveSchedules = employeeSchedules.filter(s => 
      s.shift && (s.shift.toLowerCase().includes('leave') || s.shift === 'Leave')
    );
    
    console.log('🏖️ Leave Schedules Found:', leaveSchedules);
    
    const isOnLeave = leaveSchedules.length > 0;
    let currentLeave = null;
    let shouldSuspendDeductions = false;
    
    if (isOnLeave) {
      // Extract leave type from schedule shift name
      const firstLeaveSchedule = leaveSchedules[0];
      const leaveType = firstLeaveSchedule.shift; // e.g., "Leave - Maternity Leave", "Leave", etc.
      
      // Find the earliest and latest leave dates
      const leaveDates = leaveSchedules.map(s => s.date).sort();
      const leaveStartDate = leaveDates[0];
      const leaveEndDate = leaveDates[leaveDates.length - 1];
      
      currentLeave = {
        leaveType: leaveType,
        startDate: leaveStartDate,
        endDate: leaveEndDate,
        isPaid: true // Default to paid unless it's maternity/unpaid
      };
      
      // Check if deductions should be suspended (Maternity Leave only)
      shouldSuspendDeductions = leaveType.toLowerCase().includes('maternity');
      
      console.log('✅ LEAVE DETECTED:', {
        leaveType,
        startDate: leaveStartDate,
        endDate: leaveEndDate,
        shouldSuspendDeductions
      });
    } else {
      console.log('✅ NO LEAVE - Employee has regular schedule');
    }
    
    console.log('🏖️ Leave Status:', { 
      isOnLeave, 
      currentLeave, 
      shouldSuspendDeductions
    });

    // Count working days (exclude weekends and absences)
    const daysWorked = attendance.filter(a => a.status !== 'absent').length;
    
    // Calculate total hours
    let regularHours = 0;
    let overtimeHours = 0;
    let nightDiffHours = 0;
    let lateMinutes = 0;
    let undertimeHours = 0; // ✅ NEW: Track undertime hours
    
    // ✅ TRACK OT HOURS PER DATE FOR APPROVAL CHECK
    const overtimeByDate: { [date: string]: number } = {};
    
    attendance.forEach(record => {
      if (record.status !== 'absent') {
        // ✅ UNDERTIME CALCULATION: If worked less than standard hours
        const standardHours = 8; // Can be made configurable per shift type
        
        if (record.hoursWorked < standardHours) {
          // Employee worked less than expected - calculate undertime
          const undertimeForDay = standardHours - record.hoursWorked;
          undertimeHours += undertimeForDay;
          console.log(`⏰ Undertime detected on ${record.date}: Worked ${record.hoursWorked}hrs / Expected ${standardHours}hrs = ${undertimeForDay}hrs undertime`);
        }
        
        regularHours += Math.min(record.hoursWorked, 8);
        if (record.hoursWorked > 8) {
          const otHours = record.hoursWorked - 8;
          overtimeHours += otHours;
          overtimeByDate[record.date] = otHours; // Track OT per date
        }
        
        // Check for late (simplified)
        if (record.timeIn && record.scheduledStart && record.timeIn > record.scheduledStart) {
          const lateTime = new Date(`2000-01-01T${record.timeIn}`);
          const schedTime = new Date(`2000-01-01T${record.scheduledStart}`);
          const lateMinutesForDay = (lateTime.getTime() - schedTime.getTime()) / (1000 * 60);
          
          // ✅ APPLY GRACE PERIOD
          if (lateMinutesForDay > attendanceConfig.lateGracePeriodMinutes) {
            lateMinutes += (lateMinutesForDay - attendanceConfig.lateGracePeriodMinutes);
          }
        }

        // ✅ Night differential - STRICT DOLE COMPLIANCE (10 PM - 6 AM only)
        if (record.shift.toLowerCase().includes('night')) {
          // Calculate ONLY hours between 10 PM - 6 AM (max 8 hours per shift)
          const nightDiffHoursForShift = calculateStrictNightDiffHours(record.timeIn, record.timeOut);
          nightDiffHours += nightDiffHoursForShift;
        }
      }
    });

    // ✅ Calculate earnings - APPLY PROPER CUTOFF CALCULATION BASED ON ACTUAL WORKING DAYS
    let basicPay = employee.salary;
    
    // Apply cutoff calculation based on actual working days in the period
    if (cutoffPeriod === 'first-half' || cutoffPeriod === 'second-half') {
      // ✅ Semi-monthly: Calculate based on actual working days in cutoff period
      // Daily Rate = Monthly Salary / Total Working Days in Full Month
      // Basic Pay for Cutoff = Daily Rate × Working Days in Cutoff Period
      const dailyRateForBasic = employee.salary / workingDaysInFullMonth;
      basicPay = dailyRateForBasic * workingDaysInCutoff;
      
      console.log('💰 SEMI-MONTHLY CUTOFF (ACTUAL WORKING DAYS):');
      console.log('   - Monthly Salary: ₱' + employee.salary.toLocaleString());
      console.log('   - Full Month Working Days: ' + workingDaysInFullMonth);
      console.log('   - Daily Rate: ₱' + dailyRateForBasic.toFixed(2));
      console.log('   - Working Days in Cutoff: ' + workingDaysInCutoff);
      console.log('   - Basic Pay: ₱' + dailyRateForBasic.toFixed(2) + ' × ' + workingDaysInCutoff + ' = ₱' + basicPay.toFixed(2));
      
      // ✅ ROUNDING ADJUSTMENT: Ensure both cutoffs total exactly to monthly salary
      // This handles the rounding difference (e.g., ₱50,000 vs ₱49,999.92)
      const expectedTotalForBothCutoffs = employee.salary;
      const workingDaysFirstHalf = calculateWorkingDaysForCutoff(payrollYear, payrollMonth, '1st-cutoff', employee.id);
      const workingDaysSecondHalf = calculateWorkingDaysForCutoff(payrollYear, payrollMonth, '2nd-cutoff', employee.id);
      const firstHalfPay = dailyRateForBasic * workingDaysFirstHalf;
      const secondHalfPay = dailyRateForBasic * workingDaysSecondHalf;
      const totalBeforeAdjustment = firstHalfPay + secondHalfPay;
      const roundingDifference = expectedTotalForBothCutoffs - totalBeforeAdjustment;
      
      // Distribute rounding difference evenly between both cutoffs
      const adjustmentPerCutoff = roundingDifference / 2;
      basicPay += adjustmentPerCutoff;
      
      console.log('   - Rounding Adjustment: +₱' + adjustmentPerCutoff.toFixed(2) + ' (to match monthly salary exactly)');
      console.log('   - FINAL Basic Pay: ₱' + basicPay.toFixed(2));
    } else {
      // Full month
      basicPay = employee.salary;
      console.log('💰 FULL MONTH: Basic Pay = ₱' + basicPay.toLocaleString());
    }
    
    // ✅ FIRST: IDENTIFY ADDITIONAL SHIFTS (needed for overtime categorization)
    console.log('🔄 PRE-CALCULATING ADDITIONAL SHIFTS (for OT categorization):');
    
    const additionalShiftDates = new Set<string>();
    
    attendance.forEach(record => {
      if (!record.shift || !record.timeIn) return;
      
      // Get the EXPECTED shift from rotation
      const expectedRotation = calculateExpectedShift(record.date, employee.id, 0, 0);
      const expectedShift = `${expectedRotation.shift} Shift`;
      
      // Normalize shift names for comparison
      const normalizeShift = (shift: string): string => {
        return shift.toLowerCase()
          .replace(/\s+/g, '')
          .replace('shift', '')
          .replace(/[()]/g, '')
          .trim();
      };
      
      const normalizedExpected = normalizeShift(expectedShift);
      const normalizedActual = normalizeShift(record.shift);
      
      // Check if shifts match
      const isMatch = 
        normalizedExpected.includes(normalizedActual) || 
        normalizedActual.includes(normalizedExpected);
      
      // If NOT a match = Additional Shift
      if (!isMatch) {
        additionalShiftDates.add(record.date);
        console.log(`   - ${record.date}: Additional Shift (${record.shift})`);
      }
    });
    
    console.log(`   - Found ${additionalShiftDates.size} additional shift date(s)`);
    
    // ✅ NEW: OVERTIME APPROVAL LOGIC (HYBRID SYSTEM)
    console.log('⏰ OVERTIME APPROVAL CHECK:');
    
    // Get OT configuration for employee's department
    const otConfig = getOvertimeConfigForDepartment(employee.department);
    console.log('   - OT Config:', otConfig);
    console.log('   - Auto-approve threshold:', otConfig.autoApproveUnder, 'hours');
    
    // Get all approved OT requests for this employee in this period
    const allOTRequests = getAllOvertimeRequests();
    console.log(`🔍 CHECKING OT REQUESTS FOR PERIOD: ${startDate} to ${endDate}`);
    console.log('   - Total OT requests in system:', allOTRequests.length);
    console.log('   - Employee ID:', employee.id);
    
    // ✅ UPDATED: Only count overtime that is FULLY APPROVED by HR (status: 'approved' or 'paid')
    // Supervisor-approved (status: 'supervisor-approved') should NOT be paid yet
    const approvedOTRequests = allOTRequests.filter(req => 
      req.employeeId === employee.id &&
      (req.status === 'approved' || req.status === 'paid') && // ✅ Include PAID overtime
      new Date(req.date) >= new Date(startDate) &&
      new Date(req.date) <= new Date(endDate)
    );
    
    console.log('   - Approved/Paid OT requests in period:', approvedOTRequests.length);
    if (approvedOTRequests.length > 0) {
      console.log('   - OT Details:', approvedOTRequests.map(r => ({
        date: r.date,
        hours: r.hours,
        status: r.status,
        pay: r.estimatedPay
      })));
    }
    
    // ✅ Calculate OT pay based on ACTUAL REQUEST RATES (not flat rate)
    let approvedOTHours = 0;
    let overtimePay = 0; // Will be calculated per request with correct multiplier
    let additionalShiftOvertimePay = 0; // ✅ Track OT pay specifically from additional shifts
    
    approvedOTRequests.forEach(req => {
      approvedOTHours += req.hours;
      
      // ✅ Use the ESTIMATED PAY from the request (already has correct multiplier)
      overtimePay += req.estimatedPay;
      
      // ✅ CHECK IF THIS OT IS FROM AN ADDITIONAL SHIFT
      if (additionalShiftDates.has(req.date)) {
        additionalShiftOvertimePay += req.estimatedPay;
        console.log(`   💰 OT Payment Breakdown (ADDITIONAL SHIFT):`, {
          date: req.date,
          hours: req.hours,
          type: req.type || 'Regular OT',
          rate: req.rate + '×',
          estimatedPay: '₱' + req.estimatedPay.toFixed(2)
        });
      } else {
        console.log(`   💰 OT Payment Breakdown (Regular Shift):`, {
          date: req.date,
          hours: req.hours,
          type: req.type || 'Regular OT',
          rate: req.rate + '×',
          estimatedPay: '₱' + req.estimatedPay.toFixed(2)
        });
      }
    });
    
    // Calculate auto-approved hours (OT < threshold, no request filed)
    let autoApprovedOTHours = 0;
    let pendingOTHours = 0;
    let rejectedOTHours = 0;
    
    Object.entries(overtimeByDate).forEach(([date, otHours]) => {
      // Check if there's an approved request for this date
      const hasApprovedRequest = approvedOTRequests.some(req => 
        req.date === date
      );
      
      // ✅ CHECK IF THERE'S A REJECTED REQUEST FOR THIS DATE
      const hasRejectedRequest = allOTRequests.some(req =>
        req.employeeId === employee.id &&
        req.date === date &&
        req.status === 'rejected'
      );
      
      if (hasApprovedRequest) {
        // Already counted in approvedOTHours
        console.log(`   - ${date}: ${otHours}h OT - APPROVED (has request) ✅`);
      } else if (hasRejectedRequest) {
        // ✅ REJECTED - Don't count as pending or auto-approved
        rejectedOTHours += otHours;
        console.log(`   - ${date}: ${otHours}h OT - REJECTED by HR ❌ - NO PAY`);
      } else if (otHours < otConfig.autoApproveUnder) {
        // Auto-approve if under threshold - use regular OT rate
        const autoOTPay = otHours * hourlyRate * otConfig.regularOTRate;
        autoApprovedOTHours += otHours;
        overtimePay += autoOTPay;
        
        // ✅ CHECK IF THIS AUTO-APPROVED OT IS FROM AN ADDITIONAL SHIFT
        if (additionalShiftDates.has(date)) {
          additionalShiftOvertimePay += autoOTPay;
          console.log(`   - ${date}: ${otHours}h OT - AUTO-APPROVED (< ${otConfig.autoApproveUnder}h) ✅ - Pay: ₱${autoOTPay.toFixed(2)} [ADDITIONAL SHIFT]`);
        } else {
          console.log(`   - ${date}: ${otHours}h OT - AUTO-APPROVED (< ${otConfig.autoApproveUnder}h) ✅ - Pay: ₱${autoOTPay.toFixed(2)}`);
        }
      } else {
        // Needs approval but doesn't have it
        pendingOTHours += otHours;
        console.log(`   - ${date}: ${otHours}h OT - PENDING (>= ${otConfig.autoApproveUnder}h, no request) 🟡`);
      }
    });
    
    const totalApprovedOTHours = approvedOTHours + autoApprovedOTHours;
    
    console.log('   📊 OT SUMMARY:');
    console.log('      - Total OT Hours (from DTR):', overtimeHours.toFixed(2));
    console.log('      - Approved (with request):', approvedOTHours.toFixed(2));
    console.log('      - Auto-approved (< threshold):', autoApprovedOTHours.toFixed(2));
    console.log('      - Pending approval:', pendingOTHours.toFixed(2));
    console.log('      - Rejected (by HR):', rejectedOTHours.toFixed(2));
    console.log('      - PAID OT Hours:', totalApprovedOTHours.toFixed(2));
    console.log('      - TOTAL OT PAY: ₱' + overtimePay.toFixed(2));
    
    // ✅ CHECK IF ANY OT REQUESTS ARE MARKED AS "PAID"
    const hasPaidOT = approvedOTRequests.some(req => req.status === 'paid');
    
    // Determine overall OT status
    let overtimeStatus: 'auto-approved' | 'approved' | 'paid' | 'pending' | 'rejected' | 'none' = 'none';
    if (overtimeHours === 0) {
      overtimeStatus = 'none';
    } else if (rejectedOTHours > 0 && totalApprovedOTHours === 0 && pendingOTHours === 0) {
      // ✅ ALL OT IS REJECTED - NO PAY
      overtimeStatus = 'rejected';
    } else if (pendingOTHours > 0 && totalApprovedOTHours === 0) {
      overtimeStatus = 'pending';
    } else if (autoApprovedOTHours > 0 && approvedOTHours === 0) {
      overtimeStatus = 'auto-approved';
    } else if (hasPaidOT) {
      overtimeStatus = 'paid'; // ✅ Show "PAID" if any OT requests are marked as paid
    } else if (approvedOTHours > 0) {
      overtimeStatus = 'approved';
    }
    
    // ✅ CALCULATE HOLIDAY PAY using Philippine holidays system
    const periodStartDate = new Date(startDate);
    const periodEndDate = new Date(endDate);
    const holidayPayBreakdown = calculateHolidayPay(employee.id, dailyRate, periodStartDate, periodEndDate);
    const holidayPay = holidayPayBreakdown.totalHolidayPay;
    
    console.log('🇵🇭 HOLIDAY PAY CALCULATION:');
    console.log('   - Period:', startDate, 'to', endDate);
    console.log('   - Regular Holiday Premium: ₱' + holidayPayBreakdown.regularHolidayPremium.toFixed(2));
    console.log('   - Special Holiday Premium: ₱' + holidayPayBreakdown.specialHolidayPremium.toFixed(2));
    console.log('   - Special Holiday Deduction: ₱' + holidayPayBreakdown.specialHolidayDeduction.toFixed(2));
    console.log('   - Holidays Worked:', holidayPayBreakdown.holidaysWorked.length);
    console.log('   - Holidays Not Worked:', holidayPayBreakdown.holidaysNotWorked.length);
    console.log('   - TOTAL HOLIDAY PAY: ₱' + holidayPay.toFixed(2));
    
    // ✅ CALCULATE NIGHT DIFFERENTIAL - PHILIPPINE LABOR LAW COMPLIANT
    // Night Differential multiplier depends on the type of day:
    // - Regular Day: 10% (0.10×)
    // - Regular Holiday: 20% (0.20× - because ND is 10% of 200% rate)
    // - Special Holiday: 13% (0.13× - because ND is 10% of 130% rate)
    // ⚠️ EXCLUDE ADDITIONAL SHIFTS from this calculation (they have their own ND in Additional Shift Pay)
    
    console.log('🌙 NIGHT DIFFERENTIAL CALCULATION START (excluding additional shifts):');
    console.log('   - Total Night Diff Hours: ' + nightDiffHours.toFixed(2) + 'h');
    
    // Track night diff hours by day type
    let regularDayNDHours = 0;
    let regularHolidayNDHours = 0;
    let specialHolidayNDHours = 0;
    
    attendance.forEach((record) => {
      // ✅ SKIP ADDITIONAL SHIFTS - they're calculated separately
      if (additionalShiftDates.has(record.date)) {
        console.log(`   - ${record.date}: SKIPPED (Additional Shift - ND calculated separately)`);
        return;
      }
      
      if (record.shift.toLowerCase().includes('night') && record.timeIn && record.timeOut) {
        const ndHoursForShift = calculateStrictNightDiffHours(record.timeIn, record.timeOut);
        
        if (ndHoursForShift > 0) {
          // Check if this day is a holiday
          const holidayInfo = isHoliday(record.date);
          
          if (holidayInfo && holidayInfo.type === 'regular') {
            regularHolidayNDHours += ndHoursForShift;
            console.log(`   - ${record.date}: ${ndHoursForShift}h ND on REGULAR HOLIDAY (${holidayInfo.name})`);
          } else if (holidayInfo && (holidayInfo.type === 'special' || holidayInfo.type === 'islamic')) {
            specialHolidayNDHours += ndHoursForShift;
            console.log(`   - ${record.date}: ${ndHoursForShift}h ND on SPECIAL HOLIDAY (${holidayInfo.name})`);
          } else {
            regularDayNDHours += ndHoursForShift;
            console.log(`   - ${record.date}: ${ndHoursForShift}h ND on REGULAR DAY`);
          }
        }
      }
    });
    
    // Calculate Night Differential Pay with correct multipliers
    const regularDayNDPay = regularDayNDHours * hourlyRate * 0.10; // 10% for regular days
    const regularHolidayNDPay = regularHolidayNDHours * hourlyRate * 0.20; // 20% for regular holidays
    const specialHolidayNDPay = specialHolidayNDHours * hourlyRate * 0.13; // 13% for special holidays
    const nightDiffPay = regularDayNDPay + regularHolidayNDPay + specialHolidayNDPay;
    
    console.log('🌙 NIGHT DIFFERENTIAL BREAKDOWN (EXCLUDING ADDITIONAL SHIFTS):');
    console.log('   - Regular Day ND: ' + regularDayNDHours.toFixed(2) + 'h × ₱' + hourlyRate.toFixed(2) + ' × 0.10 = ₱' + regularDayNDPay.toFixed(2));
    console.log('   - Regular Holiday ND: ' + regularHolidayNDHours.toFixed(2) + 'h × ₱' + hourlyRate.toFixed(2) + ' × 0.20 = ₱' + regularHolidayNDPay.toFixed(2));
    console.log('   - Special Holiday ND: ' + specialHolidayNDHours.toFixed(2) + 'h × ₱' + hourlyRate.toFixed(2) + ' × 0.13 = ₱' + specialHolidayNDPay.toFixed(2));
    console.log('   - TOTAL NIGHT DIFF PAY (REGULAR SHIFTS ONLY): ₱' + nightDiffPay.toFixed(2));
    
    // ✅ CALCULATE REST DAY PAY
    // Regular Rest Day: Daily Rate × 1.30
    // Special Holiday on Rest Day: Daily Rate × 1.50 (Philippine Labor Law)
    // Regular Holiday on Rest Day: Daily Rate × 2.60 (Philippine Labor Law)
    // Check attendance records where employee worked on their SCHEDULED day off
    let restDayPay = 0;
    let restDaysWorked = 0;
    let restDayType: 'regular' | 'special_holiday' | 'regular_holiday' | null = null; // Track which type was used
    let restDayHasNightShift = false; // ✅ Track if rest day work included night shift
    
    console.log('💼 REST DAY PAY CALCULATION START:');
    console.log('   - Employee ID:', employee.id);
    console.log('   - Total attendance records:', attendance.length);
    console.log('   - Daily Rate: ₱' + dailyRate.toFixed(2));
    
    attendance.forEach((record) => {
      // ✅ FIX: Check employee's SCHEDULE to see if this was a scheduled day off
      const recordDate = new Date(record.date + 'T12:00:00');
      const dayOfWeek = recordDate.getDay();
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dayName = dayNames[dayOfWeek];
      
      // Check if employee was SCHEDULED OFF on this day
      const isScheduledRestDay = isEmployeeOffOnDay(employee.id, dayName);
      
      // ✅ CHECK IF THIS REST DAY IS ALSO A HOLIDAY (REGULAR or SPECIAL)
      const holidayInfo = isHoliday(record.date);
      const isRegularHolidayOnRestDay = isScheduledRestDay && holidayInfo && holidayInfo.type === 'regular';
      const isSpecialHolidayOnRestDay = isScheduledRestDay && holidayInfo && (holidayInfo.type === 'special' || holidayInfo.type === 'islamic');
      
      console.log(`   - Checking ${record.date} (${dayName}): Shift="${record.shift}", isScheduledRestDay=${isScheduledRestDay}, holiday=${holidayInfo?.name || 'none'} (${holidayInfo?.type || 'N/A'}), hoursWorked=${record.hoursWorked}`);
      
      // If SCHEDULED rest day but employee worked (has time in/out)
      if (isScheduledRestDay && record.timeIn && record.timeOut && record.hoursWorked > 0) {
        let restDayPayForDay = 0;
        
        // ✅ CHECK IF THIS WAS A NIGHT SHIFT
        if (record.shift.toLowerCase().includes('night')) {
          restDayHasNightShift = true;
          console.log(`   🌙 Night shift detected on rest day: ${record.date}`);
        }
        
        if (isRegularHolidayOnRestDay) {
          // ✅ REGULAR HOLIDAY ON REST DAY: 260% (2.60×) - Philippine Labor Code
          restDayPayForDay = dailyRate * 2.60;
          restDayType = 'regular_holiday'; // ✅ Track type
          console.log(`   ✅ REGULAR HOLIDAY ON REST DAY: ${record.date} (${holidayInfo?.name}) - Pay: ₱${restDayPayForDay.toFixed(2)} (Daily Rate × 2.60)`);
        } else if (isSpecialHolidayOnRestDay) {
          // ✅ SPECIAL HOLIDAY ON REST DAY: 150% (1.50×) - Philippine Labor Code
          restDayPayForDay = dailyRate * 1.50;
          restDayType = 'special_holiday'; // ✅ Track type
          console.log(`   ✅ SPECIAL HOLIDAY ON REST DAY: ${record.date} (${holidayInfo?.name}) - Pay: ₱${restDayPayForDay.toFixed(2)} (Daily Rate × 1.50)`);
        } else {
          // ✅ REGULAR REST DAY: 130% (1.30×)
          restDayPayForDay = dailyRate * 1.30;
          if (!restDayType) restDayType = 'regular'; // ✅ Track type (only if not already set)
          console.log(`   ✅ REST DAY WORKED: ${record.date} (${dayName}) - Pay: ₱${restDayPayForDay.toFixed(2)} (Daily Rate × 1.30)`);
        }
        
        restDayPay += restDayPayForDay;
        restDaysWorked++;
      }
    });
    
    console.log('💼 REST DAY PAY SUMMARY:');
    console.log('   - Rest Days Worked:', restDaysWorked);
    console.log('   - Daily Rate: ₱' + dailyRate.toFixed(2));
    console.log('   - Rest Day Rate (1.30×): ₱' + (dailyRate * 1.30).toFixed(2));
    console.log('   - TOTAL REST DAY PAY (before night diff multiplication): ₱' + restDayPay.toFixed(2));
    
    // ✅ APPLY NIGHT SHIFT DIFFERENTIAL MULTIPLIER TO REST DAY PAY
    // Night Differential for Rest Day = Base Rate × 1.10 (MULTIPLICATIVE, not additive!)
    // Example: Regular Holiday on Rest Day with Night Shift = 2.60 × 1.10 = 2.86
    let consolidatedNightDiffPay = nightDiffPay;
    let consolidatedHolidayPay = holidayPay;
    
    if (restDayPay > 0) {
      console.log('🔄 APPLYING NIGHT DIFFERENTIAL MULTIPLIER TO REST DAY PAY:');
      console.log('   - Base Rest Day Pay: ₱' + restDayPay.toFixed(2));
      console.log('   - Has Night Shift: ' + restDayHasNightShift);
      
      if (restDayHasNightShift) {
        // ✅ CORRECT: Apply 1.10 multiplier (10% night differential)
        const beforeNightDiff = restDayPay;
        restDayPay = restDayPay * 1.10;
        console.log('   - Applied Night Diff Multiplier: ×1.10');
        console.log('   - Rest Day Pay AFTER Night Diff: ₱' + restDayPay.toFixed(2));
        console.log('   - Night Diff Amount: ₱' + (restDayPay - beforeNightDiff).toFixed(2));
      }
      
      // Set separate night diff and holiday pay to zero (they're consolidated into rest day pay)
      consolidatedNightDiffPay = 0;
      consolidatedHolidayPay = 0;
      
      console.log('   - FINAL REST DAY PAY: ₱' + restDayPay.toFixed(2));
      console.log('   - Night Differential (separate): ₱0 (consolidated)');
      console.log('   - Holiday Pay (separate): ₱0 (consolidated)');
    }
    
    // ✅ STEP 1: CALCULATE ADDITIONAL SHIFT PAY FIRST (needed for late/undertime exclusion)
    console.log('\\n\\n🔄🔄🔄 ===== ADDITIONAL SHIFT PAY CALCULATION ===== 🔄🔄🔄');
    console.log('📌 This calculation uses FIXED TIME PARSING to handle AM/PM format correctly!');
    
    let additionalShiftPay = 0;
    let additionalShiftBasePay = 0;
    let additionalShiftHolidayPay = 0; // ✅ NEW: Holiday pay premium for additional shifts
    let additionalShiftNightDiff = 0;
    // additionalShiftOvertimePay is already declared earlier (before OT computation section)
    let additionalShiftLateDeductions = 0;
    let additionalShiftUndertimeDeductions = 0;
    let additionalShiftCount = 0;
    
    // Identify additional shifts (shifts that don't match expected rotation)
    const additionalShifts = attendance.filter(record => {
      if (!record.shift || !record.timeIn) return false;
      
      // Get the EXPECTED shift from rotation
      const expectedRotation = calculateExpectedShift(record.date, employee.id, 0, 0);
      const expectedShift = `${expectedRotation.shift} Shift`;
      
      // Normalize shift names for comparison
      const normalizeShift = (shift: string): string => {
        return shift.toLowerCase()
          .replace(/\s+/g, '')
          .replace('shift', '')
          .replace(/[()]/g, '')
          .trim();
      };
      
      const normalizedExpected = normalizeShift(expectedShift);
      const normalizedActual = normalizeShift(record.shift);
      
      // Check if shifts match
      const isMatch = 
        normalizedExpected.includes(normalizedActual) || 
        normalizedActual.includes(normalizedExpected);
      
      // If NOT a match = Additional Shift
      return !isMatch;
    });
    
    console.log(`   - Found ${additionalShifts.length} additional shift(s)`);
    console.log(`   - Additional Shift Dates (for OT tracking):`, Array.from(additionalShiftDates));
    
    if (additionalShifts.length > 0) {
      console.log(`\\n💰 HOURLY RATE INFO:`);
      console.log(`   - Employee Salary: ₱${employee.salary.toLocaleString()}`);
      console.log(`   - Working Days in Full Month: ${workingDaysInFullMonth}`);
      console.log(`   - Daily Rate: ₱${dailyRate.toFixed(2)}`);
      console.log(`   - Payroll Config Hours/Day: ${payrollConfig.standardWorkingHoursPerDay}`);
      console.log(`   - HOURLY RATE: ₱${hourlyRate.toFixed(2)} = Daily Rate ÷ ${payrollConfig.standardWorkingHoursPerDay}`);
      console.log(`   - MINUTE RATE: ₱${(hourlyRate/60).toFixed(4)} = Hourly Rate ÷ 60\\n`);
      
      additionalShifts.forEach(shift => {
        additionalShiftCount++;
        
        console.log(`\\n📋 ADDITIONAL SHIFT: ${shift.date}`);
        console.log(`   - Shift: ${shift.shift}`);
        console.log(`   - Hours Worked: ${shift.hoursWorked}h`);
        
        // Calculate base pay for additional shift (hours worked × hourly rate)
        const shiftBasePay = shift.hoursWorked * hourlyRate;
        additionalShiftBasePay += shiftBasePay;
        console.log(`   - Base Pay: ${shift.hoursWorked}h × ₱${hourlyRate.toFixed(2)}/h = ₱${shiftBasePay.toFixed(2)}`);
        
        // ✅ CHECK IF ADDITIONAL SHIFT FALLS ON A HOLIDAY
        const holidayInfo = isHoliday(shift.date);
        if (holidayInfo) {
          console.log(`   - 🎄 HOLIDAY DETECTED: ${holidayInfo.name} (${holidayInfo.type})`);
          
          // Calculate hours worked (exclude OT, max 8 hours for regular shift)
          const overtimeHours = shift.overtimeHours || 0;
          const regularHoursWorked = Math.min(shift.hoursWorked - overtimeHours, 8);
          const basePayForHours = hourlyRate * regularHoursWorked;
          
          let holidayPremium = 0;
          if (holidayInfo.type === 'regular') {
            // Regular Holiday: 200% total (100% already in base pay + 100% premium)
            holidayPremium = basePayForHours * 1.0; // +100% premium
            console.log(`   - Holiday Premium (Regular): ₱${basePayForHours.toFixed(2)} × 100% = ₱${holidayPremium.toFixed(2)}`);
          } else {
            // Special Holiday: 130% total (100% already in base pay + 30% premium)
            holidayPremium = basePayForHours * 0.30; // +30% premium
            console.log(`   - Holiday Premium (Special): ₱${basePayForHours.toFixed(2)} × 30% = ₱${holidayPremium.toFixed(2)}`);
          }
          
          additionalShiftHolidayPay += holidayPremium;
        }
        
        // Calculate night differential for additional shift (if night shift)
        // ✅ Night Differential = 10% of hourly rate for hours between 10PM-6AM
        if (shift.shift.toLowerCase().includes('night')) {
          const nightDiffHours = calculateStrictNightDiffHours(shift.timeIn, shift.timeOut);
          const nightDiffPay = nightDiffHours * hourlyRate * 0.10;
          additionalShiftNightDiff += nightDiffPay;
          
          console.log(`   - ${shift.date} (Night): Base ₱${shiftBasePay.toFixed(2)} + ND ₱${nightDiffPay.toFixed(2)}`);
        } else {
          console.log(`   - ${shift.date} (Day): Base ₱${shiftBasePay.toFixed(2)}`);
        }
        
        // ✅ CALCULATE LATE AND UNDERTIME FOR THIS ADDITIONAL SHIFT
        if (shift.scheduledStart && shift.timeIn) {
          console.log(`\\n   🕒 LATE CALCULATION FOR ${shift.date}:`);
          console.log(`      RAW scheduledStart: "${shift.scheduledStart}"`);
          console.log(`      RAW timeIn: "${shift.timeIn}"`);
          
          // ✅ PARSE TIMES CORRECTLY (handle 12/24 hour format)
          const parseTimeToMinutes = (timeStr: string): number => {
            const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
            if (!match) return 0;
            
            let hours = parseInt(match[1]);
            const minutes = parseInt(match[2]);
            const period = match[3]?.toUpperCase();
            
            if (period === 'PM' && hours !== 12) hours += 12;
            if (period === 'AM' && hours === 12) hours = 0;
            
            return hours * 60 + minutes;
          };
          
          const schedMinutes = parseTimeToMinutes(shift.scheduledStart);
          const actualMinutes = parseTimeToMinutes(shift.timeIn);
          
          let lateMinutes = actualMinutes - schedMinutes;
          
          // Handle overnight shifts (Night Shift: 22:00-06:00)
          if (lateMinutes < -720) { // More than 12 hours difference = crossed midnight
            lateMinutes += 1440; // Add 24 hours
          }
          
          // Apply grace period
          if (lateMinutes > attendanceConfig.lateGracePeriodMinutes) {
            const latePenaltyMinutes = lateMinutes - attendanceConfig.lateGracePeriodMinutes;
            const lateDeduction = (latePenaltyMinutes / 60) * hourlyRate;
            additionalShiftLateDeductions += lateDeduction;
            
            console.log(`   - ${shift.date}: Late ${lateMinutes.toFixed(0)}m (grace ${attendanceConfig.lateGracePeriodMinutes}m) → penalty ${latePenaltyMinutes.toFixed(0)}m = -₱${lateDeduction.toFixed(2)}`);
            console.log(`      • Scheduled: ${shift.scheduledStart} (${schedMinutes} mins), Actual: ${shift.timeIn} (${actualMinutes} mins)`);
            console.log(`      • Hourly Rate: ₱${hourlyRate.toFixed(2)}, Minute Rate: ₱${(hourlyRate/60).toFixed(3)}`);
          }
        }
        
        // Calculate undertime
        if (shift.scheduledEnd && shift.timeOut && attendanceConfig.undertimeEnabled) {
          // ✅ PARSE TIMES CORRECTLY (handle 12/24 hour format)
          const parseTimeToMinutes = (timeStr: string): number => {
            const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
            if (!match) return 0;
            
            let hours = parseInt(match[1]);
            const minutes = parseInt(match[2]);
            const period = match[3]?.toUpperCase();
            
            if (period === 'PM' && hours !== 12) hours += 12;
            if (period === 'AM' && hours === 12) hours = 0;
            
            return hours * 60 + minutes;
          };
          
          const schedEndMinutes = parseTimeToMinutes(shift.scheduledEnd);
          const actualEndMinutes = parseTimeToMinutes(shift.timeOut);
          
          let undertimeMinutes = schedEndMinutes - actualEndMinutes;
          
          // Handle overnight shifts (Night Shift ends at 06:00 next day)
          if (undertimeMinutes < -720) { // More than 12 hours difference = crossed midnight
            undertimeMinutes += 1440; // Add 24 hours
          }
          
          if (undertimeMinutes > 0) {
            const undertimeDeduction = (undertimeMinutes / 60) * hourlyRate;
            additionalShiftUndertimeDeductions += undertimeDeduction;
            
            console.log(`   - ${shift.date}: Undertime ${undertimeMinutes.toFixed(0)}m = -₱${undertimeDeduction.toFixed(2)}`);
            console.log(`      • Scheduled End: ${shift.scheduledEnd} (${schedEndMinutes} mins), Actual End: ${shift.timeOut} (${actualEndMinutes} mins)`);
            console.log(`      • Hourly Rate: ₱${hourlyRate.toFixed(2)}, Minute Rate: ₱${(hourlyRate/60).toFixed(3)}`);
          }
        }
      });
      
      // ✅ Total Additional Shift Pay = Base + Holiday Premium + Night Diff + Overtime - Late - Undertime
      additionalShiftPay = additionalShiftBasePay + additionalShiftHolidayPay + additionalShiftNightDiff + additionalShiftOvertimePay - additionalShiftLateDeductions - additionalShiftUndertimeDeductions;
      
      console.log(`\\n📊 ADDITIONAL SHIFT PAY SUMMARY:`);
      console.log(`   - Base Pay: ₱${additionalShiftBasePay.toFixed(2)}`);
      console.log(`   - Holiday Pay Premium: ₱${additionalShiftHolidayPay.toFixed(2)}`);
      console.log(`   - Night Differential: ₱${additionalShiftNightDiff.toFixed(2)}`);
      console.log(`   - Overtime Pay: ₱${additionalShiftOvertimePay.toFixed(2)}`); // ✅ NEW
      console.log(`   - Late Deductions: -₱${additionalShiftLateDeductions.toFixed(2)}`);
      console.log(`   - Undertime Deductions: -₱${additionalShiftUndertimeDeductions.toFixed(2)}`);
      console.log(`   - TOTAL ADDITIONAL SHIFT PAY: ₱${additionalShiftPay.toFixed(2)}`);
    } else {
      console.log('   - No additional shifts found');
    }
    
    // ✅ STEP 2: CALCULATE LATE AND UNDERTIME DEDUCTIONS USING CENTRALIZED FUNCTION
    // Use DYNAMIC hourly rate (based on actual working days in period)
    console.log('💰 LATE/UNDERTIME RATE CALCULATION:');
    console.log('   - Monthly Salary: ₱' + employee.salary.toLocaleString());
    console.log('   - Working Days in Cutoff:', workingDaysInCutoff);
    console.log('   - Working Days in FULL MONTH:', workingDaysInFullMonth, '(used for rates)');
    console.log('   - DYNAMIC Daily Rate: ₱' + dailyRate.toFixed(2) + ' (Monthly Salary ÷ Full Month Working Days)');
    console.log('   - DYNAMIC Hourly Rate: ₱' + hourlyRate.toFixed(2) + ' (Daily ÷ 8)');
    console.log('   - DYNAMIC Minute Rate: ₱' + (hourlyRate / 60).toFixed(3) + ' (Hourly ÷ 60)');
    
    // ✅ Calculate late/undertime for REGULAR SHIFTS ONLY (excluding additional shifts)
    const lateUndertimeResult = calculateLateAndUndertimeDeductions(
      employee.id,
      startDate,
      endDate,
      hourlyRate,  // ✅ Use DYNAMIC hourly rate based on actual working days
      true  // ✅ EXCLUDE additional shifts from calculation
    );
    
    const lateDeductions = lateUndertimeResult.lateDeductions;
    const undertimeDeductions = lateUndertimeResult.undertimeDeductions;
    
    console.log('⏰ LATE/UNDERTIME DEDUCTIONS:');
    console.log('   - Regular Shift Late: ₱' + lateDeductions.toFixed(2));
    console.log('   - Regular Shift Undertime: ₱' + undertimeDeductions.toFixed(2));
    console.log('   - Additional Shift Late: ₱' + additionalShiftLateDeductions.toFixed(2));
    console.log('   - Additional Shift Undertime: ₱' + additionalShiftUndertimeDeductions.toFixed(2));
    
    // ✅ SIMPLIFIED: COUNT ACTUAL ABSENT RECORDS
    let absentDeductions = 0;
    
    console.log('📅 ABSENT DEDUCTION CALCULATION:');
    
    // Count records with status = 'absent'
    const absentRecords = attendance.filter(r => r.status === 'absent');
    const absentDays = absentRecords.length;
    
    console.log('   - Total records:', attendance.length);
    console.log('   - Absent records:', absentDays);
    
    if (absentDays > 0) {
      absentRecords.forEach(r => console.log(`     • ${r.date} - ABSENT`));
      
      if (attendanceConfig.absentDeductionMethod === 'per-day') {
        absentDeductions = absentDays * dailyRate;
      } else if (attendanceConfig.absentDeductionMethod === 'adjust-basic') {
        absentDeductions = absentDays * dailyRate;
      }
      
      console.log('   - Daily Rate: ₱' + dailyRate.toFixed(2));
      console.log('   - Absent Deductions: ₱' + absentDeductions.toFixed(2));
    } else {
      console.log('   - No absences ✅');
    }
    
    const leaveDeductions = 0; // Paid leaves don't have deductions
    
    // ✅ CALCULATE LEAVE PAY (for approved paid leaves)
    // ⚠️ EXCLUDES MATERNITY LEAVE - Benefit paid by SSS, not company
    console.log('🏖️ LEAVE PAY CALCULATION:');
    
    const allLeaveRequests = getAllLeaveRequests();
    const employeeLeaves = allLeaveRequests.filter(leave => 
      leave.employeeId === employee.id &&
      leave.status === 'approved' &&
      leave.type !== 'Unpaid Leave' &&
      !leave.type.toLowerCase().includes('maternity') // ⚠️ EXCLUDE MATERNITY LEAVE
    );
    
    let leavePay = 0;
    let totalLeaveDays = 0;
    
    for (const leave of employeeLeaves) {
      const leaveStart = new Date(leave.startDate);
      const leaveEnd = new Date(leave.endDate);
      const periodStart = new Date(startDate);
      const periodEnd = new Date(endDate);
      
      // Calculate overlap between leave period and payroll period
      const overlapStart = leaveStart > periodStart ? leaveStart : periodStart;
      const overlapEnd = leaveEnd < periodEnd ? leaveEnd : periodEnd;
      
      if (overlapStart <= overlapEnd) {
        const days = Math.floor((overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        totalLeaveDays += days;
        console.log(`   - ${leave.type}: ${leave.startDate} to ${leave.endDate} (${days} days in period)`);
      }
    }
    
    leavePay = totalLeaveDays * dailyRate;
    console.log(`   - Total Leave Days: ${totalLeaveDays}`);
    console.log(`   - Daily Rate: ₱${dailyRate.toFixed(2)}`);
    console.log(`   - Leave Pay: ₱${leavePay.toFixed(2)}`);
    
    // ✅ CORRECT: Gross Pay = Basic + All Earnings (including additional shift pay)
    // Use consolidated values (night diff and holiday pay are included in rest day pay if rest day pay > 0)
    const grossPay = basicPay + overtimePay + consolidatedNightDiffPay + consolidatedHolidayPay + restDayPay + leavePay + additionalShiftPay;
    
    // ✅ CHECK IF EMPLOYEE HAS ATTENDANCE DURING PERIOD
    // ✅ FIX: Count ALL records (scheduled or actual), not just those with timeIn
    const hasAttendance = attendance.length > 0;
    
    console.log('💰 GOVERNMENT DEDUCTIONS CALCULATION:');
    console.log('   - Has Attendance/Schedule Records:', hasAttendance);
    console.log('   - Total DTR Records:', attendance.length);
    console.log('   - Payroll Period:', startDate, 'to', endDate);
    
    let govDeductions;
    let baseDeductions = {
      sss: 0,
      philhealth: 0,
      pagibig: 0,
      tax: 0
    };
    
    if (!hasAttendance) {
      // ❌ NO ATTENDANCE = ZERO DEDUCTIONS
      console.log('   - Result: ₱0 (No attendance yet)');
      govDeductions = {
        sss: { employeeShare: 0, employerShare: 0, totalContribution: 0 },
        philhealth: { employeeShare: 0, employerShare: 0, totalContribution: 0 },
        pagibig: { employeeContribution: 0, employerContribution: 0, totalContribution: 0 },
        withholdingTax: 0,
        totalEmployeeDeductions: 0
      };
    } else {
      // ✅ 2-STEP DEDUCTION CALCULATION:
      // Step 1: Apply cutoff period factor (full-month = 1.0, kinsenas = 0.5)
      // Step 2: Prorate based on actual days worked vs expected working days in period
      // Formula: (Monthly Deduction × Cutoff Factor) × (Actual Days / Expected Days)
      
      const monthlyDeductions = calculateAllGovernmentDeductions(employee.salary);
      
      // ✅ STEP 1: Apply cutoff period factor FIRST
      let cutoffFactor = 1.0; // Default: full month
      if (cutoffPeriod === 'first-half' || cutoffPeriod === 'second-half') {
        cutoffFactor = 0.5; // Kinsenas = divide by 2
      }
      
      // Base deductions for this cutoff period
      baseDeductions = {
        sss: monthlyDeductions.sss.employeeShare * cutoffFactor,
        philhealth: monthlyDeductions.philhealth.employeeShare * cutoffFactor,
        pagibig: monthlyDeductions.pagibig.employeeContribution * cutoffFactor,
        tax: monthlyDeductions.tax * cutoffFactor
      };
      
      // ✅ THEN: Calculate expected working days based on employee's rest day configuration
      const employeeRestDays = getEmployeeDayOffs(employee.id);
      const periodStart = new Date(startDate);
      const periodEnd = new Date(endDate);
      let expectedWorkingDays = 0;
      const current = new Date(periodStart);
      
      while (current <= periodEnd) {
        const dayOfWeek = current.getDay();
        const dayName = getDayNameFromNumber(dayOfWeek);
        if (!employeeRestDays.includes(dayName)) {
          expectedWorkingDays++;
        }
        current.setDate(current.getDate() + 1);
      }
      
      const actualDaysWorked = attendance.length;
      const prorationFactor = actualDaysWorked / expectedWorkingDays; // ✅ FIXED!
      
      console.log('   - Cutoff Period:', cutoffPeriod);
      console.log('   - Cutoff Factor:', cutoffFactor, `(${cutoffFactor === 0.5 ? 'Kinsenas' : 'Full Month'})`);
      console.log('   - Employee Rest Days:', employeeRestDays);
      console.log('   - Expected Working Days in Period:', expectedWorkingDays);
      console.log('   - Actual DTR Records:', actualDaysWorked);
      console.log('   - Proration:', `${actualDaysWorked}/${expectedWorkingDays} = ${(prorationFactor * 100).toFixed(2)}%`);
      console.log('   - Base SSS (after cutoff):', '₱' + baseDeductions.sss.toFixed(2));
      console.log('   - Base PhilHealth (after cutoff):', '₱' + baseDeductions.philhealth.toFixed(2));
      console.log('   - Base Pag-IBIG (after cutoff):', '₱' + baseDeductions.pagibig.toFixed(2));
      console.log('   - Base Tax (after cutoff):', '₱' + baseDeductions.tax.toFixed(2));
      
      govDeductions = {
        sss: { 
          employeeShare: baseDeductions.sss * prorationFactor,
          employerShare: (monthlyDeductions.sss.employerShare * cutoffFactor) * prorationFactor,
          totalContribution: ((baseDeductions.sss + monthlyDeductions.sss.employerShare * cutoffFactor) * prorationFactor)
        },
        philhealth: { 
          employeeShare: baseDeductions.philhealth * prorationFactor,
          employerShare: (monthlyDeductions.philhealth.employerShare * cutoffFactor) * prorationFactor,
          totalContribution: ((baseDeductions.philhealth + monthlyDeductions.philhealth.employerShare * cutoffFactor) * prorationFactor)
        },
        pagibig: { 
          employeeContribution: baseDeductions.pagibig * prorationFactor,
          employerContribution: (monthlyDeductions.pagibig.employerContribution * cutoffFactor) * prorationFactor,
          totalContribution: ((baseDeductions.pagibig + monthlyDeductions.pagibig.employerContribution * cutoffFactor) * prorationFactor)
        },
        withholdingTax: baseDeductions.tax * prorationFactor,
        totalEmployeeDeductions: (baseDeductions.sss + baseDeductions.philhealth + baseDeductions.pagibig + baseDeductions.tax) * prorationFactor
      };
      
      console.log('   - Prorated Deductions (' + actualDaysWorked + ' days):');
      console.log('     * SSS: ₱' + govDeductions.sss.employeeShare.toFixed(2));
      console.log('     * PhilHealth: ₱' + govDeductions.philhealth.employeeShare.toFixed(2));
      console.log('     * Pag-IBIG: ₱' + govDeductions.pagibig.employeeContribution.toFixed(2));
      console.log('     * Withholding Tax: ₱' + govDeductions.withholdingTax.toFixed(2));
      console.log('     * TOTAL: ₱' + govDeductions.totalEmployeeDeductions.toFixed(2));
      
      // ✅ APPLY DEDUCTION SUSPENSION FOR EMPLOYEES ON LEAVE
      if (shouldSuspendDeductions) {
        console.log('   - ⚠️ SUSPENSION OVERRIDE: Employee on leave -', currentLeave?.leaveType || 'Unknown');
        govDeductions = {
          sss: { employeeShare: 0, employerShare: 0, totalContribution: 0 },
          philhealth: { employeeShare: 0, employerShare: 0, totalContribution: 0 },
          pagibig: { employeeContribution: 0, employerContribution: 0, totalContribution: 0 },
          withholdingTax: 0,
          totalEmployeeDeductions: 0
        };
      }
    }
    
    // ✅ CALCULATE LOAN DEDUCTIONS (pass cutoff period start/end dates)
    const loanDeductions = calculateLoanDeductions(employee.id, startDate, endDate);
    
    // ===================================================================
    // ✅ DEFERRED DEDUCTIONS LOGIC - PREVENT NEGATIVE PAYROLL
    // ===================================================================
    
    // Calculate total government deductions (before deferral)
    const totalGovDeductions = govDeductions.totalEmployeeDeductions + loanDeductions;
    
    // Calculate total attendance-based deductions (already reflected in gross pay, not deferrable)
    const totalAttendanceDeductions = lateDeductions + undertimeDeductions + absentDeductions;
    
    // Check if net pay would be negative
    const wouldBeNetPay = grossPay - (totalGovDeductions + totalAttendanceDeductions);
    
    let appliedDeductions = {
      sss: govDeductions.sss.employeeShare,
      philhealth: govDeductions.philhealth.employeeShare,
      pagibig: govDeductions.pagibig.employeeContribution,
      withholdingTax: govDeductions.withholdingTax,
      loan: loanDeductions,
      total: totalGovDeductions
    };
    
    let deferredDeductions = {
      sss: 0,
      philhealth: 0,
      pagibig: 0,
      withholdingTax: 0,
      loan: 0,
      total: 0
    };
    
    let hasDeferred = false;
    let finalNetPay = wouldBeNetPay;
    let finalTotalDeductions = totalGovDeductions + totalAttendanceDeductions;
    
    console.log('\n🔍 ===== DEDUCTION DEFERRAL CHECK =====');
    console.log(`Employee: ${employee.name} (${employee.id})`);
    console.log(`Gross Pay: ₱${grossPay.toFixed(2)}`);
    console.log(`Government Deductions: ₱${totalGovDeductions.toFixed(2)}`);
    console.log(`Attendance Deductions: ₱${totalAttendanceDeductions.toFixed(2)}`);
    console.log(`Would-be Net Pay: ₱${wouldBeNetPay.toFixed(2)}`);
    
    if (wouldBeNetPay < 0) {
      console.log('\n⚠️ INSUFFICIENT GROSS PAY!');
      console.log('🔄 DEFERRING ALL DEDUCTIONS...');
      
      hasDeferred = true;
      
      // ✅ IMPORTANT: Defer BASE deductions (after cutoff, BEFORE proration)
      // This matches batchPayrollComputation behavior where full semi-monthly amounts are deferred
      deferredDeductions = {
        sss: baseDeductions.sss,
        philhealth: baseDeductions.philhealth,
        pagibig: baseDeductions.pagibig,
        withholdingTax: baseDeductions.tax,
        loan: loanDeductions,
        total: baseDeductions.sss + baseDeductions.philhealth + baseDeductions.pagibig + baseDeductions.tax + loanDeductions
      };
      
      // No deductions applied
      appliedDeductions = {
        sss: 0,
        philhealth: 0,
        pagibig: 0,
        withholdingTax: 0,
        loan: 0,
        total: 0
      };
      
      // ✅ CORRECT: Net pay = Gross Pay - ONLY Attendance Deductions (Late + Undertime + Absent)
      // Deferred deductions are NOT subtracted, they're carried over to next period
      finalNetPay = grossPay - totalAttendanceDeductions;
      finalTotalDeductions = totalAttendanceDeductions; // Only attendance deductions
      
      console.log('\n📊 DEFERRAL RESULT:');
      console.log(`  ⚠️ Deferred SSS: ₱${deferredDeductions.sss.toFixed(2)}`);
      console.log(`  ⚠️ Deferred PhilHealth: ₱${deferredDeductions.philhealth.toFixed(2)}`);
      console.log(`  ⚠️ Deferred Pag-IBIG: ₱${deferredDeductions.pagibig.toFixed(2)}`);
      console.log(`  ⚠️ Deferred Tax: ₱${deferredDeductions.withholdingTax.toFixed(2)}`);
      console.log(`  ⚠️ Deferred Loan: ₱${deferredDeductions.loan.toFixed(2)}`);
      console.log(`  ⚠️ TOTAL DEFERRED: ₱${deferredDeductions.total.toFixed(2)}`);
      console.log(`\n  ✅ Applied Deductions: ₱${appliedDeductions.total.toFixed(2)}`);
      console.log(`  ✅ Final Net Pay: ₱${finalNetPay.toFixed(2)}`);
      
      // Save deferred deduction to storage
      // Format period label (e.g., "December 16-31, 2025")
      const periodLabel = (() => {
        const start = new Date(startDate);
        const end = new Date(endDate);
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                           'July', 'August', 'September', 'October', 'November', 'December'];
        return `${monthNames[start.getMonth()]} ${start.getDate()}-${end.getDate()}, ${start.getFullYear()}`;
      })();
      
      saveDeferredDeduction(
        employee.id,
        periodLabel,
        {
          sss: deferredDeductions.sss,
          philhealth: deferredDeductions.philhealth,
          pagibig: deferredDeductions.pagibig,
          withholdingTax: deferredDeductions.withholdingTax,
          loan: deferredDeductions.loan
        }
      );
      
    } else {
      console.log('✅ SUFFICIENT GROSS PAY - All deductions applied normally');
    }
    console.log('=====================================\n');
    
    // ✅ CHECK FOR DEFERRED BALANCE FROM PREVIOUS PERIOD (1st-15th → 16th-End)
    const currentPeriodLabel = (() => {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                         'July', 'August', 'September', 'October', 'November', 'December'];
      return `${monthNames[start.getMonth()]} ${start.getDate()}-${end.getDate()}, ${start.getFullYear()}`;
    })();
    
    const deferredFromPrevious = getDeferredBalanceFromPreviousCutoff(employee.id, currentPeriodLabel);
    
    if (deferredFromPrevious > 0) {
      console.log('\\n📋 DEFERRED BALANCE FROM PREVIOUS PERIOD:');
      console.log(`   - Amount: ₱${deferredFromPrevious.toFixed(2)}`);
      console.log(`   - Deducting from Net Pay (SEPARATE from Applied Deductions)...`);
      
      // ✅ Deduct deferred balance from net pay ONLY (do NOT add to totalDeductions)
      // This keeps "Applied Deductions" and "Deferred from Previous Period" separate in the UI
      finalNetPay -= deferredFromPrevious;
      // ❌ DON'T DO THIS: finalTotalDeductions += deferredFromPrevious;
      
      console.log(`   - Net Pay after Deferred: ₱${finalNetPay.toFixed(2)}`);
      console.log(`   - Applied Deductions (unchanged): ₱${finalTotalDeductions.toFixed(2)}`);
    }
    
    // ✅ Round all amounts to 2 decimals
    const totalDeductions = Math.round(finalTotalDeductions * 100) / 100;
    
    // ✅ Round Net Pay to WHOLE NUMBER (no decimals)
    const netPay = Math.round(finalNetPay);
    
    console.log('💰 TOTAL DEDUCTIONS BREAKDOWN:');
    console.log('   - Government Deductions (Applied): ₱' + appliedDeductions.total.toFixed(2));
    console.log('   - Government Deductions (Deferred): ₱' + deferredDeductions.total.toFixed(2));
    console.log('   - Late Deductions: ₱' + lateDeductions.toFixed(2));
    console.log('   - Undertime Deductions: ₱' + undertimeDeductions.toFixed(2));
    console.log('   - Absent Deductions: ₱' + absentDeductions.toFixed(2));
    console.log('   - TOTAL APPLIED DEDUCTIONS: ₱' + totalDeductions.toFixed(2));
    console.log('   - Gross Pay: ₱' + grossPay.toFixed(2));
    console.log('   - NET PAY: ₱' + netPay.toFixed(2));
    
    console.log('\n💵 EARNINGS SUMMARY (BEFORE SETTING STATE):');
    console.log('   - Basic Pay: ₱' + basicPay.toFixed(2));
    console.log('   - Overtime Pay: ₱' + overtimePay.toFixed(2));
    console.log('   - Night Diff Pay (REGULAR SHIFTS ONLY): ₱' + consolidatedNightDiffPay.toFixed(2) + (restDayPay > 0 ? ' (consolidated into Rest Day Pay)' : ''));
    console.log('   - Holiday Pay (separate): ₱' + consolidatedHolidayPay.toFixed(2) + (restDayPay > 0 ? ' (consolidated into Rest Day Pay)' : ''));
    console.log('   - Leave Pay: ₱' + leavePay.toFixed(2) + ' (' + totalLeaveDays + ' days)');
    console.log('   - Additional Shift Pay: ₱' + additionalShiftPay.toFixed(2) + ' (' + additionalShiftCount + ' shift(s) - includes own ND, late, undertime)');
    console.log('   - Rest Day Pay: ₱' + restDayPay.toFixed(2) + (restDayPay > 0 ? ' (includes night diff & holiday premiums)' : '') + ' ← CHECK THIS VALUE');
    console.log('   - Gross Pay: ₱' + grossPay.toFixed(2));

    // ✅ ROUND ALL AMOUNTS TO EXACTLY 2 DECIMALS (except Net Pay which is whole number)
    const round2 = (num: number) => Math.round(num * 100) / 100;
    
    setPayrollComputation({
      basicPay: round2(basicPay),
      daysWorked,
      regularHours: round2(regularHours),
      overtimeHours: round2(overtimeHours),
      overtimePay: round2(overtimePay),
      holidayPay: round2(consolidatedHolidayPay), // ✅ Use consolidated value (0 if rest day pay exists)
      leavePay: round2(leavePay), // ✅ NEW: Leave pay for approved leaves
      additionalShiftPay: round2(additionalShiftPay), // ✅ NEW: Additional shift pay
      additionalShiftBasePay: round2(additionalShiftBasePay), // ✅ NEW: Base pay for additional shifts
      additionalShiftHolidayPay: round2(additionalShiftHolidayPay), // ✅ NEW: Holiday pay premium for additional shifts
      additionalShiftNightDiff: round2(additionalShiftNightDiff), // ✅ NEW: Night differential for additional shifts
      additionalShiftOvertimePay: round2(additionalShiftOvertimePay), // ✅ NEW: Overtime pay for additional shifts
      additionalShiftLateDeductions: round2(additionalShiftLateDeductions), // ✅ NEW: Late deductions for additional shifts
      additionalShiftUndertimeDeductions: round2(additionalShiftUndertimeDeductions), // ✅ NEW: Undertime deductions for additional shifts
      additionalShiftCount, // ✅ NEW: Number of additional shifts
      restDayPay: round2(restDayPay), // ✅ Rest Day Pay (now includes night diff & holiday pay if applicable)
      restDayType, // ✅ NEW: Track rest day type for indicator
      restDayHasNightShift, // ✅ NEW: Track if night shift was involved in rest day work
      nightDiffPay: round2(consolidatedNightDiffPay), // ✅ Use consolidated value (0 if rest day pay exists)
      lateDeductions: round2(lateDeductions),
      undertimeDeductions: round2(undertimeDeductions), // ✅ NEW: Add undertime deductions
      undertimeHours: round2(lateUndertimeResult.undertimeMinutes / 60), // ✅ Convert minutes to hours for display
      absentDeductions: round2(absentDeductions),
      leaveDeductions: round2(leaveDeductions),
      loanDeductions: round2(loanDeductions), // ✅ NEW: Add loan deductions
      grossPay: round2(grossPay),
      sssContribution: round2(govDeductions.sss.employeeShare),
      philHealthContribution: round2(govDeductions.philhealth.employeeShare),
      pagIbigContribution: round2(govDeductions.pagibig.employeeContribution),
      withholdingTax: round2(govDeductions.withholdingTax),
      totalDeductions: round2(totalDeductions),
      netPay, // ✅ Already rounded to whole number
      // ✅ ADD RATES USED IN COMPUTATION (DYNAMIC rates based on actual working days)
      dailyRate: round2(dailyRate),  // Dynamic: Basic Pay ÷ Working Days in Period
      hourlyRate: round2(hourlyRate),  // Dynamic: Daily Rate ÷ 8
      // ✅ ADD LEAVE STATUS
      isOnLeave,
      leaveType: currentLeave?.leaveType || null,
      deductionsSuspended: shouldSuspendDeductions,
      leaveStartDate: currentLeave?.startDate || undefined,
      leaveEndDate: currentLeave?.endDate || undefined,
      // ✅ ADD OT APPROVAL STATUS
      overtimeStatus,
      overtimeApprovedHours: round2(totalApprovedOTHours),
      overtimePendingHours: round2(pendingOTHours),
      overtimeRejectedHours: round2(rejectedOTHours),
      // ✅ ADD DEFERRED DEDUCTIONS DATA
      hasDeferred,
      deferredDeductions: {
        sss: round2(deferredDeductions.sss),
        philhealth: round2(deferredDeductions.philhealth),
        pagibig: round2(deferredDeductions.pagibig),
        withholdingTax: round2(deferredDeductions.withholdingTax),
        loan: round2(deferredDeductions.loan),
        total: round2(deferredDeductions.total)
      },
      appliedDeductions: {
        sss: round2(appliedDeductions.sss),
        philhealth: round2(appliedDeductions.philhealth),
        pagibig: round2(appliedDeductions.pagibig),
        withholdingTax: round2(appliedDeductions.withholdingTax),
        loan: round2(appliedDeductions.loan),
        total: round2(appliedDeductions.total)
      }
    } as any);

    // ✅ AUTO-SAVE/UPDATE PAYROLL RECORD TO SYNC WITH PAYROLL SUMMARY
    // Format period label to match Payroll Summary format
    const periodLabel = (() => {
      const start = new Date(startDate + 'T00:00:00');
      const end = new Date(endDate + 'T00:00:00');
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                         'July', 'August', 'September', 'October', 'November', 'December'];
      return `${monthNames[start.getMonth()]} ${start.getDate()}-${end.getDate()}, ${start.getFullYear()}`;
    })();

    console.log(`\n💾 AUTO-SAVING PAYROLL RECORD FOR SYNC...`);
    console.log(`   Period: ${periodLabel}`);
    console.log(`   Employee: ${employee.name} (${employee.id})`);
    
    // Check if payroll record already exists for this period
    const existingPayrollRecords = getPayrollByEmployee(employee.id);
    const existingRecord = existingPayrollRecords.find(p => p.period === periodLabel);
    
    if (existingRecord) {
      // ✅ UPDATE EXISTING RECORD (overwrite with latest calculations)
      console.log(`   📝 Updating existing record: ${existingRecord.id}`);
      updatePayroll(existingRecord.id, {
        basicPay: parseFloat(basicPay.toFixed(2)),
        nightDiff: parseFloat(consolidatedNightDiffPay.toFixed(2)),
        leavePay: parseFloat(leavePay.toFixed(2)),
        restDayPay: parseFloat(restDayPay.toFixed(2)),
        restDayType: restDayType,
        restDayHasNightShift: restDayHasNightShift,
        holidayPay: parseFloat(consolidatedHolidayPay.toFixed(2)),
        additionalShiftPay: parseFloat(additionalShiftPay.toFixed(2)),
        additionalShiftBasePay: parseFloat(additionalShiftBasePay.toFixed(2)),
        additionalShiftHolidayPay: parseFloat(additionalShiftHolidayPay.toFixed(2)),
        additionalShiftNightDiff: parseFloat(additionalShiftNightDiff.toFixed(2)),
        additionalShiftOvertimePay: parseFloat(additionalShiftOvertimePay.toFixed(2)), // ✅ NEW
        additionalShiftLateDeductions: parseFloat(additionalShiftLateDeductions.toFixed(2)),
        additionalShiftUndertimeDeductions: parseFloat(additionalShiftUndertimeDeductions.toFixed(2)),
        additionalShiftCount: additionalShiftCount,
        overtimePay: parseFloat(overtimePay.toFixed(2)),
        overtime: parseFloat(overtimePay.toFixed(2)),
        allowances: 0,
        grossPay: parseFloat(grossPay.toFixed(2)),
        sss: hasDeferred ? 0 : parseFloat(appliedDeductions.sss.toFixed(2)),
        philHealth: hasDeferred ? 0 : parseFloat(appliedDeductions.philhealth.toFixed(2)),
        pagibig: hasDeferred ? 0 : parseFloat(appliedDeductions.pagibig.toFixed(2)),
        tax: hasDeferred ? 0 : parseFloat(appliedDeductions.withholdingTax.toFixed(2)),
        loanDeductions: hasDeferred ? 0 : parseFloat(loanDeductions.toFixed(2)),
        lateDeductions: parseFloat(lateDeductions.toFixed(2)),
        undertimeDeductions: parseFloat(undertimeDeductions.toFixed(2)),
        absentDeductions: parseFloat(absentDeductions.toFixed(2)),
        otherDeductions: 0,
        totalDeductions: parseFloat(totalDeductions.toFixed(2)),
        netPay: parseFloat(netPay.toFixed(2)),
        // ✅ DEFERRED DEDUCTIONS FIELDS
        appliedDeductions: parseFloat(appliedDeductions.total.toFixed(2)),
        deferredBalance: parseFloat(deferredDeductions.total.toFixed(2)),
        hasDeferred: hasDeferred
      });
      console.log(`   ✅ Record updated successfully`);
    } else {
      // ✅ CREATE NEW RECORD
      console.log(`   ➕ Creating new payroll record...`);
      addPayroll({
        employeeId: employee.id,
        employeeName: employee.name,
        department: employee.department || 'N/A',
        period: periodLabel,
        basicPay: parseFloat(basicPay.toFixed(2)),
        nightDiff: parseFloat(consolidatedNightDiffPay.toFixed(2)),
        leavePay: parseFloat(leavePay.toFixed(2)),
        restDayPay: parseFloat(restDayPay.toFixed(2)),
        restDayType: restDayType,
        restDayHasNightShift: restDayHasNightShift,
        holidayPay: parseFloat(consolidatedHolidayPay.toFixed(2)),
        additionalShiftPay: parseFloat(additionalShiftPay.toFixed(2)),
        additionalShiftBasePay: parseFloat(additionalShiftBasePay.toFixed(2)),
        additionalShiftHolidayPay: parseFloat(additionalShiftHolidayPay.toFixed(2)),
        additionalShiftNightDiff: parseFloat(additionalShiftNightDiff.toFixed(2)),
        additionalShiftOvertimePay: parseFloat(additionalShiftOvertimePay.toFixed(2)), // ✅ NEW
        additionalShiftLateDeductions: parseFloat(additionalShiftLateDeductions.toFixed(2)),
        additionalShiftUndertimeDeductions: parseFloat(additionalShiftUndertimeDeductions.toFixed(2)),
        additionalShiftCount: additionalShiftCount,
        overtimePay: parseFloat(overtimePay.toFixed(2)),
        overtime: parseFloat(overtimePay.toFixed(2)),
        mealAllowance: 0,
        transportAllowance: 0,
        allowances: 0,
        grossPay: parseFloat(grossPay.toFixed(2)),
        sss: hasDeferred ? 0 : parseFloat(appliedDeductions.sss.toFixed(2)),
        philHealth: hasDeferred ? 0 : parseFloat(appliedDeductions.philhealth.toFixed(2)),
        pagibig: hasDeferred ? 0 : parseFloat(appliedDeductions.pagibig.toFixed(2)),
        tax: hasDeferred ? 0 : parseFloat(appliedDeductions.withholdingTax.toFixed(2)),
        loanDeductions: hasDeferred ? 0 : parseFloat(loanDeductions.toFixed(2)),
        lateDeductions: parseFloat(lateDeductions.toFixed(2)),
        undertimeDeductions: parseFloat(undertimeDeductions.toFixed(2)),
        absentDeductions: parseFloat(absentDeductions.toFixed(2)),
        companyDeductions: 0,
        otherDeductions: 0,
        totalDeductions: parseFloat(totalDeductions.toFixed(2)),
        netPay: parseFloat(netPay.toFixed(2)),
        status: 'pending',
        paymentDate: formatDateLocal(new Date()),
        createdDate: formatDateLocal(new Date()),
        released: false,
        payDate: '',
        // ✅ DEFERRED DEDUCTIONS FIELDS
        appliedDeductions: parseFloat(appliedDeductions.total.toFixed(2)),
        deferredBalance: parseFloat(deferredDeductions.total.toFixed(2)),
        hasDeferred: hasDeferred
      });
      console.log(`   ✅ New record created successfully`);
    }
    
    console.log(`💾 AUTO-SAVE COMPLETE - Payroll Summary will now show latest values\n`);

    // ❌ REMOVED: Don't show toast for automatic computation (triggered on employee selection)
    // Only log to console for debugging
    // toast.success('Payroll Computed!', {
    //   description: `Calculated for ${employee.name} (${startDate} to ${endDate})`
    // });
  };

  // ✅ RELEASE PAYSLIP TO EMPLOYEE
  const handleReleasePayslip = () => {
    if (!selectedEmployee || !payrollComputation) {
      toast.error('Cannot Release Payslip', {
        description: 'Please compute payroll first before releasing.'
      });
      return;
    }

    // Get the period string
    const monthName = months[dtrMonth];
    let periodString = '';
    let payDateString = '';
    
    if (cutoffPeriod === 'first-half') {
      periodString = `${monthName} 1-15, ${dtrYear}`;
      payDateString = `${dtrYear}-${String(dtrMonth + 1).padStart(2, '0')}-15`;
    } else if (cutoffPeriod === 'second-half') {
      const lastDay = new Date(dtrYear, dtrMonth + 1, 0).getDate();
      periodString = `${monthName} 16-${lastDay}, ${dtrYear}`;
      payDateString = `${dtrYear}-${String(dtrMonth + 1).padStart(2, '0')}-${lastDay}`;
    } else {
      periodString = `${monthName} ${dtrYear} (Full Month)`;
      payDateString = `${dtrYear}-${String(dtrMonth + 1).padStart(2, '0')}-${new Date(dtrYear, dtrMonth + 1, 0).getDate()}`;
    }

    // Check if payslip already exists for this period
    const existingPayslips = getPayrollByEmployee(selectedEmployee.id);
    const existingPayslip = existingPayslips.find(p => p.period === periodString);

    if (existingPayslip && existingPayslip.released) {
      toast.warning('Payslip Already Released', {
        description: `Payslip for ${periodString} was already released on ${existingPayslip.payDate}.`
      });
      return;
    }

    // Create the payroll record
    const payrollRecord = {
      employeeId: selectedEmployee.id,
      employeeName: selectedEmployee.name,
      department: selectedEmployee.department,
      period: periodString,
      basicPay: payrollComputation.basicPay,
      nightDiff: payrollComputation.nightDiffPay,
      overtimePay: payrollComputation.overtimePay,
      overtime: payrollComputation.overtimePay, // Alias for employee view
      allowances: 0, // Can be extended in future
      grossPay: payrollComputation.grossPay,
      sss: payrollComputation.sssContribution,
      philHealth: payrollComputation.philHealthContribution,
      pagibig: payrollComputation.pagIbigContribution,
      tax: payrollComputation.withholdingTax,
      otherDeductions: payrollComputation.lateDeductions + payrollComputation.undertimeDeductions + payrollComputation.absentDeductions,
      totalDeductions: payrollComputation.totalDeductions,
      netPay: payrollComputation.netPay,
      status: 'paid' as const,
      paymentDate: formatDateLocal(new Date()),
      createdDate: formatDateLocal(new Date()),
      released: true, // ✅ MARK AS RELEASED
      payDate: payDateString
    };

    // Save the payroll record
    addPayroll(payrollRecord);

    toast.success('Payslip Released! 📤', {
      description: `${selectedEmployee.name} can now view their payslip for ${periodString} in their Payroll History.`
    });

    // ✅ TRIGGER RE-RENDER to update release status indicator
    setSelectedEmployee({ ...selectedEmployee });
  };

  // Get unique departments
  const departments = ['all', ...Array.from(new Set(employees.map(e => e.department)))];

  // Month and Year options
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  // ✅ DYNAMIC YEAR GENERATION: From earliest attendance record to current system year
  const years = (() => {
    const currentSystemYear = getSystemDate().getFullYear();
    
    // If no employee selected, just show current year
    if (!selectedEmployee) {
      return [currentSystemYear];
    }
    
    // Get all attendance records for selected employee
    const allAttendance = getAttendanceByEmployee(selectedEmployee.id);
    
    if (allAttendance.length === 0) {
      // No attendance records, just show current year
      return [currentSystemYear];
    }
    
    // Find earliest attendance year
    const attendanceYears = allAttendance.map(record => new Date(record.date).getFullYear());
    const earliestYear = Math.min(...attendanceYears);
    
    // Generate years from earliest to current
    const yearCount = currentSystemYear - earliestYear + 1;
    return Array.from({ length: yearCount }, (_, i) => currentSystemYear - i);
  })();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-white mb-2">Employee Payroll & DTR</h2>
        <p className="text-gray-400">View employee attendance records and generate payslips</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Employee List */}
        <div className={`${selectedEmployee ? 'lg:col-span-1' : 'lg:col-span-3'} dashboard-card`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white">Employee List ({filteredEmployees.length})</h3>
            {selectedEmployee && (
              <button
                onClick={() => setSelectedEmployee(null)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Search and Filter */}
          <div className="space-y-3 mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="text"
                placeholder="Search employees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoComplete="off"
                className="w-full pl-10 pr-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>
            
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500 transition-colors"
            >
              {departments.map(dept => (
                <option key={dept} value={dept}>
                  {dept === 'all' ? 'All Departments' : dept}
                </option>
              ))}
            </select>
          </div>

          {/* Employee Cards */}
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {filteredEmployees.map(employee => (
              <button
                key={employee.id}
                onClick={() => handleSelectEmployee(employee)}
                className={`w-full p-4 rounded-lg border transition-all duration-300 text-left ${
                  selectedEmployee?.id === employee.id
                    ? 'bg-blue-500/20 border-blue-500/50'
                    : 'bg-gray-800/50 border-gray-700 hover:border-blue-500/30 hover:bg-gray-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                      <span className="text-white font-semibold">
                        {employee.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                      </span>
                    </div>
                    <div>
                      <p className="text-white text-sm font-medium">{employee.name}</p>
                      <p className="text-gray-400 text-xs">{employee.position}</p>
                      <p className="text-gray-500 text-xs">{employee.department}</p>
                    </div>
                  </div>
                  <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${
                    selectedEmployee?.id === employee.id ? 'rotate-90' : ''
                  }`} />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Employee DTR & Payroll Details */}
        {selectedEmployee && (
          <div className="lg:col-span-2 space-y-6">
            {/* Employee Info Header */}
            <div className="dashboard-card bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <span className="text-white text-xl font-bold">
                      {selectedEmployee.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-white text-xl mb-1">{selectedEmployee.name}</h3>
                    <p className="text-gray-400 text-sm">{selectedEmployee.position}</p>
                    <p className="text-gray-500 text-xs">{selectedEmployee.department} • {selectedEmployee.employmentType}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-gray-400 text-xs mb-1">Monthly Salary</p>
                  <p className="text-green-400 text-xl font-bold">₱{selectedEmployee.salary.toLocaleString()}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/30">
                  <p className="text-blue-400 text-xs mb-1">Employee ID</p>
                  <p className="text-white text-sm">{selectedEmployee.id}</p>
                </div>
                <div className="p-3 bg-green-500/10 rounded-lg border border-green-500/30">
                  <p className="text-green-400 text-xs mb-1">Status</p>
                  <p className="text-white text-sm">{selectedEmployee.status || 'Active'}</p>
                </div>
                <div className="p-3 bg-purple-500/10 rounded-lg border border-purple-500/30">
                  <p className="text-purple-400 text-xs mb-1">Email</p>
                  <p className="text-white text-sm truncate">{selectedEmployee.email}</p>
                </div>
              </div>
              
              {/* ✅ DAILY & HOURLY RATE DISPLAY - Uses CURRENT MONTH (same as Employee Salary Management) */}
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/30">
                  <p className="text-blue-400 text-xs mb-1">Daily Rate</p>
                  <p className="text-blue-400 text-lg font-bold">
                    ₱{(() => {
                      // ✅ USE CURRENT MONTH (same as Employee Salary Management page)
                      const currentDate = getSystemDate();
                      const currentYear = currentDate.getFullYear();
                      const currentMonth = currentDate.getMonth() + 1; // 1-12
                      const workingDaysThisMonth = calculateWorkingDaysInMonth(currentYear, currentMonth, selectedEmployee.id);
                      const dailyRate = selectedEmployee.salary / workingDaysThisMonth;
                      return dailyRate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                    })()}
                  </p>
                </div>
                <div className="p-4 bg-purple-500/10 rounded-lg border border-purple-500/30">
                  <p className="text-purple-400 text-xs mb-1">Hourly Rate</p>
                  <p className="text-purple-400 text-lg font-bold">
                    ₱{(() => {
                      // ✅ USE CURRENT MONTH (same as Employee Salary Management page)
                      const currentDate = getSystemDate();
                      const currentYear = currentDate.getFullYear();
                      const currentMonth = currentDate.getMonth() + 1; // 1-12
                      const workingDaysThisMonth = calculateWorkingDaysInMonth(currentYear, currentMonth, selectedEmployee.id);
                      const dailyRate = selectedEmployee.salary / workingDaysThisMonth;
                      const hourlyRate = dailyRate / 8;
                      return hourlyRate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                    })()}
                  </p>
                </div>
              </div>
            </div>

            {/* 🚫 SUSPENDED ACCOUNT BANNER */}
            {isEmployeeSuspended(selectedEmployee.id) && (
              <div className="dashboard-card bg-gradient-to-br from-red-500/20 to-red-600/10 border-red-500/40">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-red-500/20 rounded-lg">
                    <FileText className="w-8 h-8 text-red-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-red-400 font-bold text-lg mb-2">🚫 ACCOUNT SUSPENDED</h3>
                    <p className="text-gray-300 mb-3">
                      This employee's account has been suspended due to negative payroll balance during a 16th-End cutoff period.
                    </p>
                    <div className="p-3 bg-red-500/10 rounded-lg border border-red-500/30 mb-3">
                      <p className="text-sm text-red-300">
                        <strong>Status:</strong> The employee cannot clock in or access timekeeping features until the suspension is lifted.
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={() => {
                          const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                          const success = unsuspendEmployeeAccount(
                            selectedEmployee.id,
                            currentUser.fullName || 'HR',
                            'Manual override by HR/Accounting'
                          );
                          if (success) {
                            toast.success('Account Unsuspended', {
                              description: `${selectedEmployee.name}'s account has been unsuspended.`
                            });
                            // Reload employee list
                            setEmployees(getAllUsers().map(u => ({
                              id: u.id,
                              name: u.fullName,
                              position: u.position,
                              department: u.department,
                              salary: u.monthlySalary || 0,
                              employmentType: u.employmentStatus || 'Regular',
                              status: u.employmentStatus || 'Regular',
                              email: u.email
                            })));
                          } else {
                            toast.error('Failed to unsuspend account');
                          }
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-all"
                      >
                        <Send className="w-4 h-4" />
                        Unsuspend Account (HR Override)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* DTR (Daily Time Record) */}
            <div className="dashboard-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white">📋 Daily Time Record (DTR)</h3>
                <div className="flex items-center gap-2">
                  {/* ✅ TESTING MODE INDICATOR */}
                  {localStorage.getItem('employee_testing_mode') === 'true' && (
                    <span className="text-xs bg-orange-500/20 text-orange-400 border border-orange-500/30 px-3 py-1 rounded flex items-center gap-1">
                      🧪 Testing Mode: {localStorage.getItem('employee_testing_date')}
                    </span>
                  )}
                  
                  {/* 🔍 DEBUG BUTTON */}
                  <button
                    onClick={() => {
                      const attendance = JSON.parse(localStorage.getItem('attendance') || '[]');
                      const schedules = JSON.parse(localStorage.getItem('schedules') || '[]');
                      
                      // 🔍 ANALYZE DATA
                      const wrongRecords: any[] = [];
                      const correctRecords: any[] = [];
                      const matchingIssues: any[] = [];
                      
                      attendance.forEach((record: any) => {
                        if (!record.timeIn) return; // Skip absent records
                        
                        const isDayShift = record.shift?.toLowerCase().includes('day');
                        const isNightShift = record.shift?.toLowerCase().includes('night');
                        const schedStart24 = record.scheduledStart || '';
                        const [hour] = schedStart24.split(':').map(Number);
                        
                        const isWrong = (isDayShift && hour !== 6) || (isNightShift && hour !== 22);
                        
                        if (isWrong) {
                          // Find matching schedules
                          const candidateSchedules = schedules.filter((s: any) => 
                            s.date === record.date && s.employeeId === record.employeeId
                          );
                          
                          let matchingSchedule = null;
                          let matchMethod = 'none';
                          
                          // Try scheduleId
                          if (record.scheduleId) {
                            matchingSchedule = schedules.find((s: any) => s.id === record.scheduleId);
                            if (matchingSchedule) matchMethod = 'scheduleId';
                          }
                          
                          // Try shiftType
                          if (!matchingSchedule && record.shiftType) {
                            matchingSchedule = candidateSchedules.find((s: any) => s.shiftType === record.shiftType);
                            if (matchingSchedule) matchMethod = 'shiftType';
                          }
                          
                          // Try shift name
                          if (!matchingSchedule) {
                            const recordShiftNorm = record.shift.toLowerCase().replace(/\s+/g, '').replace('shift', '');
                            matchingSchedule = candidateSchedules.find((s: any) => {
                              const schedShiftNorm = s.shift.toLowerCase().replace(/\s+/g, '');
                              return recordShiftNorm.includes(schedShiftNorm) || schedShiftNorm.includes(recordShiftNorm);
                            });
                            if (matchingSchedule) matchMethod = 'shiftName';
                          }
                          
                          wrongRecords.push({
                            record,
                            candidateSchedules,
                            matchingSchedule,
                            matchMethod
                          });
                        } else {
                          correctRecords.push(record);
                        }
                      });
                      
                      // Generate debug info
                      setDebugInfo({
                        totalAttendance: attendance.length,
                        totalSchedules: schedules.length,
                        wrongRecords,
                        correctRecords,
                        sampleAttendance: attendance.find((a: any) => a.timeIn),
                        sampleSchedule: schedules[0]
                      });
                      
                      setShowDebugPanel(true);
                    }}
                    className="px-3 py-1 bg-blue-500/20 text-blue-400 border border-blue-500/40 rounded text-xs hover:bg-blue-500/30 transition-colors flex items-center gap-1"
                  >
                    🔍 Debug Schedule Data
                  </button>
                  
                  <span className="text-xs text-gray-400 bg-gray-700/50 px-3 py-1 rounded">
                    {attendanceRecords.length} records
                  </span>
                </div>
              </div>

              {/* DTR Month/Year/Cutoff Filter */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4 p-4 bg-gray-800/30 rounded-lg border border-gray-700">
                {/* Month Selector */}
                <div>
                  <label className="block text-xs text-gray-400 mb-1">📅 Month</label>
                  <select
                    value={dtrMonth}
                    onChange={(e) => {
                      setDtrMonth(parseInt(e.target.value));
                      manualMonthSelectionRef.current = true; // ✅ Mark as manual selection
                      console.log('👆 User manually changed month - disabling auto-sync');
                    }}
                    className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-blue-400 transition-colors"
                  >
                    {months.map((month, index) => (
                      <option key={index} value={index}>{month}</option>
                    ))}
                  </select>
                </div>

                {/* Year Selector */}
                <div>
                  <label className="block text-xs text-gray-400 mb-1">📆 Year</label>
                  <select
                    value={dtrYear}
                    onChange={(e) => {
                      setDtrYear(parseInt(e.target.value));
                      manualMonthSelectionRef.current = true; // ✅ Mark as manual selection
                      console.log('👆 User manually changed year - disabling auto-sync');
                    }}
                    className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-blue-400 transition-colors"
                  >
                    {years.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>

                {/* ✅ Cutoff Period Selector */}
                <div>
                  <label className="block text-xs text-gray-400 mb-1">💰 Cutoff Period</label>
                  <select
                    value={cutoffPeriod}
                    onChange={(e) => {
                      manualCutoffSelectionRef.current = true;
                      setCutoffPeriod(e.target.value as 'first-half' | 'second-half' | 'full-month');
                      console.log('✋ User manually selected cutoff:', e.target.value);
                    }}
                    className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-purple-400 transition-colors"
                  >
                    <option value="first-half">1st - 15th (₱{selectedEmployee ? (selectedEmployee.salary / 2).toLocaleString() : '0'})</option>
                    <option value="second-half">16th - End (₱{selectedEmployee ? (selectedEmployee.salary / 2).toLocaleString() : '0'})</option>
                    <option value="full-month">Full Month (₱{selectedEmployee ? selectedEmployee.salary.toLocaleString() : '0'})</option>
                  </select>
                </div>

                {/* Today Info Box */}
                <div className="p-3 bg-green-500/10 rounded-lg border border-green-500/30 flex flex-col justify-center">
                  <p className="text-green-400 text-xs mb-1">📅 Today</p>
                  <p className="text-white text-xl font-bold">{currentDayNumber} - {currentDayName}</p>
                  <p className="text-gray-400 text-[10px]">({daysPresent} / {dtrWorkingDays} days present)</p>
                </div>
              </div>

              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {attendanceRecords.length > 0 ? (
                  attendanceRecords.map(record => {
                    // ✅ CHECK IF THIS DATE IS A HOLIDAY
                    const holidayInfo = isHoliday(record.date);
                    
                    // ✅ CHECK IF THIS DATE HAS AN APPROVED LEAVE
                    const leaveInfo = (() => {
                      if (!selectedEmployee) return null;
                      const leaves = getLeaveRequestsByEmployee(selectedEmployee.id);
                      const matchedLeave = leaves.find(leave => 
                        leave.status === 'approved' &&
                        record.date >= leave.startDate &&
                        record.date <= leave.endDate
                      );
                      return matchedLeave ? { isOnLeave: true, leaveType: matchedLeave.type } : { isOnLeave: false, leaveType: undefined };
                    })();
                    
                    const isOnLeave = leaveInfo.isOnLeave;
                    const leaveColors = getLeaveTypeColor(leaveInfo.leaveType);
                    
                    return (
                    <div
                      key={record.id}
                      className="p-3 bg-gray-800/50 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Calendar className="w-4 h-4 text-blue-400" />
                          <span className="text-white text-sm">{record.date}</span>
                          <span className={`text-xs px-2 py-0.5 rounded ${
                            record.shift?.toLowerCase().includes('night')
                              ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                              : 'bg-yellow-400/20 text-yellow-300 border border-yellow-400/30'
                          }`}>
                            {/* ✅ Display shift name only, without (time) part */}
                            {(() => {
                              if (!record.shift || record.shift === '-') {
                                // ✅ FALLBACK: Calculate expected shift for display
                                if (selectedEmployee) {
                                  const expectedRotation = calculateExpectedShift(record.date, selectedEmployee.id, 0, 0);
                                  return `${expectedRotation.shift} Shift`;
                                }
                                return '-';
                              }
                              return record.shift?.includes('(') ? record.shift.split('(')[0].trim() : record.shift;
                            })()}
                          </span>
                          
                          {/* ✨ ADDITIONAL SHIFT BADGE */}
                          {(() => {
                            // ✅ CORRECT STRATEGY: Compare actual shift vs EXPECTED ROTATION SHIFT
                            // ❌ DON'T SHOW "Additional Shift" badge for ABSENT records
                            if (!selectedEmployee || !record.shift || record.status === 'absent') return null;
                            
                            // Get the EXPECTED shift from rotation (what employee is SUPPOSED to work)
                            const expectedRotation = calculateExpectedShift(record.date, selectedEmployee.id, 0, 0);
                            const expectedShift = `${expectedRotation.shift} Shift`;
                            
                            // Normalize shift names for comparison
                            const normalizeShift = (shift: string): string => {
                              return shift.toLowerCase()
                                .replace(/\s+/g, '')
                                .replace('shift', '')
                                .replace(/[()]/g, '')
                                .trim();
                            };
                            
                            const normalizedExpected = normalizeShift(expectedShift);
                            const normalizedActual = normalizeShift(record.shift);
                            
                            // Check if shifts match
                            const isMatch = 
                              normalizedExpected.includes(normalizedActual) || 
                              normalizedActual.includes(normalizedExpected);
                            
                            // ✅ If NOT a match = Additional Shift
                            if (!isMatch) {
                              return (
                                <span className="text-xs px-2 py-0.5 bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded font-semibold">
                                  Additional Shift
                                </span>
                              );
                            }
                            
                            return null;
                          })()}
                          
                          {/* ✅ HOLIDAY INDICATOR */}
                          {holidayInfo && (
                            <span className={`text-xs px-2 py-0.5 rounded font-semibold flex items-center gap-1 ${
                              holidayInfo.type === 'regular'
                                ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                                : holidayInfo.type === 'islamic'
                                ? 'bg-green-500/20 text-green-400 border border-green-500/40'
                                : 'bg-orange-500/20 text-orange-400 border border-orange-500/40'
                            }`}>
                              <Calendar className="w-3 h-3" />
                              {holidayInfo.name}
                              <span className="ml-1 text-[10px]">
                                ({holidayInfo.type === 'regular' ? '200%' : '130%'})
                              </span>
                            </span>
                          )}
                        </div>
                        <span className={`text-xs px-2 py-1 rounded ${
                          (() => {
                            // Don't show late indicator if timeIn or scheduledStart is missing
                            if (!record.timeIn || !record.scheduledStart || record.scheduledStart.trim() === '') return 'hidden';
                            
                            // Convert 12-hour format to 24-hour if needed
                            const parseTime = (timeStr: string) => {
                              // Return null for empty/invalid strings
                              if (!timeStr || timeStr.trim() === '') return null;
                              
                              // Check if it's in 12-hour format (e.g., "06:00 AM")
                              const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
                              if (match) {
                                let hours = parseInt(match[1]);
                                const minutes = parseInt(match[2]);
                                const period = match[3].toUpperCase();
                                
                                if (period === 'PM' && hours !== 12) hours += 12;
                                if (period === 'AM' && hours === 12) hours = 0;
                                
                                return hours * 60 + minutes;
                              }
                              
                              // Otherwise assume 24-hour format (e.g., "06:00:00")
                              const [h, m] = timeStr.split(':').map(Number);
                              if (isNaN(h) || isNaN(m)) return null;
                              return h * 60 + m;
                            };
                            
                            const timeInMinutes = parseTime(record.timeIn);
                            const schedStartMinutes = parseTime(record.scheduledStart);
                            
                            // If either time is invalid, don't show late indicator
                            if (timeInMinutes === null || schedStartMinutes === null) return 'hidden';
                            
                            const lateMinutes = timeInMinutes - schedStartMinutes;
                            
                            // ✅ FIXED: 10 minutes grace period (standard policy)
                            const gracePeriod = 10;
                            
                            // ✅ Show LATE badge if late beyond grace period
                            if (lateMinutes > gracePeriod) {
                              return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30';
                            }
                            
                            return 'hidden'; // Hide badge when on time
                          })()
                        }`}>
                          {(() => {
                            // Don't show late text if scheduledStart is missing
                            if (!record.timeIn || !record.scheduledStart || record.scheduledStart.trim() === '') return '';
                            
                            const parseTime = (timeStr: string) => {
                              if (!timeStr || timeStr.trim() === '') return null;
                              
                              const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
                              if (match) {
                                let hours = parseInt(match[1]);
                                const minutes = parseInt(match[2]);
                                const period = match[3].toUpperCase();
                                if (period === 'PM' && hours !== 12) hours += 12;
                                if (period === 'AM' && hours === 12) hours = 0;
                                return hours * 60 + minutes;
                              }
                              const [h, m] = timeStr.split(':').map(Number);
                              if (isNaN(h) || isNaN(m)) return null;
                              return h * 60 + m;
                            };
                            
                            const timeInMinutes = parseTime(record.timeIn);
                            const schedStartMinutes = parseTime(record.scheduledStart);
                            
                            // If either time is invalid, don't show late text
                            if (timeInMinutes === null || schedStartMinutes === null) return '';
                            
                            const lateMinutes = timeInMinutes - schedStartMinutes;
                            
                            // ✅ FIXED: 10 minutes grace period (standard policy)
                            const gracePeriod = 10;
                            
                            // ✅ Show LATE text if late beyond grace period (show AFTER grace deduction)
                            if (lateMinutes > gracePeriod) {
                              const deductedMinutes = lateMinutes - gracePeriod; // After grace period
                              return `late (${deductedMinutes}m)`;
                            }
                            
                            return ''; // Return empty string when on time
                          })()}
                        </span>
                        
                        {/* ✅ UNDERTIME INDICATOR */}
                        <span className={`text-xs px-2 py-1 rounded ${
                          (() => {
                            if (!record.timeOut || !record.scheduledEnd || record.scheduledEnd.trim() === '') return 'hidden';
                            
                            const parseTime = (timeStr: string) => {
                              if (!timeStr || timeStr.trim() === '') return null;
                              const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
                              if (match) {
                                let hours = parseInt(match[1]);
                                const minutes = parseInt(match[2]);
                                const period = match[3].toUpperCase();
                                if (period === 'PM' && hours !== 12) hours += 12;
                                if (period === 'AM' && hours === 12) hours = 0;
                                return hours * 60 + minutes;
                              }
                              const [h, m] = timeStr.split(':').map(Number);
                              if (isNaN(h) || isNaN(m)) return null;
                              return h * 60 + m;
                            };
                            
                            const timeOutMinutes = parseTime(record.timeOut);
                            const schedEndMinutes = parseTime(record.scheduledEnd);
                            if (timeOutMinutes === null || schedEndMinutes === null) return 'hidden';
                            
                            const undertimeMinutes = schedEndMinutes - timeOutMinutes;
                            
                            // ✅ NO GRACE PERIOD for undertime (strict)
                            if (undertimeMinutes > 0) {
                              return 'bg-red-500/20 text-red-400 border border-red-500/30';
                            }
                            return 'hidden';
                          })()
                        }`}>
                          {(() => {
                            if (!record.timeOut || !record.scheduledEnd || record.scheduledEnd.trim() === '') return '';
                            
                            const parseTime = (timeStr: string) => {
                              if (!timeStr || timeStr.trim() === '') return null;
                              const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
                              if (match) {
                                let hours = parseInt(match[1]);
                                const minutes = parseInt(match[2]);
                                const period = match[3].toUpperCase();
                                if (period === 'PM' && hours !== 12) hours += 12;
                                if (period === 'AM' && hours === 12) hours = 0;
                                return hours * 60 + minutes;
                              }
                              const [h, m] = timeStr.split(':').map(Number);
                              if (isNaN(h) || isNaN(m)) return null;
                              return h * 60 + m;
                            };
                            
                            const timeOutMinutes = parseTime(record.timeOut);
                            const schedEndMinutes = parseTime(record.scheduledEnd);
                            if (timeOutMinutes === null || schedEndMinutes === null) return '';
                            
                            const undertimeMinutes = schedEndMinutes - timeOutMinutes;
                            
                            // ✅ Show UNDERTIME text (NO GRACE PERIOD - STRICT)
                            if (undertimeMinutes > 0) {
                              return `undertime (${undertimeMinutes}m)`;
                            }
                            return '';
                          })()}
                        </span>
                        
                        {/* ✅ ABSENT / ON LEAVE INDICATOR */}
                        {!record.timeIn && !isOnLeave && record.status !== 'leave' && (
                          <span className="text-xs px-2 py-1 rounded bg-gray-500/20 text-gray-300 border border-gray-500/30">
                            absent
                          </span>
                        )}
                        
                        {/* ✅ ON LEAVE INDICATOR (when no time in but has approved leave) */}
                        {!record.timeIn && isOnLeave && (
                          <span 
                            className="text-xs px-2 py-1 rounded border"
                            style={{
                              backgroundColor: leaveColors.bg,
                              color: leaveColors.text,
                              borderColor: leaveColors.border
                            }}
                          >
                            On Leave
                          </span>
                        )}
                        
                        {/* ✅ PAID LEAVE INDICATOR */}
                        {record.status === 'leave' && (() => {
                          // Check if this leave is paid or unpaid
                          const leaveRequests = JSON.parse(localStorage.getItem('leave_requests') || '[]');
                          const leaveRecord = leaveRequests.find((req: any) => 
                            req.employeeId === record.employeeId &&
                            req.status === 'approved' &&
                            record.date >= req.startDate &&
                            record.date <= req.endDate
                          );
                          
                          // Define paid leave types
                          const paidLeaveTypes = [
                            'Sick Leave',
                            'Vacation Leave',
                            'Emergency Leave',
                            'Maternity Leave',
                            'Paternity Leave',
                            'Birthday Leave'
                          ];
                          
                          const isPaidLeave = leaveRecord && paidLeaveTypes.includes(leaveRecord.type);
                          
                          if (isPaidLeave) {
                            return (
                              <span className="text-xs px-2 py-1 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                                paid leave
                              </span>
                            );
                          } else {
                            // Unpaid leave is treated as absent
                            return (
                              <span className="text-xs px-2 py-1 rounded bg-gray-500/20 text-gray-300 border border-gray-500/30">
                                absent (unpaid leave)
                              </span>
                            );
                          }
                        })()}
                      </div>
                      
                      <div className="grid grid-cols-3 gap-3 text-xs">
                        <div>
                          <p className="text-gray-500">Time In</p>
                          <p className="text-white">{record.timeIn ? convertTo24Hour(record.timeIn) : '-'}</p>
                          <div className="flex items-center gap-1">
                            <p className={`text-[10px] ${(() => {
                              // ⚠️ DETECT WRONG SCHEDULE: Day Shift should start at 06:00, Night Shift at 22:00
                              if (!record.scheduledStart || record.scheduledStart === '-') return 'text-gray-600';
                              
                              const isDayShift = record.shift.toLowerCase().includes('day');
                              const isNightShift = record.shift.toLowerCase().includes('night');
                              const schedStart24 = convertTo24Hour(record.scheduledStart);
                              const [hour] = schedStart24.split(':').map(Number);
                              
                              // Day Shift should start at 06:00 (6am), NOT 22:00 (10pm)
                              if (isDayShift && hour !== 6) {
                                return 'text-red-400 font-bold';
                              }
                              // Night Shift should start at 22:00 (10pm), NOT 06:00 (6am)
                              if (isNightShift && hour !== 22) {
                                return 'text-red-400 font-bold';
                              }
                              
                              return 'text-gray-600';
                            })()}`}>
                              Sched: {record.scheduledStart ? convertTo24Hour(record.scheduledStart) : '-'}
                            </p>
                            {/* ⚠️ WARNING ICON for wrong schedule */}
                            {(() => {
                              if (!record.scheduledStart || record.scheduledStart === '-') return null;
                              
                              const isDayShift = record.shift.toLowerCase().includes('day');
                              const isNightShift = record.shift.toLowerCase().includes('night');
                              const schedStart24 = convertTo24Hour(record.scheduledStart);
                              const [hour] = schedStart24.split(':').map(Number);
                              
                              if ((isDayShift && hour !== 6) || (isNightShift && hour !== 22)) {
                                return (
                                  <span className="text-red-400 text-[10px]" title={`Wrong! ${isDayShift ? 'Day' : 'Night'} Shift should start at ${isDayShift ? '06:00' : '22:00'}`}>
                                    ⚠️
                                  </span>
                                );
                              }
                              return null;
                            })()}
                          </div>
                        </div>
                        <div>
                          <p className="text-gray-500">Time Out</p>
                          <p className="text-white">{record.timeOut ? convertTo24Hour(record.timeOut) : '-'}</p>
                          <div className="flex items-center gap-1">
                            <p className={`text-[10px] ${(() => {
                              // ⚠️ DETECT WRONG SCHEDULE: Day Shift should end at 16:00, Night Shift at 06:00
                              if (!record.scheduledEnd || record.scheduledEnd === '-') return 'text-gray-600';
                              
                              const isDayShift = record.shift.toLowerCase().includes('day');
                              const isNightShift = record.shift.toLowerCase().includes('night');
                              const schedEnd24 = convertTo24Hour(record.scheduledEnd);
                              const [hour] = schedEnd24.split(':').map(Number);
                              
                              // Day Shift should end at 16:00 (4pm), NOT 06:00 (6am)
                              if (isDayShift && hour !== 16) {
                                return 'text-red-400 font-bold';
                              }
                              // Night Shift should end at 06:00 (6am), NOT 16:00 (4pm)
                              if (isNightShift && hour !== 6) {
                                return 'text-red-400 font-bold';
                              }
                              
                              return 'text-gray-600';
                            })()}`}>
                              Sched: {record.scheduledEnd ? convertTo24Hour(record.scheduledEnd) : '-'}
                            </p>
                            {/* ⚠️ WARNING ICON for wrong schedule */}
                            {(() => {
                              if (!record.scheduledEnd || record.scheduledEnd === '-') return null;
                              
                              const isDayShift = record.shift.toLowerCase().includes('day');
                              const isNightShift = record.shift.toLowerCase().includes('night');
                              const schedEnd24 = convertTo24Hour(record.scheduledEnd);
                              const [hour] = schedEnd24.split(':').map(Number);
                              
                              if ((isDayShift && hour !== 16) || (isNightShift && hour !== 6)) {
                                return (
                                  <span className="text-red-400 text-[10px]" title={`Wrong! ${isDayShift ? 'Day' : 'Night'} Shift should end at ${isDayShift ? '16:00' : '06:00'}`}>
                                    ⚠️
                                  </span>
                                );
                              }
                              return null;
                            })()}
                          </div>
                        </div>
                        <div>
                          <p className="text-gray-500">Hours Worked</p>
                          <p className="text-green-400 font-semibold">
                            {record.hoursWorked.toFixed(2)} hrs
                            {record.shift.toLowerCase().includes('day') && (
                              <span className="text-[10px] text-gray-600 ml-1">(-2h break)</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                  })
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No attendance records for selected period</p>
                  </div>
                )}
              </div>
            </div>

            {/* Payroll Computation */}
            {payrollComputation && (
              <div className="dashboard-card bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <h3 className="text-white">💰 Payroll Computation</h3>
                    {/* ✅ RELEASE STATUS INDICATOR */}
                    {(() => {
                      const monthName = months[dtrMonth];
                      let periodString = '';
                      if (cutoffPeriod === 'first-half') {
                        periodString = `${monthName} 1-15, ${dtrYear}`;
                      } else if (cutoffPeriod === 'second-half') {
                        const lastDay = new Date(dtrYear, dtrMonth + 1, 0).getDate();
                        periodString = `${monthName} 16-${lastDay}, ${dtrYear}`;
                      } else {
                        periodString = `${monthName} ${dtrYear} (Full Month)`;
                      }
                      const existingPayslips = getPayrollByEmployee(selectedEmployee.id);
                      const existingPayslip = existingPayslips.find(p => p.period === periodString);
                      
                      if (existingPayslip && existingPayslip.released) {
                        return (
                          <span className="px-3 py-1 bg-green-500/10 text-green-400 border border-green-500/30 rounded-full text-xs flex items-center gap-1">
                            <Send className="w-3 h-3" />
                            Released on {existingPayslip.payDate}
                          </span>
                        );
                      }
                      return (
                        <span className="px-3 py-1 bg-gray-700/50 text-gray-400 border border-gray-700 rounded-full text-xs">
                          Not Released
                        </span>
                      );
                    })()}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowDebugPanel(!showDebugPanel)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                        showDebugPanel
                          ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                          : 'bg-gray-700/50 text-gray-400 border border-gray-700 hover:bg-gray-700'
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      Debug
                    </button>
                    <button
                      onClick={handleReleasePayslip}
                      className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-lg transition-all shadow-lg"
                    >
                      <Send className="w-4 h-4" />
                      Release Payslip
                    </button>
                    <button
                      onClick={() => setShowPrintPreview(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-lg transition-all shadow-lg"
                    >
                      <Printer className="w-4 h-4" />
                      Print Payslip
                    </button>
                  </div>
                </div>

                {/* ⚠️ SUSPENSION WARNING (16th-End with Negative Net Pay Risk) */}
                {(() => {
                  const periodLabel = (() => {
                    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                    const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
                    const range = cutoffPeriod === 'first-half' ? `1-15` : `16-${lastDay}`;
                    return `${monthNames[selectedMonth]} ${range}, ${selectedYear}`;
                  })();
                  
                  // Check if this is 16th-End period
                  const is16thEnd = cutoffPeriod === 'second-half';
                  
                  if (!is16thEnd) return null;
                  
                  // Get deferred from previous 1st-15th
                  const deferredFromPrevious = getDeferredBalanceFromPreviousCutoff(selectedEmployee?.id || '', periodLabel);
                  
                  if (deferredFromPrevious === 0) return null;
                  
                  // Calculate if Net Pay would be negative
                  const totalDeductionsWithDeferred = payrollComputation.totalDeductions + deferredFromPrevious;
                  const projectedNetPay = payrollComputation.grossPay - totalDeductionsWithDeferred;
                  
                  if (projectedNetPay >= 0) {
                    // Show positive message
                    return (
                      <div className="mb-6 p-4 bg-blue-500/10 border-2 border-blue-500/30 rounded-xl">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-blue-500/20 rounded-lg">
                            <FileText className="w-5 h-5 text-blue-400" />
                          </div>
                          <div className="flex-1">
                            <h4 className="text-blue-400 font-bold mb-2">✅ Sufficient Balance</h4>
                            <p className="text-gray-300 text-sm mb-2">
                              Your gross pay can cover the deferred balance from the previous 1st-15th cutoff.
                            </p>
                            <div className="grid grid-cols-3 gap-3 text-sm">
                              <div className="p-2 bg-blue-500/10 rounded border border-blue-500/30">
                                <p className="text-blue-400 font-semibold">Gross Pay</p>
                                <p className="text-white font-bold">₱{payrollComputation.grossPay.toLocaleString()}</p>
                              </div>
                              <div className="p-2 bg-orange-500/10 rounded border border-orange-500/30">
                                <p className="text-orange-400 font-semibold">Deferred from 1st-15th</p>
                                <p className="text-white font-bold">₱{deferredFromPrevious.toLocaleString()}</p>
                              </div>
                              <div className="p-2 bg-green-500/10 rounded border border-green-500/30">
                                <p className="text-green-400 font-semibold">Projected Net Pay</p>
                                <p className="text-white font-bold">₱{projectedNetPay.toLocaleString()}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  } else {
                    // ⚠️ WARNING: Negative Net Pay - Risk of Suspension
                    const deficit = Math.abs(projectedNetPay);
                    const dailyRate = selectedEmployee?.monthlySalary ? (selectedEmployee.monthlySalary / 2) / 13 : 0;
                    const daysNeeded = Math.ceil(deficit / dailyRate);
                    
                    return (
                      <div className="mb-6 p-4 bg-red-500/10 border-2 border-red-500/40 rounded-xl">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-red-500/20 rounded-lg">
                            <FileText className="w-5 h-5 text-red-400" />
                          </div>
                          <div className="flex-1">
                            <h4 className="text-red-400 font-bold mb-2">⚠️ SUSPENSION WARNING - Negative Balance Risk</h4>
                            <p className="text-gray-300 text-sm mb-3">
                              This employee's gross pay is insufficient to cover the deferred balance from the 1st-15th cutoff. 
                              <strong className="text-red-400"> If payroll is released with negative net pay, the account will be AUTOMATICALLY SUSPENDED.</strong>
                            </p>
                            <div className="grid grid-cols-2 gap-3 mb-3">
                              <div className="p-3 bg-gray-900/50 rounded border border-gray-700">
                                <p className="text-gray-400 text-xs mb-1">Gross Pay</p>
                                <p className="text-white font-bold">₱{payrollComputation.grossPay.toLocaleString()}</p>
                              </div>
                              <div className="p-3 bg-gray-900/50 rounded border border-gray-700">
                                <p className="text-gray-400 text-xs mb-1">Current Deductions</p>
                                <p className="text-white font-bold">₱{payrollComputation.totalDeductions.toLocaleString()}</p>
                              </div>
                              <div className="p-3 bg-orange-500/10 rounded border border-orange-500/30">
                                <p className="text-orange-400 text-xs mb-1">Deferred from 1st-15th</p>
                                <p className="text-white font-bold">₱{deferredFromPrevious.toLocaleString()}</p>
                              </div>
                              <div className="p-3 bg-red-500/10 rounded border border-red-500/30">
                                <p className="text-red-400 text-xs mb-1">Projected Net Pay</p>
                                <p className="text-red-400 font-bold">-₱{deficit.toLocaleString()}</p>
                              </div>
                            </div>
                            <div className="p-3 bg-yellow-500/10 rounded border border-yellow-500/30">
                              <p className="text-yellow-400 font-semibold text-sm mb-1">
                                📋 Recommendation: Employee needs to work at least {daysNeeded} more day{daysNeeded > 1 ? 's' : ''} to avoid suspension
                              </p>
                              <p className="text-gray-400 text-xs">
                                Daily Rate: ₱{dailyRate.toLocaleString()} × {daysNeeded} days = ₱{(dailyRate * daysNeeded).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }
                })()}

                {/* ✅ DEBUGGING PANEL - SHOW CALCULATIONS */}
                {showDebugPanel && (
                <div className="mb-6 p-4 bg-yellow-500/10 border-2 border-yellow-500/40 rounded-xl">
                  <h4 className="text-yellow-400 font-bold mb-3">🔍 DEBUG: Payroll Calculation Breakdown</h4>
                  
                  {/* Absent Deduction Debug */}
                  <div className="mb-4 p-3 bg-gray-900/50 rounded-lg">
                    <p className="text-white font-semibold mb-2">📅 Absent Deduction Logic:</p>
                    {(() => {
                      const periodAttendance = attendanceRecords.filter(r => r.timeIn);
                      
                      if (periodAttendance.length === 0) {
                        return <p className="text-red-400 text-sm">❌ NO ATTENDANCE IN THIS PERIOD</p>;
                      }
                      
                      const sortedAttendance = periodAttendance.sort((a, b) => 
                        new Date(a.date).getTime() - new Date(b.date).getTime()
                      );
                      
                      const firstWorkDate = new Date(sortedAttendance[0].date);
                      const lastWorkDate = new Date(sortedAttendance[sortedAttendance.length - 1].date);
                      
                      // Calculate period dates
                      let periodStart = new Date(dtrYear, dtrMonth, 1);
                      let periodEnd = new Date(dtrYear, dtrMonth + 1, 0);
                      
                      if (cutoffPeriod === 'first-half') {
                        periodEnd = new Date(dtrYear, dtrMonth, 15);
                      } else if (cutoffPeriod === 'second-half') {
                        periodStart = new Date(dtrYear, dtrMonth, 16);
                      }
                      
                      // Count expected working days BETWEEN first and last work date
                      let expectedWorkingDays = 0;
                      const tempDate = new Date(firstWorkDate);
                      
                      while (tempDate <= lastWorkDate) {
                        const dayOfWeek = tempDate.getDay();
                        const dayName = getDayNameFromNumber(dayOfWeek);
                        const employeeRestDays = getEmployeeDayOffs(selectedEmployee.id);
                        
                        if (!employeeRestDays.includes(dayName)) {
                          expectedWorkingDays++;
                        }
                        
                        tempDate.setDate(tempDate.getDate() + 1);
                      }
                      
                      // ✅ FIX: Count UNIQUE dates, not total records (for double shift scenarios)
                      const daysPresent = new Set(periodAttendance.map(r => r.date)).size;
                      const absentDays = Math.max(0, expectedWorkingDays - daysPresent);
                      
                      // ✅ DYNAMIC DAILY RATE based on employee's actual working days per month
                      const payrollYear = periodStart.getFullYear();
                      const payrollMonth = periodStart.getMonth() + 1;
                      
                      // Calculate full month working days (for rate calculation)
                      const workingDaysInFullMonth = calculateWorkingDaysInMonth(payrollYear, payrollMonth, selectedEmployee.id);
                      
                      let workingDaysInCutoff = 26;
                      let basicPayForPeriod = selectedEmployee.salary;
                      
                      if (cutoffPeriod === 'full-month') {
                        workingDaysInCutoff = calculateWorkingDaysInMonth(payrollYear, payrollMonth, selectedEmployee.id);
                        basicPayForPeriod = selectedEmployee.salary;
                      } else if (cutoffPeriod === 'first-half') {
                        // ✅ Calculate based on actual working days in first half
                        workingDaysInCutoff = calculateWorkingDaysForCutoff(payrollYear, payrollMonth, '1st-cutoff', selectedEmployee.id);
                        const dailyRateForBasic = selectedEmployee.salary / workingDaysInFullMonth;
                        basicPayForPeriod = dailyRateForBasic * workingDaysInCutoff;
                        
                        // ✅ Add rounding adjustment
                        const workingDaysSecondHalf = calculateWorkingDaysForCutoff(payrollYear, payrollMonth, '2nd-cutoff', selectedEmployee.id);
                        const firstHalfPay = dailyRateForBasic * workingDaysInCutoff;
                        const secondHalfPay = dailyRateForBasic * workingDaysSecondHalf;
                        const roundingDifference = selectedEmployee.salary - (firstHalfPay + secondHalfPay);
                        basicPayForPeriod += roundingDifference / 2;
                      } else if (cutoffPeriod === 'second-half') {
                        // ✅ Calculate based on actual working days in second half
                        workingDaysInCutoff = calculateWorkingDaysForCutoff(payrollYear, payrollMonth, '2nd-cutoff', selectedEmployee.id);
                        const dailyRateForBasic = selectedEmployee.salary / workingDaysInFullMonth;
                        basicPayForPeriod = dailyRateForBasic * workingDaysInCutoff;
                        
                        // ✅ Add rounding adjustment
                        const workingDaysFirstHalf = calculateWorkingDaysForCutoff(payrollYear, payrollMonth, '1st-cutoff', selectedEmployee.id);
                        const firstHalfPay = dailyRateForBasic * workingDaysFirstHalf;
                        const secondHalfPay = dailyRateForBasic * workingDaysInCutoff;
                        const roundingDifference = selectedEmployee.salary - (firstHalfPay + secondHalfPay);
                        basicPayForPeriod += roundingDifference / 2;
                      }
                      
                      // ALWAYS use full month working days for daily rate (for consistent deductions)
                      const dailyRate = selectedEmployee.salary / workingDaysInFullMonth;
                      const workingDaysExplanation = getWorkingDaysExplanation(payrollYear, payrollMonth, selectedEmployee.id);
                      
                      return (
                        <div className="space-y-1 text-sm">
                          <p className="text-gray-300">
                            <span className="text-blue-400">Payroll Period:</span> {formatDateLocal(periodStart)} to {formatDateLocal(periodEnd)}
                          </p>
                          <p className="text-gray-300">
                            <span className="text-blue-400">First Work Date in Period:</span> {formatDateLocal(firstWorkDate)}
                          </p>
                          <p className="text-gray-300">
                            <span className="text-blue-400">Last Work Date in Period:</span> {formatDateLocal(lastWorkDate)}
                          </p>
                          
                          <div className="mt-2 pt-2 border-t border-gray-700">
                            <p className="text-yellow-400 font-semibold mb-1">Calculation:</p>
                            <p className="text-gray-300 pl-3">
                              Monthly Salary: <span className="text-white font-bold">₱{selectedEmployee.salary.toLocaleString()}</span>
                            </p>
                            <p className="text-gray-300 pl-3">
                              Basic Pay for Period: <span className="text-white font-bold">₱{basicPayForPeriod.toLocaleString()}</span> 
                              {cutoffPeriod !== 'full-month' && <span className="text-gray-400 text-xs ml-1">(₱{selectedEmployee.salary.toLocaleString()} ÷ 2)</span>}
                            </p>
                            <p className="text-gray-300 pl-3">
                              Working Days in Cutoff Period: <span className="text-white font-bold">{workingDaysInCutoff}</span>
                            </p>
                            <p className="text-gray-300 pl-3">
                              Working Days in Full Month: <span className="text-white font-bold">{workingDaysInFullMonth}</span> <span className="text-blue-400 text-xs">(used for rate calculation)</span>
                            </p>
                            <p className="text-green-400 text-xs pl-3 italic">
                              {workingDaysExplanation}
                            </p>
                            <p className="text-gray-300 pl-3">
                              Daily Rate: <span className="text-white font-bold">₱{dailyRate.toFixed(2)}</span> 
                              <span className="text-gray-400 text-xs ml-1">(₱{selectedEmployee.salary.toLocaleString()} ÷ {workingDaysInFullMonth} full month days)</span>
                            </p>
                            <p className="text-gray-300 pl-3 mt-2 pt-2 border-t border-gray-700">
                              Expected Working Days (between first & last work): <span className="text-white font-bold">{expectedWorkingDays}</span>
                            </p>
                            <p className="text-gray-300 pl-3">
                              Days Present: <span className="text-white font-bold">{daysPresent}</span>
                            </p>
                            <p className="text-gray-300 pl-3">
                              Absent Days: <span className="text-white font-bold">{absentDays}</span>
                            </p>
                          </div>
                          
                          <p className={`font-bold mt-2 ${payrollComputation.absentDeductions === 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {payrollComputation.absentDeductions === 0 ? '✅' : '⚠️'} Absent Deduction: ₱{payrollComputation.absentDeductions.toFixed(2)}
                            {absentDays > 0 && (
                              <span className="text-gray-400 text-xs ml-2">({absentDays} days × ₱{dailyRate.toFixed(2)})</span>
                            )}
                          </p>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Government Deductions Debug */}
                  <div className="mb-4 p-3 bg-gray-900/50 rounded-lg">
                    <p className="text-white font-semibold mb-2">💰 Government Deductions Logic:</p>
                    {(() => {
                      const hasAttendance = attendanceRecords.filter(r => r.timeIn).length > 0;
                      const actualDaysWorked = attendanceRecords.filter(r => r.timeIn).length;
                      
                      if (!hasAttendance) {
                        return (
                          <div className="space-y-1 text-sm">
                            <p className="text-red-400 font-bold">❌ NO ATTENDANCE = ₱0 DEDUCTIONS</p>
                            <p className="text-gray-400">Government deductions only apply when employee has worked</p>
                          </div>
                        );
                      }
                      
                      const monthlyDeductions = calculateAllGovernmentDeductions(selectedEmployee.salary);
                      
                      // ✅ ADJUSTED: Use 13 for semi-monthly, 26 for full-month
                      const STANDARD_WORKING_DAYS = cutoffPeriod === 'full-month' ? 26 : 13;
                      
                      const dailySSS = monthlyDeductions.sss.employeeShare / STANDARD_WORKING_DAYS;
                      const dailyPhilHealth = monthlyDeductions.philhealth.employeeShare / STANDARD_WORKING_DAYS;
                      const dailyPagIbig = monthlyDeductions.pagibig.employeeContribution / STANDARD_WORKING_DAYS;
                      const dailyWithholdingTax = monthlyDeductions.tax / STANDARD_WORKING_DAYS;
                      
                      return (
                        <div className="space-y-2 text-sm">
                          <p className="text-gray-300">
                            <span className="text-purple-400">Monthly Salary:</span> ₱{selectedEmployee.salary.toLocaleString()}
                          </p>
                          <p className="text-gray-300">
                            <span className="text-purple-400">Days Worked:</span> {actualDaysWorked} days
                          </p>
                          
                          <div className="mt-3 space-y-1 border-t border-gray-700 pt-2">
                            <p className="text-yellow-400 font-semibold">Daily Rates (Monthly ÷ {STANDARD_WORKING_DAYS}):</p>
                            <p className="text-gray-300 pl-3">
                              SSS: ₱{monthlyDeductions.sss.employeeShare.toFixed(2)} ÷ {STANDARD_WORKING_DAYS} = <span className="text-green-400 font-bold">₱{dailySSS.toFixed(2)}/day</span>
                            </p>
                            <p className="text-gray-300 pl-3">
                              PhilHealth: ₱{monthlyDeductions.philhealth.employeeShare.toFixed(2)} ÷ {STANDARD_WORKING_DAYS} = <span className="text-green-400 font-bold">₱{dailyPhilHealth.toFixed(2)}/day</span>
                            </p>
                            <p className="text-gray-300 pl-3">
                              Pag-IBIG: ₱{monthlyDeductions.pagibig.employeeContribution.toFixed(2)} ÷ {STANDARD_WORKING_DAYS} = <span className="text-green-400 font-bold">₱{dailyPagIbig.toFixed(2)}/day</span>
                            </p>
                            <p className="text-gray-300 pl-3">
                              Withholding Tax: ₱{monthlyDeductions.tax.toFixed(2)} ÷ {STANDARD_WORKING_DAYS} = <span className="text-green-400 font-bold">₱{dailyWithholdingTax.toFixed(2)}/day</span>
                            </p>
                          </div>
                          
                          <div className="mt-3 space-y-1 border-t border-gray-700 pt-2">
                            <p className="text-yellow-400 font-semibold">Actual Deductions ({actualDaysWorked} day × Daily Rate):</p>
                            <p className="text-gray-300 pl-3">
                              SSS: ₱{dailySSS.toFixed(2)} × {actualDaysWorked} = <span className="text-green-400 font-bold">₱{payrollComputation.sssContribution.toFixed(2)}</span>
                            </p>
                            <p className="text-gray-300 pl-3">
                              PhilHealth: ₱{dailyPhilHealth.toFixed(2)} × {actualDaysWorked} = <span className="text-green-400 font-bold">₱{payrollComputation.philHealthContribution.toFixed(2)}</span>
                            </p>
                            <p className="text-gray-300 pl-3">
                              Pag-IBIG: ₱{dailyPagIbig.toFixed(2)} × {actualDaysWorked} = <span className="text-green-400 font-bold">₱{payrollComputation.pagIbigContribution.toFixed(2)}</span>
                            </p>
                            <p className="text-gray-300 pl-3">
                              Withholding Tax: ₱{dailyWithholdingTax.toFixed(2)} × {actualDaysWorked} = <span className="text-green-400 font-bold">₱{payrollComputation.withholdingTax.toFixed(2)}</span>
                            </p>
                          </div>
                          
                          <div className="mt-3 p-2 bg-green-500/20 border border-green-500/40 rounded">
                            <p className="text-green-400 font-bold">
                              ✅ TOTAL DEDUCTIONS: ₱{payrollComputation.totalDeductions.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
                )}

                {/* ✅ LEAVE STATUS BANNER */}
                {payrollComputation.isOnLeave && (
                  <div className={`mb-6 p-4 rounded-xl border-2 ${ 
                    payrollComputation.deductionsSuspended 
                      ? 'bg-pink-500/10 border-pink-500/40' 
                      : 'bg-blue-500/10 border-blue-500/40'
                  }`}>
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${
                        payrollComputation.deductionsSuspended 
                          ? 'bg-pink-500/20' 
                          : 'bg-blue-500/20'
                      }`}>
                        <CalendarDays className={`w-5 h-5 ${
                          payrollComputation.deductionsSuspended 
                            ? 'text-pink-400' 
                            : 'text-blue-400'
                        }`} />
                      </div>
                      <div className="flex-1">
                        <h4 className={`font-semibold mb-1 ${
                          payrollComputation.deductionsSuspended 
                            ? 'text-pink-400' 
                            : 'text-blue-400'
                        }`}>
                          🏖️ ON LEAVE - {payrollComputation.leaveType}
                        </h4>
                        <p className="text-gray-300 text-sm mb-2">
                          Employee is currently on approved leave during this payroll period
                        </p>
                        {/* ✅ LEAVE DATE RANGE */}
                        <div className="flex items-center gap-2 mb-3">
                          <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                            payrollComputation.deductionsSuspended 
                              ? 'bg-pink-500/20 text-pink-300' 
                              : 'bg-blue-500/20 text-blue-300'
                          }`}>
                            📅 {payrollComputation.leaveStartDate && new Date(payrollComputation.leaveStartDate).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric', 
                              year: 'numeric' 
                            })}
                            {' → '}
                            {payrollComputation.leaveEndDate && new Date(payrollComputation.leaveEndDate).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric', 
                              year: 'numeric' 
                            })}
                          </span>
                        </div>
                        {payrollComputation.deductionsSuspended && (
                          <div className="bg-pink-500/20 border border-pink-500/30 rounded-lg p-3 mt-2">
                            <p className="text-pink-400 text-sm font-semibold mb-1">
                              ⚠️ Deduction Suspension Management ACTIVE
                            </p>
                            <p className="text-gray-300 text-xs">
                              Government deductions (SSS, PhilHealth, Pag-IBIG, Withholding Tax) are <strong>SUSPENDED</strong> to prevent negative payroll. 
                              This is automatically applied for Maternity Leave periods.
                            </p>
                            <div className="mt-2 flex items-center gap-2 text-xs">
                              <span className="px-2 py-1 bg-pink-500/30 text-pink-300 rounded">SSS: ₱0</span>
                              <span className="px-2 py-1 bg-pink-500/30 text-pink-300 rounded">PhilHealth: ₱0</span>
                              <span className="px-2 py-1 bg-pink-500/30 text-pink-300 rounded">Pag-IBIG: ₱0</span>
                              <span className="px-2 py-1 bg-pink-500/30 text-pink-300 rounded">Tax: ₱0</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Earnings */}
                <div className="mb-6">
                  <h4 className="text-green-400 text-sm mb-3">EARNINGS</h4>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between p-3 bg-gray-800/50 rounded-lg">
                      <span className="text-gray-400 text-sm">Basic Pay</span>
                      <span className="text-white">₱{payrollComputation.basicPay.toLocaleString()}</span>
                    </div>
                    <div className={`p-3 rounded-lg ${
                      payrollComputation.overtimeStatus === 'paid'
                        ? 'bg-green-500/10 border border-green-500/30'
                        : payrollComputation.overtimeStatus === 'rejected'
                        ? 'bg-red-500/10 border border-red-500/30'
                        : payrollComputation.overtimeStatus === 'pending' 
                        ? 'bg-yellow-500/10 border border-yellow-500/30' 
                        : 'bg-gray-800/50'
                    }`}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-gray-400 text-sm">Overtime Pay</span>
                            {payrollComputation.overtimeStatus === 'auto-approved' && (
                              <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded border border-green-500/30">
                                ✓ AUTO-APPROVED
                              </span>
                            )}
                            {payrollComputation.overtimeStatus === 'paid' && (
                              <span className="px-2 py-0.5 bg-green-500/20 text-green-300 text-xs rounded border border-green-500/40 font-medium">
                                ✅ PAID
                              </span>
                            )}
                            {payrollComputation.overtimeStatus === 'approved' && (
                              <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-xs rounded border border-blue-500/30">
                                ✓ APPROVED
                              </span>
                            )}
                            {payrollComputation.overtimeStatus === 'rejected' && (
                              <span className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded border border-red-500/30">
                                ✕ REJECTED
                              </span>
                            )}
                            {payrollComputation.overtimeStatus === 'pending' && (
                              <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs rounded border border-yellow-500/30">
                                ⚠️ PENDING
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-gray-500 space-y-0.5">
                            {payrollComputation.overtimeStatus === 'paid' && payrollComputation.overtimeApprovedHours > 0 && (
                              <div className="text-green-400">✅ Paid: {payrollComputation.overtimeApprovedHours.toFixed(2)}h</div>
                            )}
                            {payrollComputation.overtimeStatus === 'approved' && payrollComputation.overtimeApprovedHours > 0 && (
                              <div>✓ Approved: {payrollComputation.overtimeApprovedHours.toFixed(2)}h</div>
                            )}
                            {payrollComputation.overtimePendingHours > 0 && (
                              <div className="text-yellow-400">⚠️ Pending: {payrollComputation.overtimePendingHours.toFixed(2)}h (₱0 - Not paid)</div>
                            )}
                            {payrollComputation.overtimeRejectedHours > 0 && (
                              <div className="text-red-400">✕ Rejected: {payrollComputation.overtimeRejectedHours.toFixed(2)}h (₱0 - Not paid)</div>
                            )}
                            <div className="text-[rgb(179,179,179)]">Total OT from DTR: {payrollComputation.overtimeHours.toFixed(2)}h</div>
                          </div>
                        </div>
                        <span className={`${
                          payrollComputation.overtimeStatus === 'rejected'
                            ? 'text-red-400'
                            : payrollComputation.overtimeStatus === 'pending' 
                            ? 'text-yellow-400'
                            : payrollComputation.overtimeStatus === 'paid'
                            ? 'text-green-400'
                            : 'text-white'
                        }`}>
                          ₱{payrollComputation.overtimePay.toLocaleString()}
                        </span>
                      </div>
                      {payrollComputation.overtimeStatus === 'paid' && payrollComputation.overtimeApprovedHours > 0 && (
                        <div className="mt-2 pt-2 border-t border-green-500/20">
                          <p className="text-green-400 text-xs">
                            ✅ OT has been approved by HR and marked as PAID - Amount: ₱{payrollComputation.overtimePay.toFixed(2)}
                          </p>
                        </div>
                      )}
                      {payrollComputation.overtimePendingHours > 0 && (
                        <div className="mt-2 pt-2 border-t border-yellow-500/20">
                          <p className="text-yellow-400 text-xs">
                            ⚠️ Employee needs to file OT request to get paid for {payrollComputation.overtimePendingHours.toFixed(2)}h OT
                          </p>
                        </div>
                      )}
                      {payrollComputation.overtimeRejectedHours > 0 && (
                        <div className="mt-2 pt-2 border-t border-red-500/20">
                          <p className="text-red-400 text-xs">
                            ✕ OT request has been REJECTED by HR - {payrollComputation.overtimeRejectedHours.toFixed(2)}h will NOT be paid
                          </p>
                        </div>
                      )}
                    </div>
                    {/* ✅ HIDE Night Differential if consolidated into Rest Day Pay */}
                    {(payrollComputation.restDayPay || 0) === 0 && (
                      <div className="flex justify-between p-3 bg-gray-800/50 rounded-lg">
                        <span className="text-gray-400 text-sm">Night Differential</span>
                        <span className="text-white">₱{formatCurrency(payrollComputation.nightDiffPay)}</span>
                      </div>
                    )}
                    {/* ✅ HIDE Holiday Pay if consolidated into Rest Day Pay */}
                    {(payrollComputation.restDayPay || 0) === 0 && (
                      <div className="flex justify-between p-3 bg-gray-800/50 rounded-lg">
                        <span className="text-gray-400 text-sm">Holiday Pay</span>
                        <span className="text-white">₱{payrollComputation.holidayPay.toLocaleString()}</span>
                      </div>
                    )}
                    {/* ✅ LEAVE PAY - Always show (not consolidated) */}
                    <div className="flex justify-between p-3 bg-gray-800/50 rounded-lg">
                      <span className="text-gray-400 text-sm">Leave Pay</span>
                      <span className="text-white">₱{(payrollComputation.leavePay || 0).toLocaleString()}</span>
                    </div>
                    {/* ✅ ADDITIONAL SHIFT PAY */}
                    {(payrollComputation.additionalShiftCount || 0) > 0 && (
                      <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className="text-gray-400 text-sm">Additional Shift Pay</span>
                            <div className="text-xs text-purple-400 mt-0.5">
                              {payrollComputation.additionalShiftCount} additional shift(s)
                            </div>
                          </div>
                          <span className="text-white font-semibold">₱{formatCurrency(payrollComputation.additionalShiftPay || 0)}</span>
                        </div>
                        {/* Breakdown */}
                        <div className="pt-2 border-t border-purple-500/20 space-y-1 text-xs">
                          {(payrollComputation.additionalShiftBasePay || 0) > 0 && (
                            <div className="flex justify-between text-gray-400">
                              <span>Base Pay</span>
                              <span>₱{formatCurrency(payrollComputation.additionalShiftBasePay || 0)}</span>
                            </div>
                          )}
                          {(payrollComputation.additionalShiftHolidayPay || 0) > 0 && (
                            <div className="flex justify-between text-green-300">
                              <span>+ Holiday Pay</span>
                              <span>₱{formatCurrency(payrollComputation.additionalShiftHolidayPay || 0)}</span>
                            </div>
                          )}
                          {(payrollComputation.additionalShiftNightDiff || 0) > 0 && (
                            <div className="flex justify-between text-purple-300">
                              <span>+ Night Differential (10%)</span>
                              <span>₱{formatCurrency(payrollComputation.additionalShiftNightDiff || 0)}</span>
                            </div>
                          )}
                          {(payrollComputation.additionalShiftOvertimePay || 0) > 0 && (
                            <div className="flex justify-between text-blue-300">
                              <span>+ Overtime Pay</span>
                              <span>₱{formatCurrency(payrollComputation.additionalShiftOvertimePay || 0)}</span>
                            </div>
                          )}
                          {(payrollComputation.additionalShiftLateDeductions || 0) > 0 && (
                            <div className="flex justify-between text-red-400">
                              <span>- Late Deductions</span>
                              <span>-₱{formatCurrency(payrollComputation.additionalShiftLateDeductions || 0)}</span>
                            </div>
                          )}
                          {(payrollComputation.additionalShiftUndertimeDeductions || 0) > 0 && (
                            <div className="flex justify-between text-red-400">
                              <span>- Undertime Deductions</span>
                              <span>-₱{formatCurrency(payrollComputation.additionalShiftUndertimeDeductions || 0)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    {(payrollComputation.restDayPay || 0) > 0 && (
                      <div className="flex justify-between p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                        <div>
                          <span className="text-gray-400 text-sm">Rest Day Pay</span>
                          <div className="text-xs text-purple-400 mt-0.5">
                            {payrollComputation.restDayType === 'regular_holiday' 
                              ? payrollComputation.restDayHasNightShift
                                ? 'Daily Rate × 2.86 (RH + RD + ND: 2.60 × 1.10)'
                                : 'Daily Rate × 2.60 (Regular Holiday on Rest Day)'
                              : payrollComputation.restDayType === 'special_holiday'
                              ? payrollComputation.restDayHasNightShift
                                ? 'Daily Rate × 1.65 (SH + RD + ND: 1.50 × 1.10)'
                                : 'Daily Rate × 1.50 (Special Holiday on Rest Day)'
                              : payrollComputation.restDayHasNightShift
                                ? 'Daily Rate × 1.43 (RD + ND: 1.30 × 1.10)'
                                : 'Daily Rate × 1.30 (Regular Rest Day)'}
                          </div>
                        </div>
                        <span className="text-white font-semibold">₱{formatCurrency(payrollComputation.restDayPay || 0)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Deductions */}
                <div className="mb-6">
                  {/* ✅ DEFERRED DEDUCTIONS WARNING BANNER */}
                  {payrollComputation.hasDeferred && (
                    <div className="mb-4 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-yellow-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-yellow-400 text-xs">⚠</span>
                        </div>
                        <div>
                          <h5 className="text-yellow-400 font-semibold mb-1">
                            Deferred Deductions Notice
                          </h5>
                          <p className="text-gray-300 text-sm">
                            Government deductions (₱{formatCurrency(payrollComputation.deferredDeductions.total)}) 
                            have been deferred due to insufficient gross pay. 
                            These will be applied to your next available payroll period.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-red-400 text-sm">DEDUCTIONS</h4>
                    <button
                      onClick={() => {
                        if (!selectedEmployee) return;
                        
                        const attendance = JSON.parse(localStorage.getItem('attendance') || '[]');
                        const employeeAttendance = attendance.filter((a: any) => a.employeeId === selectedEmployee.id);
                        
                        // Calculate date range
                        let startDate: string, endDate: string;
                        if (cutoffPeriod === 'first-half') {
                          startDate = `${dtrYear}-${String(dtrMonth + 1).padStart(2, '0')}-01`;
                          endDate = `${dtrYear}-${String(dtrMonth + 1).padStart(2, '0')}-15`;
                        } else if (cutoffPeriod === 'second-half') {
                          startDate = `${dtrYear}-${String(dtrMonth + 1).padStart(2, '0')}-16`;
                          const lastDay = new Date(dtrYear, dtrMonth + 1, 0).getDate();
                          endDate = `${dtrYear}-${String(dtrMonth + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
                        } else {
                          startDate = `${dtrYear}-${String(dtrMonth + 1).padStart(2, '0')}-01`;
                          const lastDay = new Date(dtrYear, dtrMonth + 1, 0).getDate();
                          endDate = `${dtrYear}-${String(dtrMonth + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
                        }
                        
                        const periodAttendance = employeeAttendance.filter((a: any) => 
                          a.date >= startDate && a.date <= endDate && a.timeIn
                        );
                        
                        // Separate primary and additional shifts
                        const primaryShifts = periodAttendance.filter((a: any) => !a.isAdditionalShift);
                        const additionalShifts = periodAttendance.filter((a: any) => a.isAdditionalShift);
                        
                        // Calculate late/UT for each
                        const hourlyRate = payrollComputation?.hourlyRate || 0;
                        
                        const primaryLateUT = calculateLateAndUndertimeDeductions(
                          selectedEmployee.id, 
                          startDate, 
                          endDate, 
                          hourlyRate, 
                          true // exclude additional
                        );
                        
                        const additionalLateUT = calculateLateAndUndertimeDeductions(
                          selectedEmployee.id, 
                          startDate, 
                          endDate, 
                          hourlyRate, 
                          false // include all
                        );
                        
                        setLateUTDebugInfo({
                          periodAttendance,
                          primaryShifts,
                          additionalShifts,
                          primaryLateUT,
                          additionalLateUT,
                          hourlyRate,
                          startDate,
                          endDate,
                          currentDeductions: {
                            late: payrollComputation?.lateDeductions || 0,
                            undertime: payrollComputation?.undertimeDeductions || 0,
                            additionalLate: payrollComputation?.additionalShiftLateDeductions || 0,
                            additionalUT: payrollComputation?.additionalShiftUndertimeDeductions || 0
                          }
                        });
                        
                        setShowLateUTDebugPanel(true);
                      }}
                      className="px-2 py-1 bg-purple-500/20 text-purple-400 border border-purple-500/40 rounded text-xs hover:bg-purple-500/30 transition-colors"
                    >
                      🔍 Debug Late/UT
                    </button>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="p-3 bg-gray-800/50 rounded-lg">
                      <div className="flex justify-between">
                        <span className="text-gray-400 text-sm">Late Deductions</span>
                        <span className="text-red-400">-₱{formatCurrency(payrollComputation.lateDeductions)}</span>
                      </div>
                      {(() => {
                        const lateResult = calculateLateAndUndertimeDeductions(
                          selectedEmployee!.id,
                          `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${cutoffPeriod === 'first-half' ? '01' : cutoffPeriod === 'second-half' ? '16' : '01'}`,
                          `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${cutoffPeriod === 'first-half' ? '15' : cutoffPeriod === 'second-half' ? String(new Date(selectedYear, selectedMonth + 1, 0).getDate()).padStart(2, '0') : String(new Date(selectedYear, selectedMonth + 1, 0).getDate()).padStart(2, '0')}`,
                          payrollComputation.hourlyRate,
                          true  // ✅ EXCLUDE additional shifts from calculation
                        );
                        const hourlyRate = payrollComputation.hourlyRate;
                        
                        if (lateResult.lateMinutes > 0) {
                          const minuteRate = hourlyRate / 60;
                          return (
                            <div className="text-xs text-gray-500 mt-1">
                              {lateResult.lateMinutes} mins × ₱{minuteRate.toFixed(2)} = ₱{payrollComputation.lateDeductions.toFixed(2)}
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                    <div className="p-3 bg-gray-800/50 rounded-lg">
                      <div className="flex justify-between">
                        <span className="text-gray-400 text-sm">
                          Undertime Deductions
                          {payrollComputation.undertimeHours > 0 && (
                            <span className="text-xs text-gray-500 ml-1">
                              ({payrollComputation.undertimeHours.toFixed(2)}h)
                            </span>
                          )}
                        </span>
                        <span className="text-red-400">-₱{formatCurrency(payrollComputation.undertimeDeductions)}</span>
                      </div>
                      {(() => {
                        const lateResult = calculateLateAndUndertimeDeductions(
                          selectedEmployee!.id,
                          `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${cutoffPeriod === 'first-half' ? '01' : cutoffPeriod === 'second-half' ? '16' : '01'}`,
                          `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${cutoffPeriod === 'first-half' ? '15' : cutoffPeriod === 'second-half' ? String(new Date(selectedYear, selectedMonth + 1, 0).getDate()).padStart(2, '0') : String(new Date(selectedYear, selectedMonth + 1, 0).getDate()).padStart(2, '0')}`,
                          payrollComputation.hourlyRate,
                          true  // ✅ EXCLUDE additional shifts from calculation
                        );
                        const hourlyRate = payrollComputation.hourlyRate;
                        const minuteRate = hourlyRate / 60;
                        
                        if (lateResult.undertimeMinutes > 0) {
                          return (
                            <div className="text-xs text-gray-500 mt-1">
                              {lateResult.undertimeMinutes} mins × ₱{minuteRate.toFixed(2)} = ₱{payrollComputation.undertimeDeductions.toFixed(2)}
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                    <div className="flex justify-between p-3 bg-gray-800/50 rounded-lg">
                      <span className="text-gray-400 text-sm">Absent Deductions</span>
                      <span className="text-red-400">-₱{formatCurrency(payrollComputation.absentDeductions)}</span>
                    </div>
                    {/* ✅ GOVERNMENT DEDUCTIONS - Show Applied vs Deferred */}
                    <div className={`p-3 rounded-lg ${payrollComputation.hasDeferred ? 'bg-yellow-500/5 border border-yellow-500/20' : 'bg-gray-800/50'}`}>
                      <div className="flex justify-between">
                        <span className="text-gray-400 text-sm">SSS Contribution</span>
                        <span className={payrollComputation.hasDeferred ? 'text-yellow-400' : 'text-red-400'}>
                          {payrollComputation.hasDeferred ? '⚠' : '-'}₱{formatCurrency(payrollComputation.appliedDeductions.sss)}
                        </span>
                      </div>
                      {payrollComputation.hasDeferred && payrollComputation.deferredDeductions.sss > 0 && (
                        <div className="mt-1 pt-1 border-t border-yellow-500/20">
                          <div className="flex justify-between text-xs">
                            <span className="text-yellow-400/70">Deferred to next period:</span>
                            <span className="text-yellow-400/70">₱{formatCurrency(payrollComputation.deferredDeductions.sss)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className={`p-3 rounded-lg ${payrollComputation.hasDeferred ? 'bg-yellow-500/5 border border-yellow-500/20' : 'bg-gray-800/50'}`}>
                      <div className="flex justify-between">
                        <span className="text-gray-400 text-sm">PhilHealth Contribution</span>
                        <span className={payrollComputation.hasDeferred ? 'text-yellow-400' : 'text-red-400'}>
                          {payrollComputation.hasDeferred ? '⚠' : '-'}₱{formatCurrency(payrollComputation.appliedDeductions.philhealth)}
                        </span>
                      </div>
                      {payrollComputation.hasDeferred && payrollComputation.deferredDeductions.philhealth > 0 && (
                        <div className="mt-1 pt-1 border-t border-yellow-500/20">
                          <div className="flex justify-between text-xs">
                            <span className="text-yellow-400/70">Deferred to next period:</span>
                            <span className="text-yellow-400/70">₱{formatCurrency(payrollComputation.deferredDeductions.philhealth)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className={`p-3 rounded-lg ${payrollComputation.hasDeferred ? 'bg-yellow-500/5 border border-yellow-500/20' : 'bg-gray-800/50'}`}>
                      <div className="flex justify-between">
                        <span className="text-gray-400 text-sm">Pag-IBIG Contribution</span>
                        <span className={payrollComputation.hasDeferred ? 'text-yellow-400' : 'text-red-400'}>
                          {payrollComputation.hasDeferred ? '⚠' : '-'}₱{formatCurrency(payrollComputation.appliedDeductions.pagibig)}
                        </span>
                      </div>
                      {payrollComputation.hasDeferred && payrollComputation.deferredDeductions.pagibig > 0 && (
                        <div className="mt-1 pt-1 border-t border-yellow-500/20">
                          <div className="flex justify-between text-xs">
                            <span className="text-yellow-400/70">Deferred to next period:</span>
                            <span className="text-yellow-400/70">₱{formatCurrency(payrollComputation.deferredDeductions.pagibig)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className={`p-3 rounded-lg ${payrollComputation.hasDeferred ? 'bg-yellow-500/5 border border-yellow-500/20' : 'bg-gray-800/50'}`}>
                      <div className="flex justify-between">
                        <span className="text-gray-400 text-sm">Withholding Tax</span>
                        <span className={payrollComputation.hasDeferred ? 'text-yellow-400' : 'text-red-400'}>
                          {payrollComputation.hasDeferred ? '⚠' : '-'}₱{formatCurrency(payrollComputation.appliedDeductions.withholdingTax)}
                        </span>
                      </div>
                      {payrollComputation.hasDeferred && payrollComputation.deferredDeductions.withholdingTax > 0 && (
                        <div className="mt-1 pt-1 border-t border-yellow-500/20">
                          <div className="flex justify-between text-xs">
                            <span className="text-yellow-400/70">Deferred to next period:</span>
                            <span className="text-yellow-400/70">₱{formatCurrency(payrollComputation.deferredDeductions.withholdingTax)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className={`p-3 rounded-lg ${payrollComputation.hasDeferred ? 'bg-yellow-500/5 border border-yellow-500/20' : 'bg-gray-800/50'}`}>
                      <div className="flex justify-between">
                        <span className="text-gray-400 text-sm">Loans Deductions</span>
                        <span className={payrollComputation.hasDeferred ? 'text-yellow-400' : 'text-red-400'}>
                          {payrollComputation.hasDeferred ? '⚠' : '-'}₱{formatCurrency(payrollComputation.appliedDeductions.loan)}
                        </span>
                      </div>
                      {payrollComputation.hasDeferred && payrollComputation.deferredDeductions.loan > 0 && (
                        <div className="mt-1 pt-1 border-t border-yellow-500/20">
                          <div className="flex justify-between text-xs">
                            <span className="text-yellow-400/70">Deferred to next period:</span>
                            <span className="text-yellow-400/70">₱{formatCurrency(payrollComputation.deferredDeductions.loan)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Summary */}
                <div className="space-y-3 pt-4 border-t border-gray-700">
                  <div className="flex justify-between p-4 bg-blue-500/10 rounded-lg border border-blue-500/30">
                    <span className="text-blue-400 font-semibold">Gross Pay</span>
                    <span className="text-white font-bold text-lg">₱{payrollComputation.grossPay.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between p-4 bg-red-500/10 rounded-lg border border-red-500/30">
                    <span className="text-red-400 font-semibold">Applied Deductions</span>
                    <span className="text-white font-bold text-lg">₱{payrollComputation.totalDeductions.toLocaleString()}</span>
                  </div>
                  
                  {/* ✅ DEFERRED FROM PREVIOUS PERIOD (1st-15th → 16th-End) */}
                  {(() => {
                    const periodLabel = (() => {
                      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                      const cutoffLabel = cutoffPeriod === 'first-half' ? '1-15' : '16-End';
                      const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
                      const range = cutoffPeriod === 'first-half' ? `1-15` : `16-${lastDay}`;
                      return `${monthNames[selectedMonth]} ${range}, ${selectedYear}`;
                    })();
                    
                    const deferredFromPrevious = getDeferredBalanceFromPreviousCutoff(selectedEmployee?.id || '', periodLabel);
                    
                    if (deferredFromPrevious > 0) {
                      return (
                        <div className="flex justify-between p-4 bg-orange-500/10 rounded-lg border border-orange-500/30">
                          <div>
                            <span className="text-orange-400 font-semibold">📋 Deferred from Previous Period</span>
                            <p className="text-gray-400 text-xs mt-1">Carried over from 1st-15th cutoff</p>
                          </div>
                          <span className="text-orange-400 font-bold text-lg">₱{deferredFromPrevious.toLocaleString()}</span>
                        </div>
                      );
                    }
                    return null;
                  })()}
                  
                  {/* ✅ DEFERRED BALANCE INDICATOR */}
                  {payrollComputation.hasDeferred && (
                    <div className="flex justify-between p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
                      <div>
                        <span className="text-yellow-400 font-semibold">⚠ Deferred Balance</span>
                        <p className="text-gray-400 text-xs mt-1">To be applied next period</p>
                      </div>
                      <span className="text-yellow-400 font-bold text-lg">₱{payrollComputation.deferredDeductions.total.toLocaleString()}</span>
                    </div>
                  )}
                  
                  <div className={`flex justify-between p-4 rounded-lg border ${
                    payrollComputation.netPay === 0 && payrollComputation.hasDeferred
                      ? 'bg-yellow-500/10 border-yellow-500/30'
                      : 'bg-green-500/20 border-green-500/40'
                  }`}>
                    <span className={`font-bold text-lg ${
                      payrollComputation.netPay === 0 && payrollComputation.hasDeferred
                        ? 'text-yellow-400'
                        : 'text-green-400'
                    }`}>NET PAY</span>
                    <span className={`font-bold text-2xl ${
                      payrollComputation.netPay === 0 && payrollComputation.hasDeferred
                        ? 'text-yellow-400'
                        : 'text-green-400'
                    }`}>₱{formatNetPay(payrollComputation.netPay)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Payslip Preview Modal */}
      {showPrintPreview && (
        <PayslipPreviewModal
          employee={selectedEmployee!}
          payroll={payrollComputation!}
          month={months[dtrMonth]}
          year={dtrYear}
          cutoffPeriod={cutoffPeriod}
          onClose={() => setShowPrintPreview(false)}
        />
      )}

      {/* 🔍 DEBUG PANEL MODAL */}
      {showDebugPanel && debugInfo && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-lg border border-gray-700 max-w-6xl w-full max-h-[90vh] overflow-auto">
            {/* Header */}
            <div className="sticky top-0 bg-gray-900 border-b border-gray-700 p-4 flex items-center justify-between">
              <h2 className="text-xl text-white font-semibold">🔍 Schedule Data Debugger</h2>
              <button
                onClick={() => setShowDebugPanel(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Summary */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <p className="text-xs text-gray-400 mb-1">Total Attendance</p>
                  <p className="text-2xl text-white font-bold">{debugInfo.totalAttendance}</p>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <p className="text-xs text-gray-400 mb-1">Total Schedules</p>
                  <p className="text-2xl text-white font-bold">{debugInfo.totalSchedules}</p>
                </div>
                <div className="bg-red-500/20 rounded-lg p-4 border border-red-500/40">
                  <p className="text-xs text-red-400 mb-1">Wrong Schedules Found</p>
                  <p className="text-2xl text-red-400 font-bold">{debugInfo.wrongRecords.length}</p>
                </div>
              </div>

              {/* Sample Data */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                  <h3 className="text-sm text-gray-300 font-semibold mb-3">📋 Sample Attendance Record</h3>
                  {debugInfo.sampleAttendance ? (
                    <pre className="text-xs text-gray-400 overflow-auto bg-black/30 p-3 rounded">
                      {JSON.stringify({
                        date: debugInfo.sampleAttendance.date,
                        employeeId: debugInfo.sampleAttendance.employeeId,
                        employeeName: debugInfo.sampleAttendance.employeeName,
                        shift: debugInfo.sampleAttendance.shift,
                        shiftType: debugInfo.sampleAttendance.shiftType,
                        scheduleId: debugInfo.sampleAttendance.scheduleId,
                        scheduledStart: debugInfo.sampleAttendance.scheduledStart,
                        scheduledEnd: debugInfo.sampleAttendance.scheduledEnd,
                        timeIn: debugInfo.sampleAttendance.timeIn
                      }, null, 2)}
                    </pre>
                  ) : (
                    <p className="text-xs text-gray-500">No attendance records found</p>
                  )}
                </div>

                <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                  <h3 className="text-sm text-gray-300 font-semibold mb-3">📅 Sample Schedule Record</h3>
                  {debugInfo.sampleSchedule ? (
                    <pre className="text-xs text-gray-400 overflow-auto bg-black/30 p-3 rounded">
                      {JSON.stringify({
                        id: debugInfo.sampleSchedule.id,
                        date: debugInfo.sampleSchedule.date,
                        employeeId: debugInfo.sampleSchedule.employeeId,
                        shift: debugInfo.sampleSchedule.shift,
                        shiftType: debugInfo.sampleSchedule.shiftType,
                        startTime: debugInfo.sampleSchedule.startTime,
                        endTime: debugInfo.sampleSchedule.endTime,
                        dayOff: debugInfo.sampleSchedule.dayOff
                      }, null, 2)}
                    </pre>
                  ) : (
                    <p className="text-xs text-gray-500">No schedule records found</p>
                  )}
                </div>
              </div>

              {/* Wrong Records Details */}
              {debugInfo.wrongRecords.length > 0 && (
                <div className="bg-red-500/10 rounded-lg p-4 border border-red-500/30">
                  <h3 className="text-sm text-red-400 font-semibold mb-4">⚠️ Records with Wrong Scheduled Times</h3>
                  <div className="space-y-4 max-h-96 overflow-auto">
                    {debugInfo.wrongRecords.map((item: any, index: number) => {
                      const r = item.record;
                      return (
                        <div key={index} className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <p className="text-white font-semibold">{r.employeeName}</p>
                              <p className="text-xs text-gray-400">{r.date} • {r.shift}</p>
                            </div>
                            <span className="text-xs px-2 py-1 bg-red-500/20 text-red-400 border border-red-500/30 rounded">
                              Wrong Schedule
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-4 mb-3">
                            <div>
                              <p className="text-xs text-gray-500 mb-1">Current Attendance Record:</p>
                              <div className="bg-black/30 p-2 rounded text-xs">
                                <p className="text-gray-400">scheduleId: <span className="text-yellow-400">{r.scheduleId || 'null'}</span></p>
                                <p className="text-gray-400">shiftType: <span className="text-yellow-400">{r.shiftType || 'null'}</span></p>
                                <p className="text-gray-400">shift: <span className="text-yellow-400">"{r.shift}"</span></p>
                                <p className="text-red-400 font-semibold mt-1">scheduledStart: {r.scheduledStart}</p>
                                <p className="text-red-400 font-semibold">scheduledEnd: {r.scheduledEnd}</p>
                              </div>
                            </div>

                            <div>
                              <p className="text-xs text-gray-500 mb-1">
                                {item.matchingSchedule ? '✅ Matching Schedule Found:' : '❌ No Matching Schedule'}
                              </p>
                              {item.matchingSchedule ? (
                                <div className="bg-black/30 p-2 rounded text-xs">
                                  <p className="text-gray-400">Match Method: <span className="text-green-400">{item.matchMethod}</span></p>
                                  <p className="text-gray-400">id: <span className="text-blue-400">{item.matchingSchedule.id}</span></p>
                                  <p className="text-gray-400">shiftType: <span className="text-blue-400">{item.matchingSchedule.shiftType}</span></p>
                                  <p className="text-green-400 font-semibold mt-1">startTime: {item.matchingSchedule.startTime}</p>
                                  <p className="text-green-400 font-semibold">endTime: {item.matchingSchedule.endTime}</p>
                                </div>
                              ) : (
                                <div className="bg-black/30 p-2 rounded text-xs text-gray-500">
                                  <p>No schedule found for:</p>
                                  <p>Date: {r.date}</p>
                                  <p>Employee: {r.employeeId}</p>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Candidate Schedules */}
                          {item.candidateSchedules.length > 0 && (
                            <div className="mt-3 border-t border-gray-700 pt-3">
                              <p className="text-xs text-gray-500 mb-2">All schedules for this date & employee ({item.candidateSchedules.length}):</p>
                              <div className="space-y-1">
                                {item.candidateSchedules.map((sched: any, i: number) => (
                                  <div key={i} className="text-xs bg-black/20 p-2 rounded">
                                    <span className="text-gray-400">
                                      shift: "<span className="text-blue-400">{sched.shift}</span>" 
                                      • shiftType: <span className="text-blue-400">{sched.shiftType}</span>
                                      • time: <span className="text-green-400">{sched.startTime}-{sched.endTime}</span>
                                      • dayOff: {sched.dayOff ? 'true' : 'false'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Fix Action */}
                          {item.matchingSchedule && (
                            <div className="mt-3 pt-3 border-t border-gray-700">
                              <button
                                onClick={() => {
                                  const attendance = JSON.parse(localStorage.getItem('attendance') || '[]');
                                  const attIndex = attendance.findIndex((a: any) => 
                                    a.date === r.date && 
                                    a.employeeId === r.employeeId && 
                                    a.shift === r.shift &&
                                    a.timeIn === r.timeIn
                                  );
                                  
                                  if (attIndex !== -1) {
                                    attendance[attIndex].scheduledStart = item.matchingSchedule.startTime;
                                    attendance[attIndex].scheduledEnd = item.matchingSchedule.endTime;
                                    localStorage.setItem('attendance', JSON.stringify(attendance));
                                    
                                    toast.success('Fixed! Refreshing...', {
                                      description: `${r.employeeName} - ${r.date}`
                                    });
                                    
                                    setTimeout(() => {
                                      window.location.reload();
                                    }, 1000);
                                  } else {
                                    toast.error('Record not found in attendance');
                                  }
                                }}
                                className="px-3 py-1.5 bg-green-500/20 text-green-400 border border-green-500/40 rounded text-xs hover:bg-green-500/30 transition-colors"
                              >
                                🔧 Fix This Record
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Fix All Button */}
                  {debugInfo.wrongRecords.some((r: any) => r.matchingSchedule) && (
                    <div className="mt-4 pt-4 border-t border-red-500/30">
                      <button
                        onClick={() => {
                          const attendance = JSON.parse(localStorage.getItem('attendance') || '[]');
                          let fixed = 0;
                          
                          debugInfo.wrongRecords.forEach((item: any) => {
                            if (!item.matchingSchedule) return;
                            
                            const r = item.record;
                            const attIndex = attendance.findIndex((a: any) => 
                              a.date === r.date && 
                              a.employeeId === r.employeeId && 
                              a.shift === r.shift &&
                              a.timeIn === r.timeIn
                            );
                            
                            if (attIndex !== -1) {
                              attendance[attIndex].scheduledStart = item.matchingSchedule.startTime;
                              attendance[attIndex].scheduledEnd = item.matchingSchedule.endTime;
                              fixed++;
                            }
                          });
                          
                          localStorage.setItem('attendance', JSON.stringify(attendance));
                          
                          toast.success(`Fixed ${fixed} records! Refreshing...`);
                          
                          setTimeout(() => {
                            window.location.reload();
                          }, 1500);
                        }}
                        className="w-full px-4 py-2 bg-green-500/20 text-green-400 border border-green-500/40 rounded hover:bg-green-500/30 transition-colors font-semibold"
                      >
                        🔧 Fix All {debugInfo.wrongRecords.filter((r: any) => r.matchingSchedule).length} Records
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* No Issues */}
              {debugInfo.wrongRecords.length === 0 && (
                <div className="bg-green-500/10 rounded-lg p-6 border border-green-500/30 text-center">
                  <p className="text-green-400 text-lg font-semibold">✅ All scheduled times are correct!</p>
                  <p className="text-gray-400 text-sm mt-2">No issues detected in the attendance records.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 🔍 LATE/UT DEBUG PANEL MODAL */}
      {showLateUTDebugPanel && lateUTDebugInfo && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-lg border border-gray-700 max-w-6xl w-full max-h-[90vh] overflow-auto">
            {/* Header */}
            <div className="sticky top-0 bg-gray-900 border-b border-gray-700 p-4 flex items-center justify-between">
              <h2 className="text-xl text-white font-semibold">🔍 Late & Undertime Deductions Debugger</h2>
              <button
                onClick={() => setShowLateUTDebugPanel(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Summary */}
              <div className="grid grid-cols-4 gap-4">
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <p className="text-xs text-gray-400 mb-1">Hourly Rate</p>
                  <p className="text-2xl text-white font-bold">₱{lateUTDebugInfo.hourlyRate.toFixed(2)}</p>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <p className="text-xs text-gray-400 mb-1">Primary Shifts</p>
                  <p className="text-2xl text-white font-bold">{lateUTDebugInfo.primaryShifts.length}</p>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <p className="text-xs text-gray-400 mb-1">Additional Shifts</p>
                  <p className="text-2xl text-white font-bold">{lateUTDebugInfo.additionalShifts.length}</p>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <p className="text-xs text-gray-400 mb-1">Total Records</p>
                  <p className="text-2xl text-white font-bold">{lateUTDebugInfo.periodAttendance.length}</p>
                </div>
              </div>

              {/* Current vs Expected */}
              <div className="bg-yellow-500/10 rounded-lg p-4 border border-yellow-500/30">
                <h3 className="text-yellow-400 font-semibold mb-3">⚠️ Current Deductions in Payroll</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-black/30 p-3 rounded">
                    <p className="text-xs text-gray-400 mb-2">Main Deductions (Should only be for Primary Shifts)</p>
                    <p className="text-red-400 font-semibold">Late: -₱{lateUTDebugInfo.currentDeductions.late.toFixed(2)}</p>
                    <p className="text-red-400 font-semibold">Undertime: -₱{lateUTDebugInfo.currentDeductions.undertime.toFixed(2)}</p>
                  </div>
                  <div className="bg-black/30 p-3 rounded">
                    <p className="text-xs text-gray-400 mb-2">Additional Shift Deductions</p>
                    <p className="text-red-400 font-semibold">Late: -₱{lateUTDebugInfo.currentDeductions.additionalLate.toFixed(2)}</p>
                    <p className="text-red-400 font-semibold">Undertime: -₱{lateUTDebugInfo.currentDeductions.additionalUT.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Primary Shifts Analysis */}
              <div className="bg-blue-500/10 rounded-lg p-4 border border-blue-500/30">
                <h3 className="text-blue-400 font-semibold mb-3">☀️ Primary Shifts (Day Shift)</h3>
                <div className="mb-3 grid grid-cols-2 gap-4">
                  <div className="bg-black/30 p-3 rounded">
                    <p className="text-xs text-gray-400 mb-1">Calculated Late/UT</p>
                    <p className="text-white">Late: {lateUTDebugInfo.primaryLateUT.lateMinutes} mins = ₱{lateUTDebugInfo.primaryLateUT.lateDeductions.toFixed(2)}</p>
                    <p className="text-white">UT: {lateUTDebugInfo.primaryLateUT.undertimeMinutes} mins = ₱{lateUTDebugInfo.primaryLateUT.undertimeDeductions.toFixed(2)}</p>
                  </div>
                  <div className="bg-black/30 p-3 rounded">
                    <p className="text-xs text-gray-400 mb-1">Expected in Main Deductions</p>
                    <p className="text-green-400 font-semibold">Late: ₱{lateUTDebugInfo.primaryLateUT.lateDeductions.toFixed(2)}</p>
                    <p className="text-green-400 font-semibold">UT: ₱{lateUTDebugInfo.primaryLateUT.undertimeDeductions.toFixed(2)}</p>
                  </div>
                </div>
                
                <div className="space-y-2 max-h-60 overflow-auto">
                  {lateUTDebugInfo.primaryShifts.map((record: any, i: number) => (
                    <div key={i} className="bg-black/20 p-3 rounded text-sm">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="text-white font-semibold">{record.date}</p>
                          <p className="text-xs text-gray-400">{record.shift}</p>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded ${
                          record.isAdditionalShift 
                            ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' 
                            : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                        }`}>
                          {record.isAdditionalShift ? 'Additional' : 'Primary'}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <p className="text-gray-500">Time In</p>
                          <p className="text-white">{record.timeIn || 'N/A'}</p>
                          <p className="text-gray-500 mt-1">Sched: {record.scheduledStart}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Time Out</p>
                          <p className="text-white">{record.timeOut || 'N/A'}</p>
                          <p className="text-gray-500 mt-1">Sched: {record.scheduledEnd}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Late/UT</p>
                          <p className="text-yellow-400">{record.lateMinutes || 0}m late</p>
                          <p className="text-orange-400">{record.undertimeMinutes || 0}m UT</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Additional Shifts Analysis */}
              {lateUTDebugInfo.additionalShifts.length > 0 && (
                <div className="bg-purple-500/10 rounded-lg p-4 border border-purple-500/30">
                  <h3 className="text-purple-400 font-semibold mb-3">🌙 Additional Shifts (Night Shift)</h3>
                  <div className="mb-3 grid grid-cols-2 gap-4">
                    <div className="bg-black/30 p-3 rounded">
                      <p className="text-xs text-gray-400 mb-1">Calculated Late/UT (Additional ONLY)</p>
                      <p className="text-white">Late: {(lateUTDebugInfo.additionalLateUT.lateMinutes - lateUTDebugInfo.primaryLateUT.lateMinutes)} mins</p>
                      <p className="text-white">UT: {(lateUTDebugInfo.additionalLateUT.undertimeMinutes - lateUTDebugInfo.primaryLateUT.undertimeMinutes)} mins</p>
                    </div>
                    <div className="bg-black/30 p-3 rounded">
                      <p className="text-xs text-gray-400 mb-1">Expected in Additional Shift Pay</p>
                      <p className="text-green-400 font-semibold">Late: ₱{(lateUTDebugInfo.additionalLateUT.lateDeductions - lateUTDebugInfo.primaryLateUT.lateDeductions).toFixed(2)}</p>
                      <p className="text-green-400 font-semibold">UT: ₱{(lateUTDebugInfo.additionalLateUT.undertimeDeductions - lateUTDebugInfo.primaryLateUT.undertimeDeductions).toFixed(2)}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2 max-h-60 overflow-auto">
                    {lateUTDebugInfo.additionalShifts.map((record: any, i: number) => (
                      <div key={i} className="bg-black/20 p-3 rounded text-sm">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="text-white font-semibold">{record.date}</p>
                            <p className="text-xs text-gray-400">{record.shift}</p>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded ${
                            record.isAdditionalShift 
                              ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' 
                              : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          }`}>
                            {record.isAdditionalShift ? 'Additional' : 'Primary'}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div>
                            <p className="text-gray-500">Time In</p>
                            <p className="text-white">{record.timeIn || 'N/A'}</p>
                            <p className="text-gray-500 mt-1">Sched: {record.scheduledStart}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Time Out</p>
                            <p className="text-white">{record.timeOut || 'N/A'}</p>
                            <p className="text-gray-500 mt-1">Sched: {record.scheduledEnd}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Late/UT</p>
                            <p className="text-yellow-400">{record.lateMinutes || 0}m late</p>
                            <p className="text-orange-400">{record.undertimeMinutes || 0}m UT</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Issue Detection */}
              {(() => {
                const mainShouldBe = lateUTDebugInfo.primaryLateUT.lateDeductions + lateUTDebugInfo.primaryLateUT.undertimeDeductions;
                const mainCurrently = lateUTDebugInfo.currentDeductions.late + lateUTDebugInfo.currentDeductions.undertime;
                const hasIssue = Math.abs(mainShouldBe - mainCurrently) > 0.01;
                
                if (hasIssue) {
                  return (
                    <div className="bg-red-500/10 rounded-lg p-4 border border-red-500/30">
                      <h3 className="text-red-400 font-semibold mb-3">🚨 ISSUE DETECTED</h3>
                      <p className="text-gray-300 mb-3">
                        The Main Late/Undertime Deductions are including additional shift penalties!
                      </p>
                      <div className="bg-black/30 p-3 rounded">
                        <p className="text-gray-400 text-sm">Main Deductions SHOULD BE:</p>
                        <p className="text-green-400 font-semibold">₱{mainShouldBe.toFixed(2)} (Primary shifts only)</p>
                        <p className="text-gray-400 text-sm mt-2">Main Deductions CURRENTLY:</p>
                        <p className="text-red-400 font-semibold">₱{mainCurrently.toFixed(2)} (Including additional!)</p>
                      </div>
                      <p className="text-yellow-400 text-sm mt-3">
                        💡 The `isAdditionalShift` flag might not be set correctly in the attendance records.
                      </p>
                    </div>
                  );
                } else {
                  return (
                    <div className="bg-green-500/10 rounded-lg p-4 border border-green-500/30 text-center">
                      <p className="text-green-400 font-semibold">✅ Late/UT Deductions are correctly calculated!</p>
                    </div>
                  );
                }
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmployeePayrollPage;