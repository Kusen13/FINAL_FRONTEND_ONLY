// Attendance & Schedule Storage
export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  timeIn: string | null;
  timeOut: string | null;
  hoursWorked: number;
  status: 'present' | 'absent' | 'late' | 'halfday' | 'leave' | 'overtime' | 'incomplete';
  overtimeHours: number;
  shift: string;
  scheduledStart?: string; // ✅ NEW: Scheduled start time (e.g., "22:00")
  scheduledEnd?: string;   // ✅ NEW: Scheduled end time (e.g., "06:00")
  issues?: string[];
  shiftType?: 'day' | 'night'; // ✅ NEW: Track which shift type (for double shifts on same day)
  scheduleId?: string; // ✅ NEW: Link to specific schedule entry (for multiple shifts per day)
  isAdditionalShift?: boolean; // ✅ NEW: Flag to indicate this is an additional shift (to avoid double deductions)
}

export interface ScheduleEntry {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  shift: string;
  startTime: string;
  endTime: string;
  status: 'scheduled' | 'completed' | 'absent' | 'modified';
  shiftType?: 'day' | 'night'; // ✅ NEW: Track shift type for double shift support
  isAdditionalShift?: boolean; // ✅ NEW: Flag to indicate this is an extra shift (for double duty)
}

// ==================== ATTENDANCE ====================

// ✅ AUTO-CLEANUP DUPLICATES
const removeDuplicateAttendance = () => {
  const stored = localStorage.getItem('attendance');
  if (!stored) return;
  
  const allAttendance = JSON.parse(stored);
  const seenIds = new Set<string>();
  const unique: AttendanceRecord[] = [];
  
  allAttendance.forEach((record: AttendanceRecord) => {
    if (!seenIds.has(record.id)) {
      seenIds.add(record.id);
      unique.push(record);
    }
  });
  
  if (unique.length < allAttendance.length) {
    console.log(`🧹 Removed ${allAttendance.length - unique.length} duplicate attendance records`);
    localStorage.setItem('attendance', JSON.stringify(unique));
  }
};

export const getAllAttendance = (): AttendanceRecord[] => {
  removeDuplicateAttendance(); // Auto-cleanup on every read
  const stored = localStorage.getItem('attendance');
  return stored ? JSON.parse(stored) : [];
};

// ✅ FIX SCHEDULED TIMES IN EXISTING RECORDS
// Correct Schedule:
// - Night Shift: 22:00 (10:00 PM) - 06:00 (6:00 AM)
// - Day Shift: 06:00 (6:00 AM) - 16:00 (4:00 PM)
export const fixScheduledTimesInAttendance = (): { fixed: number; total: number } => {
  const attendance = getAllAttendance();
  let fixedCount = 0;
  
  console.log('🔧 === FIXING SCHEDULED TIMES IN ATTENDANCE RECORDS ===');
  console.log('📋 Correct Schedule:');
  console.log('   Night Shift: 22:00 - 06:00');
  console.log('   Day Shift: 06:00 - 16:00');
  console.log('');
  
  const updated = attendance.map(record => {
    let needsUpdate = false;
    const updates: Partial<AttendanceRecord> = {};
    
    // ✅ FIX NIGHT SHIFT: 22:00 - 06:00
    if (record.shift?.toLowerCase().includes('night')) {
      // Fix scheduledEnd if it's wrong (07:00 instead of 06:00)
      if (record.scheduledEnd === '07:00' || record.scheduledEnd === '07:00:00') {
        updates.scheduledEnd = '06:00';
        needsUpdate = true;
        console.log(`  📝 Fixed Night Shift scheduledEnd: ${record.date} (${record.employeeId})`);
        console.log(`     Before: ${record.scheduledEnd} → After: 06:00`);
      }
      
      // Fix scheduledStart if it's missing or wrong
      if (!record.scheduledStart || record.scheduledStart === '' || 
          (record.scheduledStart !== '22:00' && record.scheduledStart !== '22:00:00')) {
        updates.scheduledStart = '22:00';
        needsUpdate = true;
      }
      
      // If scheduledEnd is completely missing for Night Shift, add it
      if (!record.scheduledEnd || record.scheduledEnd === '') {
        updates.scheduledEnd = '06:00';
        needsUpdate = true;
      }
    }
    
    // ✅ FIX DAY SHIFT: 06:00 - 16:00
    if (record.shift?.toLowerCase().includes('day')) {
      // Fix scheduledStart if it's missing or wrong
      if (!record.scheduledStart || record.scheduledStart === '' || 
          (record.scheduledStart !== '06:00' && record.scheduledStart !== '06:00:00')) {
        updates.scheduledStart = '06:00';
        needsUpdate = true;
      }
      
      // Fix scheduledEnd if it's missing or wrong
      if (!record.scheduledEnd || record.scheduledEnd === '' || 
          (record.scheduledEnd !== '16:00' && record.scheduledEnd !== '16:00:00')) {
        updates.scheduledEnd = '16:00';
        needsUpdate = true;
      }
    }
    
    if (needsUpdate) {
      fixedCount++;
      return { ...record, ...updates };
    }
    
    return record;
  });
  
  // Save updated records
  if (fixedCount > 0) {
    localStorage.setItem('attendance', JSON.stringify(updated));
    console.log(`✅ Fixed ${fixedCount} out of ${attendance.length} attendance records`);
  } else {
    console.log(`✅ No records needed fixing (${attendance.length} total records)`);
  }
  
  console.log('🔧 === SCHEDULED TIMES FIX COMPLETED ===');
  
  return { fixed: fixedCount, total: attendance.length };
};

export const getAttendanceByEmployee = (employeeId: string): AttendanceRecord[] => {
  return getAllAttendance().filter(a => a.employeeId === employeeId);
};

export const getAttendanceByDate = (date: string): AttendanceRecord[] => {
  return getAllAttendance().filter(a => a.date === date);
};

export const getAttendanceByDateRange = (startDate: string, endDate: string): AttendanceRecord[] => {
  const all = getAllAttendance();
  return all.filter(a => a.date >= startDate && a.date <= endDate);
};

export const addAttendance = (record: Omit<AttendanceRecord, 'id'>): AttendanceRecord => {
  const attendance = getAllAttendance();
  const newRecord = {
    ...record,
    id: `ATT${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  };
  attendance.push(newRecord);
  localStorage.setItem('attendance', JSON.stringify(attendance));
  return newRecord;
};

export const updateAttendance = (id: string, updates: Partial<AttendanceRecord>): boolean => {
  const attendance = getAllAttendance();
  const index = attendance.findIndex(a => a.id === id);
  if (index !== -1) {
    attendance[index] = { ...attendance[index], ...updates };
    localStorage.setItem('attendance', JSON.stringify(attendance));
    return true;
  }
  return false;
};

// ==================== SCHEDULES ====================

export const getAllSchedules = (): ScheduleEntry[] => {
  const stored = localStorage.getItem('schedules');
  return stored ? JSON.parse(stored) : [];
};

export const getScheduleByEmployee = (employeeId: string): ScheduleEntry[] => {
  return getAllSchedules().filter(s => s.employeeId === employeeId);
};

export const getScheduleByDate = (date: string): ScheduleEntry[] => {
  return getAllSchedules().filter(s => s.date === date);
};

// ✅ NEW: Get all schedules for a specific employee on a specific date (supports multiple shifts per day)
export const getSchedulesByEmployeeAndDate = (employeeId: string, date: string): ScheduleEntry[] => {
  return getAllSchedules().filter(s => s.employeeId === employeeId && s.date === date);
};

export const getScheduleByDateRange = (startDate: string, endDate: string): ScheduleEntry[] => {
  const all = getAllSchedules();
  return all.filter(s => s.date >= startDate && s.date <= endDate);
};

export const addSchedule = (schedule: Omit<ScheduleEntry, 'id'>): ScheduleEntry => {
  const schedules = getAllSchedules();
  
  // ✅ UPDATED: Allow multiple schedules per day (for double shifts)
  // Only check for duplicate if it's the SAME shift type
  const existingIndex = schedules.findIndex(
    s => s.employeeId === schedule.employeeId && 
         s.date === schedule.date &&
         s.shiftType === schedule.shiftType // ✅ Match shift type too
  );
  
  if (existingIndex !== -1 && !schedule.isAdditionalShift) {
    // Update existing schedule of same type (unless explicitly marked as additional)
    schedules[existingIndex] = {
      ...schedules[existingIndex],
      ...schedule,
    };
    localStorage.setItem('schedules', JSON.stringify(schedules));
    return schedules[existingIndex];
  }
  
  // ✅ Create new schedule (supports multiple shifts per day)
  const newSchedule = {
    ...schedule,
    id: `SCH${Date.now()}${Math.random()}`,
  };
  schedules.push(newSchedule);
  localStorage.setItem('schedules', JSON.stringify(schedules));
  return newSchedule;
};

export const updateSchedule = (id: string, updates: Partial<ScheduleEntry>): boolean => {
  const schedules = getAllSchedules();
  const index = schedules.findIndex(s => s.id === id);
  if (index !== -1) {
    schedules[index] = { ...schedules[index], ...updates };
    localStorage.setItem('schedules', JSON.stringify(schedules));
    return true;
  }
  return false;
};

export const deleteSchedule = (id: string): boolean => {
  const schedules = getAllSchedules();
  const filtered = schedules.filter(s => s.id !== id);
  localStorage.setItem('schedules', JSON.stringify(filtered));
  return true;
};

// ✅ Delete schedules for a specific date range
export const deleteSchedulesByDateRange = (startDate: string, endDate: string): boolean => {
  const schedules = getAllSchedules();
  const filtered = schedules.filter(s => s.date < startDate || s.date > endDate);
  localStorage.setItem('schedules', JSON.stringify(filtered));
  return true;
};

// ✅ Clear ALL schedules from the database (reset to empty)
export const clearAllSchedules = (): boolean => {
  localStorage.setItem('schedules', JSON.stringify([]));
  console.log('🗑️ All schedules cleared from database');
  return true;
};

// ==================== AUTO-GENERATE ABSENT RECORDS ====================

/**
 * ✅ AUTO-GENERATE ABSENT RECORDS
 * Creates absent records for dates between first work day and current date
 */
export const autoGenerateAbsentRecords = (
  employeeId: string,
  employeeName: string,
  currentDate: string,
  getEmployeeDayOffs: (empId: string) => string[]
): number => {
  console.log('🔄 AUTO-GENERATING ABSENT RECORDS');
  console.log('   Employee:', employeeId, employeeName);
  console.log('   Current Date:', currentDate);
  
  const allAttendance = getAttendanceByEmployee(employeeId);
  const currentDateObj = new Date(currentDate);
  const dayOffs = getEmployeeDayOffs(employeeId);
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  
  // ✅ FIXED LOGIC: Only generate if there's at least one work day (anchor point)
  const workDays = allAttendance.filter(a => a.timeIn).sort((a, b) => a.date.localeCompare(b.date));
  
  if (workDays.length === 0) {
    // No work days yet - DO NOT auto-generate anything
    console.log('   ⏭️ No work days found - skipping auto-generation');
    return 0;
  }
  
  // Start from first work day
  const startDate = new Date(workDays[0].date);
  console.log('   Start Date:', startDate.toISOString().split('T')[0]);
  
  let generatedCount = 0;
  const checkDate = new Date(startDate);
  checkDate.setDate(checkDate.getDate() + 1);
  
  // ✅ EXCLUDE current date - only generate for dates BEFORE current date
  while (checkDate < currentDateObj) {
    const dateStr = checkDate.toISOString().split('T')[0];
    const dayName = dayNames[checkDate.getDay()];
    const existingRecord = allAttendance.find(a => a.date === dateStr);
    
    if (!existingRecord && !dayOffs.includes(dayName)) {
      addAttendance({
        employeeId,
        employeeName,
        date: dateStr,
        timeIn: null,
        timeOut: null,
        hoursWorked: 0,
        status: 'absent',
        overtimeHours: 0,
        shift: '-',
        scheduledStart: undefined,
        scheduledEnd: undefined,
      });
      generatedCount++;
    }
    
    checkDate.setDate(checkDate.getDate() + 1);
  }
  
  console.log(`✅ Generated ${generatedCount} absent records`);
  return generatedCount;
};

// ==================== WORKING DAYS CALCULATION ====================

/**
 * ✅ GET EMPLOYEE'S ACTUAL WORKING DAYS IN A MONTH
 * Counts scheduled work days (excludes day-offs) from employee's schedule
 */
export const getEmployeeWorkingDaysInMonth = (
  employeeId: string,
  month: number,
  year: number
): number => {
  const monthStr = String(month).padStart(2, '0');
  const yearStr = String(year);
  
  // STRATEGY 1: Try to get from SCHEDULES first
  const schedules = getScheduleByEmployee(employeeId);
  const monthlySchedules = schedules.filter(s => {
    const scheduleDate = s.date;
    return scheduleDate.startsWith(`${yearStr}-${monthStr}`);
  });
  
  const scheduledWorkingDays = monthlySchedules.filter(s => 
    s.shift !== 'Off' && 
    s.shift !== 'REST' && 
    s.status !== 'absent'
  ).length;
  
  if (scheduledWorkingDays > 0) {
    console.log(`\n📅 WORKING DAYS (from schedule):`);
    console.log(`   Employee ID: ${employeeId}`);
    console.log(`   Period: ${yearStr}-${monthStr}`);
    console.log(`   Scheduled Days: ${scheduledWorkingDays}`);
    return scheduledWorkingDays;
  }
  
  // STRATEGY 2: Count from ATTENDANCE records (actual work days)
  const attendance = getAttendanceByEmployee(employeeId);
  const monthlyAttendance = attendance.filter(a => {
    return a.date.startsWith(`${yearStr}-${monthStr}`);
  });
  
  // Count days where employee was present or on leave (not absent/no-show)
  const attendedDays = monthlyAttendance.filter(a => 
    a.status === 'present' || 
    a.status === 'late' || 
    a.status === 'overtime' ||
    a.status === 'leave' ||
    a.status === 'halfday'
  ).length;
  
  if (attendedDays > 0) {
    console.log(`\n📅 WORKING DAYS (from attendance):`);
    console.log(`   Employee ID: ${employeeId}`);
    console.log(`   Period: ${yearStr}-${monthStr}`);
    console.log(`   Attended Days: ${attendedDays}`);
    return attendedDays;
  }
  
  // STRATEGY 3: Calculate business days in month (exclude weekends)
  const daysInMonth = new Date(year, month, 0).getDate();
  let businessDays = 0;
  
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay();
    // Count Mon-Sat (0=Sunday, 6=Saturday)
    if (dayOfWeek !== 0) { // Exclude Sundays only
      businessDays++;
    }
  }
  
  console.log(`\n📅 WORKING DAYS (calculated business days):`);
  console.log(`   Employee ID: ${employeeId}`);
  console.log(`   Period: ${yearStr}-${monthStr}`);
  console.log(`   Business Days (Mon-Sat): ${businessDays}`);
  
  // Return business days or fallback to 26
  return businessDays > 0 ? businessDays : 26;
};

// ==================== INITIALIZE SAMPLE DATA ====================

export const initializeAttendanceData = () => {
  // No sample data initialization - attendance records are created only through actual clock-in/out
  // Schedules are created by supervisors/HR through the scheduling system
  // This ensures only actual data is displayed in the system
};