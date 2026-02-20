import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, FileText, Clock, User, AlertTriangle, Trash2, Users, TrendingUp, Shield, FileEdit } from 'lucide-react';
import { toast } from 'sonner';
import {
  getAllLeaveRequests,
  getAllOvertimeRequests,
  getAllProfileUpdateRequests,
  updateLeaveRequest,
  updateOvertimeRequest,
  updateProfileUpdateRequest,
  deleteLeaveRequest,
  deleteOvertimeRequest,
  deleteProfileUpdateRequest,
  LeaveRequest,
  OvertimeRequest,
  ProfileUpdateRequest,
} from '../../utils/requestStorage';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger';
import { updateUser, getUserById, setCurrentUser, getAllUsers } from '../../utils/userStorage';
import { getScheduleByEmployee } from '../../utils/attendanceStorage';
import { createShiftSwapSlot } from '../../utils/shiftSwapUtils';
import { 
  generateHRRecommendation,
  checkMultipleDatesAvailability,
  calculateStaffingLevel,
  getDepartmentLeaveStats
} from '../../utils/leaveLimitChecker'; // ✅ PHASE 1B: Leave Limit System
import { getLeaveLimitConfig } from '../../utils/leaveLimitConfig';
import { notifyHROverride } from '../../utils/leaveLimitNotifications'; // ✅ PHASE 1D: Notifications
import FilePreviewModal from '../common/FilePreviewModal'; // ✅ FILE PREVIEW MODAL

// ✅ COLOR CODING FUNCTION based on Leave Type
const getLeaveTypeColor = (leaveType: string) => {
  const type = leaveType.toLowerCase();
  
  if (type.includes('maternity')) {
    return {
      bg: 'bg-pink-500/10',
      text: 'text-pink-400',
      border: 'border-pink-500/30',
      icon: 'text-pink-400',
      cardBorder: 'border-pink-500',
      label: '👩 Maternity Leave'
    };
  } else if (type.includes('paternity')) {
    return {
      bg: 'bg-purple-500/10',
      text: 'text-purple-400',
      border: 'border-purple-500/30',
      icon: 'text-purple-400',
      cardBorder: 'border-purple-500',
      label: '👨 Paternity Leave'
    };
  } else if (type.includes('sick')) {
    return {
      bg: 'bg-orange-500/10',
      text: 'text-orange-400',
      border: 'border-orange-500/30',
      icon: 'text-orange-400',
      cardBorder: 'border-orange-500',
      label: '🏥 Sick Leave'
    };
  } else if (type.includes('vacation')) {
    return {
      bg: 'bg-blue-500/10',
      text: 'text-blue-400',
      border: 'border-blue-500/30',
      icon: 'text-blue-400',
      cardBorder: 'border-blue-500',
      label: '🏖️ Vacation Leave'
    };
  } else if (type.includes('emergency')) {
    return {
      bg: 'bg-red-500/10',
      text: 'text-red-400',
      border: 'border-red-500/30',
      icon: 'text-red-400',
      cardBorder: 'border-red-500',
      label: '🚨 Emergency Leave'
    };
  } else {
    // Default green for other types
    return {
      bg: 'bg-green-500/10',
      text: 'text-green-400',
      border: 'border-green-500/30',
      icon: 'text-green-400',
      cardBorder: 'border-green-500',
      label: leaveType
    };
  }
};

function ValidationPage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'leave' | 'overtime' | 'history'>('profile');
  const [profileUpdates, setProfileUpdates] = useState<ProfileUpdateRequest[]>([]);
  const [leaveValidations, setLeaveValidations] = useState<LeaveRequest[]>([]);
  const [overtimeValidations, setOvertimeValidations] = useState<OvertimeRequest[]>([]);
  const [historyRequests, setHistoryRequests] = useState<{
    leave: LeaveRequest[];
    overtime: OvertimeRequest[];
    profile: ProfileUpdateRequest[];
  }>({
    leave: [],
    overtime: [],
    profile: []
  });
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'profile' | 'leave' | 'overtime'>('all');
  
  // ✅ PHASE 1B: Override Modal State
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideLeaveRequest, setOverrideLeaveRequest] = useState<LeaveRequest | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  
  // ✅ REJECTION REASON MODAL STATE
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectLeaveRequest, setRejectLeaveRequest] = useState<LeaveRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  
  // ✅ FILE PREVIEW MODAL STATE
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewFiles, setPreviewFiles] = useState<any[]>([]);
  const [previewInitialIndex, setPreviewInitialIndex] = useState(0);

  // Load actual data from localStorage
  useEffect(() => {
    const user = localStorage.getItem('currentUser');
    if (user) {
      setCurrentUser(JSON.parse(user));
    }
    loadAllRequests();
  }, []);

  const loadAllRequests = () => {
    // Load pending profile update requests
    const profileReqs = getAllProfileUpdateRequests().filter(r => r.status === 'pending');
    setProfileUpdates(profileReqs);

    // ✅ UPDATED: Load PENDING leave requests (HR is now final approver)
    const leaveReqs = getAllLeaveRequests().filter(r => r.status === 'pending');
    setLeaveValidations(leaveReqs);

    // ✅ UPDATED: Load PENDING overtime requests (HR is now final approver)
    const otReqs = getAllOvertimeRequests().filter(r => r.status === 'pending');
    setOvertimeValidations(otReqs);

    // Load history requests
    const historyLeaveReqs = getAllLeaveRequests().filter(r => r.status === 'approved' || r.status === 'rejected');
    const historyOvertimeReqs = getAllOvertimeRequests().filter(r => r.status === 'approved' || r.status === 'rejected');
    const historyProfileReqs = getAllProfileUpdateRequests().filter(r => r.status === 'approved' || r.status === 'rejected');
    setHistoryRequests({
      leave: historyLeaveReqs,
      overtime: historyOvertimeReqs,
      profile: historyProfileReqs
    });
  };

  const handleApproveProfile = (request: ProfileUpdateRequest) => {
    const reviewer = currentUser?.fullName || 'HR';
    
    console.log('🔄 APPROVING PROFILE UPDATE:', {
      employeeId: request.employeeId,
      employeeName: request.employeeName,
      field: request.field,
      oldValue: request.oldValue,
      newValue: request.newValue
    });
    
    // ✅ STEP 1: Update the request status
    updateProfileUpdateRequest(request.id, { 
      status: 'approved',
      reviewedBy: reviewer,
      reviewedDate: new Date().toISOString()
    });
    
    console.log('✅ Request status updated to approved');
    
    // ✅ STEP 2: Update the actual employee data
    const updateData: any = {};
    
    // ✅ FIX: Map profile field names to actual user storage field names
    const fieldMapping: Record<string, string> = {
      'email': 'personalEmail',  // Profile shows "Email Address" but stores in personalEmail
      'phone': 'phone',
      'currentAddress': 'currentAddress',
      'civilStatus': 'civilStatus',
      'emergencyContact': 'emergencyContactName'
    };
    
    const actualField = fieldMapping[request.field] || request.field;
    updateData[actualField] = request.newValue;
    
    console.log('📝 Update data to apply:', { 
      requestedField: request.field, 
      actualField: actualField, 
      value: request.newValue,
      updateData 
    });
    
    // ✅ SPECIAL HANDLING: Emergency Contact (multiple fields)
    if (request.field === 'emergencyContact') {
      updateData.emergencyContactName = request.newValue;
      if ((request as any).emergencyRelationship) {
        updateData.emergencyContactRelationship = (request as any).emergencyRelationship;
      }
      if ((request as any).emergencyPhone) {
        updateData.emergencyContactPhone = (request as any).emergencyPhone;
      }
      console.log('📝 Emergency contact update data:', updateData);
    }
    
    // ✅ SPECIAL HANDLING: Current Address (structured fields)
    if (request.field === 'currentAddress') {
      updateData.currentAddress = request.newValue;
      if ((request as any).newAddressStreet) updateData.currentAddressStreet = (request as any).newAddressStreet;
      if ((request as any).newAddressBarangay) updateData.currentAddressBarangay = (request as any).newAddressBarangay;
      if ((request as any).newAddressCity) updateData.currentAddressCity = (request as any).newAddressCity;
      if ((request as any).newAddressProvince) updateData.currentAddressProvince = (request as any).newAddressProvince;
      if ((request as any).newAddressZipCode) updateData.currentAddressZipCode = (request as any).newAddressZipCode;
      console.log('📝 Address update data:', updateData);
    }
    
    // ✅ SPECIAL HANDLING: Philippine Law - Married Female Name Change
    // When a female employee changes to "Married", automatically update:
    // - Middle Name = Current Last Name (maiden surname)
    // - Last Name = Husband's Surname (from request)
    if (request.field === 'civilStatus' && request.newValue === 'Married' && (request as any).newMiddleName && (request as any).newLastName) {
      updateData.middleName = (request as any).newMiddleName;
      updateData.lastName = (request as any).newLastName;
      console.log('📝 Name change update data:', updateData);
    }
    
    const updateSuccess = updateUser(request.employeeId, updateData);
    
    console.log('📊 updateUser result:', updateSuccess);
    
    if (updateSuccess) {
      console.log('✅ Employee data updated successfully!');
      // ✅ STEP 3: Update currentUser in localStorage if this is the logged-in user
      const currentUserData = localStorage.getItem('currentUser');
      if (currentUserData) {
        const loggedInUser = JSON.parse(currentUserData);
        console.log('🔍 Checking if this is the logged-in user:', {
          loggedInUserId: loggedInUser.id,
          updatedEmployeeId: request.employeeId,
          match: loggedInUser.id === request.employeeId
        });
        
        if (loggedInUser.id === request.employeeId) {
          const updatedUser = getUserById(request.employeeId);
          console.log('📥 Retrieved updated user from storage:', updatedUser);
          
          if (updatedUser) {
            // ✅ FIX: Update BOTH session variables
            localStorage.setItem('currentUser', JSON.stringify(updatedUser));
            localStorage.setItem('fast_services_current_user', JSON.stringify(updatedUser));
            setCurrentUser(updatedUser);
            
            console.log('✅ Session updated for logged-in user!');
            
            // ✅ FIX: Trigger events to notify ProfilePage to reload
            window.dispatchEvent(new Event('notificationUpdate'));
            window.dispatchEvent(new Event('userSessionUpdated'));
            window.dispatchEvent(new CustomEvent('employeeDataUpdated', { 
              detail: { employeeId: request.employeeId, field: request.field } 
            }));
            
            console.log('📡 Events dispatched to notify ProfilePage');
          }
        }
      } else {
        console.log('⚠️ No logged-in user in currentUser - will only update in users storage');
      }
      
      toast.success('Profile Update Approved!', {
        description: `${request.employeeName} - ${request.field} update has been applied to employee records.`
      });
    } else {
      toast.error('Update Failed', {
        description: 'Request was approved but employee data could not be updated.'
      });
    }
    
    // ✅ AUDIT LOG - Profile Update Approved
    const auditUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    
    // Build audit message with name change info if applicable
    let auditMessage = `Approved profile update request ${request.id} - Employee: ${request.employeeName}, Field: ${request.field}, Old: ${request.oldValue}, New: ${request.newValue}`;
    if (request.field === 'civilStatus' && request.newValue === 'Married' && (request as any).newMiddleName && (request as any).newLastName) {
      auditMessage += ` (Name change: Middle → ${(request as any).newMiddleName}, Last → ${(request as any).newLastName})`;
    }
    
    addAuditLog(
      auditUser.username || 'hr001',
      auditUser.role || 'HR',
      AUDIT_ACTIONS.PROFILE_UPDATE_APPROVED,
      AUDIT_MODULES.PROFILE,
      auditMessage,
      { 
        requestId: request.id, 
        employeeId: request.employeeId, 
        field: request.field, 
        oldValue: request.oldValue, 
        newValue: request.newValue,
        ...(request.field === 'civilStatus' && request.newValue === 'Married' && (request as any).newMiddleName && (request as any).newLastName && {
          newMiddleName: (request as any).newMiddleName,
          newLastName: (request as any).newLastName
        })
      }
    );
    
    loadAllRequests();
  };

  const handleRejectProfile = (request: ProfileUpdateRequest) => {
    const reviewer = currentUser?.fullName || 'HR';
    updateProfileUpdateRequest(request.id, { 
      status: 'rejected',
      reviewedBy: reviewer,
      reviewedDate: new Date().toISOString()
    });
    
    toast.error('Profile Update Rejected', {
      description: 'Employee will be notified of the rejection.'
    });
    
    // ✅ AUDIT LOG - Profile Update Rejected
    const auditUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    addAuditLog(
      auditUser.username || 'hr001',
      auditUser.role || 'HR',
      AUDIT_ACTIONS.PROFILE_UPDATE_REJECTED,
      AUDIT_MODULES.PROFILE,
      `Rejected profile update request ${request.id} - Employee: ${request.employeeName}, Field: ${request.field}`,
      { requestId: request.id, employeeId: request.employeeId, field: request.field }
    );
    
    loadAllRequests();
  };

  const handleValidateLeave = (leave: LeaveRequest, bypassLimitCheck: boolean = false, overrideJustification?: string) => {
    // ✅ PHASE 1B: Check if limit reached and override needed
    if (!bypassLimitCheck && leave.type.toLowerCase().includes('vacation')) {
      const config = getLeaveLimitConfig();
      if (config.enabled) {
        const recommendation = generateHRRecommendation(leave);
        
        // If recommendation is reject, show override modal
        if (recommendation.recommendation === 'reject') {
          setOverrideLeaveRequest(leave);
          setShowOverrideModal(true);
          return; // Stop execution - wait for override decision
        }
      }
    }
    
    const reviewer = currentUser?.fullName || 'HR';
    // ✅ UPDATED: HR is final approver - set status to 'approved'
    updateLeaveRequest(leave.id, { 
      status: 'approved',
      reviewedBy: reviewer,
      reviewDate: new Date().toISOString().split('T')[0],
      overrideReason: overrideJustification // ✅ Add override reason if provided
    });
    
    // ✅ GENERATE SHIFT SWAP SLOTS FROM LEAVE
    console.log('🔧 === generateShiftSwapSlotsFromLeave ===');
    console.log('📋 Leave Details:', {
      employeeId: leave.employeeId,
      employeeName: leave.employeeName,
      startDate: leave.startDate,
      endDate: leave.endDate,
      days: leave.days
    });
    
    // Get employee info for department
    const allUsers = getAllUsers();
    const employee = allUsers.find(u => u.id === leave.employeeId);
    
    if (!employee) {
      console.error('❌ Employee not found:', leave.employeeId);
      toast.success('Leave Approved!', {
        description: `${leave.employeeName}'s ${leave.type} request has been approved. (${leave.days} days)`
      });
      loadAllRequests();
      return;
    }
    
    // Get employee's schedule for the leave dates
    const employeeSchedules = getScheduleByEmployee(leave.employeeId);
    
    // Generate dates array from startDate to endDate
    const start = new Date(leave.startDate + 'T00:00:00');
    const end = new Date(leave.endDate + 'T00:00:00');
    const dates: string[] = [];
    
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      dates.push(`${year}-${month}-${day}`);
    }
    
    console.log('📅 Generated dates:', dates);
    
    // Create shift swap slot for each date
    let slotsCreated = 0;
    dates.forEach(dateStr => {
      const schedule = employeeSchedules.find(s => s.date === dateStr);
      
      if (schedule && (schedule.shift === 'Day' || schedule.shift === 'Night')) {
        const newSlot = createShiftSwapSlot(
          dateStr,
          leave.employeeId,
          leave.employeeName,
          schedule.shift as 'Day' | 'Night',
          schedule.startTime,
          schedule.endTime,
          employee.department || 'Unknown'
        );
        slotsCreated++;
        console.log(`✅ VALIDATION PAGE - Created slot:`, {
          id: newSlot.id,
          date: dateStr,
          employeeId: leave.employeeId,
          employeeName: leave.employeeName,
          shift: schedule.shift,
          status: newSlot.status
        });
      } else {
        console.log(`⚠️ Skipped ${dateStr}: ${schedule?.shift || 'No schedule'}`);
      }
    });
    
    console.log(`🎯 VALIDATION PAGE - Total slots created: ${slotsCreated}`);
    
    toast.success('Leave Approved!', {
      description: `${leave.employeeName}'s ${leave.type} request has been approved. ${slotsCreated} shift swap slots created.`
    });
    
    // ✅ AUDIT LOG - Leave Validated/Approved
    const auditUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    addAuditLog(
      auditUser.username || 'hr001',
      auditUser.role || 'HR',
      AUDIT_ACTIONS.LEAVE_VALIDATED,
      AUDIT_MODULES.LEAVE_MANAGEMENT,
      `Validated and approved leave request ${leave.id} - Employee: ${leave.employeeName}, Type: ${leave.type}, Duration: ${leave.days} days (${leave.startDate} to ${leave.endDate}). Created ${slotsCreated} shift swap slots.`,
      { requestId: leave.id, employeeId: leave.employeeId, leaveType: leave.type, days: leave.days, slotsCreated }
    );
    
    loadAllRequests();
  };

  const handleRejectLeave = (leave: LeaveRequest) => {
    // ✅ Open rejection reason modal instead of immediately rejecting
    setRejectLeaveRequest(leave);
    setRejectionReason('');
    setShowRejectModal(true);
  };
  
  // ✅ NEW: Handle Rejection with Reason
  const handleConfirmReject = () => {
    if (!rejectLeaveRequest) return;
    
    if (!rejectionReason.trim()) {
      toast.error('Rejection Reason Required', {
        description: 'Please provide a reason for rejecting this leave request.'
      });
      return;
    }
    
    const reviewer = currentUser?.fullName || 'HR';
    // ✅ FIX: Handle case where there's no previous reviewer (avoid "undefined / HR")
    const reviewedByText = rejectLeaveRequest.reviewedBy 
      ? `${rejectLeaveRequest.reviewedBy} / ${reviewer} (HR Rejected)`
      : `${reviewer} (HR Rejected)`;
    
    updateLeaveRequest(rejectLeaveRequest.id, { 
      status: 'rejected',
      reviewedBy: reviewedByText,
      rejectionReason: rejectionReason.trim()
    });
    
    toast.error('Leave Rejected', {
      description: 'Employee and supervisor will be notified.'
    });
    
    // ✅ AUDIT LOG - Leave Rejected
    const auditUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    addAuditLog(
      auditUser.username || 'hr001',
      auditUser.role || 'HR',
      AUDIT_ACTIONS.LEAVE_REJECTED,
      AUDIT_MODULES.LEAVE_MANAGEMENT,
      `Rejected leave request ${rejectLeaveRequest.id} - Employee: ${rejectLeaveRequest.employeeName}, Type: ${rejectLeaveRequest.type}, Duration: ${rejectLeaveRequest.days} days, Reason: ${rejectionReason}`,
      { requestId: rejectLeaveRequest.id, employeeId: rejectLeaveRequest.employeeId, leaveType: rejectLeaveRequest.type, days: rejectLeaveRequest.days, rejectionReason }
    );
    
    // Close modal and reset
    setShowRejectModal(false);
    setRejectLeaveRequest(null);
    setRejectionReason('');
    
    loadAllRequests();
  };
  
  // ✅ PHASE 1B: Handle Override Modal Approval
  const handleOverrideApprove = () => {
    if (!overrideLeaveRequest) return;
    
    if (!overrideReason.trim()) {
      toast.error('Justification Required', {
        description: 'Please provide a reason for overriding the daily leave limit.'
      });
      return;
    }
    
    // Approve with override
    handleValidateLeave(overrideLeaveRequest, true, overrideReason);
    
    // ✅ AUDIT LOG - Override Approval
    const auditUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    addAuditLog(
      auditUser.username || 'hr001',
      auditUser.role || 'HR',
      'Leave Override Approved',
      AUDIT_MODULES.LEAVE_MANAGEMENT,
      `Overrode daily leave limit for request ${overrideLeaveRequest.id} - Employee: ${overrideLeaveRequest.employeeName}, Justification: ${overrideReason}`,
      { requestId: overrideLeaveRequest.id, employeeId: overrideLeaveRequest.employeeId, overrideReason }
    );
    
    // ✅ PHASE 1D: NOTIFY OVERRIDE USAGE
    const allUsers = getAllUsers();
    const employee = allUsers.find(u => u.id === overrideLeaveRequest.employeeId);
    if (employee?.department) {
      notifyHROverride(
        currentUser?.id || auditUser.username,
        currentUser?.fullName || auditUser.role,
        overrideLeaveRequest.employeeName,
        employee.department,
        overrideLeaveRequest.startDate,
        overrideReason
      );
    }
    
    toast.success('Leave Approved with Override', {
      description: 'Daily limit exceeded but approved by HR.',
      duration: 5000
    });
    
    // Close modal
    setShowOverrideModal(false);
    setOverrideLeaveRequest(null);
    setOverrideReason('');
  };
  
  // ✅ PHASE 1B: Handle Override Modal Rejection
  const handleOverrideReject = () => {
    if (!overrideLeaveRequest) return;
    
    handleRejectLeave(overrideLeaveRequest);
    
    toast.info('Override Cancelled', {
      description: 'Leave request rejected due to daily leave limit.'
    });
    
    // Close modal
    setShowOverrideModal(false);
    setOverrideLeaveRequest(null);
    setOverrideReason('');
  };

  const handleValidateOT = (ot: OvertimeRequest) => {
    const reviewer = currentUser?.fullName || 'HR';
    const today = new Date().toISOString().split('T')[0];
    
    // ✅ UPDATED: HR is final approver - set status to 'approved'
    updateOvertimeRequest(ot.id, { 
      status: 'approved', // ✅ Status = APPROVED (HR approved - final)
      reviewedBy: reviewer, // ✅ HR reviewer name
      reviewDate: today // ✅ HR approval date
    });
    
    toast.success('Overtime Approved!', {
      description: `${ot.employeeName}'s OT (${ot.hours}hrs @ ₱${ot.rate.toFixed(2)}/hr = ₱${ot.estimatedPay.toFixed(2)}) has been approved.`
    });
    
    // ✅ AUDIT LOG - Overtime Approved
    const auditUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    addAuditLog(
      auditUser.username || 'hr001',
      auditUser.role || 'HR',
      AUDIT_ACTIONS.OVERTIME_APPROVED,
      AUDIT_MODULES.OVERTIME,
      `Approved overtime request ${ot.id} - Employee: ${ot.employeeName}, Hours: ${ot.hours}, Est. Pay: ₱${ot.estimatedPay.toFixed(2)}, Date: ${ot.date}`,
      { requestId: ot.id, employeeId: ot.employeeId, hours: ot.hours, estimatedPay: ot.estimatedPay }
    );
    
    loadAllRequests();
  };

  const handleRejectOT = (ot: OvertimeRequest) => {
    const reviewer = currentUser?.fullName || 'HR';
    // ✅ FIX: Handle case where there's no previous reviewer (avoid "undefined / HR")
    const reviewedByText = ot.reviewedBy 
      ? `${ot.reviewedBy} / ${reviewer} (HR Rejected)`
      : `${reviewer} (HR Rejected)`;
    
    updateOvertimeRequest(ot.id, { 
      status: 'rejected',
      reviewedBy: reviewedByText
    });
    
    toast.error('Overtime Rejected', {
      description: 'Employee and supervisor will be notified.'
    });
    
    // ✅ AUDIT LOG - Overtime Rejected
    const auditUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    addAuditLog(
      auditUser.username || 'hr001',
      auditUser.role || 'HR',
      AUDIT_ACTIONS.OVERTIME_REJECTED,
      AUDIT_MODULES.OVERTIME,
      `Rejected overtime request ${ot.id} - Employee: ${ot.employeeName}, Hours: ${ot.hours}, Date: ${ot.date}`,
      { requestId: ot.id, employeeId: ot.employeeId, hours: ot.hours }
    );
    
    loadAllRequests();
  };

  const handleDeleteHistory = (request: any, category: 'profile' | 'leave' | 'overtime') => {
    let deleted = false;
    
    if (category === 'profile') {
      deleted = deleteProfileUpdateRequest(request.id);
    } else if (category === 'leave') {
      deleted = deleteLeaveRequest(request.id);
    } else if (category === 'overtime') {
      deleted = deleteOvertimeRequest(request.id);
    }
    
    if (deleted) {
      toast.success('History Deleted', {
        description: `${request.employeeName}'s ${category} request has been removed from history.`
      });
      
      // ✅ AUDIT LOG - History Deleted
      const auditUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
      addAuditLog(
        auditUser.username || 'hr001',
        auditUser.role || 'HR',
        'Delete History',
        category === 'profile' ? AUDIT_MODULES.PROFILE : category === 'leave' ? AUDIT_MODULES.LEAVE_MANAGEMENT : AUDIT_MODULES.OVERTIME,
        `Deleted ${category} history record ${request.id} - Employee: ${request.employeeName}`,
        { requestId: request.id, employeeId: request.employeeId, category }
      );
      
      loadAllRequests();
    } else {
      toast.error('Delete Failed', {
        description: 'Could not delete history record.'
      });
    }
  };

  const pendingProfile = profileUpdates.length;
  const pendingLeave = leaveValidations.length;
  const pendingOT = overtimeValidations.length;
  const totalPending = pendingProfile + pendingLeave + pendingOT;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-white mb-2">Pending Request</h2>
        <p className="text-gray-400">Review and approve employee requests (HR is final approver)</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="dashboard-card bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Total Pending</h4>
            <div className="relative">
              <AlertTriangle className="w-5 h-5 text-purple-400" />
              {totalPending > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center text-[9px] font-bold text-white">
                  {totalPending}
                </span>
              )}
            </div>
          </div>
          <p className="text-3xl text-purple-400">{totalPending}</p>
          <p className="text-gray-400 text-sm mt-1">Requires validation</p>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Profile Updates</h4>
            <div className="relative">
              <User className="w-5 h-5 text-blue-400" />
              {pendingProfile > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center text-[9px] font-bold text-white">
                  {pendingProfile}
                </span>
              )}
            </div>
          </div>
          <p className="text-3xl text-blue-400">{pendingProfile}</p>
          <p className="text-gray-400 text-sm mt-1">Update requests</p>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Leave Requests</h4>
            <div className="relative">
              <FileText className="w-5 h-5 text-green-400" />
              {pendingLeave > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center text-[9px] font-bold text-white">
                  {pendingLeave}
                </span>
              )}
            </div>
          </div>
          <p className="text-3xl text-green-400">{pendingLeave}</p>
          <p className="text-gray-400 text-sm mt-1">Awaiting approval</p>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Overtime</h4>
            <div className="relative">
              <Clock className="w-5 h-5 text-yellow-400" />
              {pendingOT > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-500 rounded-full flex items-center justify-center text-[9px] font-bold text-white">
                  {pendingOT}
                </span>
              )}
            </div>
          </div>
          <p className="text-3xl text-yellow-400">{pendingOT}</p>
          <p className="text-gray-400 text-sm mt-1">Awaiting approval</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="dashboard-card">
        <div className="flex gap-2 mb-6 border-b border-gray-700">
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-4 py-3 transition-colors relative ${
              activeTab === 'profile' ? 'text-blue-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            Profile Updates
            {pendingProfile > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded-full text-xs">
                {pendingProfile}
              </span>
            )}
            {activeTab === 'profile' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-400"></div>
            )}
          </button>

          <button
            onClick={() => setActiveTab('leave')}
            className={`px-4 py-3 transition-colors relative ${
              activeTab === 'leave' ? 'text-green-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            Leave Validation
            {pendingLeave > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full text-xs">
                {pendingLeave}
              </span>
            )}
            {activeTab === 'leave' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-400"></div>
            )}
          </button>

          <button
            onClick={() => setActiveTab('overtime')}
            className={`px-4 py-3 transition-colors relative ${
              activeTab === 'overtime' ? 'text-yellow-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            Overtime Validation
            {pendingOT > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-yellow-500/20 text-yellow-400 rounded-full text-xs">
                {pendingOT}
              </span>
            )}
            {activeTab === 'overtime' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-yellow-400"></div>
            )}
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-3 transition-colors relative ${
              activeTab === 'history' ? 'text-gray-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            History
            {activeTab === 'history' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-400"></div>
            )}
          </button>
        </div>

        {/* Profile Updates Tab */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            {profileUpdates.length > 0 ? (
              profileUpdates.map((request) => (
                <div key={request.id} className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-start gap-3">
                      <User className="w-5 h-5 text-blue-400 mt-1" />
                      <div>
                        <h4 className="text-white mb-1">{request.employeeName}</h4>
                        <p className="text-gray-400 text-sm">{request.employeeId}</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/30 rounded-full text-sm">
                      {request.field}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="p-3 bg-red-500/10 rounded border border-red-500/30">
                      <p className="text-gray-400 text-xs mb-1">Current Value</p>
                      <p className="text-white">{request.currentValue}</p>
                    </div>
                    <div className="p-3 bg-green-500/10 rounded border border-green-500/30">
                      <p className="text-gray-400 text-xs mb-1">New Value</p>
                      <p className="text-white">{request.newValue}</p>
                    </div>
                  </div>

                  <div className="mb-4 p-3 bg-gray-900/50 rounded">
                    <p className="text-gray-400 text-sm mb-1">Reason:</p>
                    <p className="text-white">{request.reason}</p>
                  </div>

                  {/* ✅ SPECIAL DISPLAY: Married Female Name Change */}
                  {request.field === 'civilStatus' && request.newValue === 'Married' && (request as any).newMiddleName && (request as any).newLastName && (
                    <div className="mb-4 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                      <div className="flex items-start gap-2 mb-3">
                        <FileEdit className="w-4 h-4 text-blue-400 mt-0.5" />
                        <div>
                          <p className="text-blue-400 font-medium text-sm">Automatic Name Change (Philippine Law)</p>
                          <p className="text-gray-400 text-xs">Maiden surname becomes new middle name</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-2 bg-green-500/10 border border-green-500/30 rounded">
                          <p className="text-gray-400 text-xs mb-1">New Middle Name</p>
                          <p className="text-green-400 font-medium">{(request as any).newMiddleName}</p>
                        </div>
                        <div className="p-2 bg-blue-500/10 border border-blue-500/30 rounded">
                          <p className="text-gray-400 text-xs mb-1">New Last Name</p>
                          <p className="text-blue-400 font-medium">{(request as any).newLastName}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApproveProfile(request)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-400 rounded-lg transition-colors border border-green-500/30"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Approve Update
                    </button>
                    <button
                      onClick={() => handleRejectProfile(request)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/30"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-gray-500">
                <User className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No pending profile updates</p>
              </div>
            )}
          </div>
        )}

        {/* Leave Validation Tab */}
        {activeTab === 'leave' && (
          <div className="space-y-4">
            {leaveValidations.length > 0 ? (
              leaveValidations.map((leave) => {
                const colors = getLeaveTypeColor(leave.type);
                
                // ✅ PHASE 1B: Generate HR Recommendation
                const recommendation = generateHRRecommendation(leave);
                const availability = checkMultipleDatesAvailability(leave.startDate, leave.endDate, leave.employeeId);
                
                // Recommendation badge styling
                const recommendationBadge = 
                  recommendation.recommendation === 'approve' ? {
                    bg: 'bg-green-500/10',
                    text: 'text-green-400',
                    border: 'border-green-500/30',
                    icon: '🟢',
                    label: 'Recommended: Approve'
                  } :
                  recommendation.recommendation === 'review' ? {
                    bg: 'bg-yellow-500/10',
                    text: 'text-yellow-400',
                    border: 'border-yellow-500/30',
                    icon: '🟡',
                    label: 'Review Required'
                  } : {
                    bg: 'bg-red-500/10',
                    text: 'text-red-400',
                    border: 'border-red-500/30',
                    icon: '🔴',
                    label: 'Recommended: Reject'
                  };
                
                return (
                  <div 
                    key={leave.id} 
                    className={`p-4 bg-gray-800/50 rounded-lg border-2 ${colors.cardBorder}`}
                  >
                    {/* ✅ COMPACT HEADER: Employee Info + Leave Type + Shift Stats */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-start gap-3">
                        <FileText className={`w-5 h-5 ${colors.icon} mt-1`} />
                        <div>
                          <h4 className="text-white font-semibold mb-1">{leave.employeeName}</h4>
                          <p className="text-gray-400 text-sm">{leave.employeeId}</p>
                        </div>
                      </div>
                      
                      {/* RIGHT SIDE: Leave Type Badge + Per Shift (Compact) */}
                      <div className="flex items-start gap-3">
                        {/* Per Shift Stats - Compact Version */}
                        {(() => {
                          const employeeDept = getAllUsers().find(u => u.id === leave.employeeId)?.department;
                          if (!employeeDept) return null;
                          const deptStats = getDepartmentLeaveStats(employeeDept, leave.startDate);
                          
                          if (deptStats.dayShift && deptStats.nightShift) {
                            return (
                              <div className="text-right text-xs text-gray-400">
                                <div>Day: {deptStats.dayShift.approved}/{deptStats.dayShift.limit}</div>
                                <div>Night: {deptStats.nightShift.approved}/{deptStats.nightShift.limit}</div>
                              </div>
                            );
                          }
                          return null;
                        })()}
                        
                        <span className={`px-3 py-1 ${colors.bg} ${colors.text} border ${colors.border} rounded-full text-sm font-medium`}>
                          {leave.type}
                        </span>
                      </div>
                    </div>

                    {/* ✅ DATE RANGE: Below Leave Type */}
                    <div className="mb-3 text-sm text-gray-300">
                      <span className="text-gray-400">Start:</span> {leave.startDate} 
                      <span className="mx-2">→</span> 
                      <span className="text-gray-400">End:</span> {leave.endDate}
                    </div>

                    {/* ✅ HIGHLIGHTED: Duration */}
                    <div className="mb-3 p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-orange-400" />
                        <span className="text-orange-400 text-sm font-medium">Duration:</span>
                        <span className={`font-bold ${colors.text}`}>{leave.days} day(s)</span>
                      </div>
                    </div>

                    {/* ✅ HIGHLIGHTED: Reason */}
                    <div className="mb-3 p-3 bg-gray-900/50 border border-gray-700 rounded-lg">
                      <p className="text-gray-400 text-xs mb-1">Reason:</p>
                      <p className="text-white font-medium">{leave.reason}</p>
                    </div>
                    
                    {/* ✅ ATTACHMENTS DISPLAY */}
                    {leave.attachments && leave.attachments.length > 0 && (
                      <div className="mb-4 p-3 bg-blue-500/5 border border-blue-500/30 rounded-lg">
                        <div className="flex items-center gap-2 mb-3">
                          <FileText className="w-4 h-4 text-blue-400" />
                          <p className="text-sm font-medium text-blue-400">
                            Supporting Documents ({leave.attachments.length}) - Click to preview
                          </p>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {leave.attachments.map((file, index) => (
                            <button
                              key={file.id}
                              onClick={() => {
                                setPreviewFiles(leave.attachments!);
                                setPreviewInitialIndex(index);
                                setShowPreviewModal(true);
                              }}
                              className="flex items-center gap-2 p-2.5 bg-gray-800/50 hover:bg-blue-500/20 border border-gray-700 hover:border-blue-500/50 rounded-lg transition-colors group text-left"
                              title={`Click to preview ${file.fileName}`}
                            >
                              <FileText className="w-4 h-4 text-blue-400 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs text-white truncate group-hover:text-blue-400 transition-colors">
                                  {file.fileName}
                                </p>
                                <p className="text-[10px] text-gray-500">
                                  {(file.fileSize / 1024).toFixed(0)} KB
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* ✅ REMOVED: Department Statistics Section - Client Request */}
                    {/* Keep only essential information: Reason, Duration, Attachments */}

                    {/* ✅ ACTION BUTTONS */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleValidateLeave(leave)}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-400 rounded-lg transition-colors border border-green-500/30"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Validate & Apply to System
                      </button>
                      <button
                        onClick={() => handleRejectLeave(leave)}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/30"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 text-gray-500">
                <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No pending leave validations</p>
              </div>
            )}
          </div>
        )}

        {/* Overtime Validation Tab */}
        {activeTab === 'overtime' && (
          <div className="space-y-4">
            {overtimeValidations.length > 0 ? (
              overtimeValidations.map((ot) => (
                <div key={ot.id} className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-start gap-3">
                      <Clock className="w-5 h-5 text-yellow-400 mt-1" />
                      <div>
                        <h4 className="text-white mb-1">{ot.employeeName}</h4>
                        <p className="text-gray-400 text-sm">{ot.employeeId}</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-yellow-500/10 text-yellow-400 border border-yellow-500/30 rounded-full text-sm">
                      {ot.type}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-4 mb-4 p-3 bg-gray-900/50 rounded">
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Date</p>
                      <p className="text-white text-sm">{ot.date}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Hours</p>
                      <p className="text-white text-sm">{ot.hours} hrs</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Estimated Pay</p>
                      <p className="text-white text-sm">₱{ot.estimatedPay.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Reason</p>
                      <p className="text-white text-sm">{ot.reason}</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleValidateOT(ot)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-400 rounded-lg transition-colors border border-green-500/30"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Validate & Apply to System
                    </button>
                    <button
                      onClick={() => handleRejectOT(ot)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/30"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No pending overtime validations</p>
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            {/* Summary Cards - Clickable for Filtering */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div 
                onClick={() => setHistoryFilter(historyFilter === 'profile' ? 'all' : 'profile')}
                className={`dashboard-card cursor-pointer transition-all hover:scale-[1.02] ${
                  historyFilter === 'profile' 
                    ? 'bg-gradient-to-br from-blue-500/20 to-blue-600/10 border-blue-500/70 ring-2 ring-blue-500/50 shadow-lg shadow-blue-500/20' 
                    : 'bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20 hover:border-blue-500/40 hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-white font-semibold">👤 Profile Updates</h4>
                  <User className={`w-6 h-6 ${historyFilter === 'profile' ? 'text-blue-300' : 'text-blue-400'}`} />
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-4xl font-bold text-blue-400">{historyRequests.profile.length}</p>
                  <p className="text-gray-400 text-sm">records</p>
                </div>
                <p className="text-gray-400 text-xs mt-2 uppercase tracking-wide">Processed</p>
                {historyFilter === 'profile' && (
                  <div className="mt-3 pt-3 border-t border-blue-500/30">
                    <p className="text-blue-300 text-xs">✓ Currently filtering</p>
                  </div>
                )}
              </div>

              <div 
                onClick={() => setHistoryFilter(historyFilter === 'leave' ? 'all' : 'leave')}
                className={`dashboard-card cursor-pointer transition-all hover:scale-[1.02] ${
                  historyFilter === 'leave' 
                    ? 'bg-gradient-to-br from-green-500/20 to-green-600/10 border-green-500/70 ring-2 ring-green-500/50 shadow-lg shadow-green-500/20' 
                    : 'bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20 hover:border-green-500/40 hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-white font-semibold">📋 Leave Requests</h4>
                  <FileText className={`w-6 h-6 ${historyFilter === 'leave' ? 'text-green-300' : 'text-green-400'}`} />
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-4xl font-bold text-green-400">{historyRequests.leave.length}</p>
                  <p className="text-gray-400 text-sm">records</p>
                </div>
                <p className="text-gray-400 text-xs mt-2 uppercase tracking-wide">Processed</p>
                {historyFilter === 'leave' && (
                  <div className="mt-3 pt-3 border-t border-green-500/30">
                    <p className="text-green-300 text-xs">✓ Currently filtering</p>
                  </div>
                )}
              </div>

              <div 
                onClick={() => setHistoryFilter(historyFilter === 'overtime' ? 'all' : 'overtime')}
                className={`dashboard-card cursor-pointer transition-all hover:scale-[1.02] ${
                  historyFilter === 'overtime' 
                    ? 'bg-gradient-to-br from-yellow-500/20 to-yellow-600/10 border-yellow-500/70 ring-2 ring-yellow-500/50 shadow-lg shadow-yellow-500/20' 
                    : 'bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 border-yellow-500/20 hover:border-yellow-500/40 hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-white font-semibold">⏰ Overtime</h4>
                  <Clock className={`w-6 h-6 ${historyFilter === 'overtime' ? 'text-yellow-300' : 'text-yellow-400'}`} />
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-4xl font-bold text-yellow-400">{historyRequests.overtime.length}</p>
                  <p className="text-gray-400 text-sm">records</p>
                </div>
                <p className="text-gray-400 text-xs mt-2 uppercase tracking-wide">Processed</p>
                {historyFilter === 'overtime' && (
                  <div className="mt-3 pt-3 border-t border-yellow-500/30">
                    <p className="text-yellow-300 text-xs">✓ Currently filtering</p>
                  </div>
                )}
              </div>
            </div>

            {/* Historical Requests List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white">Recent History</h3>
                {historyFilter !== 'all' && (
                  <button
                    onClick={() => setHistoryFilter('all')}
                    className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition-colors"
                  >
                    Clear Filter
                  </button>
                )}
              </div>

              {/* All Historical Requests Combined */}
              {[
                ...historyRequests.leave.map(r => ({ ...r, type: r.type || 'Leave', category: 'leave' })),
                ...historyRequests.overtime.map(r => ({ ...r, type: 'Overtime', category: 'overtime' })),
                ...historyRequests.profile.map(r => ({ ...r, type: 'Profile Update', category: 'profile' }))
              ]
                .filter((request: any) => {
                  if (historyFilter === 'all') return true;
                  return request.category === historyFilter;
                })
                .sort((a: any, b: any) => {
                  const dateA = new Date(a.reviewDate || a.submittedDate || '').getTime();
                  const dateB = new Date(b.reviewDate || b.submittedDate || '').getTime();
                  return dateB - dateA;
                })
                .slice(0, 20)
                .map((request: any, index) => {
                  // ✅ GET CATEGORY-SPECIFIC COLORS
                  const categoryColors = request.category === 'leave' 
                    ? getLeaveTypeColor(request.type || 'Leave')
                    : request.category === 'overtime'
                    ? { bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', text: 'text-yellow-400', label: '⏰ Overtime' }
                    : { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400', label: '👤 Profile Update' };
                  
                  const statusColors = request.status === 'validated' || request.status === 'approved'
                    ? { bg: 'bg-green-500/10', border: 'border-green-500/50', text: 'text-green-400', icon: '✅' }
                    : { bg: 'bg-red-500/10', border: 'border-red-500/50', text: 'text-red-400', icon: '❌' };
                  
                  return (
                    <div
                      key={`${request.category}-${request.id}-${index}`}
                      className={`p-5 rounded-lg border-l-4 ${categoryColors.border} ${categoryColors.bg} border border-gray-700/50 hover:border-gray-600/50 transition-all`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          {/* ✅ ENHANCED BADGES WITH ICONS */}
                          <div className="flex items-center gap-2 mb-3">
                            <span
                              className={`px-3 py-1.5 rounded-full text-xs font-medium border-2 ${categoryColors.border} ${categoryColors.bg} ${categoryColors.text}`}
                            >
                              {categoryColors.label}
                            </span>
                            <span
                              className={`px-3 py-1.5 rounded-full text-xs font-medium border-2 ${statusColors.border} ${statusColors.bg} ${statusColors.text}`}
                            >
                              {statusColors.icon} {request.status === 'validated' ? 'Validated' : request.status === 'approved' ? 'Approved' : 'Rejected'}
                            </span>
                          </div>
                          
                          {/* ✅ EMPLOYEE INFO WITH BETTER TYPOGRAPHY */}
                          <div className="flex items-center gap-3 mb-3">
                            <h4 className="text-white font-semibold text-lg">{request.employeeName}</h4>
                            <span className="px-2 py-1 bg-gray-700/50 text-gray-300 rounded text-xs font-mono">{request.employeeId}</span>
                          </div>

                          {/* ✅ REQUEST DETAILS WITH BETTER FORMATTING */}
                          {request.category === 'leave' && (
                            <div className="bg-gray-900/50 p-3 rounded-lg mb-2 border border-gray-700/30">
                              <p className="text-gray-200 text-sm font-medium mb-1">
                                📅 {request.startDate} to {request.endDate} <span className="text-gray-400">({request.days} day{request.days > 1 ? 's' : ''})</span>
                              </p>
                              <p className="text-gray-400 text-sm">
                                <span className="text-gray-500">Reason:</span> {request.reason}
                              </p>
                            </div>
                          )}
                          {request.category === 'overtime' && (
                            <div className="bg-gray-900/50 p-3 rounded-lg mb-2 border border-gray-700/30">
                              <p className="text-gray-200 text-sm font-medium mb-1">
                                📅 {request.date}
                              </p>
                              <p className="text-gray-400 text-sm">
                                <span className="text-gray-500">Hours:</span> {request.hours}h • <span className="text-yellow-400 font-medium">₱{request.estimatedPay.toFixed(2)}</span>
                              </p>
                            </div>
                          )}
                          {request.category === 'profile' && (
                            <div className="bg-gray-900/50 p-3 rounded-lg mb-2 border border-gray-700/30">
                              <p className="text-gray-400 text-sm mb-1">
                                <span className="text-gray-500">Field:</span> <span className="text-white font-medium">{request.field}</span>
                              </p>
                              <p className="text-gray-400 text-sm">
                                <span className="text-red-400/70">{request.currentValue}</span> → <span className="text-green-400 font-medium">{request.newValue}</span>
                              </p>
                            </div>
                          )}

                          {/* ✅ REVIEWER INFO */}
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Shield className="w-3 h-3" />
                            <span>Reviewed by: <span className="text-gray-400 font-medium">{request.reviewedBy || 'HR'}</span></span>
                          </div>
                        </div>
                        
                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeleteHistory(request, request.category)}
                          className="ml-4 p-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-all border border-red-500/30 hover:border-red-500/50"
                          title="Delete History"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}

              {[...historyRequests.leave, ...historyRequests.overtime, ...historyRequests.profile].length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No history records found</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* ✅ PHASE 1B: Override Modal */}
      {showOverrideModal && overrideLeaveRequest && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-gray-800 border border-orange-500/50 rounded-lg p-6 max-w-2xl w-full mx-4 shadow-2xl">
            <div className="flex items-start gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-orange-400 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-white text-xl font-semibold mb-1">⚠️ Daily Leave Limit Exceeded</h3>
                <p className="text-gray-400 text-sm">
                  Override required to approve this leave request
                </p>
              </div>
            </div>
            
            {/* Leave Details */}
            <div className="bg-gray-900/50 p-4 rounded-lg mb-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-400 text-xs mb-1">Employee</p>
                  <p className="text-white font-medium">{overrideLeaveRequest.employeeName}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Leave Type</p>
                  <p className="text-white">{overrideLeaveRequest.type}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Period</p>
                  <p className="text-white">{overrideLeaveRequest.startDate} to {overrideLeaveRequest.endDate}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Duration</p>
                  <p className="text-white">{overrideLeaveRequest.days} day(s)</p>
                </div>
              </div>
            </div>
            
            {/* Availability Breakdown */}
            <div className="mb-4">
              <p className="text-gray-400 text-sm mb-2">📊 Manpower Impact:</p>
              <div className="space-y-2">
                {checkMultipleDatesAvailability(
                  overrideLeaveRequest.startDate,
                  overrideLeaveRequest.endDate,
                  overrideLeaveRequest.employeeId
                ).map((avail, idx) => (
                  <div key={idx} className={`p-3 rounded-lg border ${
                    avail.status === 'full' 
                      ? 'bg-red-500/10 border-red-500/30' 
                      : 'bg-orange-500/10 border-orange-500/30'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="text-white text-sm">{avail.date}</span>
                      <span className={avail.status === 'full' ? 'text-red-400' : 'text-orange-400'}>
                        {avail.approvedCount}/{avail.dailyLimit} approved • {avail.remainingSlots} left ({avail.percentage}%)
                      </span>
                    </div>
                    {avail.shift && avail.shiftLimit && (
                      <p className="text-gray-400 text-xs mt-1">
                        {avail.shift} Shift: {avail.shiftApprovedCount}/{avail.shiftLimit}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
            
            {/* Override Justification */}
            <div className="mb-6">
              <label className="block text-sm text-gray-400 mb-2">
                Override Justification <span className="text-red-400">*</span>
              </label>
              <textarea
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Explain why you are approving this leave despite the daily limit being reached..."
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 resize-none"
                rows={4}
                required
              />
              <p className="text-gray-500 text-xs mt-1">
                This justification will be logged in the audit trail.
              </p>
            </div>
            
            {/* Warning */}
            <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3 mb-6">
              <p className="text-orange-400 text-sm">
                ⚠️ <strong>Warning:</strong> Approving this request may result in insufficient manpower for the selected dates. 
                Ensure adequate coverage before proceeding.
              </p>
            </div>
            
            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={handleOverrideApprove}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-500/10 hover:bg-green-500/20 text-green-400 rounded-lg transition-colors border border-green-500/30 font-medium"
              >
                <CheckCircle className="w-5 h-5" />
                Approve with Override
              </button>
              <button
                onClick={handleOverrideReject}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/30 font-medium"
              >
                <XCircle className="w-5 h-5" />
                Reject Request
              </button>
              <button
                onClick={() => {
                  setShowOverrideModal(false);
                  setOverrideLeaveRequest(null);
                  setOverrideReason('');
                }}
                className="px-4 py-3 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* ✅ REJECTION REASON MODAL */}
      {showRejectModal && rejectLeaveRequest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-white mb-4">Reject Leave Request</h3>
            
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
              <p className="text-sm text-gray-400 mb-1">Employee:</p>
              <p className="text-white font-medium">{rejectLeaveRequest.employeeName}</p>
              <p className="text-sm text-gray-400 mt-2 mb-1">Leave Type:</p>
              <p className="text-white">{rejectLeaveRequest.type}</p>
              <p className="text-sm text-gray-400 mt-2 mb-1">Duration:</p>
              <p className="text-white">{rejectLeaveRequest.days} day(s)</p>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-2">
                Rejection Reason <span className="text-red-400">*</span>
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Please provide a clear reason for rejecting this leave request..."
                className="w-full px-3 py-2 bg-gray-900/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-red-500/50 resize-none"
                rows={4}
                autoFocus
              />
              <p className="text-xs text-gray-500 mt-1">
                This reason will be visible to the employee.
              </p>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectLeaveRequest(null);
                  setRejectionReason('');
                }}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                disabled={!rejectionReason.trim()}
                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* ✅ FILE PREVIEW MODAL */}
      {showPreviewModal && previewFiles.length > 0 && (
        <FilePreviewModal
          files={previewFiles}
          initialIndex={previewInitialIndex}
          onClose={() => setShowPreviewModal(false)}
        />
      )}
    </div>
  );
}

export default ValidationPage;
