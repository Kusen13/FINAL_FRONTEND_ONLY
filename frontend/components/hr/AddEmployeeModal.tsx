import { useState, useEffect } from 'react';
import { 
  X, 
  Check, 
  ChevronRight, 
  Fingerprint, 
  Loader, 
  CheckCircle, 
  XCircle,
  User,
  Briefcase,
  DollarSign,
  FileText,
  CreditCard
} from 'lucide-react';
import { toast } from 'sonner';
import { AddressSelector } from '../common/AddressSelector';
import { 
  addUser,
  getAllUsers,
  usernameExists,
  emailExists
} from '../../utils/userStorage';
import { 
  getAllDepartments, 
  getAllBranches, 
  getAllPositions 
} from '../../utils/organizationStorage';
import { getSystemDate } from '../../utils/systemDateStorage';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger';

interface AddEmployeeModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

function AddEmployeeModal({ onClose, onSuccess }: AddEmployeeModalProps) {
  // ✅ REGISTRATION STEPS
  const [registrationStep, setRegistrationStep] = useState<'info' | 'biometric' | 'complete'>('info');
  const [enrollmentStep, setEnrollmentStep] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
  const [scansCompleted, setScansCompleted] = useState(0);
  const [selectedFinger, setSelectedFinger] = useState<string>('right-index');
  const totalScansRequired = 3;

  // ✅ ACTIVE TAB FOR EMPLOYEE DETAILS
  const [activeTab, setActiveTab] = useState<'personal' | 'employment' | 'payroll' | 'government' | 'leave'>('personal');

  // ✅ ORGANIZATION DATA
  const [departments, setDepartments] = useState<string[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [positions, setPositions] = useState<string[]>([]);
  const [allPositionsData, setAllPositionsData] = useState<any[]>([]);

  // Load organization data on mount
  useEffect(() => {
    const depts = getAllDepartments();
    setDepartments(depts.filter(d => d.status === 'active').map(d => d.name));
    
    const branchesList = getAllBranches();
    setBranches(branchesList.filter(b => b.status === 'active').map(b => b.name));
    
    const positionsList = getAllPositions();
    const activePositions = positionsList.filter(p => p.status === 'active');
    setAllPositionsData(activePositions);
    
    const uniquePositionNames = Array.from(new Set(activePositions.map(p => p.name)));
    setPositions(uniquePositionNames);

    // ✅ AUTO-GENERATE EMPLOYEE ID
    generateEmployeeId();
    
    // ✅ AUTO-SET HIRE DATE to current system date
    const currentDate = getSystemDate();
    const formattedDate = currentDate.toISOString().split('T')[0]; // Format: YYYY-MM-DD
    setFormData(prev => ({ ...prev, hireDate: formattedDate }));
  }, []);

  // ✅ FUNCTION TO GENERATE NEXT EMPLOYEE ID
  const generateEmployeeId = () => {
    const allUsers = getAllUsers();
    
    // Extract all existing Employee IDs in format U001, U002, etc.
    const employeeIds = allUsers
      .map(user => user.employeeId)
      .filter(id => id && typeof id === 'string' && id.startsWith('U'))
      .map(id => {
        const numPart = id.replace('U', '');
        return parseInt(numPart, 10);
      })
      .filter(num => !isNaN(num));

    // Find the highest number
    const maxId = employeeIds.length > 0 ? Math.max(...employeeIds) : 0;
    
    // Generate next ID (U001, U002, ..., U009, U010, etc.)
    const nextId = `U${String(maxId + 1).padStart(3, '0')}`;
    
    setFormData(prev => ({ ...prev, employeeId: nextId }));
  };

  // ✅ GET SUPERVISORS (Department Heads) based on selected department
  // NOTE: Department Head = Supervisor in this system (Flat Structure)
  const getSupervisorsForDepartment = (departmentName: string) => {
    if (!departmentName) return [];
    
    const depts = getAllDepartments();
    const dept = depts.find(d => d.name === departmentName);
    
    const supervisors: any[] = [];
    
    if (dept && dept.headName) {
      // Split comma-separated Department Head names
      const headNames = dept.headName.split(',').map(name => name.trim()).filter(Boolean);
      
      headNames.forEach(headName => {
        supervisors.push({
          id: `dept-head-${headName}`,
          fullName: headName,
          position: 'Department Head',
          employeeId: 'N/A'
        });
      });
    }
    
    return supervisors;
  };

  // ✅ FORM DATA - Combined User Account + Employee Information
  const [formData, setFormData] = useState({
    // ✅ USER ACCOUNT INFO (from User Management)
    username: '',
    password: '',
    role: 'employee' as 'employee' | 'hr' | 'accounting' | 'admin',
    
    // ✅ PERSONAL INFORMATION (from Employee Records)
    employeeId: '',
    firstName: '',
    middleName: '',
    lastName: '',
    suffix: '',
    fullName: '',
    dateOfBirth: '',
    age: '',
    gender: 'Male' as 'Male' | 'Female',
    civilStatus: 'Single' as 'Single' | 'Married' | 'Widowed' | 'Divorced' | 'Separated',
    nationality: 'Filipino',
    placeOfBirth: '',
    bloodType: '',
    email: '',
    phone: '',
    address: '', // This will be the auto-combined complete address
    region: '',
    province: '',
    city: '',
    barangay: '',
    street: '',
    zipCode: '',
    
    // ✅ EMPLOYMENT INFORMATION
    position: '',
    department: '',
    branch: '',
    hireDate: '',
    employmentStatus: 'Probationary' as 'Probationary' | 'Regular' | 'Resigned' | 'Retired',
    employmentType: 'Full-time' as 'Full-time' | 'Part-time' | 'Contractual',
    supervisor: '',
    workSchedule: 'Monday - Friday' as 'Monday - Friday' | 'Monday - Saturday' | 'Shifting',
    
    // ✅ PAYROLL INFORMATION
    basicSalary: '',
    payrollFrequency: 'Semi-monthly' as 'Semi-monthly' | 'Monthly' | 'Weekly',
    bankName: '',
    bankAccountNumber: '',
    paymentMethod: 'Bank Transfer' as 'Bank Transfer' | 'Cash' | 'Check',
    
    // ✅ GOVERNMENT IDs
    sss: '',
    tin: '',
    philhealth: '',
    pagibig: '',
    
    // ✅ LEAVE CREDITS (Auto-set based on Employment Status)
    vacationLeaveCredits: 0,
    sickLeaveCredits: 0,
    emergencyLeaveCredits: 0,
    leaveCreditsStartDate: '',
  });

  // ✅ VALIDATION ERRORS
  const [validationErrors, setValidationErrors] = useState({
    firstName: '',
    lastName: '',
    email: '',
  });

  // ✅ AUTO-CALCULATE AGE from Date of Birth
  useEffect(() => {
    if (formData.dateOfBirth) {
      const dob = new Date(formData.dateOfBirth);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const monthDiff = today.getMonth() - dob.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        age--;
      }
      setFormData(prev => ({ ...prev, age: age.toString() }));
    }
  }, [formData.dateOfBirth]);

  // ✅ AUTO-GENERATE FULL NAME
  useEffect(() => {
    const parts = [
      formData.firstName.trim(),
      formData.middleName.trim(),
      formData.lastName.trim(),
      formData.suffix.trim()
    ].filter(Boolean);
    
    setFormData(prev => ({ ...prev, fullName: parts.join(' ') }));
  }, [formData.firstName, formData.middleName, formData.lastName, formData.suffix]);

  // ✅ AUTO-COMBINE ADDRESS FIELDS INTO COMPLETE ADDRESS
  useEffect(() => {
    const addressParts = [
      formData.street,
      formData.barangay,
      formData.city,
      formData.province,
      formData.region,
      formData.zipCode
    ].filter(part => part.trim());
    
    setFormData(prev => ({ ...prev, address: addressParts.join(', ') }));
  }, [formData.street, formData.barangay, formData.city, formData.province, formData.region, formData.zipCode]);

  // ✅ AUTO-SET LEAVE CREDITS WHEN EMPLOYMENT STATUS CHANGES TO REGULAR
  useEffect(() => {
    if (formData.employmentStatus === 'Regular') {
      // Auto-set leave credits to 5 days each for Regular employees
      // Auto-set leave credits start date to hire date
      setFormData(prev => ({
        ...prev,
        vacationLeaveCredits: 5,
        sickLeaveCredits: 5,
        emergencyLeaveCredits: 5,
        leaveCreditsStartDate: prev.hireDate || getSystemDate()
      }));
    } else {
      // Probationary employees don't get leave credits yet
      setFormData(prev => ({
        ...prev,
        vacationLeaveCredits: 0,
        sickLeaveCredits: 0,
        emergencyLeaveCredits: 0,
        leaveCreditsStartDate: ''
      }));
    }
  }, [formData.employmentStatus, formData.hireDate]);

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
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      return 'Please enter a valid email address';
    }
    return '';
  };

  const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab', 'Home', 'End'];
    const allowedChars = /^[a-zA-Z\s.'-]$/;
    
    if (allowedKeys.includes(e.key) || e.ctrlKey || e.metaKey) {
      return;
    }
    
    if (!allowedChars.test(e.key)) {
      e.preventDefault();
    }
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

  const handleEmailChange = (value: string) => {
    setFormData({ ...formData, email: value });
    const error = validateEmail(value);
    setValidationErrors({ ...validationErrors, email: error });
  };

  // ✅ HANDLE NEXT TO BIOMETRIC ENROLLMENT
  const handleNextToEnrollment = () => {
    // ✅ VALIDATE REQUIRED USER ACCOUNT FIELDS
    const missingFields: string[] = [];
    
    if (!formData.username.trim()) missingFields.push('Username');
    if (!formData.password.trim()) missingFields.push('Password');
    if (!formData.email.trim()) missingFields.push('Email');
    if (!formData.department) missingFields.push('Department');
    if (!formData.position) missingFields.push('Position');
    if (!formData.branch) missingFields.push('Branch');
    
    // ✅ VALIDATE REQUIRED PERSONAL INFO FIELDS
    if (!formData.firstName.trim()) missingFields.push('First Name');
    if (!formData.lastName.trim()) missingFields.push('Last Name');
    
    // ✅ HIRE DATE is now auto-set, no validation needed
    
    // ✅ VALIDATE REQUIRED PAYROLL FIELDS
    if (!formData.basicSalary || parseFloat(formData.basicSalary) <= 0) missingFields.push('Basic Salary (Monthly)');
    
    if (missingFields.length > 0) {
      toast.error('Missing Required Fields', {
        description: `Please complete: ${missingFields.join(', ')}`
      });
      return;
    }

    // Validate name fields
    const firstNameError = validateName(formData.firstName, 'First Name');
    if (firstNameError) {
      setValidationErrors({ ...validationErrors, firstName: firstNameError });
      toast.error('Invalid First Name', { description: firstNameError });
      return;
    }

    const lastNameError = validateName(formData.lastName, 'Last Name');
    if (lastNameError) {
      setValidationErrors({ ...validationErrors, lastName: lastNameError });
      toast.error('Invalid Last Name', { description: lastNameError });
      return;
    }

    // Validate email
    const emailError = validateEmail(formData.email);
    if (emailError) {
      setValidationErrors({ ...validationErrors, email: emailError });
      toast.error('Invalid Email', { description: emailError });
      return;
    }

    // Check if username exists
    if (usernameExists(formData.username)) {
      toast.error('Username Already Exists', {
        description: 'Please choose a different username.'
      });
      return;
    }

    // Check if email exists
    if (emailExists(formData.email)) {
      toast.error('Email Already Exists', {
        description: 'This email is already registered in the system.'
      });
      return;
    }

    // Proceed to biometric enrollment
    setRegistrationStep('biometric');
  };

  // ✅ SIMULATE FINGERPRINT ENROLLMENT
  const startBiometricEnrollment = () => {
    setEnrollmentStep('scanning');
    setScansCompleted(0);

    let currentScan = 0;
    const scanInterval = setInterval(() => {
      currentScan++;
      setScansCompleted(currentScan);

      if (currentScan >= totalScansRequired) {
        clearInterval(scanInterval);
        setEnrollmentStep('success');
        
        setTimeout(() => {
          completeRegistration();
        }, 1500);
      }
    }, 2000);
  };

  // ✅ COMPLETE REGISTRATION - Save to Database
  const completeRegistration = () => {
    try {
      const systemDate = getSystemDate();
      
      // ✅ CALCULATE REGULARIZATION DATE (Hire Date + 6 months) for Probationary employees
      let regularizationDate: string | undefined = undefined;
      if (formData.employmentStatus === 'Probationary' && formData.hireDate) {
        const hireDateObj = new Date(formData.hireDate);
        const regDate = new Date(hireDateObj);
        regDate.setMonth(regDate.getMonth() + 6); // Add 6 months
        regularizationDate = regDate.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      }
      
      // ✅ CREATE NEW USER with all employee information
      const newUser = {
        username: formData.username,
        password: formData.password,
        fullName: formData.fullName,
        role: formData.role,
        email: formData.email,
        department: formData.department,
        branch: formData.branch,
        position: formData.position,
        status: 'active' as const,
        
        // ✅ EMPLOYEE DETAILS
        employeeId: formData.employeeId,
        firstName: formData.firstName,
        middleName: formData.middleName,
        lastName: formData.lastName,
        suffix: formData.suffix,
        dateOfBirth: formData.dateOfBirth,
        age: formData.age ? parseInt(formData.age) : undefined,
        gender: formData.gender,
        civilStatus: formData.civilStatus,
        nationality: formData.nationality,
        placeOfBirth: formData.placeOfBirth,
        bloodType: formData.bloodType,
        phone: formData.phone,
        currentAddress: formData.address,
        currentAddressRegion: formData.region,
        currentAddressProvince: formData.province,
        currentAddressCity: formData.city,
        currentAddressBarangay: formData.barangay,
        currentAddressStreet: formData.street,
        currentAddressZipCode: formData.zipCode,
        
        // ✅ EMPLOYMENT INFO
        hireDate: formData.hireDate,
        employmentStatus: formData.employmentStatus,
        employmentType: formData.employmentType,
        supervisor: formData.supervisor,
        workSchedule: formData.workSchedule,
        regularizationDate: regularizationDate, // Auto-calculated for Probationary
        
        // ✅ PAYROLL INFO
        basicSalary: formData.basicSalary, // Monthly salary stored as string
        payrollFrequency: formData.payrollFrequency,
        bankName: formData.bankName,
        bankAccountNumber: formData.bankAccountNumber,
        paymentMethod: formData.paymentMethod,
        
        // ✅ GOVERNMENT IDs
        sss: formData.sss,
        tin: formData.tin,
        philhealth: formData.philhealth,
        pagibig: formData.pagibig,
        
        // ✅ LEAVE CREDITS
        vacationLeaveCredits: formData.vacationLeaveCredits,
        sickLeaveCredits: formData.sickLeaveCredits,
        emergencyLeaveCredits: formData.emergencyLeaveCredits,
        leaveCreditsStartDate: formData.leaveCreditsStartDate,
        
        // ✅ BIOMETRIC DATA
        fingerprintEnrolled: true,
        enrolledFinger: selectedFinger,
        enrollmentDate: systemDate,
        
        // ✅ SYSTEM TIMESTAMPS
        createdDate: systemDate,
        lastLogin: 'Never',
      };

      addUser(newUser);

      // ✅ LOG TO AUDIT
      addAuditLog({
        module: AUDIT_MODULES.EMPLOYEE_MANAGEMENT,
        action: AUDIT_ACTIONS.CREATE,
        description: `New employee created: ${formData.fullName} (${formData.employeeId})`,
        performedBy: 'HR Department',
        entityType: 'Employee',
        entityId: formData.employeeId,
        changes: {
          username: formData.username,
          fullName: formData.fullName,
          role: formData.role,
          department: formData.department,
          position: formData.position,
          employmentStatus: formData.employmentStatus,
        },
      });

      setRegistrationStep('complete');
      
      toast.success('Employee Registration Complete!', {
        description: `${formData.fullName} has been successfully added to the system.`
      });

      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Registration error:', error);
      setEnrollmentStep('error');
      toast.error('Registration Failed', {
        description: 'An error occurred while registering the employee.'
      });
    }
  };

  // ✅ RESET FORM
  const resetForm = () => {
    setFormData({
      username: '',
      password: '',
      role: 'employee',
      employeeId: '',
      firstName: '',
      middleName: '',
      lastName: '',
      suffix: '',
      fullName: '',
      dateOfBirth: '',
      age: '',
      gender: 'Male',
      civilStatus: 'Single',
      nationality: 'Filipino',
      placeOfBirth: '',
      bloodType: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      province: '',
      zipCode: '',
      position: '',
      department: '',
      branch: '',
      hireDate: '',
      employmentStatus: 'Probationary',
      employmentType: 'Full-time',
      supervisor: '',
      workSchedule: 'Monday - Friday',
      basicSalary: '',
      payrollFrequency: 'Semi-monthly',
      bankName: '',
      bankAccountNumber: '',
      paymentMethod: 'Bank Transfer',
      sss: '',
      tin: '',
      philhealth: '',
      pagibig: '',
      vacationLeaveBalance: 0,
      sickLeaveBalance: 0,
      emergencyLeaveBalance: 0,
      leaveCreditsStartDate: '',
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
    setActiveTab('personal');
    
    // ✅ REGENERATE EMPLOYEE ID after reset
    setTimeout(() => generateEmployeeId(), 0);
  };

  // Get filtered positions based on selected department
  const filteredPositions = formData.department
    ? allPositionsData
        .filter(p => p.department === formData.department)
        .map(p => p.name)
    : positions;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-start justify-center z-50 p-4 pt-8 pb-8 overflow-y-auto">
      <div className="bg-[#1a2332] border border-gray-700 rounded-2xl p-6 max-w-5xl w-full max-h-[calc(100vh-4rem)] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-white text-2xl">Add New Employee</h3>
            <p className="text-gray-400 text-sm mt-1">
              Complete employee registration with account creation and biometric enrollment
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-400" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 mb-8">
          <div className={`flex items-center gap-2 flex-1 ${
            registrationStep === 'info' 
              ? 'text-blue-400' 
              : registrationStep === 'biometric' || registrationStep === 'complete' 
              ? 'text-green-400' 
              : 'text-gray-500'
          }`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
              registrationStep === 'info' 
                ? 'border-blue-400 bg-blue-500/20' 
                : registrationStep === 'biometric' || registrationStep === 'complete' 
                ? 'border-green-400 bg-green-500/20' 
                : 'border-gray-600'
            }`}>
              {registrationStep === 'biometric' || registrationStep === 'complete' 
                ? <Check className="w-5 h-5" /> 
                : '1'}
            </div>
            <span className="text-base font-medium">Employee Information</span>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-600" />
          <div className={`flex items-center gap-2 flex-1 ${
            registrationStep === 'biometric' 
              ? 'text-blue-400' 
              : registrationStep === 'complete' 
              ? 'text-green-400' 
              : 'text-gray-500'
          }`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
              registrationStep === 'biometric' 
                ? 'border-blue-400 bg-blue-500/20' 
                : registrationStep === 'complete' 
                ? 'border-green-400 bg-green-500/20' 
                : 'border-gray-600'
            }`}>
              {registrationStep === 'complete' 
                ? <Check className="w-5 h-5" /> 
                : '2'}
            </div>
            <span className="text-base font-medium">Biometric Enrollment</span>
          </div>
        </div>

        {/* STEP 1: Employee Information */}
        {registrationStep === 'info' && (
          <div className="space-y-6">
            {/* ⭐ REQUIRED INFORMATION - ALL IN ONE SECTION */}
            <div className="bg-[#0f1729] border-2 border-orange-500/50 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                <h4 className="text-white text-lg font-semibold flex items-center gap-2">
                  <User className="w-5 h-5 text-orange-400" />
                  Required Information for Registration
                </h4>
              </div>
              <p className="text-gray-400 text-sm mb-6 bg-orange-500/10 border border-orange-500/20 rounded-lg px-4 py-3">
                ⚠️ Complete all fields below before proceeding to biometric enrollment
              </p>
              
              <div className="space-y-6">
                {/* User Account Credentials */}
                <div>
                  <h5 className="text-blue-400 text-sm font-medium mb-3 flex items-center gap-2">
                    <div className="w-1 h-4 bg-blue-400 rounded"></div>
                    Account Credentials
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Username *</label>
                      <input
                        type="text"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        maxLength={30}
                        autoComplete="off"
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-orange-500 focus:outline-none"
                        placeholder="e.g., emp002"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Default Password *</label>
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        maxLength={50}
                        autoComplete="new-password"
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-orange-500 focus:outline-none"
                        placeholder="Enter password"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Email *</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleEmailChange(e.target.value)}
                        maxLength={100}
                        autoComplete="off"
                        className={`w-full bg-[#1a2332] border rounded-lg px-4 py-3 text-base text-white focus:outline-none ${
                          validationErrors.email 
                            ? 'border-red-500 focus:border-red-500' 
                            : 'border-gray-700 focus:border-orange-500'
                        }`}
                        placeholder="user@fastservices.com"
                      />
                      {validationErrors.email && (
                        <p className="text-red-400 text-sm mt-1">⚠️ {validationErrors.email}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Role *</label>
                      <select
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-orange-500 focus:outline-none"
                      >
                        <option value="employee">Employee</option>
                        <option value="hr">HR</option>
                        <option value="accounting">Accounting</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Organization Assignment */}
                <div>
                  <h5 className="text-green-400 text-sm font-medium mb-3 flex items-center gap-2">
                    <div className="w-1 h-4 bg-green-400 rounded"></div>
                    Organization Assignment
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Department *</label>
                      <select
                        value={formData.department}
                        onChange={(e) => setFormData({ ...formData, department: e.target.value, position: '', supervisor: '' })}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-orange-500 focus:outline-none"
                      >
                        <option value="">Select Department</option>
                        {departments.map(dept => (
                          <option key={dept} value={dept}>{dept}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Position *</label>
                      <select
                        value={formData.position}
                        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-orange-500 focus:outline-none"
                        disabled={!formData.department}
                      >
                        <option value="">Select Position</option>
                        {filteredPositions.map(position => (
                          <option key={position} value={position}>{position}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Branch *</label>
                      <select
                        value={formData.branch}
                        onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-orange-500 focus:outline-none"
                      >
                        <option value="">Select Branch</option>
                        {branches.map(branch => (
                          <option key={branch} value={branch}>{branch}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Personal Details */}
                <div>
                  <h5 className="text-purple-400 text-sm font-medium mb-3 flex items-center gap-2">
                    <div className="w-1 h-4 bg-purple-400 rounded"></div>
                    Personal Details
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-base text-gray-400 mb-2">First Name *</label>
                      <input
                        type="text"
                        value={formData.firstName}
                        onChange={(e) => handleFirstNameChange(e.target.value)}
                        onKeyDown={handleNameKeyDown}
                        maxLength={50}
                        className={`w-full bg-[#1a2332] border rounded-lg px-4 py-3 text-base text-white focus:outline-none ${
                          validationErrors.firstName 
                            ? 'border-red-500 focus:border-red-500' 
                            : 'border-gray-700 focus:border-orange-500'
                        }`}
                        placeholder="e.g., Angelo"
                      />
                      {validationErrors.firstName && (
                        <p className="text-red-400 text-sm mt-1">⚠️ {validationErrors.firstName}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Last Name *</label>
                      <input
                        type="text"
                        value={formData.lastName}
                        onChange={(e) => handleLastNameChange(e.target.value)}
                        onKeyDown={handleNameKeyDown}
                        maxLength={50}
                        className={`w-full bg-[#1a2332] border rounded-lg px-4 py-3 text-base text-white focus:outline-none ${
                          validationErrors.lastName 
                            ? 'border-red-500 focus:border-red-500' 
                            : 'border-gray-700 focus:border-orange-500'
                        }`}
                        placeholder="e.g., Santos"
                      />
                      {validationErrors.lastName && (
                        <p className="text-red-400 text-sm mt-1">⚠️ {validationErrors.lastName}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Payroll Information */}
                <div>
                  <h5 className="text-yellow-400 text-sm font-medium mb-3 flex items-center gap-2">
                    <div className="w-1 h-4 bg-yellow-400 rounded"></div>
                    Payroll Information
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Basic Salary (Monthly) *</label>
                      <input
                        type="number"
                        value={formData.basicSalary}
                        onChange={(e) => setFormData({ ...formData, basicSalary: e.target.value })}
                        min="0"
                        step="0.01"
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-orange-500 focus:outline-none"
                        placeholder="e.g., 25000.00"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Employee Details Tabs */}
            <div className="bg-[#0f1729] border border-gray-700 rounded-xl overflow-hidden">
              {/* Tab Navigation */}
              <div className="flex border-b border-gray-700 overflow-x-auto">
                <button
                  onClick={() => setActiveTab('personal')}
                  className={`flex items-center gap-2 px-6 py-4 text-base transition-colors whitespace-nowrap ${
                    activeTab === 'personal'
                      ? 'bg-blue-500/20 text-blue-400 border-b-2 border-blue-400'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800/30'
                  }`}
                >
                  <User className="w-5 h-5" />
                  Personal Info
                </button>
                <button
                  onClick={() => setActiveTab('employment')}
                  className={`flex items-center gap-2 px-6 py-4 text-base transition-colors whitespace-nowrap ${
                    activeTab === 'employment'
                      ? 'bg-blue-500/20 text-blue-400 border-b-2 border-blue-400'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800/30'
                  }`}
                >
                  <Briefcase className="w-5 h-5" />
                  Employment
                </button>
                <button
                  onClick={() => setActiveTab('payroll')}
                  className={`flex items-center gap-2 px-6 py-4 text-base transition-colors whitespace-nowrap ${
                    activeTab === 'payroll'
                      ? 'bg-blue-500/20 text-blue-400 border-b-2 border-blue-400'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800/30'
                  }`}
                >
                  <DollarSign className="w-5 h-5" />
                  Payroll
                </button>
                <button
                  onClick={() => setActiveTab('government')}
                  className={`flex items-center gap-2 px-6 py-4 text-base transition-colors whitespace-nowrap ${
                    activeTab === 'government'
                      ? 'bg-blue-500/20 text-blue-400 border-b-2 border-blue-400'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800/30'
                  }`}
                >
                  <FileText className="w-5 h-5" />
                  Government IDs
                </button>
                <button
                  onClick={() => setActiveTab('leave')}
                  className={`flex items-center gap-2 px-6 py-4 text-base transition-colors whitespace-nowrap ${
                    activeTab === 'leave'
                      ? 'bg-blue-500/20 text-blue-400 border-b-2 border-blue-400'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800/30'
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                  Leave Credits
                </button>
              </div>

              {/* Tab Content */}
              <div className="p-6">
                {/* PERSONAL INFO TAB */}
                {activeTab === 'personal' && (
                  <div className="space-y-6">
                    {/* Note about required fields */}
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg px-4 py-3">
                      <p className="text-blue-400 text-sm">
                        ℹ️ Required fields (Name, Basic Salary) are in the <span className="font-semibold">Required Information</span> section above
                      </p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Employee ID (Auto)</label>
                      <input
                        type="text"
                        value={formData.employeeId}
                        disabled
                        className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-base text-gray-400 cursor-not-allowed"
                        placeholder="Auto-generated"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Middle Name</label>
                      <input
                        type="text"
                        value={formData.middleName}
                        onChange={(e) => setFormData({ ...formData, middleName: e.target.value })}
                        onKeyDown={handleNameKeyDown}
                        maxLength={50}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        placeholder="e.g., Santos"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Suffix</label>
                      <input
                        type="text"
                        value={formData.suffix}
                        onChange={(e) => setFormData({ ...formData, suffix: e.target.value })}
                        maxLength={10}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        placeholder="Jr., Sr., III"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Full Name (Auto)</label>
                      <input
                        type="text"
                        value={formData.fullName}
                        disabled
                        className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-base text-gray-400 cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Date of Birth</label>
                      <input
                        type="date"
                        value={formData.dateOfBirth}
                        onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Age (Auto)</label>
                      <input
                        type="text"
                        value={formData.age}
                        disabled
                        className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-base text-gray-400 cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Gender</label>
                      <select
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Civil Status</label>
                      <select
                        value={formData.civilStatus}
                        onChange={(e) => setFormData({ ...formData, civilStatus: e.target.value as any })}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                      >
                        <option value="Single">Single</option>
                        <option value="Married">Married</option>
                        <option value="Widowed">Widowed</option>
                        <option value="Divorced">Divorced</option>
                        <option value="Separated">Separated</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Nationality</label>
                      <input
                        type="text"
                        value={formData.nationality}
                        onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                        maxLength={50}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Place of Birth</label>
                      <input
                        type="text"
                        value={formData.placeOfBirth}
                        onChange={(e) => setFormData({ ...formData, placeOfBirth: e.target.value })}
                        maxLength={100}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Blood Type</label>
                      <input
                        type="text"
                        value={formData.bloodType}
                        onChange={(e) => setFormData({ ...formData, bloodType: e.target.value })}
                        maxLength={5}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        placeholder="e.g., O+"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Phone</label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => {
                          // Only allow numbers, max 11 digits (Philippine standard)
                          const value = e.target.value.replace(/\D/g, '');
                          if (value.length <= 11) {
                            setFormData({ ...formData, phone: value });
                          }
                        }}
                        maxLength={11}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        placeholder="09XXXXXXXXX"
                      />
                      {formData.phone && formData.phone.length < 11 && (
                        <p className="text-yellow-400 text-xs mt-1">Philippine mobile numbers have 11 digits</p>
                      )}
                    </div>
                    {/* Philippine Address Selector */}
                    <div className="md:col-span-2">
                      <AddressSelector
                        initialRegion={formData.region}
                        initialProvince={formData.province}
                        initialCity={formData.city}
                        initialBarangay={formData.barangay}
                        initialZipCode={formData.zipCode}
                        onAddressChange={(address) => {
                          setFormData({
                            ...formData,
                            region: address.region,
                            province: address.province,
                            city: address.city,
                            barangay: address.barangay,
                            zipCode: address.zipCode,
                          });
                        }}
                        iconColor="text-green-400"
                      />
                    </div>
                    
                    {/* Street Address - Manual Input */}
                    <div className="md:col-span-2">
                      <label className="block text-base text-gray-400 mb-2">Street Address / House No. / Building Name</label>
                      <input
                        type="text"
                        value={formData.street}
                        onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                        maxLength={200}
                        placeholder="e.g., 123 Main Street, Unit 4B, Acacia Building"
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none placeholder:text-gray-600"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-base text-gray-400 mb-2">Complete Address</label>
                      <textarea
                        value={formData.address}
                        readOnly
                        rows={2}
                        className="w-full bg-[#0a0f1a] border border-gray-700 rounded-lg px-4 py-3 text-base text-gray-400 cursor-not-allowed resize-none"
                        placeholder="Auto-generated from fields above..."
                      />
                    </div>
                  </div>
                  </div>
                )}

                {/* EMPLOYMENT TAB */}
                {activeTab === 'employment' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Hire Date *</label>
                      <input
                        type="date"
                        value={formData.hireDate}
                        readOnly
                        disabled
                        className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-base text-gray-400 cursor-not-allowed"
                        title="Hire date is automatically set to the current system date"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Employment Status</label>
                      <select
                        value={formData.employmentStatus}
                        onChange={(e) => setFormData({ ...formData, employmentStatus: e.target.value as any })}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                      >
                        <option value="Probationary">Probationary</option>
                        <option value="Regular">Regular</option>
                      </select>
                    </div>
                    
                    {/* ✅ SUPERVISOR DROPDOWN - Based on selected department */}
                    <div className="md:col-span-2">
                      <label className="block text-base text-gray-400 mb-2">Supervisor</label>
                      <select
                        value={formData.supervisor}
                        onChange={(e) => setFormData({ ...formData, supervisor: e.target.value })}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        disabled={!formData.department}
                      >
                        <option value="">
                          {formData.department ? 'Select Supervisor' : 'Select Department first'}
                        </option>
                        {formData.department && getSupervisorsForDepartment(formData.department).map(user => (
                          <option key={user.id} value={user.fullName}>
                            {user.fullName} - {user.position || 'No Position'} ({user.employeeId})
                          </option>
                        ))}
                      </select>
                      {formData.department && getSupervisorsForDepartment(formData.department).length === 0 && (
                        <p className="text-sm text-yellow-500 mt-1">
                          No supervisors available in this department yet
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* PAYROLL TAB */}
                {activeTab === 'payroll' && (
                  <div className="space-y-6">
                    {/* Note about required fields */}
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg px-4 py-3">
                      <p className="text-blue-400 text-sm">
                        ℹ️ Basic Salary (required) is in the <span className="font-semibold">Required Information</span> section above
                      </p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-base text-gray-400 mb-2">Payroll Frequency</label>
                        <select
                          value={formData.payrollFrequency}
                          onChange={(e) => setFormData({ ...formData, payrollFrequency: e.target.value as any })}
                          className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        >
                          <option value="Semi-monthly">Semi-monthly</option>
                          <option value="Monthly">Monthly</option>
                          <option value="Weekly">Weekly</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-base text-gray-400 mb-2">Bank Name</label>
                        <input
                          type="text"
                          value={formData.bankName}
                          onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                          maxLength={100}
                          className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-base text-gray-400 mb-2">Bank Account Number</label>
                        <input
                          type="text"
                          value={formData.bankAccountNumber}
                          onChange={(e) => {
                            // Only allow numbers, max 20 digits
                            const value = e.target.value.replace(/\D/g, '');
                            if (value.length <= 20) {
                              setFormData({ ...formData, bankAccountNumber: value });
                            }
                          }}
                          maxLength={20}
                          className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-base text-gray-400 mb-2">Payment Method</label>
                        <select
                          value={formData.paymentMethod}
                          onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value as any })}
                          className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        >
                          <option value="Bank Transfer">Bank Transfer</option>
                          <option value="Cash">Cash</option>
                          <option value="Check">Check</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* GOVERNMENT IDs TAB */}
                {activeTab === 'government' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-base text-gray-400 mb-2">SSS Number</label>
                      <input
                        type="text"
                        value={formData.sss}
                        onChange={(e) => setFormData({ ...formData, sss: e.target.value })}
                        maxLength={12}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        placeholder="XX-XXXXXXX-X"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">TIN Number</label>
                      <input
                        type="text"
                        value={formData.tin}
                        onChange={(e) => setFormData({ ...formData, tin: e.target.value })}
                        maxLength={15}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        placeholder="XXX-XXX-XXX-XXX"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">PhilHealth Number</label>
                      <input
                        type="text"
                        value={formData.philhealth}
                        onChange={(e) => setFormData({ ...formData, philhealth: e.target.value })}
                        maxLength={14}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        placeholder="XX-XXXXXXXXX-X"
                      />
                    </div>
                    <div>
                      <label className="block text-base text-gray-400 mb-2">Pag-IBIG Number</label>
                      <input
                        type="text"
                        value={formData.pagibig}
                        onChange={(e) => setFormData({ ...formData, pagibig: e.target.value })}
                        maxLength={14}
                        className="w-full bg-[#1a2332] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-green-500 focus:outline-none"
                        placeholder="XXXX-XXXX-XXXX"
                      />
                    </div>
                  </div>
                )}

                {/* LEAVE CREDITS TAB */}
                {activeTab === 'leave' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-base text-gray-400 mb-2">
                          Vacation Leave (Days)
                          <span className="text-xs text-purple-400 ml-2">(Auto-set)</span>
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.vacationLeaveCredits}
                          disabled
                          className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-base text-gray-400 cursor-not-allowed"
                        />
                      </div>
                      <div>
                        <label className="block text-base text-gray-400 mb-2">
                          Sick Leave (Days)
                          <span className="text-xs text-purple-400 ml-2">(Auto-set)</span>
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.sickLeaveCredits}
                          disabled
                          className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-base text-gray-400 cursor-not-allowed"
                        />
                      </div>
                      <div>
                        <label className="block text-base text-gray-400 mb-2">
                          Emergency Leave (Days)
                          <span className="text-xs text-purple-400 ml-2">(Auto-set)</span>
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.emergencyLeaveCredits}
                          disabled
                          className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-base text-gray-400 cursor-not-allowed"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-base text-gray-400 mb-2">
                        Leave Credits Start Date
                        <span className="text-xs text-purple-400 ml-2">(Auto-set on Regularization)</span>
                      </label>
                      <input
                        type="date"
                        value={formData.leaveCreditsStartDate}
                        disabled
                        className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-base text-gray-400 cursor-not-allowed"
                      />
                    </div>
                    
                    <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                      <h5 className="text-purple-400 text-sm mb-2">Leave Credits Information</h5>
                      <div className="text-gray-300 text-xs space-y-1">
                        <p>• <strong>Regular Employees:</strong> Automatically receive 5 days each (Vacation, Sick, Emergency) = 15 days total</p>
                        <p>• <strong>Probationary Employees:</strong> No leave credits until regularization</p>
                        <p>• <strong>Start Date:</strong> Automatically set to hire date for Regular employees</p>
                        <p>• <strong>Auto-Set:</strong> Leave credits are automatically calculated based on Employment Status</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-lg transition-colors text-base font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleNextToEnrollment}
                className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white py-3 rounded-lg transition-all duration-300 text-base font-medium flex items-center justify-center gap-2"
              >
                Next: Enroll Biometric
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Biometric Enrollment */}
        {registrationStep === 'biometric' && (
          <div className="space-y-6">
            {/* Finger Selection */}
            {enrollmentStep === 'idle' && (
              <>
                <div className="text-center mb-6">
                  <div className="w-20 h-20 mx-auto bg-blue-500/20 rounded-full flex items-center justify-center mb-4">
                    <Fingerprint className="w-10 h-10 text-blue-400" />
                  </div>
                  <h4 className="text-white text-xl mb-2">Select Finger for Enrollment</h4>
                  <p className="text-gray-400">Choose which finger to use for biometric authentication</p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    { id: 'left-thumb', label: 'Left Thumb' },
                    { id: 'left-index', label: 'Left Index' },
                    { id: 'left-middle', label: 'Left Middle' },
                    { id: 'left-ring', label: 'Left Ring' },
                    { id: 'left-pinky', label: 'Left Pinky' },
                    { id: 'right-thumb', label: 'Right Thumb' },
                    { id: 'right-index', label: 'Right Index' },
                    { id: 'right-middle', label: 'Right Middle' },
                    { id: 'right-ring', label: 'Right Ring' },
                    { id: 'right-pinky', label: 'Right Pinky' },
                  ].map((finger) => (
                    <button
                      key={finger.id}
                      onClick={() => setSelectedFinger(finger.id)}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        selectedFinger === finger.id
                          ? 'border-blue-500 bg-blue-500/20 text-white'
                          : 'border-gray-700 bg-[#0f1729] text-gray-400 hover:border-gray-600'
                      }`}
                    >
                      <Fingerprint className="w-6 h-6 mx-auto mb-2" />
                      <p className="text-sm">{finger.label}</p>
                    </button>
                  ))}
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => setRegistrationStep('info')}
                    className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-lg transition-colors text-base font-medium"
                  >
                    Back
                  </button>
                  <button
                    onClick={startBiometricEnrollment}
                    className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white py-3 rounded-lg transition-all duration-300 text-base font-medium flex items-center justify-center gap-2"
                  >
                    <Fingerprint className="w-5 h-5" />
                    Start Enrollment
                  </button>
                </div>
              </>
            )}

            {/* Scanning in Progress */}
            {enrollmentStep === 'scanning' && (
              <div className="text-center py-8">
                <div className="w-32 h-32 mx-auto bg-blue-500/20 rounded-full flex items-center justify-center mb-6 animate-pulse">
                  <Fingerprint className="w-16 h-16 text-blue-400" />
                </div>
                <h4 className="text-white text-xl mb-2">Scanning Fingerprint...</h4>
                <p className="text-gray-400 mb-6">Please place your finger on the scanner</p>
                
                <div className="max-w-md mx-auto">
                  <div className="flex justify-between mb-2">
                    <span className="text-sm text-gray-400">Progress</span>
                    <span className="text-sm text-blue-400">
                      {scansCompleted} / {totalScansRequired} scans
                    </span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-green-500 h-full transition-all duration-500 rounded-full"
                      style={{ width: `${(scansCompleted / totalScansRequired) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Enrollment Success */}
            {enrollmentStep === 'success' && (
              <div className="text-center py-8">
                <div className="w-32 h-32 mx-auto bg-green-500/20 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle className="w-16 h-16 text-green-400" />
                </div>
                <h4 className="text-white text-xl mb-2">Enrollment Successful!</h4>
                <p className="text-gray-400">Biometric data has been captured successfully</p>
              </div>
            )}

            {/* Enrollment Error */}
            {enrollmentStep === 'error' && (
              <div className="text-center py-8">
                <div className="w-32 h-32 mx-auto bg-red-500/20 rounded-full flex items-center justify-center mb-6">
                  <XCircle className="w-16 h-16 text-red-400" />
                </div>
                <h4 className="text-white text-xl mb-2">Enrollment Failed</h4>
                <p className="text-gray-400 mb-6">Please try again or select a different finger</p>
                
                <div className="flex gap-3 max-w-md mx-auto">
                  <button
                    onClick={() => {
                      setEnrollmentStep('idle');
                      setScansCompleted(0);
                    }}
                    className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-lg transition-colors text-base font-medium"
                  >
                    Try Again
                  </button>
                  <button
                    onClick={() => setRegistrationStep('info')}
                    className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-lg transition-colors text-base font-medium"
                  >
                    Back to Info
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Complete */}
        {registrationStep === 'complete' && (
          <div className="text-center py-8">
            <div className="w-32 h-32 mx-auto bg-green-500/20 rounded-full flex items-center justify-center mb-6">
              <CheckCircle className="w-16 h-16 text-green-400" />
            </div>
            <h4 className="text-white text-2xl mb-2">Registration Complete!</h4>
            <p className="text-gray-400 mb-2">
              <strong className="text-white">{formData.fullName}</strong> has been successfully registered.
            </p>
            <p className="text-gray-400 text-sm">
              Employee ID: <span className="text-blue-400">{formData.employeeId}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default AddEmployeeModal;
