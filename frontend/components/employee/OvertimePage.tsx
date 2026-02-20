import { useState, useEffect } from 'react';
import { Clock, Calendar, DollarSign, CheckCircle, XCircle, AlertCircle, Plus, Info, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import {
  getOvertimeRequestsByEmployee,
  addOvertimeRequest,
  deleteOvertimeRequest,
  OvertimeRequest,
} from '../../utils/requestStorage';
import { getSalaryConfig, setSalaryConfig } from '../../utils/payrollStorage';
import { getAllUsers } from '../../utils/userStorage';
import { 
  getSystemDate, 
  formatDateYYYYMMDD, 
  isTestModeEnabled, 
  setTestMode, 
  setTestDate 
} from '../../utils/systemDateStorage'; // ✅ IMPORT CENTRALIZED TEST DATE SYSTEM
import { getAttendanceByEmployee, getScheduleByEmployee } from '../../utils/attendanceStorage'; // ✅ IMPORT ATTENDANCE FUNCTIONS
import { calculateWorkingDaysInMonth } from '../../utils/workingDaysCalculator'; // ✅ DYNAMIC WORKING DAYS
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger'; // ✅ AUDIT LOGGING
import { getPhilippineHolidays, isHoliday } from '../../utils/philippineHolidays'; // ✅ HOLIDAY DETECTION
import { calculateExpectedShift } from '../../utils/scheduleRotationUtils'; // ✅ FALLBACK SHIFT CALCULATION
import { Moon, Sun, Flag, Calendar as CalendarIcon, Sparkles } from 'lucide-react'; // ✅ ICONS FOR INDICATORS

interface OvertimeRate {
  id: string;
  name: string;
  multiplier: number;
  description: string;
  isActive: boolean;
}

function OvertimePage() {
  const [showOTForm, setShowOTForm] = useState(false);
  const [otDate, setOtDate] = useState('');
  const [otHours, setOtHours] = useState('');
  const [otType, setOtType] = useState('');
  const [otReason, setOtReason] = useState('');
  const [overtimeHistory, setOvertimeHistory] = useState<OvertimeRequest[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [hourlyRate, setHourlyRate] = useState(0);
  const [overtimeRates, setOvertimeRates] = useState<OvertimeRate[]>([]);
  
  // ✅ CALENDAR STATE
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  
  // ✅ FILTER STATE
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  
  // ✅ TESTING MODE STATE - SYNC WITH CENTRALIZED SYSTEM
  const [testingMode, setTestingModeState] = useState(isTestModeEnabled());
  const [testingDate, setTestingDateState] = useState(() => {
    const systemDate = getSystemDate();
    return formatDateYYYYMMDD(systemDate);
  });

  // Load overtime rates from Payroll Configuration
  useEffect(() => {
    const savedOTRates = localStorage.getItem('payroll_overtime_rates');
    if (savedOTRates) {
      const rates = JSON.parse(savedOTRates);
      // Only show active overtime rates
      setOvertimeRates(rates.filter((ot: OvertimeRate) => ot.isActive));
    } else {
      // ✅ Default overtime rates if not configured (aligned with DOLE Labor Code)
      setOvertimeRates([
        { id: 'regular-ot', name: 'Regular Overtime', multiplier: 1.25, description: 'Work beyond 8 hours on regular workday', isActive: true },
        { id: 'restday-ot', name: 'Rest Day Overtime', multiplier: 1.30, description: 'Work on rest day', isActive: true },
        { id: 'special-holiday', name: 'Special Holiday', multiplier: 1.30, description: 'Work on special non-working holiday', isActive: true },
        { id: 'regular-holiday', name: 'Regular Holiday', multiplier: 2.00, description: 'Work on regular holiday', isActive: true },
        { id: 'night-differential', name: 'Night Differential', multiplier: 0.10, description: 'Work between 10:00 PM - 6:00 AM (additional 10% only)', isActive: true }
      ]);
    }
  }, []);

  // ✅ LISTEN FOR EMPLOYEE DATA UPDATES (Real-time refresh when employee info is updated)
  useEffect(() => {
    const handleEmployeeDataUpdate = (e: any) => {
      console.log('🔄 Employee data updated - refreshing overtime data...', e.detail);
      const user = localStorage.getItem('currentUser');
      if (user) {
        const userData = JSON.parse(user);
        setCurrentUser(userData);
        loadOvertimeRequests(userData.id);
      }
    };

    window.addEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
    return () => window.removeEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
  }, []);

  // Load overtime records
  useEffect(() => {
    const user = localStorage.getItem('currentUser');
    if (user) {
      const userData = JSON.parse(user);
      setCurrentUser(userData);
      loadOvertimeRequests(userData.id);
      
      // ✅ CALCULATE HOURLY RATE FROM USER'S SALARY
      // Method 1: Try to get from salary config
      const salaryConfig = getSalaryConfig(userData.id);
      console.log('🔍 Salary config lookup for employee:', userData.id, salaryConfig);
      
      if (salaryConfig && salaryConfig.hourlyRate) {
        setHourlyRate(salaryConfig.hourlyRate);
        console.log('✅ Hourly rate from salary config:', salaryConfig.hourlyRate);
      } else {
        // Method 2: Calculate from user's monthly salary and AUTO-SAVE to config
        // Formula: Monthly Salary ÷ 26 working days ÷ 8 hours
        const allUsers = getAllUsers();
        const userDetails = allUsers.find(u => u.id === userData.id);
        
        console.log('🔍 User details lookup:', userDetails);
        
        if (userDetails && userDetails.basicSalary) {
          const monthlySalary = parseFloat(userDetails.basicSalary);
          
          // ✅ DYNAMIC DAILY RATE BASED ON CURRENT MONTH
          const currentDate = getSystemDate();
          const currentYear = currentDate.getFullYear();
          const currentMonth = currentDate.getMonth() + 1;
          const workingDaysThisMonth = calculateWorkingDaysInMonth(currentYear, currentMonth, userData.id);
          
          const dailyRate = monthlySalary / workingDaysThisMonth;
          const calculatedHourlyRate = dailyRate / 8;
          
          // ✅ AUTO-INITIALIZE SALARY CONFIG FOR THIS EMPLOYEE
          setSalaryConfig({
            employeeId: userData.id,
            basicSalary: monthlySalary,
            dailyRate: dailyRate,
            hourlyRate: calculatedHourlyRate,
            overtimeRate: calculatedHourlyRate * 1.25,
            allowances: {
              rice: 0,
              transportation: 0,
              communication: 0
            }
          });
          
          setHourlyRate(calculatedHourlyRate);
          console.log('✅ Hourly rate calculated and saved to config:', {
            employeeId: userData.id,
            employeeName: userDetails.fullName,
            monthlySalary: monthlySalary,
            workingDaysThisMonth: workingDaysThisMonth,
            dailyRate: dailyRate,
            hourlyRate: calculatedHourlyRate
          });
        } else {
          // Fallback: Use default rate
          setHourlyRate(100);
          console.log('⚠️ Using default hourly rate: 100');
        }
      }
    }
  }, []);

  const loadOvertimeRequests = (employeeId: string) => {
    const requests = getOvertimeRequestsByEmployee(employeeId);
    setOvertimeHistory(requests);
  };

  // ✅ GET MULTIPLIER FOR COMBINED OT TYPES
  const getMultiplierForType = (typeName: string): number => {
    // ✅ PRIORITY 1: Check for COMBINED types first (contains ' + ')
    // This must be checked BEFORE single-type checks to avoid premature return
    if (typeName.includes(' + ')) {
      const types = typeName.split(' + ');
      let baseMultiplier = 0;
      let hasNightShift = false;
      
      console.log(`   🔍 Processing COMBINED OT type: "${typeName}"`);
      
      types.forEach(type => {
        const searchName = type.trim();
        
        // ✅ DETECT NIGHT SHIFT (will be applied multiplicatively later)
        if (searchName === 'Night Shift') {
          hasNightShift = true;
          console.log('   ✅ Night Shift component detected');
        } else {
          console.log(`   🔍 Checking base component: "${searchName}"`);
          
          // ✅ SPECIAL HANDLING: Check for special compound scenarios first
          if (searchName.includes('Regular Holiday Overtime on Rest Day')) {
            baseMultiplier = 3.38;
            console.log('   ✅ Base: Regular Holiday Overtime on Rest Day = 3.38×');
          } else if (searchName.includes('Special Holiday Overtime on Rest Day')) {
            baseMultiplier = 1.95;
            console.log('   ✅ Base: Special Holiday Overtime on Rest Day = 1.95×');
          } else if (searchName.includes('Regular Holiday Overtime')) {
            baseMultiplier = 2.60;
            console.log('   ✅ Base: Regular Holiday Overtime = 2.60×');
          } else if (searchName.includes('Special Holiday Overtime')) {
            baseMultiplier = 1.69;
            console.log('   ✅ Base: Special Holiday Overtime = 1.69×');
          } else if (searchName.includes('Rest Day Overtime')) {
            baseMultiplier = 1.69;
            console.log('   ✅ Base: Rest Day Overtime = 1.69×');
          } else {
            // For other types, find in overtimeRates array
            const rate = overtimeRates.find(ot => 
              ot.name.toLowerCase().includes(searchName.toLowerCase())
            );
            if (rate && rate.multiplier > baseMultiplier) {
              baseMultiplier = rate.multiplier;
              console.log(`   ✅ Base: ${searchName} = ${rate.multiplier}×`);
            }
          }
        }
      });
      
      // If no base multiplier found, default to Regular OT
      if (baseMultiplier === 0) {
        baseMultiplier = 1.25;
        console.log('   ⚠️ No base found, defaulting to Regular OT = 1.25×');
      }
      
      // ✅ APPLY NIGHT SHIFT MULTIPLICATIVELY (Philippine Labor Law)
      // Night Differential = Base Rate × 1.10 (110%, not additive +10%)
      // Example: RD OT + ND = 1.69 × 1.10 = 1.859×
      if (hasNightShift) {
        const beforeNightShift = baseMultiplier;
        baseMultiplier = baseMultiplier * 1.10;
        console.log(`   🧮 FINAL Multiplier: ${beforeNightShift} (base) × 1.10 (night) = ${baseMultiplier.toFixed(3)}×`);
      } else {
        console.log(`   🧮 FINAL Multiplier: ${baseMultiplier}× (no night shift)`);
      }
      
      return parseFloat(baseMultiplier.toFixed(3));
    }
    
    // ✅ PRIORITY 2: SPECIAL CASE - Compound scenarios (Holiday + Rest Day)
    if (typeName.includes('Regular Holiday Overtime on Rest Day')) {
      // Regular Holiday on Rest Day OT = 2.60 × 1.30 = 3.38×
      console.log('   🧮 Regular Holiday on Rest Day OT: 2.60 × 1.30 = 3.38×');
      return 3.38;
    }
    if (typeName.includes('Special Holiday Overtime on Rest Day')) {
      // Special Holiday on Rest Day OT = 1.50 × 1.30 = 1.95×
      console.log('   🧮 Special Holiday Overtime on Rest Day OT: 1.50 × 1.30 = 1.95×');
      return 1.95;
    }
    
    // ✅ PRIORITY 3: SPECIAL CASE - Holiday Overtime & Rest Day Overtime use MULTIPLICATIVE calculation
    // Philippine Labor Law: OT on Special Day = Special Day Rate × OT Rate (1.30×)
    if (typeName.includes('Regular Holiday Overtime')) {
      // Regular Holiday OT = 2.00 × 1.30 = 2.60×
      console.log('   🧮 Regular Holiday OT: 2.00 × 1.30 = 2.60×');
      return 2.60;
    }
    if (typeName.includes('Special Holiday Overtime')) {
      // Special Holiday OT = 1.30 × 1.30 = 1.69×
      console.log('   🧮 Special Holiday OT: 1.30 × 1.30 = 1.69×');
      return 1.69;
    }
    if (typeName.includes('Rest Day Overtime')) {
      // Rest Day OT = 1.30 × 1.30 = 1.69×
      console.log('   🧮 Rest Day OT: 1.30 × 1.30 = 1.69×');
      return 1.69;
    }
    
    // ✅ PRIORITY 4: Single type - find exact match
    const rate = overtimeRates.find(ot => ot.name === typeName);
    return rate ? rate.multiplier : 1.25;
  };

  // ✅ GET DESCRIPTION FOR COMBINED OT TYPES
  const getDescriptionForType = (typeName: string): string => {
    // Compound scenarios (Holiday + Rest Day)
    if (typeName.includes('Regular Holiday Overtime on Rest Day')) {
      return 'Holiday on Rest Day rate (2.60×) × OT rate (1.30×) = 3.38×';
    }
    if (typeName.includes('Special Holiday Overtime on Rest Day')) {
      return 'Holiday on Rest Day rate (1.50×) × OT rate (1.30×) = 1.95×';
    }
    
    // Holiday overtime & Rest Day overtime descriptions (multiplicative rates)
    if (typeName.includes('Regular Holiday Overtime')) {
      return 'Holiday rate (2.00×) × OT rate (1.30×) = 2.60×';
    }
    if (typeName.includes('Special Holiday Overtime')) {
      return 'Holiday rate (1.30×) × OT rate (1.30×) = 1.69×';
    }
    if (typeName.includes('Rest Day Overtime')) {
      return 'Rest Day rate (1.30×) × OT rate (1.30×) = 1.69×';
    }
    
    if (typeName.includes(' + ')) {
      const types = typeName.split(' + ');
      
      // Extract base type and modifiers
      const baseType = types[0]; // e.g., "Regular Overtime"
      const modifiers = types.slice(1); // e.g., ["Night Shift"]
      
      if (modifiers.length > 0) {
        return `${baseType} with ${modifiers.join(' + ')}`;
      }
      return `Based on: ${types.join(', ')}`;
    }
    
    // Single type descriptions
    if (typeName.includes('Night Shift Overtime')) return 'Night shift work';
    if (typeName.includes('Rest Day')) return 'Work on rest day';
    if (typeName.includes('Regular Overtime')) return 'Overtime on regular workday';
    return 'Overtime work';
  };

  const handleSubmitOT = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentUser) return;
    
    // ✅ FINAL SAFETY CHECK: Prevent duplicate submissions
    if (dateHasOTRequest(otDate)) {
      toast.error('Duplicate Request Blocked!', {
        description: `You already have an overtime request for ${otDate}. Cannot submit duplicate requests.`
      });
      return;
    }
    
    const hours = parseFloat(otHours);
    const baseRate = hourlyRate || 100;
    const multiplier = getMultiplierForType(otType);
    const estimatedPay = hours * baseRate * multiplier;

    addOvertimeRequest({
      employeeId: currentUser.id,
      employeeName: currentUser.fullName, // ✅ FIXED: Use fullName, not name
      date: otDate,
      startTime: '16:00', // ✅ UPDATED: Start after Day Shift (6 AM - 4 PM)
      endTime: `${16 + hours}:00`,
      hours: hours,
      type: otType,
      reason: otReason,
      status: 'pending',
      submittedDate: formatDateYYYYMMDD(getSystemDate()), // ✅ Use centralized test date
      rate: multiplier,
      estimatedPay: parseFloat(estimatedPay.toFixed(2)),
    });

    toast.success('Overtime Request Submitted!', {
      description: `${hours} hours on ${otDate} - Est. pay: ₱${estimatedPay.toFixed(2)}`
    });

    // ✅ AUDIT LOG - Overtime Submitted
    const currentUserData = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    addAuditLog(
      currentUserData.username || currentUser.id,
      currentUserData.role || 'Employee',
      AUDIT_ACTIONS.OVERTIME_SUBMITTED,
      AUDIT_MODULES.OVERTIME,
      `Submitted overtime request - Date: ${otDate}, Hours: ${hours}, Type: ${otType}, Est. Pay: ₱${estimatedPay.toFixed(2)}${otReason ? `, Reason: ${otReason.substring(0, 50)}...` : ''}`,
      { employeeId: currentUser.id, employeeName: currentUser.name || currentUser.fullName, date: otDate, hours, type: otType, estimatedPay: parseFloat(estimatedPay.toFixed(2)) }
    );

    loadOvertimeRequests(currentUser.id);

    setShowOTForm(false);
    setOtDate('');
    setOtHours('');
    setOtType('');
    setOtReason('');
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
      case 'paid': // ✅ Show green checkmark for paid overtime
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'rejected':
        return <XCircle className="w-5 h-5 text-red-400" />;
      case 'supervisor-approved': // ✅ Show blue clock for supervisor-approved (waiting for HR)
        return <Clock className="w-5 h-5 text-blue-400" />;
      default:
        return <Clock className="w-5 h-5 text-yellow-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid': // ✅ Bright green for PAID status
        return 'bg-green-500/20 text-green-300 border-green-500/40 font-medium';
      case 'approved':
        return 'bg-green-500/10 text-green-400 border-green-500/30';
      case 'rejected':
        return 'bg-red-500/10 text-red-400 border-red-500/30';
      case 'supervisor-approved': // ✅ Blue for awaiting HR approval
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      default:
        return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30';
    }
  };

  const getOTTypeColor = (type: string) => {
    const rate = overtimeRates.find(ot => ot.name === type);
    if (!rate) return 'bg-gray-500/10 text-gray-400 border-gray-500/30';
    
    if (rate.multiplier >= 2.0) {
      return 'bg-orange-500/10 text-orange-400 border-orange-500/30';
    } else if (rate.multiplier >= 1.5) {
      return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
    } else if (rate.multiplier >= 1.3) {
      return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
    } else {
      return 'bg-green-500/10 text-green-400 border-green-500/30';
    }
  };

  // ✅ DELETE OVERTIME REQUEST FUNCTION
  const handleDeleteOT = (otId: string, otDate: string, otHours: number, status: string) => {
    const warningMessage = status === 'pending'
      ? `Are you sure you want to delete this overtime request?\n\nDate: ${otDate}\nHours: ${otHours}\n\nThis action cannot be undone.`
      : `⚠️ WARNING: This overtime request is already ${status.toUpperCase()}!\n\nDate: ${otDate}\nHours: ${otHours}\nStatus: ${status}\n\nDeleting this may affect payroll records and approvals.\nAre you absolutely sure you want to delete this?`;
    
    if (window.confirm(warningMessage)) {
      const success = deleteOvertimeRequest(otId);
      
      if (success) {
        toast.success('Overtime Request Deleted!', {
          description: `${otHours} hours OT on ${otDate} has been removed from all dashboards.`
        });
        
        // Reload overtime requests to update the list
        if (currentUser) {
          loadOvertimeRequests(currentUser.id);
        }
      } else {
        toast.error('Failed to delete overtime request');
      }
    }
  };

  // Calculate summary stats
  const totalOTHours = overtimeHistory
    .filter(ot => ot.status === 'approved' || ot.status === 'paid') // ✅ Include paid overtime
    .reduce((sum, ot) => sum + ot.hours, 0);
  
  const totalOTPay = overtimeHistory
    .filter(ot => ot.status === 'approved' || ot.status === 'paid') // ✅ Include paid overtime
    .reduce((sum, ot) => sum + ot.estimatedPay, 0);

  const pendingRequests = overtimeHistory.filter(ot => ot.status === 'pending').length;

  const estimatedOTPay = otHours && otType 
    ? (parseFloat(otHours) * (hourlyRate || 100) * getMultiplierForType(otType)).toFixed(2)
    : '0.00';

  // ✅ CHECK IF DATE ALREADY HAS AN OT REQUEST
  const dateHasOTRequest = (date: string): boolean => {
    return overtimeHistory.some(ot => ot.date === date);
  };

  // ✅ SMART DATE VALIDATION - Calculate eligible OT dates (excluding dates with existing requests)
  const getOvertimeEligibleDates = (): { dates: Set<string>, minDate: string, maxDate: string } => {
    if (!currentUser) return { dates: new Set(), minDate: '', maxDate: '' };
    
    // Get employee's attendance records
    const attendanceRecords = getAttendanceByEmployee(currentUser.id);
    const scheduleRecords = getScheduleByEmployee(currentUser.id);
    
    const eligibleDates = new Set<string>();
    let earliestDate = '';
    let latestDate = '';
    
    attendanceRecords.forEach((record) => {
      // ✅ SKIP dates that already have OT requests
      if (dateHasOTRequest(record.date)) {
        return; // Skip this date
      }
      
      // Get the schedule for this date to determine expected hours
      const schedule = scheduleRecords.find(s => s.date === record.date);
      const expectedHours = 8; // Default 8 hours
      
      // Check if employee has overtime hours (worked more than expected)
      // OR if status is 'overtime'
      if (record.hoursWorked > expectedHours || record.overtimeHours > 0 || record.status === 'overtime') {
        eligibleDates.add(record.date);
        
        // Track earliest and latest dates
        if (!earliestDate || record.date < earliestDate) {
          earliestDate = record.date;
        }
        if (!latestDate || record.date > latestDate) {
          latestDate = record.date;
        }
      }
    });
    
    // If no overtime dates found, use first attendance date as minimum
    if (!earliestDate && attendanceRecords.length > 0) {
      earliestDate = attendanceRecords.sort((a, b) => a.date.localeCompare(b.date))[0].date;
    }
    
    // Maximum date is today
    const today = formatDateYYYYMMDD(getSystemDate());
    latestDate = today;
    
    return { 
      dates: eligibleDates, 
      minDate: earliestDate || today, 
      maxDate: latestDate 
    };
  };

  // ✅ GET ATTENDANCE INFO FOR SELECTED DATE
  const getAttendanceInfo = (selectedDate: string) => {
    if (!selectedDate || !currentUser) return null;
    
    const attendanceRecords = getAttendanceByEmployee(currentUser.id);
    const record = attendanceRecords.find(a => a.date === selectedDate);
    
    return record;
  };

  // ✅ AUTO-DETECT OT TYPE BASED ON SCHEDULE AND HOLIDAYS (WITH COMBINATIONS)
  const autoDetectOTType = (selectedDate: string): string => {
    if (!selectedDate || !currentUser) return '';
    
    console.log('🔍 AUTO-DETECTING OT TYPE for date:', selectedDate);
    
    // Get employee's schedule for this date
    const scheduleRecords = getScheduleByEmployee(currentUser.id);
    let schedule = scheduleRecords.find(s => s.date === selectedDate);
    
    // ✅ FALLBACK: If no schedule exists, calculate expected shift (same as calendar!)
    let effectiveShift = schedule?.shift;
    if (!schedule || !effectiveShift) {
      const expectedShift = calculateExpectedShift(selectedDate, currentUser.id, 0, 0);
      effectiveShift = expectedShift.shift; // "Day", "Night", or "Off"
      console.log(`   ⚠️ No saved schedule - using calculated shift: "${effectiveShift}"`);
    } else {
      console.log(`   ✅ Found saved schedule: shift = "${effectiveShift}"`);
    }
    
    // Get attendance record
    const attendance = getAttendanceInfo(selectedDate);
    console.log('   📋 Attendance:', attendance);
    
    // Check if it's a holiday
    const holidayInfo = isHoliday(selectedDate);
    console.log('   🎉 Holiday Info:', holidayInfo);
    
    // ✅ DETERMINE BASE OT TYPE (what kind of day is it?)
    let baseOTType = '';
    
    // Check if it's a Rest Day first
    const isRestDay = effectiveShift?.toLowerCase() === 'off';
    console.log(`   🔍 Rest Day Check: effectiveShift = "${effectiveShift}" → isRestDay = ${isRestDay}`);
    
    // Priority 1: Check for COMPOUND scenarios (Holiday + Rest Day)
    if (holidayInfo && isRestDay) {
      if (holidayInfo.type === 'regular') {
        baseOTType = 'Regular Holiday Overtime on Rest Day';
        console.log('   ✅ Base Type: Regular Holiday Overtime on Rest Day (2.60× × 1.30 = 3.38×)');
      } else if (holidayInfo.type === 'special' || holidayInfo.type === 'islamic') {
        baseOTType = 'Special Holiday Overtime on Rest Day';
        console.log('   ✅ Base Type: Special Holiday Overtime on Rest Day (1.50× × 1.30 = 1.95×)');
      }
    }
    // Priority 2: Check if Holiday ONLY (not a rest day)
    else if (holidayInfo) {
      if (holidayInfo.type === 'regular') {
        baseOTType = 'Regular Holiday Overtime';
        console.log('   ✅ Base Type: Regular Holiday Overtime');
      } else if (holidayInfo.type === 'special' || holidayInfo.type === 'islamic') {
        baseOTType = 'Special Holiday Overtime';
        console.log('   ✅ Base Type: Special Holiday Overtime');
      }
    }
    // Priority 3: Check if Rest Day ONLY (not a holiday)
    else if (isRestDay) {
      baseOTType = 'Rest Day Overtime';
      console.log('   ✅ Base Type: Rest Day Overtime');
    }
    // Priority 4: Default to Regular Overtime (normal working day)
    else {
      baseOTType = 'Regular Overtime';
      console.log('   ✅ Base Type: Regular Overtime');
    }
    
    // ✅ CHECK MODIFIERS (Night Shift adds to base type)
    const modifiers: string[] = [];
    
    // ✅ PHILIPPINE LABOR LAW: Night Differential is NOT applied to OVERTIME hours on holidays!
    // ND only applies to:
    // - Regular hours on holidays (RH ND = 2.20×, SH ND = 1.43×)
    // - Overtime on regular days (OT + ND = 1.375×)
    // - Overtime on rest days (RD OT + ND = 1.859×)
    // 
    // ND does NOT apply to:
    // - Overtime on Regular Holidays (RH OT = 2.60×, NOT 2.86×)
    // - Overtime on Special Holidays (SH OT = 1.69×, NOT 1.859×)
    // - Overtime on Holiday + Rest Day (already includes compound premium)
    
    const isHolidayOvertimeOnly = 
      baseOTType === 'Regular Holiday Overtime' || 
      baseOTType === 'Special Holiday Overtime';
    
    const isHolidayRestDayOT = 
      baseOTType === 'Regular Holiday Overtime on Rest Day' ||
      baseOTType === 'Special Holiday Overtime on Rest Day';
    
    // Check if Night Shift (add as modifier)
    // ✅ IMPORTANT: Check BOTH schedule shift AND attendance shift!
    // On rest days, schedule shows "Off" but attendance shows actual shift worked
    console.log(`   🔍 Night Shift Check:`);
    console.log(`      - Schedule Shift: "${effectiveShift}"`);
    console.log(`      - Attendance Shift: "${attendance?.shift || 'N/A'}"`);
    console.log(`      - Base OT Type: "${baseOTType}"`);
    
    let isNightShift = false;
    
    // Check schedule shift first
    if (effectiveShift && effectiveShift.toLowerCase().includes('night')) {
      isNightShift = true;
      console.log('   ✅ Night Shift detected from SCHEDULE');
    }
    
    // ✅ ALSO check attendance shift (important for rest days!)
    if (attendance?.shift && attendance.shift.toLowerCase().includes('night')) {
      isNightShift = true;
      console.log('   ✅ Night Shift detected from ATTENDANCE');
    }
    
    // ✅ APPLY NIGHT SHIFT MODIFIER (with exclusions per labor law)
    if (isNightShift) {
      if (isHolidayOvertimeOnly) {
        // ❌ DO NOT add ND to Holiday Overtime (not on rest day)
        console.log('   ❌ Night Shift NOT ADDED - Holiday Overtime does not get additional ND');
        console.log('      (ND only applies to regular hours on holidays, not OT hours)');
      } else if (isHolidayRestDayOT) {
        // ❌ DO NOT add ND to Holiday + Rest Day OT
        console.log('   ❌ Night Shift NOT ADDED - Holiday + Rest Day OT already includes full premium');
        console.log('      (Compound scenario already at maximum multiplier)');
      } else {
        // ✅ ADD ND to Regular OT or Rest Day OT (non-holiday scenarios)
        modifiers.push('Night Shift');
        console.log('   ✅ Modifier: Night Shift ADDED');
      }
    } else {
      console.log('   ❌ Modifier: Not a night shift');
    }
    
    // ✅ COMBINE BASE TYPE + MODIFIERS
    let finalType = baseOTType;
    if (modifiers.length > 0) {
      // Format: "Regular Overtime + Night Shift"
      finalType = `${baseOTType} + ${modifiers.join(' + ')}`;
      console.log(`   🔧 Combining: "${baseOTType}" + "${modifiers.join(' + ')}" = "${finalType}"`);
    }
    
    console.log('   🎯 Final OT Type:', finalType);
    return finalType;
  };

  // ✅ GET DATE INDICATORS (shift type, holiday, rest day)
  const getDateIndicators = (selectedDate: string) => {
    if (!selectedDate || !currentUser) return null;
    
    const scheduleRecords = getScheduleByEmployee(currentUser.id);
    let schedule = scheduleRecords.find(s => s.date === selectedDate);
    
    // ✅ FALLBACK: If no schedule exists, calculate expected shift
    let effectiveShift = schedule?.shift;
    if (!schedule || !effectiveShift) {
      const expectedShift = calculateExpectedShift(selectedDate, currentUser.id, 0, 0);
      effectiveShift = expectedShift.shift;
    }
    
    // ✅ ALSO get attendance to check actual shift worked
    const attendance = getAttendanceInfo(selectedDate);
    
    const holidayInfo = isHoliday(selectedDate);
    const isRestDay = effectiveShift?.toLowerCase() === 'off';
    
    // ✅ Check BOTH schedule AND attendance for night shift
    const isNightShift = 
      (effectiveShift?.toLowerCase().includes('night')) || 
      (attendance?.shift?.toLowerCase().includes('night')) || 
      false;
    
    return {
      shift: effectiveShift || null,
      isNightShift: isNightShift,
      holiday: holidayInfo,
      isRestDay: isRestDay,
    };
  };

  // ✅ VALIDATE SELECTED OT DATE
  const validateOTDate = (selectedDate: string): boolean => {
    // ✅ PRIORITY 1: Check if date already has an OT request
    if (dateHasOTRequest(selectedDate)) {
      const existingRequest = overtimeHistory.find(ot => ot.date === selectedDate);
      toast.error('OT Request Already Exists!', {
        description: `You already have a ${existingRequest?.status} overtime request for ${selectedDate}. Cannot submit duplicate requests.`
      });
      
      // Reset the date
      setOtDate('');
      setOtType('');
      setOtHours('');
      return false;
    }
    
    const { dates } = getOvertimeEligibleDates();
    
    if (dates.size === 0) {
      // No attendance records yet - allow any date
      return true;
    }
    
    // Check if selected date has overtime hours
    if (!dates.has(selectedDate)) {
      const attendanceRecords = getAttendanceByEmployee(currentUser?.id || '');
      const record = attendanceRecords.find(a => a.date === selectedDate);
      
      if (record) {
        toast.error('No Overtime on This Date', {
          description: `You only worked ${record.hoursWorked} hours on ${selectedDate}. No overtime to claim!`
        });
      } else {
        toast.error('No Attendance Record', {
          description: `You have no attendance record for ${selectedDate}. Cannot file overtime.`
        });
      }
      
      // Reset the date
      setOtDate('');
      return false;
    }
    
    return true;
  };

  // ✅ GET ELIGIBLE DATES LIST FOR DISPLAY
  const getEligibleDatesDisplay = () => {
    const { dates } = getOvertimeEligibleDates();
    
    if (dates.size === 0) {
      return 'No overtime dates available yet. Clock in/out first to generate attendance records.';
    }
    
    const sortedDates = Array.from(dates).sort().reverse().slice(0, 5);
    return sortedDates;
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
      hasOvertime: boolean;
      overtimeHours: number;
      hoursWorked: number;
      isSelected: boolean;
    }[] = [];
    
    // Get eligible dates
    const { dates: eligibleDates } = getOvertimeEligibleDates();
    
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
        hasOvertime: false,
        overtimeHours: 0,
        hoursWorked: 0,
        isSelected: false,
      });
    }
    
    // Current month's days
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const hasOT = eligibleDates.has(dateStr);
      const attendance = hasOT ? getAttendanceInfo(dateStr) : null;
      
      days.push({
        date: dateStr,
        dayNumber: day,
        isCurrentMonth: true,
        hasOvertime: hasOT,
        overtimeHours: attendance ? Math.max(0, attendance.hoursWorked - 8) : 0,
        hoursWorked: attendance?.hoursWorked || 0,
        isSelected: dateStr === otDate,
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
        hasOvertime: false,
        overtimeHours: 0,
        hoursWorked: 0,
        isSelected: false,
      });
    }
    
    return days;
  };

  // ✅ GET MONTH NAME
  const getMonthName = () => {
    return calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  // ✅ HANDLE DATE SELECTION FROM CALENDAR
  const handleDateSelect = (dateStr: string, hasOvertime: boolean) => {
    // ✅ PRIORITY 1: Check if date already has an OT request
    if (dateHasOTRequest(dateStr)) {
      const existingRequest = overtimeHistory.find(ot => ot.date === dateStr);
      toast.error('OT Request Already Exists!', {
        description: `You already have a ${existingRequest?.status} overtime request for ${dateStr}. Cannot submit duplicate requests.`
      });
      return;
    }
    
    if (!hasOvertime) {
      toast.error('No Overtime Available', {
        description: `You didn't work overtime on ${dateStr}. Please select a valid date.`
      });
      return;
    }
    
    // ✅ AUTO-FILL OT HOURS FROM ATTENDANCE RECORD
    const attendanceInfo = getAttendanceInfo(dateStr);
    if (attendanceInfo) {
      const calculatedOTHours = Math.max(0, attendanceInfo.hoursWorked - 8);
      setOtHours(calculatedOTHours.toFixed(1)); // Auto-fill hours
      setOtDate(dateStr);
      
      // ✅ AUTO-DETECT AND SET OT TYPE
      const detectedOTType = autoDetectOTType(dateStr);
      if (detectedOTType) {
        setOtType(detectedOTType);
        console.log('🎯 Auto-selected OT Type:', detectedOTType);
      }
      
      // Get date indicators for toast message
      const indicators = getDateIndicators(dateStr);
      let dateDescription = `${dateStr} - ${calculatedOTHours.toFixed(1)}h OT`;
      
      if (indicators?.holiday) {
        dateDescription += ` • ${indicators.holiday.name}`;
      } else if (indicators?.isRestDay) {
        dateDescription += ` • Rest Day`;
      } else if (indicators?.isNightShift) {
        dateDescription += ` • Night Shift`;
      }
      
      toast.success('Date Selected & OT Type Auto-Detected!', {
        description: dateDescription
      });
    }
  };

  // ✅ FILTER OVERTIME HISTORY
  const getFilteredOvertimeHistory = () => {
    let filtered = [...overtimeHistory];
    
    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filtered.filter(ot => ot.status === filterStatus);
    }
    
    // Filter by date range
    if (filterDateFrom) {
      filtered = filtered.filter(ot => ot.date >= filterDateFrom);
    }
    
    if (filterDateTo) {
      filtered = filtered.filter(ot => ot.date <= filterDateTo);
    }
    
    return filtered;
  };

  // ✅ CLEAR FILTERS
  const clearFilters = () => {
    setFilterStatus('all');
    setFilterDateFrom('');
    setFilterDateTo('');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white mb-2">Overtime Management</h2>
          <p className="text-gray-400">File overtime requests and track your OT hours</p>
        </div>
        <button
          onClick={() => setShowOTForm(!showOTForm)}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-yellow-500 to-yellow-600 text-white rounded-lg hover:from-yellow-600 hover:to-yellow-700 transition-all duration-300 hover:shadow-lg hover:shadow-yellow-500/50"
        >
          <Plus className="w-5 h-5" />
          File OT Request
        </button>
      </div>

      {/* ✅ PICTURE 3 - OT Summary Stats (MOVED TO TOP) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-white">Total OT Hours</h4>
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-400" />
            </div>
          </div>
          <p className="text-3xl text-blue-400">{totalOTHours}</p>
          <p className="text-gray-400 text-sm mt-1">This month (approved)</p>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-white">OT Earnings</h4>
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-green-400" />
            </div>
          </div>
          <p className="text-3xl text-green-400">₱{totalOTPay.toFixed(2)}</p>
          <p className="text-gray-400 text-sm mt-1">This month (approved)</p>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-white">Pending Requests</h4>
            <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center relative">
              <AlertCircle className="w-5 h-5 text-yellow-400" />
              {pendingRequests > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white">
                  {pendingRequests}
                </span>
              )}
            </div>
          </div>
          <p className="text-3xl text-yellow-400">{pendingRequests}</p>
          <p className="text-gray-400 text-sm mt-1">Awaiting approval</p>
        </div>
      </div>

      {/* OT Request Form */}
      {showOTForm && (
        <div className="dashboard-card border-yellow-500/30">
          <h3 className="text-white mb-4">New Overtime Request</h3>
          <form onSubmit={handleSubmitOT}>
            {/* ✅ 2-COLUMN LAYOUT: Calendar Left, Form Right */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* LEFT COLUMN: COMPACT CALENDAR */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">📅 Select OT Date</label>
                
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
                <div className="grid grid-cols-7 gap-1 mb-3">
                  {generateCalendarDays().map((day, index) => {
                    // ✅ CHECK IF DATE ALREADY HAS OT REQUEST
                    const hasExistingRequest = day.isCurrentMonth && dateHasOTRequest(day.date);
                    const isDisabled = !day.isCurrentMonth || !day.hasOvertime || hasExistingRequest;
                    
                    // ✅ GET DATE INDICATORS for visual display
                    const indicators = day.isCurrentMonth ? getDateIndicators(day.date) : null;
                    
                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => day.isCurrentMonth && handleDateSelect(day.date, day.hasOvertime)}
                        disabled={isDisabled}
                        className={`
                          min-h-[50px] p-1 rounded border transition-all text-left relative
                          ${!day.isCurrentMonth
                            ? 'bg-gray-800/20 border-gray-800/30 opacity-30 cursor-not-allowed'
                            : day.isSelected
                            ? 'bg-blue-500/30 border-blue-400 ring-2 ring-blue-500/50 shadow-lg'
                            : hasExistingRequest
                            ? 'bg-yellow-500/10 border-yellow-500/30 opacity-50 cursor-not-allowed'
                            : day.hasOvertime
                            ? 'bg-green-500/20 border-green-500/40 hover:bg-green-500/30 hover:border-green-400 cursor-pointer'
                            : 'bg-gray-800/30 border-gray-700/30 opacity-40 cursor-not-allowed'
                          }
                        `}
                      >
                        {/* Top Row: Day Number + Indicators */}
                        <div className="flex items-start justify-between mb-0.5">
                          {/* Day Number */}
                          <div className={`text-[11px] font-bold ${
                            day.isSelected
                              ? 'text-blue-300'
                              : day.hasOvertime && day.isCurrentMonth
                              ? 'text-green-300'
                              : day.isCurrentMonth
                              ? 'text-gray-500'
                              : 'text-gray-600'
                          }`}>
                            {day.dayNumber}
                          </div>
                          
                          {/* Visual Indicators */}
                          {day.isCurrentMonth && indicators && (
                            <div className="flex gap-0.5">
                              {/* Holiday Indicator */}
                              {indicators.holiday && (
                                <div className={`${
                                  indicators.holiday.type === 'regular' 
                                    ? 'text-orange-400' 
                                    : 'text-purple-400'
                                }`} title={indicators.holiday.name}>
                                  <Flag className="w-2.5 h-2.5" />
                                </div>
                              )}
                              
                              {/* Night Shift Indicator */}
                              {indicators.isNightShift && (
                                <div className="text-indigo-400" title="Night Shift">
                                  <Moon className="w-2.5 h-2.5" />
                                </div>
                              )}
                              
                              {/* Rest Day Indicator */}
                              {indicators.isRestDay && !indicators.holiday && (
                                <div className="text-yellow-400" title="Rest Day">
                                  <Sparkles className="w-2.5 h-2.5" />
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* OT Hours Badge or Existing Request Badge */}
                        {day.isCurrentMonth && (
                          <div className="space-y-0.5">
                            {hasExistingRequest ? (
                              <div className="text-[8px] px-1 py-0.5 rounded bg-yellow-500/30 text-yellow-200 font-medium">
                                ✓ Requested
                              </div>
                            ) : day.hasOvertime && (
                              <>
                                <div className={`text-[9px] px-1 py-0.5 rounded ${
                                  day.isSelected 
                                    ? 'bg-blue-400/30 text-blue-200' 
                                    : 'bg-green-400/30 text-green-200'
                                }`}>
                                  {day.overtimeHours.toFixed(1)}h OT
                                </div>
                                <div className="text-[8px] text-gray-400">
                                  {day.hoursWorked}h
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Date Info */}
                {otDate && (() => {
                  const selectedDateInfo = getAttendanceInfo(otDate);
                  if (selectedDateInfo) {
                    const actualOTHours = selectedDateInfo.hoursWorked - 8;
                    return (
                      <div className="p-2 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                        <div className="flex items-start gap-2">
                          <CheckCircle className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-blue-400 text-xs font-medium">Selected: {otDate}</p>
                            <p className="text-gray-300 text-[10px] mt-0.5">
                              You worked <strong>{selectedDateInfo.hoursWorked} hours</strong>
                              <span className="text-blue-300 ml-1">
                                (≈ {actualOTHours > 0 ? actualOTHours.toFixed(1) : '0'}h overtime available)
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  }
                })()}

                {/* No OT Available Warning */}
                {!otDate && (() => {
                  const { dates } = getOvertimeEligibleDates();
                  if (dates.size === 0) {
                    return (
                      <div className="p-2 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-yellow-400 text-xs font-medium">No Overtime Dates Available</p>
                            <p className="text-gray-300 text-[10px] mt-0.5">
                              Clock in/out first to generate attendance records with overtime hours.
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  }
                })()}

                {/* Legend */}
                <div className="grid grid-cols-2 gap-2 text-[10px] mt-2 p-2 bg-gray-800/30 rounded-lg">
                  {/* Row 1: Status */}
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 bg-green-500/20 border border-green-500/40 rounded"></div>
                    <span className="text-gray-400">Has Overtime</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 bg-blue-500/30 border border-blue-400 rounded"></div>
                    <span className="text-gray-400">Selected</span>
                  </div>
                  
                  {/* Row 2: Indicators */}
                  <div className="flex items-center gap-1">
                    <Flag className="w-3 h-3 text-orange-400" />
                    <span className="text-gray-400">Regular Holiday</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Flag className="w-3 h-3 text-purple-400" />
                    <span className="text-gray-400">Special Holiday</span>
                  </div>
                  
                  {/* Row 3: More Indicators */}
                  <div className="flex items-center gap-1">
                    <Moon className="w-3 h-3 text-indigo-400" />
                    <span className="text-gray-400">Night Shift</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-yellow-400" />
                    <span className="text-gray-400">Rest Day</span>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: OT TYPE & REASON */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">OT Type <span className="text-blue-400 text-xs">(Auto-Detected)</span></label>
                  
                  {/* Read-only OT Type Display */}
                  {otType ? (
                    <div className="w-full bg-gray-800/50 border border-blue-500/30 rounded-lg px-4 py-3 flex items-center justify-between">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <Sparkles className="w-4 h-4 text-blue-400 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className={`text-white font-medium ${otType.length > 30 ? 'text-sm' : ''} break-words`}>
                            {otType}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {getMultiplierForType(otType).toFixed(2)}× hourly rate
                          </p>
                          {(otType.includes(' + ') || otType.includes('Holiday Overtime') || otType.includes('Rest Day Overtime') || otType.includes('on Rest Day')) && (
                            <p className="text-xs text-blue-400 mt-1">
                              {getDescriptionForType(otType)}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="px-2 py-1 bg-blue-500/20 rounded text-xs text-blue-300 font-medium flex-shrink-0">
                        Auto
                      </div>
                    </div>
                  ) : (
                    <div className="w-full bg-gray-800/30 border border-gray-700/50 rounded-lg px-4 py-3 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-gray-500" />
                      <p className="text-gray-500 text-sm">Select a date to auto-detect OT type</p>
                    </div>
                  )}
                  
                  {/* Auto-detection info */}
                  {otDate && otType && (() => {
                    const indicators = getDateIndicators(otDate);
                    const factors: string[] = [];
                    
                    // Collect all factors
                    if (indicators?.isNightShift) factors.push('Night Shift');
                    if (indicators?.holiday) {
                      factors.push(`${indicators.holiday.name} (${indicators.holiday.type === 'regular' ? 'Regular' : 'Special'} Holiday)`);
                    }
                    if (indicators?.isRestDay) factors.push('Rest Day');
                    
                    return (
                      <div className="flex items-start gap-1.5 mt-2 text-[10px] text-blue-400 bg-blue-500/5 p-2 rounded">
                        <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                        <span>
                          {factors.length > 0 ? `Based on: ${factors.join(', ')}` : 'Based on: Regular Working Day'}
                        </span>
                      </div>
                    );
                  })()}
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Reason <span className="text-gray-500 text-xs">(Optional)</span></label>
                  <textarea
                    value={otReason}
                    onChange={(e) => setOtReason(e.target.value)}
                    className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-yellow-500 focus:outline-none resize-none"
                    placeholder="Brief reason for overtime (optional)..."
                    rows={4}
                  />
                </div>

                {otHours && otType && (
                  <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Info className="w-4 h-4 text-blue-400" />
                      <p className="text-blue-400 text-sm text-[13px]">
                        Estimated OT Pay: <span className="text-white font-semibold">₱{estimatedOTPay}</span>
                      </p>
                    </div>
                    <p className="text-xs text-gray-400 mt-1 text-[11px]">
                      {otHours} hrs × ₱{(hourlyRate || 100).toFixed(2)}/hr × {getMultiplierForType(otType).toFixed(2)}× = ₱{estimatedOTPay}
                    </p>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={!otDate || !otType}
                    className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white py-2.5 rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                  >
                    Submit Request
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowOTForm(false);
                      setOtDate('');
                      setOtHours('');
                      setOtType('');
                      setOtReason('');
                    }}
                    className="px-6 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* OT History */}
      <div className="dashboard-card">
        <h3 className="text-white mb-4">Overtime Request History</h3>
        
        {/* ✅ FILTERS SECTION */}
        {overtimeHistory.length > 0 && (
          <div className="mb-6 p-4 bg-gray-800/30 rounded-lg border border-gray-700/50">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Date From */}
              <div>
                <label className="block text-xs text-gray-400 mb-2">Date From</label>
                <input
                  type="date"
                  value={filterDateFrom}
                  onChange={(e) => setFilterDateFrom(e.target.value)}
                  autoComplete="off"
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Date To */}
              <div>
                <label className="block text-xs text-gray-400 mb-2">Date To</label>
                <input
                  type="date"
                  value={filterDateTo}
                  onChange={(e) => setFilterDateTo(e.target.value)}
                  autoComplete="off"
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Status Filter */}
              <div>
                <label className="block text-xs text-gray-400 mb-2">Status</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="paid">Paid</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              {/* Clear Filters Button */}
              <div className="flex items-end">
                <button
                  onClick={clearFilters}
                  className="w-full bg-gray-700 hover:bg-gray-600 text-white text-sm px-4 py-2 rounded-lg transition-colors"
                >
                  Clear Filters
                </button>
              </div>
            </div>

            {/* Results Count */}
            <div className="mt-3 pt-3 border-t border-gray-700/50">
              <p className="text-gray-400 text-xs">
                Showing <span className="text-blue-400 font-semibold">{getFilteredOvertimeHistory().length}</span> of <span className="text-gray-300 font-semibold">{overtimeHistory.length}</span> records
              </p>
            </div>
          </div>
        )}
        
        {overtimeHistory.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="w-16 h-16 text-gray-600 mx-auto mb-4 opacity-50" />
            <p className="text-gray-400 mb-2">No overtime requests yet</p>
            <p className="text-gray-500 text-sm">Click &quot;File OT Request&quot; to submit your first overtime request</p>
          </div>
        ) : (
          <div className="space-y-4">
            {getFilteredOvertimeHistory().map((ot) => (
              <div
                key={ot.id}
                className="p-4 bg-gray-800/50 hover:bg-gray-800/70 rounded-lg transition-colors"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start gap-3">
                    {getStatusIcon(ot.status)}
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-white">{ot.hours} hours OT</h4>
                        <span className={`px-2 py-0.5 rounded-full text-xs border ${getOTTypeColor(ot.type)}`}>
                          {ot.type}
                        </span>
                      </div>
                      <p className="text-gray-400 text-sm">{ot.reason}</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs border ${getStatusBadge(ot.status)}`}>
                    {ot.status.charAt(0).toUpperCase() + ot.status.slice(1)}
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-3 pt-3 border-t border-gray-700">
                  <div>
                    <p className="text-gray-400 text-xs mb-1">Date</p>
                    <p className="text-white text-sm">{ot.date}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs mb-1">Rate</p>
                    <p className="text-white text-sm">{ot.rate}×</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs mb-1">Estimated Pay</p>
                    <p className="text-white text-sm">₱{ot.estimatedPay.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs mb-1">Submitted</p>
                    <p className="text-white text-sm">{ot.submittedDate}</p>
                  </div>
                  {ot.reviewedBy && (
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Reviewed By</p>
                      <p className="text-white text-sm">{ot.reviewedBy}</p>
                    </div>
                  )}
                </div>

                {/* ✅ DELETE BUTTON - NOW SHOWS FOR ALL STATUSES */}
                <div className="mt-4 pt-3 border-t border-gray-700">
                  <button
                    onClick={() => handleDeleteOT(ot.id, ot.date, ot.hours, ot.status)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 ${
                      ot.status === 'pending'
                        ? 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white hover:shadow-lg hover:shadow-red-500/50'
                        : 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                    {ot.status === 'pending' ? 'Delete Request' : 'Delete (Already Processed)'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default OvertimePage;