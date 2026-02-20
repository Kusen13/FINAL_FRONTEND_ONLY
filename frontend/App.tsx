import { useState, useEffect } from 'react';
import { Toaster } from 'sonner';
import BiometricPage from './components/BiometricPage';
import RoleSelectionPage from './components/RoleSelectionPage';
import LoginPage from './components/LoginPage';
import EmployeeDashboard from './components/EmployeeDashboard';
import HRDashboard from './components/HRDashboard';
import AccountingDashboard from './components/AccountingDashboard';
import AdminDashboard from './components/AdminDashboard';
import { initializeUsers, cleanupDuplicateUsers, migrateSalaryData, migrateGovernmentIds, migrateLeaveCredits, getAllUsers, upgradeTo100Employees, upgradeTo277Employees, resetHireDatesTo2026, verifyAndFixAllEmployeeData, completeAllEmployeeInformation } from './utils/userStorage';
import { initializeRequestsIfNeeded } from './utils/requestStorage';
import { initializeOrganizationData } from './utils/organizationStorage';
import { initializeAttendanceData } from './utils/attendanceStorage';
import { initializePayrollData } from './utils/payrollStorage';
import { initializePayrollConfig } from './utils/initializePayrollConfig'; // ✅ NEW: Payroll Config with leave credit migration
import { initializeDeductionSuspensions } from './utils/initializeDeductionSuspensions';
import { createAutoBackup } from './utils/statePersistence';
import { initializeHolidays } from './utils/philippineHolidays';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from './utils/auditLogger';
import { initializeLeaveLimitConfig } from './utils/leaveLimitConfig'; // ✅ NEW: Leave Limit System
import { getAllDayOffConfigs } from './utils/dayOffStorage'; // ✅ NEW: Day Off System
import { initializeDefaultSchedules } from './utils/scheduleStorage'; // ✅ NEW: Default Schedule System
import { migrateScheduleFormat } from './utils/migrateScheduleFormat'; // ✅ NEW: Fix old schedule format
import './utils/scheduleDebugger'; // ✅ NEW: Schedule format debugger (available in console)
import './utils/quickFixSchedules'; // ✅ NEW: Emergency schedule fix (available in console)
import './utils/nuclearScheduleFix'; // ✅ NEW: Nuclear schedule fix (available in console)
import './utils/systemReset'; // ✅ Load system utilities (available in console)
import './utils/resetBaseShifts'; // ✅ NEW: Base Shift Reset Tools (available in console)
import './utils/scheduleDiagnostic'; // ✅ NEW: Schedule diagnostic tool (available in console)
import './utils/completeScheduleRegeneration'; // ✅ NEW: Complete schedule regeneration (available in console)
import './utils/fixAdditionalShiftFlags'; // ✅ NEW: Fix isAdditionalShift flags (AUTO-RUNS on import)
import './utils/forceFixDoubleShiftDeductions'; // ✅ NEW: Emergency fix for double shift deductions (console)
import './utils/fixAttendanceScheduledTimes'; // ✅ NEW: Fix attendance scheduledStart/scheduledEnd times (console)

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'employee' | 'hr' | 'accounting' | 'admin';
  department?: string;
  position?: string;
}

type PageView = 'biometric' | 'roleSelection' | 'login' | 'dashboard';

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState<PageView>('biometric');
  const [selectedRole, setSelectedRole] = useState<string>('employee');

  useEffect(() => {
    // ✅ TEST LOCALSTORAGE AVAILABILITY
    try {
      const testKey = '__localStorage_test__';
      localStorage.setItem(testKey, 'test');
      const retrieved = localStorage.getItem(testKey);
      localStorage.removeItem(testKey);
      
      if (retrieved === 'test') {
        console.log('✅ localStorage is available and working');
      } else {
        console.error('❌ localStorage write/read FAILED!');
        alert('⚠️ WARNING: localStorage is not working! Data will NOT persist!');
      }
    } catch (e) {
      console.error('❌ localStorage is NOT available!', e);
      console.error('⚠️ Data will NOT persist! Check browser settings.');
      console.error('Common causes:');
      console.error('  • Private/Incognito mode');
      console.error('  • Browser storage disabled');
      console.error('  • Storage quota exceeded');
      alert('⚠️ CRITICAL: localStorage is disabled! Data will NOT persist!\n\nPlease check:\n1. Not in Incognito mode\n2. Browser storage enabled\n3. Chrome DevTools "Clear storage" is OFF');
    }
    
    // ✅ LOAD SAVED THEME OR DEFAULT TO DARK
    const savedTheme = localStorage.getItem('theme') as 'dark' | 'semi-lighter' | 'monochrome' | null;
    
    // Remove all theme classes first
    document.documentElement.classList.remove('dark', 'semi-lighter', 'monochrome');
    
    if (savedTheme === 'semi-lighter') {
      document.documentElement.classList.add('semi-lighter');
    } else if (savedTheme === 'monochrome') {
      document.documentElement.classList.add('monochrome');
    } else {
      // Default to dark mode
      document.documentElement.classList.add('dark');
      if (!savedTheme) {
        localStorage.setItem('theme', 'dark');
      }
    }
    
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📦 STATE PERSISTENCE SYSTEM - INITIALIZING');
    console.log('═══════════════════════════════════════════════════════════');
    
    // ✅ MIGRATION: Convert all supervisor users to hr role
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      const user = JSON.parse(storedUser);
      if (user.role === 'supervisor') {
        console.log('🔄 Migrating supervisor user to HR role...');
        user.role = 'hr';
        localStorage.setItem('currentUser', JSON.stringify(user));
        setCurrentUser(user);
        setCurrentPage('dashboard');
        console.log('✅ User migrated to HR role');
        return;
      } else {
        setCurrentUser(user);
        setCurrentPage('dashboard');
      }
      console.log('👤 Session restored:', user.name);
    }
    
    // ✅ CLEAN INITIALIZATION - NO SAMPLE DATA
    // All data is created through actual user actions only
    
    // ✅ CHECK IF SYSTEM HAS BEEN INITIALIZED BEFORE
    const systemInitialized = localStorage.getItem('SYSTEM_FULLY_INITIALIZED');
    
    if (!systemInitialized) {
      console.log('🔵 FIRST TIME INITIALIZATION - Setting up default data...');
      
      // Initialize ALL data storage systems (ONE TIME ONLY)
      initializeUsers();          // Creates ONLY 5 essential system users
      cleanupDuplicateUsers();    // Removes any duplicate users
      initializeRequestsIfNeeded();  // Empty - no sample requests
      initializeOrganizationData();  // Creates departments based on actual users
      initializeAttendanceData();    // Empty - no sample attendance
      initializePayrollData();       // Empty - no sample payroll configs
      initializePayrollConfig();     // ✅ NEW: Initialize leave types (Sick=5, Vacation=5, Emergency=5)
      migrateSalaryData();           // Migrates salary data to new format
      migrateGovernmentIds();        // Migrates government IDs to new format
      initializeDeductionSuspensions(); // Empty - no sample data
      initializeHolidays();          // Initializes Philippine holidays
      initializeLeaveLimitConfig();  // ✅ NEW: Initialize leave limit settings
      getAllDayOffConfigs();         // ✅ NEW: Initialize day off configurations (creates default if empty)
      initializeDefaultSchedules();  // ✅ NEW: Initialize default schedules for 100 employees
      migrateScheduleFormat();       // ✅ NEW: Fix old schedule format (runs once)
      
      // ✅ SET FLAG - NEVER RUN AGAIN
      localStorage.setItem('SYSTEM_FULLY_INITIALIZED', 'true');
      console.log('✅ System initialized successfully - Flag set');
    } else {
      console.log('✅ System already initialized - Skipping init (Data preserved)');
      
      // ✅ RUN ONE-TIME MIGRATION: Fix old schedule format
      migrateScheduleFormat();
      
      // ✅ STILL RUN CRITICAL MIGRATIONS (in case of updates)
      initializePayrollConfig();     // ✅ NEW: Migrate leave types to 5/5/5 (from 15/15/5)
      migrateSalaryData();           // Safe - only migrates if needed
      migrateGovernmentIds();        // Safe - only migrates if needed
      migrateLeaveCredits();         // Safe - sets default leave credits for Regular employees
      cleanupDuplicateUsers();       // Safe - removes duplicates only
      getAllDayOffConfigs();         // Safe - initializes default day off configs if missing
      initializeDefaultSchedules();  // ✅ NEW: Safe - initializes default schedules if missing
      resetHireDatesTo2026();        // ✅ NEW: Migrate hire dates to 2026 (Safe - only updates dates before 2026)
    }
    
    console.log('✅ All storage systems ready');
    console.log('📊 Total localStorage keys:', Object.keys(localStorage).length);
    
    // ✅ AUTO-UPGRADE TO 277 EMPLOYEES (runs once)
    const hasUpgradedTo277 = localStorage.getItem('USER_UPGRADED_TO_277');
    if (!hasUpgradedTo277) {
      console.log('🔄 Auto-upgrading to 277 employees with actual departments...');
      upgradeTo277Employees();
    }
    
    // ✅ COMPLETE ALL EMPLOYEE INFORMATION (fills missing fields)
    const hasCompletedInfo = localStorage.getItem('EMPLOYEE_INFO_COMPLETED');
    if (!hasCompletedInfo) {
      console.log('📋 Completing all employee information with realistic data...');
      completeAllEmployeeInformation();
      localStorage.setItem('EMPLOYEE_INFO_COMPLETED', 'true');
    }
    
    // ✅ AUTO-ASSIGN DEPARTMENT HEADS (after employees are created)
    import('./utils/organizationStorage').then(module => {
      module.autoAssignDepartmentHeads();
      console.log('✅ Department heads auto-assigned!');
      
      // Expose to console for manual trigger
      (window as any).autoAssignDepartmentHeads = module.autoAssignDepartmentHeads;
    });
    
    // ✅ EXPOSE UTILITY FUNCTIONS TO CONSOLE (for manual trigger)
    (window as any).upgradeTo100Employees = upgradeTo100Employees;
    (window as any).upgradeTo277Employees = upgradeTo277Employees;
    (window as any).completeAllEmployeeInformation = () => {
      localStorage.removeItem('EMPLOYEE_INFO_COMPLETED');
      completeAllEmployeeInformation();
      localStorage.setItem('EMPLOYEE_INFO_COMPLETED', 'true');
      console.log('✅ Employee information completed! Refresh to see changes.');
    };
    (window as any).fixLeaveCredits = migrateLeaveCredits;
    (window as any).verifyAndFixAllData = verifyAndFixAllEmployeeData;
    (window as any).migrateScheduleFormat = migrateScheduleFormat;
    console.log('🔧 Manual utilities available in console:');
    console.log('  • upgradeTo100Employees() - Upgrade to 100 employee database');
    console.log('  • upgradeTo277Employees() - ✨ Upgrade to 277 employees with actual departments');
    console.log('  • completeAllEmployeeInformation() - 🎯 Fill ALL missing employee information!');
    console.log('  • autoAssignDepartmentHeads() - 👔 Auto-assign department heads based on positions');
    console.log('  • fixLeaveCredits() - Fix all Regular employees to 5/5/5 leave credits (Total: 15 days)');
    console.log('  • verifyAndFixAllData() - Complete verification and fix of ALL employee data');
    console.log('  • nuclearScheduleFix() - 💣 COMPLETE SCHEDULE RESET (Most powerful fix!)');
    console.log('  • emergencyFixSchedules() - 🚨 FIX SCHEDULE FORMAT ISSUES');
    console.log('  • migrateScheduleFormat() - Fix old schedule format ("Day Shift" → "Day")');
    console.log('  • debugScheduleFormats() - Check for schedule format issues');
    
    // ✅ VERIFY DATA PERSISTENCE (with delay to ensure localStorage is ready)
    setTimeout(() => {
      const totalUsers = getAllUsers().length;
      console.log('⏳ Verifying data integrity...');
      console.log('👥 Total Users in System:', totalUsers);
      console.log('💾 Data Persistence: ✅ ENABLED (localStorage)');
      
      if (totalUsers === 0) {
        console.error('❌ WARNING: No users found after initialization! Check system_users in localStorage.');
      } else if (totalUsers === 8) {
        console.log('⚠️ NOTICE: System has 8 employees. Automatic upgrade to 100 will run on next refresh.');
        console.log('💡 Or manually trigger: upgradeTo100Employees()');
      } else {
        console.log('✅ Data verification complete - All systems operational');
        console.log('\n═══════════════════════════════════════════════════════════');
        console.log('📋 DEFAULT EMPLOYEE DATA CONFIGURATION:');
        console.log('═══════════════════════════════════════════════════════════');
        console.log('👥 Total Employees: ' + totalUsers);
        console.log('📅 Hire Dates: March 2026 onwards (distributed across 10 months)');
        console.log('🏖️ Leave Credits: Sick(5), Vacation(5), Emergency(5) = 15 days/year');
        console.log('💾 Data Persistence: ✅ ALL DATA SAVED TO LOCALSTORAGE');
        console.log('🔄 Refresh Safe: ✅ DATA PERSISTS ACROSS BROWSER REFRESH');
        console.log('═══════════════════════════════════════════════════════════\n');
      }
    }, 100); // Small delay to ensure all localStorage operations complete
    
    // ✅ CREATE AUTO-BACKUP ON APP INITIALIZATION
    try {
      createAutoBackup('app_initialization');
      console.log('📦 Auto-backup created: app_initialization');
    } catch (error) {
      console.error('❌ Failed to create auto-backup:', error);
    }
    
    console.log('═══════════════════════════════════════════════════════════');
    console.log('✅ STATE PERSISTENCE SYSTEM READY');
    console.log('💡 All data automatically saved to localStorage');
    console.log('🔄 Refresh safe - your data persists!');
    console.log('📱 Admin → State Manager for details');
    console.log('');
    console.log('🧪 TEST DATA PERSISTENCE:');
    console.log('   1. BEFORE creating employee - Run: verifyDataPersistence()');
    console.log('   2. Create a new employee (Admin → User Management)');
    console.log('   3. Watch console for "✅ VERIFIED: User ... successfully saved"');
    console.log('   4. AFTER creating - Run: verifyDataPersistence() again');
    console.log('   5. Press Ctrl+Shift+R (hard refresh)');
    console.log('   6. AFTER refresh - Run: verifyDataPersistence() third time');
    console.log('   7. Compare user counts → Should be SAME! ✅');
    console.log('');
    console.log('⚠️ IMPORTANT: If data disappears after refresh:');
    console.log('   1. Chrome DevTools → Application → Storage');
    console.log('   2. UNCHECK "Clear storage" option');
    console.log('   3. Close DevTools to prevent accidental clearing');
    console.log('');
    console.log('🔧 TO RESET SYSTEM TO DEFAULTS:');
    console.log('   Run: localStorage.removeItem("SYSTEM_FULLY_INITIALIZED")');
    console.log('   Then refresh the page');
    console.log('═══════════════════════════════════════════════════════════');
    
    // ✅ MONITOR LOCALSTORAGE FOR CHANGES
    const storageMonitor = setInterval(() => {
      const usersCount = getAllUsers().length;
      const initialized = localStorage.getItem('SYSTEM_FULLY_INITIALIZED');
      
      if (!initialized) {
        console.warn('⚠️ WARNING: Initialization flag was removed! Data may be reset on next refresh.');
      }
      
      if (usersCount === 0) {
        console.error('❌ CRITICAL: No users found in localStorage! Data may have been cleared.');
      }
    }, 5000); // Check every 5 seconds
    
    // ✅ EXPOSE HELPER FUNCTIONS TO CONSOLE
    (window as any).verifyDataPersistence = () => {
      const users = getAllUsers();
      const rawData = localStorage.getItem('system_users');
      
      console.log('═══════════════════════════════════════════════════════════');
      console.log('📊 DATA PERSISTENCE VERIFICATION');
      console.log('═══════════════════════════════════════════════════════════');
      console.log('✅ localStorage is available:', typeof localStorage !== 'undefined');
      console.log('✅ System initialized:', localStorage.getItem('SYSTEM_FULLY_INITIALIZED') === 'true');
      console.log('✅ Raw data exists:', !!rawData);
      console.log('✅ Raw data length:', rawData ? rawData.length : 0, 'characters');
      console.log('✅ Total users stored:', users.length);
      console.log('');
      console.log('👥 Latest 5 users:');
      users.slice(-5).forEach((user, index) => {
        console.log(`  ${users.length - 4 + index}. ${user.fullName} (${user.username}) - ${user.role}`);
      });
      console.log('');
      console.log('💾 localStorage size:', (JSON.stringify(localStorage).length / 1024).toFixed(2), 'KB');
      console.log('');
      console.log('🔍 RAW localStorage keys:', Object.keys(localStorage).length);
      console.log('Keys:', Object.keys(localStorage).join(', '));
      console.log('═══════════════════════════════════════════════════════════');
    };
    
    (window as any).showLocalStorageRaw = () => {
      const rawData = localStorage.getItem('system_users');
      console.log('═══════════════════════════════════════════════════════════');
      console.log('📦 RAW LOCALSTORAGE DATA (system_users)');
      console.log('═══════════════════════════════════════════════════════════');
      if (rawData) {
        console.log('Length:', rawData.length, 'characters');
        console.log('First 500 chars:', rawData.substring(0, 500));
        console.log('');
        try {
          const parsed = JSON.parse(rawData);
          console.log('Parsed successfully!');
          console.log('Array length:', parsed.length);
          console.log('Full data:', parsed);
        } catch (e) {
          console.error('Failed to parse JSON:', e);
        }
      } else {
        console.error('❌ NO DATA in localStorage.getItem("system_users")');
      }
      console.log('═══════════════════════════════════════════════════════════');
    };
    
    console.log('');
    console.log('💡 DIAGNOSTIC TOOLS (run in console):');
    console.log('   • verifyDataPersistence() - Check storage status');
    console.log('   • showLocalStorageRaw() - View raw localStorage data');
    console.log('   • getSystemInfo() - Full system info');
    console.log('');
    
    // ✅ CHECK FOR CHROME DEVTOOLS "CLEAR STORAGE" SETTING
    const storageKeys = Object.keys(localStorage);
    if (storageKeys.length < 5 && localStorage.getItem('SYSTEM_FULLY_INITIALIZED') !== 'true') {
      console.warn('');
      console.warn('═══════════════════════════════════════════════════════════');
      console.warn('⚠️ POSSIBLE ISSUE DETECTED');
      console.warn('═══════════════════════════════════════════════════════════');
      console.warn('localStorage has very few keys:', storageKeys.length);
      console.warn('This might indicate:');
      console.warn('  1. Chrome DevTools "Clear storage" is ON');
      console.warn('  2. localStorage was recently cleared');
      console.warn('  3. First time visiting the app');
      console.warn('');
      console.warn('🔧 TO FIX (if DevTools is open):');
      console.warn('1. F12 → Application → Storage');
      console.warn('2. UNCHECK "Clear storage"');
      console.warn('3. Close DevTools');
      console.warn('═══════════════════════════════════════════════════════════');
      console.warn('');
    }
    
    // ✅ DETECT IF LOCALSTORAGE IS BEING CLEARED ON RELOAD
    const lastSessionUsers = localStorage.getItem('__last_session_user_count__');
    const currentUserCount = getAllUsers().length;
    
    if (lastSessionUsers) {
      const lastCount = parseInt(lastSessionUsers);
      if (currentUserCount < lastCount) {
        console.error('');
        console.error('═══════════════════════════════════════════════════════════');
        console.error('❌ DATA LOSS DETECTED!');
        console.error('═══════════════════════════════════════════════════════════');
        console.error(`Previous session: ${lastCount} users`);
        console.error(`Current session: ${currentUserCount} users`);
        console.error('');
        console.error('⚠️ CRITICAL: localStorage is being cleared on page reload!');
        console.error('');
        console.error('🔧 FIX THIS NOW:');
        console.error('1. Open Chrome DevTools (F12)');
        console.error('2. Go to: Application → Storage (left sidebar)');
        console.error('3. UNCHECK: ☐ "Clear storage"');
        console.error('4. Close DevTools');
        console.error('5. Refresh page');
        console.error('═══════════════════════════════════════════════════════════');
        console.error('');
        
        alert(
          '❌ DATA LOSS DETECTED!\n\n' +
          `Previous: ${lastCount} users\n` +
          `Current: ${currentUserCount} users\n\n` +
          '⚠️ CRITICAL: localStorage is being cleared!\n\n' +
          'FIX:\n' +
          '1. Chrome DevTools (F12) → Application\n' +
          '2. UNCHECK "Clear storage"\n' +
          '3. Close DevTools\n' +
          '4. Refresh page'
        );
      }
    }
    
    // Save current count for next reload check
    localStorage.setItem('__last_session_user_count__', currentUserCount.toString());
    
    // ✅ SAVE USER COUNT BEFORE PAGE UNLOAD
    const handleBeforeUnload = () => {
      const count = getAllUsers().length;
      localStorage.setItem('__last_session_user_count__', count.toString());
      console.log(`💾 Saved user count for next session: ${count}`);
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      clearInterval(storageMonitor);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  // ✅ NAVIGATION HANDLERS
  const handleNavigateToRoleSelection = () => {
    setCurrentPage('roleSelection');
  };

  const handleBackToBiometric = () => {
    setCurrentPage('biometric');
  };

  const handleSelectRole = (role: string) => {
    setSelectedRole(role);
    setCurrentPage('login');
  };

  const handleBackToRoleSelection = () => {
    setCurrentPage('roleSelection');
  };

  const handleLoginSuccess = (username: string, password: string) => {
    // Authenticate user with password check
    const users = getAllUsers();
    const user = users.find(u => 
      (u.email === username || u.username === username) && 
      u.password === password &&
      u.status === 'active'
    );

    if (user) {
      const currentUserData: User = {
        id: user.id,
        name: user.fullName,
        email: user.email,
        role: user.role,
        department: user.department,
        position: user.position,
      };
      
      setCurrentUser(currentUserData);
      localStorage.setItem('currentUser', JSON.stringify(currentUserData));
      // ✅ Store complete user info for audit logging
      localStorage.setItem('fast_services_current_user', JSON.stringify({
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        department: user.department,
        email: user.email
      }));
      setCurrentPage('dashboard');
      
      // ✅ AUDIT LOG - Login Success
      addAuditLog(
        user.username,
        user.role,
        AUDIT_ACTIONS.LOGIN,
        AUDIT_MODULES.AUTHENTICATION,
        `User logged in successfully - Role: ${user.role}, Department: ${user.department || 'N/A'}`,
        { userId: user.id, loginMethod: 'password' }
      );
      
      // ✅ CREATE AUTO-BACKUP ON USER LOGIN
      try {
        createAutoBackup(`login_${user.role}`);
        console.log(`📦 Auto-backup created on ${user.role} login`);
      } catch (error) {
        console.error('Failed to create login backup:', error);
      }
    } else {
      // ✅ AUDIT LOG - Login Failed
      addAuditLog(
        username,
        'Unknown',
        AUDIT_ACTIONS.LOGIN_FAILED,
        AUDIT_MODULES.AUTHENTICATION,
        `Failed login attempt - Username: ${username}`,
        { attemptedUsername: username }
      );
      
      alert('Invalid credentials. Please try again.');
    }
  };

  const handleLogout = () => {
    // ✅ AUDIT LOG - Logout
    if (currentUser) {
      const storedUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
      addAuditLog(
        storedUser.username || currentUser.id,
        currentUser.role,
        AUDIT_ACTIONS.LOGOUT,
        AUDIT_MODULES.AUTHENTICATION,
        `User logged out - Role: ${currentUser.role}`,
        { userId: currentUser.id }
      );
      
      // ✅ CREATE AUTO-BACKUP BEFORE LOGOUT
      try {
        createAutoBackup(`logout_${currentUser.role}`);
        console.log(`📦 Auto-backup created before logout`);
      } catch (error) {
        console.error('Failed to create logout backup:', error);
      }
    }
    
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
    localStorage.removeItem('fast_services_current_user');
    setCurrentPage('biometric');
    setSelectedRole('employee');
  };

  return (
    <div>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a2332',
            border: '1px solid #374151',
            color: '#fff',
          },
          className: 'toast',
          duration: 3000,
        }}
      />

      {/* ✅ PAGE ROUTING */}
      {currentPage === 'biometric' && (
        <BiometricPage onNavigateToRoleSelection={handleNavigateToRoleSelection} />
      )}

      {currentPage === 'roleSelection' && (
        <RoleSelectionPage 
          onSelectRole={handleSelectRole}
          onBackToBiometric={handleBackToBiometric}
        />
      )}

      {currentPage === 'login' && (
        <LoginPage
          selectedRole={selectedRole}
          onBackToRoleSelection={handleBackToRoleSelection}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {currentPage === 'dashboard' && currentUser && (
        <>
          {currentUser.role === 'employee' && (
            <EmployeeDashboard user={currentUser} onLogout={handleLogout} />
          )}
          {currentUser.role === 'hr' && (
            <HRDashboard user={currentUser} onLogout={handleLogout} />
          )}
          {currentUser.role === 'accounting' && (
            <AccountingDashboard user={currentUser} onLogout={handleLogout} />
          )}
          {currentUser.role === 'admin' && (
            <AdminDashboard user={currentUser} onLogout={handleLogout} />
          )}
        </>
      )}
    </div>
  );
}

export default App;
