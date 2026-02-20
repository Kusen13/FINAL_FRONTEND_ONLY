import { useState, useEffect } from 'react';
import { Fingerprint, Clock, CheckCircle, User as UserIcon, Building, Briefcase, Calendar, ArrowRight } from 'lucide-react';
import { getAllUsers, SystemUser } from '../utils/userStorage';
import { 
  getAllAttendance, 
  addAttendance, 
  updateAttendance, 
  AttendanceRecord 
} from '../utils/attendanceStorage';

interface BiometricPageProps {
  onNavigateToRoleSelection: () => void;
}

function BiometricPage({ onNavigateToRoleSelection }: BiometricPageProps) {
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [currentAction, setCurrentAction] = useState<'time-in' | 'time-out' | null>(null);
  const [employeeInfo, setEmployeeInfo] = useState<SystemUser | null>(null);
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord[]>([]);

  // Update current date/time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Load all active users on component mount
  useEffect(() => {
    const allUsers = getAllUsers().filter(u => u.status === 'active');
    setUsers(allUsers);
  }, []);

  // Load today's attendance records
  const loadTodayAttendance = () => {
    const today = new Date().toISOString().split('T')[0];
    const allAttendance = getAllAttendance();
    const todayRecords = allAttendance.filter(a => a.date === today);
    setTodayAttendance(todayRecords);
  };

  // Load attendance on mount and refresh every 5 seconds
  useEffect(() => {
    loadTodayAttendance();
    const interval = setInterval(loadTodayAttendance, 5000);
    return () => clearInterval(interval);
  }, []);

  // Format date and time
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      hour12: true 
    });
  };

  // Check if user has already timed in today
  const hasTimedInToday = (userId: string): AttendanceRecord | null => {
    const today = new Date().toISOString().split('T')[0];
    const attendance = getAllAttendance();
    const todayRecord = attendance.find(
      a => a.employeeId === userId && a.date === today
    );
    return todayRecord || null;
  };

  // Handle Time-in or Time-out
  const handleClockAction = () => {
    if (!selectedUserId) return;

    const user = users.find(u => u.id === selectedUserId);
    if (!user) return;

    const now = new Date();
    const currentDate = now.toISOString().split('T')[0];
    const currentTime = now.toTimeString().split(' ')[0].substring(0, 5); // HH:MM format

    const existingRecord = hasTimedInToday(user.id);

    if (!existingRecord) {
      // TIME-IN: Create new attendance record
      const newRecord: Omit<AttendanceRecord, 'id'> = {
        employeeId: user.id,
        employeeName: user.fullName,
        date: currentDate,
        timeIn: currentTime,
        timeOut: null,
        hoursWorked: 0,
        status: 'present',
        overtimeHours: 0,
        shift: user.shiftAssignment || 'Day Shift',
        issues: [],
      };

      addAttendance(newRecord);
      setCurrentAction('time-in');
    } else {
      // TIME-OUT: Update existing attendance record
      if (existingRecord.timeOut) {
        // Already timed out today
        alert('You have already timed out today!');
        return;
      }

      const timeIn = existingRecord.timeIn!;
      const [inHours, inMinutes] = timeIn.split(':').map(Number);
      const [outHours, outMinutes] = currentTime.split(':').map(Number);
      
      const inTotalMinutes = inHours * 60 + inMinutes;
      const outTotalMinutes = outHours * 60 + outMinutes;
      const workedMinutes = outTotalMinutes - inTotalMinutes;
      const hoursWorked = Math.max(0, workedMinutes / 60);

      updateAttendance(existingRecord.id, {
        timeOut: currentTime,
        hoursWorked: parseFloat(hoursWorked.toFixed(2)),
        status: hoursWorked >= 8 ? 'present' : 'incomplete',
      });

      setCurrentAction('time-out');
    }

    // Show success screen
    setEmployeeInfo(user);
    setShowSuccess(true);

    // Refresh attendance list
    loadTodayAttendance();

    // Auto-hide success message after 3 seconds
    setTimeout(() => {
      setShowSuccess(false);
      setSelectedUserId('');
      setEmployeeInfo(null);
    }, 3000);
  };

  // Determine action button text
  const getActionButtonText = () => {
    if (!selectedUserId) return 'Select Employee';
    const record = hasTimedInToday(selectedUserId);
    if (!record) return 'TIME IN';
    if (record.timeOut) return 'Already Timed Out Today';
    return 'TIME OUT';
  };

  // Determine if button should be disabled
  const isButtonDisabled = () => {
    if (!selectedUserId) return true;
    const record = hasTimedInToday(selectedUserId);
    return record?.timeOut !== undefined && record?.timeOut !== null;
  };

  // Get expected shift start time based on shift type
  const getShiftStartTime = (shiftType: string): string => {
    if (shiftType === 'Night Shift') {
      return '20:00'; // 8:00 PM
    }
    return '08:00'; // 8:00 AM (Day Shift)
  };

  // Calculate if employee is late and by how much
  const calculateLateStatus = (timeIn: string, shiftType: string): { isLate: boolean; lateMinutes: number } => {
    const expectedStart = getShiftStartTime(shiftType);
    const [expectedHours, expectedMinutes] = expectedStart.split(':').map(Number);
    const [actualHours, actualMinutes] = timeIn.split(':').map(Number);
    
    const expectedTotalMinutes = expectedHours * 60 + expectedMinutes;
    const actualTotalMinutes = actualHours * 60 + actualMinutes;
    
    const lateMinutes = actualTotalMinutes - expectedTotalMinutes;
    
    return {
      isLate: lateMinutes > 0,
      lateMinutes: Math.max(0, lateMinutes)
    };
  };

  // Format late duration
  const formatLateDuration = (minutes: number): string => {
    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      if (mins === 0) {
        return `${hours} ${hours === 1 ? 'hr' : 'hrs'}`;
      }
      return `${hours} ${hours === 1 ? 'hr' : 'hrs'} ${mins} ${mins === 1 ? 'min' : 'mins'}`;
    }
    return `${minutes} ${minutes === 1 ? 'min' : 'mins'}`;
  };

  // Get comprehensive status for attendance record
  const getAttendanceStatus = (record: AttendanceRecord) => {
    const expectedHours = 8;
    
    // Check if late
    const lateStatus = calculateLateStatus(record.timeIn || '00:00', record.shift || 'Day Shift');
    
    // If still working
    if (!record.timeOut) {
      if (lateStatus.isLate) {
        return {
          label: `Late - ${formatLateDuration(lateStatus.lateMinutes)}`,
          color: 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
        };
      }
      return {
        label: '✓ Present',
        color: 'bg-green-500/20 text-green-400 border border-green-500/30'
      };
    }
    
    // If completed shift
    if (record.hoursWorked >= expectedHours) {
      if (lateStatus.isLate) {
        return {
          label: `Late - ${formatLateDuration(lateStatus.lateMinutes)}`,
          color: 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
        };
      }
      return {
        label: '✓ Present',
        color: 'bg-green-500/20 text-green-400 border border-green-500/30'
      };
    }
    
    // If incomplete
    return {
      label: '⚠ Incomplete',
      color: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
    };
  };

  if (showSuccess && employeeInfo) {
    // Success screen - showing employee info for 3 seconds
    return (
      <div className="h-screen relative overflow-hidden">
        {/* Background Image with Overlay */}
        <div
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1691161372406-4c65ac71ccb0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb3Jwb3JhdGUlMjBvZmZpY2UlMjBidWlsZGluZ3xlbnwxfHx8fDE3NjQ5Mzg1NzN8MA&ixlib=rb-4.1.0&q=80&w=1080')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[#0f1729]/95 via-[#0f1729]/90 to-[#1a2332]/95"></div>
        </div>

        {/* Animated Background Elements */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-20 left-20 w-72 h-72 bg-yellow-500/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center justify-center h-full px-4 py-6">
          {/* Company Logo & Title - SAME AS LANDING PAGE */}
          <div className="text-center mb-4 animate-fade-in flex-shrink-0">
            <div className="inline-flex items-center justify-center mb-3">  
              <img 
                src="https://i.imgur.com/GWkCSPH.png"
                alt="Fast Services Corporation Logo"
                className="w-16 h-16 object-contain"
              />
            </div>
            <h1 className="text-4xl mb-2 bg-gradient-to-r from-white via-yellow-200 to-yellow-500 bg-clip-text text-transparent">
              Fast Services Corporation
            </h1>
            <p className="text-lg text-gray-300 mb-2">
              Meycauayan Branch
            </p>
            <div className="inline-block px-4 py-1.5 bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 border border-yellow-500/30 rounded-full">
              <p className="text-yellow-400 text-sm">
                LAN-Based Automated Payroll & Workforce Scheduling System
              </p>
            </div>
          </div>

          <div className="max-w-2xl w-full flex-shrink-0">
            {/* Success Animation */}
            <div className="text-center mb-6">
              <div className="inline-block p-5 bg-green-500/20 rounded-full mb-4 animate-pulse">
                <CheckCircle className="w-20 h-20 text-green-400" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-2">
                {currentAction === 'time-in' ? 'TIME-IN SUCCESSFUL' : 'TIME-OUT SUCCESSFUL'}
              </h2>
              <p className="text-lg text-gray-400">
                {currentAction === 'time-in' 
                  ? 'Have a productive day!' 
                  : 'Thank you for your hard work today!'}
              </p>
            </div>

            {/* Employee Information Card */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 space-y-4">
              {/* Name */}
              <div className="text-center pb-4 border-b border-gray-700">
                <div className="flex items-center justify-center gap-3 mb-1">
                  <UserIcon className="w-5 h-5 text-blue-400" />
                  <h3 className="text-xl font-bold text-white">{employeeInfo.fullName}</h3>
                </div>
                <p className="text-gray-400 text-xs uppercase tracking-wide">Employee ID: {employeeInfo.id}</p>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                    <Briefcase className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Role</p>
                    <p className="text-white font-semibold text-sm capitalize">{employeeInfo.role}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                    <Building className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Department</p>
                    <p className="text-white font-semibold text-sm">{employeeInfo.department}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                    <UserIcon className="w-5 h-5 text-green-400" />
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Position</p>
                    <p className="text-white font-semibold text-sm">{employeeInfo.position}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                    <Clock className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Time</p>
                    <p className="text-white font-semibold text-sm">{formatTime(currentDateTime)}</p>
                  </div>
                </div>
              </div>

              {/* Date */}
              <div className="pt-4 border-t border-gray-700">
                <div className="flex items-center justify-center gap-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <p className="text-gray-400 text-sm">{formatDate(currentDateTime)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Main Biometric Screen
  return (
    <div className="h-screen relative overflow-y-auto">
      {/* Background Image with Overlay - Fixed */}
      <div
        className="fixed inset-0 z-0"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1691161372406-4c65ac71ccb0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb3Jwb3JhdGUlMjBvZmZpY2UlMjBidWlsZGluZ3xlbnwxfHx8fDE3NjQ5Mzg1NzN8MA&ixlib=rb-4.1.0&q=80&w=1080')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f1729]/95 via-[#0f1729]/90 to-[#1a2332]/95"></div>
      </div>

      {/* Animated Background Elements - Fixed */}
      <div className="fixed inset-0 z-0">
        <div className="absolute top-20 left-20 w-72 h-72 bg-yellow-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      {/* ✅ ROLE SELECTION BUTTON - TOP RIGHT - Fixed */}
      <button
        onClick={onNavigateToRoleSelection}
        className="fixed top-6 right-6 z-20 flex items-center gap-3 px-6 py-3 bg-[#1a2332]/80 hover:bg-[#1a2332] rounded-lg transition-all group bg-[rgba(26,35,50,0)] text-[14px]"
      >
        <span className="text-[#99a1af] text-base font-['Arimo',sans-serif]">Role Selection</span>
        <ArrowRight className="w-5 h-5 text-[#99a1af] group-hover:translate-x-1 transition-transform" />
      </button>



      {/* Content - Scrollable */}
      <div className="relative z-10 flex flex-col items-center min-h-screen px-4 py-12">
        {/* Company Logo & Title - SAME AS LANDING PAGE */}
        <div className="text-center mb-6 animate-fade-in mt-20">
          <div className="inline-flex items-center justify-center mb-3">  
            <img 
              src="https://i.imgur.com/GWkCSPH.png"
              alt="Fast Services Corporation Logo"
              className="w-20 h-20 object-contain"
            />
          </div>
          <h1 className="text-4xl mb-2 bg-gradient-to-r from-white via-yellow-200 to-yellow-500 bg-clip-text text-transparent text-[36px]">
            Fast Services Corporation
          </h1>
          <p className="text-lg text-gray-300 mb-2">
            Meycauayan Branch
          </p>
          <div className="inline-block px-4 py-1.5 bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 border border-yellow-500/30 rounded-full">
            <p className="text-yellow-400 text-sm">
              LAN-Based Automated Payroll & Workforce Scheduling System
            </p>
          </div>
        </div>

        {/* ✅ SELECT EMPLOYEE SECTION - ORIGINAL SIZE (max-w-2xl) */}
        <div className="max-w-2xl w-full mb-12">
          {/* Current Date & Time Display */}
          <div className="text-center mb-6">
            <div className="inline-block px-6 py-3 bg-[#1a2332] border border-gray-700 rounded-xl mb-4">
              <p className="text-4xl font-bold text-white mb-1">{formatTime(currentDateTime)}</p>
              <p className="text-base text-gray-400">{formatDate(currentDateTime)}</p>
            </div>
          </div>

          {/* Biometric Indicator */}
          <div className="text-center mb-6">
            <div className="inline-block p-6 bg-gradient-to-br from-yellow-500/20 to-yellow-600/20 border-2 border-yellow-500/30 rounded-full mb-4 animate-pulse">
              <Fingerprint className="w-24 h-24 text-yellow-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-1">Time & Attendance</h2>
            <p className="text-gray-400 text-base">Select your name and clock in/out</p>
          </div>

          {/* Employee Selection */}
          <div className="bg-[#1a2332] border border-gray-700 rounded-xl p-6 space-y-4">
            <div>
              <label className="block text-white font-semibold mb-2 text-base">
                Select Employee
              </label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full px-4 py-3 bg-[#0f1729] border border-gray-700 rounded-lg text-white text-base focus:outline-none focus:ring-2 focus:ring-yellow-500"
              >
                <option value="">-- Select Your Name --</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.fullName} - {user.position} ({user.department})
                  </option>
                ))}
              </select>
            </div>

            {/* Clock In/Out Button */}
            <button
              onClick={handleClockAction}
              disabled={isButtonDisabled()}
              className={`w-full py-6 rounded-xl font-bold text-xl transition-all ${
                isButtonDisabled()
                  ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  : selectedUserId && !hasTimedInToday(selectedUserId)
                  ? 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-lg shadow-green-500/50'
                  : selectedUserId && hasTimedInToday(selectedUserId) && !hasTimedInToday(selectedUserId)?.timeOut
                  ? 'bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white shadow-lg shadow-orange-500/50'
                  : 'bg-gray-700 text-gray-400 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-center gap-3">
                <Clock className="w-6 h-6" />
                <span>{getActionButtonText()}</span>
              </div>
            </button>

            {/* Status Message */}
            {selectedUserId && (
              <div className="text-center">
                {hasTimedInToday(selectedUserId) ? (
                  hasTimedInToday(selectedUserId)?.timeOut ? (
                    <p className="text-gray-400 text-sm">
                      ✓ You have already completed your attendance for today
                    </p>
                  ) : (
                    <p className="text-green-400 text-sm">
                      ✓ You timed in today at {hasTimedInToday(selectedUserId)?.timeIn}
                    </p>
                  )
                ) : (
                  <p className="text-yellow-400 text-sm">
                    Ready to clock in
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Instructions */}
          <div className="mt-4 text-center">
            <p className="text-gray-500 text-sm">
              Note: Biometric scanner integration is in development. Currently using manual selection.
            </p>
          </div>
        </div>

        {/* ✅ TODAY'S ATTENDANCE TABLE - WIDER (max-w-7xl) */}
        <div className="max-w-7xl w-full mb-12">
          <div className="mt-8">
            <div className="bg-[#1a2332] border border-gray-700 rounded-xl overflow-hidden">
              {/* Table Header */}
              <div className="bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 border-b border-yellow-500/30 px-6 py-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-yellow-400" />
                  Today's Attendance Records
                </h3>
                <p className="text-sm text-gray-400 mt-1">
                  {formatDate(currentDateTime)} • Total: {todayAttendance.length} {todayAttendance.length === 1 ? 'employee' : 'employees'}
                </p>
              </div>

              {/* Table Content */}
              <div>
                {todayAttendance.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="inline-block p-4 bg-gray-800/50 rounded-full mb-3">
                      <Clock className="w-12 h-12 text-gray-600" />
                    </div>
                    <p className="text-gray-400 text-base">No attendance records yet for today</p>
                    <p className="text-gray-500 text-sm mt-1">Records will appear here when employees clock in</p>
                  </div>
                ) : (
                  <table className="w-full table-fixed">
                    <thead>
                      <tr className="bg-[#0f1729] border-b border-gray-700">
                        <th className="w-[18%] px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                          Employee Name
                        </th>
                        <th className="w-[14%] px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                          Department
                        </th>
                        <th className="w-[12%] px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                          Shift Type
                        </th>
                        <th className="w-[12%] px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                          Time In
                        </th>
                        <th className="w-[12%] px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                          Time Out
                        </th>
                        <th className="w-[14%] px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                          Hours Worked
                        </th>
                        <th className="w-[14%] px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {todayAttendance.map((record) => {
                        const user = users.find(u => u.id === record.employeeId);
                        return (
                          <tr key={record.id} className="hover:bg-gray-800/30 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                                  <UserIcon className="w-4 h-4 text-blue-400" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-white font-medium text-sm truncate">{record.employeeName}</p>
                                  <p className="text-gray-500 text-xs truncate">ID: {record.employeeId}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <Building className="w-4 h-4 text-purple-400 flex-shrink-0" />
                                <span className="text-white text-sm truncate">{user?.department || 'N/A'}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                                {record.shift || 'Day Shift'}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0"></div>
                                <span className="text-white text-sm font-mono">{record.timeIn || '--:--'}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              {record.timeOut ? (
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 bg-red-400 rounded-full flex-shrink-0"></div>
                                  <span className="text-white text-sm font-mono">{record.timeOut}</span>
                                </div>
                              ) : (
                                <span className="text-yellow-400 text-sm flex items-center gap-2">
                                  <Clock className="w-4 h-4 flex-shrink-0" />
                                  <span className="truncate">Still working</span>
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-white text-sm font-semibold">
                                {record.hoursWorked > 0 ? `${record.hoursWorked.toFixed(2)} hrs` : '--'}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              {(() => {
                                const status = getAttendanceStatus(record);
                                return (
                                  <span
                                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${status.color}`}
                                  >
                                    {status.label}
                                  </span>
                                );
                              })()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BiometricPage;
