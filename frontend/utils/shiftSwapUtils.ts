/**
 * ✅ SHIFT SWAP UTILITIES
 * Manages the First Come First Serve (FCFS) shift swap slot system
 * 
 * FLOW:
 * 1. When leave is approved → Generate shift swap slots (opposite shift employees can take them)
 * 2. Eligible employees see green borders on their schedule
 * 3. First employee to click "Get Shift" takes the slot
 * 4. Slot status changes from "available" → "taken"
 * 5. Schedule is updated in database
 */

import { getScheduleByEmployee, updateSchedule, getAllSchedules, addSchedule, getAttendanceByEmployee } from './attendanceStorage';
import { getAllUsers } from './userStorage';
import { calculateExpectedShift } from './scheduleRotationUtils';

const SHIFT_SWAP_STORAGE_KEY = 'payroll_shift_swap_slots';

export interface ShiftSwapSlot {
  id: string;
  date: string; // YYYY-MM-DD
  originalEmployeeId: string;
  originalEmployeeName: string;
  originalShift: 'Day' | 'Night';
  originalStartTime: string;
  originalEndTime: string;
  department: string;
  status: 'available' | 'taken';
  requestingEmployeeId?: string;
  requestingEmployeeName?: string;
  takenAt?: string; // ISO timestamp
  createdAt: string; // ISO timestamp
}

// ✅ GET ALL SHIFT SWAP SLOTS
export function getAllShiftSwapSlots(): ShiftSwapSlot[] {
  const stored = localStorage.getItem(SHIFT_SWAP_STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

// ✅ SAVE SHIFT SWAP SLOTS
function saveShiftSwapSlots(slots: ShiftSwapSlot[]): void {
  localStorage.setItem(SHIFT_SWAP_STORAGE_KEY, JSON.stringify(slots));
}

// ✅ CREATE SHIFT SWAP SLOT (called when leave is approved)
export function createShiftSwapSlot(
  date: string,
  originalEmployeeId: string,
  originalEmployeeName: string,
  originalShift: 'Day' | 'Night',
  originalStartTime: string,
  originalEndTime: string,
  department: string
): ShiftSwapSlot {
  const slots = getAllShiftSwapSlots();
  
  // Check if slot already exists for this employee on this date
  const existingSlot = slots.find(
    s => s.originalEmployeeId === originalEmployeeId && s.date === date
  );
  
  if (existingSlot) {
    console.log('⚠️ Slot already exists:', existingSlot.id);
    return existingSlot;
  }
  
  const newSlot: ShiftSwapSlot = {
    id: `SLOT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    date,
    originalEmployeeId,
    originalEmployeeName,
    originalShift,
    originalStartTime,
    originalEndTime,
    department,
    status: 'available',
    createdAt: new Date().toISOString()
  };
  
  slots.push(newSlot);
  saveShiftSwapSlots(slots);
  
  console.log('✅ Created shift swap slot:', newSlot.id, date, originalShift);
  return newSlot;
}

// ✅ GET ELIGIBLE SLOTS FOR AN EMPLOYEE
// Returns the first available slot for a given date that the employee can take
export function getEligibleSlotsForEmployee(employeeId: string, date: string): ShiftSwapSlot | null {
  const slots = getAllShiftSwapSlots();
  const users = getAllUsers();
  const employee = users.find(u => u.id === employeeId);
  
  if (!employee) {
    console.log(`❌ getEligibleSlotsForEmployee: Employee not found - ${employeeId}`);
    return null;
  }
  
  // ✅ GET EMPLOYEE'S SHIFT FOR THIS DATE
  // Priority 1: Check if there's a saved schedule (official)
  const schedules = getScheduleByEmployee(employeeId);
  const employeeSchedule = schedules.find(s => s.date === date);
  
  let employeeShift: string;
  
  if (employeeSchedule && (employeeSchedule.shift === 'Day' || employeeSchedule.shift === 'Night')) {
    // Use official saved schedule
    employeeShift = employeeSchedule.shift;
    console.log(`✅ Using SAVED schedule for ${employee.fullName} on ${date}: ${employeeShift}`);
  } else {
    // Priority 2: Calculate predicted shift based on rotation (now uses DEFAULT SCHEDULE!)
    const predicted = calculateExpectedShift(date, employeeId, 0, 0);
    
    console.log(`🔍 DEBUG calculateExpectedShift result:`, {
      date,
      employeeId,
      employeeName: employee.fullName,
      predictedShift: predicted.shift,
      predictedTime: predicted.time
    });
    
    if (predicted.shift !== 'Day' && predicted.shift !== 'Night') {
      // Employee is Off or other status on this date
      console.log(`⚠️ Employee is ${predicted.shift} on ${date}, cannot take slots`);
      return null;
    }
    
    employeeShift = predicted.shift;
    console.log(`📅 Using PREDICTED schedule for ${employee.fullName} on ${date}: ${employeeShift}`);
  }
  
  // Find available slots for this date in the same department with OPPOSITE shift
  const availableSlots = slots.filter(slot => {
    const isMatch = (
      slot.date === date &&
      slot.status === 'available' &&
      slot.department === employee.department &&
      slot.originalEmployeeId !== employeeId && // Can't take your own slot
      slot.originalShift !== employeeShift // Must be opposite shift
    );
    
    if (slot.date === date && slot.status === 'available') {
      console.log(`🔍 Checking slot:`, {
        slotId: slot.id,
        slotDate: slot.date,
        slotShift: slot.originalShift,
        slotDept: slot.department,
        employeeDept: employee.department,
        employeeShift: employeeShift,
        isOpposite: slot.originalShift !== employeeShift,
        isMatch: isMatch
      });
    }
    
    return isMatch;
  });
  
  if (availableSlots.length > 0) {
    console.log(`✅ Found ${availableSlots.length} eligible slot(s) for ${employee.fullName} on ${date}`);
    return availableSlots[0]; // FCFS - return first available
  } else {
    console.log(`⚠️ No eligible slots for ${employee.fullName} on ${date}`);
    return null;
  }
}

// ✅ TAKE A SHIFT SWAP SLOT (FCFS - First Come First Serve)
export function takeShiftSwapSlot(
  slotId: string,
  requestingEmployeeId: string,
  requestingEmployeeName: string
): boolean {
  const slots = getAllShiftSwapSlots();
  const slotIndex = slots.findIndex(s => s.id === slotId);
  
  if (slotIndex === -1) {
    console.error('❌ Slot not found:', slotId);
    return false;
  }
  
  const slot = slots[slotIndex];
  
  // Check if slot is still available (FCFS protection)
  if (slot.status !== 'available') {
    console.error('❌ Slot already taken:', slotId);
    return false;
  }
  
  // ✅ MARK SLOT AS TAKEN
  slots[slotIndex] = {
    ...slot,
    status: 'taken',
    requestingEmployeeId,
    requestingEmployeeName,
    takenAt: new Date().toISOString()
  };
  
  saveShiftSwapSlots(slots);
  
  // ✅ UPDATE THE DATABASE SCHEDULE (NOT ATTENDANCE!)
  // ⚠️ IMPORTANT: This function ONLY modifies SCHEDULES, NEVER attendance records!
  
  // 1. Get the requesting employee's current schedules for this date
  const requestingEmployeeSchedules = getScheduleByEmployee(requestingEmployeeId);
  const existingSchedules = requestingEmployeeSchedules.filter(s => s.date === slot.date);
  
  // ✅ DEBUG: Check existing attendance records (should NOT be modified!)
  const existingAttendance = getAttendanceByEmployee(requestingEmployeeId).filter(a => a.date === slot.date);
  
  // Store debug snapshot for Debug Modal
  const debugSnapshot = {
    timestamp: new Date().toISOString(),
    action: 'SHIFT_SLOT_ACQUISITION_START',
    employeeId: requestingEmployeeId,
    date: slot.date,
    beforeSchedules: existingSchedules.map(s => ({ id: s.id, shift: s.shift, shiftType: s.shiftType })),
    beforeAttendance: existingAttendance.map(a => ({ id: a.id, shift: a.shift, timeIn: a.timeIn, timeOut: a.timeOut }))
  };
  
  console.log(`📊 BEFORE Slot Acquisition (${slot.date}):`, {
    existingSchedules: existingSchedules.map(s => ({ id: s.id, shift: s.shift, shiftType: s.shiftType })),
    existingAttendance: existingAttendance.map(a => ({ id: a.id, shift: a.shift, timeIn: a.timeIn, timeOut: a.timeOut }))
  });
  
  // ✅ Determine shift type based on time
  const newShiftType: 'day' | 'night' = slot.originalShift.toLowerCase().includes('night') ? 'night' : 'day';
  
  // ✅ Check if employee already has this shift type for this date
  const alreadyHasThisShiftType = existingSchedules.some(s => {
    const existingShiftType: 'day' | 'night' = s.shift.toLowerCase().includes('night') ? 'night' : 'day';
    return existingShiftType === newShiftType;
  });
  
  console.log(`🔍 Shift Type Check:`, {
    newShift: slot.originalShift,
    newShiftType,
    alreadyHasThisShiftType,
    willReplace: alreadyHasThisShiftType,
    willCreateNew: !alreadyHasThisShiftType
  });
  
  if (alreadyHasThisShiftType) {
    // Replace the existing schedule of the same shift type
    const scheduleToUpdate = existingSchedules.find(s => {
      const existingShiftType: 'day' | 'night' = s.shift.toLowerCase().includes('night') ? 'night' : 'day';
      return existingShiftType === newShiftType;
    });
    
    if (scheduleToUpdate) {
      updateSchedule(scheduleToUpdate.id, {
        shift: slot.originalShift,
        startTime: slot.originalStartTime,
        endTime: slot.originalEndTime,
        status: 'scheduled',
        shiftType: newShiftType
      });
      console.log('✅ REPLACED existing schedule:', scheduleToUpdate.id, slot.originalShift);
    }
  } else {
    // ✅ CREATE ADDITIONAL SCHEDULE (Double Shift Support)
    // This allows employee to have both Day + Night shift on same date
    const newSchedule = addSchedule({
      employeeId: requestingEmployeeId,
      date: slot.date,
      shift: slot.originalShift,
      startTime: slot.originalStartTime,
      endTime: slot.originalEndTime,
      status: 'scheduled',
      shiftType: newShiftType,
      isAdditionalShift: existingSchedules.length > 0 // Flag if this is extra shift
    });
    console.log('✅ CREATED ADDITIONAL schedule (double shift):', newSchedule.id, slot.originalShift);
  }
  
  // ✅ DEBUG: Verify attendance records are UNCHANGED
  const finalAttendance = getAttendanceByEmployee(requestingEmployeeId).filter(a => a.date === slot.date);
  const finalSchedules = getScheduleByEmployee(requestingEmployeeId).filter(s => s.date === slot.date);
  const attendanceChanged = JSON.stringify(existingAttendance) !== JSON.stringify(finalAttendance);
  
  // Complete debug snapshot
  const finalDebugSnapshot = {
    ...debugSnapshot,
    action: 'SHIFT_SLOT_ACQUISITION_COMPLETE',
    afterSchedules: finalSchedules.map(s => ({ id: s.id, shift: s.shift, shiftType: s.shiftType })),
    afterAttendance: finalAttendance.map(a => ({ id: a.id, shift: a.shift, timeIn: a.timeIn, timeOut: a.timeOut })),
    attendanceChanged,
    success: !attendanceChanged
  };
  
  // Save to localStorage for Debug Modal
  try {
    const existingLogs = JSON.parse(localStorage.getItem('payroll_debug_logs') || '[]');
    existingLogs.unshift(finalDebugSnapshot); // Add to beginning
    // Keep only last 50 logs
    if (existingLogs.length > 50) existingLogs.length = 50;
    localStorage.setItem('payroll_debug_logs', JSON.stringify(existingLogs));
  } catch (error) {
    console.error('Failed to save debug log:', error);
  }
  
  if (attendanceChanged) {
    console.error('❌❌❌ BUG DETECTED! Attendance records were MODIFIED by takeShiftSwapSlot! ❌❌❌');
    console.error('BEFORE:', existingAttendance);
    console.error('AFTER:', finalAttendance);
  } else {
    console.log('✅ Attendance records UNCHANGED (correct behavior)');
  }
  
  console.log('✅ Shift swap slot taken:', slotId, 'by', requestingEmployeeName);
  return true;
}

// ✅ GET ALL AVAILABLE SLOTS FOR A DEPARTMENT
export function getAvailableSlotsForDepartment(department: string): ShiftSwapSlot[] {
  const slots = getAllShiftSwapSlots();
  return slots.filter(s => s.department === department && s.status === 'available');
}

// ✅ GET SLOTS BY EMPLOYEE (original employee who created the slot)
export function getSlotsByOriginalEmployee(employeeId: string): ShiftSwapSlot[] {
  const slots = getAllShiftSwapSlots();
  return slots.filter(s => s.originalEmployeeId === employeeId);
}

// ✅ GET SLOTS TAKEN BY EMPLOYEE
export function getSlotsTakenByEmployee(employeeId: string): ShiftSwapSlot[] {
  const slots = getAllShiftSwapSlots();
  return slots.filter(s => s.requestingEmployeeId === employeeId && s.status === 'taken');
}

// ✅ DELETE SLOT (if leave is cancelled/rejected)
export function deleteShiftSwapSlot(slotId: string): boolean {
  const slots = getAllShiftSwapSlots();
  const filteredSlots = slots.filter(s => s.id !== slotId);
  
  if (filteredSlots.length === slots.length) {
    console.error('❌ Slot not found:', slotId);
    return false;
  }
  
  saveShiftSwapSlots(filteredSlots);
  console.log('✅ Deleted shift swap slot:', slotId);
  return true;
}

// ✅ DELETE SLOTS BY DATE RANGE (for cleanup)
export function deleteSlotsByDateRange(startDate: string, endDate: string): number {
  const slots = getAllShiftSwapSlots();
  const filteredSlots = slots.filter(s => s.date < startDate || s.date > endDate);
  const deletedCount = slots.length - filteredSlots.length;
  
  saveShiftSwapSlots(filteredSlots);
  console.log(`✅ Deleted ${deletedCount} shift swap slots in date range ${startDate} - ${endDate}`);
  return deletedCount;
}

// ✅ CLEAR ALL SHIFT SWAP SLOTS (for testing/reset)
export function clearAllShiftSwapSlots(): void {
  localStorage.removeItem(SHIFT_SWAP_STORAGE_KEY);
  console.log('✅ Cleared all shift swap slots');
}

// ✅ GET SLOT BY ID
export function getShiftSwapSlotById(slotId: string): ShiftSwapSlot | null {
  const slots = getAllShiftSwapSlots();
  return slots.find(s => s.id === slotId) || null;
}

// ✅ GET SLOT FOR SPECIFIC DATE AND EMPLOYEE
export function getSlotForDateAndEmployee(date: string, originalEmployeeId: string): ShiftSwapSlot | null {
  const slots = getAllShiftSwapSlots();
  return slots.find(s => s.date === date && s.originalEmployeeId === originalEmployeeId) || null;
}
