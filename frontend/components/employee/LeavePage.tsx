import { useState, useEffect } from 'react';
import { Calendar, Clock, CheckCircle, XCircle, AlertCircle, Plus, FileText, DollarSign, TrendingDown, Trash2, ChevronLeft, ChevronRight, Users, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { 
  getLeaveRequestsByEmployee, 
  addLeaveRequest, 
  deleteLeaveRequest,
  LeaveRequest 
} from '../../utils/requestStorage';
import { initializePayrollConfig } from '../../utils/initializePayrollConfig';
import { migrateGenderData } from '../../utils/userStorage'; // ✅ IMPORT MIGRATION
import { 
  getSystemDate, 
  formatDateYYYYMMDD
} from '../../utils/systemDateStorage'; // ✅ IMPORT DATE FUNCTIONS
import { getEmployeeDayOffs, isEmployeeOffOnDay } from '../../utils/dayOffStorage'; // ✅ IMPORT DAY OFF UTILITIES
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger'; // ✅ AUDIT LOGGING
import { 
  checkLeaveAvailability, 
  checkMultipleDatesAvailability,
  validateVacationLeaveRequest,
  LeaveAvailability 
} from '../../utils/leaveLimitChecker'; // ✅ LEAVE LIMIT SYSTEM
import { getLeaveLimitConfig } from '../../utils/leaveLimitConfig'; // ✅ LEAVE LIMIT CONFIG
import { checkAndNotifyLeaveLimit } from '../../utils/leaveLimitNotifications'; // ✅ LEAVE LIMIT NOTIFICATIONS
import FileUploadDropzone, { UploadedFile } from '../common/FileUploadDropzone'; // ✅ FILE UPLOAD COMPONENT
import FilePreviewModal from '../common/FilePreviewModal'; // ✅ FILE PREVIEW MODAL

interface LeaveType {
  id: string;
  name: string;
  isPaid: boolean;
  maxDaysPerYear: number;
  accrualRate?: number;
  requiresApproval: boolean;
  description?: string;
  color: string;
}

// ✅ UTILITY FUNCTION: Count only working days (exclude employee day-offs)
function countWorkingDays(startDateStr: string, endDateStr: string, employeeId: string): number {
  let count = 0;
  const startDate = new Date(startDateStr + 'T00:00:00');
  const endDate = new Date(endDateStr + 'T00:00:00');
  
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  
  let currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const dayOfWeek = currentDate.getDay();
    const dayName = dayNames[dayOfWeek];
    
    // Only count if NOT a day-off
    if (!isEmployeeOffOnDay(employeeId, dayName)) {
      count++;
    }
    
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  return count;
}

function LeavePage() {
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveType, setLeaveType] = useState('');
  const [selectedLeaveCategory, setSelectedLeaveCategory] = useState(''); // Track which card was clicked
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [leaveHistory, setLeaveHistory] = useState<LeaveRequest[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [autoCalculatedDays, setAutoCalculatedDays] = useState<number | null>(null); // ✅ Track auto-calculated days
  const [showImpactWarning, setShowImpactWarning] = useState(false); // ✅ Show impact warning
  const [selectedLeaveBalance, setSelectedLeaveBalance] = useState<number>(0); // ✅ Track available balance for selected leave
  const [approvedLeaveDates, setApprovedLeaveDates] = useState<string[]>([]); // ✅ Track already approved leave dates
  
  // ✅ CALENDAR STATE
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [isSelectingStartDate, setIsSelectingStartDate] = useState(true); // Toggle between start/end selection
  
  // ✅ PHASE 1B: AVAILABILITY TRACKING
  const [dateAvailability, setDateAvailability] = useState<LeaveAvailability[]>([]); // Track availability for selected dates
  const [showAvailabilityWarning, setShowAvailabilityWarning] = useState(false); // Show limit warning
  
  // ✅ FILE ATTACHMENTS FOR SICK LEAVE & EMERGENCY LEAVE
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  
  // ✅ FILE PREVIEW MODAL
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewFiles, setPreviewFiles] = useState<UploadedFile[]>([]);
  const [previewInitialIndex, setPreviewInitialIndex] = useState(0);
  
  // ✅ CALENDAR REFRESH TRIGGER - Force re-render when leaves are deleted/updated
  const [calendarRefreshKey, setCalendarRefreshKey] = useState(0);

  // Load leave types from Payroll Configuration
  useEffect(() => {
    // Initialize payroll config if not exists
    initializePayrollConfig();
    
    const loadLeaveTypes = () => {
      const savedLeaveTypes = localStorage.getItem('payroll_leave_types');
      if (savedLeaveTypes) {
        const types = JSON.parse(savedLeaveTypes);
        
        console.log('🔄 Loading leave types from localStorage:', types);
        
        // ✅ CHECK: Maternity count should be 1 (migration already handled in initializePayrollConfig)
        const maternityCount = types.filter((lt: LeaveType) => 
          lt.name.toLowerCase().includes('maternity')
        ).length;
        
        if (maternityCount !== 1) {
          console.warn(`⚠️ Unexpected maternity count: ${maternityCount}. Expected 1. Re-initializing...`);
          localStorage.removeItem('payroll_leave_types');
          initializePayrollConfig();
          
          // Reload after re-initialization
          const reloadedTypes = localStorage.getItem('payroll_leave_types');
          if (reloadedTypes) {
            setLeaveTypes(JSON.parse(reloadedTypes));
          }
        } else {
          // ✅ Show ALL leave types (both paid and unpaid)
          setLeaveTypes(types);
          console.log('✅ Loaded', types.length, 'leave types. Colors:', types.map((t: LeaveType) => ({ name: t.name, color: t.color })));
        }
      } else {
        // Default leave types if not configured
        console.log('⚠️ No payroll config found, using defaults');
        setLeaveTypes([
          { id: 'vacation', name: 'Vacation Leave', isPaid: true, maxDaysPerYear: 5, color: '#3b82f6', requiresApproval: true, description: 'For rest and recreation' },
          { id: 'sick', name: 'Sick Leave', isPaid: true, maxDaysPerYear: 5, color: '#10b981', requiresApproval: true, description: 'For illness or medical appointments' },
          { id: 'emergency', name: 'Emergency Leave', isPaid: true, maxDaysPerYear: 5, color: '#ef4444', requiresApproval: true, description: 'For unforeseen emergencies' }
        ]);
      }
    };

    // Initial load
    loadLeaveTypes();
    
    // ✅ Listen for updates from Payroll Configuration page (custom event)
    const handlePayrollUpdate = (event: CustomEvent) => {
      if (event.detail?.type === 'leave_types') {
        console.log('🔄 Payroll config updated! Reloading leave types...');
        loadLeaveTypes();
        toast.success('Leave types updated!', { description: 'Changes from Payroll Config have been applied' });
      }
    };
    
    // ✅ ALSO listen for direct localStorage changes (in case of same-window updates)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'payroll_leave_types' && e.newValue) {
        console.log('🔄 localStorage changed! Reloading leave types...');
        loadLeaveTypes();
      }
    };
    
    // ✅ LISTEN FOR EMPLOYEE DATA UPDATES (Real-time refresh when employee info is updated)
    const handleEmployeeDataUpdate = (e: any) => {
      console.log('🔄 Employee data updated - refreshing leave data...', e.detail);
      loadLeaveTypes();
    };
    
    window.addEventListener('payrollConfigUpdated', handlePayrollUpdate as EventListener);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
    
    // Cleanup listeners on unmount
    return () => {
      window.removeEventListener('payrollConfigUpdated', handlePayrollUpdate as EventListener);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
    };
  }, []);

  // Load actual leave requests
  useEffect(() => {
    console.log('\n🔥 === LEAVEPAGE MOUNTED ===');
    
    // ✅ RUN GENDER MIGRATION (only adds gender if missing)
    const migratedCount = migrateGenderData();
    if (migratedCount > 0) {
      console.log(`✅ Migrated gender for ${migratedCount} users`);
    }
    
    // ✅ CRITICAL FIX: ALWAYS get FRESH user data from system_users, NOT from currentUser localStorage
    const storedCurrentUser = localStorage.getItem('currentUser');
    if (storedCurrentUser) {
      const userData = JSON.parse(storedCurrentUser);
      console.log('📦 currentUser from localStorage:', userData);
      console.log('   - Has gender?', userData.gender || 'NO ❌');
      
      // ✅ Get FRESH user from system_users (which has migrated gender)
      const allUsers = localStorage.getItem('system_users');
      if (allUsers) {
        const users = JSON.parse(allUsers);
        const freshUser = users.find((u: any) => u.id === userData.id);
        
        if (freshUser) {
          console.log('✅ Found FRESH user from system_users:', freshUser);
          console.log('   - Fresh user gender:', freshUser.gender || 'STILL MISSING ❌');
          
          // ✅ UPDATE localStorage with fresh user data
          localStorage.setItem('currentUser', JSON.stringify(freshUser));
          
          // ✅ Set state with FRESH user
          setCurrentUser(freshUser);
          loadLeaveRequests(freshUser.id);
          
          console.log(`✅ Updated currentUser state with FRESH data (Gender: ${freshUser.gender})`);
          
          // ✅ LOG ALL FEMALE EMPLOYEES FOR VERIFICATION
          const femaleEmployees = users.filter((u: any) => u.gender === 'Female');
          console.log(`\n👩 FEMALE EMPLOYEES IN SYSTEM (${femaleEmployees.length} total):`);
          femaleEmployees.forEach((emp: any) => {
            console.log(`   - ${emp.fullName} (${emp.id}) - ${emp.role} - Gender: ${emp.gender}`);
          });
          console.log(`\n✅ All ${femaleEmployees.length} female employees should see Maternity Leave card!\n`);
        } else {
          console.error('❌ Could not find user in system_users!');
          // Fallback to old data
          setCurrentUser(userData);
          loadLeaveRequests(userData.id);
        }
      } else {
        console.error('❌ No system_users in localStorage!');
        // Fallback to old data
        setCurrentUser(userData);
        loadLeaveRequests(userData.id);
      }
    } else {
      console.error('❌ No currentUser in localStorage!');
    }
    
    console.log('🔥 === END LEAVEPAGE INIT ===\n');
  }, []);

  const loadLeaveRequests = (employeeId: string) => {
    const requests = getLeaveRequestsByEmployee(employeeId);
    setLeaveHistory(requests);
  };

  // Calculate leave balance based on actual requests
  const calculateLeaveBalance = () => {
    const approved = leaveHistory.filter(req => req.status === 'approved');
    
    const balances: Record<string, { available: number; used: number; total: number; color: string }> = {};
    
    leaveTypes.forEach(lt => {
      const used = approved
        .filter(req => req.type === lt.name)
        .reduce((sum, req) => sum + req.days, 0);
      
      // ✅ Get employee's actual leave credit balance from their record
      let employeeLeaveBalance = lt.maxDaysPerYear; // Default fallback
      
      if (currentUser) {
        // Map leave type name to employee balance field
        if (lt.name.toLowerCase().includes('vacation')) {
          employeeLeaveBalance = currentUser.vacationLeaveBalance ?? lt.maxDaysPerYear;
          console.log(`📊 [VACATION LEAVE] Balance: ${employeeLeaveBalance} (from user: ${currentUser.vacationLeaveBalance}, fallback: ${lt.maxDaysPerYear})`);
        } else if (lt.name.toLowerCase().includes('sick')) {
          employeeLeaveBalance = currentUser.sickLeaveBalance ?? lt.maxDaysPerYear;
          console.log(`📊 [SICK LEAVE] Balance: ${employeeLeaveBalance} (from user: ${currentUser.sickLeaveBalance}, fallback: ${lt.maxDaysPerYear})`);
        } else if (lt.name.toLowerCase().includes('emergency')) {
          employeeLeaveBalance = currentUser.emergencyLeaveBalance ?? lt.maxDaysPerYear;
          console.log(`📊 [EMERGENCY LEAVE] Balance: ${employeeLeaveBalance} (from user: ${currentUser.emergencyLeaveBalance}, fallback: ${lt.maxDaysPerYear})`);
        } else if (lt.name.toLowerCase().includes('paternity') || lt.name.toLowerCase().includes('maternity')) {
          // For paternity/maternity, use maxDaysPerYear from config (7 days default)
          employeeLeaveBalance = lt.maxDaysPerYear;
        }
      }
      
      balances[lt.name] = {
        available: employeeLeaveBalance - used,
        used: used,
        total: employeeLeaveBalance,
        color: lt.color
      };
    });
    
    return balances;
  };

  const leaveBalance = calculateLeaveBalance();

  // ✅ Get leave types based on gender - Show Maternity for Female, Paternity for Male
  const getConsolidatedLeaveTypes = () => {
    const maternityTypes = leaveTypes.filter(lt => 
      lt.name.toLowerCase().includes('maternity')
    );
    
    const paternityTypes = leaveTypes.filter(lt =>
      lt.name.toLowerCase().includes('paternity')
    );
    
    // ✅ Filter out Unpaid Leave and gender-specific leaves
    const otherTypes = leaveTypes.filter(lt => 
      !lt.name.toLowerCase().includes('maternity') &&
      !lt.name.toLowerCase().includes('paternity') &&
      !lt.name.toLowerCase().includes('unpaid')
    );

    console.log(`🔍 getConsolidatedLeaveTypes() called:`);
    console.log(`   - currentUser:`, currentUser);
    console.log(`   - currentUser.gender:`, currentUser?.gender);
    console.log(`   - maternityTypes.length:`, maternityTypes.length);
    console.log(`   - paternityTypes.length:`, paternityTypes.length);

    const genderSpecificLeaves = [];

    // ✅ FEMALE: Show only Maternity Leave (PINK)
    if (currentUser?.gender === 'Female' && maternityTypes.length > 0) {
      maternityTypes.forEach(mt => {
        const balance = leaveBalance[mt.name] || { 
          available: mt.maxDaysPerYear, 
          used: 0, 
          total: mt.maxDaysPerYear, 
          color: '#ec4899' 
        };
        
        genderSpecificLeaves.push({
          ...mt,
          color: '#ec4899', // Pink for Maternity
          balance: balance
        });
      });
      
      console.log(`✅ FEMALE: Showing ${maternityTypes.length} Maternity Leave type(s)`);
    }
    
    // ✅ MALE + MARRIED: Show only Paternity Leave (VIOLET)
    // ✅ Paternity Leave is ONLY for MARRIED male employees (Philippine Labor Law)
    if (currentUser?.gender === 'Male' && currentUser?.civilStatus === 'Married' && paternityTypes.length > 0) {
      paternityTypes.forEach(pt => {
        const balance = leaveBalance[pt.name] || { 
          available: pt.maxDaysPerYear, 
          used: 0, 
          total: pt.maxDaysPerYear, 
          color: '#8b5cf6' 
        };
        
        genderSpecificLeaves.push({
          ...pt,
          color: '#8b5cf6', // Violet for Paternity
          balance: balance
        });
      });
      
      console.log(`✅ MALE + MARRIED: Showing ${paternityTypes.length} Paternity Leave type(s)`);
    } else if (currentUser?.gender === 'Male' && currentUser?.civilStatus !== 'Married' && paternityTypes.length > 0) {
      console.log(`⚠️ MALE but NOT MARRIED (${currentUser?.civilStatus}): Paternity Leave hidden (requires Married status)`);
    }

    return [...otherTypes, ...genderSpecificLeaves];
  };

  const consolidatedLeaveTypes = getConsolidatedLeaveTypes();

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentUser) return;
    
    // ✅ HANDLE 1-DAY LEAVE: If only startDate is selected, set endDate = startDate
    const finalEndDate = endDate || startDate;
    
    // ✅ CRITICAL VALIDATION: Check for duplicate leave requests (pending or approved)
    const hasExistingRequest = leaveHistory.some(req => {
      if (req.type !== leaveType) return false;
      if (req.status !== 'pending' && req.status !== 'approved') return false;
      
      const reqStart = new Date(req.startDate);
      const reqEnd = new Date(req.endDate);
      const checkStart = new Date(startDate);
      const checkEnd = new Date(finalEndDate);
      
      // Check if date ranges overlap
      return (checkStart <= reqEnd && checkEnd >= reqStart);
    });
    
    if (hasExistingRequest) {
      const existingReq = leaveHistory.find(req => {
        if (req.type !== leaveType) return false;
        if (req.status !== 'pending' && req.status !== 'approved') return false;
        
        const reqStart = new Date(req.startDate);
        const reqEnd = new Date(req.endDate);
        const checkStart = new Date(startDate);
        const checkEnd = new Date(finalEndDate);
        
        return (checkStart <= reqEnd && checkEnd >= reqStart);
      });
      
      if (existingReq) {
        toast.error('❌ Duplicate Request Detected', {
          description: `You already have a ${existingReq.status.toUpperCase()} ${leaveType} request covering these dates (${existingReq.startDate} to ${existingReq.endDate}). ${existingReq.status === 'pending' ? 'Wait for approval or delete the existing request first.' : ''}`,
          duration: 6000
        });
        return;
      }
    }
    
    // ✅ USE WORKING DAYS CALCULATION (excluding day-offs)
    const workingDays = countWorkingDays(startDate, finalEndDate, currentUser.id);
    
    // Check if enough leave balance
    const balance = leaveBalance[leaveType];
    if (balance && workingDays > balance.available) {
      toast.error('Insufficient Leave Balance', {
        description: `You only have ${balance.available} day(s) available for ${leaveType}`
      });
      return;
    }
    
    // ✅ PHASE 1B: VALIDATE VACATION LEAVE AGAINST DAILY LIMITS (AUTO-DENY)
    if (leaveType.toLowerCase().includes('vacation')) {
      const config = getLeaveLimitConfig();
      if (config.enabled) {
        // ✅ Check for zero limit first - AUTO-DENY submission
        const availability = checkMultipleDatesAvailability(startDate, finalEndDate, currentUser.id);
        const hasZeroLimit = availability.some(avail => avail.dailyLimit === 0);
        
        if (hasZeroLimit) {
          toast.error('❌ Vacation Leave Auto-Denied', {
            description: 'Your department has insufficient staff (Daily limit: 0). This is an automatic denial. For emergencies, contact HR directly to request other leave types.',
            duration: 8000
          });
          return; // ❌ AUTO-DENY - Block submission completely
        }
        
        // ✅ Check if ANY date exceeds the daily limit - AUTO-DENY
        const hasFullDate = availability.some(avail => avail.status === 'full');
        
        if (hasFullDate) {
          const fullDates = availability.filter(avail => avail.status === 'full');
          
          // ✅ ENHANCED: Show shift-specific rejection message
          const fullDatesList = fullDates.map(d => {
            if (d.shift && d.shiftLimit !== undefined && d.shiftApprovedCount !== undefined) {
              const shiftIcon = d.shift === 'Day' ? '🌞' : '🌙';
              
              // Check if it's the SHIFT that's full or just the daily limit
              if (d.shiftApprovedCount >= d.shiftLimit) {
                return `${d.date} - ${shiftIcon} ${d.shift} Shift FULL (${d.shiftApprovedCount}/${d.shiftLimit} filled)`;
              } else {
                return `${d.date} - Daily limit FULL (${d.approvedCount}/${d.dailyLimit} total filled)`;
              }
            } else {
              return `${d.date} (${d.approvedCount}/${d.dailyLimit} slots filled)`;
            }
          }).join(', ');
          
          toast.error('❌ Vacation Leave Auto-Denied', {
            description: `Leave limit already reached for: ${fullDatesList}. This is an automatic denial based on First Come First Serve (FCFS). Try selecting different dates.`,
            duration: 10000
          });
          return; // ❌ AUTO-DENY - Block submission completely
        }
        
        // ✅ Check FCFS validation for "limited" dates - Show warning but allow submission
        if (config.fcfsEnabled) {
          const submittedDate = new Date().toISOString();
          const validation = validateVacationLeaveRequest(
            startDate,
            finalEndDate,
            currentUser.id,
            submittedDate
          );
          
          if (!validation.allowed) {
            toast.error('❌ Vacation Leave Auto-Denied', {
              description: validation.reason || 'Your FCFS ranking exceeds available slots. This is an automatic denial.',
              duration: 8000
            });
            return; // ❌ AUTO-DENY based on FCFS ranking
          } else if (validation.recommendation === 'approve') {
            toast.success('✅ Your Request Has Good Priority!', {
              description: 'Slots are available for the selected dates. Your request should be approved.',
              duration: 4000
            });
          }
        }
      }
    }
    
    // ✅ SICK/EMERGENCY LEAVE: Show INFO but ALLOW submission (HR will decide)
    if ((leaveType.toLowerCase().includes('sick') || leaveType.toLowerCase().includes('emergency')) && currentUser && currentUser.department) {
      const config = getLeaveLimitConfig();
      if (config.enabled) {
        const availability = checkMultipleDatesAvailability(startDate, finalEndDate, currentUser.id);
        const hasFullDate = availability.some(avail => avail.status === 'full' || avail.dailyLimit === 0);
        
        if (hasFullDate) {
          toast.info('ℹ️ Limit Reached - HR Will Review', {
            description: `Daily leave limit is reached for some dates, but ${leaveType} requests can be submitted. HR will review based on your reason and urgency.`,
            duration: 6000
          });
        }
      }
    }
    
    const newRequest = addLeaveRequest({
      employeeId: currentUser.id,
      employeeName: currentUser.fullName, // ✅ FIXED: Use fullName, not name
      type: leaveType,
      startDate: startDate,
      endDate: finalEndDate,
      days: workingDays, // ✅ USE WORKING DAYS (not calendar days)
      reason: reason,
      status: 'pending',
      submittedDate: new Date().toISOString().split('T')[0],
      // ✅ Include attachments for Sick Leave and Emergency Leave
      attachments: (leaveType.toLowerCase().includes('sick') || leaveType.toLowerCase().includes('emergency')) 
        ? attachments 
        : undefined,
    });
    
    // ✅ PHASE 1D: NOTIFY SYSTEM OF LEAVE SUBMISSION (for monitoring)
    if (currentUser.department) {
      // Check each date in range for notifications
      const start = new Date(startDate + 'T00:00:00');
      const end = new Date(finalEndDate + 'T00:00:00');
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        checkAndNotifyLeaveLimit(currentUser.id, currentUser.department, dateStr);
      }
    }
    
    toast.success('Leave Application Submitted!', {
      description: `${leaveType} for ${workingDays} working day(s) from ${startDate} to ${finalEndDate}`
    });
    
    // ✅ AUDIT LOG - Leave Submitted
    const currentUserData = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    addAuditLog(
      currentUserData.username || currentUser.id,
      currentUserData.role || 'Employee',
      AUDIT_ACTIONS.LEAVE_SUBMITTED,
      AUDIT_MODULES.LEAVE_MANAGEMENT,
      `Submitted leave request - Type: ${leaveType}, Duration: ${workingDays} working day(s), Period: ${startDate} to ${finalEndDate}${reason ? `, Reason: ${reason.substring(0, 50)}...` : ''}`,
      { employeeId: currentUser.id, employeeName: currentUser.name || currentUser.fullName, leaveType, days: workingDays, startDate, endDate: finalEndDate }
    );
    
    loadLeaveRequests(currentUser.id);
    
    setShowLeaveForm(false);
    setLeaveType('');
    setStartDate('');
    setEndDate('');
    setReason('');
    setAttachments([]); // ✅ Clear attachments
    setDateAvailability([]);
    setShowAvailabilityWarning(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="w-5 h-5 text-muted-foreground" />;
      case 'rejected':
        return <XCircle className="w-5 h-5 text-destructive" />;
      case 'pending':
      default:
        return <Clock className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-muted text-foreground border-border';
      case 'rejected':
        return 'bg-destructive/10 text-destructive border-destructive/30';
      case 'pending':
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  // Helper to get icon based on leave type
  const getLeaveIcon = (typeName: string) => {
    if (typeName.toLowerCase().includes('sick')) {
      return <FileText className="w-5 h-5" />;
    } else if (typeName.toLowerCase().includes('emergency')) {
      return <AlertCircle className="w-5 h-5" />;
    } else {
      return <Calendar className="w-5 h-5" />;
    }
  };

  // ✅ Handle card click - Open form with pre-selected leave type
  const handleLeaveCardClick = (leaveTypeName: string, balance: any) => {
    setSelectedLeaveCategory(leaveTypeName); // Track which card was clicked
    
    // ✅ Store available balance for date limiting
    setSelectedLeaveBalance(balance.available);
    console.log(`📊 Leave card clicked: ${leaveTypeName} - Available: ${balance.available} days`);
    
    // ✅ Load approved AND pending leave dates to disable them (prevent duplicate requests)
    if (currentUser) {
      const activeRequests = leaveHistory.filter(req => 
        (req.status === 'approved' || req.status === 'pending') && req.type === leaveTypeName
      );
      
      // Generate array of all dates covered by approved/pending requests
      const usedDates: string[] = [];
      activeRequests.forEach(req => {
        const start = new Date(req.startDate);
        const end = new Date(req.endDate);
        
        // Add all dates from start to end
        let currentDate = new Date(start);
        while (currentDate <= end) {
          usedDates.push(formatDateYYYYMMDD(currentDate));
          currentDate.setDate(currentDate.getDate() + 1);
        }
      });
      
      setApprovedLeaveDates(usedDates);
      console.log(`📅 Disabled dates (approved + pending): ${usedDates.length} dates`, usedDates);
    }
    
    // ✅ Reset form fields
    setStartDate('');
    setEndDate('');
    setReason('');
    setAutoCalculatedDays(null);
    
    // Pre-select the leave type directly
    setLeaveType(leaveTypeName);
    
    setShowLeaveForm(true);
  };

  // ✅ Get sub-types for Parental Leave (Maternity + Paternity)
  const getParentalLeaveSubTypes = () => {
    const allMaternityTypes = leaveTypes.filter(lt => 
      lt.name.toLowerCase().includes('maternity')
    );
    
    const allPaternityTypes = leaveTypes.filter(lt =>
      lt.name.toLowerCase().includes('paternity')
    );

    // ✅ FOR FEMALE EMPLOYEES: Show Maternity options
    if (currentUser?.gender === 'Female') {
      // Filter based on Solo Parent status
      if (currentUser.soloParent !== true) {
        return allMaternityTypes.filter(lt => 
          !lt.name.toLowerCase().includes('solo parent')
        );
      }
      // Solo Parent: show all 3 maternity types
      return allMaternityTypes;
    }
    
    // ✅ FOR MALE EMPLOYEES: Show only Paternity (ONLY if Married)
    // ✅ Paternity Leave requires Married civil status (Philippine Labor Law)
    if (currentUser?.gender === 'Male' && currentUser?.civilStatus === 'Married') {
      return allPaternityTypes;
    }
    
    // ✅ Male but NOT married - return empty array
    return [];
  };

  // ✅ Check if dropdown should be shown
  const shouldShowDropdown = () => {
    // No dropdown needed - only one maternity type exists now
    return false;
  };

  // ✅ Check if submit button should be disabled
  const isSubmitDisabled = () => {
    if (!leaveType) return false; // Not disabled if no leave type selected yet
    
    const balance = leaveBalance[leaveType];
    return balance && balance.available <= 0; // Disable if balance is 0
  };

  // ✅ Get submit button class
  const getSubmitButtonClass = () => {
    if (!leaveType) return 'bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700';
    
    const isUnpaidLeave = leaveType.toLowerCase().includes('unpaid');
    if (isUnpaidLeave) return 'bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700';
    
    const balance = leaveBalance[leaveType];
    if (balance && balance.available <= 0) {
      return 'bg-gray-600 text-gray-400 cursor-not-allowed opacity-50';
    }
    
    return 'bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700';
  };

  // ✅ Get submit button text
  const getSubmitButtonText = () => {
    if (!leaveType) return 'Submit Application';
    
    const isUnpaidLeave = leaveType.toLowerCase().includes('unpaid');
    if (isUnpaidLeave) return 'Submit Application';
    
    const balance = leaveBalance[leaveType];
    if (balance && balance.available <= 0) {
      return '⚠️ No Balance Available';
    }
    
    return 'Submit Application';
  };

  // ✅ TEMPORARY: Delete leave request for testing
  const handleDeleteLeave = (leaveId: string, leaveTypeDeleted: string) => {
    if (!currentUser) return;
    
    // Delete the leave request
    deleteLeaveRequest(leaveId);
    
    toast.success('Leave Request Deleted', {
      description: `${leaveTypeDeleted} request has been removed`
    });
    
    // Reload leave requests
    const updatedRequests = getLeaveRequestsByEmployee(currentUser.id);
    setLeaveHistory(updatedRequests);
    
    // ✅ RECALCULATE APPROVED LEAVE DATES after deletion
    // Only recalculate if the form is open and matches the deleted leave type
    if (showLeaveForm && leaveType === leaveTypeDeleted) {
      const activeRequests = updatedRequests.filter(req => 
        (req.status === 'approved' || req.status === 'pending') && req.type === leaveType
      );
      
      const usedDates: string[] = [];
      activeRequests.forEach(req => {
        const start = new Date(req.startDate);
        const end = new Date(req.endDate);
        
        let currentDate = new Date(start);
        while (currentDate <= end) {
          usedDates.push(formatDateYYYYMMDD(currentDate));
          currentDate.setDate(currentDate.getDate() + 1);
        }
      });
      
      setApprovedLeaveDates(usedDates);
      console.log(`🔄 Updated approved dates after deletion: ${usedDates.length} dates`, usedDates);
    }
    
    // ✅ FORCE CALENDAR REFRESH - Increment key to trigger re-render
    setCalendarRefreshKey(prev => prev + 1);
  };

  // ✅ AUTO-CALCULATE END DATE when Start Date or Maternity Leave Type changes
  useEffect(() => {
    // Only auto-calculate for Maternity Leave
    if (!shouldShowDropdown() || !startDate || !leaveType) {
      setAutoCalculatedDays(null);
      return;
    }

    // Find the selected leave type to get maxDaysPerYear
    const selectedLeaveTypeData = leaveTypes.find(lt => lt.name === leaveType);
    if (!selectedLeaveTypeData) {
      setAutoCalculatedDays(null);
      return;
    }

    const leaveDays = selectedLeaveTypeData.maxDaysPerYear;
    setAutoCalculatedDays(leaveDays);

    // Calculate end date: Start Date + (leaveDays - 1)
    // -1 because if start is Day 1, and we need 105 days total, end is Day 105 (not Day 106)
    const start = new Date(startDate);
    const end = new Date(start);
    end.setDate(start.getDate() + leaveDays - 1);

    // Format as YYYY-MM-DD
    const endDateFormatted = end.toISOString().split('T')[0];
    setEndDate(endDateFormatted);

    console.log(`📅 AUTO-CALCULATED End Date:
      - Start: ${startDate}
      - Leave Type: ${leaveType}
      - Days: ${leaveDays}
      - End: ${endDateFormatted}`);
  }, [startDate, leaveType, shouldShowDropdown, leaveTypes]);
  
  // ✅ PHASE 1B: CHECK AVAILABILITY WHEN DATES ARE SELECTED
  useEffect(() => {
    if (!startDate || !endDate || !leaveType || !currentUser) {
      setDateAvailability([]);
      setShowAvailabilityWarning(false);
      return;
    }
    
    // Only check for Vacation Leave (others don't have daily limits)
    if (!leaveType.toLowerCase().includes('vacation')) {
      setDateAvailability([]);
      setShowAvailabilityWarning(false);
      return;
    }
    
    // Check availability for all dates in range
    const availability = checkMultipleDatesAvailability(startDate, endDate, currentUser.id);
    setDateAvailability(availability);
    
    // Show warning if any date is limited or full
    const anyLimited = availability.some(a => a.status === 'limited' || a.status === 'full');
    setShowAvailabilityWarning(anyLimited);
    
    console.log('📊 Leave Availability Check:', availability);
  }, [startDate, endDate, leaveType, currentUser]);

  // ✅ GET NEXT MONDAY (minimum leave date for Vacation Leave)
  const getNextMonday = (): string => {
    const today = getSystemDate();
    const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    
    // Calculate days until next Monday
    // If today is Mon-Sun (0-6), we want NEXT week's Monday
    const daysUntilNextMonday = dayOfWeek === 0 ? 8 : (8 - dayOfWeek); // Always go to NEXT week
    
    const nextMonday = new Date(today);
    nextMonday.setDate(today.getDate() + daysUntilNextMonday);
    
    return formatDateYYYYMMDD(nextMonday);
  };
  
  // ✅ PHASE 1B: GET MINIMUM DATE BASED ON LEAVE TYPE
  const getMinimumDateForLeaveType = (): string => {
    if (!leaveType) {
      return getNextMonday(); // Default to next Monday
    }
    
    const today = formatDateYYYYMMDD(getSystemDate());
    
    // Vacation Leave → Next Monday only
    if (leaveType.toLowerCase().includes('vacation')) {
      return getNextMonday();
    }
    
    // Sick Leave & Emergency Leave → Today onwards (can file within week)
    if (leaveType.toLowerCase().includes('sick') || leaveType.toLowerCase().includes('emergency')) {
      return today;
    }
    
    // Maternity/Paternity → Next Monday (planned leave)
    if (leaveType.toLowerCase().includes('maternity') || leaveType.toLowerCase().includes('paternity')) {
      return getNextMonday();
    }
    
    // Default: Next Monday
    return getNextMonday();
  };

  // ✅ GET NEXT AVAILABLE DATE (considering approved leaves)
  const getNextAvailableDate = (): string => {
    const nextMonday = getNextMonday();
    
    // If no approved dates, return next Monday
    if (approvedLeaveDates.length === 0) {
      return nextMonday;
    }
    
    // Find the latest approved date
    const sortedDates = [...approvedLeaveDates].sort();
    const latestApprovedDate = sortedDates[sortedDates.length - 1];
    
    // Next available is day after latest approved
    const dayAfter = new Date(latestApprovedDate);
    dayAfter.setDate(dayAfter.getDate() + 1);
    const dayAfterStr = formatDateYYYYMMDD(dayAfter);
    
    // Return whichever is later: next Monday or day after approved
    return dayAfterStr > nextMonday ? dayAfterStr : nextMonday;
  };

  // ✅ PHASE 1B: CHECK IF DATE IS SELECTABLE (based on leave type and limits)
  const isDateSelectable = (dateStr: string): boolean => {
    const minimumDate = getMinimumDateForLeaveType();
    
    // ✅ RULE 1: Must be from minimum date onwards (depends on leave type)
    if (dateStr < minimumDate) {
      return false;
    }
    
    // ✅ RULE 2: Date must NOT be already used in approved leave
    if (approvedLeaveDates.includes(dateStr)) {
      return false;
    }
    
    // ✅ RULE 3: Date must NOT be a scheduled day off for the employee
    if (currentUser) {
      const dateObj = new Date(dateStr + 'T00:00:00'); // Parse as local date
      const dayOfWeek = dateObj.getDay(); // 0 = Sunday, 1 = Monday, etc.
      
      // Convert day number to day name
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dayName = dayNames[dayOfWeek];
      
      if (isEmployeeOffOnDay(currentUser.id, dayName)) {
        return false; // ❌ Cannot file leave on day off
      }
    }
    
    // ✅ PHASE 1B: RULE 4: Check daily leave limit for Vacation Leave
    if (leaveType && leaveType.toLowerCase().includes('vacation') && currentUser) {
      const availability = checkLeaveAvailability(dateStr, currentUser.id);
      // Still allow selection even if full - just show warning
      // (HR can override if needed)
    }
    
    // Default: date is selectable
    return true;
  };

  // ✅ GENERATE CALENDAR DAYS FOR MONTH VIEW
  const generateCalendarDays = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    
    // Get first day of month and how many days in month
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay(); // 0 = Sunday
    
    // Get previous month's last days to fill the grid
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    
    const days: {
      date: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isSelectable: boolean;
      isStartDate: boolean;
      isEndDate: boolean;
      isInRange: boolean;
    }[] = [];
    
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
        isSelectable: false,
        isStartDate: false,
        isEndDate: false,
        isInRange: false,
      });
    }
    
    // Current month's days
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const selectable = isDateSelectable(dateStr);
      const isStart = dateStr === startDate;
      const isEnd = dateStr === endDate;
      const inRange = startDate && endDate && dateStr > startDate && dateStr < endDate;
      
      days.push({
        date: dateStr,
        dayNumber: day,
        isCurrentMonth: true,
        isSelectable: selectable,
        isStartDate: isStart,
        isEndDate: isEnd,
        isInRange: inRange,
      });
    }
    
    // Next month's days to complete the grid (6 rows x 7 days = 42 cells)
    const remainingCells = 42 - days.length;
    for (let day = 1; day <= remainingCells; day++) {
      const nextMonth = month === 11 ? 0 : month + 1;
      const nextYear = month === 11 ? year + 1 : year;
      const dateStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      
      days.push({
        date: dateStr,
        dayNumber: day,
        isCurrentMonth: false,
        isSelectable: false,
        isStartDate: false,
        isEndDate: false,
        isInRange: false,
      });
    }
    
    return days;
  };

  // ✅ GET MONTH NAME
  const getMonthName = () => {
    return calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  // ✅ HANDLE DATE SELECTION FROM CALENDAR
  const handleDateSelect = (dateStr: string, isSelectable: boolean) => {
    if (!isSelectable) {
      // ✅ ENHANCED: Check WHY the date is not selectable
      if (approvedLeaveDates.includes(dateStr)) {
        // Check if it's pending or approved
        const existingRequest = leaveHistory.find(req => {
          const start = new Date(req.startDate);
          const end = new Date(req.endDate);
          const checkDate = new Date(dateStr);
          return checkDate >= start && checkDate <= end && req.type === leaveType;
        });
        
        if (existingRequest) {
          if (existingRequest.status === 'pending') {
            toast.error('❌ Cannot Select - Pending Request', {
              description: `You already have a PENDING ${leaveType} request covering ${dateStr}. Wait for approval or delete the existing request first.`,
              duration: 5000
            });
          } else if (existingRequest.status === 'approved') {
            toast.error('❌ Cannot Select - Already Approved', {
              description: `You already have an APPROVED ${leaveType} covering ${dateStr}.`,
              duration: 5000
            });
          }
        } else {
          toast.error('❌ Cannot Select - Already Used', {
            description: `This date is already covered by another leave request.`,
            duration: 4000
          });
        }
      } else {
        const nextMonday = getNextMonday();
        toast.error('Invalid Date', {
          description: `Leave must start from ${nextMonday} (next Monday) onwards.`
        });
      }
      return;
    }
    
    // ✅ NEW: CHECK SLOT AVAILABILITY WHEN CLICKING DATE
    if (currentUser) {
      const config = getLeaveLimitConfig();
      if (config.enabled) {
        const availability = checkLeaveAvailability(dateStr, currentUser.id);
        const isVacation = leaveType.toLowerCase().includes('vacation');
        const isSickOrEmergency = leaveType.toLowerCase().includes('sick') || leaveType.toLowerCase().includes('emergency');
        
        // Show availability info
        if (availability.dailyLimit === 0) {
          if (isVacation) {
            toast.error('❌ Cannot Select - Zero Limit', {
              description: `${dateStr}: Your department has insufficient staff (Daily limit: 0). Contact HR for emergency requests.`,
              duration: 6000
            });
            return; // Block selection completely for VACATION
          } else if (isSickOrEmergency) {
            toast.warning('⚠️ Zero Limit - HR Override Required', {
              description: `${dateStr}: Daily limit is 0, but you can submit ${leaveType}. HR will review based on your reason.`,
              duration: 6000
            });
          }
        } else if (availability.status === 'full') {
          if (isVacation) {
            // ✅ ENHANCED: Show shift-specific message if Per Shift limit is enabled
            let description = '';
            
            if (availability.shift && availability.shiftLimit !== undefined && availability.shiftApprovedCount !== undefined) {
              // Per Shift Limit is enabled - show specific shift info
              const shiftIcon = availability.shift === 'Day' ? '🌞' : '🌙';
              
              if (availability.shiftApprovedCount >= availability.shiftLimit) {
                // SHIFT LIMIT is full
                description = `${dateStr}: ${shiftIcon} ${availability.shift} Shift slots are FULL (${availability.shiftApprovedCount}/${availability.shiftLimit} filled). All ${availability.shift} Shift employees already took slots. Try another date or contact HR.`;
              } else {
                // Daily limit is full (but not necessarily this shift)
                description = `${dateStr}: Daily limit FULL (${availability.approvedCount}/${availability.dailyLimit} total slots filled). No remaining slots. Try another date.`;
              }
            } else {
              // No shift-specific limit - show daily limit only
              description = `${dateStr}: ${availability.approvedCount}/${availability.dailyLimit} slots filled. No remaining slots. Try another date.`;
            }
            
            toast.error('❌ Cannot Select - Limit Reached', {
              description,
              duration: 6000
            });
            return; // Block selection completely for VACATION
          } else if (isSickOrEmergency) {
            // ✅ ENHANCED: Show shift-specific message for Sick/Emergency too
            let description = '';
            
            if (availability.shift && availability.shiftLimit !== undefined && availability.shiftApprovedCount !== undefined) {
              const shiftIcon = availability.shift === 'Day' ? '🌞' : '🌙';
              
              if (availability.shiftApprovedCount >= availability.shiftLimit) {
                description = `${dateStr}: ${shiftIcon} ${availability.shift} Shift slots FULL (${availability.shiftApprovedCount}/${availability.shiftLimit}), but you can submit ${leaveType}. HR will review based on urgency.`;
              } else {
                description = `${dateStr}: Daily limit FULL (${availability.approvedCount}/${availability.dailyLimit}), but you can submit ${leaveType}. HR will decide based on your reason.`;
              }
            } else {
              description = `${dateStr}: ${availability.approvedCount}/${availability.dailyLimit} slots filled, but you can submit ${leaveType}. HR will decide based on your reason.`;
            }
            
            toast.warning('⚠️ Limit Reached - HR Override Needed', {
              description,
              duration: 6000
            });
          }
        } else if (availability.status === 'limited') {
          // ✅ ENHANCED: Show shift-specific info more prominently for Limited slots
          let description = '';
          
          if (availability.shift && availability.shiftLimit !== undefined && availability.shiftApprovedCount !== undefined) {
            const shiftIcon = availability.shift === 'Day' ? '🌞' : '🌙';
            const shiftRemaining = availability.shiftRemainingSlots || 0;
            description = `${dateStr}: ${shiftIcon} ${availability.shift} Shift has ${shiftRemaining} slot(s) left (${availability.shiftApprovedCount}/${availability.shiftLimit} filled) • Total: ${availability.approvedCount}/${availability.dailyLimit}`;
          } else {
            description = `${dateStr}: ${availability.approvedCount}/${availability.dailyLimit} approved • ${availability.remainingSlots} slot(s) left (${availability.percentage}% filled)`;
          }
          
          toast.warning('⚠️ Limited Availability', {
            description,
            duration: 5000
          });
        } else {
          // ✅ ENHANCED: Show shift-specific info for Available slots too
          let description = '';
          
          if (availability.shift && availability.shiftLimit !== undefined && availability.shiftApprovedCount !== undefined) {
            const shiftIcon = availability.shift === 'Day' ? '🌞' : '🌙';
            const shiftRemaining = availability.shiftRemainingSlots || 0;
            description = `${dateStr}: ${shiftIcon} ${availability.shift} Shift has ${shiftRemaining} slot(s) available (${availability.shiftApprovedCount}/${availability.shiftLimit} filled)`;
          } else {
            description = `${dateStr}: ${availability.approvedCount}/${availability.dailyLimit} approved • ${availability.remainingSlots} slot(s) left`;
          }
          
          toast.success('✅ Slot Available', {
            description,
            duration: 4000
          });
        }
      }
    }
    
    // ✅ DESELECT LOGIC: If clicking the same date again, deselect it
    if (dateStr === startDate) {
      // If clicking start date and there's an end date, make end date the new start
      if (endDate) {
        setStartDate(endDate);
        setEndDate('');
        setIsSelectingStartDate(false);
        toast.info('Start Date Changed', {
          description: `New start: ${endDate} - Select end date or submit as 1-day leave`
        });
      } else {
        // Just deselect start
        setStartDate('');
        setIsSelectingStartDate(true);
        toast.info('Date Deselected', {
          description: 'Start date cleared'
        });
      }
      return;
    }
    
    if (dateStr === endDate) {
      // Deselect end date
      setEndDate('');
      setIsSelectingStartDate(false);
      toast.info('End Date Deselected', {
        description: `Start: ${startDate} - Select end date or submit as 1-day leave`
      });
      return;
    }
    
    // ✅ SELECTION LOGIC
    // No dates selected yet → set as start
    if (!startDate) {
      // ✅ CHECK: Even single day needs to be within balance
      if (currentUser) {
        const singleDayCount = countWorkingDays(dateStr, dateStr, currentUser.id);
        const balance = leaveBalance[leaveType];
        
        if (balance && singleDayCount > balance.available) {
          toast.error('Insufficient Leave Balance', {
            description: `You only have ${balance.available} day(s) available for ${leaveType}`
          });
          return;
        }
      }
      
      setStartDate(dateStr);
      setIsSelectingStartDate(false);
      toast.success('Start Date Selected', {
        description: `${dateStr} - Select end date or submit as 1-day leave`
      });
      return;
    }
    
    // Start exists but no end
    if (startDate && !endDate) {
      // ✅ VALIDATE: Check if date range exceeds available balance
      let finalStartDate = startDate;
      let finalEndDate = dateStr;
      
      // If selected date is before start, swap them
      if (dateStr < startDate) {
        finalStartDate = dateStr;
        finalEndDate = startDate;
      }
      
      // ✅ CHECK BALANCE BEFORE ALLOWING SELECTION
      if (currentUser) {
        const workingDays = countWorkingDays(finalStartDate, finalEndDate, currentUser.id);
        const balance = leaveBalance[leaveType];
        
        if (balance && workingDays > balance.available) {
          toast.error('Insufficient Leave Balance', {
            description: `Cannot select ${workingDays} days. You only have ${balance.available} day(s) available for ${leaveType}`
          });
          return; // ❌ BLOCK SELECTION
        }
      }
      
      // ✅ SELECTION ALLOWED - Proceed normally
      if (dateStr < startDate) {
        setEndDate(startDate);
        setStartDate(dateStr);
        setIsSelectingStartDate(true);
        
        const days = countWorkingDays(dateStr, startDate, currentUser?.id || '');
        toast.success('Date Range Selected', {
          description: `${dateStr} to ${startDate} (${days} working days)`
        });
      } else {
        // Normal case: end date is after start
        setEndDate(dateStr);
        setIsSelectingStartDate(true);
        
        const days = countWorkingDays(startDate, dateStr, currentUser?.id || '');
        toast.success('Date Range Selected', {
          description: `${startDate} to ${dateStr} (${days} working days)`
        });
      }
      return;
    }
    
    // Both start and end exist → clear and start over
    if (startDate && endDate) {
      // ✅ CHECK: Even single day needs to be within balance
      if (currentUser) {
        const singleDayCount = countWorkingDays(dateStr, dateStr, currentUser.id);
        const balance = leaveBalance[leaveType];
        
        if (balance && singleDayCount > balance.available) {
          toast.error('Insufficient Leave Balance', {
            description: `You only have ${balance.available} day(s) available for ${leaveType}`
          });
          return;
        }
      }
      
      setStartDate(dateStr);
      setEndDate('');
      setIsSelectingStartDate(false);
      toast.success('New Selection Started', {
        description: `${dateStr} - Select end date or submit as 1-day leave`
      });
      return;
    }
  };

  // ✅ RESET CALENDAR SELECTION
  const resetCalendarSelection = () => {
    setStartDate('');
    setEndDate('');
    setIsSelectingStartDate(true);
  };

  // ✅ GET LEAVE TYPE COLOR
  const getLeaveTypeColor = (): string => {
    if (!leaveType) return '#6b7280'; // Default gray
    
    // Find the leave type in the leaveTypes array
    const leaveTypeData = leaveTypes.find(lt => 
      lt.name === leaveType || 
      lt.name.toLowerCase().includes(leaveType.toLowerCase())
    );
    
    return leaveTypeData?.color || '#6b7280';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white mb-2">Leave Management</h2>
          <p className="text-gray-400">Click on a leave card below to file a leave request</p>
        </div>
      </div>

      {/* Leave Application Form */}
      {showLeaveForm && (
        <div className="dashboard-card border-yellow-500/30">
          <h3 className="text-white mb-4">New Leave Application</h3>
          <form onSubmit={handleSubmitLeave}>
            {/* ✅ 2-COLUMN LAYOUT: Calendar Left, Form Right */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* LEFT COLUMN: COMPACT CALENDAR */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  📅 Select Leave Dates {isSelectingStartDate ? '(Start Date)' : '(End Date)'}
                </label>
                
                {/* Calendar Header with Month Navigation */}
                <div className="flex items-center justify-between mb-3 bg-gray-800/50 p-2 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}
                    className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4 text-gray-400" />
                  </button>
                  <h4 className="text-white text-sm font-semibold">
                    {getMonthName()}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}
                    className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </button>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-1 mb-1">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="text-center text-gray-400 font-medium text-[10px] py-1">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Compact Calendar Grid */}
                <div className="grid grid-cols-7 gap-1 mb-3" key={`calendar-${calendarRefreshKey}`}>
                  {generateCalendarDays().map((day, index) => {
                    const isDisabled = !day.isCurrentMonth || !day.isSelectable;
                    const leaveColor = getLeaveTypeColor();
                    
                    // Convert hex to RGB for opacity
                    const hexToRgb = (hex: string) => {
                      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
                      return result ? {
                        r: parseInt(result[1], 16),
                        g: parseInt(result[2], 16),
                        b: parseInt(result[3], 16)
                      } : { r: 107, g: 114, b: 128 }; // Default gray
                    };
                    
                    const rgb = hexToRgb(leaveColor);
                    
                    // ✅ CHECK IF DATE HAS EXISTING REQUEST (pending or approved)
                    let existingRequestBadge: { status: 'pending' | 'approved'; icon: string; color: string } | null = null;
                    
                    if (day.isCurrentMonth && approvedLeaveDates.includes(day.date)) {
                      // Find the request covering this date
                      const coveringRequest = leaveHistory.find(req => {
                        const start = new Date(req.startDate);
                        const end = new Date(req.endDate);
                        const checkDate = new Date(day.date);
                        return checkDate >= start && checkDate <= end && req.type === leaveType;
                      });
                      
                      if (coveringRequest) {
                        if (coveringRequest.status === 'pending') {
                          existingRequestBadge = { status: 'pending', icon: '⏳', color: 'rgb(251, 191, 36)' }; // Yellow/Amber
                        } else if (coveringRequest.status === 'approved') {
                          existingRequestBadge = { status: 'approved', icon: '✓', color: 'rgb(34, 197, 94)' }; // Green
                        }
                      }
                    }
                    
                    // ✅ CHECK SLOT AVAILABILITY FOR THIS DATE (All leave types with limits)
                    let slotInfo: { status: string; text: string; color: string } | null = null;
                    
                    if (currentUser && day.isCurrentMonth && day.isSelectable) {
                      const config = getLeaveLimitConfig();
                      if (config.enabled) {
                        const availability = checkLeaveAvailability(day.date, currentUser.id);
                        
                        if (availability.dailyLimit === 0) {
                          slotInfo = { status: 'zero', text: '0', color: 'rgb(239, 68, 68)' }; // Red
                        } else if (availability.status === 'full') {
                          slotInfo = { status: 'full', text: `${availability.remainingSlots}`, color: 'rgb(239, 68, 68)' }; // Red
                        } else if (availability.status === 'limited') {
                          slotInfo = { status: 'limited', text: `${availability.remainingSlots}`, color: 'rgb(251, 191, 36)' }; // Yellow
                        } else {
                          slotInfo = { status: 'available', text: `${availability.remainingSlots}`, color: 'rgb(34, 197, 94)' }; // Green
                        }
                      }
                    }
                    
                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => day.isCurrentMonth && handleDateSelect(day.date, day.isSelectable)}
                        disabled={isDisabled}
                        style={{
                          backgroundColor: !day.isCurrentMonth
                            ? 'rgba(31, 41, 55, 0.2)'
                            : (day.isStartDate || day.isEndDate)
                            ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.3)`
                            : day.isInRange
                            ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.15)`
                            : day.isSelectable
                            ? 'rgba(55, 65, 81, 0.3)'
                            : 'rgba(31, 41, 55, 0.3)',
                          borderColor: !day.isCurrentMonth
                            ? 'rgba(31, 41, 55, 0.3)'
                            : (day.isStartDate || day.isEndDate)
                            ? leaveColor
                            : day.isInRange
                            ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.3)`
                            : day.isSelectable
                            ? 'rgba(75, 85, 99, 0.4)'
                            : 'rgba(55, 65, 81, 0.3)',
                          boxShadow: (day.isStartDate || day.isEndDate)
                            ? `0 0 0 2px rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.5)`
                            : 'none'
                        }}
                        className={`
                          min-h-[50px] p-1 rounded border transition-all text-center relative
                          ${!day.isCurrentMonth
                            ? 'opacity-30 cursor-not-allowed'
                            : day.isSelectable
                            ? 'cursor-pointer hover:opacity-80'
                            : 'opacity-40 cursor-not-allowed'
                          }
                        `}
                      >
                        <div 
                          style={{
                            color: !day.isCurrentMonth
                              ? 'rgb(75, 85, 99)'
                              : (day.isStartDate || day.isEndDate || day.isInRange)
                              ? leaveColor
                              : day.isSelectable && day.isCurrentMonth
                              ? 'rgb(209, 213, 219)'
                              : day.isCurrentMonth
                              ? 'rgb(107, 114, 128)'
                              : 'rgb(75, 85, 99)'
                          }}
                          className="text-[11px] font-bold"
                        >
                          {day.dayNumber}
                        </div>
                        
                        {/* ✅ EXISTING REQUEST BADGE (PENDING/APPROVED) */}
                        {existingRequestBadge && (
                          <div 
                            className="absolute top-0.5 left-0.5 text-[10px] font-bold"
                            style={{
                              color: existingRequestBadge.color,
                            }}
                            title={existingRequestBadge.status === 'pending' 
                              ? 'Pending leave request on this date' 
                              : 'Approved leave on this date'
                            }
                          >
                            {existingRequestBadge.icon}
                          </div>
                        )}
                        
                        {/* ✅ SLOT AVAILABILITY INDICATOR */}
                        {slotInfo && (
                          <div 
                            className="absolute bottom-0.5 right-0.5 text-[8px] font-bold px-1 rounded"
                            style={{
                              backgroundColor: slotInfo.status === 'zero' || slotInfo.status === 'full' 
                                ? 'rgba(239, 68, 68, 0.2)' 
                                : slotInfo.status === 'limited'
                                ? 'rgba(251, 191, 36, 0.2)'
                                : 'rgba(34, 197, 94, 0.2)',
                              color: slotInfo.color,
                              border: `1px solid ${slotInfo.color}`
                            }}
                            title={slotInfo.status === 'zero' 
                              ? 'No slots - Daily limit is 0'
                              : slotInfo.status === 'full'
                              ? 'No slots remaining - FULL'
                              : `${slotInfo.text} slot(s) remaining`
                            }
                          >
                            {slotInfo.status === 'zero' ? '⚠️' : slotInfo.text}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Dates Info */}
                {startDate && endDate && currentUser && (() => {
                  const workingDays = countWorkingDays(startDate, endDate, currentUser.id);
                  return (
                    <>
                      <div className="p-2 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                        <div className="flex items-start gap-2">
                          <CheckCircle className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-purple-400 text-xs font-medium">
                              {startDate} to {endDate}
                            </p>
                            <p className="text-gray-300 text-[10px] mt-0.5">
                              <strong>{workingDays} working day(s)</strong> leave requested (excluding day-offs)
                            </p>
                            <button
                              type="button"
                              onClick={resetCalendarSelection}
                              className="text-[10px] text-blue-400 hover:text-blue-300 mt-1 underline"
                            >
                              Reset selection
                            </button>
                          </div>
                        </div>
                      </div>
                      
                      {/* ✅ PHASE 1B: AVAILABILITY INDICATOR */}
                      {leaveType && leaveType.toLowerCase().includes('vacation') && dateAvailability.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {dateAvailability.map((avail, idx) => {
                            // ✅ FIX: Special handling for zero limit
                            const isZeroLimit = avail.dailyLimit === 0;
                            
                            const statusColor = 
                              avail.status === 'available' ? { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/30', icon: '🟢' } :
                              avail.status === 'limited' ? { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/30', icon: '🟡' } :
                              { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30', icon: '🔴' };
                            
                            return (
                              <div key={idx} className={`p-2 ${statusColor.bg} border ${statusColor.border} rounded-lg`}>
                                <div className="flex items-start gap-2">
                                  <Users className={`w-3 h-3 ${statusColor.text} mt-0.5 flex-shrink-0`} />
                                  <div className="flex-1">
                                    {isZeroLimit ? (
                                      <>
                                        <p className={`${statusColor.text} text-[10px] font-medium`}>
                                          {statusColor.icon} {avail.date}: <strong>No Slots Available - Daily limit is 0</strong>
                                        </p>
                                        <p className="text-gray-400 text-[9px] mt-0.5">
                                          Your department has insufficient staff for leave limits. Contact HR for emergency requests.
                                        </p>
                                      </>
                                    ) : (
                                      <>
                                        <p className={`${statusColor.text} text-[10px] font-medium`}>
                                          {statusColor.icon} {avail.date}: {avail.approvedCount}/{avail.dailyLimit} approved • {avail.remainingSlots} slots left ({avail.percentage}%)
                                        </p>
                                        {avail.shift && avail.shiftLimit !== undefined && (
                                          <p className="text-gray-400 text-[9px] mt-0.5">
                                            {avail.shift} Shift: {avail.shiftApprovedCount}/{avail.shiftLimit} • {avail.shiftRemainingSlots} left
                                          </p>
                                        )}
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                          
                          {showAvailabilityWarning && (
                            <div className="p-2 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                              <div className="flex items-start gap-2">
                                <AlertCircle className="w-3 h-3 text-orange-400 mt-0.5 flex-shrink-0" />
                                <p className="text-orange-400 text-[10px]">
                                  ⚠️ <strong>Limited availability</strong> - Submit early for better approval chances (First Come First Serve)
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  );
                })()}

                {!startDate && (
                  <div className="p-2 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-blue-400 text-xs font-medium">Select Start Date</p>
                        <p className="text-gray-300 text-[10px] mt-0.5">
                          {leaveType && (leaveType.toLowerCase().includes('sick') || leaveType.toLowerCase().includes('emergency')) ? (
                            <>Leave can start from <strong>{formatDateYYYYMMDD(getSystemDate())}</strong> (today) onwards</>
                          ) : (
                            <>Leave must start from <strong>{getNextMonday()}</strong> (next Monday) onwards</>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {startDate && !endDate && (
                  <div className="p-2 bg-green-500/10 border border-green-500/30 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-green-400 text-xs font-medium">Now Select End Date</p>
                        <p className="text-gray-300 text-[10px] mt-0.5">
                          Start: <strong>{startDate}</strong> - Click another date to set end
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {/* Date Selection Legend */}
                  <div className="flex flex-wrap items-center gap-3 text-[10px] p-2 bg-gray-800/30 rounded-lg">
                    <div className="flex items-center gap-1">
                      <div 
                        className="w-3 h-3 border rounded" 
                        style={{ 
                          backgroundColor: `${getLeaveTypeColor()}40`, 
                          borderColor: getLeaveTypeColor() 
                        }}
                      ></div>
                      <span className="text-gray-400">Selected Date</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-gray-700/30 border border-gray-600/40 rounded"></div>
                      <span className="text-gray-400">Available</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-gray-800/30 border border-gray-700/30 rounded opacity-40"></div>
                      <span className="text-gray-400">Not Available</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-amber-400 font-bold">⏳</span>
                      <span className="text-gray-400">Pending</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-green-400 font-bold">✓</span>
                      <span className="text-gray-400">Approved</span>
                    </div>
                  </div>
                  
                  {/* ✅ SLOT AVAILABILITY LEGEND */}
                  {getLeaveLimitConfig().enabled && (
                    <div className="flex flex-wrap items-center gap-3 text-[10px] p-2 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                      <AlertCircle className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                      <span className="text-blue-400 font-medium">Slot Indicators:</span>
                      <div className="flex items-center gap-1">
                        <div className="w-4 h-3.5 bg-green-500/20 border border-green-500 rounded text-[8px] font-bold text-green-400 flex items-center justify-center">
                          3
                        </div>
                        <span className="text-gray-400">Available</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-4 h-3.5 bg-yellow-500/20 border border-yellow-500 rounded text-[8px] font-bold text-yellow-400 flex items-center justify-center">
                          1
                        </div>
                        <span className="text-gray-400">Limited</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-4 h-3.5 bg-red-500/20 border border-red-500 rounded text-[8px] font-bold text-red-400 flex items-center justify-center">
                          0
                        </div>
                        <span className="text-gray-400">Full</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-4 h-3.5 bg-red-500/20 border border-red-500 rounded text-[8px] font-bold text-red-400 flex items-center justify-center">
                          ⚠️
                        </div>
                        <span className="text-gray-400">Zero Limit</span>
                      </div>
                      {leaveType.toLowerCase().includes('vacation') && (
                        <span className="text-red-400 text-[9px] ml-2">• Vacation: Full = Auto-deny</span>
                      )}
                      {(leaveType.toLowerCase().includes('sick') || leaveType.toLowerCase().includes('emergency')) && (
                        <span className="text-yellow-400 text-[9px] ml-2">• {leaveType}: HR can override if full</span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN: LEAVE TYPE & REASON */}
              <div className="space-y-4">
                {shouldShowDropdown() ? (
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      {currentUser?.gender === 'Female' ? 'Select Maternity Leave Type' : 'Select Parental Leave Type'} <span className="text-pink-400">*</span>
                    </label>
                    <select
                      value={leaveType}
                      onChange={(e) => setLeaveType(e.target.value)}
                      className={`w-full bg-input border rounded-lg px-4 py-2 text-white focus:outline-none ${
                        currentUser?.gender === 'Female' 
                          ? 'border-pink-500/50 focus:border-pink-500' 
                          : 'border-purple-500/50 focus:border-purple-500'
                      }`}
                      required
                    >
                      <option value="">{currentUser?.gender === 'Female' ? 'Select maternity leave type' : 'Select parental leave type'}</option>
                      {getParentalLeaveSubTypes().map(lt => {
                        const balance = leaveBalance[lt.name];
                        const available = balance?.available || lt.maxDaysPerYear;
                        
                        const typeMatch = lt.name.match(/\((.*?)\)/);
                        const typeName = typeMatch ? typeMatch[1] : lt.name;
                        
                        return (
                          <option key={lt.id} value={lt.name}>
                            {typeName} — {lt.maxDaysPerYear} days
                          </option>
                        );
                      })}
                    </select>
                    <div className="mt-2 space-y-1">
                      {currentUser?.gender === 'Female' ? (
                        <>
                          <p className="text-xs text-pink-400">
                            ✔ Maternity: Paid by SSS, NOT the company (company advances, then reimbursed)
                          </p>
                          {currentUser && !currentUser.soloParent && (
                            <p className="text-xs text-gray-400">
                              ℹ️ Solo Parent option not available (your profile is not set as Solo Parent)
                            </p>
                          )}
                          {currentUser && currentUser.soloParent && (
                            <p className="text-xs text-emerald-400">
                              ✓ Solo Parent option available (qualified for 120-day leave)
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-xs text-purple-400">
                          ✔ Paternity: For married male employees (7 days with pay)
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Leave Type</label>
                    <div className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-2.5 text-white">
                      {leaveType}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Selected from leave card
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Reason</label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full bg-input border border-border rounded-lg px-4 py-2 text-white focus:border-yellow-500 focus:outline-none resize-none"
                    rows={4}
                    placeholder="Brief reason for leave..."
                    required
                  />
                </div>

                {/* ✅ FILE ATTACHMENTS - Only for Sick Leave and Emergency Leave */}
                {leaveType && (leaveType.toLowerCase().includes('sick') || leaveType.toLowerCase().includes('emergency')) && (
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      Supporting Documents {leaveType.toLowerCase().includes('sick') ? '(Medical Certificate, etc.)' : '(Proof of Emergency)'}
                    </label>
                    <FileUploadDropzone
                      files={attachments}
                      onFilesChange={setAttachments}
                      maxFiles={5}
                      maxSizeMB={10}
                      onFileClick={(file, index) => {
                        setPreviewFiles(attachments);
                        setPreviewInitialIndex(index);
                        setShowPreviewModal(true);
                      }}
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      💡 Tip: Uploading supporting documents helps HR verify your request faster
                    </p>
                  </div>
                )}

                {autoCalculatedDays && startDate && endDate && (
                  <div className="p-3 bg-pink-500/10 border border-pink-500/30 rounded-lg">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-pink-400" />
                      <p className="text-pink-400 text-sm">
                        End date auto-calculated for {autoCalculatedDays}-day leave period
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={!startDate || !leaveType || !reason || isSubmitDisabled()}
                    className={`flex-1 py-2.5 rounded-lg transition-all duration-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed ${getSubmitButtonClass()}`}
                  >
                    {getSubmitButtonText()}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLeaveForm(false);
                      setStartDate('');
                      setEndDate('');
                      setLeaveType('');
                      setReason('');
                      setAttachments([]); // ✅ Clear attachments
                      setAutoCalculatedDays(null);
                      setIsSelectingStartDate(true);
                    }}
                    className="px-6 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
            
            {leaveType && leaveBalance[leaveType]?.available <= 0 && (
              <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg mt-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-red-400 font-medium mb-1">No Leave Balance Available</p>
                    <p className="text-sm text-red-300">
                      You have already used all {leaveBalance[leaveType]?.total} days of {leaveType}. 
                      Please wait for the next accrual period or contact HR.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Leave Balance - Dynamic Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {consolidatedLeaveTypes.map(lt => {
          const balance = leaveBalance[lt.name] || { available: lt.maxDaysPerYear, used: 0, total: lt.maxDaysPerYear, color: lt.color };
          const percentage = (balance.available / balance.total) * 100;
          
          // ✅ For display purposes, show "No balance" message but keep card clickable
          const hasNoBalance = balance.available <= 0;
          
          // ✅ Extract simplified name for Maternity/Paternity leaves
          const getDisplayName = (name: string) => {
            // For Maternity Leave, show just "Maternity Leave"
            if (name.toLowerCase().includes('maternity')) {
              return 'Maternity Leave';
            }
            return name;
          };
          
          const displayName = getDisplayName(lt.name);
          
          return (
            <div 
              key={lt.id} 
              className="dashboard-card cursor-pointer hover:scale-105 hover:shadow-lg transition-all duration-300"
              onClick={() => handleLeaveCardClick(lt.name, balance)}
              style={{ borderColor: `${lt.color}30` }}
            >
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-white text-[16px]">{displayName}</h4>
                <div 
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: `${lt.color}20` }}
                >
                  <span style={{ color: lt.color }}>
                    {getLeaveIcon(lt.name)}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Available</span>
                  <span style={{ color: lt.color }}>
                    {balance.available} days
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Used</span>
                  <span className="text-white">{balance.used} days</span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-2 mt-3">
                  <div
                    className="h-2 rounded-full transition-all duration-300"
                    style={{ 
                      width: `${percentage}%`,
                      background: `linear-gradient(to right, ${lt.color}, ${lt.color}dd)`
                    }}
                  ></div>
                </div>
                {lt.description && (
                  <p className="text-xs text-gray-500 mt-2">{lt.description}</p>
                )}
                {/* ✅ Show warning message when balance is 0 */}
                {hasNoBalance && (
                  <div className="mt-3 p-2 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <p className="text-xs text-red-400">
                      ⚠️ No balance available (Submit will be disabled)
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Leave History */}
      <div className="dashboard-card">
        <h3 className="text-white mb-4">Leave Application History</h3>
        
        {leaveHistory.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4 opacity-50" />
            <p className="text-gray-400 mb-2">No leave requests yet</p>
            <p className="text-gray-500 text-sm">Click on a leave card to submit your first leave request</p>
          </div>
        ) : (
          <div className="space-y-4">
            {leaveHistory.map((leave) => {
              // ✅ DYNAMIC COLOR CODING based on Leave Type
              const leaveTypeData = leaveTypes.find(lt => 
                leave.type === lt.name || 
                leave.type.toLowerCase().includes(lt.name.toLowerCase().replace('leave', '').trim())
              );
              
              const leaveColor = leaveTypeData?.color || '#6b7280'; // Default gray if not found
              
              return (
                <div
                  key={leave.id}
                  className="p-4 bg-gray-800/50 hover:bg-gray-800/70 rounded-lg transition-colors"
                  style={{ borderLeft: `4px solid ${leaveColor}` }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-start gap-3">
                      <div style={{ color: leaveColor }}>
                        {getStatusIcon(leave.status)}
                      </div>
                      <div className="flex-1">
                        <h4 className="mb-1 font-medium" style={{ color: leaveColor }}>{leave.type}</h4>
                        <p className="text-gray-400 text-sm">{leave.reason}</p>
                        
                        {/* ✅ REJECTION REASON DISPLAY */}
                        {leave.status === 'rejected' && leave.rejectionReason && (
                          <div className="mt-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                            <p className="text-red-400 text-xs font-semibold mb-1">❌ Rejection Reason:</p>
                            <p className="text-red-300 text-sm">{leave.rejectionReason}</p>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs border ${getStatusBadge(leave.status)}`}>
                        {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
                      </span>
                      {/* ✅ TEMPORARY DELETE BUTTON for testing */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteLeave(leave.id, leave.type);
                        }}
                        className="p-2 hover:bg-red-500/20 rounded-lg transition-colors group"
                        title="Delete request (for testing)"
                      >
                        <Trash2 className="w-4 h-4 text-gray-500 group-hover:text-red-400 transition-colors" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 pt-3 border-t border-gray-700">
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Duration</p>
                      <p className="text-sm font-medium" style={{ color: leaveColor }}>
                        {leave.days} day(s)
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Period</p>
                      <p className="text-white text-sm">{leave.startDate} - {leave.endDate}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Submitted</p>
                      <p className="text-white text-sm">{leave.submittedDate}</p>
                    </div>
                    {leave.reviewedBy && (
                      <div>
                        <p className="text-gray-400 text-xs mb-1">Reviewed By</p>
                        <p className="text-white text-sm">{leave.reviewedBy}</p>
                      </div>
                    )}
                  </div>

                  {/* ✅ ATTACHMENTS DISPLAY */}
                  {leave.attachments && leave.attachments.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-700">
                      <p className="text-gray-400 text-xs mb-2">Attachments ({leave.attachments.length})</p>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                        {leave.attachments.map((file, index) => (
                          <button
                            key={file.id}
                            onClick={() => {
                              setPreviewFiles(leave.attachments!);
                              setPreviewInitialIndex(index);
                              setShowPreviewModal(true);
                            }}
                            className="flex items-center gap-2 p-2 bg-gray-800/50 hover:bg-blue-500/10 border border-gray-700 hover:border-blue-500/50 rounded-lg transition-colors group text-left"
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
                </div>
              );
            })}
          </div>
        )}
      </div>
      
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

export default LeavePage;