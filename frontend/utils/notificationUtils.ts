/**
 * NOTIFICATION UTILITY
 * Centralized notification badge counter for all dashboards
 */

import {
  getAllLeaveRequests,
  getAllOvertimeRequests,
  getAllProfileUpdateRequests,
  getAllScheduleRequests,
  getAllAttendanceCorrectionRequests
} from './requestStorage';

export interface NotificationCounts {
  hr: number;
  admin: number;
  accounting: number;
  employee: {
    leave: number;
    overtime: number;
    profile: number;
  };
}

/**
 * Get all notification counts for all roles
 */
export const getAllNotificationCounts = (): NotificationCounts => {
  // Profile Update Requests (HR/Admin)
  const profileReqs = getAllProfileUpdateRequests().filter(r => r.status === 'pending');
  
  // Leave Requests (HR/Admin - pending)
  const leaveReqs = getAllLeaveRequests().filter(r => r.status === 'pending');
  
  // Overtime Requests (HR/Admin - pending)
  const otReqs = getAllOvertimeRequests().filter(r => r.status === 'pending');
  
  // Schedule Change Requests (HR/Admin - pending)
  const scheduleReqs = getAllScheduleRequests().filter(r => r.status === 'pending');
  
  // Attendance Correction Requests (Accounting - hr-approved)
  const attendanceReqs = getAllAttendanceCorrectionRequests().filter(r => 
    r.status === 'hr-approved' && r.reviewedBy
  );
  
  // Leave requests for accounting (approved by HR, waiting for final validation)
  const accountingLeaveReqs = getAllLeaveRequests().filter(req => 
    (req.status === 'approved' || req.status === 'validated') && req.reviewedBy
  );

  // Check if user has viewed accounting section
  const viewedTimestamp = localStorage.getItem('accounting_leaveOT_lastViewed');
  let unviewedAccountingLeaves = accountingLeaveReqs;
  let unviewedAccountingAttendance = attendanceReqs;
  
  if (viewedTimestamp) {
    const lastViewedDate = new Date(viewedTimestamp);
    
    unviewedAccountingLeaves = accountingLeaveReqs.filter(req => {
      const submittedDate = new Date(req.reviewDate || req.submittedDate);
      return submittedDate > lastViewedDate;
    });
    
    unviewedAccountingAttendance = attendanceReqs.filter(req => {
      const submittedDate = new Date(req.reviewDate || req.submittedDate);
      return submittedDate > lastViewedDate;
    });
  }

  // HR & Admin count (all pending requests)
  const hrAdminCount = profileReqs.length + leaveReqs.length + otReqs.length + scheduleReqs.length;

  // Accounting count (only unviewed items)
  const accountingCount = unviewedAccountingLeaves.length + unviewedAccountingAttendance.length;

  return {
    hr: hrAdminCount,
    admin: hrAdminCount,
    accounting: accountingCount,
    employee: {
      leave: 0, // Will be calculated per employee
      overtime: 0, // Will be calculated per employee
      profile: 0, // Will be calculated per employee
    }
  };
};

/**
 * Get notification count for specific employee
 */
export const getEmployeeNotificationCount = (employeeId: string) => {
  const leaveReqs = getAllLeaveRequests().filter(
    r => r.employeeId === employeeId && r.status === 'pending'
  );
  
  const otReqs = getAllOvertimeRequests().filter(
    r => r.employeeId === employeeId && r.status === 'pending'
  );
  
  const profileReqs = getAllProfileUpdateRequests().filter(
    r => r.employeeId === employeeId && r.status === 'pending'
  );

  return {
    leave: leaveReqs.length,
    overtime: otReqs.length,
    profile: profileReqs.length,
    total: leaveReqs.length + otReqs.length + profileReqs.length
  };
};

/**
 * Emit notification update event (for real-time updates)
 */
export const emitNotificationUpdate = () => {
  const event = new CustomEvent('notificationUpdate', {
    detail: getAllNotificationCounts()
  });
  window.dispatchEvent(event);
  console.log('🔔 Notification update emitted');
};

/**
 * Subscribe to notification updates
 */
export const subscribeToNotifications = (
  callback: (counts: NotificationCounts) => void
): (() => void) => {
  const handler = (event: any) => {
    callback(event.detail);
  };
  
  window.addEventListener('notificationUpdate', handler);
  
  // Return unsubscribe function
  return () => {
    window.removeEventListener('notificationUpdate', handler);
  };
};

/**
 * Mark accounting section as viewed
 */
export const markAccountingViewed = () => {
  localStorage.setItem('accounting_leaveOT_lastViewed', new Date().toISOString());
  emitNotificationUpdate();
};

/**
 * Get formatted notification badge display
 */
export const formatNotificationBadge = (count: number): string | undefined => {
  if (count === 0) return undefined;
  if (count > 99) return '99+';
  return count.toString();
};
