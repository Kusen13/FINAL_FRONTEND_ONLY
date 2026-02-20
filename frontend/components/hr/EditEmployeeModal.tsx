import { useState, useEffect } from 'react';
import { X, Save, User, Phone, Mail, MapPin, Calendar, UserCircle, Heart, Shield, CreditCard, Home, Briefcase, Building, DollarSign, Clock, FileText, Award, Camera, Users, Fingerprint, Key, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { updateUser } from '../../utils/userStorage';
import { getAllDepartments, getAllPositions, getAllBranches } from '../../utils/organizationStorage';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger';
import { setSalaryConfig } from '../../utils/payrollStorage';
import { getSystemSettings } from '../../utils/systemSettingsStorage';
import { AddressSelector } from '../common/AddressSelector';
import BiometricScanModal from './BiometricScanModal';
import PasswordResetModal from './PasswordResetModal';

interface EditEmployeeModalProps {
  employee: any;
  onClose: () => void;
  onSave: (updatedEmployee: any) => void;
}

function EditEmployeeModal({ employee, onClose, onSave }: EditEmployeeModalProps) {
  const [activeTab, setActiveTab] = useState<'account' | 'personal' | 'employment' | 'payroll' | 'government' | 'leave'>('account');
  
  // ✅ MODAL STATES
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  
  // ✅ DYNAMICALLY LOAD FROM ADMIN CONFIG
  const [availablePositions, setAvailablePositions] = useState<string[]>([]);
  const [availableDepartments, setAvailableDepartments] = useState<string[]>([]);
  const [availableBranches, setAvailableBranches] = useState<string[]>([]);

  // Load positions, departments, branches from Admin configuration
  useEffect(() => {
    const positions = getAllPositions()
      .filter(p => p.status === 'active')
      .map(p => p.name);
    const uniquePositions = [...new Set(positions)]; // Remove duplicates
    setAvailablePositions(uniquePositions.length > 0 ? uniquePositions : ['Staff']); // Fallback

    const departments = getAllDepartments()
      .filter(d => d.status === 'active')
      .map(d => d.name);
    setAvailableDepartments(departments.length > 0 ? departments : ['IT']); // Fallback

    const branches = getAllBranches()
      .filter(b => b.status === 'active')
      .map(b => b.name);
    setAvailableBranches(branches.length > 0 ? branches : ['Meycauayan Main']); // Fallback
  }, []);
  
  const [formData, setFormData] = useState({
    // ========== PERSONAL INFORMATION ==========
    employeeId: employee.id || '',
    fullName: employee.fullName || employee.name || '',
    firstName: employee.firstName || '',
    middleName: employee.middleName || '',
    lastName: employee.lastName || '',
    suffix: employee.suffix || '',
    email: employee.personalEmail || employee.email || '',
    phone: employee.phone || '',
    birthDate: employee.birthDate || '',
    age: employee.age || '',
    gender: employee.gender || 'Male',
    civilStatus: employee.civilStatus || 'Single',
    nationality: employee.nationality || 'Filipino',
    placeOfBirth: employee.placeOfBirth || '',
    bloodType: employee.bloodType || '',
    
    // Current Address
    currentAddress: employee.currentAddress || '', // Auto-combined complete address
    currentAddressRegion: employee.currentAddressRegion || '',
    currentAddressProvince: employee.currentAddressProvince || '',
    currentAddressCity: employee.currentAddressCity || '',
    currentAddressBarangay: employee.currentAddressBarangay || '',
    currentAddressStreet: employee.currentAddressStreet || '',
    currentAddressZipCode: employee.currentAddressZipCode || '',
    
    // Permanent Address
    permanentAddress: employee.permanentAddress || '', // Auto-combined complete address
    permanentAddressRegion: employee.permanentAddressRegion || '',
    permanentAddressProvince: employee.permanentAddressProvince || '',
    permanentAddressCity: employee.permanentAddressCity || '',
    permanentAddressBarangay: employee.permanentAddressBarangay || '',
    permanentAddressStreet: employee.permanentAddressStreet || '',
    permanentAddressZipCode: employee.permanentAddressZipCode || '',
    
    // Emergency Contact
    emergencyContactName: employee.emergencyContactName || '',
    emergencyContactRelationship: employee.emergencyContactRelationship || '',
    emergencyContactPhone: employee.emergencyContactPhone || '',
    emergencyContactAddress: employee.emergencyContactAddress || '',
    
    // ========== EMPLOYMENT INFORMATION ==========
    position: employee.jobTitle || employee.position || '',
    department: employee.department || '',
    branch: employee.branch || 'Meycauayan Main',
    employmentStatus: employee.employmentStatus || 'Regular',
    employeeType: employee.employeeType || 'Rank and File',
    hireDate: employee.hireDate || '',
    regularizationDate: employee.regularizationDate || '',
    supervisor: employee.supervisor || '',
    workSchedule: employee.workSchedule || 'Monday-Friday 8AM-5PM',
    shiftAssignment: employee.shiftAssignment || 'Day Shift',
    
    // ========== PAYROLL & COMPENSATION ==========
    basicSalary: employee.basicSalary || '',
    paymentMethod: employee.paymentMethod || 'Bank Transfer',
    bankName: employee.bankName || '',
    bankAccount: employee.bankAccount || '',
    
    // ========== GOVERNMENT IDs & TAX ==========
    tin: employee.tin || '',
    sss: employee.sss || '',
    pagibig: employee.pagibig || '',
    philhealth: employee.philhealth || '',
    taxStatus: employee.taxStatus || 'S',
    
    // ========== LEAVE MANAGEMENT ==========
    vacationLeaveCredits: employee.vacationLeaveCredits || 5,
    sickLeaveCredits: employee.sickLeaveCredits || 5,
    emergencyLeaveCredits: employee.emergencyLeaveCredits || 5,
    leaveCreditsStartDate: employee.leaveCreditsStartDate || employee.hireDate || '',
    
    // Solo Parent
    soloParent: employee.soloParent || false,
  });

  // ✅ UPDATE FORM DATA WHEN EMPLOYEE PROP CHANGES (e.g., after employment status update)
  useEffect(() => {
    setFormData({
      // ========== PERSONAL INFORMATION ==========
      employeeId: employee.id || '',
      fullName: employee.fullName || employee.name || '',
      firstName: employee.firstName || '',
      middleName: employee.middleName || '',
      lastName: employee.lastName || '',
      suffix: employee.suffix || '',
      email: employee.personalEmail || employee.email || '',
      phone: employee.phone || '',
      birthDate: employee.birthDate || '',
      age: employee.age || '',
      gender: employee.gender || 'Male',
      civilStatus: employee.civilStatus || 'Single',
      nationality: employee.nationality || 'Filipino',
      placeOfBirth: employee.placeOfBirth || '',
      bloodType: employee.bloodType || '',
      
      // Current Address
      currentAddress: employee.currentAddress || '', // Auto-combined complete address
      currentAddressRegion: employee.currentAddressRegion || '',
      currentAddressProvince: employee.currentAddressProvince || '',
      currentAddressCity: employee.currentAddressCity || '',
      currentAddressBarangay: employee.currentAddressBarangay || '',
      currentAddressStreet: employee.currentAddressStreet || '',
      currentAddressZipCode: employee.currentAddressZipCode || '',
      
      // Permanent Address
      permanentAddress: employee.permanentAddress || '', // Auto-combined complete address
      permanentAddressRegion: employee.permanentAddressRegion || '',
      permanentAddressProvince: employee.permanentAddressProvince || '',
      permanentAddressCity: employee.permanentAddressCity || '',
      permanentAddressBarangay: employee.permanentAddressBarangay || '',
      permanentAddressStreet: employee.permanentAddressStreet || '',
      permanentAddressZipCode: employee.permanentAddressZipCode || '',
      
      // Emergency Contact
      emergencyContactName: employee.emergencyContactName || '',
      emergencyContactRelationship: employee.emergencyContactRelationship || '',
      emergencyContactPhone: employee.emergencyContactPhone || '',
      emergencyContactAddress: employee.emergencyContactAddress || '',
      
      // ========== EMPLOYMENT INFORMATION ==========
      position: employee.jobTitle || employee.position || '',
      department: employee.department || '',
      branch: employee.branch || 'Meycauayan Main',
      employmentStatus: employee.employmentStatus || 'Regular',
      employeeType: employee.employeeType || 'Rank and File',
      hireDate: employee.hireDate || '',
      regularizationDate: employee.regularizationDate || '',
      supervisor: employee.supervisor || '',
      workSchedule: employee.workSchedule || 'Monday-Friday 8AM-5PM',
      shiftAssignment: employee.shiftAssignment || 'Day Shift',
      
      // ========== PAYROLL & COMPENSATION ==========
      basicSalary: employee.basicSalary || '',
      paymentMethod: employee.paymentMethod || 'Bank Transfer',
      bankName: employee.bankName || '',
      bankAccount: employee.bankAccount || '',
      
      // ========== GOVERNMENT IDs & TAX ==========
      tin: employee.tin || '',
      sss: employee.sss || '',
      pagibig: employee.pagibig || '',
      philhealth: employee.philhealth || '',
      taxStatus: employee.taxStatus || 'S',
      
      // ========== LEAVE MANAGEMENT ==========
      vacationLeaveCredits: employee.vacationLeaveCredits || 5,
      sickLeaveCredits: employee.sickLeaveCredits || 5,
      emergencyLeaveCredits: employee.emergencyLeaveCredits || 5,
      leaveCreditsStartDate: employee.leaveCreditsStartDate || employee.hireDate || '',
      
      // Solo Parent
      soloParent: employee.soloParent || false,
    });
  }, [employee]);

  // Auto-calculate age from birthDate
  useEffect(() => {
    if (formData.birthDate) {
      const today = new Date();
      const birthDate = new Date(formData.birthDate);
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      setFormData(prev => ({ ...prev, age: age.toString() }));
    }
  }, [formData.birthDate]);

  // ✅ Auto-calculate Regularization Date (6 months after Date Hired)
  useEffect(() => {
    if (formData.hireDate) {
      const hireDate = new Date(formData.hireDate);
      const regularizationDate = new Date(hireDate);
      regularizationDate.setMonth(regularizationDate.getMonth() + 6);
      
      // Format as YYYY-MM-DD for date input
      const formattedDate = regularizationDate.toISOString().split('T')[0];
      setFormData(prev => ({ ...prev, regularizationDate: formattedDate }));
    }
  }, [formData.hireDate]);

  // ✅ AUTO-COMBINE CURRENT ADDRESS FIELDS INTO COMPLETE ADDRESS
  useEffect(() => {
    const addressParts = [
      formData.currentAddressStreet,
      formData.currentAddressBarangay,
      formData.currentAddressCity,
      formData.currentAddressProvince,
      formData.currentAddressRegion,
      formData.currentAddressZipCode
    ].filter(part => part.trim());
    
    setFormData(prev => ({ ...prev, currentAddress: addressParts.join(', ') }));
  }, [formData.currentAddressStreet, formData.currentAddressBarangay, formData.currentAddressCity, formData.currentAddressProvince, formData.currentAddressRegion, formData.currentAddressZipCode]);

  // ✅ AUTO-COMBINE PERMANENT ADDRESS FIELDS INTO COMPLETE ADDRESS
  useEffect(() => {
    const addressParts = [
      formData.permanentAddressStreet,
      formData.permanentAddressBarangay,
      formData.permanentAddressCity,
      formData.permanentAddressProvince,
      formData.permanentAddressRegion,
      formData.permanentAddressZipCode
    ].filter(part => part.trim());
    
    setFormData(prev => ({ ...prev, permanentAddress: addressParts.join(', ') }));
  }, [formData.permanentAddressStreet, formData.permanentAddressBarangay, formData.permanentAddressCity, formData.permanentAddressProvince, formData.permanentAddressRegion, formData.permanentAddressZipCode]);

  // ✅ AUTO-CALCULATE FULL NAME FROM FIRST, MIDDLE, LAST NAME (Philippine Format: "Last name, First name Middle name")
  useEffect(() => {
    const { lastName, firstName, middleName, suffix } = formData;
    
    if (lastName && firstName) {
      // Philippine government-compliant format: "Last name, First name Middle name"
      let fullName = `${lastName.trim()}, ${firstName.trim()}`;
      
      // Add middle name if provided
      if (middleName && middleName.trim()) {
        fullName += ` ${middleName.trim()}`;
      }
      
      // Add suffix if provided (Jr., Sr., III, etc.)
      if (suffix && suffix.trim() && suffix !== 'Jr., Sr., III') {
        fullName += ` ${suffix.trim()}`;
      }
      
      setFormData(prev => ({ ...prev, fullName }));
    }
  }, [formData.firstName, formData.middleName, formData.lastName, formData.suffix]);

  const handleInputChange = (field: string, value: string | boolean | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Format TIN: 123-456-789-000 (12 digits)
  const formatTIN = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    const limited = numbers.slice(0, 12);
    
    if (limited.length <= 3) return limited;
    if (limited.length <= 6) return `${limited.slice(0, 3)}-${limited.slice(3)}`;
    if (limited.length <= 9) return `${limited.slice(0, 3)}-${limited.slice(3, 6)}-${limited.slice(6)}`;
    return `${limited.slice(0, 3)}-${limited.slice(3, 6)}-${limited.slice(6, 9)}-${limited.slice(9)}`;
  };

  // Format SSS: 12-3456789-0 (10 digits)
  const formatSSS = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    const limited = numbers.slice(0, 10);
    
    if (limited.length <= 2) return limited;
    if (limited.length <= 9) return `${limited.slice(0, 2)}-${limited.slice(2)}`;
    return `${limited.slice(0, 2)}-${limited.slice(2, 9)}-${limited.slice(9)}`;
  };

  // Format Pag-IBIG: 1234-5678-9012 (12 digits)
  const formatPagibig = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    const limited = numbers.slice(0, 12);
    
    if (limited.length <= 4) return limited;
    if (limited.length <= 8) return `${limited.slice(0, 4)}-${limited.slice(4)}`;
    return `${limited.slice(0, 4)}-${limited.slice(4, 8)}-${limited.slice(8)}`;
  };

  // Format PhilHealth: 12-345678901-2 (12 digits)
  const formatPhilHealth = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    const limited = numbers.slice(0, 12);
    
    if (limited.length <= 2) return limited;
    if (limited.length <= 11) return `${limited.slice(0, 2)}-${limited.slice(2)}`;
    return `${limited.slice(0, 2)}-${limited.slice(2, 11)}-${limited.slice(11)}`;
  };

  // Format Phone: 0912-345-6789
  const formatPhone = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    const limited = numbers.slice(0, 11);
    
    if (limited.length <= 4) return limited;
    if (limited.length <= 7) return `${limited.slice(0, 4)}-${limited.slice(4)}`;
    return `${limited.slice(0, 4)}-${limited.slice(4, 7)}-${limited.slice(7)}`;
  };

  const handleGovernmentIDChange = (field: string, value: string, formatter: (val: string) => string) => {
    const formatted = formatter(value);
    handleInputChange(field, formatted);
  };

  const handleSave = () => {
    // Use auto-combined addresses from formData
    const currentAddress = formData.currentAddress;
    const permanentAddress = formData.permanentAddress;

    const updatedUserData = {
      // Core fields
      fullName: formData.fullName,
      email: formData.email,
      position: formData.position,
      department: formData.department,
      branch: formData.branch,
      
      // Personal Information
      firstName: formData.firstName,
      middleName: formData.middleName,
      lastName: formData.lastName,
      suffix: formData.suffix,
      gender: formData.gender,
      civilStatus: formData.civilStatus,
      birthDate: formData.birthDate,
      age: formData.age,
      nationality: formData.nationality,
      placeOfBirth: formData.placeOfBirth,
      bloodType: formData.bloodType,
      
      // Contact Information
      personalEmail: formData.email,
      phone: formData.phone,
      
      // Address
      currentAddress,
      currentAddressStreet: formData.currentAddressStreet,
      currentAddressBarangay: formData.currentAddressBarangay,
      currentAddressCity: formData.currentAddressCity,
      currentAddressProvince: formData.currentAddressProvince,
      currentAddressZipCode: formData.currentAddressZipCode,
      
      permanentAddress,
      permanentAddressStreet: formData.permanentAddressStreet,
      permanentAddressBarangay: formData.permanentAddressBarangay,
      permanentAddressCity: formData.permanentAddressCity,
      permanentAddressProvince: formData.permanentAddressProvince,
      permanentAddressZipCode: formData.permanentAddressZipCode,
      
      // Emergency Contact
      emergencyContactName: formData.emergencyContactName,
      emergencyContactRelationship: formData.emergencyContactRelationship,
      emergencyContactPhone: formData.emergencyContactPhone,
      emergencyContactAddress: formData.emergencyContactAddress,
      
      // Employment Information
      employmentStatus: formData.employmentStatus,
      employeeType: formData.employeeType,
      hireDate: formData.hireDate,
      regularizationDate: formData.regularizationDate,
      supervisor: formData.supervisor,
      workSchedule: formData.workSchedule,
      shiftAssignment: formData.shiftAssignment,
      
      // Payroll & Compensation
      basicSalary: formData.basicSalary,
      paymentMethod: formData.paymentMethod,
      bankName: formData.bankName,
      bankAccount: formData.bankAccount,
      
      // Government IDs & Tax
      tin: formData.tin,
      sss: formData.sss,
      pagibig: formData.pagibig,
      philhealth: formData.philhealth,
      taxStatus: formData.taxStatus,
      
      // Leave Management (save to BOTH Credits AND Balance fields for compatibility)
      vacationLeaveCredits: formData.vacationLeaveCredits,
      sickLeaveCredits: formData.sickLeaveCredits,
      emergencyLeaveCredits: formData.emergencyLeaveCredits,
      leaveCreditsStartDate: formData.leaveCreditsStartDate,
      
      // ✅ CRITICAL FIX: Also save to Balance fields (used by LeavePage!)
      vacationLeaveBalance: formData.vacationLeaveCredits,
      sickLeaveBalance: formData.sickLeaveCredits,
      emergencyLeaveBalance: formData.emergencyLeaveCredits,
      
      // Solo Parent (for female employees)
      soloParent: formData.soloParent,
      
      // Job Title (for compatibility)
      jobTitle: formData.position,
    };
    
    // ✅ AUTO-SET LEAVE CREDITS WHEN PROMOTING TO REGULAR STATUS
    if (employee.employmentStatus === 'Probationary' && formData.employmentStatus === 'Regular') {
      const today = new Date().toISOString().split('T')[0];
      
      // Set leave credits start date to regularization date (or today if not set)
      updatedUserData.leaveCreditsStartDate = formData.regularizationDate || today;
      
      // Set default leave credits (5 days each = 15 days total per year)
      // Set BOTH "Credits" and "Balance" properties for compatibility
      updatedUserData.vacationLeaveCredits = 5;
      updatedUserData.vacationLeaveBalance = 5;
      updatedUserData.sickLeaveCredits = 5;
      updatedUserData.sickLeaveBalance = 5;
      updatedUserData.emergencyLeaveCredits = 5;
      updatedUserData.emergencyLeaveBalance = 5;
      
      console.log(`✅ Auto-set Leave Credits for ${formData.fullName}:`, {
        startDate: updatedUserData.leaveCreditsStartDate,
        vacation: 5,
        sick: 5,
        emergency: 5,
        total: 15
      });
    }

    // ✅ DEBUG: Log leave credits being saved
    console.log(`💾 [SAVE LEAVE CREDITS] ${formData.fullName}:`, {
      vacationLeaveCredits: formData.vacationLeaveCredits,
      sickLeaveCredits: formData.sickLeaveCredits,
      emergencyLeaveCredits: formData.emergencyLeaveCredits,
      vacationLeaveBalance: formData.vacationLeaveCredits, // ← Same value saved to Balance
      sickLeaveBalance: formData.sickLeaveCredits,
      emergencyLeaveBalance: formData.emergencyLeaveCredits
    });
    
    // Update in localStorage
    const success = updateUser(employee.id, updatedUserData);
    
    if (success) {
      // ✅ SYNC SALARY TO ACCOUNTING'S SALARY MANAGEMENT
      // If HR updates basicSalary, automatically sync it to Accounting's Employee Salary Management
      if (formData.basicSalary && parseFloat(formData.basicSalary) > 0) {
        const basicSalary = parseFloat(formData.basicSalary);
        const dailyRate = basicSalary / 26; // 26 working days per month
        const hourlyRate = dailyRate / 8; // 8 hours per day
        
        setSalaryConfig({
          employeeId: employee.id,
          basicSalary: basicSalary,
          dailyRate: dailyRate,
          hourlyRate: hourlyRate,
          lastUpdated: new Date().toISOString()
        });
        
        console.log(`✅ Salary synced to Accounting for ${formData.fullName}: ₱${basicSalary.toLocaleString()}`);
      }
      
      // ✅ SPECIAL TOAST - Employee Regularized
      if (employee.employmentStatus === 'Probationary' && formData.employmentStatus === 'Regular') {
        toast.success('Employee Regularized Successfully! 🎉', {
          description: `${formData.fullName} has been promoted to Regular status. Leave credits (5 days each) have been automatically set with start date: ${updatedUserData.leaveCreditsStartDate}.`,
        });
      } else {
        toast.success('Employee Record Updated!', {
          description: `${formData.fullName}'s information has been updated successfully.`,
        });
      }
      
      // ✅ AUDIT LOG - Employee Updated (Generic)
      const currentUser = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
      addAuditLog(
        currentUser.username || 'hr001',
        currentUser.role || 'HR',
        AUDIT_ACTIONS.EMPLOYEE_STATUS_UPDATED,
        AUDIT_MODULES.EMPLOYEE_RECORDS,
        `Updated employee record: ${formData.fullName} (${employee.id}) - Department: ${formData.department}, Position: ${formData.position}, Status: ${formData.employmentStatus}`,
        { employeeId: employee.id, fullName: formData.fullName, department: formData.department, position: formData.position }
      );
      
      // ✅ SPECIAL AUDIT LOG - Employee Regularized (if status changed from Probationary to Regular)
      if (employee.employmentStatus === 'Probationary' && formData.employmentStatus === 'Regular') {
        addAuditLog(
          currentUser.username || 'hr001',
          currentUser.role || 'HR',
          AUDIT_ACTIONS.EMPLOYEE_REGULARIZED,
          AUDIT_MODULES.EMPLOYEE_RECORDS,
          `Employee REGULARIZED: ${formData.fullName} (${employee.id}) - Promoted from Probationary to Regular status | Hire Date: ${formData.hireDate}, Regularization Date: ${formData.regularizationDate}`,
          { employeeId: employee.id, fullName: formData.fullName, previousStatus: 'Probationary', newStatus: 'Regular', hireDate: formData.hireDate, regularizationDate: formData.regularizationDate }
        );
      }
      
      // ✅ DISPATCH GLOBAL EVENT TO TRIGGER REAL-TIME UI REFRESH
      // This event tells ALL components to refresh their data from localStorage
      window.dispatchEvent(new CustomEvent('employeeDataUpdated', { 
        detail: { 
          employeeId: employee.id, 
          fullName: formData.fullName,
          updates: updatedUserData 
        } 
      }));
      console.log(`🔄 Global event dispatched: employeeDataUpdated for ${formData.fullName} (${employee.id})`);
      
      onSave(updatedUserData);
      onClose();
    } else {
      toast.error('Update Failed', {
        description: 'Could not update employee record. Please try again.',
      });
    }
  };

  const renderInputField = (label: string, field: string, icon: any, iconColor: string, type: string = 'text', required: boolean = false, placeholder?: string) => {
    const Icon = icon;
    
    // ✅ Determine maxLength based on field type
    let maxLength: number | undefined;
    if (field.includes('ZipCode')) maxLength = 4; // Philippine zip codes are 4 digits
    if (field === 'age') maxLength = 3;
    if (field === 'suffix') maxLength = 10;
    
    return (
      <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600">
        <div className="flex items-center gap-2 mb-2">
          <Icon className={`w-4 h-4 ${iconColor}`} />
          <label className="text-gray-400 text-sm">
            {label}
            {required && <span className="text-red-400 ml-1">*</span>}
          </label>
        </div>
        <input
          type={type}
          value={formData[field as keyof typeof formData] as string}
          onChange={(e) => handleInputChange(field, e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          className="w-full bg-[#0f1729] border border-gray-700 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600"
        />
      </div>
    );
  };

  const renderSelectField = (label: string, field: string, options: string[] | { value: string; label: string }[], icon: any, iconColor: string, required: boolean = false) => {
    const Icon = icon;
    const optionsArray = Array.isArray(options) && typeof options[0] === 'string' 
      ? (options as string[]).map(opt => ({ value: opt, label: opt }))
      : options as { value: string; label: string }[];
    
    return (
      <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600">
        <div className="flex items-center gap-2 mb-2">
          <Icon className={`w-4 h-4 ${iconColor}`} />
          <label className="text-gray-400 text-sm">
            {label}
            {required && <span className="text-red-400 ml-1">*</span>}
          </label>
        </div>
        <select
          value={formData[field as keyof typeof formData] as string}
          onChange={(e) => handleInputChange(field, e.target.value)}
          className="w-full bg-[#0f1729] border border-gray-700 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
        >
          {optionsArray.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>
    );
  };

  const renderGovernmentIDField = (label: string, field: string, icon: any, iconColor: string, formatter: (val: string) => string, placeholder: string, required: boolean = false) => {
    const Icon = icon;
    return (
      <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600">
        <div className="flex items-center gap-2 mb-2">
          <Icon className={`w-4 h-4 ${iconColor}`} />
          <label className="text-gray-400 text-sm">
            {label}
            {required && <span className="text-red-400 ml-1">*</span>}
          </label>
        </div>
        <input
          type="text"
          value={formData[field as keyof typeof formData] as string}
          onChange={(e) => handleGovernmentIDChange(field, e.target.value, formatter)}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full bg-[#0f1729] border border-gray-700 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600"
        />
      </div>
    );
  };

  const renderPhoneField = (label: string, field: string, icon: any, iconColor: string, required: boolean = false) => {
    const Icon = icon;
    return (
      <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600">
        <div className="flex items-center gap-2 mb-2">
          <Icon className={`w-4 h-4 ${iconColor}`} />
          <label className="text-gray-400 text-sm">
            {label}
            {required && <span className="text-red-400 ml-1">*</span>}
          </label>
        </div>
        <input
          type="text"
          value={formData[field as keyof typeof formData] as string}
          onChange={(e) => handleGovernmentIDChange(field, e.target.value, formatPhone)}
          placeholder="0912-345-6789"
          autoComplete="off"
          className="w-full bg-[#0f1729] border border-gray-700 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600"
        />
      </div>
    );
  };

  const renderNumberField = (label: string, field: string, icon: any, iconColor: string, min?: number, max?: number) => {
    const Icon = icon;
    return (
      <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600">
        <div className="flex items-center gap-2 mb-2">
          <Icon className={`w-4 h-4 ${iconColor}`} />
          <label className="text-gray-400 text-sm">{label}</label>
        </div>
        <input
          type="number"
          value={formData[field as keyof typeof formData] as number}
          onChange={(e) => handleInputChange(field, parseFloat(e.target.value) || 0)}
          min={min}
          max={max}
          autoComplete="off"
          className="w-full bg-[#0f1729] border border-gray-700 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
        />
      </div>
    );
  };



  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-[#1a2332] border border-gray-700 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div>
            <h3 className="text-white mb-1">Employee Information Management</h3>
            <p className="text-gray-400 text-sm">
              {employee.fullName || employee.name} - {employee.id}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-700 bg-[#0f1729]">
          <button
            onClick={() => setActiveTab('account')}
            className={`flex-1 px-6 py-3 text-sm transition-colors ${
              activeTab === 'account'
                ? 'bg-red-500/10 text-red-400 border-b-2 border-red-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Lock className="w-4 h-4" />
              Account
            </div>
          </button>
          <button
            onClick={() => setActiveTab('personal')}
            className={`flex-1 px-6 py-3 text-sm transition-colors ${
              activeTab === 'personal'
                ? 'bg-blue-500/10 text-blue-400 border-b-2 border-blue-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <User className="w-4 h-4" />
              Personal Info
            </div>
          </button>
          <button
            onClick={() => setActiveTab('employment')}
            className={`flex-1 px-6 py-3 text-sm transition-colors ${
              activeTab === 'employment'
                ? 'bg-purple-500/10 text-purple-400 border-b-2 border-purple-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Briefcase className="w-4 h-4" />
              Employment
            </div>
          </button>
          <button
            onClick={() => setActiveTab('payroll')}
            className={`flex-1 px-6 py-3 text-sm transition-colors ${
              activeTab === 'payroll'
                ? 'bg-green-500/10 text-green-400 border-b-2 border-green-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <DollarSign className="w-4 h-4" />
              Payroll
            </div>
          </button>
          <button
            onClick={() => setActiveTab('government')}
            className={`flex-1 px-6 py-3 text-sm transition-colors ${
              activeTab === 'government'
                ? 'bg-orange-500/10 text-orange-400 border-b-2 border-orange-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Shield className="w-4 h-4" />
              Government IDs
            </div>
          </button>
          <button
            onClick={() => setActiveTab('leave')}
            className={`flex-1 px-6 py-3 text-sm transition-colors ${
              activeTab === 'leave'
                ? 'bg-pink-500/10 text-pink-400 border-b-2 border-pink-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Calendar className="w-4 h-4" />
              Leave Credits
            </div>
          </button>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'personal' && (
            <div className="space-y-6">
              {/* Basic Information */}
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-400" />
                  Basic Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600">
                    <div className="flex items-center gap-2 mb-2">
                      <User className="w-4 h-4 text-blue-400" />
                      <label className="text-gray-400 text-sm">Employee ID</label>
                    </div>
                    <input
                      type="text"
                      value={formData.employeeId}
                      disabled
                      autoComplete="off"
                      className="w-full bg-[#0f1729] border border-gray-700 rounded px-3 py-2 text-white opacity-50 cursor-not-allowed"
                    />
                  </div>
                  {renderInputField('First Name', 'firstName', User, 'text-purple-400', 'text', true)}
                  {renderInputField('Middle Name', 'middleName', User, 'text-purple-400', 'text')}
                  {renderInputField('Last Name', 'lastName', User, 'text-purple-400', 'text', true)}
                  {renderInputField('Suffix', 'suffix', User, 'text-purple-400', 'text', false, 'Jr., Sr., III')}
                  {renderInputField('Full Name', 'fullName', User, 'text-indigo-400', 'text', true)}
                  {renderInputField('Date of Birth', 'birthDate', Calendar, 'text-pink-400', 'date', true)}
                  <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="w-4 h-4 text-blue-400" />
                      <label className="text-gray-400 text-sm">Age (Auto-calculated)</label>
                    </div>
                    <input
                      type="text"
                      value={formData.age}
                      disabled
                      autoComplete="off"
                      className="w-full bg-[#0f1729] border border-gray-700 rounded px-3 py-2 text-white opacity-50 cursor-not-allowed"
                    />
                  </div>
                  {renderSelectField('Gender', 'gender', ['Male', 'Female', 'Other'], UserCircle, 'text-indigo-400', true)}
                  {renderSelectField('Civil Status', 'civilStatus', ['Single', 'Married', 'Widowed', 'Separated'], Heart, 'text-red-400', true)}
                  {renderInputField('Nationality', 'nationality', MapPin, 'text-cyan-400', 'text', true)}
                  {renderInputField('Place of Birth', 'placeOfBirth', MapPin, 'text-teal-400', 'text')}
                  {renderSelectField('Blood Type', 'bloodType', ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], Heart, 'text-red-400')}
                  
                  {/* Solo Parent - Only show if female */}
                  {formData.gender.toLowerCase() === 'female' && (
                    <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600 md:col-span-2">
                      <div className="flex items-center gap-2 mb-2">
                        <Users className="w-4 h-4 text-pink-400" />
                        <label className="text-gray-400 text-sm">Solo Parent Status</label>
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.soloParent}
                            onChange={(e) => handleInputChange('soloParent', e.target.checked)}
                            className="w-4 h-4 rounded border-gray-600 bg-[#0f1729] text-pink-500 focus:ring-pink-500 focus:ring-offset-0"
                          />
                          <span className="text-white">Yes, employee is a Solo Parent</span>
                        </label>
                      </div>
                      {formData.soloParent && (
                        <div className="mt-2">
                          <span className="px-2 py-1 bg-pink-500/10 border border-pink-500/30 text-pink-400 text-xs rounded inline-block">
                            ✓ Qualified for 120-day Maternity Leave
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Contact Information */}
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <Phone className="w-5 h-5 text-green-400" />
                  Contact Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderInputField('Email Address', 'email', Mail, 'text-green-400', 'email', true)}
                  {renderPhoneField('Phone Number', 'phone', Phone, 'text-emerald-400', true)}
                </div>
              </div>

              {/* Current Address */}
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-cyan-400" />
                  Current Address
                </h4>
                
                {/* AddressSelector Component */}
                <AddressSelector
                  initialRegion={formData.currentAddressRegion}
                  initialProvince={formData.currentAddressProvince}
                  initialCity={formData.currentAddressCity}
                  initialBarangay={formData.currentAddressBarangay}
                  initialZipCode={formData.currentAddressZipCode}
                  onAddressChange={(address) => {
                    setFormData(prev => ({
                      ...prev,
                      currentAddressRegion: address.region,
                      currentAddressProvince: address.province,
                      currentAddressCity: address.city,
                      currentAddressBarangay: address.barangay,
                      currentAddressZipCode: address.zipCode,
                    }));
                  }}
                  iconColor="text-cyan-400"
                />

                {/* Street Address (House No., Building Name) */}
                <div className="mt-4">
                  <label className="text-gray-400 text-sm mb-2 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-cyan-400" />
                    Street Address / House No. / Building Name
                  </label>
                  <input
                    type="text"
                    value={formData.currentAddressStreet}
                    onChange={(e) => setFormData(prev => ({ ...prev, currentAddressStreet: e.target.value }))}
                    placeholder="e.g., 123 Main Street, Unit 4B, Acacia Building"
                    className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600"
                  />
                </div>

                {/* Complete Address (Auto-generated, Read-only) */}
                <div className="mt-4">
                  <label className="block text-sm text-gray-400 mb-2">Complete Address</label>
                  <textarea
                    value={formData.currentAddress}
                    readOnly
                    rows={2}
                    className="w-full bg-[#0a0f1a] border border-gray-700 rounded-lg px-4 py-3 text-gray-400 cursor-not-allowed resize-none"
                    placeholder="Auto-generated from fields above..."
                  />
                </div>
              </div>

              {/* Permanent Address */}
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <Home className="w-5 h-5 text-orange-400" />
                  Permanent Address
                </h4>

                {/* AddressSelector Component */}
                <AddressSelector
                  initialRegion={formData.permanentAddressRegion}
                  initialProvince={formData.permanentAddressProvince}
                  initialCity={formData.permanentAddressCity}
                  initialBarangay={formData.permanentAddressBarangay}
                  initialZipCode={formData.permanentAddressZipCode}
                  onAddressChange={(address) => {
                    setFormData(prev => ({
                      ...prev,
                      permanentAddressRegion: address.region,
                      permanentAddressProvince: address.province,
                      permanentAddressCity: address.city,
                      permanentAddressBarangay: address.barangay,
                      permanentAddressZipCode: address.zipCode,
                    }));
                  }}
                  iconColor="text-orange-400"
                />

                {/* Street Address (House No., Building Name) */}
                <div className="mt-4">
                  <label className="text-gray-400 text-sm mb-2 flex items-center gap-2">
                    <Home className="w-4 h-4 text-orange-400" />
                    Street Address / House No. / Building Name
                  </label>
                  <input
                    type="text"
                    value={formData.permanentAddressStreet}
                    onChange={(e) => setFormData(prev => ({ ...prev, permanentAddressStreet: e.target.value }))}
                    placeholder="e.g., 123 Main Street, Unit 4B, Acacia Building"
                    className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600"
                  />
                </div>

                {/* Complete Address (Auto-generated, Read-only) */}
                <div className="mt-4">
                  <label className="block text-sm text-gray-400 mb-2">Complete Address</label>
                  <textarea
                    value={formData.permanentAddress}
                    readOnly
                    rows={2}
                    className="w-full bg-[#0a0f1a] border border-gray-700 rounded-lg px-4 py-3 text-gray-400 cursor-not-allowed resize-none"
                    placeholder="Auto-generated from fields above..."
                  />
                </div>
              </div>

              {/* Emergency Contact */}
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-red-400" />
                  Emergency Contact Person
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderInputField('Contact Name', 'emergencyContactName', User, 'text-red-400', 'text', true)}
                  {renderInputField('Relationship', 'emergencyContactRelationship', Heart, 'text-red-400', 'text', true, 'Mother, Father, Spouse, etc.')}
                  {renderPhoneField('Contact Phone', 'emergencyContactPhone', Phone, 'text-red-400', true)}
                  {renderInputField('Contact Address', 'emergencyContactAddress', MapPin, 'text-red-400', 'text', true)}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'employment' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-purple-400" />
                  Employment Details
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Position - Dropdown with common roles */}
                  {renderSelectField('Position/Job Title', 'position', availablePositions, Briefcase, 'text-orange-400', true)}
                  
                  {/* Department - Dropdown */}
                  {renderSelectField('Department', 'department', availableDepartments, Building, 'text-yellow-400', true)}
                  
                  {/* Branch - Dropdown */}
                  {renderSelectField('Branch', 'branch', availableBranches, Building, 'text-blue-400', true)}
                  
                  {/* ✅ Employment Status - MANUAL SELECTION */}
                  {renderSelectField('Employment Status', 'employmentStatus', ['Probationary', 'Regular', 'Resigned', 'Retired', 'Suspended'], Award, 'text-green-400', true)}
                  
                  {/* Date Hired */}
                  {renderInputField('Date Hired', 'hireDate', Calendar, 'text-green-400', 'date', true)}
                  
                  {/* ✅ Auto-calculated Regularization Date */}
                  <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="w-4 h-4 text-blue-400" />
                      <label className="text-gray-400 text-sm">
                        Regularization Date
                      </label>
                      <span className="ml-auto text-xs text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/30">
                        Auto (Date Hired + 6 months)
                      </span>
                    </div>
                    <input
                      type="date"
                      value={formData.regularizationDate}
                      readOnly
                      autoComplete="off"
                      className="w-full bg-[#0a1120] border border-blue-500/30 rounded px-3 py-2 text-blue-300 cursor-not-allowed focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'payroll' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-green-400" />
                  Salary & Compensation
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderInputField('Basic Salary (Monthly)', 'basicSalary', DollarSign, 'text-green-400', 'text', true, '₱ 0.00')}
                  {renderSelectField('Payment Method', 'paymentMethod', ['Bank Transfer', 'Cash', 'Check'], CreditCard, 'text-blue-400', true)}
                  {renderInputField('Bank Name', 'bankName', Building, 'text-indigo-400', 'text', false, 'BDO, BPI, Metrobank, etc.')}
                  {renderInputField('Bank Account Number', 'bankAccount', CreditCard, 'text-purple-400', 'text', false)}
                </div>
              </div>


            </div>
          )}

          {activeTab === 'government' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-blue-400" />
                  Government IDs & Contributions
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderGovernmentIDField('TIN (Tax Identification Number)', 'tin', CreditCard, 'text-green-400', formatTIN, '123-456-789-000', true)}
                  {renderGovernmentIDField('SSS (Social Security System)', 'sss', Shield, 'text-blue-400', formatSSS, '12-3456789-0', true)}
                  {renderGovernmentIDField('Pag-IBIG (HDMF)', 'pagibig', Home, 'text-orange-400', formatPagibig, '1234-5678-9012', true)}
                  {renderGovernmentIDField('PhilHealth', 'philhealth', Heart, 'text-red-400', formatPhilHealth, '12-345678901-2', true)}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'leave' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-pink-400" />
                  Leave Credits Management
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {renderNumberField('Vacation Leave (Days)', 'vacationLeaveCredits', Calendar, 'text-blue-400', 0, 30)}
                  {renderNumberField('Sick Leave (Days)', 'sickLeaveCredits', Calendar, 'text-red-400', 0, 30)}
                  {renderNumberField('Emergency Leave (Days)', 'emergencyLeaveCredits', Calendar, 'text-orange-400', 0, 30)}
                  
                  {/* ✅ LEAVE CREDITS START DATE - READ-ONLY (Auto-set on Regularization) */}
                  <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="w-4 h-4 text-green-400" />
                      <label className="text-gray-400 text-sm">
                        Leave Credits Start Date
                        <span className="text-red-400 ml-1">*</span>
                        <span className="text-xs text-purple-400 ml-2">(Auto-set on Regularization)</span>
                      </label>
                    </div>
                    <input
                      type="date"
                      value={formData.leaveCreditsStartDate}
                      disabled
                      autoComplete="off"
                      className="w-full bg-[#0f1729] border border-gray-700 rounded px-3 py-2 text-white opacity-50 cursor-not-allowed"
                    />
                  </div>
                </div>
                <div className="mt-4 p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                  <h5 className="text-purple-400 text-sm mb-2 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Leave Credits Information
                  </h5>
                  <div className="text-gray-300 text-xs space-y-1">
                    <p>• <strong>Standard Allocation:</strong> 5 days Vacation Leave + 5 days Sick Leave + 5 days Emergency Leave per year (Total: 15 days)</p>
                    <p>• <strong>Auto-Set on Regularization:</strong> When promoted from Probationary to Regular, leave credits are automatically set to 5 days each</p>
                    <p>• <strong>Leave Credits Start Date:</strong> Usually the employee's hire date or regularization date</p>
                    <p>• <strong>Annual Reset:</strong> Leave credits typically reset every year on the anniversary date</p>
                    <p>• <strong>Unused Leaves:</strong> Check company policy for conversion or carry-over rules</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'account' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <Lock className="w-5 h-5 text-red-400" />
                  Account Information
                </h4>

                {/* Username Display */}
                <div className="mb-6 p-4 bg-gray-800/50 rounded-lg border border-gray-600">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center">
                      <User className="w-6 h-6 text-blue-400" />
                    </div>
                    <div>
                      <label className="text-gray-400 text-xs mb-1 block">Username</label>
                      <p className="text-white text-lg font-medium">{employee.username || employee.id}</p>
                    </div>
                  </div>
                </div>
                
                {/* Security Actions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Edit Biometric */}
                  <div className="p-6 bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/30 rounded-lg hover:border-blue-500/50 transition-all">
                    <div className="flex flex-col items-center text-center space-y-3">
                      <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center">
                        <Fingerprint className="w-8 h-8 text-blue-400" />
                      </div>
                      <h5 className="text-white font-medium">Update Biometric</h5>
                      <p className="text-gray-400 text-xs">
                        Register or update employee fingerprint data for attendance tracking
                      </p>
                      <button
                        onClick={() => setShowBiometricModal(true)}
                        className="w-full px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
                      >
                        <Fingerprint className="w-4 h-4" />
                        Scan Fingerprint
                      </button>
                      <div className="text-xs text-gray-500">
                        Last updated: {employee.biometricLastUpdated || 'Never'}
                      </div>
                    </div>
                  </div>

                  {/* Reset Password */}
                  <div className="p-6 bg-gradient-to-br from-orange-500/10 to-yellow-500/10 border border-orange-500/30 rounded-lg hover:border-orange-500/50 transition-all">
                    <div className="flex flex-col items-center text-center space-y-3">
                      <div className="w-16 h-16 bg-orange-500/20 rounded-full flex items-center justify-center">
                        <Key className="w-8 h-8 text-orange-400" />
                      </div>
                      <h5 className="text-white font-medium">Reset Password</h5>
                      <p className="text-gray-400 text-xs">
                        Enter a new password for the employee account
                      </p>
                      <button
                        onClick={() => setShowPasswordModal(true)}
                        className="w-full px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
                      >
                        <Key className="w-4 h-4" />
                        Reset Password
                      </button>
                      <div className="text-xs text-gray-500">
                        Last changed: {employee.passwordLastChanged || 'Never'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Security Information */}
                <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <h5 className="text-yellow-400 text-sm mb-2 flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Security Notes
                  </h5>
                  <div className="text-gray-300 text-xs space-y-1">
                    <p>• <strong>Biometric Data:</strong> Fingerprint data is encrypted and stored securely in the biometric device.</p>
                    <p>• <strong>Password Reset:</strong> New passwords must meet security requirements (8+ characters, uppercase, lowercase, number).</p>
                    <p>• <strong>Audit Trail:</strong> All security actions are logged and can be reviewed in HR Reports &gt; Audit Logs.</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex gap-3 p-6 border-t border-gray-700">
          <button
            onClick={handleSave}
            className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white py-3 rounded-lg transition-all duration-300 shadow-lg hover:shadow-blue-500/50"
          >
            <Save className="w-5 h-5" />
            Save All Changes
          </button>
          <button
            onClick={onClose}
            className="px-8 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>

      {/* Biometric Scan Modal */}
      {showBiometricModal && (
        <BiometricScanModal
          employeeName={employee.fullName || employee.name}
          employeeId={employee.id}
          currentFingerprint={employee.registeredFinger}
          onClose={() => setShowBiometricModal(false)}
          onSuccess={(fingerData) => {
            // Update employee biometric data
            const updatedEmployee = {
              ...employee,
              registeredFinger: fingerData.finger,
              biometricEnrolled: fingerData.enrolled,
              biometricLastUpdated: new Date().toISOString().split('T')[0]
            };
            updateUser(employee.id, updatedEmployee);
            
            addAuditLog(
              AUDIT_MODULES.USER_MANAGEMENT,
              AUDIT_ACTIONS.UPDATE,
              `Biometric updated for ${employee.fullName || employee.name} (${employee.id})`,
              { finger: fingerData.finger }
            );
            
            onSave(updatedEmployee);
          }}
        />
      )}

      {/* Password Reset Modal */}
      {showPasswordModal && (
        <PasswordResetModal
          employeeName={employee.fullName || employee.name}
          employeeId={employee.id}
          onClose={() => setShowPasswordModal(false)}
          onSuccess={(newPassword) => {
            // Update employee password
            const updatedEmployee = {
              ...employee,
              password: newPassword,
              passwordLastChanged: new Date().toISOString().split('T')[0]
            };
            updateUser(employee.id, updatedEmployee);
            
            addAuditLog(
              AUDIT_MODULES.USER_MANAGEMENT,
              AUDIT_ACTIONS.UPDATE,
              `Password reset for ${employee.fullName || employee.name} (${employee.id})`,
              { resetDate: new Date().toISOString() }
            );
            
            onSave(updatedEmployee);
          }}
        />
      )}
    </div>
  );
}

export default EditEmployeeModal;