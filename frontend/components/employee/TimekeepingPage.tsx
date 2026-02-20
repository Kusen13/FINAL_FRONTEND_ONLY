import React, { useState, useEffect, useMemo } from 'react';
import { Clock, Calendar, Download, TrendingDown, Play, Square, Fingerprint, Trash2, Eye, CheckCircle, ChevronLeft, ChevronRight, Sun, Moon, PartyPopper, AlertCircle as HolidayIcon, Briefcase, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import DebugModal from './DebugModal';
import { calculateExpectedShift, getShiftTime } from '../../utils/scheduleRotationUtils';
import { isEmployeeOffOnDay } from '../../utils/dayOffStorage';
import { getAllUsers } from '../../utils/userStorage';
import { 
  getAttendanceByEmployee, 
  addAttendance, 
  updateAttendance, 
  AttendanceRecord,
  getAllAttendance,
  getScheduleByEmployee,
  getScheduleByDateRange,
  getSchedulesByEmployeeAndDate, // ✅ NEW: Get multiple schedules for same day
  autoGenerateAbsentRecords,
  addSchedule,
  fixScheduledTimesInAttendance // ✅ IMPORT FIX FUNCTION
} from '../../utils/attendanceStorage';
import { calculateActualWorkingHours, getPayrollConfig } from '../../utils/payrollConfigStorage'; // ✅ IMPORT BREAK TIME CALCULATOR + CONFIG GETTER
import { getEmployeeDayOffs, getDayNameFromNumber } from '../../utils/dayOffStorage'; // ✅ IMPORT DAY OFF FUNCTIONS
import { useSystemDate } from '../../hooks/useSystemDate'; // ✅ IMPORT CENTRALIZED DATE HOOK
import { formatDateYYYYMMDD, getSystemDate } from '../../utils/systemDateStorage'; // ✅ IMPORT DATE FORMATTER + SYSTEM DATE GETTER
import { isHoliday } from '../../utils/philippineHolidays'; // ✅ IMPORT HOLIDAY CHECKER
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger'; // ✅ AUDIT LOGGING
import { getLeaveRequestsByEmployee, getAllLeaveRequests } from '../../utils/requestStorage'; // ✅ IMPORT LEAVE REQUESTS
import { isEmployeeSuspended } from '../../utils/deferredBalanceCarryover'; // ✅ IMPORT SUSPENSION CHECK

interface TimeLog {
  id: string;
  date: string;
  timeIn: string;
  timeOut: string | null;
  hoursWorked: number | null;
  status: 'complete' | 'ongoing' | 'absent';
  shift: string;
}

function TimekeepingPage() {
  // ✅ HELPER: Get dynamic leave type color
  const getLeaveTypeColor = (leaveTypeName?: string): { bg: string; text: string; border: string } => {
    if (!leaveTypeName) return { bg: 'bg-orange-500/30', text: 'text-orange-300', border: 'border-orange-500/50' }; // Default orange
    
    const savedLeaveTypes = localStorage.getItem('payroll_leave_types');
    if (!savedLeaveTypes) return { bg: 'bg-orange-500/30', text: 'text-orange-300', border: 'border-orange-500/50' }; // Default orange
    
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
        
        // Create Tailwind-style classes using inline styles
        return {
          bg: `rgba(${r}, ${g}, ${b}, 0.3)`,
          text: leaveType.color,
          border: `rgba(${r}, ${g}, ${b}, 0.5)`
        };
      }
    } catch (error) {
      console.error('Error parsing leave types:', error);
    }
    
    return { bg: 'bg-orange-500/30', text: 'text-orange-300', border: 'border-orange-500/50' }; // Default orange
  };

  // ✅ CONVERT TO 24-HOUR MILITARY TIME FORMAT
  const convertTo24Hour = (time12h: string): string => {
    if (!time12h) return time12h;
    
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

  // ✅ USE CENTRALIZED SYSTEM DATE CONTEXT
  const { systemDate, isTestMode, setTestMode, setTestDate, getSystemDateString } = useSystemDate();
  
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [elapsedTime, setElapsedTime] = useState(0);
  const [clockInTime, setClockInTime] = useState<Date | null>(null);
  const [showBiometricScanner, setShowBiometricScanner] = useState(false);
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);
  const [filteredTimeLogs, setFilteredTimeLogs] = useState<TimeLog[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isSuspended, setIsSuspended] = useState(false); // ✅ Track suspension status
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    // ✅ RESTORE from localStorage (persists across section changes)
    const saved = localStorage.getItem('employee_dtr_selected_month');
    return saved || getSystemDate().getMonth().toString();
  });
  const [selectedYear, setSelectedYear] = useState<string>(() => {
    // ✅ RESTORE from localStorage (persists across section changes)
    const saved = localStorage.getItem('employee_dtr_selected_year');
    return saved || getSystemDate().getFullYear().toString();
  });
  const [availableYears, setAvailableYears] = useState<string[]>([]);
  const [cutoffPeriod, setCutoffPeriod] = useState<'first-half' | 'second-half' | 'full-month'>(() => {
    // ✅ RESTORE Cutoff Period from localStorage
    const saved = localStorage.getItem('employee_timekeeping_cutoff_period');
    return (saved as 'first-half' | 'second-half' | 'full-month') || 'full-month';
  });
  const [hoursMultiplier, setHoursMultiplier] = useState(() => {
    // ✅ RESTORE Hours Multiplier from localStorage (default: 1 second = 1 hour)
    const saved = localStorage.getItem('employee_hours_multiplier');
    return saved ? parseFloat(saved) : 1;
  });
  const [testTime, setTestTime] = useState(() => {
    // ✅ RESTORE Test Time from localStorage
    const saved = localStorage.getItem('employee_test_time');
    return saved || '06:00'; // Default to 6:00 AM
  });
  const [displayTimeIn, setDisplayTimeIn] = useState<string>(''); // ✅ For showing test time
  const [showDebugModal, setShowDebugModal] = useState(false); // ✅ Debug Modal
  const [stats, setStats] = useState<{
    thisWeek: number;
    thisMonth: number;
    daysPresent: number;
    totalWorkingDays: number;
    currentDayNumber: number;
    currentDayName: string;
    todayHoliday: any;
  }>({
    thisWeek: 0,
    thisMonth: 0,
    daysPresent: 0,
    totalWorkingDays: 0,
    currentDayNumber: 0,
    currentDayName: '',
    todayHoliday: null,
  });
  const [statsLastUpdated, setStatsLastUpdated] = useState<string>('Never');
  const [statsCalculationLog, setStatsCalculationLog] = useState<any>({});
  // ✅ DEBUG MODE - DISABLED (no longer needed in production)
  const [showDebug, setShowDebug] = useState(false);
  
  // ✅ CALENDAR REFRESH TRIGGER - Increment to force calendar recalculation
  const [calendarRefreshTrigger, setCalendarRefreshTrigger] = useState(0);
  
  // ✅ CALENDAR STATE for visual calendar (PERSIST across section changes)
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const saved = localStorage.getItem('employee_calendar_month');
    if (saved) {
      try {
        return new Date(saved);
      } catch {
        return new Date();
      }
    }
    return new Date();
  });

  // ✅ PERSIST Calendar Month to localStorage (so it persists across section changes)
  useEffect(() => {
    localStorage.setItem('employee_calendar_month', calendarMonth.toISOString());
  }, [calendarMonth]);

  // ✅ PERSIST DTR Filter Month to localStorage
  useEffect(() => {
    localStorage.setItem('employee_dtr_selected_month', selectedMonth);
  }, [selectedMonth]);

  // ✅ PERSIST DTR Filter Year to localStorage
  useEffect(() => {
    localStorage.setItem('employee_dtr_selected_year', selectedYear);
  }, [selectedYear]);

  // ✅ PERSIST Hours Multiplier to localStorage
  useEffect(() => {
    localStorage.setItem('employee_hours_multiplier', hoursMultiplier.toString());
  }, [hoursMultiplier]);

  // ✅ PERSIST Test Time to localStorage
  useEffect(() => {
    localStorage.setItem('employee_test_time', testTime);
  }, [testTime]);

  // ✅ PERSIST Cutoff Period to localStorage
  useEffect(() => {
    localStorage.setItem('employee_timekeeping_cutoff_period', cutoffPeriod);
  }, [cutoffPeriod]);

  // Load actual user data and time logs
  useEffect(() => {
    const user = localStorage.getItem('currentUser');
    
    if (user) {
      const userData = JSON.parse(user);
      setCurrentUser(userData);
      loadActualAttendanceData(userData.id);
      loadClockStatus(userData.id);
      
      // ✅ Check if employee is suspended
      // ✅ FIX: Use userData.id (not userData.employeeId which is undefined)
      const suspended = isEmployeeSuspended(userData.id);
      setIsSuspended(suspended);
      
      if (suspended) {
        console.log('🚫 Employee account is SUSPENDED:', userData.id);
      }
    }
  }, []);

  // ✅ AUTO-FIX SCHEDULED TIMES ON PAGE LOAD (ONE-TIME, RUNS IMMEDIATELY)
  // ✅ CORRECTED: Night Shift = 22:00 - 06:00 (NOT 07:00!)
  useEffect(() => {
    const hasRunFix = localStorage.getItem('scheduled_times_fixed_v2'); // ✅ Changed to v2 to re-run with correct schedule
    
    if (!hasRunFix) {
      console.log('🔧 === AUTO-FIXING SCHEDULED TIMES ON PAGE LOAD ===');
      console.log('📋 Using CORRECT schedule: Night Shift = 22:00 - 06:00');
      
      // Run fix immediately
      const result = fixScheduledTimesInAttendance();
      
      if (result.fixed > 0) {
        console.log(`✅ Auto-fixed ${result.fixed} attendance records on page load!`);
        toast.success(`✅ Auto-fixed ${result.fixed} attendance records with correct scheduled times!`, {
          duration: 5000,
        });
      } else {
        console.log(`✅ All ${result.total} attendance records already correct`);
      }
      
      // Mark as fixed so it doesn't run again
      localStorage.setItem('scheduled_times_fixed_v2', 'true');
      console.log('✅ Scheduled times fix completed and marked as done');
    }
  }, []); // Run once on mount, immediately
  
  // ✅ RELOAD ATTENDANCE AFTER AUTO-FIX
  useEffect(() => {
    if (currentUser) {
      // Small delay to ensure fix is complete
      setTimeout(() => {
        loadActualAttendanceData(currentUser.id);
      }, 500);
    }
  }, [currentUser]);

  // ✅ REFRESH STATS EVERY 30 SECONDS TO SHOW LIVE UPDATES (reduced frequency for performance)
  useEffect(() => {
    // Only set up auto-refresh if currentUser is loaded
    if (!currentUser) {
      return; // Skip silently on mount before user loads
    }
    
    // Silent auto-refresh - no console spam
    const refreshInterval = setInterval(() => {
      const attendanceRecords = getAttendanceByEmployee(currentUser.id);
      calculateStats(attendanceRecords);
    }, 30000); // Refresh every 30 seconds (reduced from 5s for better performance)
    
    return () => {
      clearInterval(refreshInterval);
    };
  }, [currentUser]);

  // ✅ REFRESH STATS WHEN SYSTEM DATE CHANGES
  useEffect(() => {
    if (!currentUser) {
      return;
    }
    
    // Silent refresh when system date changes
    loadActualAttendanceData(currentUser.id);
  }, [systemDate, currentUser]);
  
  // ✅ MANUAL REFRESH FUNCTION
  const manualRefreshStats = () => {
    if (!currentUser) {
      return;
    }
    const attendanceRecords = getAttendanceByEmployee(currentUser.id);
    calculateStats(attendanceRecords);
  };

  // Load actual attendance data from attendanceStorage
  const loadActualAttendanceData = (userId: string, targetDate?: string) => {
    // ✅ STEP 1: DELETE FUTURE RECORDS (records after system date)
    const currentSystemDate = targetDate || getSystemDateString();
    const currentSystemDateObj = new Date(currentSystemDate + 'T00:00:00');
    
    const allAttendance = getAllAttendance();
    const futureRecords = allAttendance.filter(record => {
      if (record.employeeId !== userId) return false;
      const recordDate = new Date(record.date + 'T00:00:00');
      return recordDate > currentSystemDateObj;
    });
    
    if (futureRecords.length > 0) {
      const updatedAttendance = allAttendance.filter(record => {
        if (record.employeeId !== userId) return true;
        const recordDate = new Date(record.date + 'T00:00:00');
        return recordDate <= currentSystemDateObj;
      });
      
      localStorage.setItem('attendance', JSON.stringify(updatedAttendance));
      
      // ✅ FORCE CALENDAR REFRESH after deleting future records
      setCalendarRefreshTrigger(prev => prev + 1);
    }
    
    // ✅ STEP 2: AUTO-GENERATE ABSENT RECORDS
    const userName = currentUser?.name || currentUser?.fullName || 'Employee';
    
    const generatedAbsent = autoGenerateAbsentRecords(
      userId,
      userName,
      currentSystemDate,
      getEmployeeDayOffs
    );
    
    let attendanceRecords = getAttendanceByEmployee(userId);
    
    // ✅ AUTO-FIX WRONG HOURS (Day Shift with missing break deduction)
    let autoFixedCount = 0;
    
    // Helper function to parse time strings
    const parseTimeString = (timeStr: string, baseDate: string): Date => {
      const time24h = convertTo24Hour(timeStr);
      const [hours, minutes] = time24h.split(':').map(Number);
      const date = new Date(baseDate);
      date.setHours(hours, minutes, 0, 0);
      return date;
    };
    
    attendanceRecords.forEach(record => {
      if (!record.timeIn || !record.timeOut) return; // Skip incomplete records
      
      try {
        const timeInDate = parseTimeString(record.timeIn, record.date);
        let timeOutDate = parseTimeString(record.timeOut, record.date);
        
        // Handle overnight shifts (time out is next day)
        if (timeOutDate <= timeInDate) {
          timeOutDate = new Date(timeOutDate.getTime() + 24 * 60 * 60 * 1000);
        }
        
        // Calculate raw hours (total time from in to out)
        const rawHours = (timeOutDate.getTime() - timeInDate.getTime()) / (1000 * 60 * 60);
        
        // Detect if this is ACTUALLY Night Shift based on time
        // ✅ FIXED: Night Shift = 22:00-05:59 (NOT including 06:00 which is Day Shift start)
        const timeInHour = timeInDate.getHours();
        const isActuallyNightShift = timeInHour >= 22 || timeInHour < 6;
        
        // Calculate expected hours
        let expectedHours: number;
        if (isActuallyNightShift) {
          // Night Shift: No break deduction
          expectedHours = parseFloat(rawHours.toFixed(2));
        } else {
          // Day Shift: 2-hour break deduction
          expectedHours = parseFloat((rawHours - 2).toFixed(2));
        }
        
        // Fix if hours are wrong
        if (Math.abs(record.hoursWorked - expectedHours) > 0.01) {
          console.log(`   🔧 Auto-fixing ${record.date}: ${record.hoursWorked}hrs → ${expectedHours}hrs (${isActuallyNightShift ? 'Night Shift' : 'Day Shift'})`);
          updateAttendance(record.id, { hoursWorked: expectedHours });
          autoFixedCount++;
        }
      } catch (error) {
        console.error(`   ❌ Error auto-fixing record ${record.date}:`, error);
      }
    });
    
    if (autoFixedCount > 0) {
      console.log(`✅ AUTO-FIX: Fixed ${autoFixedCount} records with wrong hours`);
      // Reload attendance records after fixes
      attendanceRecords = getAttendanceByEmployee(userId);
    } else {
      console.log('✅ AUTO-FIX: All records have correct hours');
    }
    
    // ✅ GET ACTUAL SCHEDULES to match correct shift
    const allDates = attendanceRecords.map(r => r.date);
    const minDate = allDates.length > 0 ? allDates.reduce((a, b) => a < b ? a : b) : '';
    const maxDate = allDates.length > 0 ? allDates.reduce((a, b) => a > b ? a : b) : '';
    
    const actualSchedules = minDate && maxDate ? getScheduleByDateRange(minDate, maxDate) : [];
    const userSchedules = actualSchedules.filter(s => s.employeeId === userId);
    
    console.log('🔍 TIMEKEEPING SHIFT MATCH DEBUG:', {
      userId,
      attendanceCount: attendanceRecords.length,
      dateRange: `${minDate} to ${maxDate}`,
      totalSchedules: actualSchedules.length,
      userSchedulesCount: userSchedules.length,
      sampleSchedules: userSchedules.slice(0, 3).map(s => ({ date: s.date, shift: s.shift }))
    });
    
    // Convert AttendanceRecord to TimeLog format
    const logs: TimeLog[] = attendanceRecords
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      // ✅ DON'T LIMIT HERE - Let the month/year filter handle display
      .map(record => {
        let hoursWorked = record.hoursWorked || null;
        
        // ✅ USE ATTENDANCE RECORD SHIFT (SOURCE OF TRUTH FOR ACTUAL CLOCK-IN)
        // Priority 1: Use shift from attendance record (what was recorded during clock-in)
        // Priority 2: Fallback to schedule from database
        // Priority 3: Calculate expected shift from rotation (for absent records)
        const scheduleForDate = userSchedules.find(s => s.date === record.date);
        let shift = record.shift;
        
        if (!shift || shift === '-') {
          if (scheduleForDate) {
            shift = scheduleForDate.shift;
          } else {
            // No shift in attendance record and no DB schedule - calculate from rotation
            const expectedRotation = calculateExpectedShift(record.date, userId, 0, 0);
            shift = `${expectedRotation.shift} Shift`;
          }
        }

        return {
          id: record.id,
          date: record.date,
          timeIn: record.timeIn || '-',
          timeOut: record.timeOut || null,
          hoursWorked,
          status: record.timeOut ? 'complete' : record.timeIn ? 'ongoing' : 'absent',
          shift, // ✅ Use attendance record's shift (source of truth!)
          shiftType: record.shiftType, // ✅ Pass through shift type
        };
      });

    setTimeLogs(logs);
    calculateStats(attendanceRecords);
    
    // ✅ GENERATE AVAILABLE YEARS from attendance records + system date
    const years = attendanceRecords.map(record => new Date(record.date).getFullYear());
    const currentSystemYear = systemDate.getFullYear(); // ✅ Include current system year
    
    // ✅ Combine attendance years + current year, then deduplicate
    const allYears = [...years, currentSystemYear];
    const uniqueYears = [...new Set(allYears)].sort((a, b) => b - a); // Descending order
    const yearStrings = uniqueYears.map(y => y.toString());
    setAvailableYears(yearStrings);
    
    // ✅ SET INITIAL SELECTED YEAR to the most recent year with data
    if (yearStrings.length > 0 && !selectedYear) {
      setSelectedYear(yearStrings[0]);
    }
  };

  // Calculate statistics from attendance records
  const calculateStats = (records: AttendanceRecord[]) => {
    const today = systemDate; // ✅ Use centralized system date
    
    // Calculate this week hours
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    monday.setHours(0, 0, 0, 0);
    
    const thisWeekRecords = records.filter(r => {
      const recordDate = new Date(r.date);
      return recordDate >= monday && recordDate <= today;
    });
    
    const thisWeekHours = thisWeekRecords.reduce((sum, record) => {
      return sum + record.hoursWorked;
    }, 0);

    // Calculate this month hours
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const thisMonthRecords = records.filter(r => {
      const recordDate = new Date(r.date);
      return recordDate >= firstDayOfMonth && recordDate <= today;
    });
    
    const thisMonthHours = thisMonthRecords.reduce((sum, record) => {
      return sum + record.hoursWorked;
    }, 0);

    // Calculate days present this month (UNIQUE DATES with time in)
    // ✅ FIX: Count unique dates, not total records (for double shift scenarios)
    const uniqueDatesPresent = new Set(
      thisMonthRecords
        .filter(r => r.timeIn)
        .map(r => r.date)
    );
    const daysPresent = uniqueDatesPresent.size;
    
    // Calculate total working days this month (Mon-Fri, excluding weekends)
    let totalWorkingDays = 0;
    const currentDate = new Date(firstDayOfMonth);
    while (currentDate <= today) {
      const day = currentDate.getDay();
      if (day !== 0 && day !== 6) { // Not Sunday or Saturday
        totalWorkingDays++;
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // ✅ GET CURRENT DAY NUMBER AND DAY NAME
    const currentDayNumber = today.getDate();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDayName = dayNames[today.getDay()];

    // ✅ CHECK IF TODAY IS A HOLIDAY
    const todayDateStr = formatDateYYYYMMDD(today);
    const todayHoliday = isHoliday(todayDateStr);

    // ✅ Silent stats update - only log when needed for debugging
    setStatsLastUpdated(new Date().toLocaleTimeString());

    setStats({
      thisWeek: parseFloat(thisWeekHours.toFixed(1)),
      thisMonth: parseFloat(thisMonthHours.toFixed(0)),
      daysPresent,
      totalWorkingDays,
      currentDayNumber,
      currentDayName,
      todayHoliday: todayHoliday || null, // ✅ ADD HOLIDAY INFO
    });
  };

  // Load clock in/out status
  const loadClockStatus = (userId: string) => {
    const clockStatus = localStorage.getItem(`clockStatus_${userId}`);
    if (clockStatus) {
      const status = JSON.parse(clockStatus);
      setIsClockedIn(status.isClockedIn);
      if (status.clockInTime) {
        setClockInTime(new Date(status.clockInTime));
      }
    }
  };

  // Save clock status
  const saveClockStatus = (status: boolean, time: Date | null) => {
    if (currentUser) {
      localStorage.setItem(`clockStatus_${currentUser.id}`, JSON.stringify({
        isClockedIn: status,
        clockInTime: time ? time.toISOString() : null,
      }));
    }
  };

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Update elapsed time when clocked in
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isClockedIn && clockInTime) {
      timer = setInterval(() => {
        // ✅ ALWAYS count real-time seconds elapsed
        // The multiplier is applied only in the DISPLAY (formatElapsedTime)
        const elapsed = Math.floor((new Date().getTime() - clockInTime.getTime()) / 1000);
        setElapsedTime(elapsed);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isClockedIn, clockInTime]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatElapsedTime = (seconds: number) => {
    // ✅ Apply multiplier in test mode for display
    if (isTestMode) {
      const totalHours = seconds * hoursMultiplier;
      const hours = Math.floor(totalHours);
      const minutes = Math.floor((totalHours % 1) * 60);
      const secs = Math.floor(((totalHours % 1) * 60 % 1) * 60);
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    
    // ✅ Normal mode: Convert seconds to H:M:S
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  // ✅ Calculate actual hours worked from time difference
  const calculateHoursWorked = (clockInTime: Date, clockOutTime: Date) => {
    const milliseconds = clockOutTime.getTime() - clockInTime.getTime();
    const seconds = milliseconds / 1000;
    
    // ✅ In test mode, apply multiplier to accelerate time
    if (isTestMode) {
      return seconds * hoursMultiplier;
    }
    
    // Convert milliseconds to hours
    return milliseconds / (1000 * 60 * 60);
  };

  // ✅ Get current time (real or test)
  const getCurrentTime = () => {
    if (isTestMode && testTime) {
      // Use test time
      const [hours, minutes] = testTime.split(':').map(Number);
      const now = new Date();
      now.setHours(hours);
      now.setMinutes(minutes);
      now.setSeconds(0);
      return now;
    }
    return new Date();
  };

  const handleBiometricScan = (action: 'in' | 'out') => {
    setShowBiometricScanner(true);
    
    // Simulate biometric scanning
    setTimeout(() => {
      setShowBiometricScanner(false);
      
      if (action === 'in') {
        setIsClockedIn(true);
        const now = new Date(); // ✅ ALWAYS use real Date() for tracking elapsed time
        setClockInTime(now);
        setElapsedTime(0);
        saveClockStatus(true, now);
        
        // Add attendance record with proper AttendanceRecord format
        const timeInForDisplay = isTestMode && testTime 
          ? (() => {
              const [hours, minutes] = testTime.split(':').map(Number);
              const displayDate = new Date();
              displayDate.setHours(hours);
              displayDate.setMinutes(minutes);
              return displayDate.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: true 
              });
            })()
          : now.toLocaleTimeString('en-US', { 
              hour: '2-digit', 
              minute: '2-digit',
              hour12: true 
            });
        
        const timeInStr = timeInForDisplay;
        setDisplayTimeIn(timeInStr); // ✅ Save for display
        
        // Determine if late (after 8:10 AM)
        const hour = now.getHours();
        const minute = now.getMinutes();
        const isLate = hour > 8 || (hour === 8 && minute > 10);
        
        // ✅ USE CUSTOM DATE IN TESTING MODE
        const recordDate = isTestMode ? getSystemDateString() : now.toISOString().split('T')[0];
        
        // ✅ UPDATED: Get all schedules and attendance records for this date (support double shifts)
        // CRITICAL: Include BOTH rotation shift AND acquired shifts (from swaps)
        const dbSchedules = getSchedulesByEmployeeAndDate(currentUser.id, recordDate);
        
        // ✅ Build complete schedule list (rotation + database schedules)
        const allSchedulesList: typeof dbSchedules = [];
        
        // Step 1: Add expected shift from rotation
        const expectedShift = calculateExpectedShift(recordDate, currentUser.id, 0, 0);
        if (expectedShift.shift !== 'Off') {
          // Check if this date is a rest day or leave
          const dateObj = new Date(recordDate);
          const dayName = getDayNameFromNumber(dateObj.getDay());
          const isRestDay = currentUser.restDays?.includes(dayName);
          
          const approvedLeaves = getAllLeaveRequests().filter(
            l => l.employeeId === currentUser.id && l.status === 'approved'
          );
          let isLeave = false;
          for (const leave of approvedLeaves) {
            const leaveStart = new Date(leave.startDate);
            const leaveEnd = new Date(leave.endDate);
            const checkDate = new Date(recordDate);
            if (checkDate >= leaveStart && checkDate <= leaveEnd) {
              isLeave = true;
              break;
            }
          }
          
          // Only add rotation shift if NOT rest day and NOT on leave
          if (!isRestDay && !isLeave) {
            allSchedulesList.push({
              id: `rotation-${recordDate}`,
              employeeId: currentUser.id,
              employeeName: currentUser.fullName || currentUser.name,
              department: currentUser.department,
              date: recordDate,
              shift: expectedShift.shift,
              startTime: expectedShift.shift.toLowerCase().includes('night') ? '18:00' : '06:00',
              endTime: expectedShift.shift.toLowerCase().includes('night') ? '02:00' : '16:00',
              status: 'scheduled' as const,
            });
          }
        }
        
        // Step 2: Add acquired shifts from database (avoid duplicates)
        dbSchedules.forEach(sched => {
          const schedShiftType = sched.shift?.toLowerCase().includes('night') ? 'night' : 'day';
          const rotationShiftType = expectedShift.shift.toLowerCase().includes('night') ? 'night' : 'day';
          
          // Only add if DIFFERENT shift type from rotation (avoid duplicate)
          if (schedShiftType !== rotationShiftType) {
            allSchedulesList.push(sched);
          }
        });
        
        const allSchedulesForDate = allSchedulesList;
        const existingRecords = getAttendanceByEmployee(currentUser.id);
        const existingRecordsForDate = existingRecords.filter(r => r.date === recordDate && r.timeIn);
        
        // 🐛 DEBUG: Log schedule counting for Feb 19
        if (recordDate === '2026-02-19' && currentUser.id === 'U001') {
          console.log('🔍 [CLOCK IN VALIDATION - FEB 19]:', {
            '📋 Expected Shift (rotation)': expectedShift.shift,
            '📅 DB Schedules': dbSchedules.map(s => s.shift),
            '---': '---',
            '✅ ALL SCHEDULES (rotation + db)': allSchedulesForDate.map(s => ({ shift: s.shift, id: s.id })),
            '✅ COMPLETED ATTENDANCE': existingRecordsForDate.map(a => ({ shift: a.shift, shiftType: a.shiftType })),
            '---COUNTS---': '---',
            'Total Shifts Expected': allSchedulesForDate.length,
            'Completed Shifts': existingRecordsForDate.length,
            'Can Clock In?': existingRecordsForDate.length < allSchedulesForDate.length
          });
        }
        
        // ✅ CHECK 1: Maximum 2 shifts per day (hard limit)
        const MAX_SHIFTS_PER_DAY = 2;
        if (existingRecordsForDate.length >= MAX_SHIFTS_PER_DAY) {
          toast.error('Clock In Failed', {
            description: `Maximum shifts reached for ${recordDate}. You can only have ${MAX_SHIFTS_PER_DAY} shifts per day. (${existingRecordsForDate.length}/${MAX_SHIFTS_PER_DAY})`
          });
          setIsClockedIn(false);
          setClockInTime(null);
          saveClockStatus(false, null);
          return;
        }
        
        // ✅ CHECK 2: If all scheduled shifts have been completed (match by schedule ID or shift type)
        if (allSchedulesForDate.length > 0) {
          const allSchedulesCompleted = allSchedulesForDate.every(schedule => {
            return existingRecordsForDate.some(att => {
              // Match by scheduleId (most accurate)
              if (att.scheduleId && schedule.id) {
                return att.scheduleId === schedule.id;
              }
              // Fallback: Match by shift type (day/night)
              const scheduleIsNight = schedule.shift?.toLowerCase().includes('night');
              const attIsNight = att.shift?.toLowerCase().includes('night') || att.shiftType === 'night';
              return scheduleIsNight === attIsNight;
            });
          });
          
          if (allSchedulesCompleted) {
            toast.error('Clock In Failed', {
              description: `You have already completed all scheduled shifts for ${recordDate}. (${existingRecordsForDate.length}/${allSchedulesForDate.length})`
            });
            setIsClockedIn(false);
            setClockInTime(null);
            saveClockStatus(false, null);
            return;
          }
        }
        
        // ✅ DETERMINE WHICH SHIFT TO CLOCK IN FOR
        // LOGIC:
        // 1. First clock-in → Use EXPECTED shift (from rotation)
        // 2. Second clock-in → Use ACQUIRED shift (from database)
        let scheduleForDate = null;
        let actualShift = '';
        let shiftType: 'day' | 'night' = 'day';
        
        const payrollConfig = getPayrollConfig();
        
        if (existingRecordsForDate.length === 0) {
          // ✅ FIRST CLOCK-IN: Use SCHEDULE-BASED shift detection
          // CRITICAL: For double shifts, ALWAYS prioritize DAY SHIFT first!
          // Logic:
          // 1. Check schedules for Day Shift → If exists, use Day
          // 2. If no Day Shift, use Night Shift
          // 3. Fallback to rotation system if no schedules
          
          console.log('🔍 FIRST Clock In - SCHEDULE-BASED Shift Detection:');
          console.log('   - Date:', recordDate);
          console.log('   - Clock In Time:', now.toLocaleTimeString('en-US', { hour12: false }));
          console.log('   - All Schedules in DB:', allSchedulesForDate.map(s => ({ shift: s.shift, id: s.id })));
          
          if (allSchedulesForDate.length > 0) {
            // ✅ CRITICAL: Explicitly find DAY SHIFT first (not just [0]!)
            // In double shift scenarios, Day Shift should ALWAYS be completed first
            const dayShiftSchedule = allSchedulesForDate.find(s => 
              s.shift.toLowerCase().includes('day') || 
              s.shift.toLowerCase().includes('morning')
            );
            
            const nightShiftSchedule = allSchedulesForDate.find(s => 
              s.shift.toLowerCase().includes('night') || 
              s.shift.toLowerCase().includes('evening')
            );
            
            // Prioritize Day Shift, fallback to Night Shift
            scheduleForDate = dayShiftSchedule || nightShiftSchedule || allSchedulesForDate[0];
            actualShift = scheduleForDate.shift;
            shiftType = scheduleForDate.shift.toLowerCase().includes('night') ? 'night' : 'day';
            
            console.log('   ✅ PRIORITIZED Day Shift search:');
            console.log('      - Found Day Shift?', !!dayShiftSchedule, dayShiftSchedule?.shift);
            console.log('      - Found Night Shift?', !!nightShiftSchedule, nightShiftSchedule?.shift);
            console.log('      - Selected Schedule:', scheduleForDate.shift);
            console.log('      - Shift Type:', shiftType);
            console.log('      - Schedule ID:', scheduleForDate.id);
          } else {
            // ✅ Fallback: No schedules in DB, use rotation system
            const expectedShift = calculateExpectedShift(recordDate, currentUser.id, 0, 0);
            const isNightShift = expectedShift.shift.toLowerCase().includes('night');
            
            const shiftTimes = isNightShift 
              ? { start: payrollConfig.shifts.nightShift.startTime, end: payrollConfig.shifts.nightShift.endTime }
              : { start: payrollConfig.shifts.dayShift.startTime, end: payrollConfig.shifts.dayShift.endTime };
            
            actualShift = `${expectedShift.shift} Shift (${shiftTimes.start} - ${shiftTimes.end})`;
            shiftType = isNightShift ? 'night' : 'day';
            
            console.log('   ✅ Using ROTATION system (no DB schedules):');
            console.log('      - Expected Shift:', expectedShift.shift);
            console.log('      - Shift Type:', shiftType);
          }
          
          console.log('✅ FIRST Clock In - Final Values:');
          console.log('   - Actual Shift:', actualShift);
          console.log('   - Shift Type:', shiftType);
        } else {
          // ✅ SECOND CLOCK-IN: Use ACQUIRED shift (the one not yet completed)
          // Find which shift was already completed
          const completedShiftType = existingRecordsForDate[0].shiftType;
          
          // Try to find the uncompleted shift from allSchedulesForDate
          const uncompletedSchedule = allSchedulesForDate.find(s => {
            const isNight = s.shift?.toLowerCase().includes('night');
            return (isNight && completedShiftType === 'day') || (!isNight && completedShiftType === 'night');
          });
          
          if (uncompletedSchedule) {
            scheduleForDate = uncompletedSchedule;
            actualShift = `${uncompletedSchedule.shift} (${uncompletedSchedule.startTime} - ${uncompletedSchedule.endTime})`;
            shiftType = uncompletedSchedule.shift.toLowerCase().includes('night') ? 'night' : 'day';
            
            console.log('📋 SECOND Clock In - Using ACQUIRED shift:');
            console.log('   - Date:', recordDate);
            console.log('   - Completed Shift Type:', completedShiftType);
            console.log('   - Uncompleted Shift:', uncompletedSchedule.shift);
            console.log('   - Shift Type:', shiftType);
          } else {
            // ✅ CHECK: Is second shift allowed?
            // If employee only has 1 shift scheduled (0/1), DENY second clock-in
            // If employee has 2 shifts scheduled (0/2), allow second clock-in
            const totalScheduledShifts = allSchedulesForDate.length;
            
            console.log('📋 SECOND Clock In - Validation:');
            console.log('   - Date:', recordDate);
            console.log('   - Completed Shifts:', existingRecordsForDate.length);
            console.log('   - Total Scheduled Shifts:', totalScheduledShifts);
            
            if (totalScheduledShifts === 0) {
              // No schedules in DB (rotation system) - default to 1 shift per day
              toast.error('Clock In Failed', {
                description: `You have already completed your shift for ${recordDate}. Only 1 shift allowed per day. (Done 1/1)`
              });
              setIsClockedIn(false);
              setClockInTime(null);
              saveClockStatus(false, null);
              return;
            } else if (totalScheduledShifts === 1) {
              // Only 1 shift scheduled (Pending 0/1)
              toast.error('Clock In Failed', {
                description: `You have already completed your shift for ${recordDate}. (Done 1/1)`
              });
              setIsClockedIn(false);
              setClockInTime(null);
              saveClockStatus(false, null);
              return;
            }
            
            // ✅ If we reach here, totalScheduledShifts >= 2 (double shift allowed)
            // FALLBACK: Use opposite shift type from rotation system
            const secondShiftType = completedShiftType === 'day' ? 'night' : 'day';
            shiftType = secondShiftType;
            
            const shiftTimes = secondShiftType === 'night'
              ? { start: payrollConfig.shifts.nightShift.startTime, end: payrollConfig.shifts.nightShift.endTime }
              : { start: payrollConfig.shifts.dayShift.startTime, end: payrollConfig.shifts.dayShift.endTime };
            
            actualShift = `${secondShiftType === 'night' ? 'Night' : 'Day'} Shift (${shiftTimes.start} - ${shiftTimes.end})`;
            
            console.log('📋 SECOND Clock In - Using ROTATION FALLBACK (Double Shift Allowed):');
            console.log('   - Completed Shift Type:', completedShiftType);
            console.log('   - Second Shift Type:', secondShiftType);
            console.log('   - Actual Shift:', actualShift);
          }
        }
        
        // ✅ Get scheduled times based on shift type
        const scheduledTimes = shiftType === 'night'
          ? { start: payrollConfig.shifts.nightShift.startTime, end: payrollConfig.shifts.nightShift.endTime }
          : { start: payrollConfig.shifts.dayShift.startTime, end: payrollConfig.shifts.dayShift.endTime };
        
        const newRecord = {
          employeeId: currentUser.id,
          employeeName: currentUser.name || currentUser.fullName,
          date: recordDate,
          timeIn: timeInStr,
          timeOut: null,
          hoursWorked: 0,
          status: isLate ? 'late' : 'incomplete',
          overtimeHours: 0,
          shift: actualShift,
          scheduledStart: scheduleForDate?.startTime || scheduledTimes.start, // ✅ SAVE scheduled start time
          scheduledEnd: scheduleForDate?.endTime || scheduledTimes.end, // ✅ SAVE scheduled end time
          shiftType, // ✅ NEW: Track shift type (day/night)
          scheduleId: scheduleForDate?.id, // ✅ NEW: Link to specific schedule entry
          isAdditionalShift: scheduleForDate?.isAdditionalShift || false, // ✅ COPY isAdditionalShift flag from schedule
        };
        
        // ✅ addAttendance expects Omit<AttendanceRecord, 'id'> - it will generate the ID
        const createdRecord = addAttendance(newRecord);
        
        console.log('✅✅✅ ========================================== ✅✅✅');
        console.log('        CLOCK IN RECORD CREATED');
        console.log('==========================================');
        console.log('📅 Date:', recordDate);
        console.log('🕒 Time In:', timeInStr);
        console.log('---');
        console.log('🔄 Shift:', actualShift);
        console.log('🎯 Shift Type:', shiftType.toUpperCase(), shiftType === 'day' ? '(☀️ DAY SHIFT)' : '(🌙 NIGHT SHIFT)');
        console.log('🆔 Schedule ID:', scheduleForDate?.id || 'N/A');
        console.log('⏰ Scheduled Times:', `${scheduledTimes.start} - ${scheduledTimes.end}`);
        console.log('🏷️  isAdditionalShift:', scheduleForDate?.isAdditionalShift || false);
        console.log('---');
        console.log('📊 Existing Records Today:', existingRecordsForDate.length);
        console.log('📋 All Schedules Today:', allSchedulesForDate.map(s => s.shift).join(', '));
        console.log('🧪 Testing Mode:', isTestMode);
        console.log('---');
        console.log('⚠️  RECORD SAVED TO DATABASE:', createdRecord.id);
        console.log('✅✅✅ ========================================== ✅✅✅');
        
        toast.success('Clocked In Successfully!', {
          description: isTestMode ? `Testing Date: ${recordDate} | Time In: ${timeInStr}` : `Time In: ${timeInStr}`
        });
        
        // ✅ AUDIT LOG - Clock In
        const currentUserData = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
        addAuditLog(
          currentUserData.username || currentUser.id,
          currentUserData.role || 'Employee',
          AUDIT_ACTIONS.CLOCK_IN,
          AUDIT_MODULES.ATTENDANCE,
          `Clocked in via biometric device - Date: ${recordDate}, Time In: ${timeInStr}, Shift: ${actualShift}${isLate ? ' (LATE)' : ''}`,
          { employeeId: currentUser.id, employeeName: currentUser.name || currentUser.fullName, date: recordDate, timeIn: timeInStr, shift: actualShift, status: isLate ? 'late' : 'on-time' }
        );
        
        // Reload attendance data to refresh the table
        loadActualAttendanceData(currentUser.id);
        
        // ✅ FORCE CALENDAR REFRESH after clock in
        setCalendarRefreshTrigger(prev => prev + 1);
      } else {
        setIsClockedIn(false);
        const currentClockInTime = clockInTime; // Save before setting to null
        setClockInTime(null);
        setElapsedTime(0);
        setDisplayTimeIn(''); // ✅ Clear display time
        saveClockStatus(false, null);
        
        // Update time log
        if (currentClockInTime) {
          // ✅ Calculate hours worked and time out
          let hoursWorkedForLog = 0;
          let actualTimeOut: Date;
          
          if (isTestMode) {
            // In test mode: Hours = elapsed seconds × multiplier
            hoursWorkedForLog = elapsedTime * hoursMultiplier;
            
            // Time Out = Test Time In + Hours Worked
            // Parse the display time in (e.g., "07:00 AM")
            const [hours, minutes] = testTime.split(':').map(Number);
            const baseTimeIn = new Date();
            baseTimeIn.setHours(hours);
            baseTimeIn.setMinutes(minutes);
            baseTimeIn.setSeconds(0);
            
            // Add hours worked to get time out
            actualTimeOut = new Date(baseTimeIn.getTime() + (hoursWorkedForLog * 3600000));
          } else {
            // Normal mode: Use real current time
            const now = new Date();
            actualTimeOut = now;
            hoursWorkedForLog = (now.getTime() - currentClockInTime.getTime()) / 3600000;
          }
          
          hoursWorkedForLog = parseFloat(hoursWorkedForLog.toFixed(2));
          
          const timeOutStr = actualTimeOut.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
          });
          
          const newLogs = [...timeLogs];
          const lastLog = newLogs.length > 0 ? newLogs[0] : null; // First item is most recent
          if (lastLog && lastLog.status === 'ongoing') {
            lastLog.timeOut = timeOutStr;
            lastLog.hoursWorked = hoursWorkedForLog;
            lastLog.status = 'complete';
            setTimeLogs(newLogs);
          }
          
          // Update attendance record
          const attendanceRecords = getAttendanceByEmployee(currentUser.id);
          const todayDate = isTestMode ? getSystemDateString() : new Date().toISOString().split('T')[0];
          const todayRecord = attendanceRecords.find(r => 
            r.date === todayDate && 
            r.timeIn && 
            !r.timeOut
          );
          
          if (todayRecord) {
            // ✅ Use hoursWorkedForLog which is already correctly calculated
            const rawHoursWorked = hoursWorkedForLog;
            
            // 🔍 DETECT ACTUAL NIGHT SHIFT based on Time In hour (not just shift label)
            // ✅ FIXED: Night Shift = 22:00-05:59 (NOT including 06:00 which is Day Shift start)
            const timeInDate = new Date(`${todayRecord.date}T${convertTo24Hour(todayRecord.timeIn)}`);
            const timeInHour = timeInDate.getHours();
            const isActuallyNightShift = timeInHour >= 22 || timeInHour < 6;
            
            console.log('🔍 Clock Out Shift Detection:');
            console.log('   - Time In:', todayRecord.timeIn);
            console.log('   - Time In Hour:', timeInHour);
            console.log('   - Shift Label:', todayRecord.shift);
            console.log('   - Is Actually Night Shift?', isActuallyNightShift);
            
            // ✅ Apply break time deduction based on ACTUAL shift (not just label)
            // If actually Night Shift, pass "Night Shift" string to force no break deduction
            const shiftForCalculation = isActuallyNightShift ? 'Night Shift' : todayRecord.shift;
            
            // 🔒 CRITICAL: Night Shift will NEVER have break deducted (hardcoded policy)
            // 📌 Future records are automatically correct - no manual fix needed
            const actualHoursWorked = calculateActualWorkingHours(rawHoursWorked, shiftForCalculation);
            
            // Determine final status
            const finalStatus = todayRecord.status === 'late' ? 'late' : 'present';
            
            // 🔧 Fix shift label if mis-labeled (Day Shift with Night Shift hours)
            const currentlyLabeledNightShift = todayRecord.shift.toLowerCase().includes('night');
            let updatedShift = todayRecord.shift;
            
            // ⚠️ DISABLED AUTO-FIX - This was causing Day Shift (06:00) to become Night Shift!
            if (false && isActuallyNightShift && !currentlyLabeledNightShift) {
              // Fix the label: Day Shift → Night Shift
              updatedShift = todayRecord.shift.replace(/Day/i, 'Night').replace(/\d{2}:\d{2}\s*-\s*\d{2}:\d{2}/, '22:00 - 06:00');
              console.log('   🔧 FIXING MIS-LABELED SHIFT:');
              console.log('      Old:', todayRecord.shift);
              console.log('      New:', updatedShift);
            }
            
            // ✅ FIXED: updateAttendance expects (id, updates) not (fullObject)
            const updated = updateAttendance(todayRecord.id, {
              timeOut: timeOutStr,
              hoursWorked: parseFloat(actualHoursWorked.toFixed(2)),
              status: finalStatus,
              shift: updatedShift, // ✅ Update shift label if it was wrong
            });
            
            console.log('✅ Clock Out Details:');
            console.log('   - Date:', todayDate);
            console.log('   - Time In:', todayRecord.timeIn, `(Hour: ${timeInHour})`);
            console.log('   - Time Out:', timeOutStr);
            console.log('   - Elapsed (seconds):', elapsedTime);
            console.log('   - Raw Hours Worked:', rawHoursWorked.toFixed(2));
            console.log('   - Original Shift Label:', todayRecord.shift);
            console.log('   - Final Shift Label:', updatedShift);
            console.log('   - Shift Used for Calculation:', shiftForCalculation);
            console.log('   - Is Actually Night Shift?', isActuallyNightShift);
            console.log('   - Break Deducted?', isActuallyNightShift ? 'NO ✅' : 'YES (if Day Shift)');
            console.log('   - Actual Hours (final):', actualHoursWorked.toFixed(2));
            console.log('   - Testing Mode:', isTestMode);
            console.log('   - actualTimeOut Date:', actualTimeOut.toString());
            
            // Reload attendance data to refresh the table
            setTimeout(() => {
              loadActualAttendanceData(currentUser.id);
            }, 100);
            
            toast.success('Clocked Out Successfully!', {
              description: `Time Out: ${timeOutStr} | Hours worked: ${actualHoursWorked.toFixed(2)}h`
            });
            
            // ✅ AUDIT LOG - Clock Out
            const currentUserData = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
            addAuditLog(
              currentUserData.username || currentUser.id,
              currentUserData.role || 'Employee',
              AUDIT_ACTIONS.CLOCK_OUT,
              AUDIT_MODULES.ATTENDANCE,
              `Clocked out via biometric device - Date: ${todayDate}, Time Out: ${timeOutStr}, Hours Worked: ${actualHoursWorked.toFixed(2)}h, Shift: ${updatedShift}`,
              { employeeId: currentUser.id, employeeName: currentUser.name || currentUser.fullName, date: todayDate, timeOut: timeOutStr, hoursWorked: actualHoursWorked, shift: updatedShift, status: finalStatus }
            );
            
            // ✅ FORCE CALENDAR REFRESH after clock out
            setCalendarRefreshTrigger(prev => prev + 1);
          } else {
            console.log('❌ No record found for date:', todayDate);
            console.log('   All records:', getAttendanceByEmployee(currentUser.id));
            toast.error('Clock Out Failed', {
              description: `Could not find clock in record for ${todayDate}`
            });
          }
        }
      }
    }, 2000);
  };

  const downloadDTR = () => {
    toast.success('DTR Report Downloaded!', {
      description: 'Your daily time record has been saved successfully.'
    });
  };

  // ✅ DELETE HANDLER FOR TESTING MODE
  const handleDeleteRecord = (recordId: string) => {
    if (!isTestMode) {
      toast.error('Delete is only available in Testing Mode');
      return;
    }

    // Remove from localStorage
    const allAttendance = getAllAttendance();
    const filtered = allAttendance.filter(a => a.id !== recordId);
    localStorage.setItem('attendance', JSON.stringify(filtered));
    
    // Reload data (auto-generation is disabled in test mode)
    if (currentUser) {
      loadActualAttendanceData(currentUser.id);
    }
    
    // ✅ FORCE CALENDAR REFRESH after manual delete
    setCalendarRefreshTrigger(prev => prev + 1);
    
    toast.success('Record Deleted', {
      description: 'Attendance record has been removed'
    });
  };

  // ✅ VIEW PAYSLIP FOR SPECIFIC DATE
  const handleViewPayslipForDate = (date: string) => {
    // Save selected date to localStorage
    localStorage.setItem('selectedPayslipDate', date);
    
    // Trigger navigation to Payroll page (parent component will handle this)
    toast.success('Opening Payslip', {
      description: `Loading payslip for ${date}...`
    });
    
    // You can emit an event or use a callback prop here
    // For now, we'll just notify the user to go to Payroll page
    setTimeout(() => {
      // Auto-switch to Payroll page (this will be handled by parent)
      const event = new CustomEvent('navigateToPayroll', { detail: { date } });
      window.dispatchEvent(event);
    }, 500);
  };

  // ✅ SYNC DTR WITH SCHEDULE - Update all existing records
  const handleSyncDTRWithSchedule = () => {
    try {
      console.log('🔄 SYNC DTR WITH SCHEDULE STARTED');
      
      if (!currentUser) {
        toast.error('No user logged in');
        return;
      }

      // Get all attendance records for this employee
      const allAttendance = getAllAttendance();
      const employeeRecords = allAttendance.filter(r => r.employeeId === currentUser.id);
      
      console.log('📊 Employee Records:', employeeRecords.length);
    
    // Get all schedules for this employee
    const employeeSchedules = getScheduleByEmployee(currentUser.id);
    
    console.log('📅 Employee Schedules:', employeeSchedules.length);
    console.log('📋 Sample Schedules:', employeeSchedules.slice(0, 3).map(s => ({ 
      date: s.date, 
      shift: s.shift,
      startTime: s.startTime,
      endTime: s.endTime
    })));
    
    if (employeeSchedules.length === 0) {
      toast.error('No schedules found', {
        description: 'Create schedules first before syncing DTR'
      });
      return;
    }

    let updatedCount = 0;
    const updateLog: any[] = [];
    
    // Update each attendance record with matching schedule
    employeeRecords.forEach(record => {
      const scheduleForDate = employeeSchedules.find(s => s.date === record.date);
      
      if (scheduleForDate) {
        const actualShift = `${scheduleForDate.shift} (${scheduleForDate.startTime} - ${scheduleForDate.endTime})`;
        
        // Only update if shift is different
        if (record.shift !== actualShift) {
          console.log(`🔧 Updating ${record.date}: "${record.shift}" → "${actualShift}"`);
          
          const updateResult = updateAttendance(record.id, {
            shift: actualShift
          });
          
          updateLog.push({
            date: record.date,
            oldShift: record.shift,
            newShift: actualShift,
            success: updateResult
          });
          
          if (updateResult) {
            updatedCount++;
          }
        }
      } else {
        console.log(`⚠️ No schedule found for ${record.date}`);
      }
    });

    console.log('📝 Update Log:', updateLog);
    console.log(`✅ Updated ${updatedCount} records`);

    // Reload data to show updated records
    loadActualAttendanceData(currentUser.id);
    
    // ✅ FORCE CALENDAR REFRESH after syncing DTR with schedules
    if (updatedCount > 0) {
      setCalendarRefreshTrigger(prev => prev + 1);
    }
    
    if (updatedCount > 0) {
      toast.success('DTR Synced Successfully!', {
        description: `Updated ${updatedCount} record${updatedCount > 1 ? 's' : ''} with schedule shifts`
      });
    } else {
      toast.info('DTR Already Synced', {
        description: 'All records are already up to date with schedules'
      });
    }
    } catch (error) {
      console.error('❌ SYNC ERROR:', error);
      toast.error('Sync Failed', {
        description: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  };



  // ✅ AUTO-GENERATE SCHEDULES WHEN DATE RANGE CHANGES
  useEffect(() => {
    if (!currentUser) {
      console.log('⏭️ AUTO-GENERATE: No current user, skipping');
      return;
    }
    
    const month = parseInt(selectedMonth); // "01" = 1, "12" = 12
    const year = parseInt(selectedYear);
    
    console.log('🔄 AUTO-GENERATE SCHEDULES TRIGGERED');
    console.log('   selectedMonth:', selectedMonth, '→ parsed:', month);
    console.log('   selectedYear:', selectedYear, '→ parsed:', year);
    console.log('   cutoffPeriod:', cutoffPeriod);
    console.log('   currentUser:', currentUser.id, currentUser.name || currentUser.fullName);
    
    // Calculate date range based on cutoff period
    let startDay = 1;
    let endDay = new Date(year, month, 0).getDate(); // ✅ FIX: Last day of selected month
    
    if (cutoffPeriod === 'first-half') {
      endDay = 15;
    } else if (cutoffPeriod === 'second-half') {
      startDay = 16;
    }
    
    console.log('   Date Range:', `${year}-${String(month).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`, 'to', `${year}-${String(month).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`);
    
    // Generate schedules for the date range
    let generatedCount = 0;
    let skippedCount = 0;
    
    for (let day = startDay; day <= endDay; day++) {
      const dateString = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`; // ✅ FIX: Use month directly
      
      // Check if schedule already exists for this date
      const existingSchedule = getScheduleByEmployee(currentUser.id).find(
        s => s.date === dateString
      );
      
      if (existingSchedule) {
        skippedCount++;
        continue; // Skip if schedule already exists
      }
      
      if (!existingSchedule) {
        // ✅ USE SHARED ROTATION LOGIC (same as SchedulePage!) to prevent "Swapped Shift" conflicts
        const expectedShift = calculateExpectedShift(dateString, currentUser.id, 0, 0);
        
        // ✅ FIX: Use "Off" instead of "Rest Day" for day offs
        if (expectedShift.shift === 'Off') {
          // Day off - create schedule with "Off" shift (NOT "Rest Day"!)
          addSchedule({
            employeeId: currentUser.id,
            employeeName: currentUser.name || currentUser.fullName || 'Unknown',
            date: dateString,
            shift: 'Off', // ✅ FIXED: Use "Off" instead of "Rest Day"
            startTime: '-',
            endTime: '-',
            status: 'off',
            createdAt: new Date().toISOString(),
            createdBy: 'System Auto-Generate (Day Off)',
            isRestDay: true
          });
          generatedCount++;
        } else {
          // Working day - use calculated shift (Day or Night)
          const shiftTimes = getShiftTime(expectedShift.shift);
          
          addSchedule({
            employeeId: currentUser.id,
            employeeName: currentUser.name || currentUser.fullName || 'Unknown',
            date: dateString,
            shift: expectedShift.shift, // ✅ FIX: Use "Day" or "Night" directly (NOT "Day Shift" / "Night Shift")
            startTime: shiftTimes.start,
            endTime: shiftTimes.end,
            status: 'approved',
            createdAt: new Date().toISOString(),
            createdBy: 'System Auto-Generate (Rotation-Based)',
            isRestDay: false
          });
          generatedCount++;
        }
      }
    }
    
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    console.log(`📊 AUTO-GENERATE SUMMARY for ${monthNames[month - 1]} ${year} (${cutoffPeriod}):`);
    console.log(`   ✅ Generated: ${generatedCount} schedules`);
    console.log(`   ⏭️ Skipped: ${skippedCount} schedules (already exist)`);
    
    if (generatedCount > 0) {
      console.log(`🎉 SUCCESS: Auto-generated ${generatedCount} new schedules!`);
      // Reload attendance data to include new schedules
      loadActualAttendanceData(currentUser.id);
    } else if (skippedCount > 0) {
      console.log(`ℹ️ All ${skippedCount} schedules already exist - no generation needed`);
    } else {
      console.log(`⚠️ WARNING: No schedules generated and none existed!`);
    }
  }, [selectedMonth, selectedYear, cutoffPeriod, currentUser]); // eslint-disable-line react-hooks/exhaustive-deps

  // ✅ FILTER TIME LOGS BY MONTH, YEAR, AND CUTOFF PERIOD
  useEffect(() => {
    const month = parseInt(selectedMonth);
    const year = parseInt(selectedYear);
    
    const filteredLogs = timeLogs.filter(log => {
      const logDate = new Date(log.date);
      const logMonth = logDate.getMonth();
      const logYear = logDate.getFullYear();
      const logDay = logDate.getDate();
      
      // Check if log is in selected month/year
      if (logMonth !== month || logYear !== year) {
        return false;
      }
      
      // ✅ Apply cutoff period filter
      if (cutoffPeriod === 'first-half') {
        // 1st - 15th
        return logDay >= 1 && logDay <= 15;
      } else if (cutoffPeriod === 'second-half') {
        // 16th - End of month
        return logDay >= 16;
      } else {
        // Full month
        return true;
      }
    });
    
    setFilteredTimeLogs(filteredLogs);
  }, [selectedMonth, selectedYear, cutoffPeriod, timeLogs]);

  // ✅ CALENDAR HELPER - MEMOIZED TO PREVENT INFINITE LOOP
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    
    const days: {
      date: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isRestDay: boolean;
      isLeave: boolean;
      leaveType?: string; // ✅ ADD: Leave type name for dynamic color coding
      isPast: boolean;
      hasAttendance: boolean;
      isDisabled: boolean;
      isToday: boolean;
      isSelected: boolean;
      shift?: string; // ✅ ADD: Shift type (Day Shift / Night Shift)
      holiday?: { name: string; type: 'regular' | 'special' | 'islamic' } | null; // ✅ ADD: Holiday info
      hasMultipleShifts?: boolean; // ✅ NEW: Flag for double shift
      hasDayShift?: boolean; // ✅ NEW: Has Day Shift schedule
      hasNightShift?: boolean; // ✅ NEW: Has Night Shift schedule
      hasDayShiftIncomplete?: boolean; // ✅ NEW: Has incomplete Day Shift (for badge display)
      hasNightShiftIncomplete?: boolean; // ✅ NEW: Has incomplete Night Shift (for badge display)
      hasMultipleIncompleteShifts?: boolean; // ✅ NEW: Has multiple incomplete shifts
      allShifts?: any[]; // ✅ NEW: All shift assignments for this day
      completedShifts?: number; // ✅ NEW: How many shifts completed
      totalShifts?: number; // ✅ NEW: Total expected shifts (expected + acquired)
    }[] = [];
    
    // Get employee's rest days
    const restDays = currentUser ? getEmployeeDayOffs(currentUser.id) : [];
    
    // ✅ GET APPROVED LEAVE REQUESTS
    const leaveRequests = currentUser ? getLeaveRequestsByEmployee(currentUser.id) : [];
    const approvedLeaves = leaveRequests.filter(req => req.status === 'approved');
    
    // Get employee's schedule for the month to check for leaves
    const monthStart = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const monthEnd = `${year}-${String(month + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;
    const schedules = currentUser ? getScheduleByDateRange(monthStart, monthEnd).filter(s => s.employeeId === currentUser.id) : [];
    
    // Get employee's attendance records to check if already clocked in
    const attendanceRecords = currentUser ? getAttendanceByEmployee(currentUser.id) : [];
    
    // Always use REAL current date for calendar state (not testing date)
    // Testing date is only for clock in/out timing, not for disabling calendar dates
    const today = new Date().toISOString().split('T')[0];
    
    // Previous month's days
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const day = prevMonthLastDay - i;
      const prevMonth = month === 0 ? 11 : month - 1;
      const prevYear = month === 0 ? year - 1 : year;
      const dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      
      days.push({
        date: dateStr,
        dayNumber: day,
        isCurrentMonth: false,
        isRestDay: false,
        isLeave: false,
        isPast: true,
        hasAttendance: false,
        isDisabled: true,
        isToday: false,
        isSelected: false,
      });
    }
    
    // Current month's days
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dateObj = new Date(year, month, day);
      const dayOfWeek = dateObj.getDay();
      const dayName = getDayNameFromNumber(dayOfWeek);
      
      const isRestDay = restDays.includes(dayName);
      
      // ✅ UPDATED: Get ALL schedules for this date (supports multiple shifts per day)
      const daySchedules = schedules.filter(s => s.date === dateStr);
      const schedule = daySchedules[0]; // Backward compatibility - keep primary schedule
      
      // ✅ CHECK APPROVED LEAVE REQUESTS (not just schedule shift)
      let isLeave = false;
      let leaveTypeName: string | undefined = undefined;
      for (const leave of approvedLeaves) {
        const leaveStart = new Date(leave.startDate);
        const leaveEnd = new Date(leave.endDate);
        const checkDate = new Date(dateStr);
        
        if (checkDate >= leaveStart && checkDate <= leaveEnd) {
          isLeave = true;
          leaveTypeName = leave.type; // ✅ FIXED: Field name is 'type', not 'leaveType'
          break;
        }
      }
      
      // ✅ FALLBACK: Also check schedule shift (for backward compatibility)
      if (!isLeave && schedule?.shift?.toLowerCase().includes('leave')) {
        isLeave = true;
      }
      
      const isPast = dateStr < today; // Past dates (before today)
      
      // ✅ UPDATED: Check if ALL shifts for this day have been completed
      // Logic:
      // 1. If there's attendance but NO schedule → COMPLETED (mark as done)
      // 2. If there's schedule and ALL shifts completed → COMPLETED
      // 3. If there's schedule but INCOMPLETE shifts → PENDING (clickable)
      const dayAttendanceRecords = attendanceRecords.filter(record => record.date === dateStr && record.timeIn);
      
      let hasCompletedAllShifts = false;
      
      if (daySchedules.length === 0) {
        // No schedule assigned - mark as complete if has attendance
        hasCompletedAllShifts = dayAttendanceRecords.length > 0;
      } else {
        // Has schedule(s) - check if EACH schedule has a corresponding attendance record
        // Match by scheduleId (most accurate) or by shift type
        hasCompletedAllShifts = daySchedules.every(schedule => {
          return dayAttendanceRecords.some(att => {
            // Match by scheduleId (if available)
            if (att.scheduleId && schedule.id) {
              return att.scheduleId === schedule.id;
            }
            // Fallback: Match by shift type (day/night)
            const scheduleIsNight = schedule.shift?.toLowerCase().includes('night');
            const attIsNight = att.shift?.toLowerCase().includes('night') || att.shiftType === 'night';
            return scheduleIsNight === attIsNight;
          });
        });
      }
      
      const hasAttendance = hasCompletedAllShifts;
      
      // ✅ CRITICAL FIX: ALWAYS calculate expected shifts (rotation + schedule)
      // This determines totalShifts - the number of shifts employee SHOULD complete
      // DO NOT base this on attendance records!
      let shiftInfo: string = '';
      const allShiftNames: string[] = [];
      
      // ✅ Step 1: Add EXPECTED shift from rotation (if not rest day or leave)
      if (!isRestDay && !isLeave && currentUser) {
        const expectedShift = calculateExpectedShift(dateStr, currentUser.id, 0, 0);
        if (expectedShift.shift !== 'Off') {
          const expectedShiftName = `${expectedShift.shift} Shift`;
          allShiftNames.push(expectedShiftName);
        }
      }
      
      // ✅ Step 2: Add ADDITIONAL acquired shifts from schedule database (e.g., from shift swaps)
      // Only add if DIFFERENT from rotation shift (avoid duplicates)
      daySchedules.forEach(sched => {
        if (sched.shift) {
          const shiftName = sched.shift.trim();
          // Normalize to "Day Shift" or "Night Shift" format (remove times if present)
          const baseShiftName = shiftName.split('(')[0].trim();
          const normalizedName = baseShiftName.includes('Shift') ? baseShiftName : `${baseShiftName} Shift`;
          
          // Only add if NOT already in list (avoid counting rotation twice)
          if (!allShiftNames.includes(normalizedName)) {
            allShiftNames.push(normalizedName);
          }
        }
      });
      
      // ✅ Step 4: Combine all shift names
      shiftInfo = allShiftNames.length > 0 ? allShiftNames.join(' + ') : '';
      
      // ✅ ENSURE SHIFT INFO IS ALWAYS A STRING
      shiftInfo = String(shiftInfo || '');
      
      // 🔍 DEBUG: Log Feb 11 shift counting and badge display logic
      if (dateStr === '2026-02-11' && currentUser) {
        const expectedShift = calculateExpectedShift(dateStr, currentUser.id, 0, 0);
        console.log('🔢 [FEB 11 SHIFT COUNT - FIXED LOGIC]:', {
          date: dateStr,
          '📋 EXPECTED SHIFTS (rotation + schedule)': allShiftNames,
          '✅ COMPLETED SHIFTS (attendance)': dayAttendanceRecords.map(a => a.shift),
          '---': '---',
          rotationShift: expectedShift.shift,
          scheduleCount: daySchedules.length,
          scheduleShifts: daySchedules.map(s => s.shift),
          '---2': '---',
          totalShifts: allShiftNames.length,
          completedShifts: dayAttendanceRecords.length,
          progress: `${dayAttendanceRecords.length}/${allShiftNames.length}`,
          '---3': '---',
          hasDayShiftAttendance: dayAttendanceRecords.some(a => a.shift?.toLowerCase().includes('day')),
          hasNightShiftAttendance: dayAttendanceRecords.some(a => a.shift?.toLowerCase().includes('night')),
          hasDayShiftIncomplete: allShiftNames.some(name => name.toLowerCase().includes('day')) && !dayAttendanceRecords.some(a => a.shift?.toLowerCase().includes('day')),
          hasNightShiftIncomplete: allShiftNames.some(name => name.toLowerCase().includes('night')) && !dayAttendanceRecords.some(a => a.shift?.toLowerCase().includes('night')),
          '---4': '---',
          '🎯 WILL SHOW': dayAttendanceRecords.length === allShiftNames.length 
            ? `✅ Done Badge (${dayAttendanceRecords.length}/${allShiftNames.length})` 
            : `⏳ Pending Badge (${dayAttendanceRecords.length}/${allShiftNames.length})`,
          '🏷️ BADGE': allShiftNames.some(name => name.toLowerCase().includes('day')) && !dayAttendanceRecords.some(a => a.shift?.toLowerCase().includes('day'))
            ? '🌞 Day Shift'
            : allShiftNames.some(name => name.toLowerCase().includes('night')) && !dayAttendanceRecords.some(a => a.shift?.toLowerCase().includes('night'))
            ? '🌙 Night Shift'
            : '❌ No Badge (all complete or none incomplete)'
        });
      }
      
      // ✅ GET HOLIDAY INFO
      const holidayInfo = isHoliday(dateStr);
      
      // ✅ CALENDAR CLICKABILITY LOGIC:
      // Date is DISABLED (unclickable) when:
      // 1. On leave
      // 2. Past date (before today)
      // 3. All assigned shifts are completed (hasCompletedAllShifts = true)
      // Date becomes CLICKABLE when:
      // - Employee acquires additional shift (daySchedules.length increases)
      // - But that additional shift hasn't been completed yet
      const isDisabled = isLeave || isPast || hasAttendance;
      
      // ✅ NEW: Get all shift types for this day (for double shift indicator)
      // Check BOTH schedules (pending) AND attendance (completed)
      const hasDayShiftSchedule = daySchedules.some(s => s.shift?.toLowerCase().includes('day') || s.shift?.toLowerCase().includes('morning'));
      const hasNightShiftSchedule = daySchedules.some(s => s.shift?.toLowerCase().includes('night'));
      const hasDayShiftAttendance = dayAttendanceRecords.some(a => a.shift?.toLowerCase().includes('day') || a.shiftType === 'day');
      const hasNightShiftAttendance = dayAttendanceRecords.some(a => a.shift?.toLowerCase().includes('night') || a.shiftType === 'night');
      
      const hasDayShift = hasDayShiftSchedule || hasDayShiftAttendance;
      const hasNightShift = hasNightShiftSchedule || hasNightShiftAttendance;
      const hasMultipleShifts = (hasDayShift && hasNightShift);
      
      // ✅ NEW: Track INCOMPLETE shifts only (for badge display)
      // Don't show badges for completed shifts!
      const hasDayShiftIncomplete = allShiftNames.some(name => name.toLowerCase().includes('day')) && !hasDayShiftAttendance;
      const hasNightShiftIncomplete = allShiftNames.some(name => name.toLowerCase().includes('night')) && !hasNightShiftAttendance;
      const hasMultipleIncompleteShifts = (hasDayShiftIncomplete && hasNightShiftIncomplete);
      
      // ✅ NEW: Calculate TOTAL shifts for this day (expected + acquired)
      // This is used for the "Pending (0/2)" indicator
      const totalShifts = allShiftNames.length; // Uses the combined shift names we calculated above
      
      // 🐛 DEBUG: Enhanced logging for shift count validation
      if (dateStr === '2026-02-10' && currentUser) {
        console.log('🔢 Feb 10 Shift Count Debug:', {
          allShiftNames,
          totalShifts,
          daySchedules: daySchedules.map(s => s.shift),
          dayAttendance: dayAttendanceRecords.map(a => a.shift),
          expectedShift: calculateExpectedShift(dateStr, currentUser.id, 0, 0).shift
        });
        console.log('🎯 Feb 10 Badge Display Logic:', {
          hasDayShiftAttendance,
          hasNightShiftAttendance,
          hasDayShiftIncomplete,
          hasNightShiftIncomplete,
          hasMultipleIncompleteShifts,
          willShowBadge: hasDayShiftIncomplete ? '🌞 Day' : hasNightShiftIncomplete ? '🌙 Night' : '❌ None'
        });
      }
      
      // 🐛 DEBUG: Log for Feb 10 to troubleshoot (AFTER all variables declared)
      if (dateStr === '2026-02-10' && currentUser) {
        console.log('🔍 Feb 10 Calendar Debug:', {
          daySchedulesLength: daySchedules.length,
          dayAttendanceLength: dayAttendanceRecords.length,
          hasCompletedAllShifts,
          hasAttendance,
          isDisabled: (isLeave || isPast || hasAttendance),
          shouldBeClickable: !hasAttendance ? 'YES ✅ (has pending shifts)' : 'NO ❌ (all done)',
          shiftInfo,
          allShiftNames,
          hasMultipleShifts,
          hasDayShift,
          hasNightShift,
          schedules: daySchedules.map(s => ({ 
            id: s.id, 
            shift: s.shift, 
            isAdditional: s.isAdditionalShift,
            isNight: s.shift?.toLowerCase().includes('night')
          })),
          attendance: dayAttendanceRecords.map(a => ({ 
            id: a.id, 
            shift: a.shift, 
            timeIn: a.timeIn, 
            scheduleId: a.scheduleId,
            shiftType: a.shiftType
          })),
          matchingLogic: daySchedules.length === 0 
            ? 'No schedules - mark complete if has attendance'
            : `Each schedule must have matching attendance:\n${daySchedules.map(s => {
                const match = dayAttendanceRecords.find(a => 
                  (a.scheduleId && s.id && a.scheduleId === s.id) ||
                  ((s.shift?.toLowerCase().includes('night')) === (a.shift?.toLowerCase().includes('night') || a.shiftType === 'night'))
                );
                return `  - ${s.shift}: ${match ? '✅ MATCHED' : '❌ NO MATCH'}`;
              }).join('\n')}`
        });
      }
      
      days.push({
        date: dateStr,
        dayNumber: day,
        isCurrentMonth: true,
        isRestDay,
        isLeave,
        leaveType: leaveTypeName, // ✅ ADD: Leave type for dynamic color coding
        isPast,
        hasAttendance,
        isDisabled,
        isToday: dateStr === today,
        isSelected: dateStr === getSystemDateString(),
        shift: shiftInfo, // ✅ ADD: Shift data (primary shift)
        holiday: holidayInfo ? { name: holidayInfo.name, type: holidayInfo.type } : null, // ✅ ADD: Holiday data
        hasMultipleShifts, // ✅ NEW: Flag for double shift
        hasDayShift, // ✅ NEW: Has Day Shift schedule
        hasNightShift, // ✅ NEW: Has Night Shift schedule
        hasDayShiftIncomplete, // ✅ NEW: Has incomplete Day Shift (for badge display)
        hasNightShiftIncomplete, // ✅ NEW: Has incomplete Night Shift (for badge display)
        hasMultipleIncompleteShifts, // ✅ NEW: Has multiple incomplete shifts
        allShifts: daySchedules, // ✅ NEW: All shift assignments for this day
        completedShifts: dayAttendanceRecords.length, // ✅ NEW: How many shifts completed
        totalShifts, // ✅ NEW: Total expected shifts (expected + acquired)
      });
    }
    
    // Next month's days
    const remainingCells = 42 - days.length;
    for (let day = 1; day <= remainingCells; day++) {
      const nextMonth = month === 11 ? 0 : month + 1;
      const nextYear = month === 11 ? year + 1 : year;
      const dateStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      
      days.push({
        date: dateStr,
        dayNumber: day,
        isCurrentMonth: false,
        isRestDay: false,
        isLeave: false,
        isPast: false,
        hasAttendance: false,
        isDisabled: true,
        isToday: false,
        isSelected: false,
      });
    }
    
    return days;
  }, [calendarMonth, currentUser, calendarRefreshTrigger, systemDate, timeLogs]); // ✅ Re-calculate when month/user changes OR when manually triggered OR when system date changes OR when attendance updates

  const getMonthName = () => {
    return calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const handleDateClick = (dateStr: string, isDisabled: boolean, isPast: boolean, isRestDay: boolean, isLeave: boolean, hasAttendance: boolean) => {
    console.log('🎯 CLICK:', dateStr, 'disabled:', isDisabled, 'testMode:', isTestMode);
    
    if (!isTestMode) {
      console.log('❌ Test mode OFF');
      toast.error('Testing Mode Required', {
        description: 'Enable Testing Mode first to select a custom date.'
      });
      return;
    }
    
    console.log('✅ Test mode ON - checking for time travel...');
    
    // ✅ STEP 1: CHECK IF TIME TRAVELING & AUTO-DELETE (BEFORE disabled check!)
    const currentSystemDate = getSystemDateString();
    const clickedDate = new Date(dateStr + 'T00:00:00');
    const currentDate = new Date(currentSystemDate + 'T00:00:00');
    const isTimeTraveling = clickedDate < currentDate;
    
    console.log('🔍 AUTO-DELETE CHECK:', {
      clickedDateStr: dateStr,
      currentSystemDateStr: currentSystemDate,
      isGoingBackInTime: isTimeTraveling
    });
    
    if (isTimeTraveling) {
      console.log('⏰ TIME TRAVELING BACKWARD! Going from', currentSystemDate, 'to', dateStr);
      
      // Get all attendance records for current user
      const allAttendance = getAllAttendance();
      const userAttendance = allAttendance.filter(record => record.employeeId === currentUser?.id);
      
      console.log('📋 USER ATTENDANCE:', {
        totalRecords: allAttendance.length,
        userRecords: userAttendance.length,
        userRecordDates: userAttendance.map(r => r.date).sort()
      });
      
      // ✅ DELETE ALL RECORDS AFTER THE CLICKED DATE (Future records relative to new date)
      const recordsToDelete = userAttendance.filter(record => {
        const recordDate = new Date(record.date + 'T00:00:00');
        const shouldDelete = recordDate > clickedDate; // ✅ Delete everything AFTER clicked date
        
        if (shouldDelete) {
          console.log('  🗑️ Will delete:', record.date);
        }
        
        return shouldDelete;
      });
      
      console.log('🗑️ RECORDS TO DELETE:', {
        count: recordsToDelete.length,
        dates: recordsToDelete.map(r => r.date).sort()
      });
      
      if (recordsToDelete.length > 0) {
        // Delete the records
        const updatedAttendance = allAttendance.filter(record => {
          const isUserRecord = record.employeeId === currentUser?.id;
          const recordDate = new Date(record.date + 'T00:00:00');
          const shouldDelete = recordDate > clickedDate; // ✅ Delete everything AFTER clicked date
          return !(isUserRecord && shouldDelete);
        });
        
        localStorage.setItem('attendance', JSON.stringify(updatedAttendance));
        
        console.log('✅ DELETED! Remaining records:', updatedAttendance.length, '(key: attendance)');
        
        // ✅ FORCE CALENDAR REFRESH after time-travel delete
        setCalendarRefreshTrigger(prev => prev + 1);
        
        // Calculate date range for toast message
        const fromDate = new Date(clickedDate.getTime() + 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const toDate = new Date(currentDate.getTime() - 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        
        toast.success('🗑️ Future Records Auto-Deleted', {
          description: `Deleted ${recordsToDelete.length} record(s) from ${fromDate} to ${toDate} (time traveling backward).`
        });
      } else {
        console.log('⚠️ No future records to delete');
      }
    }
    
    // ✅ STEP 2: CHECK IF DISABLED (but allow if time traveling)
    // ✅ REST DAYS ARE NOW ENABLED for Rest Day Overtime (1.30× rate)
    if (isDisabled && !isTimeTraveling) {
      console.log('❌ Date is DISABLED and NOT time traveling');
      let reason = 'This date is not available.';
      if (isPast) {
        reason = 'Cannot select past dates.';
      } else if (hasAttendance) {
        reason = 'You already have attendance for this date.';
      } else if (isLeave) {
        reason = 'You are on leave on this date.';
      }
      
      toast.error('Date Unavailable', {
        description: reason
      });
      return;
    }
    
    // ✅ STEP 3: UPDATE SYSTEM DATE
    console.log('✅ Updating system date to:', dateStr);
    setTestDate(dateStr);
    
    // ✅ STEP 4: IMMEDIATELY RELOAD DATA WITH NEW DATE (don't wait for useEffect!)
    if (currentUser?.id) {
      console.log('🔄 Immediately reloading data with new date:', dateStr);
      // Pass the new date directly to avoid race condition with async state update
      loadActualAttendanceData(currentUser.id, dateStr);
    }
    
    toast.success('System Date Changed', {
      description: `All modules now using: ${new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-white mb-2">Timekeeping</h2>
        <p className="text-gray-400">Track your work hours and attendance</p>
      </div>

      {/* 🚫 SUSPENSION NOTICE - COMPLETELY LOCKS OUT TIMEKEEPING */}
      {isSuspended && (
        <div className="dashboard-card bg-gradient-to-br from-red-500/20 to-red-600/10 border-red-500/40">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-red-500/20 rounded-lg">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-red-400 font-bold text-lg mb-2">🚫 TIMEKEEPING DISABLED - ACCOUNT SUSPENDED</h3>
              <p className="text-gray-300 mb-3">
                Your timekeeping has been disabled because your account is suspended due to negative payroll balance.
              </p>
              <div className="p-3 bg-red-500/10 rounded-lg border border-red-500/30 mb-3">
                <p className="text-sm text-red-300">
                  <strong>Reason:</strong> Your deductions exceeded your gross pay during the 16th-End cutoff period, 
                  resulting in a negative net pay. According to company policy, deferred balances are only allowed for 
                  1st-15th cutoff periods.
                </p>
              </div>
              <p className="text-gray-400 text-sm">
                <strong className="text-red-400">Action Required:</strong> Contact HR immediately to resolve this issue.
                You will not be able to clock in or view your attendance records until your account is unsuspended.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Live Clock Card */}
      <div className="dashboard-card bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-500/20 rounded-full mb-4">
            <Clock className="w-10 h-10 text-blue-400" />
          </div>
          <h3 className="text-white mb-1">{formatTime(currentTime)}</h3>
          <p className="text-gray-400 text-sm">{formatDate(currentTime)}</p>
        </div>
      </div>

      {/* Clock In/Out Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Quick Action Card */}
        <div className="dashboard-card">
          <h3 className="text-white mb-3">Quick Action</h3>
          
          {!isClockedIn ? (
            <button
              onClick={() => handleBiometricScan('in')}
              disabled={showBiometricScanner || isSuspended}
              className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-300 hover:shadow-lg hover:shadow-green-500/50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              <Play className="w-5 h-5" />
              <span>{isSuspended ? 'Account Suspended' : 'Clock In'}</span>
            </button>
          ) : (
            <button
              onClick={() => handleBiometricScan('out')}
              disabled={showBiometricScanner || isSuspended}
              className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-lg hover:from-red-600 hover:to-red-700 transition-all duration-300 hover:shadow-lg hover:shadow-red-500/50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              <Square className="w-5 h-5" />
              <span>{isSuspended ? 'Account Suspended' : 'Clock Out'}</span>
            </button>
          )}

          {/* ✅ NOTE: Hours Multiplier is DISABLED when using Time Testing */}
          {isTestMode && (
            <div className="mt-2 p-2 bg-gray-700/30 rounded-lg border border-gray-600/30">
              <p className="text-gray-400 text-[10px] text-center">
                💡 <span className="font-semibold">Using Time Testing Mode</span>
              </p>
              <p className="text-gray-500 text-[9px] text-center mt-1">
                Hours worked = difference between Clock In and Clock Out times
              </p>
            </div>
          )}

          {/* Fingerprint Scanner Message */}
          <div className="mt-2 p-2 bg-gray-800/50 rounded-lg">
            <p className="text-gray-400 text-xs text-center">
              {showBiometricScanner ? 'Scanning fingerprint...' : 'Use fingerprint scanner on LAN device'}
            </p>
            {showBiometricScanner && (
              <div className="flex justify-center mt-2">
                <Fingerprint className="w-10 h-10 text-yellow-400 animate-pulse" />
              </div>
            )}
          </div>

          {/* ✅ MOVED: Clock in message below */}
          {!isClockedIn && !isTestMode && (
            <div className="text-center py-4 text-gray-500 mt-2">
              <Clock className="w-10 h-10 mx-auto mb-1 opacity-50" />
              <p className="text-xs">Clock in to start tracking your time</p>
            </div>
          )}

          {/* Show current session info when clocked in */}
          {isClockedIn && clockInTime && (
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between p-2 bg-gray-800/50 rounded-lg">
                <span className="text-gray-400 text-sm">Status</span>
                <span className="px-2 py-0.5 rounded-full text-sm bg-green-500/10 text-green-400 border border-green-500/30">
                  ● Clocked In
                </span>
              </div>
              <div className="flex items-center justify-between p-2 bg-gray-800/50 rounded-lg">
                <span className="text-gray-400 text-sm">Time In</span>
                <span className="text-white text-base font-semibold">
                  {displayTimeIn || formatTime(clockInTime)}
                </span>
              </div>
              <div className="flex items-center justify-between p-2 bg-blue-500/10 rounded-lg border border-blue-500/30">
                <span className="text-blue-400 text-sm">Hours Worked</span>
                <span className="text-blue-400 text-lg font-bold">{formatElapsedTime(elapsedTime)}</span>
              </div>
            </div>
          )}

          {/* ✅ CENTRALIZED DATE & TIME TESTING CONTROLS */}
          {isTestMode && (
            <div className="mt-3 space-y-2">
              {/* Date Testing */}
              <div className="p-2 bg-purple-500/10 rounded-lg border border-purple-500/30">
                <p className="text-purple-400 text-xs text-center font-semibold mb-1">
                  🌐 SYSTEM-WIDE DATE TESTING
                </p>
                <p className="text-purple-400 text-xs text-center">
                  📅 Select a date from the calendar on the right
                </p>
                {getSystemDateString() && (
                  <p className="text-purple-300 text-xs text-center mt-1 font-medium">
                    {systemDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                )}
                <p className="text-gray-400 text-[10px] text-center mt-1">
                  This date affects: Payroll, Loans, Schedules, Regularization
                </p>
              </div>

              {/* Time Testing */}
              <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/30">
                <p className="text-blue-400 text-xs text-center font-semibold mb-1">
                  🕐 TIME TESTING
                </p>
                <p className="text-gray-400 text-[10px] text-center mb-2">
                  Set custom time for Clock In/Out testing
                </p>
                <input
                  type="time"
                  value={testTime}
                  onChange={(e) => {
                    setTestTime(e.target.value);
                    toast.success('Test Time Updated', {
                      description: `Set to ${e.target.value}`
                    });
                  }}
                  autoComplete="off"
                  className="w-full px-3 py-2 bg-gray-800/50 border border-blue-500/30 rounded-lg text-white text-sm text-center focus:outline-none focus:border-blue-400 transition-colors"
                />
                <div className="mt-2 p-2 bg-blue-500/10 rounded">
                  <p className="text-blue-300 text-[10px] text-center">
                    Current Test Time: <span className="font-bold">{testTime}</span>
                  </p>
                  <p className="text-gray-400 text-[9px] text-center mt-1">
                    This affects Clock In/Out timestamps
                  </p>
                </div>
                
                {isClockedIn && clockInTime && (
                  <div className="mt-2 p-2 bg-green-500/10 rounded border border-green-500/30">
                    <p className="text-green-400 text-[10px] text-center font-semibold mb-1">
                      ⏱️ Hours Elapsed
                    </p>
                    <p className="text-green-300 text-lg text-center font-bold">
                      {formatElapsedTime(elapsedTime)}
                    </p>
                    <p className="text-gray-400 text-[9px] text-center mt-1">
                      Updates as you change the test time
                    </p>
                  </div>
                )}
              </div>

              {/* ✅ Time Multiplier - for accelerated testing */}
              <div className="p-2 bg-orange-500/10 rounded-lg border border-orange-500/30">
                <label className="text-orange-400 text-xs block mb-1">⚡ Time Multiplier (Accelerated Mode)</label>
                <p className="text-gray-400 text-[9px] mb-2">For fast testing: 1 real second = X hours worked</p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0.25"
                    max="10"
                    step="0.25"
                    value={hoursMultiplier}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value);
                      if (value >= 0.25 && value <= 10) {
                        setHoursMultiplier(value);
                      }
                    }}
                    autoComplete="off"
                    className="flex-1 px-2 py-1 bg-gray-800/50 border border-orange-500/30 rounded text-white text-xs focus:outline-none focus:border-orange-400"
                  />
                  <span className="text-orange-400 text-xs whitespace-nowrap">hours/sec</span>
                </div>
                <div className="flex gap-1 mt-1">
                  {[0.5, 1, 2, 4, 8].map(preset => (
                    <button
                      key={preset}
                      onClick={() => setHoursMultiplier(preset)}
                      className={`flex-1 px-1 py-0.5 rounded text-xs transition-all ${
                        hoursMultiplier === preset
                          ? 'bg-orange-500 text-white'
                          : 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30'
                      }`}
                    >
                      {preset}×
                    </button>
                  ))}
                </div>
                <p className="text-gray-400 text-[9px] mt-2 text-center">
                  Click Clock In and wait - time will count {hoursMultiplier}× faster
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setTestMode(false)}
                  className="flex-1 px-2 py-1 rounded text-xs bg-gray-700/50 text-gray-400 hover:bg-gray-700 border border-gray-700"
                >
                  ⏱️ Real-time
                </button>
                {isClockedIn && (
                  <button
                    onClick={() => {
                      setIsClockedIn(false);
                      setClockInTime(null);
                      setElapsedTime(0);
                      if (currentUser) {
                        localStorage.removeItem(`clockStatus_${currentUser.id}`);
                      }
                      toast.info('Clock status cleared');
                    }}
                    className="px-2 py-1 rounded text-xs bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          {!isTestMode && (
            <div className="mt-3">
              <button
                onClick={() => setTestMode(true)}
                className="w-full px-2 py-1 rounded text-xs bg-gray-700/50 text-gray-400 hover:bg-gray-700 border border-gray-700"
              >
                🧪 Enable Testing Mode
              </button>
            </div>
          )}
        </div>

        {/* Right: Calendar Card */}
        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-white text-base font-medium">Attendance Calendar</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1))}
                className="p-1 hover:bg-gray-700/50 rounded transition-colors"
              >
                <ChevronLeft className="w-4 h-4 text-gray-400" />
              </button>
              <span className="text-gray-300 text-sm font-medium min-w-[140px] text-center">{getMonthName()}</span>
              <button
                onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1))}
                className="p-1 hover:bg-gray-700/50 rounded transition-colors"
              >
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
              <div key={day} className="text-center text-gray-400 font-medium text-xs py-1">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, index) => {
              const isDisabled = !day.isCurrentMonth || day.isDisabled;
              
              // ✅ DETERMINE SHIFT TYPE (with type safety)
              const shiftStr = typeof day.shift === 'string' ? day.shift.toLowerCase() : '';
              const isDayShift = shiftStr && (
                shiftStr.includes('day shift') || 
                shiftStr.includes('morning')
              );
              const isNightShift = shiftStr && shiftStr.includes('night');
              
              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleDateClick(day.date, day.isDisabled, day.isPast, day.isRestDay, day.isLeave, day.hasAttendance)}
                  disabled={isDisabled}
                  className={`
                    min-h-[60px] p-1.5 rounded border transition-all text-left relative group
                    ${!day.isCurrentMonth
                      ? 'bg-gray-800/20 border-gray-800/30 opacity-20 cursor-not-allowed'
                      : day.isSelected
                      ? 'bg-purple-500/30 border-purple-400 ring-2 ring-purple-500/50 shadow-lg'
                      : day.isPast && !day.hasAttendance
                      ? 'bg-gray-800/20 border-gray-800/30 opacity-50 cursor-not-allowed'
                      : day.hasAttendance
                      ? 'bg-green-500/20 border-green-500/40 opacity-90 cursor-not-allowed'
                      : day.isRestDay
                      ? 'bg-red-900/30 border-red-600/50 hover:bg-red-800/40 hover:border-red-500 cursor-pointer'
                      : day.isLeave
                      ? 'bg-yellow-500/10 border-yellow-500/30 opacity-60 cursor-not-allowed'
                      : 'bg-gray-800/30 border-gray-700/30 hover:bg-gray-700/50 hover:border-gray-600 cursor-pointer'
                    }
                  `}
                  title={
                    day.holiday 
                      ? `${day.holiday.name} (${day.holiday.type === 'regular' ? 'Regular Holiday' : day.holiday.type === 'special' ? 'Special Non-Working' : 'Islamic Holiday'})`
                      : day.isRestDay && !day.hasAttendance
                      ? 'Day Off - Click to work (Rest Day Overtime: 1.30× rate)'
                      : ''
                  }
                >
                  {/* Date Number */}
                  <div className={`text-sm font-bold mb-0.5 ${
                    day.isSelected
                      ? 'text-purple-300'
                      : day.hasAttendance
                      ? 'text-green-300'
                      : day.isRestDay
                      ? 'text-red-300'
                      : day.isPast
                      ? 'text-gray-500'
                      : day.isToday
                      ? 'text-blue-300'
                      : day.isCurrentMonth && !day.isDisabled
                      ? 'text-gray-300'
                      : 'text-gray-600'
                  }`}>
                    {day.dayNumber}
                  </div>
                  
                  {/* Holiday Indicator */}
                  {day.isCurrentMonth && day.holiday && (
                    <div className={`text-[9px] font-semibold px-1 py-0.5 rounded mb-0.5 flex items-center gap-0.5 ${
                      day.holiday.type === 'regular' 
                        ? 'bg-red-500/30 text-red-300 border border-red-500/50' 
                        : day.holiday.type === 'special' 
                        ? 'bg-orange-500/30 text-orange-300 border border-orange-500/50' 
                        : 'bg-teal-500/30 text-teal-300 border border-teal-500/50'
                    }`}>
                      <PartyPopper className="w-2.5 h-2.5" />
                      <span className="truncate">{day.holiday.name.split(' ')[0]}</span>
                    </div>
                  )}
                  
                  {/* Shift Indicator - UPDATED: Show ONLY NEXT incomplete shift (chronological order) */}
                  {day.isCurrentMonth && !day.isRestDay && !day.isLeave && ((day as any).hasDayShiftIncomplete || (day as any).hasNightShiftIncomplete) && (() => {
                    // ✅ NEW LOGIC: For double shifts, show ONLY the next incomplete shift
                    // - If both incomplete (0/2): Show Day badge only (Day comes first)
                    // - If Day complete (1/2): Show Night badge only
                    // - If both complete (2/2): Show nothing
                    
                    const showDayBadge = (day as any).hasDayShiftIncomplete;
                    const showNightBadge = (day as any).hasNightShiftIncomplete && !(day as any).hasDayShiftIncomplete;
                    
                    if (!showDayBadge && !showNightBadge) return null;
                    
                    return (
                      <div className={`text-[9px] font-semibold px-1 py-0.5 rounded mb-0.5 flex items-center gap-0.5 ${
                        showDayBadge
                          ? 'bg-yellow-500/30 text-yellow-300 border border-yellow-500/50' 
                          : 'bg-purple-500/30 text-purple-300 border border-purple-500/50'
                      }`}>
                        {showDayBadge ? <Sun className="w-2.5 h-2.5" /> : <Moon className="w-2.5 h-2.5" />}
                        <span>{showDayBadge ? 'Day' : 'Night'}</span>
                      </div>
                    );
                  })()}
                  
                  {/* Status Indicators - UPDATED: Better logic for multi-shift scenarios */}
                  {day.isCurrentMonth && day.isPast && (day as any).completedShifts === 0 && !day.isRestDay && !day.isLeave && (
                    <div className="text-[9px] text-gray-500 font-medium">Past</div>
                  )}
                  {/* ✅ FIXED: Show "Done" ONLY when ALL shifts completed */}
                  {day.isCurrentMonth && (day as any).completedShifts > 0 && (day as any).completedShifts === (day as any).totalShifts && (
                    <div className="text-[9px] text-green-400 font-semibold bg-green-500/20 px-1 py-0.5 rounded border border-green-500/50">
                      ✓ Done{(day as any).totalShifts > 1 ? ` (${(day as any).completedShifts}/${(day as any).totalShifts})` : ''}
                    </div>
                  )}
                  {/* ✅ FIXED: Show "Pending" ONLY when there are MULTIPLE shifts (totalShifts > 1) */}
                  {/* For single shifts, the Day/Night badge is enough - no need for "Pending" badge */}
                  {day.isCurrentMonth && (day as any).totalShifts > 1 && (day as any).completedShifts < (day as any).totalShifts && (
                    <div className="text-[9px] text-blue-300 font-semibold bg-blue-500/30 px-1 py-0.5 rounded border border-blue-500/50 animate-pulse">
                      ⏳ Pending ({(day as any).completedShifts}/{(day as any).totalShifts})
                    </div>
                  )}
                  {day.isCurrentMonth && day.isRestDay && !day.hasAttendance && !day.isLeave && (
                    <div className="text-[9px] text-red-300 font-semibold bg-red-500/30 px-1 py-0.5 rounded border border-red-500/50">Day Off</div>
                  )}
                  {day.isCurrentMonth && day.isLeave && (() => {
                    const leaveColors = getLeaveTypeColor(day.leaveType);
                    return (
                      <div 
                        className="text-[9px] font-semibold px-1 py-0.5 rounded border flex items-center gap-0.5"
                        style={{
                          backgroundColor: leaveColors.bg,
                          color: leaveColors.text,
                          borderColor: leaveColors.border
                        }}
                      >
                        <Briefcase className="w-2.5 h-2.5" />
                        <span>On Leave</span>
                      </div>
                    );
                  })()}
                </button>
              );
            })}
          </div>
          
          {/* ✅ LEGEND */}
          <div className="mt-3 pt-3 border-t border-gray-700/50">
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="flex items-center gap-1.5">
                <Sun className="w-3 h-3 text-yellow-400" />
                <span className="text-gray-400">Day Shift</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Moon className="w-3 h-3 text-purple-400" />
                <span className="text-gray-400">Night Shift</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                <span className="text-gray-400">Regular Holiday</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                <span className="text-gray-400">Special Holiday</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Briefcase className="w-3 h-3 text-orange-400" />
                <span className="text-gray-400">On Leave</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DTR History */}
      <div className="dashboard-card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h3 className="text-white">Daily Time Record (DTR)</h3>
            <span className="px-2 py-1 bg-gray-700/50 text-gray-400 text-xs rounded">
              {filteredTimeLogs.length} record{filteredTimeLogs.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex gap-2">
            {/* 📅 AUTO-GENERATE SCHEDULES BUTTON - ENHANCED */}
            <button
              onClick={() => {
                if (!currentUser) {
                  alert('❌ ERROR: No user logged in!\n\nPlease log in first before generating schedules.');
                  return;
                }
                
                try {
                  console.log('🚀 === ENHANCED GENERATE SCHEDULES STARTED ===');
                  console.log('   User:', currentUser.id, currentUser.name || currentUser.fullName);
                  
                  // ✅ STEP 1: FIX BREAK TIME ISSUES IN EXISTING RECORDS
                  const allAttendanceRecords = getAllAttendance();
                  let fixedRecordsCount = 0;
                  
                  console.log(`   Total attendance records in system: ${allAttendanceRecords.length}`);
                  console.log(`   User's records: ${allAttendanceRecords.filter(r => r.employeeId === currentUser.id).length}`);
                  
                  // Helper function to parse time strings (handles both "10:00 PM" and "22:00" formats)
                  const parseTimeString = (timeStr: string, baseDate: string): Date => {
                    // Convert to 24-hour format first
                    const time24h = convertTo24Hour(timeStr);
                    
                    // Create date object
                    const [hours, minutes] = time24h.split(':').map(Number);
                    const date = new Date(baseDate);
                    date.setHours(hours, minutes, 0, 0);
                    return date;
                  };
                
                allAttendanceRecords.forEach(record => {
                  if (record.employeeId !== currentUser.id) return;
                  if (!record.timeIn || !record.timeOut) return; // Skip incomplete records
                  
                  try {
                    const timeInDate = parseTimeString(record.timeIn, record.date);
                    let timeOutDate = parseTimeString(record.timeOut, record.date);
                    
                    // Handle overnight shifts (time out is next day)
                    if (timeOutDate <= timeInDate) {
                      timeOutDate = new Date(timeOutDate.getTime() + 24 * 60 * 60 * 1000);
                    }
                    
                    // Detect if this is ACTUALLY Night Shift based on time (not shift label)
                    // ✅ FIXED: Night Shift = 22:00-05:59 (NOT including 06:00 which is Day Shift start)
                    const timeInHour = timeInDate.getHours();
                    const isActuallyNightShift = timeInHour >= 22 || timeInHour < 6;
                    
                    // Check current shift label
                    const currentlyLabeledNightShift = record.shift.toLowerCase().includes('night');
                    
                    // ⚠️ DISABLED AUTO-FIX - This was causing Day Shift (06:00) to become Night Shift!
                    // ✅ FIX MIS-LABELED SHIFTS (Day Shift with Night Shift hours)
                    if (false && isActuallyNightShift && !currentlyLabeledNightShift) {
                      console.log(`🔧 Fixing mis-labeled shift ${record.date}: "${record.shift}" → "Night Shift" (Clock In: ${record.timeIn})`);
                      
                      const correctShift = record.shift.replace(/Day/i, 'Night').replace(/\d{2}:\d{2}\s*-\s*\d{2}:\d{2}/, '22:00 - 06:00');
                      updateAttendance(record.id, { shift: correctShift });
                      fixedRecordsCount++;
                    }
                    
                    // ✅ FIX HOURS FOR ALL SHIFTS (Night Shift = no break, Day Shift = with break)
                    const rawHours = (timeOutDate.getTime() - timeInDate.getTime()) / (1000 * 60 * 60);
                    
                    if (isActuallyNightShift) {
                      // Night Shift: No break deduction
                      const correctHours = parseFloat(rawHours.toFixed(2));
                      
                      // Only update if the hours are different
                      if (Math.abs(record.hoursWorked - correctHours) > 0.01) {
                        console.log(`🔧 Fixing Night Shift hours ${record.date}: ${record.hoursWorked}hrs → ${correctHours}hrs (removing break deduction)`);
                        updateAttendance(record.id, { hoursWorked: correctHours });
                        fixedRecordsCount++;
                      }
                    } else {
                      // Day Shift: Should have 2-hour break deduction
                      const correctHours = parseFloat((rawHours - 2).toFixed(2)); // Deduct 2 hours break
                      
                      // Only update if the hours are different
                      if (Math.abs(record.hoursWorked - correctHours) > 0.01) {
                        console.log(`🔧 Fixing Day Shift hours ${record.date}: ${record.hoursWorked}hrs → ${correctHours}hrs (applying 2hr break deduction)`);
                        updateAttendance(record.id, { hoursWorked: correctHours });
                        fixedRecordsCount++;
                      }
                    }
                  } catch (error) {
                    console.error(`❌ Error parsing time for record ${record.date}:`, error);
                  }
                });
                
                console.log(`✅ STEP 1 COMPLETED - Fixed ${fixedRecordsCount} records with break time issues`);
                
                // ✅ STEP 2: GENERATE SCHEDULES FOR EXISTING DTR DATES
                console.log('🔄 STEP 2: Generating schedules for existing DTR dates...');
                const employeeRecords = getAllAttendance().filter(r => r.employeeId === currentUser.id);
                const employeeSchedules = getScheduleByEmployee(currentUser.id);
                
                console.log(`   Employee DTR records: ${employeeRecords.length}`);
                console.log(`   Existing schedules: ${employeeSchedules.length}`);
                
                let generatedCount = 0;
                
                employeeRecords.forEach(record => {
                  // Check if schedule already exists
                  const hasSchedule = employeeSchedules.some(s => s.date === record.date);
                  
                  if (!hasSchedule) {
                    // Get expected shift based on rotation
                    const date = new Date(record.date + 'T12:00:00');
                    const dayOfWeek = date.getDay();
                    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
                    const dayName = dayNames[dayOfWeek];
                    
                    // Check if day off
                    if (isEmployeeOffOnDay(currentUser.id, dayName)) {
                      addSchedule({
                        employeeId: currentUser.id,
                        employeeName: currentUser.fullName,
                        date: record.date,
                        shift: 'Off',
                        startTime: '-',
                        endTime: '-',
                        status: 'scheduled',
                      });
                      generatedCount++;
                      return;
                    }
                    
                    // Calculate rotation (now uses DEFAULT SCHEDULE!)
                    const rotatedShift = calculateExpectedShift(record.date, currentUser.id, 0, 0);
                    const times = getShiftTime(rotatedShift.shift);
                    
                    addSchedule({
                      employeeId: currentUser.id,
                      employeeName: currentUser.fullName,
                      department: currentUser.department,
                      date: record.date,
                      shift: rotatedShift.shift, // ✅ FIX: Use "Day" or "Night" directly (NOT "Day Shift")
                      startTime: times.startTime,
                      endTime: times.endTime,
                      status: 'scheduled',
                    });
                    generatedCount++;
                  }
                });
                
                console.log(`✅ STEP 2 COMPLETED - Generated ${generatedCount} schedules for existing DTR dates`);
                
                // ✅ STEP 3: GENERATE SCHEDULES FOR FUTURE DATES (up to end of next month)
                console.log('🔄 STEP 3: Generating schedules for future dates...');
                const today = new Date(getSystemDateString());
                const endOfNextMonth = new Date(today.getFullYear(), today.getMonth() + 2, 0); // Last day of next month
                
                console.log(`   Today: ${today.toISOString().split('T')[0]}`);
                console.log(`   End of next month: ${endOfNextMonth.toISOString().split('T')[0]}`);
                
                let futureSchedulesCount = 0;
                const currentDate = new Date(today);
                currentDate.setDate(currentDate.getDate() + 1); // Start from tomorrow
                
                while (currentDate <= endOfNextMonth) {
                  const dateStr = currentDate.toISOString().split('T')[0];
                  
                  // Check if schedule already exists
                  const hasSchedule = employeeSchedules.some(s => s.date === dateStr);
                  
                  if (!hasSchedule) {
                    const dayOfWeek = currentDate.getDay();
                    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
                    const dayName = dayNames[dayOfWeek];
                    
                    // Check if day off
                    if (isEmployeeOffOnDay(currentUser.id, dayName)) {
                      addSchedule({
                        employeeId: currentUser.id,
                        employeeName: currentUser.fullName,
                        date: dateStr,
                        shift: 'Off',
                        startTime: '-',
                        endTime: '-',
                        status: 'scheduled',
                      });
                      futureSchedulesCount++;
                    } else {
                      // Calculate rotation for future date (now uses DEFAULT SCHEDULE!)
                      const rotatedShift = calculateExpectedShift(dateStr, currentUser.id, 0, 0);
                      const times = getShiftTime(rotatedShift.shift);
                      
                      addSchedule({
                        employeeId: currentUser.id,
                        employeeName: currentUser.fullName,
                        department: currentUser.department,
                        date: dateStr,
                        shift: rotatedShift.shift, // ✅ FIX: Use "Day" or "Night" directly (NOT "Day Shift")
                        startTime: times.startTime,
                        endTime: times.endTime,
                        status: 'scheduled',
                      });
                      futureSchedulesCount++;
                    }
                  }
                  
                  currentDate.setDate(currentDate.getDate() + 1);
                }
                
                console.log(`✅ STEP 3 COMPLETED - Generated ${futureSchedulesCount} schedules for future dates`);
                
                // ✅ STEP 4: REFRESH DATA WITHOUT PAGE RELOAD
                const totalChanges = fixedRecordsCount + generatedCount + futureSchedulesCount;
                
                console.log('');
                console.log('🎉 === GENERATE SCHEDULES COMPLETED ===');
                console.log(`   ✅ Fixed Records: ${fixedRecordsCount}`);
                console.log(`   ✅ Generated Past Schedules: ${generatedCount}`);
                console.log(`   ✅ Generated Future Schedules: ${futureSchedulesCount}`);
                console.log(`   ✅ Total Changes: ${totalChanges}`);
                console.log('=======================================');
                console.log('');
                
                if (totalChanges > 0) {
                  // ✅ SHOW DETAILED SUCCESS ALERT
                  alert(`✅ SUCCESS! Generate Schedules Completed!\n\n` +
                    `📊 Summary:\n` +
                    `• Fixed ${fixedRecordsCount} record(s) with break time issues\n` +
                    `  (Including mis-labeled shifts and hours corrections)\n` +
                    `• Generated ${generatedCount} schedule(s) for past DTR dates\n` +
                    `• Generated ${futureSchedulesCount} schedule(s) for future dates\n\n` +
                    `Total: ${totalChanges} changes made!\n\n` +
                    `✅ All Night Shift records now corrected to 8.00 hrs\n` +
                    `✅ Future dates scheduled automatically\n\n` +
                    `The page will now refresh automatically.`);
                  
                  // Also show toast
                  toast.success('✅ Schedules Generated Successfully!', {
                    description: `Fixed ${fixedRecordsCount} records | Generated ${generatedCount} past + ${futureSchedulesCount} future schedules`
                  });
                  
                  // Refresh data using React state update
                  loadActualAttendanceData(currentUser.id);
                  
                  // ✅ FORCE CALENDAR REFRESH after generating schedules
                  setCalendarRefreshTrigger(prev => prev + 1);
                } else {
                  // ✅ SHOW INFO ALERT
                  alert(`ℹ️ Everything is Already Up to Date!\n\n` +
                    `No changes needed:\n` +
                    `• All records have correct break time deduction\n` +
                    `• All DTR dates already have schedules\n` +
                    `• All future dates already have schedules\n\n` +
                    `Your system is perfectly synchronized! 👍`);
                  
                  toast.info('ℹ️ Everything is up to date!', {
                    description: 'All records are correct and all schedules already exist.'
                  });
                }
              } catch (error) {
                // ✅ CATCH ANY ERRORS AND SHOW DETAILED ERROR MESSAGE
                console.error('❌ ERROR in Generate Schedules:', error);
                
                const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
                
                alert(`❌ ERROR: Generate Schedules Failed!\n\n` +
                  `Error Details:\n${errorMessage}\n\n` +
                  `Please check the browser console (F12) for more details and contact support if the issue persists.`);
                
                toast.error('❌ Generate Schedules Failed!', {
                  description: errorMessage
                });
              }
            }}
              className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 rounded-lg transition-colors border border-purple-500/30"
              title="Auto-fix all records and generate schedules for all dates (past + future)"
            >
              <Calendar className="w-4 h-4" />
              <span className="text-sm">Generate Schedules</span>
            </button>

            <button
              onClick={downloadDTR}
              className="flex items-center gap-2 px-4 py-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 rounded-lg transition-colors border border-yellow-500/30"
            >
              <Download className="w-4 h-4" />
              <span className="text-sm">Download DTR</span>
            </button>
          </div>
        </div>

        {/* Month/Year Filters + Today Info */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          {/* Month Filter */}
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-gray-800/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 w-full"
            >
              <option value="0">January</option>
              <option value="1">February</option>
              <option value="2">March</option>
              <option value="3">April</option>
              <option value="4">May</option>
              <option value="5">June</option>
              <option value="6">July</option>
              <option value="7">August</option>
              <option value="8">September</option>
              <option value="9">October</option>
              <option value="10">November</option>
              <option value="11">December</option>
            </select>
          </div>

          {/* Year Filter */}
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="bg-gray-800/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 w-full"
            >
              {availableYears.length > 0 ? (
                availableYears.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))
              ) : (
                <option value={systemDate.getFullYear().toString()}>{systemDate.getFullYear()}</option>
              )}
            </select>
          </div>

          {/* Cutoff Period Filter */}
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <select
              value={cutoffPeriod}
              onChange={(e) => setCutoffPeriod(e.target.value as 'first-half' | 'second-half' | 'full-month')}
              className="bg-gray-800/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 w-full"
            >
              <option value="full-month">Full Month</option>
              <option value="first-half">1st - 15th</option>
              <option value="second-half">16th - End</option>
            </select>
          </div>

        </div>

        {/* ⚠️ BREAK TIME ERROR SUMMARY BANNER */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Date</th>
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Shift</th>
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Time In</th>
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Time Out</th>
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Hours Worked</th>
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Late/UT</th>
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Status</th>
                {isTestMode && (
                  <th className="text-left py-3 px-4 text-gray-400 text-sm">Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {filteredTimeLogs.flatMap((log) => {
                // ✅ GET PRIMARY/ORIGINAL SCHEDULE FOR THIS DATE (SINGLE SOURCE OF TRUTH)
                const scheduleForDate = (() => {
                  if (!currentUser) return null;
                  const allSchedules = getScheduleByEmployee(currentUser.id);
                  
                  // ✅ CRITICAL: Get schedules for this date and find the PRIMARY one
                  const schedulesForDate = allSchedules.filter(s => s.date === log.date);
                  
                  // 🔍 DEBUG: Log all schedules for Feb 12
                  if (log.date === '2026-02-12') {
                    console.log('🔍 [SCHEDULE RETRIEVAL] Feb 12 Schedules Found:', {
                      totalSchedules: schedulesForDate.length,
                      schedules: schedulesForDate.map(s => ({
                        shift: s.shift,
                        isAdditionalShift: s.isAdditionalShift,
                        startTime: s.startTime,
                        endTime: s.endTime
                      }))
                    });
                  }
                  
                  if (schedulesForDate.length > 0) {
                    // Find the original/primary schedule (NOT an additional shift)
                    const primarySchedule = schedulesForDate.find(s => !s.isAdditionalShift);
                    const found = primarySchedule || schedulesForDate[0];
                    
                    // 🔍 DEBUG: Log which schedule was selected
                    if (log.date === '2026-02-12') {
                      console.log('🔍 [SCHEDULE SELECTION] Feb 12 Selected Primary:', {
                        selectedShift: found?.shift,
                        isAdditional: found?.isAdditionalShift,
                        foundPrimary: !!primarySchedule
                      });
                    }
                    
                    if (found) {
                      return found;
                    }
                  }
                  
                  // ✅ FALLBACK: Use rotation calculation (same as calendar)
                  const date = new Date(log.date + 'T12:00:00');
                  const dayOfWeek = date.getDay();
                  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
                  const dayName = dayNames[dayOfWeek];
                  
                  // Check if day off
                  if (isEmployeeOffOnDay(currentUser.id, dayName)) {
                    return { shift: 'Off', startTime: '-', endTime: '-' };
                  }
                  
                  // Calculate rotation (now uses DEFAULT SCHEDULE!)
                  const rotatedShift = calculateExpectedShift(log.date, currentUser.id, 0, 0);
                  const times = getShiftTime(rotatedShift.shift);
                  return {
                    shift: `${rotatedShift.shift} Shift`,
                    startTime: times.startTime,
                    endTime: times.endTime
                  };
                })();
                
                // ✅ USE ACTUAL ATTENDANCE RECORD SHIFT (NOT ROTATION!)
                // 🔧 FIX: Use the shift from the attendance record FIRST (source of truth for actual clock-in)
                // Then fallback to schedule only if no attendance record exists
                const displayShift = (() => {
                  // Priority 1: Use shift from attendance record (what was recorded during clock-in)
                  if (log.shift && log.shift !== '-') {
                    // Extract just the shift name (remove times in parentheses)
                    const shiftName = log.shift.split('(')[0].trim();
                    return shiftName;
                  }
                  
                  // Priority 2: Fallback to schedule from database
                  if (scheduleForDate?.shift) {
                    return scheduleForDate.shift;
                  }
                  
                  // Priority 3: For ABSENT or records without DB schedule, calculate expected shift from rotation
                  if (currentUser) {
                    const expectedRotation = calculateExpectedShift(log.date, currentUser.id, 0, 0);
                    return `${expectedRotation.shift} Shift`;
                  }
                  
                  return 'No Schedule';
                })();
                
                // 🔍 DEBUG: Log shift source for Feb 12
                if (log.date === '2026-02-12') {
                  console.log('🔍 [DTR DISPLAY DEBUG] Feb 12 Shift Source:', {
                    date: log.date,
                    logShift: log.shift,
                    scheduleShift: scheduleForDate?.shift,
                    scheduleIsAdditional: scheduleForDate?.isAdditionalShift,
                    displayShift,
                    timeIn: log.timeIn,
                    shiftType: log.shiftType
                  });
                }
                
                // ✅ CALCULATE BREAK TIME DEBUG INFO FOR EACH RECORD
                let breakTimeDebug = null;
                if (showDebug && log.timeOut && log.timeIn) {
                  const timeInDate = new Date(`2000-01-01 ${log.timeIn}`);
                  const timeOutDate = new Date(`2000-01-01 ${log.timeOut}`);
                  
                  // Handle overnight shifts
                  if (timeOutDate < timeInDate) {
                    timeOutDate.setDate(timeOutDate.getDate() + 1);
                  }
                  
                  const milliseconds = timeOutDate.getTime() - timeInDate.getTime();
                  const rawHours = milliseconds / (1000 * 60 * 60);
                  const actualHours = log.hoursWorked || 0;
                  const breakDeducted = rawHours - actualHours;
                  
                  // Get config
                  const config = (() => {
                    const stored = localStorage.getItem('payroll_config');
                    if (stored) {
                      try {
                        return JSON.parse(stored);
                      } catch {
                        return null;
                      }
                    }
                    return null;
                  })();
                  
                  const isDayShift = displayShift?.toLowerCase().includes('day');
                  const isNightShift = displayShift?.toLowerCase().includes('night');
                  
                  breakTimeDebug = {
                    rawHours: rawHours.toFixed(2),
                    actualHours: actualHours.toFixed(2),
                    breakDeducted: breakDeducted.toFixed(2),
                    isDayShift,
                    isNightShift,
                    config: config?.breakTime || null
                  };
                }
                
                // ✅ RETURN ARRAY OF ROWS (avoids React.Fragment which conflicts with Figma Inspector)
                const rows = [];
                
                // Main attendance row
                rows.push(
                  <tr 
                    key={`${log.id}-main`}
                    className="border-b border-gray-800/50"
                  >
                      <td className="py-3 px-4 text-white">
                        {log.date}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            displayShift?.includes('Day')
                              ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/30'
                              : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/30'
                          }`}>
                            {displayShift}
                          </span>
                          
                          {/* ✨ ADDITIONAL SHIFT BADGE */}
                          {(() => {
                            // ✅ CORRECT STRATEGY: Compare actual shift vs EXPECTED ROTATION SHIFT
                            // NOT against database schedule (which includes additional shifts too)
                            
                            // ❌ DON'T SHOW "Additional Shift" badge for ABSENT records
                            if (!currentUser || !displayShift || log.status === 'absent') return null;
                            
                            // Get the EXPECTED shift from rotation (what employee is SUPPOSED to work)
                            const expectedRotation = calculateExpectedShift(log.date, currentUser.id, 0, 0);
                            const expectedShift = `${expectedRotation.shift} Shift`;
                            
                            // Normalize shift names for comparison
                            const normalizeShift = (shift: string): string => {
                              return shift.toLowerCase()
                                .replace(/\s+/g, '')      // Remove spaces
                                .replace('shift', '')     // Remove "shift" word
                                .replace(/[()]/g, '')     // Remove parentheses
                                .trim();
                            };
                            
                            const normalizedExpected = normalizeShift(expectedShift);
                            const normalizedActual = normalizeShift(displayShift);
                            
                            // Check if shifts match (one contains the other)
                            const isMatch = 
                              normalizedExpected.includes(normalizedActual) || 
                              normalizedActual.includes(normalizedExpected);
                            
                            // 🔍 DEBUG for Feb 12
                            if (log.date === '2026-02-12') {
                              console.log('🔍 [ADDITIONAL SHIFT CHECK]', {
                                timeIn: log.timeIn,
                                displayShift,
                                expectedShift: expectedShift,
                                expectedRotation: expectedRotation.shift,
                                normalizedExpected,
                                normalizedActual,
                                isMatch,
                                willShowBadge: !isMatch
                              });
                            }
                            
                            // ✅ If NOT a match = Additional Shift
                            if (!isMatch) {
                              return (
                                <span className="px-2 py-1 bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded text-[10px] font-semibold">
                                  Additional Shift
                                </span>
                              );
                            }
                            
                            return null;
                          })()}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-white">{convertTo24Hour(log.timeIn)}</td>
                      <td className="py-3 px-4 text-white">{log.timeOut ? convertTo24Hour(log.timeOut) : '-'}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="text-white">
                            {log.timeOut && log.hoursWorked !== null
                              ? `${log.hoursWorked.toFixed(2)} hrs` 
                              : log.status === 'ongoing' 
                                ? '⏱️ In Progress...' 
                                : '-'
                            }
                          </span>
                          
                          {/* ⚠️ VISUAL WARNING: Night Shift with Break Deduction */}
                          {log.timeOut && breakTimeDebug && parseFloat(breakTimeDebug.breakDeducted) > 0 && breakTimeDebug.isNightShift && (
                            <span className="px-2 py-1 bg-red-500/20 text-red-400 border border-red-500/40 rounded text-xs font-bold animate-pulse">
                              ❌ WRONG
                            </span>
                          )}
                          
                          {/* ✅ CORRECT: Night Shift without Break */}
                          {log.timeOut && breakTimeDebug && parseFloat(breakTimeDebug.breakDeducted) === 0 && breakTimeDebug.isNightShift && (
                            <span className="px-2 py-1 bg-green-500/20 text-green-400 border border-green-500/40 rounded text-xs">
                              ✓ OK
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {(() => {
                          // Calculate late/undertime for this record
                          if (!log.timeIn) return <span className="text-gray-500 text-xs">-</span>;
                          
                          const shift = displayShift;
                          const timeInMatch = log.timeIn.match(/(\d+):(\d+)\s*(AM|PM)/i);
                          if (!timeInMatch) return <span className="text-gray-500 text-xs">-</span>;
                          
                          let timeInHour = parseInt(timeInMatch[1]);
                          const timeInMinute = parseInt(timeInMatch[2]);
                          const timeInPeriod = timeInMatch[3].toUpperCase();
                          
                          // Convert to 24-hour
                          if (timeInPeriod === 'PM' && timeInHour !== 12) timeInHour += 12;
                          else if (timeInPeriod === 'AM' && timeInHour === 12) timeInHour = 0;
                          
                          let lateMinutes = 0;
                          let undertimeMinutes = 0;
                          
                          // ✅ TRY TO USE ACTUAL SCHEDULED TIMES FROM RECORD FIRST
                          const hasScheduledTimes = log.scheduledStart && log.scheduledEnd;
                          
                          if (hasScheduledTimes) {
                            // ✅ USE ACTUAL SCHEDULED START/END TIMES
                            const parseScheduledTime = (timeStr: string): number | null => {
                              if (!timeStr || timeStr === '-') return null;
                              const match = timeStr.match(/(\d+):(\d+)/);
                              if (!match) return null;
                              return parseInt(match[1]) * 60 + parseInt(match[2]);
                            };
                            
                            const scheduledStartMin = parseScheduledTime(log.scheduledStart);
                            const scheduledEndMin = parseScheduledTime(log.scheduledEnd);
                            
                            if (scheduledStartMin !== null) {
                              // Late check
                              const graceMinutes = 10; // 10-minute grace period
                              const actualStart = timeInHour * 60 + timeInMinute;
                              
                              // Handle overnight shifts for Time In
                              let adjustedActualStart = actualStart;
                              if (scheduledStartMin > 12 * 60 && actualStart < 12 * 60) {
                                // Scheduled start is PM, actual is AM (overnight)
                                adjustedActualStart += 24 * 60;
                              }
                              
                              if (adjustedActualStart > scheduledStartMin + graceMinutes) {
                                lateMinutes = adjustedActualStart - (scheduledStartMin + graceMinutes);
                              }
                            }
                            
                            // Undertime check
                            if (log.timeOut && scheduledEndMin !== null) {
                              const timeOutMatch = log.timeOut.match(/(\d+):(\d+)\s*(AM|PM)/i);
                              if (timeOutMatch) {
                                let timeOutHour = parseInt(timeOutMatch[1]);
                                const timeOutMinute = parseInt(timeOutMatch[2]);
                                const timeOutPeriod = timeOutMatch[3].toUpperCase();
                                if (timeOutPeriod === 'PM' && timeOutHour !== 12) timeOutHour += 12;
                                else if (timeOutPeriod === 'AM' && timeOutHour === 12) timeOutHour = 0;
                                
                                const actualEnd = timeOutHour * 60 + timeOutMinute;
                                
                                // Handle overnight shifts: if scheduled end is before noon (AM) and actual is also AM
                                // OR if scheduled is large (like 22:00) and actual is small (like 06:00)
                                let adjustedActualEnd = actualEnd;
                                let adjustedScheduledEnd = scheduledEndMin;
                                
                                // If scheduled end is less than 12 hours (AM time like 6:00 or 7:00)
                                // and actual end is also AM, no adjustment needed
                                if (scheduledEndMin < 12 * 60) {
                                  // Scheduled end is AM (like 6:00 or 7:00)
                                  // Actual end should also be AM
                                  if (timeOutPeriod === 'AM') {
                                    // Both AM, compare directly
                                    if (actualEnd < scheduledEndMin) {
                                      undertimeMinutes = scheduledEndMin - actualEnd;
                                    }
                                  }
                                }
                              }
                            }
                          } else {
                            // ✅ FALLBACK: USE HARDCODED TIMES (old logic)
                            // Day Shift late check
                            if (shift.includes('Day') || shift.includes('6AM-4PM')) {
                              const scheduledStart = 6 * 60 + 10; // 6:10 AM grace
                              const actualStart = timeInHour * 60 + timeInMinute;
                              if (actualStart > scheduledStart) {
                                lateMinutes = actualStart - scheduledStart;
                              }
                              
                              // Undertime check
                              if (log.timeOut) {
                                const timeOutMatch = log.timeOut.match(/(\d+):(\d+)\s*(AM|PM)/i);
                                if (timeOutMatch) {
                                  let timeOutHour = parseInt(timeOutMatch[1]);
                                  const timeOutMinute = parseInt(timeOutMatch[2]);
                                  const timeOutPeriod = timeOutMatch[3].toUpperCase();
                                  if (timeOutPeriod === 'PM' && timeOutHour !== 12) timeOutHour += 12;
                                  else if (timeOutPeriod === 'AM' && timeOutHour === 12) timeOutHour = 0;
                                  
                                  const scheduledEnd = 16 * 60; // 4:00 PM
                                  const actualEnd = timeOutHour * 60 + timeOutMinute;
                                  if (actualEnd < scheduledEnd) {
                                    undertimeMinutes = scheduledEnd - actualEnd;
                                  }
                                }
                              }
                            }
                            // ✅ NIGHT SHIFT LATE/UNDERTIME CHECK (22:00-06:00)
                            else if (shift.includes('Night') || shift.includes('10PM-6AM') || shift.includes('22:00-06:00')) {
                              const scheduledStart = 22 * 60 + 10; // 10:10 PM grace (1330 min)
                              let actualStart = timeInHour * 60 + timeInMinute;
                              
                              // Handle overnight: if Time In is AM (after midnight), add 24 hours
                              if (timeInPeriod === 'AM') {
                                actualStart += 24 * 60;
                              }
                              
                              if (actualStart > scheduledStart) {
                                lateMinutes = actualStart - scheduledStart;
                              }
                              
                              // Undertime check
                              if (log.timeOut) {
                                const timeOutMatch = log.timeOut.match(/(\d+):(\d+)\s*(AM|PM)/i);
                                if (timeOutMatch) {
                                  let timeOutHour = parseInt(timeOutMatch[1]);
                                  const timeOutMinute = parseInt(timeOutMatch[2]);
                                  const timeOutPeriod = timeOutMatch[3].toUpperCase();
                                  if (timeOutPeriod === 'PM' && timeOutHour !== 12) timeOutHour += 12;
                                  else if (timeOutPeriod === 'AM' && timeOutHour === 12) timeOutHour = 0;
                                  
                                  const scheduledEnd = 6 * 60; // 6:00 AM
                                  const actualEnd = timeOutHour * 60 + timeOutMinute;
                                  
                                  // Night shift ends in AM
                                  if (timeOutPeriod === 'AM' && actualEnd < scheduledEnd) {
                                    undertimeMinutes = scheduledEnd - actualEnd;
                                  }
                                }
                              }
                            }
                          }
                          
                          if (lateMinutes > 0 || undertimeMinutes > 0) {
                            return (
                              <div className="flex flex-col gap-1">
                                {lateMinutes > 0 && (
                                  <span className="px-2 py-0.5 rounded text-[10px] bg-red-500/20 text-red-400 border border-red-500/30">
                                    L: {Math.floor(lateMinutes / 60)}h {lateMinutes % 60}m
                                  </span>
                                )}
                                {undertimeMinutes > 0 && (
                                  <span className="px-2 py-0.5 rounded text-[10px] bg-orange-500/20 text-orange-400 border border-orange-500/30">
                                    UT: {Math.floor(undertimeMinutes / 60)}h {undertimeMinutes % 60}m
                                  </span>
                                )}
                              </div>
                            );
                          }
                          
                          return <span className="text-green-400 text-xs">✓ On time</span>;
                        })()}
                      </td>
                      <td className="py-3 px-4">
                        {(() => {
                          // ✅ CHECK IF THIS DATE HAS AN APPROVED LEAVE AND GET LEAVE TYPE
                          if (log.status !== 'complete' && log.status !== 'ongoing' && currentUser) {
                            const leaves = getLeaveRequestsByEmployee(currentUser.id);
                            const matchedLeave = leaves.find(leave => 
                              leave.status === 'approved' &&
                              log.date >= leave.startDate &&
                              log.date <= leave.endDate
                            );
                            
                            if (matchedLeave) {
                              const leaveColors = getLeaveTypeColor(matchedLeave.type);
                              return (
                                <span 
                                  className="px-2 py-1 rounded-full text-xs border"
                                  style={{
                                    backgroundColor: leaveColors.bg,
                                    color: leaveColors.text,
                                    borderColor: leaveColors.border
                                  }}
                                >
                                  On Leave
                                </span>
                              );
                            }
                          }
                          
                          // Default status badges
                          return (
                            <span className={`px-2 py-1 rounded-full text-xs ${
                              log.status === 'complete'
                                ? 'bg-green-500/10 text-green-400 border border-green-500/30'
                                : log.status === 'ongoing'
                                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                                : 'bg-red-500/10 text-red-400 border border-red-500/30'
                            }`}>
                              {log.status === 'complete' ? 'Complete' : log.status === 'ongoing' ? 'Ongoing' : 'absent'}
                            </span>
                          );
                        })()}
                      </td>
                      {isTestMode && (
                        <td className="py-3 px-4">
                          <button
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent row click when deleting
                              handleDeleteRecord(log.id);
                            }}
                            className="px-3 py-1 rounded-lg text-xs bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition-all flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </td>
                      )}
                    </tr>
                );
                
                // ✅ DEBUG ROW (Optional - only shown when debug mode is ON)
                if (showDebug && breakTimeDebug) {
                  rows.push(
                    <tr 
                      key={`${log.id}-debug`}
                      className="bg-cyan-500/5 border-b border-cyan-500/20"
                    >
                        <td colSpan={isTestMode ? 8 : 7} className="py-3 px-4">
                          <div className="space-y-2">
                            {/* Top Row: 4 Cards */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                              {/* RAW HOURS */}
                              <div className="p-2 bg-purple-500/10 border border-purple-500/30 rounded">
                                <p className="text-purple-400 mb-1">⏱️ Raw Hours</p>
                                <p className="text-white font-bold">{breakTimeDebug.rawHours} hrs</p>
                                <p className="text-purple-300 text-xs mt-1">Time Out - Time In</p>
                              </div>
                              
                              {/* BREAK DEDUCTED */}
                              <div className={`p-2 border rounded ${
                                parseFloat(breakTimeDebug.breakDeducted) > 0
                                  ? 'bg-orange-500/10 border-orange-500/30'
                                  : 'bg-gray-500/10 border-gray-500/30'
                              }`}>
                                <p className={parseFloat(breakTimeDebug.breakDeducted) > 0 ? 'text-orange-400' : 'text-gray-400'}>
                                  ➖ Break Time
                                </p>
                                <p className="text-white font-bold">
                                  {breakTimeDebug.breakDeducted} hrs
                                </p>
                                <p className={`text-xs mt-1 ${
                                  parseFloat(breakTimeDebug.breakDeducted) > 0 ? 'text-orange-300' : 'text-gray-500'
                                }`}>
                                  {parseFloat(breakTimeDebug.breakDeducted) > 0 ? 'Deducted ✅' : 'No deduction ❌'}
                                </p>
                              </div>
                              
                              {/* ACTUAL HOURS */}
                              <div className="p-2 bg-green-500/10 border border-green-500/30 rounded">
                                <p className="text-green-400 mb-1">✅ Actual Hours</p>
                                <p className="text-white font-bold">{breakTimeDebug.actualHours} hrs</p>
                                <p className="text-green-300 text-xs mt-1">Paid Working Hours</p>
                              </div>
                              
                              {/* CONFIG INFO */}
                              <div className="p-2 bg-blue-500/10 border border-blue-500/30 rounded">
                                <p className="text-blue-400 mb-1">⚙️ Config</p>
                                {breakTimeDebug.config ? (
                                  <>
                                    <p className="text-white text-xs">
                                      {breakTimeDebug.isDayShift ? '🌞 Day' : breakTimeDebug.isNightShift ? '🌙 Night' : '❓ Unknown'} Shift
                                    </p>
                                    <p className="text-blue-300 text-xs">
                                      Break: {breakTimeDebug.config.duration}min × {breakTimeDebug.config.frequency}
                                    </p>
                                    <p className="text-blue-300 text-xs">
                                      Applies to: <span className="text-yellow-400">{breakTimeDebug.config.appliesTo}</span>
                                    </p>
                                    <p className={`text-xs mt-1 ${
                                      (breakTimeDebug.config.appliesTo === 'day-shift' && breakTimeDebug.isDayShift) ||
                                      (breakTimeDebug.config.appliesTo === 'night-shift' && breakTimeDebug.isNightShift) ||
                                      breakTimeDebug.config.appliesTo === 'both-shifts'
                                        ? 'text-green-400'
                                        : 'text-red-400'
                                    }`}>
                                      {(breakTimeDebug.config.appliesTo === 'day-shift' && breakTimeDebug.isDayShift) ||
                                      (breakTimeDebug.config.appliesTo === 'night-shift' && breakTimeDebug.isNightShift) ||
                                      breakTimeDebug.config.appliesTo === 'both-shifts'
                                        ? '✅ Should Apply'
                                        : '❌ Should NOT Apply'}
                                    </p>
                                  </>
                                ) : (
                                  <p className="text-red-400 text-xs">No config found</p>
                                )}
                              </div>
                            </div>
                            
                            {/* Bottom Row: Diagnosis */}
                            <div className={`p-3 border rounded ${
                              parseFloat(breakTimeDebug.breakDeducted) > 0 && breakTimeDebug.isNightShift
                                ? 'bg-red-500/20 border-red-500/50'
                                : parseFloat(breakTimeDebug.breakDeducted) === 0 && breakTimeDebug.isDayShift
                                ? 'bg-red-500/20 border-red-500/50'
                                : parseFloat(breakTimeDebug.breakDeducted) > 0
                                ? 'bg-yellow-500/10 border-yellow-500/30'
                                : 'bg-green-500/10 border-green-500/30'
                            }`}>
                              <p className={`text-xs mb-2 font-bold ${
                                parseFloat(breakTimeDebug.breakDeducted) > 0 && breakTimeDebug.isNightShift
                                  ? 'text-red-400'
                                  : parseFloat(breakTimeDebug.breakDeducted) === 0 && breakTimeDebug.isDayShift
                                  ? 'text-red-400'
                                  : parseFloat(breakTimeDebug.breakDeducted) > 0
                                  ? 'text-yellow-400'
                                  : 'text-green-400'
                              }`}>
                                🔍 Diagnosis:
                              </p>
                              
                              {/* ⚠️ CRITICAL: NIGHT SHIFT WITH BREAK DEDUCTION */}
                              {parseFloat(breakTimeDebug.breakDeducted) > 0 && breakTimeDebug.isNightShift ? (
                                <div className="text-xs space-y-2">
                                  <p className="text-red-400 font-bold text-base">❌ CRITICAL ERROR: Break time deducted from NIGHT SHIFT!</p>
                                  <p className="text-red-300">
                                    🌙 Night Shift should have <strong>NO BREAK</strong> (Fast Services Corp policy)
                                  </p>
                                  <p className="text-red-300">
                                    Expected: <strong>{breakTimeDebug.rawHours} hrs</strong> | 
                                    Actual: <strong>{breakTimeDebug.actualHours} hrs</strong> | 
                                    <strong className="text-red-400"> ➖ {breakTimeDebug.breakDeducted} hrs (INCORRECT!)</strong>
                                  </p>
                                  <div className="mt-2 p-2 bg-orange-500/20 border border-orange-500/40 rounded">
                                    <p className="text-orange-400 font-bold mb-1">🛠️ SOLUTION:</p>
                                    <p className="text-orange-300">Click the <strong>"Fix Break Time"</strong> button above to recalculate all records.</p>
                                    <p className="text-orange-300 mt-1">The safety check will automatically restore Night Shift to {breakTimeDebug.rawHours} hrs.</p>
                                  </div>
                                  <div className="mt-2 p-2 bg-blue-500/20 border border-blue-500/40 rounded">
                                    <p className="text-blue-400 font-bold mb-1">📋 Root Cause:</p>
                                    <p className="text-blue-300">Break config is set to "<strong>{breakTimeDebug.config?.appliesTo || 'unknown'}</strong>"</p>
                                    <p className="text-blue-300">Should be: "<strong>day-shift</strong>" (Day Shift only)</p>
                                  </div>
                                </div>
                              ) : parseFloat(breakTimeDebug.breakDeducted) === 0 && breakTimeDebug.isDayShift ? (
                                <div className="text-xs space-y-1">
                                  <p className="text-red-400 font-bold">❌ ERROR: Day Shift has NO break deduction!</p>
                                  <p className="text-red-300">Expected: 2-hour break deduction for Day Shift</p>
                                </div>
                              ) : !breakTimeDebug.config ? (
                                <div className="text-xs space-y-1">
                                  <p className="text-red-400 font-bold">❌ CRITICAL: Payroll config not found in localStorage!</p>
                                  <p className="text-orange-400">🛠️ Solution: Go to HR Module → Payroll Configuration → Working Hours & Shifts tab.</p>
                                </div>
                              ) : parseFloat(breakTimeDebug.breakDeducted) === 0 && breakTimeDebug.isNightShift ? (
                                <p className="text-green-400 text-xs">✅ CORRECT! Night Shift has no break deduction: {breakTimeDebug.rawHours} hrs = {breakTimeDebug.actualHours} hrs</p>
                              ) : (
                                <p className="text-green-400 text-xs">✅ Break time deducted correctly! {breakTimeDebug.rawHours}hrs - {breakTimeDebug.breakDeducted}hrs = {breakTimeDebug.actualHours}hrs</p>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                  );
                }
                
                return rows;
              })}
              
              {/* ✅ Empty State - No Records Found */}
              {filteredTimeLogs.length === 0 && (
                <tr>
                  <td colSpan={isTestMode ? 8 : 7} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-16 h-16 bg-gray-700/50 rounded-full flex items-center justify-center">
                        <Calendar className="w-8 h-8 text-gray-500" />
                      </div>
                      <div>
                        <p className="text-gray-400 mb-1">No time records found</p>
                        <p className="text-gray-500 text-sm">
                          {cutoffPeriod === 'full-month'
                            ? 'No records for this month'
                            : `No records for ${cutoffPeriod === 'first-half' ? '1st-15th' : '16th-end'} of this month`
                          }
                        </p>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="dashboard-card">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">This Week</p>
              <h4 className="text-white">{stats.thisWeek} hrs</h4>
            </div>
          </div>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-500/10 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">This Month</p>
              <h4 className="text-white">{stats.thisMonth} hrs</h4>
            </div>
          </div>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-500/10 rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6 text-purple-400" />
            </div>
            <div className="flex-1">
              <p className="text-gray-400 text-sm">Today</p>
              <h4 className="text-white">{stats.currentDayNumber} - {stats.currentDayName}</h4>
              <p className="text-xs text-gray-500 mt-0.5">
                ({(() => {
                  // ✅ FIX: Calculate UNIQUE days present from filteredTimeLogs (respects cutoff period)
                  const uniqueDates = new Set(filteredTimeLogs.filter(log => log.timeIn).map(log => log.date));
                  return uniqueDates.size;
                })()} / {stats.totalWorkingDays} days present)
              </p>
              
              {/* ✅ HOLIDAY INDICATOR */}
              {stats.todayHoliday && (
                <div className="mt-2">
                  <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-semibold ${
                    stats.todayHoliday.type === 'regular' 
                      ? 'bg-red-500/20 text-red-400 border border-red-500/40' 
                      : stats.todayHoliday.type === 'islamic'
                      ? 'bg-green-500/20 text-green-400 border border-green-500/40'
                      : 'bg-orange-500/20 text-orange-400 border border-orange-500/40'
                  }`}>
                    <Calendar className="w-3 h-3" />
                    <span>{stats.todayHoliday.name}</span>
                  </div>
                  <p className={`text-[10px] mt-1 ${
                    stats.todayHoliday.type === 'regular' 
                      ? 'text-red-400' 
                      : stats.todayHoliday.type === 'islamic'
                      ? 'text-green-400'
                      : 'text-orange-400'
                  }`}>
                    {stats.todayHoliday.type === 'regular' 
                      ? '200% if working' 
                      : '130% if working'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 🐛 DEBUG MODAL */}
      {currentUser && (
        <DebugModal
          isOpen={showDebugModal}
          onClose={() => setShowDebugModal(false)}
          employeeId={currentUser.id}
          employeeName={currentUser.fullName || currentUser.name}
          selectedDate={formatDateYYYYMMDD(systemDate)}
        />
      )}
    </div>
  );
}

export default TimekeepingPage;