import { useState, useEffect, useRef } from 'react';
import { UserPlus, Edit, Trash2, Key, Shield, Search, Fingerprint, Check, CheckCircle, XCircle, Loader, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { 
  getAllUsers, 
  addUser, 
  updateUser, 
  deleteUser as deleteUserStorage,
  usernameExists,
  emailExists,
  getUserStats,
  SystemUser
} from '../../utils/userStorage';
import { getAllDepartments, getAllBranches, getAllPositions } from '../../utils/organizationStorage';
import { getSystemDate } from '../../utils/systemDateStorage';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger';

function UserManagementPage() {
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [positions, setPositions] = useState<string[]>([]);
  const [allPositionsData, setAllPositionsData] = useState<any[]>([]); // Store full position objects with department info
  
  // ✅ DATA PERSISTENCE INDICATORS
  const [lastSavedTime, setLastSavedTime] = useState<string>('');
  const [showSavedIndicator, setShowSavedIndicator] = useState(false);
  
  // Load users from storage on mount
  useEffect(() => {
    loadUsers();
    loadOrganizationData();
    
    // ✅ SHOW TOAST CONFIRMATION ON FIRST LOAD
    setTimeout(() => {
      const totalUsers = getAllUsers().length;
      const wasRefreshed = sessionStorage.getItem('userManagement_wasRefreshed');
      
      if (wasRefreshed === 'true') {
        // If page was refreshed, show success message
        toast.success('Data Persisted After Refresh! ✅', {
          description: `All ${totalUsers} users successfully loaded from localStorage.`,
          duration: 4000
        });
        sessionStorage.removeItem('userManagement_wasRefreshed');
      } else {
        // First time loading
        toast.info('Data Persistence Active', {
          description: `✅ ${totalUsers} users loaded from localStorage. All changes auto-save.`,
          duration: 3000
        });
      }
      
      // Mark that page has been loaded (for next refresh)
      sessionStorage.setItem('userManagement_wasRefreshed', 'true');
    }, 500);
    
    // ✅ LOG DATA PERSISTENCE STATUS
    console.log('═══════════════════════════════════════════════════════════');
    console.log('👥 USER MANAGEMENT PAGE LOADED');
    console.log('💾 Data Persistence: ✅ ENABLED (localStorage)');
    console.log('📊 Current Users:', getAllUsers().length);
    console.log('🔄 All changes auto-save immediately');
    console.log('✅ Refresh-safe: Your data persists!');
    console.log('');
    console.log('🔍 VERIFICATION: localStorage content');
    const storedUsers = localStorage.getItem('system_users');
    if (storedUsers) {
      const parsedUsers = JSON.parse(storedUsers);
      console.log(`✅ Found ${parsedUsers.length} users in localStorage`);
      console.log('Latest 3 users:', parsedUsers.slice(-3).map((u: any) => ({
        id: u.id,
        username: u.username,
        fullName: u.fullName,
        role: u.role
      })));
    } else {
      console.log('❌ No users found in localStorage!');
    }
    console.log('═══════════════════════════════════════════════════════════');
  }, []);
  
  const loadUsers = () => {
    const loadedUsers = getAllUsers();
    setUsers(loadedUsers);
  };
  
  // ✅ UPDATE LAST SAVED TIME INDICATOR
  const updateSavedIndicator = () => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      hour12: true 
    });
    setLastSavedTime(timeStr);
    setShowSavedIndicator(true);
    
    // Hide after 3 seconds
    setTimeout(() => {
      setShowSavedIndicator(false);
    }, 3000);
  };

  const loadOrganizationData = () => {
    const depts = getAllDepartments();
    setDepartments(depts.filter(d => d.status === 'active').map(d => d.name));
    
    const branchesList = getAllBranches();
    setBranches(branchesList.filter(b => b.status === 'active').map(b => b.name));
    
    const positionsList = getAllPositions();
    const activePositions = positionsList.filter(p => p.status === 'active');
    setAllPositionsData(activePositions); // Store full objects with department info
    
    // Get unique position names only (remove duplicates)
    const uniquePositionNames = Array.from(new Set(activePositions.map(p => p.name)));
    setPositions(uniquePositionNames);
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterPosition, setFilterPosition] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showReEnrollModal, setShowReEnrollModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<SystemUser | null>(null);

  // Multi-step registration state
  const [registrationStep, setRegistrationStep] = useState<'info' | 'biometric' | 'complete'>('info');
  const [enrollmentStep, setEnrollmentStep] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
  const [scansCompleted, setScansCompleted] = useState(0);
  const [selectedFinger, setSelectedFinger] = useState<string>('right-index');
  const totalScansRequired = 3;

  const [formData, setFormData] = useState({
    username: '',
    firstName: '',
    lastName: '',
    role: 'employee' as 'employee' | 'hr' | 'accounting' | 'admin',
    email: '',
    password: '',
    department: '',
    position: '',
    branch: '',
  });

  // ✅ VALIDATION ERRORS STATE
  const [validationErrors, setValidationErrors] = useState({
    firstName: '',
    lastName: '',
    email: '',
  });

  // ✅ VALIDATION FUNCTIONS
  const validateName = (name: string, fieldName: string): string => {
    if (!name.trim()) {
      return `${fieldName} is required`;
    }
    return '';
  };

  const validateEmail = (email: string): string => {
    if (!email.trim()) {
      return 'Email is required';
    }
    // Standard email regex pattern
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      return 'Please enter a valid email address';
    }
    return '';
  };

  const handleFirstNameChange = (value: string) => {
    setFormData({ ...formData, firstName: value });
    const error = validateName(value, 'First Name');
    setValidationErrors({ ...validationErrors, firstName: error });
  };

  const handleLastNameChange = (value: string) => {
    setFormData({ ...formData, lastName: value });
    const error = validateName(value, 'Last Name');
    setValidationErrors({ ...validationErrors, lastName: error });
  };

  // ✅ BLOCK INVALID CHARACTERS - Only allow letters, spaces, dots (.), apostrophes ('), hyphens (-)
  const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow: letters (a-z, A-Z), space, backspace, delete, arrow keys, tab, dot, apostrophe, hyphen
    const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab', 'Home', 'End'];
    const allowedChars = /^[a-zA-Z\s.'-]$/;
    
    // Allow control keys and navigation
    if (allowedKeys.includes(e.key) || e.ctrlKey || e.metaKey) {
      return;
    }
    
    // Block if character is not in allowed set
    if (!allowedChars.test(e.key)) {
      e.preventDefault();
    }
  };

  const handleEmailChange = (value: string) => {
    setFormData({ ...formData, email: value });
    const error = validateEmail(value);
    setValidationErrors({ ...validationErrors, email: error });
  };

  const resetForm = () => {
    setFormData({
      username: '',
      firstName: '',
      lastName: '',
      role: 'employee',
      email: '',
      password: '',
      department: '',
      position: '',
      branch: '',
    });
    setValidationErrors({
      firstName: '',
      lastName: '',
      email: '',
    });
    setRegistrationStep('info');
    setEnrollmentStep('idle');
    setScansCompleted(0);
    setSelectedFinger('right-index');
  };

  const handleNextToEnrollment = () => {
    // ✅ CHECK FOR EMPTY FIELDS
    if (!formData.username || !formData.firstName || !formData.lastName || !formData.email || !formData.password || !formData.department || !formData.branch || !formData.position) {
      toast.error('Missing Required Fields', {
        description: 'Please fill in all required fields before proceeding to biometric enrollment.'
      });
      return;
    }

    // ✅ VALIDATE FIRST NAME
    const firstNameError = validateName(formData.firstName, 'First Name');
    if (firstNameError) {
      setValidationErrors({ ...validationErrors, firstName: firstNameError });
      toast.error('Missing First Name', {
        description: firstNameError
      });
      return;
    }

    // ✅ VALIDATE LAST NAME
    const lastNameError = validateName(formData.lastName, 'Last Name');
    if (lastNameError) {
      setValidationErrors({ ...validationErrors, lastName: lastNameError });
      toast.error('Missing Last Name', {
        description: lastNameError
      });
      return;
    }

    // ✅ VALIDATE EMAIL FORMAT
    const emailError = validateEmail(formData.email);
    if (emailError) {
      setValidationErrors({ ...validationErrors, email: emailError });
      toast.error('Invalid Email', {
        description: emailError
      });
      return;
    }

    // ✅ ALL VALIDATIONS PASSED - PROCEED TO BIOMETRIC
    setRegistrationStep('biometric');
  };

  const startEnrollment = () => {
    setEnrollmentStep('scanning');
    setScansCompleted(0);
    
    // Simulate biometric scanner interaction
    const scanInterval = setInterval(() => {
      setScansCompleted((prev) => {
        const newCount = prev + 1;
        if (newCount >= totalScansRequired) {
          clearInterval(scanInterval);
          setEnrollmentStep('success');
        }
        return newCount;
      });
    }, 1500);
  };

  const getFingerDisplayName = (fingerCode: string): string => {
    const fingerNames: { [key: string]: string } = {
      'right-thumb': 'Right Thumb',
      'right-index': 'Right Index Finger',
      'right-middle': 'Right Middle Finger',
      'right-ring': 'Right Ring Finger',
      'right-pinky': 'Right Pinky Finger',
      'left-thumb': 'Left Thumb',
      'left-index': 'Left Index Finger',
      'left-middle': 'Left Middle Finger',
      'left-ring': 'Left Ring Finger',
      'left-pinky': 'Left Pinky Finger',
    };
    return fingerNames[fingerCode] || fingerCode;
  };

  const handleCompleteRegistration = () => {
    // Validate username and email don't already exist
    if (usernameExists(formData.username)) {
      toast.error('Username Already Exists!', {
        description: 'Please choose a different username.'
      });
      setRegistrationStep('info');
      return;
    }
    
    if (emailExists(formData.email)) {
      toast.error('Email Already Exists!', {
        description: 'This email is already registered in the system.'
      });
      setRegistrationStep('info');
      return;
    }

    // ✅ AUTO-SET HIRE DATE FROM SYSTEM DATE TESTING
    const systemDate = getSystemDate();
    const hireDateStr = systemDate.toISOString().split('T')[0]; // YYYY-MM-DD format
    
    // ✅ AUTO-CALCULATE REGULARIZATION DATE (Hire Date + 6 months)
    const regularizationDate = new Date(systemDate);
    regularizationDate.setMonth(regularizationDate.getMonth() + 6);
    const regularizationDateStr = regularizationDate.toISOString().split('T')[0];

    const newUser = addUser({
      username: formData.username,
      password: formData.password,
      fullName: `${formData.firstName} ${formData.lastName}`,
      role: formData.role,
      email: formData.email,
      department: formData.department,
      position: formData.position,
      branch: formData.branch,
      biometricEnrolled: true,
      fingerEnrolled: getFingerDisplayName(selectedFinger),
      status: 'active',
      // ✅ AUTO-SET EMPLOYMENT STATUS TO PROBATIONARY
      employmentStatus: 'Probationary',
      hireDate: hireDateStr,
      regularizationDate: regularizationDateStr,
    });

    // ✅ VERIFY DATA WAS SAVED TO LOCALSTORAGE - IMMEDIATE CHECK
    const immediateVerification = localStorage.getItem('system_users');
    let verificationPassed = false;
    
    if (immediateVerification) {
      const savedUsers = JSON.parse(immediateVerification);
      const userFound = savedUsers.find((u: any) => u.id === newUser.id);
      verificationPassed = !!userFound;
    }
    
    console.log('');
    console.log('═══════════════════════════════════════════════════════════');
    if (verificationPassed) {
      console.log('✅ USER CREATED & SAVED TO LOCALSTORAGE');
    } else {
      console.error('❌ USER CREATED BUT NOT SAVED TO LOCALSTORAGE!');
    }
    console.log('═══════════════════════════════════════════════════════════');
    console.log('💾 User Details:', {
      id: newUser.id,
      username: newUser.username,
      fullName: newUser.fullName,
      role: newUser.role,
      employmentStatus: newUser.employmentStatus
    });
    console.log('📊 Total users in system:', getAllUsers().length);
    console.log('✅ Verification:', verificationPassed ? 'PASSED' : 'FAILED');
    console.log('');
    
    if (!verificationPassed) {
      console.error('❌ CRITICAL: Save verification FAILED!');
      console.error('🔧 Possible causes:');
      console.error('  1. Chrome DevTools → Application → "Clear storage" is ON');
      console.error('  2. Incognito/Private browsing mode');
      console.error('  3. Browser storage quota exceeded');
      console.error('  4. Browser extension blocking localStorage');
      
      alert(
        '❌ CRITICAL: User NOT saved to localStorage!\n\n' +
        'Possible causes:\n' +
        '1. Chrome DevTools "Clear storage" is ON\n' +
        '2. Incognito mode enabled\n' +
        '3. Storage quota exceeded\n\n' +
        'Please fix and try again!'
      );
    }
    
    console.log('🧪 TEST DATA PERSISTENCE NOW:');
    console.log('   1. Press Ctrl+R (normal refresh) - User should persist ✅');
    console.log('   2. Press Ctrl+Shift+R (hard refresh) - User should persist ✅');
    console.log('   3. Close and reopen browser - User should persist ✅');
    console.log('');
    console.log('🔍 TO VERIFY: Run in console:');
    console.log('   JSON.parse(localStorage.getItem("system_users")).find(u => u.id === "' + newUser.id + '")');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    
    loadUsers(); // Reload users from storage
    updateSavedIndicator(); // ✅ Show "Saved" indicator
    setRegistrationStep('complete');
    
    // ✅ AUDIT LOG - User Created
    const currentUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    addAuditLog(
      currentUser.username || 'admin',
      currentUser.role || 'Admin',
      AUDIT_ACTIONS.USER_CREATED,
      AUDIT_MODULES.USER_MANAGEMENT,
      `Created new user: ${newUser.username} (${newUser.fullName}) - Role: ${newUser.role}, Department: ${newUser.department}, Employment Status: Probationary`,
      { userId: newUser.id, username: newUser.username, role: newUser.role }
    );
    
    setTimeout(() => {
      setShowAddModal(false);
      resetForm();
      toast.success('User Registration Complete! ✅ Saved to localStorage', {
        description: `${newUser.fullName} (${newUser.username}) registered with ${newUser.role} role. Data persists after refresh.`
      });
    }, 2000);
  };

  const handleEditUser = () => {
    if (!selectedUser) return;
    
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.department || !formData.branch || !formData.position) {
      toast.error('Missing Required Fields', {
        description: 'Please fill in all required fields to update user information.'
      });
      return;
    }

    // Check if email changed and already exists
    if (formData.email !== selectedUser.email && emailExists(formData.email, selectedUser.id)) {
      toast.error('Email Already Exists!', {
        description: 'This email is already registered to another user.'
      });
      return;
    }

    const fullName = `${formData.firstName} ${formData.lastName}`;

    const updates: Partial<SystemUser> = {
      fullName: fullName,
      role: formData.role,
      email: formData.email,
      department: formData.department,
      position: formData.position,
      branch: formData.branch,
    };
    
    // If password is provided, update it
    if (formData.password) {
      updates.password = formData.password;
    }

    const success = updateUser(selectedUser.id, updates);
    
    // ✅ VERIFY DATA WAS SAVED TO LOCALSTORAGE
    if (success) {
      console.log('');
      console.log('═══════════════════════════════════════════════════════════');
      console.log('✅ USER UPDATED & SAVED TO LOCALSTORAGE');
      console.log('═══════════════════════════════════════════════════════════');
      console.log('💾 User ID:', selectedUser.id);
      console.log('📝 Updates:', updates);
      console.log('📊 Total users in system:', getAllUsers().length);
      console.log('✅ Data persists after refresh');
      console.log('═══════════════════════════════════════════════════════════');
      console.log('');
      updateSavedIndicator(); // ✅ Show "Saved" indicator
    }
    
    loadUsers(); // Reload users from storage

    // ✅ AUDIT LOG - User Updated
    const currentUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    addAuditLog(
      currentUser.username || 'admin',
      currentUser.role || 'Admin',
      AUDIT_ACTIONS.USER_UPDATED,
      AUDIT_MODULES.USER_MANAGEMENT,
      `Updated user: ${selectedUser.username} (${fullName}) - Role: ${formData.role}, Department: ${formData.department}`,
      { userId: selectedUser.id, username: selectedUser.username, updates }
    );

    setShowEditModal(false);
    setSelectedUser(null);
    resetForm();
    toast.success('User Information Updated! ✅ Saved to localStorage', {
      description: `${fullName}'s account details have been successfully updated and persisted.`
    });
  };

  const openEditModal = (user: SystemUser) => {
    setSelectedUser(user);
    // Split fullName into firstName and lastName
    const nameParts = user.fullName.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    
    setFormData({
      username: user.username,
      firstName: firstName,
      lastName: lastName,
      role: user.role,
      email: user.email,
      password: '',
      department: user.department,
      position: user.position || '',
      branch: user.branch,
    });
    setShowEditModal(true);
  };

  const handleDeleteUser = (user: SystemUser) => {
    if (user.role === 'admin') {
      toast.error('Cannot Delete Admin Account!', {
        description: 'Admin accounts are protected and cannot be deleted.'
      });
      return;
    }
    if (confirm(`Delete user "${user.fullName}"?\\n\\nThis action cannot be undone.`)) {
      const success = deleteUserStorage(user.id);
      
      if (success) {
        console.log('');
        console.log('═══════════════════════════════════════════════════════════');
        console.log('✅ USER DELETED & SAVED TO LOCALSTORAGE');
        console.log('═══════════════════════════════════════════════════════════');
        console.log('🗑️ Deleted User:', {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          role: user.role
        });
        console.log('📊 Remaining users in system:', getAllUsers().length);
        console.log('✅ Deletion persists after refresh');
        console.log('═══════════════════════════════════════════════════════════');
        console.log('');
        
        updateSavedIndicator(); // ✅ Show "Saved" indicator
      }
      
      loadUsers(); // Reload users from storage
      
      // ✅ AUDIT LOG - User Deleted
      const currentUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
      addAuditLog(
        currentUser.username || 'admin',
        currentUser.role || 'Admin',
        AUDIT_ACTIONS.USER_DELETED,
        AUDIT_MODULES.USER_MANAGEMENT,
        `Deleted user: ${user.username} (${user.fullName}) - Role: ${user.role}, Department: ${user.department}`,
        { userId: user.id, username: user.username, role: user.role }
      );
      
      toast.success('User Deleted Successfully! ✅ Saved to localStorage', {
        description: `${user.fullName} has been removed from the system. Deletion persists after refresh.`
      });
    }
  };

  const handleResetPassword = (user: SystemUser) => {
    if (confirm(`Reset password for "${user.fullName}"?\\n\\nA temporary password will be generated.`)) {
      toast.success('Password Reset Successful!', {
        description: 'Temporary password: FastServ2024! | User will be required to change password on next login.'
      });
    }
  };

  const handleToggleStatus = (user: SystemUser) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    updateUser(user.id, { status: newStatus as 'active' | 'inactive' });
    loadUsers(); // Reload users from storage
    toast.success(`User ${user.status === 'active' ? 'Deactivated' : 'Activated'}!`, {
      description: `${user.fullName} account status changed successfully.`
    });
  };

  const openReEnrollModal = (user: SystemUser) => {
    setSelectedUser(user);
    setEnrollmentStep('idle');
    setScansCompleted(0);
    setShowReEnrollModal(true);
  };

  const handleReEnrollComplete = () => {
    if (!selectedUser) return;

    updateUser(selectedUser.id, { fingerEnrolled: getFingerDisplayName(selectedFinger) });
    loadUsers(); // Reload users from storage

    setTimeout(() => {
      setShowReEnrollModal(false);
      const userName = selectedUser.fullName;
      setSelectedUser(null);
      setEnrollmentStep('idle');
      setScansCompleted(0);
      toast.success('Biometric Re-enrollment Complete!', {
        description: `New fingerprint registered: ${getFingerDisplayName(selectedFinger)} for ${userName}`
      });
    }, 2000);
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-red-500/10 text-red-400 border-red-500/30';
      case 'accounting':
        return 'bg-green-500/10 text-green-400 border-green-500/30';
      case 'hr':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
      default:
        return 'bg-gray-500/10 text-gray-400 border-gray-500/30';
    }
  };

  // Get filtered positions based on selected department (cascading filter)
  const filteredPositions = filterDepartment === 'all' 
    ? positions 
    : Array.from(new Set(
        allPositionsData
          .filter(p => p.department === filterDepartment)
          .map(p => p.name)
      ));

  // Reset position filter when department changes
  useEffect(() => {
    setFilterPosition('all');
  }, [filterDepartment]);

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.username.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = filterRole === 'all' || user.role === filterRole;
    const matchesDepartment = filterDepartment === 'all' || user.department === filterDepartment;
    const matchesBranch = filterBranch === 'all' || user.branch === filterBranch;
    const matchesPosition = filterPosition === 'all' || user.position === filterPosition;
    return matchesSearch && matchesRole && matchesDepartment && matchesBranch && matchesPosition;
  });

  const roleCount = {
    admin: users.filter(u => u.role === 'admin').length,
    accounting: users.filter(u => u.role === 'accounting').length,
    hr: users.filter(u => u.role === 'hr').length,
    employee: users.filter(u => u.role === 'employee').length,
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h2 className="text-white text-3xl">User Account Management</h2>
            
            {/* ✅ SAVED INDICATOR */}
            {showSavedIndicator && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/20 border border-green-500/30 rounded-lg animate-pulse">
                <CheckCircle className="w-4 h-4 text-green-400" />
                <span className="text-green-400 text-sm font-medium">Saved to localStorage</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            <p className="text-gray-400 text-base">Manage system users and access control</p>
            
            {/* ✅ LAST SAVED TIME */}
            {lastSavedTime && (
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <span>•</span>
                <span>Last saved: {lastSavedTime}</span>
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {/* ✅ DATA PERSISTENCE STATUS BADGE */}
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
              <span className="text-blue-400 text-xs font-medium">localStorage Active</span>
            </div>
            <span className="text-gray-500 text-xs">{users.length} users stored</span>
          </div>
          
          <button
            onClick={() => {
              resetForm(); // Clear validation errors
              setShowAddModal(true);
            }}
            className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-300 text-base"
          >
            <UserPlus className="w-5 h-5" />
            Register New User
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="dashboard-card relative">
          <h4 className="text-white text-base mb-2">Total Users</h4>
          <p className="text-3xl text-blue-400">{users.length}</p>
          {/* ✅ PERSISTENT DATA BADGE */}
          <div className="absolute top-3 right-3">
            <div className="flex items-center gap-1.5 px-2 py-1 bg-green-500/10 border border-green-500/30 rounded text-xs text-green-400">
              <CheckCircle className="w-3 h-3" />
              <span>Stored</span>
            </div>
          </div>
        </div>
        <div className="dashboard-card">
          <h4 className="text-white text-base mb-2">Employees</h4>
          <p className="text-3xl text-gray-400">{roleCount.employee}</p>
        </div>
        <div className="dashboard-card">
          <h4 className="text-white text-base mb-2">HR Staff</h4>
          <p className="text-3xl text-purple-400">{roleCount.hr}</p>
        </div>
        <div className="dashboard-card">
          <h4 className="text-white text-base mb-2">Accounting</h4>
          <p className="text-3xl text-green-400">{roleCount.accounting}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="dashboard-card">
        {/* Search Bar - Full Width */}
        <div className="mb-4">
          <label className="block text-base text-gray-400 mb-2">
            <Search className="w-5 h-5 inline mr-2" />
            Search User
          </label>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoComplete="new-password"
            name={`search-user-${Date.now()}`}
            data-form-type="other"
            data-lpignore="true"
            data-1p-ignore="true"
            className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-3 text-base text-white placeholder-gray-500 focus:border-green-500 focus:outline-none"
            placeholder="Search by name or username..."
          />
        </div>

        {/* Filters - 4 columns side by side */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-base text-gray-400 mb-2">Filter by Role</label>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="accounting">Accounting</option>
              <option value="hr">HR</option>
              <option value="employee">Employee</option>
            </select>
          </div>
          <div>
            <label className="block text-base text-gray-400 mb-2">Filter by Branch</label>
            <select
              value={filterBranch}
              onChange={(e) => setFilterBranch(e.target.value)}
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
            >
              <option value="all">All Branches</option>
              {branches.map(branch => (
                <option key={branch} value={branch}>{branch}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-base text-gray-400 mb-2">Filter by Department</label>
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
            >
              <option value="all">All Departments</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-base text-gray-400 mb-2">Filter by Position</label>
            <select
              value={filterPosition}
              onChange={(e) => setFilterPosition(e.target.value)}
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
              disabled={filterDepartment === 'all'}
            >
              <option value="all">{filterDepartment === 'all' ? 'Select Department First' : 'All Positions'}</option>
              {filteredPositions.map(position => (
                <option key={position} value={position}>{position}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* User List */}
      <div className="dashboard-card">
        <h3 className="text-white mb-6 text-xl">Registered Users ({filteredUsers.length})</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-4 px-4 text-gray-400 text-base">Id</th>
                <th className="text-left py-4 px-4 text-gray-400 text-base">Username</th>
                <th className="text-left py-4 px-4 text-gray-400 text-base">Full Name</th>
                <th className="text-left py-4 px-4 text-gray-400 text-base">Role</th>
                <th className="text-left py-4 px-4 text-gray-400 text-base">Position</th>
                <th className="text-left py-4 px-4 text-gray-400 text-base">Department</th>
                <th className="text-left py-4 px-4 text-gray-400 text-base">Status</th>
                <th className="text-center py-4 px-4 text-gray-400 text-base">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user, index) => (
                <tr key={`${user.id}-${index}`} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="py-4 px-4 text-white text-base">{user.id}</td>
                  <td className="py-4 px-4 text-white text-base">{user.username}</td>
                  <td className="py-4 px-4">
                    <div>
                      <p className="text-white text-base">{user.fullName}</p>
                      <p className="text-gray-500 text-sm">{user.email}</p>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`px-3 py-1.5 rounded-full text-sm border ${getRoleBadge(user.role)}`}>
                      {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-white text-base">{user.position || '-'}</td>
                  <td className="py-4 px-4">
                    <div>
                      <p className="text-white text-base">{user.department}</p>
                      <p className="text-gray-500 text-sm">{user.branch}</p>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`px-3 py-1.5 rounded-full text-sm border ${
                      user.status === 'active'
                        ? 'bg-green-500/10 text-green-400 border-green-500/30'
                        : 'bg-red-500/10 text-red-400 border-red-500/30'
                    }`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => openEditModal(user)}
                        className="p-2.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors"
                        title="Edit User"
                      >
                        <Edit className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user)}
                        className="p-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                        title="Delete User"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register New User Modal - Multi-Step */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a2332] border border-gray-700 rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            {/* Header with Steps */}
            <div className="mb-6">
              <h3 className="text-white text-xl mb-4">Register New User</h3>
              
              {/* Step Indicator */}
              <div className="flex items-center gap-2 mb-6">
                <div className={`flex items-center gap-2 flex-1 ${registrationStep === 'info' ? 'text-blue-400' : registrationStep === 'biometric' || registrationStep === 'complete' ? 'text-green-400' : 'text-gray-500'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${registrationStep === 'info' ? 'border-blue-400 bg-blue-500/20' : registrationStep === 'biometric' || registrationStep === 'complete' ? 'border-green-400 bg-green-500/20' : 'border-gray-600'}`}>
                    {registrationStep === 'biometric' || registrationStep === 'complete' ? <Check className="w-4 h-4" /> : '1'}
                  </div>
                  <span className="text-sm">User Info</span>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-600" />
                <div className={`flex items-center gap-2 flex-1 ${registrationStep === 'biometric' ? 'text-blue-400' : registrationStep === 'complete' ? 'text-green-400' : 'text-gray-500'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${registrationStep === 'biometric' ? 'border-blue-400 bg-blue-500/20' : registrationStep === 'complete' ? 'border-green-400 bg-green-500/20' : 'border-gray-600'}`}>
                    {registrationStep === 'complete' ? <Check className="w-4 h-4" /> : '2'}
                  </div>
                  <span className="text-sm">Biometric</span>
                </div>
              </div>
            </div>

            {/* Step 1: User Information */}
            {registrationStep === 'info' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Username *</label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    autoComplete="off"
                    className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                    placeholder="e.g., emp002"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">First Name *</label>
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => handleFirstNameChange(e.target.value)}
                      onKeyDown={handleNameKeyDown}
                      autoComplete="off"
                      className={`w-full bg-[#0f1729] border rounded-lg px-4 py-2 text-white focus:outline-none ${
                        validationErrors.firstName 
                          ? 'border-red-500 focus:border-red-500' 
                          : 'border-gray-700 focus:border-green-500'
                      }`}
                      placeholder="e.g., Anna"
                    />
                    {validationErrors.firstName && (
                      <p className="text-red-400 text-xs mt-1">⚠️ {validationErrors.firstName}</p>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Last Name *</label>
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => handleLastNameChange(e.target.value)}
                      onKeyDown={handleNameKeyDown}
                      autoComplete="off"
                      className={`w-full bg-[#0f1729] border rounded-lg px-4 py-2 text-white focus:outline-none ${
                        validationErrors.lastName 
                          ? 'border-red-500 focus:border-red-500' 
                          : 'border-gray-700 focus:border-green-500'
                      }`}
                      placeholder="e.g., Santos"
                    />
                    {validationErrors.lastName && (
                      <p className="text-red-400 text-xs mt-1">⚠️ {validationErrors.lastName}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Role *</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                    className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                  >
                    <option value="employee">Employee</option>
                    <option value="supervisor">Supervisor</option>
                    <option value="hr">HR</option>
                    <option value="accounting">Accounting</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Position *</label>
                  <select
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                  >
                    <option value="">Select Position</option>
                    {positions.map(pos => (
                      <option key={pos} value={pos}>{pos}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Email *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    autoComplete="off"
                    className={`w-full bg-[#0f1729] border rounded-lg px-4 py-2 text-white focus:outline-none ${
                      validationErrors.email 
                        ? 'border-red-500 focus:border-red-500' 
                        : 'border-gray-700 focus:border-green-500'
                    }`}
                    placeholder="user@fastservices.com"
                  />
                  {validationErrors.email && (
                    <p className="text-red-400 text-xs mt-1">⚠️ {validationErrors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Department *</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                  >
                    <option value="">Select Department</option>
                    {departments.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Branch *</label>
                  <select
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                    className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                  >
                    <option value="">Select Branch</option>
                    {branches.map(branch => (
                      <option key={branch} value={branch}>{branch}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Default Password *</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    autoComplete="new-password"
                    name={`new-user-password-${Date.now()}`}
                    data-form-type="other"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                    placeholder="Enter password"
                  />
                </div>

                <div className="flex gap-2 mt-6">
                  <button
                    onClick={() => {
                      setShowAddModal(false);
                      resetForm();
                    }}
                    className="flex-1 px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleNextToEnrollment}
                    className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    Next: Enroll Biometric
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Biometric Enrollment */}
            {registrationStep === 'biometric' && (
              <div>
                {/* Device Status */}
                <div className="mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                    <div>
                      <p className="text-green-400 text-sm">Biometric Device Connected</p>
                      <p className="text-gray-400 text-xs">ZKTeco F18 - Ready</p>
                    </div>
                  </div>
                </div>

                {/* Finger Selection */}
                <div className="mb-6">
                  <label className="block text-gray-400 text-sm mb-3">Select Finger to Enroll</label>
                  <div className="space-y-3">
                    {/* Right Hand */}
                    <div>
                      <p className="text-gray-500 text-xs mb-2">Right Hand</p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setSelectedFinger('right-thumb')}
                          disabled={enrollmentStep === 'scanning'}
                          className={`p-2 text-sm rounded-lg border transition-all ${
                            selectedFinger === 'right-thumb'
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                          } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          Right Thumb
                        </button>
                        <button
                          onClick={() => setSelectedFinger('right-index')}
                          disabled={enrollmentStep === 'scanning'}
                          className={`p-2 text-sm rounded-lg border transition-all ${
                            selectedFinger === 'right-index'
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                          } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          Right Index
                        </button>
                        <button
                          onClick={() => setSelectedFinger('right-middle')}
                          disabled={enrollmentStep === 'scanning'}
                          className={`p-2 text-sm rounded-lg border transition-all ${
                            selectedFinger === 'right-middle'
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                          } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          Right Middle
                        </button>
                        <button
                          onClick={() => setSelectedFinger('right-ring')}
                          disabled={enrollmentStep === 'scanning'}
                          className={`p-2 text-sm rounded-lg border transition-all ${
                            selectedFinger === 'right-ring'
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                          } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          Right Ring
                        </button>
                        <button
                          onClick={() => setSelectedFinger('right-pinky')}
                          disabled={enrollmentStep === 'scanning'}
                          className={`p-2 text-sm rounded-lg border transition-all col-span-2 ${
                            selectedFinger === 'right-pinky'
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                          } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          Right Pinky
                        </button>
                      </div>
                    </div>

                    {/* Left Hand */}
                    <div>
                      <p className="text-gray-500 text-xs mb-2">Left Hand</p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setSelectedFinger('left-thumb')}
                          disabled={enrollmentStep === 'scanning'}
                          className={`p-2 text-sm rounded-lg border transition-all ${
                            selectedFinger === 'left-thumb'
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                          } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          Left Thumb
                        </button>
                        <button
                          onClick={() => setSelectedFinger('left-index')}
                          disabled={enrollmentStep === 'scanning'}
                          className={`p-2 text-sm rounded-lg border transition-all ${
                            selectedFinger === 'left-index'
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                          } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          Left Index
                        </button>
                        <button
                          onClick={() => setSelectedFinger('left-middle')}
                          disabled={enrollmentStep === 'scanning'}
                          className={`p-2 text-sm rounded-lg border transition-all ${
                            selectedFinger === 'left-middle'
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                          } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          Left Middle
                        </button>
                        <button
                          onClick={() => setSelectedFinger('left-ring')}
                          disabled={enrollmentStep === 'scanning'}
                          className={`p-2 text-sm rounded-lg border transition-all ${
                            selectedFinger === 'left-ring'
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                          } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          Left Ring
                        </button>
                        <button
                          onClick={() => setSelectedFinger('left-pinky')}
                          disabled={enrollmentStep === 'scanning'}
                          className={`p-2 text-sm rounded-lg border transition-all col-span-2 ${
                            selectedFinger === 'left-pinky'
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                          } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          Left Pinky
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Enrollment Status */}
                <div className="mb-6">
                  {/* Idle State */}
                  {enrollmentStep === 'idle' && (
                    <div className="text-center py-8">
                      <div className="w-32 h-32 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-blue-500/30">
                        <Fingerprint className="w-16 h-16 text-blue-400" />
                      </div>
                      <p className="text-white mb-2">Ready to Enroll Fingerprint</p>
                      <p className="text-gray-400 text-sm">Click Start Enrollment to begin</p>
                    </div>
                  )}

                  {/* Scanning State */}
                  {enrollmentStep === 'scanning' && (
                    <div className="text-center py-8">
                      <div className="w-32 h-32 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-blue-500/50 animate-pulse">
                        <Fingerprint className="w-16 h-16 text-blue-400 animate-pulse" />
                      </div>
                      <p className="text-white mb-2">Scanning Fingerprint...</p>
                      <p className="text-gray-400 text-sm mb-4">
                        Scan {scansCompleted} of {totalScansRequired} completed
                      </p>
                      <div className="flex gap-2 justify-center">
                        {[...Array(totalScansRequired)].map((_, i) => (
                          <div
                            key={i}
                            className={`w-3 h-3 rounded-full transition-all ${
                              i < scansCompleted ? 'bg-green-400' : 'bg-gray-600'
                            }`}
                          ></div>
                        ))}
                      </div>
                      <p className="text-blue-400 text-sm mt-4 animate-pulse">
                        Please place your finger on the scanner...
                      </p>
                    </div>
                  )}

                  {/* Success State */}
                  {enrollmentStep === 'success' && (
                    <div className="text-center py-8">
                      <div className="w-32 h-32 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-green-500/50">
                        <CheckCircle className="w-16 h-16 text-green-400" />
                      </div>
                      <p className="text-white mb-2">Fingerprint Enrolled Successfully!</p>
                      <p className="text-gray-400 text-sm">Completing registration...</p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                  {enrollmentStep === 'idle' && (
                    <>
                      <button
                        onClick={() => setRegistrationStep('info')}
                        className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                      >
                        Back
                      </button>
                      <button
                        onClick={startEnrollment}
                        className="flex-1 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
                      >
                        <Fingerprint className="w-5 h-5" />
                        Start Enrollment
                      </button>
                    </>
                  )}

                  {enrollmentStep === 'scanning' && (
                    <button
                      disabled
                      className="flex-1 px-4 py-3 bg-gray-700 text-gray-400 rounded-lg cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <Loader className="w-5 h-5 animate-spin" />
                      Scanning...
                    </button>
                  )}

                  {enrollmentStep === 'success' && (
                    <button
                      onClick={handleCompleteRegistration}
                      className="flex-1 px-4 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="w-5 h-5" />
                      Complete Registration
                    </button>
                  )}
                </div>

                {/* Instructions */}
                <div className="mt-6 p-4 bg-gray-800/30 rounded-lg border border-gray-700">
                  <p className="text-gray-400 text-xs mb-2">📋 Enrollment Instructions:</p>
                  <ul className="text-gray-500 text-xs space-y-1">
                    <li>• Place your selected finger flat on the scanner</li>
                    <li>• Keep your finger steady during scanning</li>
                    <li>• You'll need to scan {totalScansRequired} times for accuracy</li>
                    <li>• Wait for the beep sound between each scan</li>
                  </ul>
                </div>
              </div>
            )}

            {/* Step 3: Complete */}
            {registrationStep === 'complete' && (
              <div className="text-center py-8">
                <div className="w-32 h-32 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-green-500/50">
                  <CheckCircle className="w-16 h-16 text-green-400" />
                </div>
                <h3 className="text-white text-xl mb-2">Registration Complete!</h3>
                <p className="text-gray-400 text-sm mb-4">User successfully registered with biometric authentication</p>
                <div className="bg-gray-800/30 rounded-lg p-4 text-left">
                  <p className="text-gray-400 text-xs mb-2">Registration Summary:</p>
                  <p className="text-white text-sm">Username: {formData.username}</p>
                  <p className="text-white text-sm">Full Name: {formData.firstName} {formData.lastName}</p>
                  <p className="text-white text-sm">Role: {formData.role}</p>
                  <p className="text-green-400 text-sm">✓ Biometric Enrolled</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a2332] border border-gray-700 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-white text-2xl mb-6">Edit User Information</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-base text-gray-400 mb-2">Username</label>
                <input
                  type="text"
                  value={formData.username}
                  disabled
                  autoComplete="off"
                  className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-base text-gray-500 cursor-not-allowed"
                />
                <p className="text-sm text-gray-500 mt-1">Username cannot be changed</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-base text-gray-400 mb-2">First Name *</label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => handleFirstNameChange(e.target.value)}
                    onKeyDown={handleNameKeyDown}
                    autoComplete="off"
                    className={`w-full bg-[#0f1729] border rounded-lg px-4 py-3 text-base text-white focus:outline-none ${
                      validationErrors.firstName 
                        ? 'border-red-500 focus:border-red-500' 
                        : 'border-gray-700 focus:border-green-500'
                    }`}
                  />
                  {validationErrors.firstName && (
                    <p className="text-red-400 text-xs mt-1">⚠️ {validationErrors.firstName}</p>
                  )}
                </div>
                
                <div>
                  <label className="block text-base text-gray-400 mb-2">Last Name *</label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => handleLastNameChange(e.target.value)}
                    onKeyDown={handleNameKeyDown}
                    autoComplete="off"
                    className={`w-full bg-[#0f1729] border rounded-lg px-4 py-3 text-base text-white focus:outline-none ${
                      validationErrors.lastName 
                        ? 'border-red-500 focus:border-red-500' 
                        : 'border-gray-700 focus:border-green-500'
                    }`}
                  />
                  {validationErrors.lastName && (
                    <p className="text-red-400 text-xs mt-1">⚠️ {validationErrors.lastName}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-base text-gray-400 mb-2">Role *</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                >
                  <option value="employee">Employee</option>
                  <option value="supervisor">Supervisor</option>
                  <option value="hr">HR</option>
                  <option value="accounting">Accounting</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div>
                <label className="block text-base text-gray-400 mb-2">Position *</label>
                <select
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                >
                  <option value="">Select Position</option>
                  {positions.map(pos => (
                    <option key={pos} value={pos}>{pos}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-base text-gray-400 mb-2">Email *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  autoComplete="off"
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-base text-gray-400 mb-2">Department *</label>
                <select
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-base text-gray-400 mb-2">Branch *</label>
                <select
                  value={formData.branch}
                  onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                >
                  <option value="">Select Branch</option>
                  {branches.map(branch => (
                    <option key={branch} value={branch}>{branch}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* ✅ ADDITIONAL ACTIONS SECTION */}
            <div className="mt-6 pt-6 border-t border-gray-700">
              <h4 className="text-white text-base mb-4">Additional Actions</h4>
              <div className="grid grid-cols-1 gap-3">
                {/* Fingerprint Re-enrollment Button */}
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    openReEnrollModal(selectedUser);
                  }}
                  className="flex items-center gap-3 p-3 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 rounded-lg transition-colors border border-purple-500/30"
                >
                  <Fingerprint className="w-5 h-5" />
                  <div className="text-left flex-1">
                    <p className="text-base font-medium">Re-enroll Fingerprint</p>
                    <p className="text-xs text-gray-400">Update biometric authentication</p>
                  </div>
                </button>

                {/* Reset Password Button */}
                <button
                  onClick={() => {
                    handleResetPassword(selectedUser);
                    setShowEditModal(false);
                  }}
                  className="flex items-center gap-3 p-3 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 rounded-lg transition-colors border border-yellow-500/30"
                >
                  <Key className="w-5 h-5" />
                  <div className="text-left flex-1">
                    <p className="text-base font-medium">Reset Password</p>
                    <p className="text-xs text-gray-400">Reset user password to default</p>
                  </div>
                </button>

                {/* Toggle Status Button */}
                <button
                  onClick={() => {
                    handleToggleStatus(selectedUser);
                    setShowEditModal(false);
                  }}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-colors border ${
                    selectedUser.status === 'active'
                      ? 'bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border-orange-500/30'
                      : 'bg-green-500/10 hover:bg-green-500/20 text-green-400 border-green-500/30'
                  }`}
                >
                  <Shield className="w-5 h-5" />
                  <div className="text-left flex-1">
                    <p className="text-base font-medium">
                      {selectedUser.status === 'active' ? 'Deactivate User' : 'Activate User'}
                    </p>
                    <p className="text-xs text-gray-400">
                      {selectedUser.status === 'active' ? 'Disable account access' : 'Enable account access'}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={handleEditUser}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-lg transition-colors text-base"
              >
                Update User
              </button>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setSelectedUser(null);
                  resetForm();
                }}
                className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-base"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Re-enroll Biometric Modal */}
      {showReEnrollModal && selectedUser && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a2332] border border-gray-700 rounded-2xl p-6 max-w-lg w-full">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-white text-xl">Re-enroll Fingerprint</h3>
                <p className="text-gray-400 text-sm mt-1">Update biometric for {selectedUser.fullName}</p>
              </div>
              <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center border border-purple-500/30">
                <Fingerprint className="w-6 h-6 text-purple-400" />
              </div>
            </div>

            {/* Device Status */}
            <div className="mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                <div>
                  <p className="text-green-400 text-sm">Biometric Device Connected</p>
                  <p className="text-gray-400 text-xs">ZKTeco F18 - Ready</p>
                </div>
              </div>
            </div>

            {/* Finger Selection */}
            <div className="mb-6">
              <label className="block text-gray-400 text-sm mb-3">Select Finger to Enroll</label>
              <div className="space-y-3">
                {/* Right Hand */}
                <div>
                  <p className="text-gray-500 text-xs mb-2">Right Hand</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setSelectedFinger('right-thumb')}
                      disabled={enrollmentStep === 'scanning'}
                      className={`p-2 text-sm rounded-lg border transition-all ${
                        selectedFinger === 'right-thumb'
                          ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                          : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                      } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Right Thumb
                    </button>
                    <button
                      onClick={() => setSelectedFinger('right-index')}
                      disabled={enrollmentStep === 'scanning'}
                      className={`p-2 text-sm rounded-lg border transition-all ${
                        selectedFinger === 'right-index'
                          ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                          : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                      } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Right Index
                    </button>
                    <button
                      onClick={() => setSelectedFinger('right-middle')}
                      disabled={enrollmentStep === 'scanning'}
                      className={`p-2 text-sm rounded-lg border transition-all ${
                        selectedFinger === 'right-middle'
                          ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                          : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                      } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Right Middle
                    </button>
                    <button
                      onClick={() => setSelectedFinger('right-ring')}
                      disabled={enrollmentStep === 'scanning'}
                      className={`p-2 text-sm rounded-lg border transition-all ${
                        selectedFinger === 'right-ring'
                          ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                          : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                      } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Right Ring
                    </button>
                    <button
                      onClick={() => setSelectedFinger('right-pinky')}
                      disabled={enrollmentStep === 'scanning'}
                      className={`p-2 text-sm rounded-lg border transition-all col-span-2 ${
                        selectedFinger === 'right-pinky'
                          ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                          : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                      } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Right Pinky
                    </button>
                  </div>
                </div>

                {/* Left Hand */}
                <div>
                  <p className="text-gray-500 text-xs mb-2">Left Hand</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setSelectedFinger('left-thumb')}
                      disabled={enrollmentStep === 'scanning'}
                      className={`p-2 text-sm rounded-lg border transition-all ${
                        selectedFinger === 'left-thumb'
                          ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                          : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                      } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Left Thumb
                    </button>
                    <button
                      onClick={() => setSelectedFinger('left-index')}
                      disabled={enrollmentStep === 'scanning'}
                      className={`p-2 text-sm rounded-lg border transition-all ${
                        selectedFinger === 'left-index'
                          ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                          : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                      } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Left Index
                    </button>
                    <button
                      onClick={() => setSelectedFinger('left-middle')}
                      disabled={enrollmentStep === 'scanning'}
                      className={`p-2 text-sm rounded-lg border transition-all ${
                        selectedFinger === 'left-middle'
                          ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                          : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                      } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Left Middle
                    </button>
                    <button
                      onClick={() => setSelectedFinger('left-ring')}
                      disabled={enrollmentStep === 'scanning'}
                      className={`p-2 text-sm rounded-lg border transition-all ${
                        selectedFinger === 'left-ring'
                          ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                          : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                      } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Left Ring
                    </button>
                    <button
                      onClick={() => setSelectedFinger('left-pinky')}
                      disabled={enrollmentStep === 'scanning'}
                      className={`p-2 text-sm rounded-lg border transition-all col-span-2 ${
                        selectedFinger === 'left-pinky'
                          ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                          : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                      } ${enrollmentStep === 'scanning' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Left Pinky
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Enrollment Status */}
            <div className="mb-6">
              {enrollmentStep === 'idle' && (
                <div className="text-center py-8">
                  <div className="w-32 h-32 bg-purple-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-purple-500/30">
                    <Fingerprint className="w-16 h-16 text-purple-400" />
                  </div>
                  <p className="text-white mb-2">Current: {selectedUser.fingerEnrolled}</p>
                  <p className="text-gray-400 text-sm">Ready to re-enroll fingerprint</p>
                </div>
              )}

              {enrollmentStep === 'scanning' && (
                <div className="text-center py-8">
                  <div className="w-32 h-32 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-blue-500/50 animate-pulse">
                    <Fingerprint className="w-16 h-16 text-blue-400 animate-pulse" />
                  </div>
                  <p className="text-white mb-2">Scanning Fingerprint...</p>
                  <p className="text-gray-400 text-sm mb-4">
                    Scan {scansCompleted} of {totalScansRequired} completed
                  </p>
                  <div className="flex gap-2 justify-center">
                    {[...Array(totalScansRequired)].map((_, i) => (
                      <div
                        key={i}
                        className={`w-3 h-3 rounded-full transition-all ${
                          i < scansCompleted ? 'bg-green-400' : 'bg-gray-600'
                        }`}
                      ></div>
                    ))}
                  </div>
                  <p className="text-blue-400 text-sm mt-4 animate-pulse">
                    Please place your finger on the scanner...
                  </p>
                </div>
              )}

              {enrollmentStep === 'success' && (
                <div className="text-center py-8">
                  <div className="w-32 h-32 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-green-500/50">
                    <CheckCircle className="w-16 h-16 text-green-400" />
                  </div>
                  <p className="text-white mb-2">Re-enrollment Successful!</p>
                  <p className="text-gray-400 text-sm">Fingerprint updated successfully</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              {enrollmentStep === 'idle' && (
                <>
                  <button
                    onClick={() => {
                      setShowReEnrollModal(false);
                      setSelectedUser(null);
                    }}
                    className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      setEnrollmentStep('scanning');
                      setScansCompleted(0);
                      const scanInterval = setInterval(() => {
                        setScansCompleted((prev) => {
                          const newCount = prev + 1;
                          if (newCount >= totalScansRequired) {
                            clearInterval(scanInterval);
                            setEnrollmentStep('success');
                            handleReEnrollComplete();
                          }
                          return newCount;
                        });
                      }, 1500);
                    }}
                    className="flex-1 px-4 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <Fingerprint className="w-5 h-5" />
                    Start Re-enrollment
                  </button>
                </>
              )}

              {enrollmentStep === 'scanning' && (
                <button
                  disabled
                  className="flex-1 px-4 py-3 bg-gray-700 text-gray-400 rounded-lg cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <Loader className="w-5 h-5 animate-spin" />
                  Scanning...
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserManagementPage;