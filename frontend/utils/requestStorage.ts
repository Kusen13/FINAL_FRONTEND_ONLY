// Centralized Request Storage - Handles Leave, Overtime, Schedule Requests
import { getAllUsers, SystemUser } from './userStorage';
import { emitNotificationUpdate } from './notificationUtils';

// ==================== INTERFACES ====================

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  type: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'validated' | 'rejected' | 'accounting-approved';
  submittedDate: string;
  reviewedBy?: string;
  reviewDate?: string;
  accountingApprovedBy?: string;
  accountingApprovedDate?: string;
  rejectionReason?: string; // ✅ NEW: Reason for rejection
  
  // ✅ NEW: Payroll Impact & Deduction Handling
  deductionHandling?: 'normal' | 'suspended' | 'carry-forward' | 'employee-pays';
  accountingNotes?: string;
  payrollImpact?: {
    grossSalary: number;
    totalDeductions: number;
    netPay: number;
    isNegative: boolean;
    isSSScovered: boolean;
  };
  
  // ✅ NEW: File Attachments for Sick Leave and Emergency Leave
  attachments?: Array<{
    id: string;
    fileName: string;
    fileSize: number;
    fileType: string;
    base64Data: string;
    uploadedDate: string;
  }>;
}

export interface OvertimeRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  startTime: string;
  endTime: string;
  hours: number;
  type: string;
  reason: string;
  status: 'pending' | 'supervisor-approved' | 'approved' | 'paid' | 'rejected'; // ✅ Added 'paid' status
  submittedDate: string;
  rate: number;
  estimatedPay: number;
  supervisorReviewedBy?: string;
  supervisorReviewDate?: string;
  hrReviewedBy?: string;
  hrReviewDate?: string;
}

export interface ScheduleAdjustmentRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  requestedDate: string;
  currentShift: string;
  requestedShift: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedDate: string;
  reviewedBy?: string;
}

export interface ProfileUpdateRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  field: string;
  oldValue?: string; // Legacy field (same as currentValue)
  currentValue: string;
  newValue: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedDate: string;
  reviewedBy?: string;
  reviewedDate?: string; // Date when HR reviewed the request
  // Optional fields for specific update types
  newMiddleName?: string; // For name change requests
  newLastName?: string; // For name change requests
  emergencyRelationship?: string; // For emergency contact updates
  emergencyPhone?: string; // For emergency contact updates
}

export interface AttendanceCorrectionRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  currentTimeIn: string;
  currentTimeOut: string;
  correctedTimeIn: string;
  correctedTimeOut: string;
  reason: string;
  status: 'pending' | 'hr-approved' | 'rejected' | 'accounting-approved';
  submittedDate: string;
  reviewedBy?: string;
  reviewDate?: string;
  accountingApprovedBy?: string;
  accountingApprovedDate?: string;
}

// ==================== LEAVE REQUESTS ====================

export const getAllLeaveRequests = (): LeaveRequest[] => {
  const stored = localStorage.getItem('leaveRequests');
  return stored ? JSON.parse(stored) : [];
};

export const getLeaveRequestsByEmployee = (employeeId: string): LeaveRequest[] => {
  return getAllLeaveRequests().filter(req => req.employeeId === employeeId);
};

export const getPendingLeaveRequests = (): LeaveRequest[] => {
  return getAllLeaveRequests().filter(req => req.status === 'pending');
};

export const addLeaveRequest = (request: Omit<LeaveRequest, 'id'>): LeaveRequest => {
  const requests = getAllLeaveRequests();
  const newRequest = {
    ...request,
    id: `LR${Date.now()}`,
  };
  requests.push(newRequest);
  localStorage.setItem('leaveRequests', JSON.stringify(requests));
  emitNotificationUpdate(); // ✅ Emit notification update
  return newRequest;
};

export const updateLeaveRequest = (id: string, updates: Partial<LeaveRequest>): boolean => {
  const requests = getAllLeaveRequests();
  const index = requests.findIndex(req => req.id === id);
  if (index !== -1) {
    const oldStatus = requests[index].status;
    const newStatus = updates.status;
    
    requests[index] = { ...requests[index], ...updates };
    localStorage.setItem('leaveRequests', JSON.stringify(requests));
    
    // ✅ IF LEAVE IS REJECTED, CLEANUP SHIFT SWAP SLOTS (same as delete)
    if (newStatus === 'rejected' && oldStatus !== 'rejected') {
      const leaveRequest = requests[index];
      console.log('🗑️ LEAVE REJECTED: Cleaning up shift swap slots...', {
        leaveId: id,
        employeeId: leaveRequest.employeeId,
        employeeName: leaveRequest.employeeName,
        startDate: leaveRequest.startDate,
        endDate: leaveRequest.endDate
      });
      
      const shiftSwapSlotsKey = 'payroll_shift_swap_slots';
      const shiftSwapSlotsRaw = localStorage.getItem(shiftSwapSlotsKey);
      if (shiftSwapSlotsRaw) {
        const slots = JSON.parse(shiftSwapSlotsRaw);
        
        // Find slots created for this leave
        const relatedSlots = slots.filter((slot: any) => 
          slot.originalEmployeeId === leaveRequest.employeeId &&
          slot.date >= leaveRequest.startDate &&
          slot.date <= leaveRequest.endDate
        );
        
        console.log(`🗑️ Found ${relatedSlots.length} shift swap slot(s) to cleanup`);
        
        // For each TAKEN slot, revert the swapped schedule
        const schedulesKey = 'schedules';
        relatedSlots.forEach((slot: any) => {
          if (slot.status === 'taken' && slot.requestingEmployeeId) {
            console.log(`🔄 Reverting swapped shift for ${slot.requestingEmployeeName} on ${slot.date}`);
            
            const schedules = JSON.parse(localStorage.getItem(schedulesKey) || '[]');
            const swappedSchedule = schedules.find((s: any) => 
              s.employeeId === slot.requestingEmployeeId && 
              s.date === slot.date
            );
            
            if (swappedSchedule) {
              const filteredSchedules = schedules.filter((s: any) => s.id !== swappedSchedule.id);
              localStorage.setItem(schedulesKey, JSON.stringify(filteredSchedules));
              console.log(`✅ Reverted schedule for ${slot.requestingEmployeeName} on ${slot.date}`);
            }
          }
        });
        
        // Delete all related slots
        const filteredSlots = slots.filter((slot: any) => 
          !(slot.originalEmployeeId === leaveRequest.employeeId &&
            slot.date >= leaveRequest.startDate &&
            slot.date <= leaveRequest.endDate)
        );
        localStorage.setItem(shiftSwapSlotsKey, JSON.stringify(filteredSlots));
        console.log(`✅ Deleted ${relatedSlots.length} shift swap slot(s)`);
      }
      
      // ✅ Emit schedule update event
      window.dispatchEvent(new Event('scheduleUpdated'));
    }
    
    emitNotificationUpdate(); // ✅ Emit notification update
    return true;
  }
  return false;
};

export const deleteLeaveRequest = (id: string): boolean => {
  const requests = getAllLeaveRequests();
  const leaveRequest = requests.find(req => req.id === id);
  
  if (!leaveRequest) {
    console.warn('⚠️ Leave request not found:', id);
    return false;
  }
  
  console.log('🗑️ CASCADE DELETE: Deleting leave request and all related records...', {
    leaveId: id,
    employeeId: leaveRequest.employeeId,
    employeeName: leaveRequest.employeeName,
    type: leaveRequest.type,
    startDate: leaveRequest.startDate,
    endDate: leaveRequest.endDate
  });
  
  // ✅ CASCADE DELETE 0: Delete related Schedule Entries (LEAVE SCHEDULES)
  const schedulesKey = 'schedules';
  const schedulesRaw = localStorage.getItem(schedulesKey);
  if (schedulesRaw) {
    const schedules = JSON.parse(schedulesRaw);
    // Find schedules for this employee within the leave date range with "Leave" shift
    const relatedSchedules = schedules.filter((s: any) => 
      s.employeeId === leaveRequest.employeeId && 
      s.date >= leaveRequest.startDate && 
      s.date <= leaveRequest.endDate &&
      (s.shift === 'Leave' || s.shift.includes('Leave'))
    );
    console.log(`🗑️ Found ${relatedSchedules.length} related schedule(s) to delete:`, relatedSchedules);
    
    const filteredSchedules = schedules.filter((s: any) => 
      !(s.employeeId === leaveRequest.employeeId && 
        s.date >= leaveRequest.startDate && 
        s.date <= leaveRequest.endDate &&
        (s.shift === 'Leave' || s.shift.includes('Leave')))
    );
    localStorage.setItem(schedulesKey, JSON.stringify(filteredSchedules));
    console.log(`✅ Deleted ${relatedSchedules.length} schedule(s) - Employee will revert to regular shift`);
  }
  
  // ✅ CASCADE DELETE 1: Delete related Deduction Suspensions
  const suspensionsKey = 'payroll_deduction_suspensions'; // ← FIXED: Use correct storage key
  const suspensionsRaw = localStorage.getItem(suspensionsKey);
  if (suspensionsRaw) {
    const suspensions = JSON.parse(suspensionsRaw);
    const relatedSuspensions = suspensions.filter((s: any) => s.leaveRequestId === id);
    console.log(`🗑️ Found ${relatedSuspensions.length} related deduction suspension(s) to delete:`, relatedSuspensions);
    
    const filteredSuspensions = suspensions.filter((s: any) => s.leaveRequestId !== id);
    localStorage.setItem(suspensionsKey, JSON.stringify(filteredSuspensions));
    console.log(`✅ Deleted ${relatedSuspensions.length} deduction suspension(s)`);
  }
  
  // ✅ CASCADE DELETE 2: Delete related SSS Maternity Claims
  const claimsKey = 'sss_maternity_claims';
  const claimsRaw = localStorage.getItem(claimsKey);
  if (claimsRaw) {
    const claims = JSON.parse(claimsRaw);
    const relatedClaims = claims.filter((c: any) => c.leaveRequestId === id);
    console.log(`🗑️ Found ${relatedClaims.length} related SSS maternity claim(s) to delete`);
    
    const filteredClaims = claims.filter((c: any) => c.leaveRequestId !== id);
    localStorage.setItem(claimsKey, JSON.stringify(filteredClaims));
    console.log(`✅ Deleted ${relatedClaims.length} SSS maternity claim(s)`);
  }
  
  // ✅ CASCADE DELETE 3: Delete related Payment Plans
  const plansKey = 'payroll_payment_plans'; // ← ADDED: Delete payment plans too
  const plansRaw = localStorage.getItem(plansKey);
  if (plansRaw) {
    const plans = JSON.parse(plansRaw);
    // Find plans related to suspensions of this leave request
    const relatedSuspensionIds = JSON.parse(localStorage.getItem(suspensionsKey) || '[]')
      .filter((s: any) => s.leaveRequestId === id)
      .map((s: any) => s.id);
    
    const relatedPlans = plans.filter((p: any) => relatedSuspensionIds.includes(p.suspensionId));
    console.log(`🗑️ Found ${relatedPlans.length} related payment plan(s) to delete`);
    
    const filteredPlans = plans.filter((p: any) => !relatedSuspensionIds.includes(p.suspensionId));
    localStorage.setItem(plansKey, JSON.stringify(filteredPlans));
    console.log(`✅ Deleted ${relatedPlans.length} payment plan(s)`);
  }
  
  // ✅ CASCADE DELETE 4: Delete related Shift Swap Slots AND revert swapped schedules
  const shiftSwapSlotsKey = 'payroll_shift_swap_slots';
  const shiftSwapSlotsRaw = localStorage.getItem(shiftSwapSlotsKey);
  if (shiftSwapSlotsRaw) {
    const slots = JSON.parse(shiftSwapSlotsRaw);
    
    // Find slots created for this leave (same employee + date range)
    const relatedSlots = slots.filter((slot: any) => 
      slot.originalEmployeeId === leaveRequest.employeeId &&
      slot.date >= leaveRequest.startDate &&
      slot.date <= leaveRequest.endDate
    );
    
    console.log(`🗑️ Found ${relatedSlots.length} related shift swap slot(s) to delete:`, relatedSlots);
    
    // For each TAKEN slot, revert the swapped schedule (delete the saved schedule)
    relatedSlots.forEach((slot: any) => {
      if (slot.status === 'taken' && slot.requestingEmployeeId) {
        console.log(`🔄 Reverting swapped shift for ${slot.requestingEmployeeName} on ${slot.date}`);
        
        // Delete the saved schedule so employee reverts to predicted rotation
        if (schedulesRaw) {
          const schedules = JSON.parse(localStorage.getItem(schedulesKey) || '[]');
          const swappedSchedule = schedules.find((s: any) => 
            s.employeeId === slot.requestingEmployeeId && 
            s.date === slot.date
          );
          
          if (swappedSchedule) {
            const filteredSchedules = schedules.filter((s: any) => s.id !== swappedSchedule.id);
            localStorage.setItem(schedulesKey, JSON.stringify(filteredSchedules));
            console.log(`✅ Deleted swapped schedule for ${slot.requestingEmployeeName} on ${slot.date} - will revert to predicted rotation`);
          }
        }
      }
    });
    
    // Delete all related slots
    const filteredSlots = slots.filter((slot: any) => 
      !(slot.originalEmployeeId === leaveRequest.employeeId &&
        slot.date >= leaveRequest.startDate &&
        slot.date <= leaveRequest.endDate)
    );
    localStorage.setItem(shiftSwapSlotsKey, JSON.stringify(filteredSlots));
    console.log(`✅ Deleted ${relatedSlots.length} shift swap slot(s)`);
  }
  
  // ✅ CASCADE DELETE 5: Delete the leave request itself
  const filtered = requests.filter(req => req.id !== id);
  localStorage.setItem('leaveRequests', JSON.stringify(filtered));
  console.log('✅ Leave request deleted successfully!');
  
  console.log('✅ CASCADE DELETE COMPLETE! All related records have been removed.');
  
  // ✅ EMIT EVENTS to refresh UI
  emitNotificationUpdate(); // ✅ Refresh notifications
  window.dispatchEvent(new Event('scheduleUpdated')); // ✅ Refresh schedules
  
  return true;
};

// ==================== OVERTIME REQUESTS ====================

export const getAllOvertimeRequests = (): OvertimeRequest[] => {
  const stored = localStorage.getItem('overtimeRequests');
  return stored ? JSON.parse(stored) : [];
};

export const getOvertimeRequestsByEmployee = (employeeId: string): OvertimeRequest[] => {
  return getAllOvertimeRequests().filter(req => req.employeeId === employeeId);
};

export const getPendingOvertimeRequests = (): OvertimeRequest[] => {
  return getAllOvertimeRequests().filter(req => req.status === 'pending');
};

export const addOvertimeRequest = (request: Omit<OvertimeRequest, 'id'>): OvertimeRequest => {
  const requests = getAllOvertimeRequests();
  const newRequest = {
    ...request,
    id: `OT${Date.now()}`,
  };
  requests.push(newRequest);
  localStorage.setItem('overtimeRequests', JSON.stringify(requests));
  emitNotificationUpdate(); // ✅ Emit notification update
  return newRequest;
};

export const updateOvertimeRequest = (id: string, updates: Partial<OvertimeRequest>): boolean => {
  const requests = getAllOvertimeRequests();
  const index = requests.findIndex(req => req.id === id);
  if (index !== -1) {
    requests[index] = { ...requests[index], ...updates };
    localStorage.setItem('overtimeRequests', JSON.stringify(requests));
    emitNotificationUpdate(); // ✅ Emit notification update
    return true;
  }
  return false;
};

export const deleteOvertimeRequest = (id: string): boolean => {
  const requests = getAllOvertimeRequests();
  const filtered = requests.filter(req => req.id !== id);
  localStorage.setItem('overtimeRequests', JSON.stringify(filtered));
  return true;
};

// ==================== SCHEDULE ADJUSTMENT REQUESTS ====================

export const getAllScheduleRequests = (): ScheduleAdjustmentRequest[] => {
  const stored = localStorage.getItem('scheduleRequests');
  return stored ? JSON.parse(stored) : [];
};

export const getScheduleRequestsByEmployee = (employeeId: string): ScheduleAdjustmentRequest[] => {
  return getAllScheduleRequests().filter(req => req.employeeId === employeeId);
};

export const getPendingScheduleRequests = (): ScheduleAdjustmentRequest[] => {
  return getAllScheduleRequests().filter(req => req.status === 'pending');
};

export const addScheduleRequest = (request: Omit<ScheduleAdjustmentRequest, 'id'>): ScheduleAdjustmentRequest => {
  const requests = getAllScheduleRequests();
  const newRequest = {
    ...request,
    id: `SA${Date.now()}`,
  };
  requests.push(newRequest);
  localStorage.setItem('scheduleRequests', JSON.stringify(requests));
  emitNotificationUpdate(); // ✅ Emit notification update
  return newRequest;
};

export const updateScheduleRequest = (id: string, updates: Partial<ScheduleAdjustmentRequest>): boolean => {
  const requests = getAllScheduleRequests();
  const index = requests.findIndex(req => req.id === id);
  if (index !== -1) {
    requests[index] = { ...requests[index], ...updates };
    localStorage.setItem('scheduleRequests', JSON.stringify(requests));
    emitNotificationUpdate(); // ✅ Emit notification update
    return true;
  }
  return false;
};

export const deleteScheduleRequest = (id: string): boolean => {
  const requests = getAllScheduleRequests();
  const filtered = requests.filter(req => req.id !== id);
  localStorage.setItem('scheduleRequests', JSON.stringify(filtered));
  return true;
};

// ==================== PROFILE UPDATE REQUESTS ====================

export const getAllProfileUpdateRequests = (): ProfileUpdateRequest[] => {
  const stored = localStorage.getItem('profileUpdateRequests');
  return stored ? JSON.parse(stored) : [];
};

export const getProfileUpdateRequestsByEmployee = (employeeId: string): ProfileUpdateRequest[] => {
  return getAllProfileUpdateRequests().filter(req => req.employeeId === employeeId);
};

export const getPendingProfileUpdateRequests = (): ProfileUpdateRequest[] => {
  return getAllProfileUpdateRequests().filter(req => req.status === 'pending');
};

export const addProfileUpdateRequest = (request: Omit<ProfileUpdateRequest, 'id'>): ProfileUpdateRequest => {
  const requests = getAllProfileUpdateRequests();
  const newRequest = {
    ...request,
    id: `PU${Date.now()}`,
  };
  requests.push(newRequest);
  localStorage.setItem('profileUpdateRequests', JSON.stringify(requests));
  emitNotificationUpdate(); // ✅ Emit notification update
  return newRequest;
};

export const updateProfileUpdateRequest = (id: string, updates: Partial<ProfileUpdateRequest>): boolean => {
  const requests = getAllProfileUpdateRequests();
  const index = requests.findIndex(req => req.id === id);
  if (index !== -1) {
    requests[index] = { ...requests[index], ...updates };
    localStorage.setItem('profileUpdateRequests', JSON.stringify(requests));
    emitNotificationUpdate(); // ✅ Emit notification update
    return true;
  }
  return false;
};

export const deleteProfileUpdateRequest = (id: string): boolean => {
  const requests = getAllProfileUpdateRequests();
  const filtered = requests.filter(req => req.id !== id);
  localStorage.setItem('profileUpdateRequests', JSON.stringify(filtered));
  return true;
};

// ==================== ATTENDANCE CORRECTION REQUESTS ====================

export const getAllAttendanceCorrectionRequests = (): AttendanceCorrectionRequest[] => {
  const stored = localStorage.getItem('attendanceCorrectionRequests');
  return stored ? JSON.parse(stored) : [];
};

export const getAttendanceCorrectionRequestsByEmployee = (employeeId: string): AttendanceCorrectionRequest[] => {
  return getAllAttendanceCorrectionRequests().filter(req => req.employeeId === employeeId);
};

export const getPendingAttendanceCorrectionRequests = (): AttendanceCorrectionRequest[] => {
  return getAllAttendanceCorrectionRequests().filter(req => req.status === 'pending');
};

export const addAttendanceCorrectionRequest = (request: Omit<AttendanceCorrectionRequest, 'id'>): AttendanceCorrectionRequest => {
  const requests = getAllAttendanceCorrectionRequests();
  const newRequest = {
    ...request,
    id: `AC${Date.now()}`,
  };
  requests.push(newRequest);
  localStorage.setItem('attendanceCorrectionRequests', JSON.stringify(requests));
  return newRequest;
};

export const updateAttendanceCorrectionRequest = (id: string, updates: Partial<AttendanceCorrectionRequest>): boolean => {
  const requests = getAllAttendanceCorrectionRequests();
  const index = requests.findIndex(req => req.id === id);
  if (index !== -1) {
    requests[index] = { ...requests[index], ...updates };
    localStorage.setItem('attendanceCorrectionRequests', JSON.stringify(requests));
    return true;
  }
  return false;
};

export const deleteAttendanceCorrectionRequest = (id: string): boolean => {
  const requests = getAllAttendanceCorrectionRequests();
  const filtered = requests.filter(req => req.id !== id);
  localStorage.setItem('attendanceCorrectionRequests', JSON.stringify(filtered));
  return true;
};

// ==================== INITIALIZE SAMPLE DATA ====================

export const initializeRequestsIfNeeded = () => {
  // No sample data initialization - users must create their own requests
  // This ensures only actual data is displayed in the system
};

// ==================== CLEAR ALL DATA ====================

export const clearAllRequests = () => {
  localStorage.removeItem('leaveRequests');
  localStorage.removeItem('overtimeRequests');
  localStorage.removeItem('scheduleRequests');
  localStorage.removeItem('profileUpdateRequests');
  localStorage.removeItem('attendanceCorrectionRequests');
  console.log('All request data cleared from localStorage');
};