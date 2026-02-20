import { useState, useEffect, useCallback } from 'react';
import { Calendar, Clock, AlertCircle, Info, CheckCircle, Sun, Moon, ChevronLeft, ChevronRight, Umbrella } from 'lucide-react';
import { toast } from 'sonner';
import ScheduleDebugPanel from './ScheduleDebugPanel'; // ✅ DEBUG PANEL
import {
  getScheduleByEmployee,
  ScheduleEntry as StoredScheduleEntry,
  getAttendanceByEmployee,
  AttendanceRecord,
} from '../../utils/attendanceStorage';
import {
  isEmployeeOffOnDay,
} from '../../utils/dayOffStorage';
import { initializePayrollConfig } from '../../utils/initializePayrollConfig';
import { 
  getSystemDate, 
  formatDateYYYYMMDD, 
  isTestModeEnabled, 
  setTestMode, 
  setTestDate 
} from '../../utils/systemDateStorage';
import { getLeaveRequestsByEmployee } from '../../utils/requestStorage';
import { getAllUsers } from '../../utils/userStorage';
import { calculateExpectedShift, getShiftTime } from '../../utils/scheduleRotationUtils';
import { getPhilippineHolidays, isHoliday, Holiday as PhilippineHoliday } from '../../utils/philippineHolidays';
import { 
  getEligibleSlotsForEmployee, 
  takeShiftSwapSlot 
} from '../../utils/shiftSwapUtils';

interface Holiday {
  id: string;
  name: string;
  date: string;
  category: 'regular' | 'special-nonworking' | 'special-working' | 'islamic' | 'special';
  payMultiplier: number;
}

function SchedulePage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [shiftFilter, setShiftFilter] = useState<'all' | 'day' | 'night'>('all');
  
  // ✅ SHIFT SWAP STATE
  const [showShiftSwapModal, setShowShiftSwapModal] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<any>(null);
  
  // ✅ TESTING MODE STATE
  const [testingMode, setTestingModeState] = useState(isTestModeEnabled());
  const [testingDateState, setTestingDateState] = useState(() => {
    const systemDate = getSystemDate();
    return formatDateYYYYMMDD(systemDate);
  });

  // ✅ LOAD LEAVE TYPES FOR COLOR CODING
  const getLeaveTypeColor = (leaveTypeName: string): string => {
    const savedLeaveTypes = localStorage.getItem('payroll_leave_types');
    if (!savedLeaveTypes) return '#a855f7'; // Default purple
    
    const leaveTypes = JSON.parse(savedLeaveTypes);
    const leaveType = leaveTypes.find((lt: any) => 
      lt.name === leaveTypeName || 
      lt.name.toLowerCase().includes(leaveTypeName.toLowerCase())
    );
    
    return leaveType?.color || '#a855f7'; // Default purple if not found
  };

  // ✅ HELPER FUNCTION: Get local date string (YYYY-MM-DD)
  const getLocalDateString = (date: Date = new Date()): string => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  // Load holidays from Payroll Configuration
  useEffect(() => {
    // ✅ LOAD PHILIPPINE HOLIDAYS FOR CURRENT YEAR
    const year = currentMonth.getFullYear();
    const philippineHolidays = getPhilippineHolidays(year);
    
    // Convert to local holiday format
    const convertedHolidays: Holiday[] = philippineHolidays.map((ph, index) => ({
      id: `PH${year}-${index + 1}`,
      name: ph.name,
      date: ph.date,
      category: ph.type === 'regular' ? 'regular' : ph.type === 'islamic' ? 'islamic' : 'special-nonworking',
      payMultiplier: ph.workingRate / 100, // Convert percentage to multiplier
    }));
    
    setHolidays(convertedHolidays);
    console.log(`✅ Loaded ${convertedHolidays.length} Philippine holidays for ${year}`);
    
    initializePayrollConfig();
  }, [currentMonth]);

  // Load current user and schedule data
  useEffect(() => {
    const user = localStorage.getItem('currentUser');
    if (user) {
      const userData = JSON.parse(user);
      setCurrentUser(userData);
      
      // ✅ DEBUG: Log total schedules for this user
      const schedules = getScheduleByEmployee(userData.id);
      console.log(`📅 SchedulePage loaded for ${userData.fullName}. Total schedules: ${schedules.length}`);
      if (schedules.length > 0) {
        console.log('First schedule:', schedules[0]);
        console.log('Last schedule:', schedules[schedules.length - 1]);
      }
    }
    
    // ✅ LISTEN FOR SCHEDULE UPDATES
    const handleScheduleUpdate = () => {
      console.log('🔄 scheduleUpdated event received! Force re-render...');
      
      // Re-fetch schedules to verify update
      if (user) {
        const userData = JSON.parse(user);
        const schedules = getScheduleByEmployee(userData.id);
        console.log(`📅 After update: ${userData.fullName} has ${schedules.length} schedules`);
      }
      
      toast.success('Schedule Updated!', {
        description: 'Your schedule has been refreshed'
      });
      
      // Force re-render by creating a new Date object
      setCurrentMonth(prev => new Date(prev.getTime()));
    };
    
    // ✅ LISTEN FOR USER SESSION UPDATES (e.g., department changed in User Management)
    const handleSessionUpdate = () => {
      console.log('🔄 userSessionUpdated event received! Reloading user data...');
      
      const updatedUser = localStorage.getItem('currentUser');
      if (updatedUser) {
        const userData = JSON.parse(updatedUser);
        setCurrentUser(userData);
        console.log(`✅ Updated currentUser state:`, userData);
        
        toast.info('Profile Updated!', {
          description: 'Your profile information has been updated. Schedule recalculated.'
        });
        
        // Force re-render
        setCurrentMonth(prev => new Date(prev.getTime()));
      }
    };
    
    window.addEventListener('scheduleUpdated', handleScheduleUpdate);
    window.addEventListener('userSessionUpdated', handleSessionUpdate);
    
    return () => {
      window.removeEventListener('scheduleUpdated', handleScheduleUpdate);
      window.removeEventListener('userSessionUpdated', handleSessionUpdate);
    };
  }, []);

  // Helper function to check if a date is a holiday
  const getHolidayForDate = (dateStr: string): Holiday | null => {
    return holidays.find(h => h.date === dateStr) || null;
  };

  // Helper function to get holiday badge color
  const getHolidayColor = (category: string) => {
    switch (category) {
      case 'regular':
        return { bg: 'bg-red-500/20', border: 'border-red-500/40', text: 'text-red-400', dot: 'bg-red-400' };
      case 'special-nonworking':
        return { bg: 'bg-orange-500/20', border: 'border-orange-500/40', text: 'text-orange-400', dot: 'bg-orange-400' };
      case 'islamic':
        return { bg: 'bg-green-500/20', border: 'border-green-500/40', text: 'text-green-400', dot: 'bg-green-400' };
      default:
        return { bg: 'bg-blue-500/20', border: 'border-blue-500/40', text: 'text-blue-400', dot: 'bg-blue-400' };
    }
  };

  // ✅ CALCULATE EXPECTED SHIFT FOR ANY DATE
  const getExpectedShift = (dateStr: string) => {
    // ✅ FIRST: Check if there's a saved schedule for this date
    if (currentUser) {
      const schedules = getScheduleByEmployee(currentUser.id);
      const savedSchedule = schedules.find(s => s.date === dateStr);
      
      if (savedSchedule) {
        // ✅ DEBUG: Log EVERY schedule found (not just first)
        console.log(`✅ SchedulePage: Found saved schedule for ${dateStr}:`, {
          employee: currentUser.fullName,
          shift: savedSchedule.shift,
          time: `${savedSchedule.startTime}-${savedSchedule.endTime}`
        });
        
        return {
          shift: savedSchedule.shift,
          startTime: savedSchedule.startTime,
          endTime: savedSchedule.endTime
        };
      } else if (schedules.length > 0) {
        // ✅ DEBUG: Log when date not found in schedules
        console.log(`⚠️ SchedulePage: No schedule found for ${dateStr}. Total schedules: ${schedules.length}. Date range: ${schedules[0]?.date} to ${schedules[schedules.length-1]?.date}`);
      } else {
        console.log(`⚠️ SchedulePage: NO SCHEDULES in database for employee ${currentUser.fullName} (${currentUser.id})`);
      }
    }
    
    // ✅ FALLBACK: If no saved schedule, use automatic rotation calculation
    // This ensures employees see the SAME rotated schedule that HR/Admin generates,
    // even before HR saves schedules to the database
    
    if (!currentUser) {
      return { shift: 'Off', startTime: '-', endTime: '-' };
    }

    // First check day off configuration
    const date = new Date(dateStr + 'T12:00:00');
    const dayOfWeek = date.getDay();
    
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = dayNames[dayOfWeek];
    
    if (isEmployeeOffOnDay(currentUser.id, dayName)) {
      console.log(`📅 SchedulePage: Day off for ${dateStr} (${dayName})`);
      return { shift: 'Off', startTime: '-', endTime: '-' };
    }

    // ✅ USE SHARED ROTATION CALCULATION
    // This now uses DEFAULT SCHEDULE for original 100 employees (U001-U100)
    // No need for department index or alphabetical sorting!
    // calculateExpectedShift handles everything internally
    
    const rotatedShift = calculateExpectedShift(dateStr, currentUser.id, 0, 0);
    const times = getShiftTime(rotatedShift.shift);
    
    // ✅ Reduced logging to prevent console spam
    // console.log(`🔄 SchedulePage: Using ROTATION for ${dateStr}: ${rotatedShift.shift}`);
    
    return {
      shift: rotatedShift.shift,
      startTime: times.startTime,
      endTime: times.endTime
    };
  };

  // ✅ CHECK IF DATE HAS APPROVED LEAVE
  const getLeaveForDate = (dateStr: string) => {
    if (!currentUser) return null;
    
    // ✅ FIRST CHECK: Is this date a day-off for the employee?
    const date = new Date(dateStr + 'T00:00:00');
    const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = dayNames[dayOfWeek];
    
    // ❌ Don't show leave on day-offs
    if (isEmployeeOffOnDay(currentUser.id, dayName)) {
      return null; // This is a scheduled day-off, not a leave
    }
    
    const leaveRequests = getLeaveRequestsByEmployee(currentUser.id);
    const approvedLeaves = leaveRequests.filter(req => req.status === 'approved');
    
    for (const leave of approvedLeaves) {
      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);
      const checkDate = new Date(dateStr);
      
      if (checkDate >= startDate && checkDate <= endDate) {
        return leave;
      }
    }
    
    return null;
  };

  // ✅ CHECK IF DATE HAS COMPLETED ATTENDANCE
  const isDateCompleted = (dateStr: string): boolean => {
    if (!currentUser) return false;
    
    const attendanceRecords = getAttendanceByEmployee(currentUser.id);
    const attendance = attendanceRecords.find(a => a.date === dateStr);
    
    return !!(attendance && attendance.timeIn && attendance.timeOut);
  };

  // ✅ GENERATE CALENDAR DAYS FOR CURRENT MONTH
  const getCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    // First day of month
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    // Start from Sunday of the first week
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - startDate.getDay());
    
    // Generate 6 weeks (42 days) to cover all possible month layouts
    const days = [];
    const currentDate = new Date(startDate);
    
    for (let i = 0; i < 42; i++) {
      const dateStr = getLocalDateString(currentDate);
      const isCurrentMonth = currentDate.getMonth() === month;
      
      // ✅ FIX: COMBINE SHIFTS - EXPECTED (rotation) + ACQUIRED (shift swap) + COMPLETED (attendance)
      // This ensures Feb 10 shows "Day + Night" instead of just "Night"
      const combinedShifts: string[] = [];
      
      if (currentUser) {
        // Step 1: Get EXPECTED shift from rotation (this is the BASE shift, always present)
        const shiftInfo = getExpectedShift(dateStr);
        if (shiftInfo.shift === 'Day' || shiftInfo.shift === 'Night') {
          // Check if this is NOT a day-off
          if (shiftInfo.shift !== 'Off') {
            combinedShifts.push(shiftInfo.shift);
          }
        }
        
        // Step 2: Add ACQUIRED shifts from schedule database (additional shifts from shift swap)
        const scheduleRecords = getScheduleByEmployee(currentUser.id);
        const schedules = scheduleRecords.filter(s => s.date === dateStr);
        schedules.forEach(sch => {
          const shiftType = sch.shift.toLowerCase().includes('night') ? 'Night' : 'Day';
          // Only add if it's DIFFERENT from the expected shift (= acquired additional shift)
          if (!combinedShifts.includes(shiftType)) {
            combinedShifts.push(shiftType);
          }
        });
        
        // Step 3: Ensure completed attendance is reflected (in case expected shift was changed)
        const attendanceRecords = getAttendanceByEmployee(currentUser.id);
        const attendance = attendanceRecords.filter(a => a.date === dateStr && a.timeIn && a.timeOut);
        attendance.forEach(att => {
          const shiftType = att.shift.toLowerCase().includes('night') ? 'Night' : 'Day';
          if (!combinedShifts.includes(shiftType)) {
            combinedShifts.push(shiftType);
          }
        });
      }
      
      // Sort: Day first, then Night
      combinedShifts.sort((a, b) => a === 'Day' ? -1 : 1);
      
      const finalShift = combinedShifts.length > 0 ? combinedShifts.join(' + ') : getExpectedShift(dateStr).shift;
      const shiftInfo = getExpectedShift(dateStr);
      
      const holiday = getHolidayForDate(dateStr);
      const leave = getLeaveForDate(dateStr);
      const isCompleted = isDateCompleted(dateStr);
      
      const todayStr = testingMode ? testingDateState : getLocalDateString();
      const isToday = dateStr === todayStr;
      
      days.push({
        date: new Date(currentDate),
        dateStr,
        dayNumber: currentDate.getDate(),
        isCurrentMonth,
        isToday,
        shift: finalShift,  // ✅ Now shows "Day + Night" for double shifts!
        timeStart: shiftInfo.startTime,
        timeEnd: shiftInfo.endTime,
        holiday,
        leave,
        isCompleted
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return days;
  };

  // ✅ CALCULATE TODAY'S SCHEDULE
  const getTodayScheduleInfo = () => {
    const now = new Date();
    const localDateStr = getLocalDateString(now);
    const currentDate = testingMode ? testingDateState : localDateStr;
    
    const date = new Date(currentDate + 'T12:00:00');
    const dayOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][date.getDay()];
    
    const attendanceRecords = currentUser ? getAttendanceByEmployee(currentUser.id) : [];
    const todayAttendance = attendanceRecords.find(a => a.date === currentDate);
    
    const expectedShift = getExpectedShift(currentDate);
    const leave = getLeaveForDate(currentDate);
    const holiday = getHolidayForDate(currentDate);
    
    return {
      date: currentDate,
      dayOfWeek,
      shift: expectedShift.shift,
      scheduledStart: expectedShift.startTime,
      scheduledEnd: expectedShift.endTime,
      actualTimeIn: todayAttendance?.timeIn || null,
      actualTimeOut: todayAttendance?.timeOut || null,
      hasAttendance: !!todayAttendance,
      leave,
      holiday
    };
  };

  const todayScheduleInfo = getTodayScheduleInfo();
  const calendarDays = getCalendarDays();
  
  // Filter calendar days based on shift filter
  const filteredDays = shiftFilter === 'all' 
    ? calendarDays 
    : calendarDays.map(day => ({
        ...day,
        isHighlighted: day.shift.toLowerCase() === shiftFilter
      }));

  const monthName = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  
  // Count shift types in current month
  const currentMonthDays = calendarDays.filter(d => d.isCurrentMonth);
  const dayShiftCount = currentMonthDays.filter(d => d.shift === 'Day').length;
  const nightShiftCount = currentMonthDays.filter(d => d.shift === 'Night').length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-white mb-2 text-3xl font-bold">My Schedule</h2>
        <p className="text-gray-400 text-base">View your work schedule and shift rotation</p>
      </div>

      {/* Today's Schedule Highlight */}
      <div className="dashboard-card bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-white mb-1 text-xl font-bold">
              Today&apos;s Schedule
              {testingMode && <span className="ml-2 text-xs text-orange-400">(Testing Mode)</span>}
            </h3>
            <p className="text-gray-400 text-base">{todayScheduleInfo.dayOfWeek}, {todayScheduleInfo.date}</p>
          </div>
          <span className="px-3 py-1 bg-green-500/10 text-green-400 border border-green-500/30 rounded-full text-sm">
            ● Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 p-4 bg-gray-800/50 rounded-lg">
            {todayScheduleInfo.leave ? (
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <Umbrella className="w-6 h-6 text-purple-400" />
              </div>
            ) : todayScheduleInfo.shift === 'Day' ? (
              <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                <Sun className="w-6 h-6 text-yellow-400" />
              </div>
            ) : todayScheduleInfo.shift === 'Night' ? (
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <Moon className="w-6 h-6 text-blue-400" />
              </div>
            ) : (
              <div className="w-12 h-12 bg-gray-500/20 rounded-lg flex items-center justify-center">
                <Info className="w-6 h-6 text-gray-400" />
              </div>
            )}
            <div>
              <p className="text-gray-400 text-sm">Shift Type</p>
              <p className="text-white font-semibold text-lg">
                {todayScheduleInfo.leave 
                  ? `On Leave (${todayScheduleInfo.leave.type})`
                  : todayScheduleInfo.shift === 'Off' 
                  ? 'Rest Day' 
                  : `${todayScheduleInfo.shift} Shift`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-gray-800/50 rounded-lg">
            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Time In</p>
              <p className="text-white font-semibold">
                {todayScheduleInfo.actualTimeIn || (
                  <span className="text-gray-500 text-sm">Not clocked in</span>
                )}
              </p>
              <p className="text-gray-500 text-xs">Scheduled: {todayScheduleInfo.scheduledStart}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-gray-800/50 rounded-lg">
            <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Time Out</p>
              <p className="text-white font-semibold">
                {todayScheduleInfo.actualTimeOut || (
                  <span className="text-gray-500 text-sm">Not clocked out</span>
                )}
              </p>
              <p className="text-gray-500 text-xs">Scheduled: {todayScheduleInfo.scheduledEnd}</p>
            </div>
          </div>
        </div>

        {/* Holiday Badge for Today */}
        {todayScheduleInfo.holiday && (
          <div className={`mt-4 p-3 rounded-lg border ${getHolidayColor(todayScheduleInfo.holiday.category).bg} ${getHolidayColor(todayScheduleInfo.holiday.category).border}`}>
            <div className="flex items-center justify-between">
              <p className={`font-semibold ${getHolidayColor(todayScheduleInfo.holiday.category).text}`}>
                {todayScheduleInfo.holiday.name}
              </p>
              <span className={`text-sm px-3 py-1 rounded ${getHolidayColor(todayScheduleInfo.holiday.category).bg} ${getHolidayColor(todayScheduleInfo.holiday.category).text}`}>
                {todayScheduleInfo.holiday.payMultiplier}x Pay
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 📅 CALENDAR VIEW */}
      <div className="dashboard-card">
        {/* Calendar Header with Navigation */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-400" />
            </button>
            <h3 className="text-white text-2xl font-bold min-w-[200px] text-center">{monthName}</h3>
            <button
              onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Shift Filter Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShiftFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                shiftFilter === 'all'
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : 'bg-gray-700/50 text-gray-400 border border-gray-600 hover:bg-gray-700'
              }`}
            >
              All Days
            </button>
            <button
              onClick={() => setShiftFilter('day')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                shiftFilter === 'day'
                  ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                  : 'bg-gray-700/50 text-gray-400 border border-gray-600 hover:bg-gray-700'
              }`}
            >
              <Sun className="w-4 h-4" />
              Day Shift ({dayShiftCount})
            </button>
            <button
              onClick={() => setShiftFilter('night')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                shiftFilter === 'night'
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                  : 'bg-gray-700/50 text-gray-400 border border-gray-600 hover:bg-gray-700'
              }`}
            >
              <Moon className="w-4 h-4" />
              Night Shift ({nightShiftCount})
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-2 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-gray-400 font-semibold text-sm py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-2">
          {filteredDays.map((day, index) => {
            const holidayColors = day.holiday ? getHolidayColor(day.holiday.category) : null;
            const isFiltered = shiftFilter !== 'all' && day.shift.toLowerCase() !== shiftFilter;
            
            // ✅ CHECK IF THIS DATE HAS AVAILABLE SHIFT SWAP SLOTS
            // Two different scenarios:
            // 1. AVAILABLE SLOT (not yet acquired) - show green indicator to GET the slot
            // 2. ACQUIRED SLOT (already taken) - don't show indicator here, Timekeeping handles it
            
            const availableSlot = currentUser && day.isCurrentMonth ? getEligibleSlotsForEmployee(currentUser.id, day.dateStr) : null;
            
            // Check if employee has ALREADY ACQUIRED this slot (has additional schedule)
            const employeeSchedules = currentUser ? getScheduleByEmployee(currentUser.id).filter(s => s.date === day.dateStr) : [];
            const hasAcquiredAdditionalShift = employeeSchedules.some(s => s.isAdditionalShift);
            
            // Only show "Available Slot" if slot exists AND employee hasn't acquired it yet
            const hasAvailableSlot = !!availableSlot && !hasAcquiredAdditionalShift;
            
            // ✅ CHECK IF THIS IS A SWAPPED SHIFT (saved schedule exists and differs from predicted)
            const isSwappedShift = currentUser && day.isCurrentMonth && (() => {
              const schedules = getScheduleByEmployee(currentUser.id);
              const savedSchedule = schedules.find(s => s.date === day.dateStr);
              
              if (!savedSchedule) return false; // No saved schedule = not swapped
              
              // Calculate what the predicted shift SHOULD be (using DEFAULT SCHEDULE now!)
              const predicted = calculateExpectedShift(day.dateStr, currentUser.id, 0, 0);
              
              // If saved shift differs from predicted, it's swapped!
              return savedSchedule.shift !== predicted.shift;
            })();
            
            // ✅ Get dynamic leave color based on leave type
            const leaveColor = day.leave ? getLeaveTypeColor(day.leave.type) : '#a855f7';
            const leaveColorRgb = (() => {
              const hex = leaveColor.replace('#', '');
              const r = parseInt(hex.substring(0, 2), 16);
              const g = parseInt(hex.substring(2, 4), 16);
              const b = parseInt(hex.substring(4, 6), 16);
              return { r, g, b };
            })();
            
            // ✅ HANDLE SLOT CLICK
            const handleSlotClick = () => {
              if (hasAvailableSlot && availableSlot) {
                setSelectedSlot({
                  ...availableSlot,
                  date: day.dateStr, // ✅ FIX: Use dateStr (YYYY-MM-DD), not date object
                  currentShift: day.shift
                });
                setShowShiftSwapModal(true);
              }
            };
            
            return (
              <div
                key={index}
                onClick={hasAvailableSlot ? handleSlotClick : undefined}
                className={`
                  min-h-[120px] p-3 rounded-lg border transition-all
                  ${hasAvailableSlot ? 'cursor-pointer hover:scale-105 hover:shadow-xl' : ''}
                  ${!day.isCurrentMonth 
                    ? 'bg-gray-800/20 border-gray-800/30 opacity-40' 
                    : hasAvailableSlot
                    ? 'bg-green-500/20 border-green-500 ring-2 ring-green-500/50'
                    : day.isToday
                    ? 'bg-blue-500/20 border-blue-500/50 ring-2 ring-blue-500/30'
                    : day.holiday
                    ? `${holidayColors?.bg} ${holidayColors?.border}`
                    : day.shift?.includes('Day')
                    ? 'bg-yellow-900/25 border-yellow-800/40'
                    : day.shift?.includes('Night')
                    ? 'bg-purple-900/30 border-purple-800/40'
                    : 'bg-gray-800/30 border-gray-700/30'
                  }
                  ${isFiltered ? 'opacity-30' : 'opacity-100'}
                `}
                style={day.leave && day.isCurrentMonth ? {
                  backgroundColor: `rgba(${leaveColorRgb.r}, ${leaveColorRgb.g}, ${leaveColorRgb.b}, 0.2)`,
                  borderColor: `rgba(${leaveColorRgb.r}, ${leaveColorRgb.g}, ${leaveColorRgb.b}, 0.4)`
                } : {}}
              >
                {/* Date Number */}
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xl font-bold ${
                    day.isToday 
                      ? 'text-blue-400' 
                      : day.isCurrentMonth 
                      ? 'text-white' 
                      : 'text-gray-600'
                  }`}>
                    {day.dayNumber}
                  </span>
                  
                  {/* Completed Checkmark */}
                  {day.isCompleted && day.isCurrentMonth && (
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  )}
                </div>

                {/* Shift Badge */}
                {day.isCurrentMonth && (
                  <div className="space-y-1">
                    {day.leave ? (
                      <div 
                        className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium"
                        style={{
                          backgroundColor: `rgba(${leaveColorRgb.r}, ${leaveColorRgb.g}, ${leaveColorRgb.b}, 0.3)`,
                          color: leaveColor
                        }}
                      >
                        <Umbrella className="w-3 h-3" />
                        <span>On Leave</span>
                      </div>
                    ) : day.shift?.includes('+') ? (
                      /* ✅ DOUBLE SHIFT: Show both badges */
                      <div className="flex items-center gap-1">
                        <div className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-yellow-500/30 text-yellow-300">
                          <Sun className="w-3 h-3" />
                        </div>
                        <div className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-purple-500/30 text-purple-300">
                          <Moon className="w-3 h-3" />
                        </div>
                      </div>
                    ) : day.shift?.includes('Day') ? (
                      <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${isSwappedShift ? 'bg-blue-500/30 text-blue-300 ring-1 ring-blue-400' : 'bg-yellow-500/30 text-yellow-300'}`}>
                        <Sun className="w-3 h-3" />
                        <span>Day{isSwappedShift ? ' ↔️' : ''}</span>
                      </div>
                    ) : day.shift?.includes('Night') ? (
                      <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${isSwappedShift ? 'bg-blue-500/30 text-blue-300 ring-1 ring-blue-400' : 'bg-purple-500/30 text-purple-300'}`}>
                        <Moon className="w-3 h-3" />
                        <span>Night{isSwappedShift ? ' ↔️' : ''}</span>
                      </div>
                    ) : (
                      <div className="px-2 py-1 bg-gray-700/30 rounded text-xs text-gray-500 font-medium">
                        Off
                      </div>
                    )}

                    {/* Time Range */}
                    {!day.leave && day.shift !== 'Off' && (
                      <div>
                        <div className="text-xs text-gray-400 px-2">
                          {day.timeStart} - {day.timeEnd}
                        </div>
                        {isSwappedShift && (
                          <div className="mt-1 px-2 py-0.5 bg-blue-500/20 border border-blue-500/40 rounded text-center">
                            <span className="text-[10px] text-blue-300 font-bold">↔️ Swapped Shift</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* ✅ AVAILABLE SHIFT SWAP SLOT INDICATOR */}
                    {hasAvailableSlot && availableSlot && (
                      <div className="mt-1 p-2 rounded border border-green-500 bg-green-500/20 animate-pulse">
                        <p className="text-xs text-green-300 font-bold leading-tight">
                          🎯 Available Slot
                        </p>
                        <p className="text-[10px] text-green-400 mt-0.5">
                          {availableSlot.originalShift} from {availableSlot.originalEmployeeName}
                        </p>
                        <div className="mt-1 px-2 py-0.5 bg-green-500/30 border border-green-500/50 rounded text-center">
                          <span className="text-[10px] text-green-200 font-bold">Click to Get Shift</span>
                        </div>
                      </div>
                    )}
                    
                    {/* Holiday Badge - FULL NAME + PAY RATE */}
                    {day.holiday && (
                      <div className={`mt-1 p-2 rounded border ${holidayColors?.border} ${holidayColors?.bg}`}>
                        <p className={`text-xs ${holidayColors?.text} font-semibold leading-tight`}>
                          {day.holiday.name}
                        </p>
                        <div className="flex items-center justify-between mt-1">
                          <span className={`text-[10px] ${holidayColors?.text} opacity-80`}>
                            {day.holiday.category === 'regular' ? 'Regular' : 
                             day.holiday.category === 'islamic' ? 'Islamic' : 'Special'}
                          </span>
                          <span className={`text-[10px] ${holidayColors?.text} font-bold px-1.5 py-0.5 rounded ${holidayColors?.bg} border ${holidayColors?.border}`}>
                            {day.holiday.category === 'regular' ? '200%' : 
                             day.holiday.category === 'special-nonworking' ? '130%' : 
                             day.holiday.category === 'islamic' ? '130%' : '100%'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-6 pt-6 border-t border-gray-700">
          <h4 className="text-white font-semibold mb-3 text-base">Legend</h4>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-yellow-500/20 border border-yellow-500/30 rounded flex items-center justify-center">
                <Sun className="w-4 h-4 text-yellow-400" />
              </div>
              <span className="text-gray-400 text-sm">Day Shift</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-purple-500/20 border border-purple-500/30 rounded flex items-center justify-center">
                <Moon className="w-4 h-4 text-purple-400" />
              </div>
              <span className="text-gray-400 text-sm">Night Shift</span>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded flex items-center justify-center relative overflow-hidden border border-gray-600/50">
                {/* Multi-color gradient background for leave types */}
                <div className="absolute inset-0 bg-gradient-to-r from-orange-500/40 via-blue-500/40 via-pink-500/40 to-red-500/40"></div>
                <Umbrella className="w-4 h-4 text-white relative z-10" />
              </div>
              <span className="text-gray-400 text-sm">On Leave</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-red-500/20 border border-red-500/40 rounded flex items-center justify-center">
                <span className="text-red-400 text-xs">🎉</span>
              </div>
              <span className="text-gray-400 text-sm">Holiday</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-400" />
              <span className="text-gray-400 text-sm">Completed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Schedule Overview Info */}
      <div className="dashboard-card">
        <h3 className="text-white mb-4 text-lg font-bold">Shift Pattern Information</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
            <div className="flex items-center gap-3">
              <Sun className="w-6 h-6 text-yellow-400" />
              <span className="text-white font-semibold text-base">Day Shift</span>
            </div>
            <span className="text-gray-400 text-base">6:00 AM - 4:00 PM (2h break)</span>
          </div>

          <div className="flex items-center justify-between p-4 bg-purple-500/10 rounded-lg border border-purple-500/30">
            <div className="flex items-center gap-3">
              <Moon className="w-6 h-6 text-purple-400" />
              <span className="text-white font-semibold text-base">Night Shift</span>
            </div>
            <span className="text-gray-400 text-base">10:00 PM - 6:00 AM (no break)</span>
          </div>

          <div className="mt-4 p-4 bg-gray-800/50 rounded-lg">
            <p className="text-gray-400 text-sm">
              <AlertCircle className="w-4 h-4 inline mr-1" />
              Your schedule follows an automated day/night rotation pattern
            </p>
          </div>
        </div>
      </div>

      {/* 🇵🇭 Philippine Holiday Pay Rules */}
      <div className="dashboard-card bg-gradient-to-br from-purple-500/10 to-blue-600/5 border-purple-500/20">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
            <Info className="w-5 h-5 text-purple-400" />
          </div>
          <h3 className="text-white text-lg font-bold">Philippine Holiday Pay Rules</h3>
        </div>

        <div className="space-y-3">
          {/* Regular Holidays */}
          <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/30">
            <div className="flex items-start justify-between mb-2">
              <span className="text-red-400 font-bold text-base">Regular Holidays:</span>
              <span className="px-3 py-1 bg-red-500/20 border border-red-500/40 rounded text-red-300 font-bold text-sm">
                200% (2.0×)
              </span>
            </div>
            <p className="text-gray-300 text-sm">
              for work performed
            </p>
          </div>

          {/* Special Non-Working */}
          <div className="p-4 bg-orange-500/10 rounded-lg border border-orange-500/30">
            <div className="flex items-start justify-between mb-2">
              <span className="text-orange-400 font-bold text-base">Special Non-Working:</span>
              <span className="px-3 py-1 bg-orange-500/20 border border-orange-500/40 rounded text-orange-300 font-bold text-sm">
                130% (1.3×)
              </span>
            </div>
            <p className="text-gray-300 text-sm">
              for work performed
            </p>
          </div>

          {/* Special Working Day */}
          <div className="p-4 bg-gray-500/10 rounded-lg border border-gray-500/30">
            <div className="flex items-start justify-between mb-2">
              <span className="text-gray-400 font-bold text-base">Additional Days:</span>
              <span className="px-3 py-1 bg-gray-500/20 border border-gray-500/40 rounded text-gray-300 font-bold text-sm">
                Varies
              </span>
            </div>
            <p className="text-gray-300 text-sm">
              (e.g., Chinese New Year) - Declared by Presidential Proclamation
            </p>
          </div>

          {/* Islamic Holidays */}
          <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/30">
            <div className="flex items-start justify-between mb-2">
              <span className="text-green-400 font-bold text-base">Islamic Holidays:</span>
              <span className="px-3 py-1 bg-green-500/20 border border-green-500/40 rounded text-green-300 font-bold text-sm">
                130% (1.3×)
              </span>
            </div>
            <p className="text-gray-300 text-sm">
              for work performed (movable dates)
            </p>
          </div>

          {/* Important Note */}
          <div className="mt-4 p-4 bg-blue-500/10 rounded-lg border border-blue-500/30">
            <p className="text-blue-300 text-sm flex items-start gap-2">
              <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>
                <strong>Important:</strong> If employee does not work on regular holidays, they still receive 100% of daily rate
              </span>
            </p>
          </div>
        </div>
      </div>
      
      {/* ✅ SHIFT SWAP CONFIRMATION MODAL */}
      {showShiftSwapModal && selectedSlot && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 border border-gray-700 rounded-xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-white mb-4">Get Shift Swap Slot</h3>
            
            <div className="space-y-4 mb-6">
              <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <p className="text-sm text-gray-400 mb-1">Date:</p>
                <p className="text-white font-semibold">{selectedSlot.date}</p>
              </div>
              
              <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                <p className="text-sm text-gray-400 mb-1">Your Current Shift:</p>
                <p className="text-yellow-400 font-semibold">{selectedSlot.currentShift}</p>
              </div>
              
              <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                <p className="text-sm text-gray-400 mb-1">New Shift (from {selectedSlot.originalEmployeeName}):</p>
                <p className="text-green-400 font-semibold">{selectedSlot.originalShift}</p>
              </div>
              
              <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                <p className="text-xs text-orange-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>First Come First Serve (FCFS):</strong> Once you confirm, this slot will be immediately assigned to you and unavailable to others.
                  </span>
                </p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowShiftSwapModal(false);
                  setSelectedSlot(null);
                }}
                className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  console.log('🔄 Taking shift swap slot:', {
                    slotId: selectedSlot.id,
                    date: selectedSlot.date,
                    currentShift: selectedSlot.currentShift,
                    newShift: selectedSlot.originalShift,
                    employeeId: currentUser.id,
                    employeeName: currentUser.fullName
                  });
                  
                  const success = takeShiftSwapSlot(
                    selectedSlot.id,
                    currentUser.id,
                    currentUser.fullName
                  );
                  
                  if (success) {
                    console.log('✅ Shift swap successful! Refreshing calendar...');
                    
                    // Verify schedule was updated
                    const schedules = getScheduleByEmployee(currentUser.id);
                    const updatedSchedule = schedules.find(s => s.date === selectedSlot.date);
                    console.log('📅 Updated schedule:', updatedSchedule);
                    
                    toast.success('Shift Swap Successful!', {
                      description: `You now have ${selectedSlot.originalShift} shift on ${selectedSlot.date}`
                    });
                    
                    // Refresh schedule
                    window.dispatchEvent(new Event('scheduleUpdated'));
                    setCurrentMonth(prev => new Date(prev.getTime()));
                  } else {
                    toast.error('Failed to Get Slot', {
                      description: 'The slot may have been taken by another employee'
                    });
                  }
                  
                  setShowShiftSwapModal(false);
                  setSelectedSlot(null);
                }}
                className="flex-1 px-4 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-bold transition-colors"
              >
                ✅ Get Shift
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ DEBUG PANEL - Floating button in bottom-right corner */}
      {currentUser && (
        <ScheduleDebugPanel 
          employeeId={currentUser.id}
          employeeName={currentUser.name || currentUser.fullName || 'Unknown'}
        />
      )}
    </div>
  );
}

export default SchedulePage;