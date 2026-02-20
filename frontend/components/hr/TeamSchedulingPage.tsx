import { useState, useEffect } from 'react';
import { Calendar, User, Clock, CheckCircle, Download, Printer, Save, Sun, Moon, Settings, Building2, Briefcase, Users as UsersIcon, CheckSquare, Search, Filter, Zap, AlertCircle, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import {
  getScheduleByDateRange,
  addSchedule,
  updateSchedule,
  ScheduleEntry,
  deleteSchedulesByDateRange,
  getAllSchedules,
  clearAllSchedules,
} from '../../utils/attendanceStorage';
import { getAllUsers } from '../../utils/userStorage';
import { getAllLeaveRequests } from '../../utils/requestStorage';
import { getAllShiftSwapSlots, createShiftSwapSlot } from '../../utils/shiftSwapUtils';
import {
  getAllDayOffConfigs,
  setEmployeesOffOnDay,
  getEmployeesOffOnDay,
  isEmployeeOffOnDay,
  DayOffConfig,
} from '../../utils/dayOffStorage';
import { getDefaultScheduleForEmployee, isOriginalEmployee } from '../../utils/scheduleStorage'; // ✅ NEW: Default Schedule System
import { printDocument } from '../../utils/printManager';
import { getSystemDate, formatDateYYYYMMDD } from '../../utils/systemDateStorage'; // ✅ IMPORT SYSTEM DATE

interface EmployeeSchedule {
  employeeId: string;
  employeeName: string;
  position: string;
  department: string;
  role: string;
  contactNumber: string;
  monday: { shift: string; time: string };
  tuesday: { shift: string; time: string };
  wednesday: { shift: string; time: string };
  thursday: { shift: string; time: string };
  friday: { shift: string; time: string };
  saturday: { shift: string; time: string };
  sunday: { shift: string; time: string };
}

function TeamSchedulingPage() {
  const [selectedWeek, setSelectedWeek] = useState(getCurrentWeekLabel());

  const [teamSchedule, setTeamSchedule] = useState<EmployeeSchedule[]>([]);
  const [weekStartDate, setWeekStartDate] = useState(getMonday(getSystemDate())); // ✅ USE SYSTEM DATE
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [employeeAssignments, setEmployeeAssignments] = useState<{[key: string]: 'Day' | 'Night'}>({});
  const [shiftFilter, setShiftFilter] = useState<'All' | 'Day' | 'Night'>('All');
  const [showDayOffConfig, setShowDayOffConfig] = useState(false); // ✅ DAY OFF MODAL STATE
  const [selectedDay, setSelectedDay] = useState<string>('Monday'); // ✅ SELECTED DAY FOR CONFIG
  const [employeeShiftAssignments, setEmployeeShiftAssignments] = useState<{[employeeId: string]: 'Day' | 'Night' | 'Rest'}>({});  // ✅ THREE-WAY SHIFT ASSIGNMENT
  const [dayOffEmployees, setDayOffEmployees] = useState<string[]>([]); // ✅ LEGACY: EMPLOYEES OFF ON SELECTED DAY
  const [tempDayOffConfigs, setTempDayOffConfigs] = useState<{[day: string]: string[]}>({});
  const [tempShiftConfigs, setTempShiftConfigs] = useState<{[day: string]: {[employeeId: string]: 'Day' | 'Night' | 'Rest'}}>({}); // ✅ TEMP STORAGE FOR SHIFTS
  
  // ✅ NEW FILTERS FOR HR DASHBOARD
  const [departmentFilter, setDepartmentFilter] = useState<string>('');
  const [positionFilter, setPositionFilter] = useState<string>('All');
  const [employeeFilter, setEmployeeFilter] = useState<string>('All');
  
  // ✅ DAY OFF MODAL FILTERS
  const [modalPositionFilter, setModalPositionFilter] = useState<string>('All');
  const [modalRoleFilter, setModalRoleFilter] = useState<string>('All');
  const [modalSearchFilter, setModalSearchFilter] = useState<string>('');
  
  // ✅ EMPLOYEE SELECTION STATE
  const [selectedEmployees, setSelectedEmployees] = useState<Set<string>>(new Set());
  
  // ✅ SAVE PROGRESS STATE
  const [scheduleConfirmed, setScheduleConfirmed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savingProgress, setSavingProgress] = useState({ current: 0, total: 0 });

  // ✅ CLEANUP: Remove old saved week schedules on mount
  useEffect(() => {
    // Clear all team-schedule-* keys from localStorage
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('team-schedule-')) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
    console.log(`🗑️ Cleaned up ${keysToRemove.length} old saved schedules`);
  }, []); // Run once on mount

  useEffect(() => {
    loadWeekSchedule();
    autoCreateMissingSlots(); // 🔥 AUTOMATIC SLOT CREATION
  }, [weekStartDate]);

  // 🔥 AUTOMATIC: CREATE SLOTS FOR ANY APPROVED LEAVES THAT DON'T HAVE SLOTS YET
  const autoCreateMissingSlots = () => {
    console.log('🔥 AUTO-CREATE SLOTS: STARTING...');
    
    const approvedLeaves = getAllLeaveRequests().filter((l: any) => l.status === 'approved');
    console.log(`📋 APPROVED LEAVES: ${approvedLeaves.length}`, approvedLeaves);
    
    const existingSlots = getAllShiftSwapSlots();
    console.log(`📋 EXISTING SLOTS: ${existingSlots.length}`, existingSlots);
    
    const allUsers = getAllUsers();
    
    // Helper function to get Monday
    const getMondayForSlot = (date: Date) => {
      const d = new Date(date);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      return new Date(d.setDate(diff));
    };
    
    // Helper function to get week number
    const getWeekNumberForSlot = (weekMonday: Date) => {
      const referenceDate = new Date('2026-01-06T00:00:00'); // First Monday of 2026
      const daysDiff = Math.floor((weekMonday.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
      return Math.floor(daysDiff / 7);
    };
    
    let slotsCreated = 0;
    
    approvedLeaves.forEach((leave: any) => {
      console.log(`\n🔍 PROCESSING LEAVE:`, leave);
      
      const employee = allUsers.find(u => u.id === leave.employeeId);
      if (!employee) {
        console.log(`❌ Employee not found: ${leave.employeeId}`);
        return;
      }
      console.log(`✅ Employee found:`, employee);
      
      const startDate = new Date(leave.startDate + 'T00:00:00');
      const endDate = new Date(leave.endDate + 'T00:00:00');
      console.log(`📅 Date range: ${leave.startDate} to ${leave.endDate}`);
      
      // Get department employees to calculate shift index
      const deptEmployees = allUsers.filter(u => 
        u.department === employee.department && 
        u.status === 'active' &&
        u.employmentStatus !== 'Retired' &&
        u.employmentStatus !== 'Resigned'
      ).sort((a, b) => a.id.localeCompare(b.id));
      
      const employeeIndex = deptEmployees.findIndex(e => e.id === leave.employeeId);
      const totalInDept = deptEmployees.length;
      
      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        console.log(`  📆 Checking date: ${dateStr}`);
        
        // Check if slot already exists
        const slotExists = existingSlots.some((s: any) => 
          s.originalEmployeeId === leave.employeeId && s.date === dateStr
        );
        
        if (slotExists) {
          console.log(`  ⏭️  Slot already exists for ${dateStr}, skipping`);
          continue;
        }
        
        // 🔥 CALCULATE ORIGINAL SHIFT (before it became "Leave")
        const dayOfWeek = d.getDay();
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayName = dayNames[dayOfWeek];
        
        // Skip if it's their day off
        if (isEmployeeOffOnDay(leave.employeeId, dayName)) {
          console.log(`  ⏭️  ${dateStr} is ${dayName} (day off), skipping`);
          continue;
        }
        
        // Calculate week number and determine shift
        const weekStart = getMondayForSlot(d);
        const weekNumber = getWeekNumberForSlot(weekStart);
        const halfPoint = Math.ceil(totalInDept / 2);
        const isEvenWeek = weekNumber % 2 === 0;
        
        let originalShift: 'Day' | 'Night';
        if (isEvenWeek) {
          originalShift = employeeIndex < halfPoint ? 'Day' : 'Night';
        } else {
          originalShift = employeeIndex < halfPoint ? 'Night' : 'Day';
        }
        
        const shiftTimes = {
          'Day': { start: '06:00', end: '16:00' }, // ✅ Day Shift: 6 AM - 4 PM
          'Night': { start: '22:00', end: '06:00' } // ✅ Night Shift: 10 PM - 6 AM
        };
        
        console.log(`  ✅ Original shift for ${dateStr}: ${originalShift} (week ${weekNumber}, ${isEvenWeek ? 'EVEN' : 'ODD'})`);
        
        createShiftSwapSlot(
          dateStr,
          leave.employeeId,
          leave.employeeName,
          originalShift,
          shiftTimes[originalShift].start,
          shiftTimes[originalShift].end,
          employee.department || 'Unknown'
        );
        slotsCreated++;
        console.log(`  ✅ AUTO-CREATED SLOT: ${leave.employeeName} - ${dateStr} (${originalShift})`);
      }
    });
    
    console.log(`\n🎯 FINAL RESULT: AUTO-CREATED ${slotsCreated} MISSING SHIFT SWAP SLOTS`);
  };

  // ✅ Set initial department when schedule loads
  useEffect(() => {
    if (teamSchedule.length > 0 && !departmentFilter) {
      const firstDept = Array.from(new Set(teamSchedule.map(emp => emp.department).filter(Boolean)))[0];
      if (firstDept) {
        setDepartmentFilter(firstDept);
      }
    }
  }, [teamSchedule]);

  // ✅ ONE-TIME CLEANUP: Clear old Sunday default assignments (if they exist)
  useEffect(() => {
    const CLEANUP_KEY = 'SUNDAY_DEFAULTS_CLEARED_V1';
    const alreadyCleared = localStorage.getItem(CLEANUP_KEY);
    
    if (!alreadyCleared) {
      // Clear Sunday day-off assignments to allow fair distribution
      setEmployeesOffOnDay('Sunday', []);
      localStorage.setItem(CLEANUP_KEY, 'true');
      console.log('✅ [SUNDAY CLEANUP] Cleared old Sunday default assignments - now Sunday is fair!');
    }
  }, []);

  function getCurrentWeekLabel() {
    const today = getSystemDate(); // ✅ USE SYSTEM DATE
    const monday = getMonday(today);
    const sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);
    
    return `${monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }

  function getMonday(date: Date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  function formatDateForStorage(date: Date) {
    // ✅ FIX: Use local date instead of UTC to avoid timezone issues
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  const loadWeekSchedule = () => {
    const endDate = new Date(weekStartDate);
    endDate.setDate(endDate.getDate() + 6);
    
    // ✅ DEBUG: Check day off configurations
    const dayOffConfigs = getAllDayOffConfigs();
    console.log('🔍 [LOAD SCHEDULE] Day Off Configs:', dayOffConfigs);
    
    // ✅ ALWAYS REGENERATE - Don't load saved schedules!
    // This ensures weekly rotation is always correct (139/138 flip every week)
    console.log('🔄 [LOAD SCHEDULE] Generating fresh schedule based on base shift + rotation + day offs');
    
    // Get current user to check role
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}')
    const supervisorDepartment = currentUser.department;

    // Get all users
    const allUsers = getAllUsers();
    
    // ✅ FOR HR DASHBOARD: Load ALL users from ALL departments
    // ✅ FOR SUPERVISOR: Load only department employees
    const isHRUser = currentUser.role === 'hr' || currentUser.role === 'admin';
    
    // ✅ GET CURRENT USER AS WELL
    const currentSupervisor = allUsers.find(u => u.id === currentUser.id);
    
    // ✅ Get employees based on role
    const departmentEmployees = isHRUser 
      ? allUsers.filter(u => 
          u.status === 'active' &&
          u.employmentStatus !== 'Retired' &&
          u.employmentStatus !== 'Resigned'
        ) // HR sees ALL active users (excluding Retired/Resigned)
      : allUsers.filter(u => // Supervisor sees only their department
          u.role !== 'supervisor' && 
          u.department === supervisorDepartment &&
          u.status === 'active' &&
          u.employmentStatus !== 'Retired' &&
          u.employmentStatus !== 'Resigned'
        );

    // ✅ REMOVED: Default Sunday off initialization
    // Now Sunday is treated the same as other days - can be configured freely!

    // ✅ CALCULATE WEEK NUMBER FOR ROTATION (weeks since Jan 1, 2026)
    const referenceDate = new Date('2026-01-06T00:00:00'); // First Monday of 2026
    const currentWeekMonday = new Date(weekStartDate);
    const daysDiff = Math.floor((currentWeekMonday.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
    const weekNumber = Math.floor(daysDiff / 7);
    
    const isEvenWeek = weekNumber % 2 === 0;

    // ✅ HELPER FUNCTION: Calculate expected shift based on 50/50 distribution per department + WEEKLY ROTATION
    const getExpectedShift = (dateStr: string, employeeId: string, employeeIndex: number, totalInDept: number) => {
      const date = new Date(dateStr + 'T12:00:00');
      const dayOfWeek = date.getDay();
      
      // ✅ CHECK IF EMPLOYEE HAS APPROVED LEAVE ON THIS DATE (HIGHEST PRIORITY!)
      const leaves = getAllLeaveRequests().filter(l => l.status === 'approved');
      
      const hasLeave = leaves.some((l: any) => {
        const match = l.employeeId === employeeId &&
                     l.status === 'approved' &&
                     dateStr >= l.startDate &&
                     dateStr <= l.endDate;
        
        return match;
      });
      
      console.log('🔍 [LEAVE DEBUG] Has leave on', dateStr, ':', hasLeave);
      
      if (hasLeave) {
        console.log('✅ [LEAVE DEBUG] FOUND LEAVE! Returning Leave shift');
        return { shift: 'Leave', time: 'On Leave' };
      }
      
      // ✅ CHECK DAY OFF CONFIGURATION - ONLY SOURCE OF TRUTH FOR DAY OFFS
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dayName = dayNames[dayOfWeek];
      
      const hasConfiguredDayOff = isEmployeeOffOnDay(employeeId, dayName);
      console.log(`🔍 [DAY OFF CHECK] ${employeeId} on ${dayName}: ${hasConfiguredDayOff ? 'OFF' : 'WORKING'}`);
      
      if (hasConfiguredDayOff) {
        return { shift: 'Off', time: '-' };
      }

      // ✅ PRIORITY 1: CHECK DEFAULT SCHEDULE (for original 100 employees)
      // Original employees rotate weekly: EVEN week = default, ODD week = FLIPPED
      const defaultSchedule = getDefaultScheduleForEmployee(employeeId);
      if (defaultSchedule) {
        // ✅ APPLY WEEKLY ROTATION LOGIC
        let shift: 'Day' | 'Night' = defaultSchedule.defaultShift;
        if (!isEvenWeek) {
          // ODD WEEK - FLIP the shift!
          shift = defaultSchedule.defaultShift === 'Day' ? 'Night' : 'Day';
        }
        // ✅ Reduced logging to prevent console spam
        // console.log(`🔒 [DEFAULT SCHEDULE] ${employeeId} - DEFAULT: ${defaultSchedule.defaultShift} → WEEK ${weekNumber} (${isEvenWeek ? 'EVEN' : 'ODD'}): ${shift} Shift`);
        return {
          shift,
          time: shift === 'Day' ? '06:00-16:00' : '22:00-06:00' // ✅ CORRECT SCHEDULE
        };
      }

      // ✅ PRIORITY 2: ALTERNATING ASSIGNMENT (for NEW employees only - U101+)
      // NEW employees should ALTERNATE between Day and Night shifts to maintain balance
      // U101 = Night, U102 = Day, U103 = Night, U104 = Day, etc.
      
      // Extract employee number from ID (e.g., "U101" → 101)
      const employeeNumber = parseInt(employeeId.replace('U', ''));
      
      // ✅ ALTERNATING LOGIC:
      // ODD numbers (101, 103, 105...) = Night Shift
      // EVEN numbers (102, 104, 106...) = Day Shift
      // This ensures perfect 50/50 distribution for new employees!
      
      const shift = (employeeNumber % 2 === 1) ? 'Night' : 'Day';
      
      console.log(`🆕 [NEW EMPLOYEE] ${employeeId} - ALTERNATING ASSIGNMENT: ${shift} Shift (Employee #${employeeNumber} is ${employeeNumber % 2 === 1 ? 'ODD' : 'EVEN'})`);
      
      return {
        shift,
        time: shift === 'Day' ? '06:00-16:00' : '22:00-06:00' // ✅ CORRECT SCHEDULE
      };
    };

    // Initialize schedule for ALL department employees
    const employeeSchedules: { [key: string]: EmployeeSchedule } = {};
    
    // ✅ ADD SUPERVISOR FIRST (if exists) - NOW WITH AUTOMATIC ROTATION!
    if (currentSupervisor) {
      const supervisorSched: EmployeeSchedule = {
        employeeId: currentSupervisor.id,
        employeeName: currentSupervisor.fullName + ' (YOU - Supervisor)',
        position: currentSupervisor.position || 'Supervisor',
        department: currentSupervisor.department || supervisorDepartment,
        role: 'Supervisor',
        contactNumber: currentSupervisor.contactNumber || 'N/A',
        monday: { shift: 'Off', time: '-' },
        tuesday: { shift: 'Off', time: '-' },
        wednesday: { shift: 'Off', time: '-' },
        thursday: { shift: 'Off', time: '-' },
        friday: { shift: 'Off', time: '-' },
        saturday: { shift: 'Off', time: '-' },
        sunday: { shift: 'Off', time: '-' },
      };
      
      // ✅ AUTO-POPULATE BASED ON 50/50 SPLIT PATTERN (Supervisor counts as index 0)
      // Map actual day of week to schedule day name
      const dayNameMapping: (keyof Omit<EmployeeSchedule, 'employeeId' | 'employeeName' | 'position' | 'department' | 'role' | 'contactNumber'>)[] = 
        ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      
      for (let i = 0; i < 7; i++) {
        const date = new Date(weekStartDate);
        date.setDate(weekStartDate.getDate() + i);
        const dateStr = formatDateForStorage(date); // Use local date format
        
        // ✅ GET ACTUAL DAY OF WEEK (0=Sunday, 1=Monday, ..., 6=Saturday)
        const dayOfWeek = date.getDay();
        const dayName = dayNameMapping[dayOfWeek];
        
        const expectedShift = getExpectedShift(dateStr, currentSupervisor.id, 0, 1);
        supervisorSched[dayName] = expectedShift;
      }
      
      employeeSchedules[currentSupervisor.id] = supervisorSched;
    }
    
    // ✅ THEN ADD TEAM EMPLOYEES - NOW WITH 50/50 SPLIT PER DEPARTMENT!
    // Group employees by department first
    const employeesByDept: { [dept: string]: typeof departmentEmployees } = {};
    departmentEmployees.forEach(emp => {
      const dept = emp.department || supervisorDepartment;
      if (!employeesByDept[dept]) {
        employeesByDept[dept] = [];
      }
      employeesByDept[dept].push(emp);
    });
    
    // Process each department separately to ensure 50/50 split
    Object.entries(employeesByDept).forEach(([dept, employees]) => {
      employees.forEach((employee, index) => {
        const empSched: EmployeeSchedule = {
          employeeId: employee.id,
          employeeName: employee.fullName,
          position: employee.position || 'Staff',
          department: employee.department || supervisorDepartment,
          role: employee.role || 'Employee',
          contactNumber: employee.contactNumber || 'N/A',
          monday: { shift: 'Off', time: '-' },
          tuesday: { shift: 'Off', time: '-' },
          wednesday: { shift: 'Off', time: '-' },
          thursday: { shift: 'Off', time: '-' },
          friday: { shift: 'Off', time: '-' },
          saturday: { shift: 'Off', time: '-' },
          sunday: { shift: 'Off', time: '-' },
        };
        
        // ✅ AUTO-POPULATE BASED ON 50/50 SPLIT PATTERN
        // Map actual day of week to schedule day name
        const dayNameMapping: (keyof Omit<EmployeeSchedule, 'employeeId' | 'employeeName' | 'position' | 'department' | 'role' | 'contactNumber'>)[] = 
          ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        
        for (let i = 0; i < 7; i++) {
          const date = new Date(weekStartDate);
          date.setDate(weekStartDate.getDate() + i);
          const dateStr = formatDateForStorage(date); // Use local date format
          
          // ✅ GET ACTUAL DAY OF WEEK (0=Sunday, 1=Monday, ..., 6=Saturday)
          const dayOfWeek = date.getDay();
          const dayName = dayNameMapping[dayOfWeek];
          
          const expectedShift = getExpectedShift(dateStr, employee.id, index, employees.length);
          empSched[dayName] = expectedShift;
        }
        
        employeeSchedules[employee.id] = empSched;
      });
    });

    // ✅ LOG SUMMARY: Show which employees are preserved vs new
    const allEmployeeIds = Object.keys(employeeSchedules);
    const originalEmployees = allEmployeeIds.filter(id => isOriginalEmployee(id));
    const newEmployees = allEmployeeIds.filter(id => !isOriginalEmployee(id));
    
    console.log(`\n📊 [SCHEDULE SUMMARY]`);
    console.log(`   🔒 Original (U001-U100): ${originalEmployees.length} employees - PRESERVED from DEFAULT`);
    console.log(`   🆕 New Employees (U101+): ${newEmployees.length} employees - CALCULATED dynamically`);
    console.log(`   ✅ Total: ${allEmployeeIds.length} employees`);
    
    if (newEmployees.length > 0) {
      console.log(`   🆕 New Employees: ${newEmployees.join(', ')}`);
    }
    
    setTeamSchedule(Object.values(employeeSchedules));
  };

  // ✅ RESET ALL SCHEDULES FUNCTION (Clear database)
  const handleResetAllSchedules = () => {
    const totalSchedules = getAllSchedules().length;
    
    if (totalSchedules === 0) {
      toast.info('No schedules to clear', {
        description: 'The schedule database is already empty.'
      });
      return;
    }

    // ✅ Show confirmation dialog
    const confirmed = window.confirm(
      `⚠️ RESET ALL SCHEDULES?\n\n` +
      `This will DELETE ALL ${totalSchedules} schedule entries from the database.\n\n` +
      `This action cannot be undone!\n\n` +
      `After reset, you need to click "Save Schedule" to generate fresh schedules.\n\n` +
      `Are you sure you want to continue?`
    );

    if (!confirmed) {
      return;
    }

    // ✅ Clear all schedules
    clearAllSchedules();
    
    // ✅ Reset confirmation state
    setScheduleConfirmed(false);
    
    // ✅ Reload current week view (will be empty now)
    loadWeekSchedule();
    
    toast.success('🗑️ All Schedules Cleared!', {
      description: `Successfully deleted all ${totalSchedules} schedule entries. Click "Save Schedule" to generate fresh schedules starting from Jan 6, 2026.`,
      duration: 5000
    });
  };

  // ✅ NEW: Generate automated schedule for the week
  const handleGenerateSchedule = () => {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const supervisorDepartment = currentUser.department;
    
    // Get all employees from department
    // ✅ FIX: Include accounting, hr, admin roles - not just 'employee' role
    const allUsers = getAllUsers();
    const departmentEmployees = allUsers.filter(u => 
      u.role !== 'supervisor' && // Exclude other supervisors
      u.department === supervisorDepartment &&
      u.status === 'active' &&
      u.employmentStatus !== 'Retired' &&
      u.employmentStatus !== 'Resigned'
    );

    if (departmentEmployees.length === 0) {
      toast.error('No employees found', {
        description: 'There are no active employees in your department.'
      });
      return;
    }

    // ✅ CRITICAL: CHECK CURRENT WEEK FIRST before deleting!
    const endDate = new Date(weekStartDate);
    endDate.setDate(endDate.getDate() + 6);
    
    const currentWeekSchedules = getScheduleByDateRange(
      weekStartDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );
    
    // ✅ If current week already has schedules, PRESERVE them and only add NEW employees
    if (currentWeekSchedules.length > 0) {
      // Check which employees already have schedules
      const existingEmployeeIds = new Set(currentWeekSchedules.map(s => s.employeeId));
      const newEmployees = departmentEmployees.filter(emp => !existingEmployeeIds.has(emp.id));
      
      if (newEmployees.length === 0) {
        toast.info('Schedule Already Generated', {
          description: 'This week already has schedules for all employees. Edit individual cells to make changes.',
          duration: 4000
        });
        return;
      }
      
      // Add schedules for NEW employees only
      handleAddNewEmployeesToSchedule(newEmployees, currentWeekSchedules);
      return;
    }
    
    // ✅ No schedules for current week - check if we should rotate from previous week
    const previousWeekStart = new Date(weekStartDate);
    previousWeekStart.setDate(previousWeekStart.getDate() - 7);
    const previousWeekEnd = new Date(previousWeekStart);
    previousWeekEnd.setDate(previousWeekEnd.getDate() + 6);
    
    const previousSchedules = getScheduleByDateRange(
      previousWeekStart.toISOString().split('T')[0],
      previousWeekEnd.toISOString().split('T')[0]
    );

    // If there's a previous week, use auto-rotation
    if (previousSchedules.length > 0) {
      handleAutoRotateSchedule(departmentEmployees, previousSchedules);
    } else {
      // First time - show assignment modal
      initializeEmployeeAssignments(departmentEmployees);
      setShowAssignmentModal(true);
    }
  };

  // ✅ Initialize employee assignments (default: evenly split by department)
  const initializeEmployeeAssignments = (employees: any[]) => {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const assignments: {[key: string]: 'Day' | 'Night'} = {};
    
    // ✅ ADD SUPERVISOR/HR/ADMIN FIRST (default to Day shift)
    assignments[currentUser.id] = 'Day';
    
    // ✅ GROUP EMPLOYEES BY DEPARTMENT
    const employeesByDept: {[dept: string]: any[]} = {};
    employees.forEach(emp => {
      const dept = emp.department || 'Unknown';
      if (!employeesByDept[dept]) {
        employeesByDept[dept] = [];
      }
      employeesByDept[dept].push(emp);
    });
    
    // ✅ ASSIGN SHIFTS EVENLY PER DEPARTMENT (50% Day, 50% Night)
    Object.values(employeesByDept).forEach(deptEmployees => {
      const halfCount = Math.ceil(deptEmployees.length / 2);
      
      deptEmployees.forEach((emp, index) => {
        // First half = Day shift, Second half = Night shift
        assignments[emp.id] = index < halfCount ? 'Day' : 'Night';
      });
    });
    
    setEmployeeAssignments(assignments);
  };

  // ✅ Toggle employee shift assignment (for initial week schedule setup)
  const toggleEmployeeWeekShift = (employeeId: string) => {
    setEmployeeAssignments(prev => ({
      ...prev,
      [employeeId]: prev[employeeId] === 'Day' ? 'Night' : 'Day'
    }));
  };

  // ✅ NEW: Auto-assign shifts evenly by department (50/50 split)
  const handleAutoAssignByDepartment = () => {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const allUsers = getAllUsers();
    const isHRUser = currentUser.role === 'hr' || currentUser.role === 'admin';
    const supervisorDepartment = currentUser.department;
    
    // Get all employees based on role
    const departmentEmployees = isHRUser 
      ? allUsers.filter(u => u.status === 'active' && u.id !== currentUser.id)
      : allUsers.filter(u => 
          u.department === supervisorDepartment &&
          u.status === 'active' &&
          u.id !== currentUser.id
        );
    
    const assignments: {[key: string]: 'Day' | 'Night'} = {};
    
    // ✅ ADD CURRENT USER FIRST (default to Day shift)
    assignments[currentUser.id] = 'Day';
    
    // ✅ GROUP EMPLOYEES BY DEPARTMENT
    const employeesByDept: {[dept: string]: any[]} = {};
    departmentEmployees.forEach(emp => {
      const dept = emp.department || 'Unknown';
      if (!employeesByDept[dept]) {
        employeesByDept[dept] = [];
      }
      employeesByDept[dept].push(emp);
    });
    
    // ✅ ASSIGN SHIFTS EVENLY PER DEPARTMENT (50% Day, 50% Night)
    Object.values(employeesByDept).forEach(deptEmployees => {
      const halfCount = Math.ceil(deptEmployees.length / 2);
      
      deptEmployees.forEach((emp, index) => {
        // First half = Day shift, Second half = Night shift
        assignments[emp.id] = index < halfCount ? 'Day' : 'Night';
      });
    });
    
    setEmployeeAssignments(assignments);
    toast.success('Auto-assigned shifts by department!', {
      description: 'Employees evenly distributed between Day and Night shifts per department'
    });
  };

  // ✅ Get shift statistics by department
  const getShiftStats = () => {
    const stats: {[dept: string]: {day: number, night: number, total: number}} = {};
    const allUsers = getAllUsers();
    
    Object.entries(employeeAssignments).forEach(([empId, shift]) => {
      const emp = allUsers.find(u => u.id === empId);
      if (!emp) return;
      
      const dept = emp.department || 'Unknown';
      if (!stats[dept]) {
        stats[dept] = { day: 0, night: 0, total: 0 };
      }
      
      stats[dept].total++;
      if (shift === 'Day') {
        stats[dept].day++;
      } else {
        stats[dept].night++;
      }
    });
    
    return stats;
  };

  // ✅ Get department shift statistics for filter badge
  const getDepartmentShiftStats = (deptName: string) => {
    const deptEmployees = teamSchedule.filter(emp => emp.department === deptName);
    let dayCount = 0;
    let nightCount = 0;
    
    deptEmployees.forEach(emp => {
      // ✅ FIX: Check ALL days to determine primary shift (not just Monday)
      const shifts = [
        emp.monday.shift,
        emp.tuesday.shift,
        emp.wednesday.shift,
        emp.thursday.shift,
        emp.friday.shift,
        emp.saturday.shift,
        emp.sunday.shift
      ];
      
      // Count Day vs Night shifts
      const dayShifts = shifts.filter(s => s === 'Day').length;
      const nightShifts = shifts.filter(s => s === 'Night').length;
      
      // Assign employee to primary shift based on majority
      if (dayShifts > nightShifts) {
        dayCount++;
      } else if (nightShifts > dayShifts) {
        nightCount++;
      }
      // If equal or all "Off", don't count (rare edge case)
    });
    
    return {
      day: dayCount,
      night: nightCount,
      total: deptEmployees.length
    };
  };

  // ✅ Generate schedule based on manual assignments
  const handleConfirmAssignments = () => {
    const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    let scheduleCount = 0;

    const allUsers = getAllUsers();

    Object.entries(employeeAssignments).forEach(([employeeId, assignedShift]) => {
      const employee = allUsers.find(u => u.id === employeeId);
      if (!employee) return;

      daysOfWeek.forEach((day, dayIndex) => {
        const date = new Date(weekStartDate);
        date.setDate(weekStartDate.getDate() + dayIndex);
        const dateStr = date.toISOString().split('T')[0];
        
        let startTime = '-';
        let endTime = '-';
        
        if (assignedShift === 'Day') {
          startTime = '06:00'; // ✅ Day Shift: 6 AM
          endTime = '16:00'; // ✅ Day Shift: 4 PM
        } else if (assignedShift === 'Night') {
          startTime = '22:00'; // ✅ Night Shift: 10 PM
          endTime = '06:00'; // ✅ Night Shift: 6 AM
        }
        
        addSchedule({
          employeeId: employee.id,
          employeeName: employee.fullName,
          department: employee.department,
          date: dateStr,
          shift: assignedShift,
          startTime: startTime,
          endTime: endTime,
          status: 'scheduled'
        });
        
        scheduleCount++;
      });
    });

    // Sunday - always Off
    Object.keys(employeeAssignments).forEach(employeeId => {
      const employee = allUsers.find(u => u.id === employeeId);
      if (!employee) return;

      const sundayDate = new Date(weekStartDate);
      sundayDate.setDate(weekStartDate.getDate() + 6);
      
      addSchedule({
        employeeId: employee.id,
        employeeName: employee.fullName,
        department: employee.department,
        date: sundayDate.toISOString().split('T')[0],
        shift: 'Off',
        startTime: '-',
        endTime: '-',
        status: 'scheduled'
      });
    });

    toast.success('Schedule Generated!', {
      description: `Created ${scheduleCount} shift assignments for ${Object.keys(employeeAssignments).length} employees.`
    });

    setShowAssignmentModal(false);
    loadWeekSchedule();
  };

  // ✅ NEW: Add schedules for NEW employees only (PRESERVE existing schedules)
  const handleAddNewEmployeesToSchedule = (newEmployees: any[], existingSchedules: ScheduleEntry[]) => {
    const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    let scheduleCount = 0;
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const allUsers = getAllUsers();
    
    // ✅ Calculate current Day/Night balance from EXISTING schedules
    let currentDayCount = 0;
    let currentNightCount = 0;
    
    const existingEmployeeIds = new Set<string>();
    
    existingSchedules.forEach(sched => {
      existingEmployeeIds.add(sched.employeeId);
      // Count only once per employee (use first day to determine their shift)
      const firstDaySchedule = existingSchedules.find(s => 
        s.employeeId === sched.employeeId && s.shift !== 'Off'
      );
      
      if (firstDaySchedule && !existingEmployeeIds.has(firstDaySchedule.employeeId)) {
        if (firstDaySchedule.shift === 'Day') {
          currentDayCount++;
        } else if (firstDaySchedule.shift === 'Night') {
          currentNightCount++;
        }
      }
    });
    
    // Recalculate properly
    currentDayCount = 0;
    currentNightCount = 0;
    const countedEmployees = new Set<string>();
    
    existingSchedules.forEach(sched => {
      if (!countedEmployees.has(sched.employeeId) && sched.shift !== 'Off') {
        countedEmployees.add(sched.employeeId);
        if (sched.shift === 'Day') {
          currentDayCount++;
        } else if (sched.shift === 'Night') {
          currentNightCount++;
        }
      }
    });
    
    // ✅ Load existing day off configurations
    const dayOffAssignments: {[day: string]: string[]} = {
      Monday: getEmployeesOffOnDay('Monday'),
      Tuesday: getEmployeesOffOnDay('Tuesday'),
      Wednesday: getEmployeesOffOnDay('Wednesday'),
      Thursday: getEmployeesOffOnDay('Thursday'),
      Friday: getEmployeesOffOnDay('Friday'),
      Saturday: getEmployeesOffOnDay('Saturday')
    };
    
    // ✅ Assign day offs to NEW employees only
    if (newEmployees.length > 0) {
      // Find the day with the least assignments
      let dayIndex = 0;
      let minCount = dayOffAssignments[dayNames[0]].length;
      
      dayNames.forEach((day, idx) => {
        if (dayOffAssignments[day].length < minCount) {
          minCount = dayOffAssignments[day].length;
          dayIndex = idx;
        }
      });
      
      // Assign new employees to days with fewer people (balanced distribution)
      newEmployees.forEach(emp => {
        dayOffAssignments[dayNames[dayIndex]].push(emp.id);
        
        // Move to next day (round-robin)
        dayIndex = (dayIndex + 1) % dayNames.length;
      });
      
      // Save updated day off configurations
      dayNames.forEach(day => {
        setEmployeesOffOnDay(day, dayOffAssignments[day]);
      });
    }
    
    // ✅ Assign shifts to NEW employees based on current balance
    newEmployees.forEach((employee) => {
      // Add to whichever shift has fewer people to maintain balance
      let newShift: 'Day' | 'Night';
      
      if (currentDayCount <= currentNightCount) {
        newShift = 'Day';
        currentDayCount++;
      } else {
        newShift = 'Night';
        currentNightCount++;
      }

      // Create schedule for Mon-Sat
      daysOfWeek.forEach((day, dayIndex) => {
        const date = new Date(weekStartDate);
        date.setDate(weekStartDate.getDate() + dayIndex);
        const dateStr = date.toISOString().split('T')[0];
        
        // Check if employee has day off on this day
        const dayName = dayNames[dayIndex];
        const hasDayOff = dayOffAssignments[dayName].includes(employee.id);
        
        if (hasDayOff) {
          // Assign day off
          addSchedule({
            employeeId: employee.id,
            employeeName: employee.fullName,
            department: employee.department,
            date: dateStr,
            shift: 'Off',
            startTime: '-',
            endTime: '-',
            status: 'scheduled'
          });
        } else {
          // Assign regular shift
          let startTime = newShift === 'Day' ? '06:00' : '22:00'; // ✅ CORRECT SCHEDULE
          let endTime = newShift === 'Day' ? '16:00' : '06:00'; // ✅ CORRECT SCHEDULE
          
          addSchedule({
            employeeId: employee.id,
            employeeName: employee.fullName,
            department: employee.department,
            date: dateStr,
            shift: newShift,
            startTime: startTime,
            endTime: endTime,
            status: 'scheduled'
          });
        }
        
        scheduleCount++;
      });

      // Sunday - always Off
      const sundayDate = new Date(weekStartDate);
      sundayDate.setDate(weekStartDate.getDate() + 6);
      
      addSchedule({
        employeeId: employee.id,
        employeeName: employee.fullName,
        department: employee.department,
        date: sundayDate.toISOString().split('T')[0],
        shift: 'Off',
        startTime: '-',
        endTime: '-',
        status: 'scheduled'
      });
    });

    // ✅ FINAL SAVE: Ensure updated day off configurations are persisted
    ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].forEach(day => {
      setEmployeesOffOnDay(day, dayOffAssignments[day]);
    });
    console.log('💾 [DAY OFF FINAL SAVE] Updated day off configurations persisted after adding new employees');
    
    toast.success('New Employees Added to Schedule!', {
      description: `Added ${newEmployees.length} new employee(s). Current balance: ${currentDayCount} Day Shift, ${currentNightCount} Night Shift.`,
      duration: 6000
    });
    
    loadWeekSchedule();
  };

  // ✅ Auto-rotate based on week number (EVEN/ODD alternation)
  const handleAutoRotateSchedule = (departmentEmployees: any[], previousSchedules: ScheduleEntry[]) => {
    console.log(`🔄 [AUTO-ROTATE] START - Generating schedules for ${departmentEmployees.length} employees`);
    
    const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    let scheduleCount = 0;
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const allUsers = getAllUsers();

    // ✅ CALCULATE WEEK NUMBER FOR ROTATION
    const referenceDate = new Date('2026-01-06T00:00:00');
    const currentWeekMonday = new Date(weekStartDate);
    const daysDiff = Math.floor((currentWeekMonday.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
    const weekNumber = Math.floor(daysDiff / 7);
    const isEvenWeek = weekNumber % 2 === 0;
    
    console.log(`📅 [WEEK CALCULATION] Current Week: ${currentWeekMonday.toLocaleDateString()}, Week Number: ${weekNumber}, Type: ${isEvenWeek ? 'EVEN' : 'ODD'}`);
    
    // ✅ AUTOMATIC DAY OFF DISTRIBUTION
    // Distribute 1 day off per employee evenly across Monday-Saturday
    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    // ✅ LOAD EXISTING DAY OFF CONFIGURATIONS
    const dayOffAssignments: {[day: string]: string[]} = {
      Monday: getEmployeesOffOnDay('Monday'),
      Tuesday: getEmployeesOffOnDay('Tuesday'),
      Wednesday: getEmployeesOffOnDay('Wednesday'),
      Thursday: getEmployeesOffOnDay('Thursday'),
      Friday: getEmployeesOffOnDay('Friday'),
      Saturday: getEmployeesOffOnDay('Saturday')
    };
    
    // ✅ Check if day offs are already configured (not empty)
    const hasExistingDayOffs = Object.values(dayOffAssignments).some(arr => arr.length > 0);
    
    if (!hasExistingDayOffs) {
      // ✅ First time setup: Distribute day offs for ALL employees
      // Group employees by department for better distribution
      const employeesByDept: {[key: string]: typeof departmentEmployees} = {};
      departmentEmployees.forEach(emp => {
        if (!employeesByDept[emp.department]) {
          employeesByDept[emp.department] = [];
        }
        employeesByDept[emp.department].push(emp);
      });
      
      let dayIndex = 0;
      
      // ✅ Distribute employees across days using round-robin
      Object.values(employeesByDept).forEach(deptEmployees => {
        deptEmployees.forEach(emp => {
          // Assign to current day
          dayOffAssignments[dayNames[dayIndex]].push(emp.id);
          
          // Move to next day (round-robin)
          dayIndex = (dayIndex + 1) % dayNames.length;
        });
      });
      
      // ✅ Save day off configurations
      dayNames.forEach(day => {
        setEmployeesOffOnDay(day, dayOffAssignments[day]);
        console.log(`💾 [DAY OFF SAVE] ${day}: ${dayOffAssignments[day].length} employees assigned`);
      });
      
      // ✅ VERIFY SAVE
      const savedConfigs = getAllDayOffConfigs();
      console.log('✅ [DAY OFF SAVE] Verification - Saved configs:', savedConfigs);
    } else {
      // ✅ EXISTING day offs found: Only assign day offs to NEW employees
      const existingEmployeeIds = Object.values(dayOffAssignments).flat();
      const newEmployeesForDayOff = departmentEmployees.filter(emp => 
        !existingEmployeeIds.includes(emp.id)
      );
      
      if (newEmployeesForDayOff.length > 0) {
        // ✅ Find the day with the least assignments
        let dayIndex = 0;
        let minCount = dayOffAssignments[dayNames[0]].length;
        
        dayNames.forEach((day, idx) => {
          if (dayOffAssignments[day].length < minCount) {
            minCount = dayOffAssignments[day].length;
            dayIndex = idx;
          }
        });
        
        // ✅ Assign new employees to days with fewer people (balanced distribution)
        newEmployeesForDayOff.forEach(emp => {
          dayOffAssignments[dayNames[dayIndex]].push(emp.id);
          
          // Move to next day (round-robin)
          dayIndex = (dayIndex + 1) % dayNames.length;
        });
        
        // ✅ Save updated day off configurations
        dayNames.forEach(day => {
          setEmployeesOffOnDay(day, dayOffAssignments[day]);
          console.log(`💾 [DAY OFF UPDATE] ${day}: ${dayOffAssignments[day].length} employees assigned`);
        });
      }
    }

    // ✅ PROCESS SUPERVISOR FIRST
    // Check if supervisor is an ORIGINAL employee with default schedule
    const supervisor = allUsers.find(u => u.id === currentUser.id);
    const supervisorDefaultSchedule = getDefaultScheduleForEmployee(currentUser.id);
    
    if (supervisorDefaultSchedule) {
      // ✅ SUPERVISOR IS ORIGINAL EMPLOYEE - ROTATE DEFAULT SCHEDULE WEEKLY!
      // EVEN week (0,2,4...) = Use default as-is
      // ODD week (1,3,5...) = FLIP the default (Day ↔ Night)
      let supervisorCurrentWeekShift: 'Day' | 'Night' = supervisorDefaultSchedule.defaultShift;
      if (!isEvenWeek) {
        // ODD WEEK - FLIP the shift!
        supervisorCurrentWeekShift = supervisorDefaultSchedule.defaultShift === 'Day' ? 'Night' : 'Day';
      }
      
      console.log(`🔒 [PRESERVE] Supervisor ${currentUser.name} - DEFAULT: ${supervisorDefaultSchedule.defaultShift} → WEEK ${weekNumber} (${isEvenWeek ? 'EVEN' : 'ODD'}): ${supervisorCurrentWeekShift} Shift`);
      
      // Create schedule for Supervisor (Mon-Sat) using ROTATED shift
      daysOfWeek.forEach((day, dayIndex) => {
        const date = new Date(weekStartDate);
        date.setDate(weekStartDate.getDate() + dayIndex);
        const dateStr = date.toISOString().split('T')[0];
        
        let startTime = supervisorCurrentWeekShift === 'Day' ? '06:00' : '22:00'; // ✅ CORRECT SCHEDULE
        let endTime = supervisorCurrentWeekShift === 'Day' ? '16:00' : '06:00'; // ✅ CORRECT SCHEDULE
        
        if (supervisor) {
          addSchedule({
            employeeId: supervisor.id,
            employeeName: supervisor.fullName,
            department: supervisor.department,
            date: dateStr,
            shift: supervisorCurrentWeekShift, // ✅ USE ROTATED SHIFT!
            startTime: startTime,
            endTime: endTime,
            status: 'scheduled'
          });
          
          scheduleCount++;
        }
      });

      // Sunday - always Off for Supervisor
      const sundayDateSupervisor = new Date(weekStartDate);
      sundayDateSupervisor.setDate(weekStartDate.getDate() + 6);
      
      if (supervisor) {
        addSchedule({
          employeeId: supervisor.id,
          employeeName: supervisor.fullName,
          department: supervisor.department,
          date: sundayDateSupervisor.toISOString().split('T')[0],
          shift: 'Off',
          startTime: '-',
          endTime: '-',
          status: 'scheduled'
        });
      }
    } else {
      // ✅ NEW SUPERVISOR (not in original 100) - Generate schedule using even/odd week logic
      const supervisorNewShift: 'Day' | 'Night' = isEvenWeek ? 'Day' : 'Night';
      console.log(`🆕 [NEW] Supervisor ${currentUser.name} - Generating ${supervisorNewShift} shift schedule`);

      // Create schedule for Supervisor (Mon-Sat)
      daysOfWeek.forEach((day, dayIndex) => {
        const date = new Date(weekStartDate);
        date.setDate(weekStartDate.getDate() + dayIndex);
        const dateStr = date.toISOString().split('T')[0];
        
        let startTime = supervisorNewShift === 'Day' ? '06:00' : '22:00'; // ✅ CORRECT SCHEDULE
        let endTime = supervisorNewShift === 'Day' ? '16:00' : '06:00'; // ✅ CORRECT SCHEDULE
        
        if (supervisor) {
          addSchedule({
            employeeId: supervisor.id,
            employeeName: supervisor.fullName,
            department: supervisor.department,
            date: dateStr,
            shift: supervisorNewShift,
            startTime: startTime,
            endTime: endTime,
            status: 'scheduled'
          });
          
          scheduleCount++;
        }
      });

      // Sunday - always Off for Supervisor
      const sundayDateSupervisor = new Date(weekStartDate);
      sundayDateSupervisor.setDate(weekStartDate.getDate() + 6);
      
      if (supervisor) {
        addSchedule({
          employeeId: supervisor.id,
          employeeName: supervisor.fullName,
          department: supervisor.department,
          date: sundayDateSupervisor.toISOString().split('T')[0],
          shift: 'Off',
          startTime: '-',
          endTime: '-',
          status: 'scheduled'
        });
      }
    }

    // ✅ THEN PROCESS EMPLOYEES
    // ✅ NEW LOGIC: Use DEFAULT schedules for original 100 employees, generate for NEW employees only
    const originalEmployees: any[] = []; // Employees U001-U100 (have default schedules)
    const newEmployees: any[] = [];      // Employees U101+ (need generated schedules)
    
    departmentEmployees.forEach(emp => {
      if (isOriginalEmployee(emp.id)) {
        originalEmployees.push(emp);
      } else {
        newEmployees.push(emp);
      }
    });
    
    console.log(`📊 [SCHEDULE GENERATION] Original: ${originalEmployees.length}, New: ${newEmployees.length}`);
    
    // ✅ FIRST: Generate schedules for ORIGINAL employees using DEFAULT schedules
    originalEmployees.forEach(employee => {
      const defaultSchedule = getDefaultScheduleForEmployee(employee.id);
      
      if (!defaultSchedule) {
        console.error(`❌ No default schedule for ${employee.fullName} (${employee.id})`);
        return;
      }
      
      // ✅ ROTATE DEFAULT SHIFT based on week number (EVEN/ODD)
      // EVEN week (0,2,4...) = Use default as-is
      // ODD week (1,3,5...) = FLIP the default (Day ↔ Night)
      let currentWeekShift: 'Day' | 'Night' = defaultSchedule.defaultShift;
      if (!isEvenWeek) {
        // ODD WEEK - FLIP the shift!
        currentWeekShift = defaultSchedule.defaultShift === 'Day' ? 'Night' : 'Day';
      }
      
      console.log(`🔒 [PRESERVE] ${employee.fullName} (${employee.id}) - DEFAULT: ${defaultSchedule.defaultShift} → WEEK ${weekNumber} (${isEvenWeek ? 'EVEN' : 'ODD'}): ${currentWeekShift} Shift`);
      
      // Create schedule for Mon-Sat using ROTATED shift
      daysOfWeek.forEach((day, dayIndex) => {
        const date = new Date(weekStartDate);
        date.setDate(weekStartDate.getDate() + dayIndex);
        const dateStr = date.toISOString().split('T')[0];
        
        // ✅ Check if employee has day off on this day
        const dayName = dayNames[dayIndex];
        const hasDayOff = dayOffAssignments[dayName].includes(employee.id);
        
        if (hasDayOff) {
          // ✅ Assign day off
          addSchedule({
            employeeId: employee.id,
            employeeName: employee.fullName,
            department: employee.department,
            date: dateStr,
            shift: 'Off',
            startTime: '-',
            endTime: '-',
            status: 'scheduled'
          });
        } else {
          // ✅ Use ROTATED shift (alternates weekly!)
          const startTime = currentWeekShift === 'Day' ? '08:00' : '22:00';
          const endTime = currentWeekShift === 'Day' ? '17:00' : '06:00';
          
          addSchedule({
            employeeId: employee.id,
            employeeName: employee.fullName,
            department: employee.department,
            date: dateStr,
            shift: currentWeekShift, // ✅ USE ROTATED SHIFT!
            startTime: startTime,
            endTime: endTime,
            status: 'scheduled'
          });
        }
        
        scheduleCount++;
      });
      
      // Sunday - always Off
      const sundayDate = new Date(weekStartDate);
      sundayDate.setDate(weekStartDate.getDate() + 6);
      
      addSchedule({
        employeeId: employee.id,
        employeeName: employee.fullName,
        department: employee.department,
        date: sundayDate.toISOString().split('T')[0],
        shift: 'Off',
        startTime: '-',
        endTime: '-',
        status: 'scheduled'
      });
    });
    
    // ✅ SECOND: Calculate shift balance from ORIGINAL employees
    let currentDayCount = 0;
    let currentNightCount = 0;
    
    originalEmployees.forEach(emp => {
      const defaultSchedule = getDefaultScheduleForEmployee(emp.id);
      if (defaultSchedule?.defaultShift === 'Day') {
        currentDayCount++;
      } else if (defaultSchedule?.defaultShift === 'Night') {
        currentNightCount++;
      }
    });
    
    console.log(`📊 [BALANCE] Before adding new: Day=${currentDayCount}, Night=${currentNightCount}`);
    
    // ✅ THIRD: Assign shifts to NEW employees based on balance
    newEmployees.forEach((employee) => {
      // ✅ Assign shift to balance the team
      // Add to whichever shift has fewer people
      let newShift: 'Day' | 'Night';
      
      if (currentDayCount <= currentNightCount) {
        newShift = 'Day';
        currentDayCount++;
      } else {
        newShift = 'Night';
        currentNightCount++;
      }
      
      console.log(`🆕 [NEW EMPLOYEE] ${employee.fullName} (${employee.id}) - ASSIGNED: ${newShift} Shift`);

      // Create schedule for Mon-Sat
      daysOfWeek.forEach((day, dayIndex) => {
        const date = new Date(weekStartDate);
        date.setDate(weekStartDate.getDate() + dayIndex);
        const dateStr = date.toISOString().split('T')[0];
        
        // ✅ Check if employee has day off on this day
        const dayName = dayNames[dayIndex];
        const haseDayOff = dayOffAssignments[dayName].includes(employee.id);
        
        if (haseDayOff) {
          // ✅ Assign day off
          addSchedule({
            employeeId: employee.id,
            employeeName: employee.fullName,
            department: employee.department,
            date: dateStr,
            shift: 'Off',
            startTime: '-',
            endTime: '-',
            status: 'scheduled'
          });
        } else {
          // ✅ Assign regular shift
          let startTime = newShift === 'Day' ? '08:00' : '22:00';
          let endTime = newShift === 'Day' ? '17:00' : '06:00'; // ✅ FIXED: Night shift ends at 06:00
          
          addSchedule({
            employeeId: employee.id,
            employeeName: employee.fullName,
            department: employee.department,
            date: dateStr,
            shift: newShift,
            startTime: startTime,
            endTime: endTime,
            status: 'scheduled'
          });
        }
        
        scheduleCount++;
      });

      // Sunday - always Off
      const sundayDate = new Date(weekStartDate);
      sundayDate.setDate(weekStartDate.getDate() + 6);
      
      addSchedule({
        employeeId: employee.id,
        employeeName: employee.fullName,
        department: employee.department,
        date: sundayDate.toISOString().split('T')[0],
        shift: 'Off',
        startTime: '-',
        endTime: '-',
        status: 'scheduled'
      });
    });

    // ✅ Calculate day off distribution summary
    const dayOffSummary = dayNames.map(day => 
      `${day}: ${dayOffAssignments[day].length} off`
    ).join(', ');
    
    const statusMessage = newEmployees.length > 0 
      ? `${originalEmployees.length} original schedules preserved, ${newEmployees.length} new employee(s) added (${currentDayCount} Day, ${currentNightCount} Night).`
      : `${scheduleCount} shift assignments created.`;
    
    // ✅ FINAL SAVE: Ensure day off configurations are persisted to localStorage
    dayNames.forEach(day => {
      setEmployeesOffOnDay(day, dayOffAssignments[day]);
    });
    console.log('💾 [DAY OFF FINAL SAVE] All day off configurations persisted to localStorage');
    
    toast.success('Schedule Generated!', {
      description: `Week ${weekNumber} (${isEvenWeek ? 'EVEN' : 'ODD'}): ${statusMessage}`,
      duration: 6000
    });

    loadWeekSchedule();
  };

  const handlePreviousWeek = () => {
    const newDate = new Date(weekStartDate);
    newDate.setDate(newDate.getDate() - 7);
    setWeekStartDate(newDate);
    setSelectedWeek(getWeekLabel(newDate));
  };

  const handleNextWeek = () => {
    const newDate = new Date(weekStartDate);
    newDate.setDate(newDate.getDate() + 7);
    setWeekStartDate(newDate);
    setSelectedWeek(getWeekLabel(newDate));
  };

  function getWeekLabel(monday: Date) {
    const sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);
    return `${monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }

  const getShiftIcon = (shift: string) => {
    if (shift === 'Day') return <Clock className="w-4 h-4 text-yellow-400" />;
    if (shift === 'Night') return <Moon className="w-4 h-4 text-blue-400" />;
    if (shift === 'Leave') return <Calendar className="w-4 h-4 text-red-400" />;
    return <span className="text-gray-500">-</span>;
  };

  const getShiftClass = (shift: string) => {
    if (shift === 'Day') return 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400';
    if (shift === 'Night') return 'bg-blue-500/10 border-blue-500/30 text-blue-400';
    if (shift === 'Leave') return 'bg-red-500/10 border-red-500/30 text-red-400';
    return 'bg-gray-800/50 border-gray-700 text-gray-500';
  };

  // ✅ GET EMPLOYEE LEAVE STATUS FOR A SPECIFIC DATE
  const getEmployeeLeave = (employeeId: string, date: Date) => {
    const leaves = getAllLeaveRequests().filter(l => l.status === 'approved');
    
    // Format date as YYYY-MM-DD in local timezone
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    // Find approved leave for this employee on this date
    const leave = leaves.find((l: any) => 
      l.employeeId === employeeId &&
      l.status === 'approved' &&
      dateStr >= l.startDate &&
      dateStr <= l.endDate
    );
    
    return leave || null;
  };

  // ✅ RENDER DAY CELL WITH LEAVE INDICATOR + SHIFT SWAP INFO
  const renderDayCell = (employeeId: string, dayData: { shift: string; time: string }, dayIndex: number) => {
    const date = new Date(weekStartDate);
    date.setDate(weekStartDate.getDate() + dayIndex);
    
    // If shift is already "Leave", get the leave details for type display
    if (dayData.shift === 'Leave') {
      const leave = getEmployeeLeave(employeeId, date);
      
      // ✅ CHECK IF THIS LEAVE DATE HAS SHIFT SWAP SLOTS
      const allSlots = getAllShiftSwapSlots();
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      // Find slot for this employee on this date
      const slot = allSlots.find((s: any) => 
        s.originalEmployeeId === employeeId && 
        s.date === dateStr
      );
      
      // 🔥 DEBUG LOG
      if (leave) {
        const employee = getAllUsers().find(u => u.id === employeeId);
        console.log(`📅 HR SCHEDULE - ${employee?.name || employeeId} on ${dateStr}:`, {
          hasLeave: true,
          totalSlots: allSlots.length,
          slotForThisDate: slot,
          slotStatus: slot?.status
        });
      }
      
      return (
        <td className="py-3 px-4">
          <div className="flex flex-col items-center gap-1">
            {/* ✅ GREEN BACKGROUND IF AVAILABLE, BLUE IF TAKEN, RED IF NO SLOT */}
            <div className={`px-2 py-1 rounded border text-xs mb-1 ${
              slot && slot.status === 'available' 
                ? 'bg-green-500/20 border-green-500 text-green-400 animate-pulse' 
                : slot && slot.status === 'taken'
                ? 'bg-blue-500/20 border-blue-500 text-blue-400'
                : getShiftClass(dayData.shift)
            }`}>
              <div className="flex items-center gap-1">
                {getShiftIcon(dayData.shift)}
                <span>Leave</span>
              </div>
            </div>
            <span className={`text-xs font-medium ${
              slot && slot.status === 'available' ? 'text-green-400' :
              slot && slot.status === 'taken' ? 'text-blue-400' :
              'text-red-400'
            }`}>
              {leave?.type || 'On Leave'}
            </span>
            
            {/* ✅ SHOW SHIFT SWAP SLOT STATUS */}
            {slot && (
              <div className="mt-1 text-center">
                {slot.status === 'available' ? (
                  <div className="text-xs">
                    <span className="block px-2 py-0.5 bg-green-500/30 text-green-300 rounded border border-green-500/50 font-bold mb-0.5">
                      🟢 Slot Available
                    </span>
                    <span className="block text-gray-400 text-[10px]">
                      {slot.originalShift} Shift
                    </span>
                  </div>
                ) : slot.status === 'taken' ? (
                  <div className="text-xs">
                    <span className="block px-2 py-0.5 bg-blue-500/30 text-blue-300 rounded border border-blue-500/50 font-bold mb-0.5">
                      ✅ Slot Taken
                    </span>
                    <span className="block text-blue-300 font-medium">
                      {slot.requestingEmployeeName}
                    </span>
                    <span className="block text-gray-500 text-[10px]">
                      {slot.requestingEmployeeId}
                    </span>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </td>
      );
    }
    
    // Show normal shift
    return (
      <td className="py-3 px-4">
        <div className="flex flex-col items-center">
          <div className={`px-2 py-1 rounded border text-xs mb-1 ${getShiftClass(dayData.shift)}`}>
            <div className="flex items-center gap-1">
              {getShiftIcon(dayData.shift)}
              <span className="text-[12px]">{dayData.shift}</span>
            </div>
          </div>
          <span className="text-gray-500 text-xs">{dayData.time}</span>
        </div>
      </td>
    );
  };

  const handlePrintSchedule = () => {
    // Show immediate feedback
    toast.info('Preparing print...', {
      description: 'Opening print dialog for weekly schedule',
      duration: 2000
    });
    
    // Use centralized print manager
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Weekly Schedule - ${selectedWeek}</title>
          <style>
            @page {
              size: A4 landscape;
              margin: 15mm;
            }
            
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
              background: white;
            }
            
            .header {
              text-align: center;
              margin-bottom: 30px;
              border-bottom: 3px solid #1a1f37;
              padding-bottom: 20px;
            }
            
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1a1f37;
              margin-bottom: 5px;
            }
            
            .document-title {
              font-size: 18px;
              color: #4a5568;
              margin-bottom: 10px;
            }
            
            .week-info {
              font-size: 14px;
              color: #718096;
            }
            
            .meta-info {
              display: flex;
              justify-content: space-between;
              margin-bottom: 20px;
              font-size: 12px;
              color: #4a5568;
            }
            
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 30px;
            }
            
            th, td {
              border: 1px solid #cbd5e0;
              padding: 8px 6px;
              text-align: center;
            }
            
            th {
              background: #1a1f37;
              color: white;
              font-weight: bold;
              font-size: 11px;
            }
            
            td {
              font-size: 10px;
            }
            
            .employee-cell {
              text-align: left;
              font-weight: bold;
              padding-left: 10px;
            }
            
            .shift-day {
              background: #fef3c7;
              color: #92400e;
              font-weight: bold;
            }
            
            .shift-night {
              background: #dbeafe;
              color: #1e40af;
              font-weight: bold;
            }
            
            .shift-off {
              background: #f3f4f6;
              color: #9ca3af;
            }
            
            .time {
              font-size: 8px;
              color: #6b7280;
              display: block;
              margin-top: 2px;
            }
            
            .legend {
              display: flex;
              gap: 20px;
              justify-content: center;
              margin-top: 20px;
              padding: 15px;
              background: #f9fafb;
              border: 1px solid #e5e7eb;
            }
            
            .legend-item {
              display: flex;
              align-items: center;
              gap: 8px;
              font-size: 12px;
            }
            
            .legend-box {
              width: 20px;
              height: 20px;
              border: 1px solid #cbd5e0;
            }
            
            .signature-section {
              margin-top: 40px;
              page-break-inside: avoid;
            }
            
            .signature-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 30px;
              margin-top: 20px;
            }
            
            .signature-box {
              border-top: 1px solid #000;
              padding-top: 5px;
              text-align: center;
              font-size: 11px;
            }
            
            .footer {
              margin-top: 30px;
              text-align: center;
              font-size: 10px;
              color: #9ca3af;
              border-top: 1px solid #e5e7eb;
              padding-top: 15px;
            }
            
            .signature-cell {
              min-height: 50px;
              vertical-align: bottom;
              position: relative;
              padding-bottom: 8px;
            }
            
            .signature-line {
              position: absolute;
              bottom: 8px;
              left: 50%;
              transform: translateX(-50%);
              width: 80%;
              border-bottom: 1px solid #374151;
              padding-top: 30px;
            }
            
            .acknowledgment-note {
              margin-top: 20px;
              padding: 12px;
              background: #fffbeb;
              border: 1px solid #fbbf24;
              border-left: 4px solid #f59e0b;
              font-size: 11px;
              line-height: 1.5;
            }
            
            @media print {
              body {
                padding: 0;
              }
              
              .no-print {
                display: none;
              }
              
              @page {
                size: A4 landscape;
                margin: 10mm;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="company-name">FAST SERVICES CORPORATION</div>
            <div class="document-title">Weekly Team Schedule</div>
            <div class="week-info">Period: ${selectedWeek}</div>
          </div>
          
          <div class="meta-info">
            <div>
              <strong>Department:</strong> ${departmentFilter || currentUser.department || 'N/A'}<br>
              <strong>Supervisor:</strong> ${currentUser.fullName || 'N/A'}
            </div>
            <div>
              <strong>Generated:</strong> ${new Date().toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}<br>
              <strong>Total Employees:</strong> ${filteredSchedule.length}
            </div>
          </div>
          
          <table>
            <thead>
              <tr>
                <th style="width: 150px;">Employee Name</th>
                <th style="width: 80px;">Monday</th>
                <th style="width: 80px;">Tuesday</th>
                <th style="width: 80px;">Wednesday</th>
                <th style="width: 80px;">Thursday</th>
                <th style="width: 80px;">Friday</th>
                <th style="width: 80px;">Saturday</th>
                <th style="width: 80px;">Sunday</th>
                <th style="width: 100px;">Signature</th>
              </tr>
            </thead>
            <tbody>
              ${filteredSchedule.map(emp => `
                <tr>
                  <td class="employee-cell">
                    ${emp.employeeName}<br>
                    <span style="font-size: 8px; color: #6b7280; font-weight: normal;">
                      ${emp.employeeId}
                    </span>
                  </td>
                  ${['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => {
                    const dayData = emp[day as keyof typeof emp] as { shift: string; time: string };
                    const shiftClass = dayData.shift === 'Day' ? 'shift-day' : 
                                      dayData.shift === 'Night' ? 'shift-night' : 'shift-off';
                    return `
                      <td class="${shiftClass}">
                        ${dayData.shift}
                        <span class="time">${dayData.time}</span>
                      </td>
                    `;
                  }).join('')}
                  <td class="signature-cell">
                    <div class="signature-line"></div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div class="legend">
            <div class="legend-item">
              <div class="legend-box" style="background: #fef3c7;"></div>
              <span>Day Shift (08:00-17:00)</span>
            </div>
            <div class="legend-item">
              <div class="legend-box" style="background: #dbeafe;"></div>
              <span>Night Shift (22:00-07:00)</span>
            </div>
            <div class="legend-item">
              <div class="legend-box" style="background: #f3f4f6;"></div>
              <span>Rest Day (Off)</span>
            </div>
          </div>
          
          <div class="acknowledgment-note">
            <strong>Employee Acknowledgment:</strong> I acknowledge that I have received and understood my work schedule for the week. 
            By signing above, I confirm that I am aware of my assigned shifts and agree to report on time as scheduled.
          </div>
          
          <div class="footer">
            <p>This is an official document of Fast Services Corporation.</p>
            <p>Generated by Payroll & Workforce Scheduling System on ${new Date().toLocaleString()}</p>
          </div>
        </body>
      </html>
    `;
    
    printDocument(printContent, {
      onSuccess: () => {
        toast.success('Print Completed!', {
          description: 'Weekly schedule printed successfully'
        });
      },
      onError: (error) => {
        toast.error('Print Failed', {
          description: error
        });
      },
      onCancel: () => {
        toast.info('Print Cancelled', {
          description: 'Print operation was cancelled'
        });
      },
    });
  };

  const handleDownloadSchedule = () => {
    // ✅ FIX: Use CSV instead of XLSX to avoid memory issues with 100+ employees
    // Import XLSX library dynamically
    import('xlsx').then((XLSX) => {
      try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      
      // Prepare data for Excel
      const excelData: any[] = [];
      
      // Header info
      excelData.push(['FAST SERVICES CORPORATION']);
      excelData.push(['Weekly Team Schedule']);
      excelData.push([`Period: ${selectedWeek}`]);
      excelData.push([]);
      excelData.push([`Department: ${departmentFilter || currentUser.department || 'N/A'}`, '', `Supervisor: ${currentUser.fullName || 'N/A'}`]);
      excelData.push([`Generated: ${new Date().toLocaleDateString()}`, '', `Total Employees: ${filteredSchedule.length}`]);
      excelData.push([]);
      
      // Table headers
      excelData.push([
        'Employee Name',
        'Employee ID',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday'
      ]);
      
      // Table data
      filteredSchedule.forEach(emp => {
        excelData.push([
          emp.employeeName,
          emp.employeeId,
          `${emp.monday.shift} ${emp.monday.time}`,
          `${emp.tuesday.shift} ${emp.tuesday.time}`,
          `${emp.wednesday.shift} ${emp.wednesday.time}`,
          `${emp.thursday.shift} ${emp.thursday.time}`,
          `${emp.friday.shift} ${emp.friday.time}`,
          `${emp.saturday.shift} ${emp.saturday.time}`,
          `${emp.sunday.shift} ${emp.sunday.time}`
        ]);
      });
      
      excelData.push([]);
      excelData.push(['LEGEND:']);
      excelData.push(['Day Shift', '08:00-17:00']);
      excelData.push(['Night Shift', '22:00-07:00']);
      excelData.push(['Rest Day', 'Off']);
      
      // Create worksheet
      const ws = XLSX.utils.aoa_to_sheet(excelData);
      
      // Set column widths
      ws['!cols'] = [
        { wch: 25 }, // Employee Name
        { wch: 15 }, // Employee ID
        { wch: 20 }, // Monday
        { wch: 20 }, // Tuesday
        { wch: 20 }, // Wednesday
        { wch: 20 }, // Thursday
        { wch: 20 }, // Friday
        { wch: 20 }, // Saturday
        { wch: 20 }  // Sunday
      ];
      
      // ✅ MEMORY FIX: Use CSV format instead of Excel to avoid web worker memory issues
      // Convert worksheet to CSV
      const csvData = XLSX.utils.sheet_to_csv(ws);
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = url;
      downloadLink.download = `Weekly_Schedule_${selectedWeek.replace(/\\s+/g, '_').replace(/,/g, '')}.csv`;
      downloadLink.click();
      URL.revokeObjectURL(url);
      
      toast.success('CSV Downloaded!', {
        description: 'Weekly schedule exported successfully. You can open it in Excel.'
      });
      } catch (error) {
        console.error('Error generating CSV:', error);
        toast.error('Download Failed', {
          description: 'Unable to generate file. Please try again.'
        });
      }
    }).catch(error => {
      console.error('Error loading XLSX library:', error);
      toast.error('Download Failed', {
        description: 'Unable to load export library. Please try again.'
      });
    });
  };

  // Calculate coverage statistics (✅ COUNT ACTUAL WORKING DAYS)
  // An employee is "Day Shift" if they work MORE day shifts than night shifts
  // An employee is "Night Shift" if they work MORE night shifts than day shifts
  const dayCoverage = teamSchedule.filter(emp => {
    const shifts = [emp.monday, emp.tuesday, emp.wednesday, emp.thursday, emp.friday, emp.saturday, emp.sunday];
    const dayCount = shifts.filter(s => s?.shift === 'Day').length;
    const nightCount = shifts.filter(s => s?.shift === 'Night').length;
    // Only count as Day shift if they have at least 1 day shift AND more day than night
    return dayCount > 0 && dayCount >= nightCount;
  }).length;
  
  const nightCoverage = teamSchedule.filter(emp => {
    const shifts = [emp.monday, emp.tuesday, emp.wednesday, emp.thursday, emp.friday, emp.saturday, emp.sunday];
    const dayCount = shifts.filter(s => s?.shift === 'Day').length;
    const nightCount = shifts.filter(s => s?.shift === 'Night').length;
    // Only count as Night shift if they have at least 1 night shift AND more night than day
    return nightCount > 0 && nightCount > dayCount;
  }).length;

  // ✅ GET UNIQUE VALUES FOR FILTERS (CASCADING - based on previous filter selections)
  // Department filter - NO "All" option, must select a department
  const uniqueDepartments = Array.from(new Set(teamSchedule.map(emp => emp.department).filter(Boolean)));
  
  // Position filter - shows only positions from selected department
  const positionsSource = departmentFilter 
    ? teamSchedule.filter(emp => emp.department === departmentFilter)
    : [];
  const uniquePositions = ['All', ...Array.from(new Set(positionsSource.map(emp => emp.position).filter(Boolean)))];
  
  // Employee filter - shows only employees from selected department + position
  let employeesSource = departmentFilter
    ? teamSchedule.filter(emp => emp.department === departmentFilter)
    : [];
  
  if (positionFilter !== 'All') {
    employeesSource = employeesSource.filter(emp => emp.position === positionFilter);
  }
  const uniqueEmployees = ['All', ...employeesSource.map(emp => emp.employeeName)];
  


  // ✅ Filter employees based on ALL filters
  const filteredSchedule = teamSchedule.filter(emp => {
    // Shift filter
    if (shiftFilter !== 'All') {
      const hasShift = Object.values(emp).some((day: any) => day.shift === shiftFilter);
      if (!hasShift) return false;
    }
    
    // Department filter - required (no "All" option)
    if (departmentFilter && emp.department !== departmentFilter) {
      return false;
    }
    
    // Position filter
    if (positionFilter !== 'All' && emp.position !== positionFilter) {
      return false;
    }
    
    // Employee filter
    if (employeeFilter !== 'All' && emp.employeeName !== employeeFilter) {
      return false;
    }
    
    return true;
  });

  // ✅ DAY OFF CONFIGURATION HANDLERS
  // ✅ AUTO-ASSIGN DAY OFFS: Distribute 1 day off per employee evenly across the week (Modal Version)
  const handleAutoAssignDayOffs = () => {
    const allEmployees = getDepartmentEmployees();
    
    if (allEmployees.length === 0) {
      toast.error('No employees found');
      return;
    }
    
    // ✅ STRATEGY: Distribute day offs evenly across ALL DAYS (Monday-Sunday)
    // Each employee gets exactly 1 day off per week
    const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const employeesPerDay = Math.ceil(allEmployees.length / daysOfWeek.length);
    
    // ✅ Group employees by department for better distribution
    const employeesByDept: {[key: string]: typeof allEmployees} = {};
    allEmployees.forEach(emp => {
      if (!employeesByDept[emp.department]) {
        employeesByDept[emp.department] = [];
      }
      employeesByDept[emp.department].push(emp);
    });
    
    // ✅ Distribute employees across days using round-robin
    const dayOffAssignments: {[day: string]: string[]} = {
      Monday: [],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: [],
      Sunday: [] // ✅ ADDED SUNDAY!
    };
    
    let dayIndex = 0;
    
    // ✅ For each department, distribute employees evenly
    Object.values(employeesByDept).forEach(deptEmployees => {
      deptEmployees.forEach(emp => {
        // Assign to current day
        dayOffAssignments[daysOfWeek[dayIndex]].push(emp.id);
        
        // Move to next day (round-robin)
        dayIndex = (dayIndex + 1) % daysOfWeek.length;
      });
    });
    
    // ✅ Apply day off assignments to temp storage
    const newTempDayOffConfigs: {[day: string]: string[]} = {};
    const newTempShiftConfigs: {[day: string]: {[empId: string]: 'Day' | 'Night' | 'Rest'}} = {};
    
    daysOfWeek.forEach(day => {
      // Get automated shifts for this day
      const automatedShifts = calculateOriginalAutomatedShift(day);
      
      // Create shift assignments with day offs applied
      const shiftAssignments: {[empId: string]: 'Day' | 'Night' | 'Rest'} = {};
      const dayOffList: string[] = [];
      
      allEmployees.forEach(emp => {
        if (dayOffAssignments[day].includes(emp.id)) {
          // This employee has day off on this day
          shiftAssignments[emp.id] = 'Rest';
          dayOffList.push(emp.id);
        } else {
          // Use automated shift
          shiftAssignments[emp.id] = automatedShifts[emp.id] || 'Day';
        }
      });
      
      newTempDayOffConfigs[day] = dayOffList;
      newTempShiftConfigs[day] = shiftAssignments;
    });
    
    // ✅ Update temp storage
    setTempDayOffConfigs(newTempDayOffConfigs);
    setTempShiftConfigs(newTempShiftConfigs);
    
    // ✅ Update current day's shift assignments to show in the UI
    if (newTempShiftConfigs[selectedDay]) {
      setEmployeeShiftAssignments(newTempShiftConfigs[selectedDay]);
    }
    
    // ✅ Calculate distribution summary
    const distribution = daysOfWeek.map(day => 
      `${day}: ${dayOffAssignments[day].length} off`
    ).join(', ');
    
    toast.success('Auto-Assigned Day Offs!', {
      description: `Distributed ${allEmployees.length} employees evenly across the week. ${distribution}`,
      duration: 5000
    });
  };
  
  // ✅ HELPER: Calculate ORIGINAL automated shift rotation (ignoring day off configs)
  const calculateOriginalAutomatedShift = (day: string): {[key: string]: 'Day' | 'Night' | 'Rest'} => {
    const allEmployees = getDepartmentEmployees();
    const initialAssignments: {[key: string]: 'Day' | 'Night' | 'Rest'} = {};
    
    // Calculate week number for rotation
    const referenceDate = new Date('2026-01-06T00:00:00'); // First Monday of 2026
    const currentWeekMonday = new Date(weekStartDate);
    const daysDiff = Math.floor((currentWeekMonday.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
    const weekNumber = Math.floor(daysDiff / 7);
    const isEvenWeek = weekNumber % 2 === 0;
    
    // Map day name to day of week (for checking leaves)
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayIndex = dayNames.findIndex(d => d.toLowerCase() === day.toLowerCase());
    
    // Calculate the actual date for this day in the current week
    const targetDate = new Date(weekStartDate);
    targetDate.setDate(targetDate.getDate() + dayIndex);
    const dateStr = formatDateForStorage(targetDate);
    
    // Group employees by department for rotation calculation
    const employeesByDept: {[key: string]: typeof allEmployees} = {};
    allEmployees.forEach(emp => {
      if (!employeesByDept[emp.department]) {
        employeesByDept[emp.department] = [];
      }
      employeesByDept[emp.department].push(emp);
    });
    
    // Calculate shift for each employee
    allEmployees.forEach(emp => {
      const deptEmployees = employeesByDept[emp.department];
      const employeeIndex = deptEmployees.findIndex(e => e.id === emp.id);
      const totalInDept = deptEmployees.length;
      const halfPoint = Math.ceil(totalInDept / 2);
      
      // Check if employee has approved leave on this date
      const leaves = getAllLeaveRequests().filter((l: any) => l.status === 'approved');
      const hasLeave = leaves.some((l: any) => 
        l.employeeId === emp.id &&
        dateStr >= l.startDate &&
        dateStr <= l.endDate
      );
      
      if (hasLeave) {
        // If on leave, show as Rest (can't work)
        initialAssignments[emp.id] = 'Rest';
      } else {
        // ✅ CALCULATE ORIGINAL AUTOMATED SHIFT (based on week rotation)
        // EVEN weeks: First half = Day, Second half = Night
        // ODD weeks: First half = Night, Second half = Day
        let shift: 'Day' | 'Night';
        if (isEvenWeek) {
          shift = employeeIndex < halfPoint ? 'Day' : 'Night';
        } else {
          shift = employeeIndex < halfPoint ? 'Night' : 'Day';
        }
        initialAssignments[emp.id] = shift;
      }
    });
    
    return initialAssignments;
  };
  
  // ✅ HELPER: Initialize shift assignments from current schedule (with day off configs)
  const initializeShiftAssignmentsFromSchedule = (day: string): {[key: string]: 'Day' | 'Night' | 'Rest'} => {
    const allEmployees = getDepartmentEmployees();
    const initialAssignments: {[key: string]: 'Day' | 'Night' | 'Rest'} = {};
    
    // Map day name to schedule property key
    const dayKey = day.toLowerCase() as 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
    
    allEmployees.forEach(emp => {
      // ✅ FIX: Use emp.employeeId (U001, U002, etc.) to match teamSchedule entries
      const scheduleEntry = teamSchedule.find(s => s.employeeId === emp.employeeId);
      
      if (scheduleEntry && scheduleEntry[dayKey]) {
        const currentShift = scheduleEntry[dayKey].shift;
        
        // Map schedule shift to assignment type
        if (currentShift === 'Off') {
          initialAssignments[emp.id] = 'Rest';
        } else if (currentShift === 'Night') {
          initialAssignments[emp.id] = 'Night';
        } else {
          initialAssignments[emp.id] = 'Day';
        }
      } else {
        // Fallback to 'Day' if no schedule entry found
        console.warn(`⚠️ No schedule found for ${emp.employeeId} (${emp.fullName}) on ${day}`);
        initialAssignments[emp.id] = 'Day';
      }
    });
    
    return initialAssignments;
  };
  
  const handleDayChange = (day: string) => {
    // ✅ Save current day's shift assignments to temp storage before switching
    setTempShiftConfigs(prev => ({
      ...prev,
      [selectedDay]: employeeShiftAssignments
    }));
    
    // ✅ Load new day's data from temp storage (if exists) or initialize from current schedule
    if (tempShiftConfigs[day]) {
      // Load from temp
      setEmployeeShiftAssignments(tempShiftConfigs[day]);
    } else {
      // ✅ Initialize from CURRENT SCHEDULE instead of defaulting to 'Day'
      const initialAssignments = initializeShiftAssignmentsFromSchedule(day);
      setEmployeeShiftAssignments(initialAssignments);
    }
    
    // ✅ Clear selection when changing days
    setSelectedEmployees(new Set());
    
    setSelectedDay(day);
  };

  const toggleEmployeeShift = (employeeId: string) => {
    setEmployeeShiftAssignments(prev => {
      const currentShift = prev[employeeId] || 'Day';
      
      // ✅ SIMPLIFIED: Only toggle between current shift and Rest
      // If Rest → revert to ORIGINAL automated shift (based on week rotation)
      // If Day/Night → set to Rest
      let nextShift: 'Day' | 'Night' | 'Rest';
      
      if (currentShift === 'Rest') {
        // ✅ Revert to ORIGINAL automated shift (ignoring day off configs)
        const automatedShift = calculateOriginalAutomatedShift(selectedDay)[employeeId];
        nextShift = automatedShift || 'Day';
      } else {
        // Set to Rest
        nextShift = 'Rest';
      }
      
      return {
        ...prev,
        [employeeId]: nextShift
      };
    });
  };

  const handleSaveDayOffConfig = () => {
    // ✅ Save current day's shift assignments to temp storage before processing
    const finalShiftConfigs = {
      ...tempShiftConfigs,
      [selectedDay]: employeeShiftAssignments
    };
    
    // ✅ Update the schedule state with new shift assignments
    const updatedSchedule = teamSchedule.map(emp => {
      const updatedEmp = { ...emp };
      
      // Apply shift changes for each day that was configured
      Object.entries(finalShiftConfigs).forEach(([day, shiftAssignments]) => {
        const dayKey = day.toLowerCase() as 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
        const employeeShift = shiftAssignments[emp.employeeId];
        
        if (employeeShift) {
          // Map shift assignment to schedule format
          if (employeeShift === 'Rest') {
            updatedEmp[dayKey] = { shift: 'Off', time: '-' };
          } else if (employeeShift === 'Day') {
            updatedEmp[dayKey] = { shift: 'Day', time: '08:00-17:00' };
          } else if (employeeShift === 'Night') {
            updatedEmp[dayKey] = { shift: 'Night', time: '22:00-07:00' };
          }
        }
      });
      
      return updatedEmp;
    });
    
    // ✅ Update state immediately
    setTeamSchedule(updatedSchedule);
    
    // ✅ SAVE DAY OFF CONFIGURATIONS (Global - applies to all weeks)
    Object.entries(finalShiftConfigs).forEach(([day, shiftAssignments]) => {
      const employeesOnRest = Object.entries(shiftAssignments)
        .filter(([_, shift]) => shift === 'Rest')
        .map(([empId, _]) => empId);
      setEmployeesOffOnDay(day, employeesOnRest);
    });
    
    console.log('✅ Day off configurations saved! These will apply to ALL weeks.');
    
    const daysConfigured = Object.keys(finalShiftConfigs).length;
    
    toast.success('Schedule Saved Successfully!', {
      description: `Shift configuration applied and saved for ${daysConfigured} day(s).`
    });
    
    // ✅ Clear temp storage
    setTempDayOffConfigs({});
    setTempShiftConfigs({});
    setShowDayOffConfig(false);
  };

  const handleCloseDayOffModal = () => {
    // ✅ FIX: Clear temp storage and selection when closing without saving
    setTempDayOffConfigs({});
    setSelectedEmployees(new Set());
    setShowDayOffConfig(false);
  };

  // Get all employees for Day Off configuration (HR sees ALL, Supervisor sees department only)
  const getDepartmentEmployees = () => {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const supervisorDepartment = currentUser.department;
    const allUsers = getAllUsers();
    
    // ✅ FOR HR DASHBOARD: Show ALL users from ALL departments
    // ✅ FOR SUPERVISOR: Show only department employees
    const isHRUser = currentUser.role === 'hr' || currentUser.role === 'admin';
    
    return allUsers.filter(u => 
      u.status === 'active' && 
      // ✅ EXCLUDE Retired and Resigned employees from scheduling
      u.employmentStatus !== 'Retired' &&
      u.employmentStatus !== 'Resigned' &&
      (isHRUser || u.department === supervisorDepartment)
    );
  };
  
  // ✅ Get filtered employees for Day Off modal (uses main departmentFilter from outside)
  const getFilteredModalEmployees = () => {
    let employees = getDepartmentEmployees();
    
    // ✅ USE MAIN DEPARTMENT FILTER FROM SCHEDULING PAGE (not modal's own filter)
    if (departmentFilter !== '') {
      employees = employees.filter(e => e.department === departmentFilter);
    }
    
    if (modalPositionFilter !== 'All') {
      employees = employees.filter(e => e.position === modalPositionFilter);
    }
    
    if (modalRoleFilter !== 'All') {
      employees = employees.filter(e => e.role === modalRoleFilter);
    }
    
    if (modalSearchFilter.trim() !== '') {
      const search = modalSearchFilter.toLowerCase();
      employees = employees.filter(e => 
        (e.fullName || '').toLowerCase().includes(search) ||
        (e.employeeId || '').toLowerCase().includes(search) ||
        (e.position || '').toLowerCase().includes(search)
      );
    }
    
    return employees;
  };
  
  // ✅ BULK ACTIONS - Only Rest (Day/Night are automated)
  const handleSetSelectedToRest = () => {
    if (selectedEmployees.size === 0) {
      toast.error('No employees selected', {
        description: 'Please select at least one employee to set as Rest Day'
      });
      return;
    }
    
    const selectedIds = Array.from(selectedEmployees);
    
    setEmployeeShiftAssignments(prev => {
      const updated = { ...prev };
      selectedIds.forEach(id => {
        updated[id] = 'Rest';
      });
      return updated;
    });
    
    toast.success('Set to Rest Day', {
      description: `${selectedIds.length} selected employee(s) set to Rest Day for ${selectedDay}`
    });
    
    // Clear selection after applying
    setSelectedEmployees(new Set());
  };
  
  // ✅ SET SELECTED EMPLOYEES TO RESET (Revert to Automated Shift)
  const handleSetSelectedToReset = () => {
    const selectedIds = Array.from(selectedEmployees);
    
    if (selectedIds.length === 0) {
      toast.error('No employees selected');
      return;
    }
    
    // ✅ Get ORIGINAL automated shifts (based on week rotation, ignoring day off configs)
    const automatedShifts = calculateOriginalAutomatedShift(selectedDay);
    
    setEmployeeShiftAssignments(prev => {
      const updated = { ...prev };
      
      selectedIds.forEach(id => {
        const automatedShift = automatedShifts[id];
        if (automatedShift) {
          updated[id] = automatedShift;
        }
      });
      
      return updated;
    });
    
    toast.success('Reset to Automated Shift', {
      description: `${selectedIds.length} selected employee(s) reset to automated shift for ${selectedDay}`
    });
    
    // Clear selection after applying
    setSelectedEmployees(new Set());
  };
  
  // ✅ SELECT/DESELECT ALL FILTERED EMPLOYEES
  const handleSelectAll = () => {
    const filteredEmployees = getFilteredModalEmployees();
    const allIds = filteredEmployees.map(e => e.id);
    setSelectedEmployees(new Set(allIds));
  };
  
  const handleDeselectAll = () => {
    setSelectedEmployees(new Set());
  };
  
  // ✅ TOGGLE INDIVIDUAL EMPLOYEE SELECTION
  const toggleEmployeeSelection = (employeeId: string) => {
    setSelectedEmployees(prev => {
      const newSet = new Set(prev);
      if (newSet.has(employeeId)) {
        newSet.delete(employeeId);
      } else {
        newSet.add(employeeId);
      }
      return newSet;
    });
  };

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white mb-2">Employee Scheduling</h2>
          <p className="text-gray-400">View and manage automated employee schedule</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrintSchedule}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-blue-500/30"
          >
            <Printer className="w-5 h-5" />
            Print Template
          </button>
          <button
            onClick={handleDownloadSchedule}
            className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 rounded-lg transition-colors border border-purple-500/30"
          >
            <Download className="w-5 h-5" />
            Download
          </button>
        </div>
      </div>

      {/* Week Selection & Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white">Day Shift Coverage</h4>
            <Sun className="w-5 h-5 text-yellow-400" />
          </div>
          <p className="text-3xl text-yellow-400">{dayCoverage}</p>
          <p className="text-gray-400 text-sm mt-1">Employees assigned</p>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white">Night Shift Coverage</h4>
            <Moon className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-3xl text-blue-400">{nightCoverage}</p>
          <p className="text-gray-400 text-sm mt-1">Employees assigned</p>
        </div>
        
        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white">Total Team Members</h4>
            <User className="w-5 h-5 text-green-400" />
          </div>
          <p className="text-3xl text-green-400">{teamSchedule.length}</p>
          <p className="text-gray-400 text-sm mt-1">In your department</p>
        </div>
      </div>



      {/* Team Schedule Table */}
      <div className="dashboard-card overflow-x-auto">
        <div className="mb-4">
          {/* Row 1: Full-Width Week Navigation */}
          <div className="flex items-center justify-between mb-4 p-4 bg-gray-800/30 rounded-lg border border-gray-700">
            <button
              onClick={handlePreviousWeek}
              className="flex items-center gap-2 px-4 py-2.5 bg-gray-700/50 hover:bg-gray-600/50 text-white rounded-lg transition-colors cursor-pointer"
            >
              <Calendar className="w-5 h-5" />
              ← Previous Week
            </button>
            
            <div className="text-center flex-1 px-6">
              <p className="text-gray-400 text-sm mb-1">Selected Week</p>
              <h3 className="text-white text-xl font-semibold">{selectedWeek}</h3>
              <p className="text-purple-400 text-sm mt-2">
                Today: {getSystemDate().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
              </p>
            </div>
            
            <button
              onClick={handleNextWeek}
              className="flex items-center gap-2 px-4 py-2.5 bg-gray-700/50 hover:bg-gray-600/50 text-white rounded-lg transition-colors cursor-pointer"
            >
              Next Week →
              <Calendar className="w-5 h-5" />
            </button>
          </div>

          {/* Row 2: Dropdown Filters Grid + Configure Day Offs Button */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-800/30 rounded-lg border border-gray-700">
              {/* Department Filter */}
              <div>
                <label className="block text-gray-400 text-xs mb-2">Department</label>
                <select
                  value={departmentFilter}
                  onChange={(e) => {
                    setDepartmentFilter(e.target.value);
                    // Reset child filters when department changes
                    setPositionFilter('All');
                    setEmployeeFilter('All');
                  }}
                  className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors"
                >
                  {uniqueDepartments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
              
              {/* Position Filter */}
              <div>
                <label className="block text-gray-400 text-xs mb-2">Position</label>
                <select
                  value={positionFilter}
                  onChange={(e) => {
                    setPositionFilter(e.target.value);
                    // Reset child filters when position changes
                    setEmployeeFilter('All');
                  }}
                  className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors"
                >
                  {uniquePositions.map(pos => (
                    <option key={pos} value={pos}>{pos}</option>
                  ))}
                </select>
              </div>
              
              {/* Employee Filter */}
              <div>
                <label className="block text-gray-400 text-xs mb-2">Employee</label>
                <select
                  value={employeeFilter}
                  onChange={(e) => {
                    setEmployeeFilter(e.target.value);
                  }}
                  className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors"
                >
                  {uniqueEmployees.map(emp => (
                    <option key={emp} value={emp}>{emp}</option>
                  ))}
                </select>
              </div>
              
              {/* ✅ Configure Day Offs Button - 4th Column */}
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    // ✅ Initialize shift assignments from CURRENT SCHEDULE
                    const initialAssignments = initializeShiftAssignmentsFromSchedule('Monday');
                    const offEmployees = getEmployeesOffOnDay('Monday');
                    
                    setEmployeeShiftAssignments(initialAssignments);
                    setTempDayOffConfigs({});
                    setTempShiftConfigs({});
                    setSelectedEmployees(new Set()); // Clear selection
                    setShowDayOffConfig(true);
                    setSelectedDay('Monday');
                    setDayOffEmployees(offEmployees);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-5 py-2 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-lg transition-all cursor-pointer whitespace-nowrap text-sm"
                >
                  <Settings className="w-4 h-4" />
                  Configure Day Offs
                </button>
              </div>
              
              {/* ✅ DEPARTMENT STATISTICS BADGE - Now acts as clickable filter buttons */}
              <div className="md:col-span-4 flex justify-end">
                {departmentFilter !== 'All' && (() => {
                  const stats = getDepartmentShiftStats(departmentFilter);
                  return (
                    <div className="flex items-center gap-3 px-5 py-3 bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/30 rounded-lg">
                      {/* IT Department - Display Only (Non-clickable) */}
                      <div className="flex items-center gap-2 px-3">
                        <Building2 className="w-5 h-5 text-purple-400" />
                        <span className="text-white font-medium">{departmentFilter}</span>
                      </div>
                      
                      <div className="h-6 w-px bg-gray-600"></div>
                      
                      {/* Day Shift Button - Filter Day */}
                      <button
                        onClick={() => setShiftFilter('Day')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all cursor-pointer ${
                          shiftFilter === 'Day'
                            ? 'bg-yellow-500/30 border border-yellow-500/50'
                            : 'hover:bg-gray-700/30'
                        }`}
                      >
                        <Sun className="w-4 h-4 text-yellow-400" />
                        <span className="text-yellow-400 font-medium">{stats.day} Day</span>
                      </button>
                      
                      {/* Night Shift Button - Filter Night */}
                      <button
                        onClick={() => setShiftFilter('Night')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all cursor-pointer ${
                          shiftFilter === 'Night'
                            ? 'bg-blue-500/30 border border-blue-500/50'
                            : 'hover:bg-gray-700/30'
                        }`}
                      >
                        <Moon className="w-4 h-4 text-blue-400" />
                        <span className="text-blue-400 font-medium">{stats.night} Night</span>
                      </button>
                      
                      <div className="h-6 w-px bg-gray-600"></div>
                      
                      {/* Total Count Button - Filter All */}
                      <button
                        onClick={() => setShiftFilter('All')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all cursor-pointer ${
                          shiftFilter === 'All'
                            ? 'bg-green-500/30 border border-green-500/50'
                            : 'hover:bg-gray-700/30'
                        }`}
                      >
                        <UsersIcon className="w-4 h-4 text-green-400" />
                        <span className="text-green-400 font-medium">{stats.total} Total</span>
                      </button>
                    </div>
                  );
                })()}
              </div>
          </div>
        </div>
        
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="text-left py-3 px-4 text-gray-400 text-sm">Employee</th>
              <th className="text-center py-3 px-4 text-gray-400 text-sm">Mon</th>
              <th className="text-center py-3 px-4 text-gray-400 text-sm">Tue</th>
              <th className="text-center py-3 px-4 text-gray-400 text-sm">Wed</th>
              <th className="text-center py-3 px-4 text-gray-400 text-sm">Thu</th>
              <th className="text-center py-3 px-4 text-gray-400 text-sm">Fri</th>
              <th className="text-center py-3 px-4 text-gray-400 text-sm">Sat</th>
              <th className="text-center py-3 px-4 text-gray-400 text-sm">Sun</th>
            </tr>
          </thead>
          <tbody>
            {filteredSchedule.map((employee) => (
              <tr key={employee.employeeId} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-green-400" />
                    </div>
                    <div>
                      <p className="text-white text-sm text-[14px]">{employee.employeeName}</p>
                      <p className="text-gray-400 text-xs">{employee.employeeId}</p>
                    </div>
                  </div>
                </td>
                {renderDayCell(employee.employeeId, employee.monday, 0)}
                {renderDayCell(employee.employeeId, employee.tuesday, 1)}
                {renderDayCell(employee.employeeId, employee.wednesday, 2)}
                {renderDayCell(employee.employeeId, employee.thursday, 3)}
                {renderDayCell(employee.employeeId, employee.friday, 4)}
                {renderDayCell(employee.employeeId, employee.saturday, 5)}
                {renderDayCell(employee.employeeId, employee.sunday, 6)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Schedule Legend */}
      <div className="dashboard-card">
        <h4 className="text-white mb-3">Schedule Legend</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
            <Sun className="w-5 h-5 text-yellow-400" />
            <div>
              <p className="text-white text-sm">Day Shift</p>
              <p className="text-gray-400 text-xs">8:00 AM - 5:00 PM</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-blue-500/10 rounded-lg border border-blue-500/30">
            <Moon className="w-5 h-5 text-blue-400" />
            <div>
              <p className="text-white text-sm">Night Shift</p>
              <p className="text-gray-400 text-xs">10:00 PM - 7:00 AM</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg border border-gray-700">
            <span className="text-gray-500 text-xl">-</span>
            <div>
              <p className="text-white text-sm">Rest Day</p>
              <p className="text-gray-400 text-xs">No scheduled work</p>
            </div>
          </div>
        </div>
      </div>

      {/* Scheduling Info */}
      

      {/* Employee Assignment Modal */}
      {showAssignmentModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="dashboard-card max-w-4xl w-full max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-white text-xl">Assign Employee Shifts</h3>
                <p className="text-gray-400 text-sm mt-1">Auto-assign or manually toggle between Day and Night shift</p>
              </div>
              <div className="flex gap-2 text-xs">
                <div className="flex items-center gap-2 px-3 py-1 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <Sun className="w-4 h-4 text-yellow-400" />
                  <span className="text-yellow-400">Day</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <Moon className="w-4 h-4 text-blue-400" />
                  <span className="text-blue-400">Night</span>
                </div>
              </div>
            </div>

            {/* Auto-Assign Button */}
            <div className="mb-6">
              <button
                onClick={handleAutoAssignByDepartment}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-green-500/20 to-blue-500/20 hover:from-green-500/30 hover:to-blue-500/30 border border-green-500/50 hover:border-green-500/70 text-white rounded-lg transition-all"
              >
                <Zap className="w-5 h-5 text-green-400" />
                <span className="font-medium">Auto-Assign by Department</span>
                <span className="text-gray-400 text-sm">(50% Day / 50% Night per department)</span>
              </button>
            </div>

            {/* Department Statistics */}
            {Object.keys(employeeAssignments).length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
                {Object.entries(getShiftStats()).map(([dept, stats]) => (
                  <div key={dept} className="bg-gray-800/50 border border-gray-700 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Building2 className="w-4 h-4 text-purple-400" />
                      <p className="text-white text-sm font-medium">{dept}</p>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1">
                        <Sun className="w-3 h-3 text-yellow-400" />
                        <span className="text-yellow-400">{stats.day} Day</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Moon className="w-3 h-3 text-blue-400" />
                        <span className="text-blue-400">{stats.night} Night</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <UsersIcon className="w-3 h-3 text-gray-400" />
                        <span className="text-gray-400">{stats.total} Total</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 mb-6">
              {Object.entries(employeeAssignments).map(([employeeId, shift]) => {
                const employee = getAllUsers().find(u => u.id === employeeId);
                if (!employee) return null;
                
                // ✅ CHECK IF THIS IS THE SUPERVISOR
                const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                const isSupervisor = employee.id === currentUser.id;
                
                return (
                  <button
                    key={employeeId}
                    onClick={() => toggleEmployeeWeekShift(employeeId)}
                    className={`w-full flex items-center justify-between p-4 rounded-lg border transition-all group ${
                      isSupervisor 
                        ? 'bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/50' 
                        : 'bg-gray-800/30 hover:bg-gray-700/30 border-gray-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        isSupervisor ? 'bg-purple-500/20' : 'bg-green-500/20'
                      }`}>
                        <User className={`w-5 h-5 ${isSupervisor ? 'text-purple-400' : 'text-green-400'}`} />
                      </div>
                      <div className="text-left">
                        <div className="flex items-center gap-2">
                          <p className="text-white">{employee.fullName}</p>
                          {isSupervisor && (
                            <span className="px-2 py-0.5 bg-purple-500/20 border border-purple-500/50 text-purple-400 text-xs rounded">
                              YOU - Supervisor
                            </span>
                          )}
                        </div>
                        <p className="text-gray-400 text-sm">
                          {employee.employeeId} • {employee.position} • {employee.department}
                        </p>
                      </div>
                    </div>

                    <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${
                      shift === 'Day' 
                        ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400' 
                        : 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                    }`}>
                      {shift === 'Day' ? (
                        <>
                          <Sun className="w-5 h-5" />
                          <span className="font-medium">Day Shift</span>
                          <span className="text-xs opacity-75">(08:00-17:00)</span>
                        </>
                      ) : (
                        <>
                          <Moon className="w-5 h-5" />
                          <span className="font-medium">Night Shift</span>
                          <span className="text-xs opacity-75">(22:00-07:00)</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <p className="text-purple-400 text-sm mb-2">
                    <strong>Shift Schedule:</strong> This schedule will apply to Monday-Saturday (6 days). Sunday is always a rest day.
                  </p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Sun className="w-4 h-4 text-yellow-400" />
                      <span className="text-yellow-400">Day Shift: 08:00 - 17:00</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Moon className="w-4 h-4 text-blue-400" />
                      <span className="text-blue-400">Night Shift: 22:00 - 07:00</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowAssignmentModal(false)}
                className="flex-1 px-6 py-3 bg-gray-700/50 hover:bg-gray-600/50 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAssignments}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-lg transition-all"
              >
                <CheckCircle className="w-5 h-5" />
                Confirm & Generate Schedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Day Off Configuration Modal */}
      {showDayOffConfig && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-6"
          onClick={handleCloseDayOffModal}
        >
          <div 
            className="dashboard-card max-w-6xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-white text-2xl font-semibold">Configure Day Offs</h3>
                <p className="text-gray-400 mt-2">Select a day and assign rest days to employees. Shifts are automatically managed.</p>
              </div>
              <div className="flex items-center gap-3">
                {/* ✅ AUTO-ASSIGN BUTTON */}
                <button
                  type="button"
                  onClick={handleAutoAssignDayOffs}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border font-medium transition-all cursor-pointer bg-gradient-to-r from-purple-500/20 to-blue-500/20 hover:from-purple-500/30 hover:to-blue-500/30 border-purple-500/50 text-purple-400"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Auto-Assign Day Offs</span>
                </button>
                
                {/* ✅ RESET SHIFT BASE BUTTON */}
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('⚠️ Reset Base Shifts?\n\nThis will rebalance ALL departments to 50/50 Day/Night distribution.\n\n✅ Safe to use - only affects base shift assignments\n✅ Changes will be saved permanently\n\nContinue?')) {
                      // Import and execute reset
                      import('../../utils/resetBaseShifts').then(({ resetBaseShiftsEvenDistribution }) => {
                        resetBaseShiftsEvenDistribution();
                        toast.success('✅ Base Shifts Reset & Saved! Changes are now permanent.', {
                          duration: 5000,
                        });
                      });
                    }
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border font-medium transition-all cursor-pointer bg-gradient-to-r from-orange-500/20 to-orange-600/20 hover:from-orange-500/30 hover:to-orange-600/30 border-orange-500/50 text-orange-400"
                  title="Reset base shift assignments to 50/50 Day/Night distribution per department"
                >
                  <Zap className="w-4 h-4" />
                  <span>Reset Shift Base</span>
                </button>
                
                <button
                  type="button"
                  onClick={handleCloseDayOffModal}
                  className="text-gray-400 hover:text-white transition-colors cursor-pointer text-xl"
                >
                  ✖ Close
                </button>
              </div>
            </div>

            {/* Day Selector - Enhanced Visibility */}
            <div className="mb-6 p-5 bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/30 rounded-lg">
              <div className="flex items-center gap-4">
                <label className="text-white font-semibold text-lg min-w-[120px]">Select Day:</label>
                <select
                  value={selectedDay}
                  onChange={(e) => handleDayChange(e.target.value)}
                  className="flex-1 px-5 py-3 rounded-lg border-2 border-purple-500/50 bg-gray-800 text-white font-medium cursor-pointer focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30 text-base hover:bg-gray-700 transition-all"
                >
                  {daysOfWeek.map(day => (
                    <option key={day} value={day} className="bg-gray-800 text-white">{day}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* ✅ WEEK SUMMARY: Show day off distribution across the week */}
            {Object.keys(tempShiftConfigs).length > 0 && (
              <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <div className="flex items-center gap-2 mb-3">
                  <Calendar className="w-4 h-4 text-blue-400" />
                  <h4 className="text-white text-sm font-semibold">Week Distribution Summary</h4>
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {daysOfWeek.map(day => {
                    const dayConfig = tempShiftConfigs[day];
                    const offCount = dayConfig ? Object.values(dayConfig).filter(shift => shift === 'Rest').length : 0;
                    const isCurrentDay = day === selectedDay;
                    return (
                      <div 
                        key={day}
                        className={`p-2 rounded-lg border text-center transition-all ${
                          isCurrentDay 
                            ? 'bg-purple-500/20 border-purple-500/50' 
                            : offCount > 0 
                              ? 'bg-green-500/10 border-green-500/30' 
                              : 'bg-gray-800/30 border-gray-700'
                        }`}
                      >
                        <div className={`text-xs font-semibold ${
                          isCurrentDay ? 'text-purple-400' : offCount > 0 ? 'text-green-400' : 'text-gray-500'
                        }`}>
                          {day.substring(0, 3)}
                        </div>
                        <div className={`text-lg font-bold mt-1 ${
                          isCurrentDay ? 'text-purple-300' : offCount > 0 ? 'text-green-300' : 'text-gray-600'
                        }`}>
                          {offCount}
                        </div>
                        <div className="text-xs text-gray-500">off</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ✅ COMPACT: Filters Section */}
            <div className="mb-6 p-4 bg-gray-800/30 rounded-lg border border-gray-700">
              <div className="flex items-center gap-2 mb-3">
                <Filter className="w-4 h-4 text-purple-400" />
                <h4 className="text-white text-sm font-semibold">Filter Employees</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
                {/* Search Filter */}
                <div className="md:col-span-4">
                  <label className="block text-gray-400 text-xs mb-1">Search by Name or ID</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={modalSearchFilter}
                      onChange={(e) => setModalSearchFilter(e.target.value)}
                      placeholder="Search employee..."
                      autoComplete="off"
                      className="w-full pl-10 pr-3 py-2 bg-gray-900 border border-gray-700 text-white rounded-lg text-sm focus:outline-none focus:border-purple-500 transition-colors"
                    />
                  </div>
                </div>
                
                {/* ✅ Department Filter - Two-way sync with main page */}
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Department</label>
                  <select
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors"
                  >
                    {Array.from(new Set(getDepartmentEmployees().map(e => e.department).filter(Boolean))).map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
                
                {/* Position Filter */}
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Position</label>
                  <select
                    value={modalPositionFilter}
                    onChange={(e) => setModalPositionFilter(e.target.value)}
                    className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors"
                  >
                    <option value="All">All Positions</option>
                    {Array.from(new Set(getDepartmentEmployees().map(e => e.department === departmentFilter ? e : null).filter(Boolean).map(e => e!.position).filter(Boolean))).map(pos => (
                      <option key={pos} value={pos}>{pos}</option>
                    ))}
                  </select>
                </div>
                
                {/* Role Filter */}
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Role</label>
                  <select
                    value={modalRoleFilter}
                    onChange={(e) => setModalRoleFilter(e.target.value)}
                    className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors"
                  >
                    <option value="All">All Roles</option>
                    {Array.from(new Set(getDepartmentEmployees().map(e => e.department === departmentFilter ? e : null).filter(Boolean).map(e => e!.role).filter(Boolean))).map(role => (
                      <option key={role} value={role}>{role.charAt(0).toUpperCase() + role.slice(1)}</option>
                    ))}
                  </select>
                </div>
                
                {/* Reset Filters */}
                <div className="flex items-end">
                  <button
                    onClick={() => {
                      setModalPositionFilter('All');
                      setModalRoleFilter('All');
                      setModalSearchFilter('');
                    }}
                    className="w-full px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition-colors"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
              
              {/* ✅ SELECTION & BULK ACTION */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-gray-700">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSelectAll}
                    className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 text-blue-400 rounded text-xs transition-colors"
                  >
                    Select All
                  </button>
                  <button
                    onClick={handleDeselectAll}
                    className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded text-xs transition-colors"
                  >
                    Deselect All
                  </button>
                  {selectedEmployees.size > 0 && (
                    <span className="text-purple-400 text-sm font-medium">
                      {selectedEmployees.size} selected
                    </span>
                  )}
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSetSelectedToRest}
                    disabled={selectedEmployees.size === 0}
                    className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 rounded-lg text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Moon className="w-4 h-4" />
                    Set Selected to Rest ({selectedEmployees.size})
                  </button>
                  
                  <button
                    onClick={handleSetSelectedToReset}
                    disabled={selectedEmployees.size === 0}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/50 text-purple-400 rounded-lg text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Zap className="w-4 h-4" />
                    Set Selected to Reset ({selectedEmployees.size})
                  </button>
                </div>
              </div>
            </div>

            {/* Employee List Count */}
            <div className="flex items-center justify-between mb-6">
              <p className="text-gray-400">
                Showing {getFilteredModalEmployees().length} of {getDepartmentEmployees().length} employees
              </p>
              <div className="flex items-center gap-3 text-sm">
                {(() => {
                  const filteredEmployees = getFilteredModalEmployees();
                  const dayCount = filteredEmployees.filter(e => (employeeShiftAssignments[e.id] || 'Day') === 'Day').length;
                  const nightCount = filteredEmployees.filter(e => employeeShiftAssignments[e.id] === 'Night').length;
                  const restCount = filteredEmployees.filter(e => employeeShiftAssignments[e.id] === 'Rest').length;
                  const workingCount = dayCount + nightCount;
                  
                  return (
                    <>
                      <span className="px-3 py-1.5 bg-green-500/20 border border-green-500/50 text-green-400 rounded font-medium">
                        {dayCount} Day Shift
                      </span>
                      <span className="px-3 py-1.5 bg-blue-500/20 border border-blue-500/50 text-blue-400 rounded font-medium">
                        {nightCount} Night Shift
                      </span>
                      <span className="px-3 py-1.5 bg-red-500/20 border border-red-500/50 text-red-400 rounded font-medium">
                        {restCount} Rest Day
                      </span>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Employee List - Click anywhere to select */}
            <div className="space-y-3 mb-8 max-h-[500px] overflow-y-auto">
              {getFilteredModalEmployees().map(emp => {
                const currentShift = employeeShiftAssignments[emp.id] || 'Day';
                const isRest = currentShift === 'Rest';
                const isSelected = selectedEmployees.has(emp.id);
                
                // ✅ GET ORIGINAL AUTOMATED SHIFT (based on week rotation, ignoring day off configs)
                const automatedShifts = calculateOriginalAutomatedShift(selectedDay);
                const originalShift = automatedShifts[emp.id] || 'Day';
                
                return (
                  <div
                    key={emp.id}
                    onClick={() => toggleEmployeeSelection(emp.id)}
                    className={`w-full flex items-center gap-4 p-4 rounded-lg border transition-all cursor-pointer hover:shadow-lg ${
                      isSelected ? 'bg-purple-500/10 border-purple-500/50 shadow-purple-500/20' :
                      isRest ? 'bg-red-500/10 border-red-500/50 hover:bg-red-500/15' : 'bg-gray-800/50 border-gray-700 hover:bg-gray-800/70'
                    }`}
                  >
                    {/* ✅ CHECKBOX FOR SELECTION - Visual indicator */}
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}} // Handled by parent div onClick
                      className="w-5 h-5 rounded border-gray-600 bg-gray-800 text-purple-500 focus:ring-2 focus:ring-purple-500 focus:ring-offset-0 cursor-pointer pointer-events-none"
                    />
                    
                    <div className="flex items-center gap-4 flex-1">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        emp.role === 'supervisor' ? 'bg-purple-500/20' :
                        emp.role === 'hr' ? 'bg-blue-500/20' :
                        emp.role === 'admin' ? 'bg-red-500/20' :
                        emp.role === 'accounting' ? 'bg-yellow-500/20' :
                        'bg-green-500/20'
                      }`}>
                        <User className={`w-5 h-5 ${
                          emp.role === 'supervisor' ? 'text-purple-400' :
                          emp.role === 'hr' ? 'text-blue-400' :
                          emp.role === 'admin' ? 'text-red-400' :
                          emp.role === 'accounting' ? 'text-yellow-400' :
                          'text-green-400'
                        }`} />
                      </div>
                      <div className="text-left flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-white font-medium">{emp.fullName}</p>
                          {emp.role !== 'employee' && (
                            <span className={`px-2 py-0.5 border text-xs rounded uppercase font-semibold ${
                              emp.role === 'supervisor' ? 'bg-purple-500/20 border-purple-500/50 text-purple-400' :
                              emp.role === 'hr' ? 'bg-blue-500/20 border-blue-500/50 text-blue-400' :
                              emp.role === 'admin' ? 'bg-red-500/20 border-red-500/50 text-red-400' :
                              emp.role === 'accounting' ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400' :
                              'bg-gray-500/20 border-gray-500/50 text-gray-400'
                            }`}>
                              {emp.role}
                            </span>
                          )}
                        </div>
                        <p className="text-gray-400 text-sm">{emp.employeeId} • {emp.position} • {emp.department}</p>
                      </div>
                    </div>

                    {/* ✅ TWO BUTTONS: Rest Day & Reset to Shift */}
                    <div className="flex items-center gap-2">
                      {isRest ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleEmployeeShift(emp.id);
                          }}
                          className="flex items-center gap-2 px-4 py-2 rounded-lg border font-medium transition-all cursor-pointer bg-purple-500/20 hover:bg-purple-500/30 border-purple-500/50 text-purple-400"
                        >
                          <Zap className="w-4 h-4" />
                          <span>Reset to Shift</span>
                        </button>
                      ) : (
                        <>
                          {/* Display ORIGINAL Automated Shift (based on week rotation) */}
                          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border font-medium ${
                            originalShift === 'Night'
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : originalShift === 'Rest'
                              ? 'bg-orange-500/20 border-orange-500/50 text-orange-400'
                              : 'bg-green-500/20 border-green-500/50 text-green-400'
                          }`}>
                            {originalShift === 'Night' ? (
                              <>
                                <Moon className="w-4 h-4" />
                                <span>Night Shift</span>
                              </>
                            ) : originalShift === 'Rest' ? (
                              <>
                                <AlertCircle className="w-4 h-4" />
                                <span>On Leave</span>
                              </>
                            ) : (
                              <>
                                <Sun className="w-4 h-4" />
                                <span>Day Shift</span>
                              </>
                            )}
                          </div>
                          {/* Rest Day Button - Disabled if employee is on leave */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleEmployeeShift(emp.id);
                            }}
                            disabled={originalShift === 'Rest'}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg border font-medium transition-all cursor-pointer bg-red-500/20 hover:bg-red-500/30 border-red-500/50 text-red-400 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Moon className="w-4 h-4" />
                            <span>Rest Day</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
              
              {getFilteredModalEmployees().length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-400">No employees found matching your filters</p>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCloseDayOffModal}
                className="flex-1 px-6 py-3 bg-gray-700/50 hover:bg-gray-600/50 text-white rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveDayOffConfig}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-lg transition-all cursor-pointer"
              >
                <CheckCircle className="w-5 h-5" />
                Save Configuration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeamSchedulingPage;