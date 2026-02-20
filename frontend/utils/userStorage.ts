// User Storage System - Manages all user accounts in localStorage

import { getSystemDate, isTestModeEnabled } from './systemDateStorage';

export interface SystemUser {
  id: string;
  employeeId: string; // ✅ Employee ID (U001, U002, U003, etc.)
  username: string;
  password: string;
  fullName: string;
  role: 'employee' | 'hr' | 'accounting' | 'admin';
  email: string;
  department: string;
  position: string;
  branch: string;
  biometricEnrolled: boolean;
  fingerEnrolled: string;
  status: 'active' | 'inactive';
  employmentStatus?: 'Regular' | 'Probationary' | 'Retired' | 'Resigned' | 'Suspended';
  hireDate?: string;
  lastLogin: string;
  createdDate: string;
  
  // ========================================
  // 📋 1. PERSONAL INFORMATION (Complete)
  // ========================================
  firstName?: string;
  middleName?: string;
  lastName?: string;
  suffix?: string;
  gender?: string;
  civilStatus?: string;
  birthDate?: string;
  age?: string; // Auto-calculated from birthDate
  nationality?: string;
  placeOfBirth?: string;
  bloodType?: string;
  height?: string;
  weight?: string;
  employeePhoto?: string; // ✅ NEW: Base64 or URL to photo
  
  // Contact Information
  personalEmail?: string;
  companyEmail?: string;
  phone?: string;
  landline?: string;
  
  // ✅ ENHANCED: Complete Home Address (structured)
  currentAddress?: string;
  currentAddressRegion?: string; // ✅ NEW: Philippine Region
  currentAddressProvince?: string;
  currentAddressCity?: string;
  currentAddressBarangay?: string;
  currentAddressStreet?: string;
  currentAddressZipCode?: string;
  
  permanentAddress?: string;
  permanentAddressRegion?: string; // ✅ NEW: Philippine Region
  permanentAddressProvince?: string;
  permanentAddressCity?: string;
  permanentAddressBarangay?: string;
  permanentAddressStreet?: string;
  permanentAddressZipCode?: string;
  
  // ✅ Emergency Contact (Complete)
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyContactPhone?: string;
  emergencyContactAddress?: string;
  
  // ========================================
  // 💼 2. EMPLOYMENT INFORMATION (Complete)
  // ========================================
  jobTitle?: string;
  employmentType?: string;
  workLocation?: string;
  supervisor?: string; // Immediate Supervisor
  regularizationDate?: string;
  yearsOfService?: string;
  employeeType?: 'Rank and File' | 'Supervisory' | 'Managerial'; // ✅ NEW
  workSchedule?: string; // ✅ NEW: e.g., "Monday-Friday 8AM-5PM"
  shiftAssignment?: string; // ✅ NEW: e.g., "Day Shift", "Night Shift", "Rotating"
  
  // ========================================
  // 💰 3. PAYROLL & COMPENSATION (Complete)
  // ========================================
  basicSalary?: string;
  payrollType?: string;
  paymentMethod?: string; // Bank Transfer, Cash
  bankName?: string; // ✅ NEW
  bankAccount?: string; // ✅ NEW (Bank Account Number)
  
  // ✅ NEW: Allowances
  transportationAllowance?: string;
  mealAllowance?: string;
  housingAllowance?: string;
  otherAllowances?: string;
  
  // ========================================
  // 🏛️ 4. GOVERNMENT IDs & TAX (2025 TRAIN Law)
  // ========================================
  sss?: string;
  tin?: string;
  philhealth?: string;
  pagibig?: string;
  
  // ✅ NEW: Tax Status based on 2025 TRAIN Law 10963
  // Tax Status Options:
  // - S (Single)
  // - ME (Married Employee)
  // - S1, S2, S3, S4 (Single with 1-4 dependents)
  // - ME1, ME2, ME3, ME4 (Married Employee with 1-4 dependents)
  // - Z (Zero rated - income below threshold)
  taxStatus?: 'S' | 'ME' | 'S1' | 'S2' | 'S3' | 'S4' | 'ME1' | 'ME2' | 'ME3' | 'ME4' | 'Z';
  
  // Optional Government IDs
  umid?: string;
  driversLicense?: string;
  passport?: string;
  votersId?: string;
  
  // Benefits
  sssContribution?: string;
  philhealthContribution?: string;
  pagibigContribution?: string;
  healthInsurance?: string;
  
  // ========================================
  // 📅 6. LEAVE MANAGEMENT (Complete)
  // ========================================
  vacationLeaveCredits?: number; // ✅ NEW: Default 5 days per year
  sickLeaveCredits?: number; // ✅ NEW: Default 5 days per year
  emergencyLeaveCredits?: number; // ✅ NEW: Default 5 days per year
  leaveCreditsStartDate?: string; // ✅ NEW: When leave credits started accruing
  
  // ✅ ALIASES: For backward compatibility (Balance = Credits)
  vacationLeaveBalance?: number; // Alias for vacationLeaveCredits
  sickLeaveBalance?: number; // Alias for sickLeaveCredits
  emergencyLeaveBalance?: number; // Alias for emergencyLeaveCredits
  
  // Education
  degree?: string;
  school?: string;
  yearGraduated?: string;
  certifications?: string[];
  
  // Performance
  lastReviewDate?: string;
  rating?: string;
  reviewedBy?: string;
  
  // ✅ Solo Parent status (for maternity leave eligibility)
  soloParent?: boolean;
}

// Alias for backward compatibility
export type User = SystemUser;

// Initial default users
const defaultUsers: SystemUser[] = [
  {
    id: 'U001',
    employeeId: 'U001', // ✅ Employee ID
    username: 'admin',
    password: 'admin123',
    fullName: 'Angelo Delacruz',
    firstName: 'Angelo',
    lastName: 'Delacruz',
    middleName: 'Santos',
    role: 'admin',
    email: 'angelo@gmail.com',
    department: 'IT',
    position: 'Team Leader',
    branch: 'Meycauayan Main',
    biometricEnrolled: true,
    fingerEnrolled: 'Right Thumb',
    status: 'active',
    employmentStatus: 'Regular',
    hireDate: '2026-03-15',
    lastLogin: '2024-12-06 09:30',
    createdDate: '2026-03-15',
    basicSalary: '50000', // ✅ ADDED SALARY
    gender: 'Male', // ✅ ADDED GENDER
    sss: '34-1234567-1',
    philhealth: '12-123456789-1',
    pagibig: '1234-5678-9012',
    tin: '123-456-789-001',
  },
  {
    id: 'U002',
    employeeId: 'U002', // ✅ Employee ID
    username: 'employee',
    password: 'employee123',
    fullName: 'John Gabriel Ostinado',
    firstName: 'John Gabriel',
    lastName: 'Ostinado',
    middleName: 'Reyes',
    role: 'employee',
    email: 'gabo@gmail.com',
    department: 'Operation',
    position: 'Operation Staff',
    branch: 'Meycauayan Main',
    biometricEnrolled: true,
    fingerEnrolled: 'Right Index',
    status: 'active',
    employmentStatus: 'Regular',
    hireDate: '2026-03-20',
    lastLogin: '2024-12-06 08:15',
    createdDate: '2026-03-20',
    basicSalary: '18000', // ✅ ADDED SALARY
    gender: 'Male', // ✅ ADDED GENDER
    sss: '34-2345678-2',
    philhealth: '12-234567890-2',
    pagibig: '2345-6789-0123',
    tin: '234-567-890-002',
  },
  {
    id: 'U003',
    employeeId: 'U003', // ✅ Employee ID
    username: 'accounting',
    password: 'accounting123',
    fullName: 'Jeezyl Arevalo',
    firstName: 'Jeezyl',
    lastName: 'Arevalo',
    middleName: 'Cruz',
    role: 'accounting',
    email: 'jeezyl@gmail.com',
    department: 'Cashier',
    position: 'Cashier',
    branch: 'Meycauayan Main',
    biometricEnrolled: false,
    fingerEnrolled: 'Left Index',
    status: 'active',
    employmentStatus: 'Regular',
    hireDate: '2026-03-25',
    lastLogin: '2024-12-06 08:45',
    createdDate: '2026-03-25',
    basicSalary: '15000', // ✅ ADDED SALARY
    gender: 'Female', // ✅ ADDED GENDER
    sss: '34-3456789-3',
    philhealth: '12-345678901-3',
    pagibig: '3456-7890-1234',
    tin: '345-678-901-003',
  },
  {
    id: 'U004',
    employeeId: 'U004', // ✅ Employee ID
    username: 'hr',
    password: 'hr123',
    fullName: 'Jeypiryl Carriedo',
    firstName: 'Jeypiryl',
    lastName: 'Carriedo',
    middleName: 'Dela Cruz',
    role: 'hr',
    email: 'jeyps@gmail.com',
    department: 'Admin',
    position: 'HR',
    branch: 'Meycauayan Main',
    biometricEnrolled: true,
    fingerEnrolled: 'Right Thumb',
    status: 'active',
    employmentStatus: 'Regular',
    hireDate: '2026-03-18',
    lastLogin: '2024-12-05 16:20',
    createdDate: '2026-03-18',
    basicSalary: '35000', // ✅ ADDED SALARY
    gender: 'Female', // ✅ ADDED GENDER
    sss: '34-4567890-4',
    philhealth: '12-456789012-4',
    pagibig: '4567-8901-2345',
    tin: '456-789-012-004',
  },
  {
    id: 'U005',
    employeeId: 'U005', // ✅ Employee ID
    username: 'supervisor',
    password: 'supervisor123',
    fullName: 'Jerome Rebuldela',
    firstName: 'Jerome',
    lastName: 'Rebuldela',
    middleName: 'Garcia',
    role: 'hr',
    email: 'jerome@gmail.com',
    department: 'QA',
    position: 'HR Specialist',
    branch: 'Meycauayan Main',
    biometricEnrolled: true,
    fingerEnrolled: 'Right Index',
    status: 'active',
    employmentStatus: 'Regular',
    hireDate: '2026-03-12',
    lastLogin: '2024-12-06 07:50',
    createdDate: '2026-03-12',
    basicSalary: '28000', // ✅ ADDED SALARY
    gender: 'Male', // ✅ ADDED GENDER
    sss: '34-5678901-5',
    philhealth: '12-567890123-5',
    pagibig: '5678-9012-3456',
    tin: '567-890-123-005',
  },
  {
    id: 'U006',
    employeeId: 'U006', // ✅ Employee ID
    username: 'jear',
    password: 'jear123',
    fullName: 'Jear Gay Kupal',
    firstName: 'Jear Gay',
    lastName: 'Kupal',
    middleName: 'Ramos',
    role: 'employee',
    email: 'jcar@gmail.com',
    department: 'QA',
    position: 'System Administrator',
    branch: 'Meycauayan Main',
    biometricEnrolled: true,
    fingerEnrolled: 'Right Index Finger',
    status: 'active',
    employmentStatus: 'Regular',
    hireDate: '2026-03-10',
    lastLogin: '2024-12-06 08:30',
    createdDate: '2026-03-10',
    basicSalary: '22000', // ✅ ADDED SALARY
    gender: 'Male', // ✅ ADDED GENDER
    sss: '34-6789012-6',
    philhealth: '12-678901234-6',
    pagibig: '6789-0123-4567',
    tin: '678-901-234-006',
  },
  {
    id: 'U007',
    employeeId: 'U007', // ✅ Employee ID
    username: 'jeez',
    password: 'jeez123',
    fullName: 'jezz',
    firstName: 'Jezz',
    lastName: 'Mendoza',
    middleName: 'Torres',
    role: 'hr',
    email: 'jezz@gmail.com',
    department: 'Cashier',
    position: 'HR Assistant',
    branch: 'Meycauayan Main',
    biometricEnrolled: true,
    fingerEnrolled: 'Right Index Finger',
    status: 'active',
    employmentStatus: 'Regular',
    hireDate: '2026-03-05',
    lastLogin: '2024-12-06 08:00',
    createdDate: '2026-03-05',
    basicSalary: '16000', // ✅ ADDED SALARY
    gender: 'Female', // ✅ ADDED GENDER
    sss: '34-7890123-7',
    philhealth: '12-789012345-7',
    pagibig: '7890-1234-5678',
    tin: '789-012-345-007',
  },
  // ✅ NEW: Female employee in QA department for maternity leave testing
  {
    id: 'U008',
    employeeId: 'U008', // ✅ Employee ID
    username: 'maria',
    password: 'password',
    fullName: 'Maria Santos',
    firstName: 'Maria',
    lastName: 'Santos',
    middleName: 'Rivera',
    role: 'employee',
    email: 'maria.santos@fastservices.com',
    department: 'QA', // ✅ SAME DEPARTMENT AS SUPERVISOR U005
    position: 'Quality Assurance Analyst',
    branch: 'Meycauayan Main',
    biometricEnrolled: true,
    fingerEnrolled: 'Right Index Finger',
    status: 'active',
    employmentStatus: 'Regular',
    hireDate: '2026-06-15',
    lastLogin: '2024-12-12 08:00',
    createdDate: '2026-06-15',
    basicSalary: '20000', // ✅ ADDED SALARY
    gender: 'Female', // ✅ FEMALE - CAN FILE MATERNITY LEAVE
    soloParent: false, // ✅ NOT SOLO PARENT (can still file Normal/Cesarean)
    sss: '34-8901234-8',
    philhealth: '12-890123456-8',
    pagibig: '8901-2345-6789',
    tin: '890-123-456-008',
  },
  // ========== IT DEPARTMENT (9 more needed) ==========
  {
    id: 'U009', employeeId: 'U009', username: 'u009', password: 'password',
    fullName: 'Carlos Reyes', firstName: 'Carlos', lastName: 'Reyes', middleName: 'Santos',
    role: 'employee', email: 'carlos.reyes@fastservices.com', department: 'IT', position: 'IT Support',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2026-03-10', lastLogin: '2024-12-06 08:00',
    createdDate: '2026-03-10', basicSalary: '25000', gender: 'Male',
    sss: '34-9012345-9', philhealth: '12-901234567-9', pagibig: '9012-3456-7890', tin: '901-234-567-009',
  },
  {
    id: 'U010', employeeId: 'U010', username: 'u010', password: 'password',
    fullName: 'Patricia Cruz', firstName: 'Patricia', lastName: 'Cruz', middleName: 'Garcia',
    role: 'employee', email: 'patricia.cruz@fastservices.com', department: 'IT', position: 'Network Admin',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-04-15', lastLogin: '2024-12-06 08:15',
    createdDate: '2023-04-15', basicSalary: '28000', gender: 'Female',
    sss: '34-0123456-0', philhealth: '12-012345678-0', pagibig: '0123-4567-8901', tin: '012-345-678-010',
  },
  {
    id: 'U011', employeeId: 'U011', username: 'u011', password: 'password',
    fullName: 'Roberto Flores', firstName: 'Roberto', lastName: 'Flores', middleName: 'Ramos',
    role: 'employee', email: 'roberto.flores@fastservices.com', department: 'IT', position: 'Database Admin',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-05-20', lastLogin: '2024-12-06 08:30',
    createdDate: '2023-05-20', basicSalary: '30000', gender: 'Male',
    sss: '34-1234567-1', philhealth: '12-123456789-1', pagibig: '1234-5678-9012', tin: '123-456-789-011',
  },
  {
    id: 'U012', employeeId: 'U012', username: 'u012', password: 'password',
    fullName: 'Melissa Torres', firstName: 'Melissa', lastName: 'Torres', middleName: 'Mendoza',
    role: 'employee', email: 'melissa.torres@fastservices.com', department: 'IT', position: 'System Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-06-25', lastLogin: '2024-12-06 08:45',
    createdDate: '2023-06-25', basicSalary: '27000', gender: 'Female',
    sss: '34-2345678-2', philhealth: '12-234567890-2', pagibig: '2345-6789-0123', tin: '234-567-890-012',
  },
  {
    id: 'U013', employeeId: 'U013', username: 'u013', password: 'password',
    fullName: 'Daniel Pascual', firstName: 'Daniel', lastName: 'Pascual', middleName: 'Rivera',
    role: 'employee', email: 'daniel.pascual@fastservices.com', department: 'IT', position: 'IT Support',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-07-30', lastLogin: '2024-12-06 09:00',
    createdDate: '2023-07-30', basicSalary: '24000', gender: 'Male',
    sss: '34-3456789-3', philhealth: '12-345678901-3', pagibig: '3456-7890-1234', tin: '345-678-901-013',
  },
  {
    id: 'U014', employeeId: 'U014', username: 'u014', password: 'password',
    fullName: 'Angelica Bautista', firstName: 'Angelica', lastName: 'Bautista', middleName: 'Cruz',
    role: 'employee', email: 'angelica.bautista@fastservices.com', department: 'IT', position: 'Web Developer',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-08-05', lastLogin: '2024-12-06 09:15',
    createdDate: '2023-08-05', basicSalary: '32000', gender: 'Female',
    sss: '34-4567890-4', philhealth: '12-456789012-4', pagibig: '4567-8901-2345', tin: '456-789-012-014',
  },
  {
    id: 'U015', employeeId: 'U015', username: 'u015', password: 'password',
    fullName: 'Rafael Garcia', firstName: 'Rafael', lastName: 'Garcia', middleName: 'Santos',
    role: 'employee', email: 'rafael.garcia@fastservices.com', department: 'IT', position: 'IT Technician',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-09-10', lastLogin: '2024-12-06 09:30',
    createdDate: '2023-09-10', basicSalary: '23000', gender: 'Male',
    sss: '34-5678901-5', philhealth: '12-567890123-5', pagibig: '5678-9012-3456', tin: '567-890-123-015',
  },
  {
    id: 'U016', employeeId: 'U016', username: 'u016', password: 'password',
    fullName: 'Sophia Mercado', firstName: 'Sophia', lastName: 'Mercado', middleName: 'Reyes',
    role: 'employee', email: 'sophia.mercado@fastservices.com', department: 'IT', position: 'Help Desk',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-10-15', lastLogin: '2024-12-06 09:45',
    createdDate: '2023-10-15', basicSalary: '22000', gender: 'Female',
    sss: '34-6789012-6', philhealth: '12-678901234-6', pagibig: '6789-0123-4567', tin: '678-901-234-016',
  },
  {
    id: 'U017', employeeId: 'U017', username: 'u017', password: 'password',
    fullName: 'Vincent Domingo', firstName: 'Vincent', lastName: 'Domingo', middleName: 'Torres',
    role: 'employee', email: 'vincent.domingo@fastservices.com', department: 'IT', position: 'Security Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-11-20', lastLogin: '2024-12-06 10:00',
    createdDate: '2023-11-20', basicSalary: '29000', gender: 'Male',
    sss: '34-7890123-7', philhealth: '12-789012345-7', pagibig: '7890-1234-5678', tin: '789-012-345-017',
  },
  // ========== OPERATION DEPARTMENT (29 more needed) ==========
  {
    id: 'U018', employeeId: 'U018', username: 'u018', password: 'password',
    fullName: 'Ramon Silva', firstName: 'Ramon', lastName: 'Silva', middleName: 'Cruz',
    role: 'employee', email: 'ramon.silva@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-01-15', lastLogin: '2024-12-06 08:00',
    createdDate: '2023-01-15', basicSalary: '18000', gender: 'Male',
    sss: '34-8901234-8', philhealth: '12-890123456-8', pagibig: '8901-2345-6789', tin: '890-123-456-018',
  },
  {
    id: 'U019', employeeId: 'U019', username: 'u019', password: 'password',
    fullName: 'Linda Morales', firstName: 'Linda', lastName: 'Morales', middleName: 'Garcia',
    role: 'employee', email: 'linda.morales@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-02-20', lastLogin: '2024-12-06 08:15',
    createdDate: '2023-02-20', basicSalary: '18000', gender: 'Female',
    sss: '34-9012345-9', philhealth: '12-901234567-9', pagibig: '9012-3456-7890', tin: '901-234-567-019',
  },
  {
    id: 'U020', employeeId: 'U020', username: 'u020', password: 'password',
    fullName: 'Alberto Ramos', firstName: 'Alberto', lastName: 'Ramos', middleName: 'Santos',
    role: 'employee', email: 'alberto.ramos@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-03-05', lastLogin: '2024-12-06 08:30',
    createdDate: '2023-03-05', basicSalary: '18000', gender: 'Male',
    sss: '34-0123456-0', philhealth: '12-012345678-0', pagibig: '0123-4567-8901', tin: '012-345-678-020',
  },
  {
    id: 'U021', employeeId: 'U021', username: 'u021', password: 'password',
    fullName: 'Rosa Fernandez', firstName: 'Rosa', lastName: 'Fernandez', middleName: 'Reyes',
    role: 'employee', email: 'rosa.fernandez@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-04-10', lastLogin: '2024-12-06 08:45',
    createdDate: '2023-04-10', basicSalary: '18000', gender: 'Female',
    sss: '34-1234567-1', philhealth: '12-123456789-1', pagibig: '1234-5678-9012', tin: '123-456-789-021',
  },
  {
    id: 'U022', employeeId: 'U022', username: 'u022', password: 'password',
    fullName: 'Miguel Castillo', firstName: 'Miguel', lastName: 'Castillo', middleName: 'Torres',
    role: 'employee', email: 'miguel.castillo@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-05-15', lastLogin: '2024-12-06 09:00',
    createdDate: '2023-05-15', basicSalary: '18000', gender: 'Male',
    sss: '34-2345678-2', philhealth: '12-234567890-2', pagibig: '2345-6789-0123', tin: '234-567-890-022',
  },
  {
    id: 'U023', employeeId: 'U023', username: 'u023', password: 'password',
    fullName: 'Carmen Reyes', firstName: 'Carmen', lastName: 'Reyes', middleName: 'Cruz',
    role: 'employee', email: 'carmen.reyes@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-06-20', lastLogin: '2024-12-06 09:15',
    createdDate: '2023-06-20', basicSalary: '18000', gender: 'Female',
    sss: '34-3456789-3', philhealth: '12-345678901-3', pagibig: '3456-7890-1234', tin: '345-678-901-023',
  },
  {
    id: 'U024', employeeId: 'U024', username: 'u024', password: 'password',
    fullName: 'Eduardo Mendoza', firstName: 'Eduardo', lastName: 'Mendoza', middleName: 'Santos',
    role: 'employee', email: 'eduardo.mendoza@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-07-25', lastLogin: '2024-12-06 09:30',
    createdDate: '2023-07-25', basicSalary: '18000', gender: 'Male',
    sss: '34-4567890-4', philhealth: '12-456789012-4', pagibig: '4567-8901-2345', tin: '456-789-012-024',
  },
  {
    id: 'U025', employeeId: 'U025', username: 'u025', password: 'password',
    fullName: 'Teresa Gonzales', firstName: 'Teresa', lastName: 'Gonzales', middleName: 'Garcia',
    role: 'employee', email: 'teresa.gonzales@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-08-30', lastLogin: '2024-12-06 09:45',
    createdDate: '2023-08-30', basicSalary: '18000', gender: 'Female',
    sss: '34-5678901-5', philhealth: '12-567890123-5', pagibig: '5678-9012-3456', tin: '567-890-123-025',
  },
  {
    id: 'U026', employeeId: 'U026', username: 'u026', password: 'password',
    fullName: 'Fernando Rivera', firstName: 'Fernando', lastName: 'Rivera', middleName: 'Ramos',
    role: 'employee', email: 'fernando.rivera@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-09-05', lastLogin: '2024-12-06 10:00',
    createdDate: '2023-09-05', basicSalary: '18000', gender: 'Male',
    sss: '34-6789012-6', philhealth: '12-678901234-6', pagibig: '6789-0123-4567', tin: '678-901-234-026',
  },
  {
    id: 'U027', employeeId: 'U027', username: 'u027', password: 'password',
    fullName: 'Gloria Santos', firstName: 'Gloria', lastName: 'Santos', middleName: 'Torres',
    role: 'employee', email: 'gloria.santos@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-10-10', lastLogin: '2024-12-06 10:15',
    createdDate: '2023-10-10', basicSalary: '18000', gender: 'Female',
    sss: '34-7890123-7', philhealth: '12-789012345-7', pagibig: '7890-1234-5678', tin: '789-012-345-027',
  },
  {
    id: 'U028', employeeId: 'U028', username: 'u028', password: 'password',
    fullName: 'Hector Cruz', firstName: 'Hector', lastName: 'Cruz', middleName: 'Reyes',
    role: 'employee', email: 'hector.cruz@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-11-15', lastLogin: '2024-12-06 10:30',
    createdDate: '2023-11-15', basicSalary: '18000', gender: 'Male',
    sss: '34-8901234-8', philhealth: '12-890123456-8', pagibig: '8901-2345-6789', tin: '890-123-456-028',
  },
  {
    id: 'U029', employeeId: 'U029', username: 'u029', password: 'password',
    fullName: 'Irene Dela Cruz', firstName: 'Irene', lastName: 'Dela Cruz', middleName: 'Santos',
    role: 'employee', email: 'irene.delacruz@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-12-20', lastLogin: '2024-12-06 10:45',
    createdDate: '2023-12-20', basicSalary: '18000', gender: 'Female',
    sss: '34-9012345-9', philhealth: '12-901234567-9', pagibig: '9012-3456-7890', tin: '901-234-567-029',
  },
  {
    id: 'U030', employeeId: 'U030', username: 'u030', password: 'password',
    fullName: 'Jorge Pascual', firstName: 'Jorge', lastName: 'Pascual', middleName: 'Garcia',
    role: 'employee', email: 'jorge.pascual@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-01-05', lastLogin: '2024-12-06 11:00',
    createdDate: '2024-01-05', basicSalary: '18000', gender: 'Male',
    sss: '34-0123456-0', philhealth: '12-012345678-0', pagibig: '0123-4567-8901', tin: '012-345-678-030',
  },
  {
    id: 'U031', employeeId: 'U031', username: 'u031', password: 'password',
    fullName: 'Kristina Bautista', firstName: 'Kristina', lastName: 'Bautista', middleName: 'Ramos',
    role: 'employee', email: 'kristina.bautista@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-02-10', lastLogin: '2024-12-06 11:15',
    createdDate: '2024-02-10', basicSalary: '18000', gender: 'Female',
    sss: '34-1234567-1', philhealth: '12-123456789-1', pagibig: '1234-5678-9012', tin: '123-456-789-031',
  },
  {
    id: 'U032', employeeId: 'U032', username: 'u032', password: 'password',
    fullName: 'Lorenzo Garcia', firstName: 'Lorenzo', lastName: 'Garcia', middleName: 'Torres',
    role: 'employee', email: 'lorenzo.garcia@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-03-15', lastLogin: '2024-12-06 11:30',
    createdDate: '2024-03-15', basicSalary: '18000', gender: 'Male',
    sss: '34-2345678-2', philhealth: '12-234567890-2', pagibig: '2345-6789-0123', tin: '234-567-890-032',
  },
  {
    id: 'U033', employeeId: 'U033', username: 'u033', password: 'password',
    fullName: 'Monica Mercado', firstName: 'Monica', lastName: 'Mercado', middleName: 'Cruz',
    role: 'employee', email: 'monica.mercado@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-04-20', lastLogin: '2024-12-06 11:45',
    createdDate: '2024-04-20', basicSalary: '18000', gender: 'Female',
    sss: '34-3456789-3', philhealth: '12-345678901-3', pagibig: '3456-7890-1234', tin: '345-678-901-033',
  },
  {
    id: 'U034', employeeId: 'U034', username: 'u034', password: 'password',
    fullName: 'Nicolas Flores', firstName: 'Nicolas', lastName: 'Flores', middleName: 'Santos',
    role: 'employee', email: 'nicolas.flores@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-05-25', lastLogin: '2024-12-06 12:00',
    createdDate: '2024-05-25', basicSalary: '18000', gender: 'Male',
    sss: '34-4567890-4', philhealth: '12-456789012-4', pagibig: '4567-8901-2345', tin: '456-789-012-034',
  },
  {
    id: 'U035', employeeId: 'U035', username: 'u035', password: 'password',
    fullName: 'Olivia Reyes', firstName: 'Olivia', lastName: 'Reyes', middleName: 'Garcia',
    role: 'employee', email: 'olivia.reyes@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-06-30', lastLogin: '2024-12-06 12:15',
    createdDate: '2024-06-30', basicSalary: '18000', gender: 'Female',
    sss: '34-5678901-5', philhealth: '12-567890123-5', pagibig: '5678-9012-3456', tin: '567-890-123-035',
  },
  {
    id: 'U036', employeeId: 'U036', username: 'u036', password: 'password',
    fullName: 'Pablo Domingo', firstName: 'Pablo', lastName: 'Domingo', middleName: 'Ramos',
    role: 'employee', email: 'pablo.domingo@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-07-05', lastLogin: '2024-12-06 12:30',
    createdDate: '2024-07-05', basicSalary: '18000', gender: 'Male',
    sss: '34-6789012-6', philhealth: '12-678901234-6', pagibig: '6789-0123-4567', tin: '678-901-234-036',
  },
  {
    id: 'U037', employeeId: 'U037', username: 'u037', password: 'password',
    fullName: 'Queenie Silva', firstName: 'Queenie', lastName: 'Silva', middleName: 'Torres',
    role: 'employee', email: 'queenie.silva@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-08-10', lastLogin: '2024-12-06 12:45',
    createdDate: '2024-08-10', basicSalary: '18000', gender: 'Female',
    sss: '34-7890123-7', philhealth: '12-789012345-7', pagibig: '7890-1234-5678', tin: '789-012-345-037',
  },
  {
    id: 'U038', employeeId: 'U038', username: 'u038', password: 'password',
    fullName: 'Ricardo Morales', firstName: 'Ricardo', lastName: 'Morales', middleName: 'Cruz',
    role: 'employee', email: 'ricardo.morales@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-09-15', lastLogin: '2024-12-06 13:00',
    createdDate: '2024-09-15', basicSalary: '18000', gender: 'Male',
    sss: '34-8901234-8', philhealth: '12-890123456-8', pagibig: '8901-2345-6789', tin: '890-123-456-038',
  },
  {
    id: 'U039', employeeId: 'U039', username: 'u039', password: 'password',
    fullName: 'Sandra Fernandez', firstName: 'Sandra', lastName: 'Fernandez', middleName: 'Santos',
    role: 'employee', email: 'sandra.fernandez@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-10-20', lastLogin: '2024-12-06 13:15',
    createdDate: '2024-10-20', basicSalary: '18000', gender: 'Female',
    sss: '34-9012345-9', philhealth: '12-901234567-9', pagibig: '9012-3456-7890', tin: '901-234-567-039',
  },
  {
    id: 'U040', employeeId: 'U040', username: 'u040', password: 'password',
    fullName: 'Teodoro Castillo', firstName: 'Teodoro', lastName: 'Castillo', middleName: 'Garcia',
    role: 'employee', email: 'teodoro.castillo@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-11-25', lastLogin: '2024-12-06 13:30',
    createdDate: '2024-11-25', basicSalary: '18000', gender: 'Male',
    sss: '34-0123456-0', philhealth: '12-012345678-0', pagibig: '0123-4567-8901', tin: '012-345-678-040',
  },
  {
    id: 'U041', employeeId: 'U041', username: 'u041', password: 'password',
    fullName: 'Ursula Gonzales', firstName: 'Ursula', lastName: 'Gonzales', middleName: 'Ramos',
    role: 'employee', email: 'ursula.gonzales@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-01-10', lastLogin: '2024-12-06 13:45',
    createdDate: '2023-01-10', basicSalary: '18000', gender: 'Female',
    sss: '34-1234567-1', philhealth: '12-123456789-1', pagibig: '1234-5678-9012', tin: '123-456-789-041',
  },
  {
    id: 'U042', employeeId: 'U042', username: 'u042', password: 'password',
    fullName: 'Victor Rivera', firstName: 'Victor', lastName: 'Rivera', middleName: 'Torres',
    role: 'employee', email: 'victor.rivera@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-02-15', lastLogin: '2024-12-06 14:00',
    createdDate: '2023-02-15', basicSalary: '18000', gender: 'Male',
    sss: '34-2345678-2', philhealth: '12-234567890-2', pagibig: '2345-6789-0123', tin: '234-567-890-042',
  },
  {
    id: 'U043', employeeId: 'U043', username: 'u043', password: 'password',
    fullName: 'Wilma Santos', firstName: 'Wilma', lastName: 'Santos', middleName: 'Cruz',
    role: 'employee', email: 'wilma.santos@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-03-20', lastLogin: '2024-12-06 14:15',
    createdDate: '2023-03-20', basicSalary: '18000', gender: 'Female',
    sss: '34-3456789-3', philhealth: '12-345678901-3', pagibig: '3456-7890-1234', tin: '345-678-901-043',
  },
  {
    id: 'U044', employeeId: 'U044', username: 'u044', password: 'password',
    fullName: 'Xavier Mendoza', firstName: 'Xavier', lastName: 'Mendoza', middleName: 'Santos',
    role: 'employee', email: 'xavier.mendoza@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-04-25', lastLogin: '2024-12-06 14:30',
    createdDate: '2023-04-25', basicSalary: '18000', gender: 'Male',
    sss: '34-4567890-4', philhealth: '12-456789012-4', pagibig: '4567-8901-2345', tin: '456-789-012-044',
  },
  {
    id: 'U045', employeeId: 'U045', username: 'u045', password: 'password',
    fullName: 'Yolanda Reyes', firstName: 'Yolanda', lastName: 'Reyes', middleName: 'Garcia',
    role: 'employee', email: 'yolanda.reyes@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-05-30', lastLogin: '2024-12-06 14:45',
    createdDate: '2023-05-30', basicSalary: '18000', gender: 'Female',
    sss: '34-5678901-5', philhealth: '12-567890123-5', pagibig: '5678-9012-3456', tin: '567-890-123-045',
  },
  {
    id: 'U046', employeeId: 'U046', username: 'u046', password: 'password',
    fullName: 'Zachary Cruz', firstName: 'Zachary', lastName: 'Cruz', middleName: 'Ramos',
    role: 'employee', email: 'zachary.cruz@fastservices.com', department: 'Operation', position: 'Operation Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-06-05', lastLogin: '2024-12-06 15:00',
    createdDate: '2023-06-05', basicSalary: '18000', gender: 'Male',
    sss: '34-6789012-6', philhealth: '12-678901234-6', pagibig: '6789-0123-4567', tin: '678-901-234-046',
  },
  // ========== CASHIER DEPARTMENT (8 more needed) ==========
  {
    id: 'U047', employeeId: 'U047', username: 'u047', password: 'password',
    fullName: 'Andrea Bautista', firstName: 'Andrea', lastName: 'Bautista', middleName: 'Torres',
    role: 'employee', email: 'andrea.bautista@fastservices.com', department: 'Cashier', position: 'Cashier',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-07-10', lastLogin: '2024-12-06 08:00',
    createdDate: '2023-07-10', basicSalary: '15000', gender: 'Female',
    sss: '34-7890123-7', philhealth: '12-789012345-7', pagibig: '7890-1234-5678', tin: '789-012-345-047',
  },
  {
    id: 'U048', employeeId: 'U048', username: 'u048', password: 'password',
    fullName: 'Benjamin Garcia', firstName: 'Benjamin', lastName: 'Garcia', middleName: 'Cruz',
    role: 'employee', email: 'benjamin.garcia@fastservices.com', department: 'Cashier', position: 'Cashier',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-08-15', lastLogin: '2024-12-06 08:15',
    createdDate: '2023-08-15', basicSalary: '15000', gender: 'Male',
    sss: '34-8901234-8', philhealth: '12-890123456-8', pagibig: '8901-2345-6789', tin: '890-123-456-048',
  },
  {
    id: 'U049', employeeId: 'U049', username: 'u049', password: 'password',
    fullName: 'Cynthia Mercado', firstName: 'Cynthia', lastName: 'Mercado', middleName: 'Santos',
    role: 'employee', email: 'cynthia.mercado@fastservices.com', department: 'Cashier', position: 'Cashier',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-09-20', lastLogin: '2024-12-06 08:30',
    createdDate: '2023-09-20', basicSalary: '15000', gender: 'Female',
    sss: '34-9012345-9', philhealth: '12-901234567-9', pagibig: '9012-3456-7890', tin: '901-234-567-049',
  },
  {
    id: 'U050', employeeId: 'U050', username: 'u050', password: 'password',
    fullName: 'Dennis Flores', firstName: 'Dennis', lastName: 'Flores', middleName: 'Garcia',
    role: 'employee', email: 'dennis.flores@fastservices.com', department: 'Cashier', position: 'Cashier',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-10-25', lastLogin: '2024-12-06 08:45',
    createdDate: '2023-10-25', basicSalary: '15000', gender: 'Male',
    sss: '34-0123456-0', philhealth: '12-012345678-0', pagibig: '0123-4567-8901', tin: '012-345-678-050',
  },
  {
    id: 'U051', employeeId: 'U051', username: 'u051', password: 'password',
    fullName: 'Elena Reyes', firstName: 'Elena', lastName: 'Reyes', middleName: 'Ramos',
    role: 'employee', email: 'elena.reyes@fastservices.com', department: 'Cashier', position: 'Cashier',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-11-30', lastLogin: '2024-12-06 09:00',
    createdDate: '2023-11-30', basicSalary: '15000', gender: 'Female',
    sss: '34-1234567-1', philhealth: '12-123456789-1', pagibig: '1234-5678-9012', tin: '123-456-789-051',
  },
  {
    id: 'U052', employeeId: 'U052', username: 'u052', password: 'password',
    fullName: 'Francis Cruz', firstName: 'Francis', lastName: 'Cruz', middleName: 'Torres',
    role: 'employee', email: 'francis.cruz@fastservices.com', department: 'Cashier', position: 'Cashier',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-01-05', lastLogin: '2024-12-06 09:15',
    createdDate: '2024-01-05', basicSalary: '15000', gender: 'Male',
    sss: '34-2345678-2', philhealth: '12-234567890-2', pagibig: '2345-6789-0123', tin: '234-567-890-052',
  },
  {
    id: 'U053', employeeId: 'U053', username: 'u053', password: 'password',
    fullName: 'Gemma Domingo', firstName: 'Gemma', lastName: 'Domingo', middleName: 'Cruz',
    role: 'employee', email: 'gemma.domingo@fastservices.com', department: 'Cashier', position: 'Cashier',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-02-10', lastLogin: '2024-12-06 09:30',
    createdDate: '2024-02-10', basicSalary: '15000', gender: 'Female',
    sss: '34-3456789-3', philhealth: '12-345678901-3', pagibig: '3456-7890-1234', tin: '345-678-901-053',
  },
  {
    id: 'U054', employeeId: 'U054', username: 'u054', password: 'password',
    fullName: 'Henry Silva', firstName: 'Henry', lastName: 'Silva', middleName: 'Santos',
    role: 'employee', email: 'henry.silva@fastservices.com', department: 'Cashier', position: 'Cashier',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-03-15', lastLogin: '2024-12-06 09:45',
    createdDate: '2024-03-15', basicSalary: '15000', gender: 'Male',
    sss: '34-4567890-4', philhealth: '12-456789012-4', pagibig: '4567-8901-2345', tin: '456-789-012-054',
  },
  // ========== ADMIN DEPARTMENT (19 more needed) ==========
  {
    id: 'U055', employeeId: 'U055', username: 'u055', password: 'password',
    fullName: 'Isabel Morales', firstName: 'Isabel', lastName: 'Morales', middleName: 'Garcia',
    role: 'employee', email: 'isabel.morales@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-04-20', lastLogin: '2024-12-06 08:00',
    createdDate: '2023-04-20', basicSalary: '20000', gender: 'Female',
    sss: '34-5678901-5', philhealth: '12-567890123-5', pagibig: '5678-9012-3456', tin: '567-890-123-055',
  },
  {
    id: 'U056', employeeId: 'U056', username: 'u056', password: 'password',
    fullName: 'Julian Fernandez', firstName: 'Julian', lastName: 'Fernandez', middleName: 'Ramos',
    role: 'employee', email: 'julian.fernandez@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-05-25', lastLogin: '2024-12-06 08:15',
    createdDate: '2023-05-25', basicSalary: '20000', gender: 'Male',
    sss: '34-6789012-6', philhealth: '12-678901234-6', pagibig: '6789-0123-4567', tin: '678-901-234-056',
  },
  {
    id: 'U057', employeeId: 'U057', username: 'u057', password: 'password',
    fullName: 'Katherine Castillo', firstName: 'Katherine', lastName: 'Castillo', middleName: 'Torres',
    role: 'employee', email: 'katherine.castillo@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-06-30', lastLogin: '2024-12-06 08:30',
    createdDate: '2023-06-30', basicSalary: '20000', gender: 'Female',
    sss: '34-7890123-7', philhealth: '12-789012345-7', pagibig: '7890-1234-5678', tin: '789-012-345-057',
  },
  {
    id: 'U058', employeeId: 'U058', username: 'u058', password: 'password',
    fullName: 'Leonardo Gonzales', firstName: 'Leonardo', lastName: 'Gonzales', middleName: 'Cruz',
    role: 'employee', email: 'leonardo.gonzales@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-08-05', lastLogin: '2024-12-06 08:45',
    createdDate: '2023-08-05', basicSalary: '20000', gender: 'Male',
    sss: '34-8901234-8', philhealth: '12-890123456-8', pagibig: '8901-2345-6789', tin: '890-123-456-058',
  },
  {
    id: 'U059', employeeId: 'U059', username: 'u059', password: 'password',
    fullName: 'Margarita Rivera', firstName: 'Margarita', lastName: 'Rivera', middleName: 'Santos',
    role: 'employee', email: 'margarita.rivera@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-09-10', lastLogin: '2024-12-06 09:00',
    createdDate: '2023-09-10', basicSalary: '20000', gender: 'Female',
    sss: '34-9012345-9', philhealth: '12-901234567-9', pagibig: '9012-3456-7890', tin: '901-234-567-059',
  },
  {
    id: 'U060', employeeId: 'U060', username: 'u060', password: 'password',
    fullName: 'Nathaniel Santos', firstName: 'Nathaniel', lastName: 'Santos', middleName: 'Garcia',
    role: 'employee', email: 'nathaniel.santos@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-10-15', lastLogin: '2024-12-06 09:15',
    createdDate: '2023-10-15', basicSalary: '20000', gender: 'Male',
    sss: '34-0123456-0', philhealth: '12-012345678-0', pagibig: '0123-4567-8901', tin: '012-345-678-060',
  },
  {
    id: 'U061', employeeId: 'U061', username: 'u061', password: 'password',
    fullName: 'Ophelia Cruz', firstName: 'Ophelia', lastName: 'Cruz', middleName: 'Ramos',
    role: 'employee', email: 'ophelia.cruz@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-11-20', lastLogin: '2024-12-06 09:30',
    createdDate: '2023-11-20', basicSalary: '20000', gender: 'Female',
    sss: '34-1234567-1', philhealth: '12-123456789-1', pagibig: '1234-5678-9012', tin: '123-456-789-061',
  },
  {
    id: 'U062', employeeId: 'U062', username: 'u062', password: 'password',
    fullName: 'Pedro Reyes', firstName: 'Pedro', lastName: 'Reyes', middleName: 'Torres',
    role: 'employee', email: 'pedro.reyes@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-12-25', lastLogin: '2024-12-06 09:45',
    createdDate: '2023-12-25', basicSalary: '20000', gender: 'Male',
    sss: '34-2345678-2', philhealth: '12-234567890-2', pagibig: '2345-6789-0123', tin: '234-567-890-062',
  },
  {
    id: 'U063', employeeId: 'U063', username: 'u063', password: 'password',
    fullName: 'Quiana Mendoza', firstName: 'Quiana', lastName: 'Mendoza', middleName: 'Cruz',
    role: 'employee', email: 'quiana.mendoza@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-01-30', lastLogin: '2024-12-06 10:00',
    createdDate: '2024-01-30', basicSalary: '20000', gender: 'Female',
    sss: '34-3456789-3', philhealth: '12-345678901-3', pagibig: '3456-7890-1234', tin: '345-678-901-063',
  },
  {
    id: 'U064', employeeId: 'U064', username: 'u064', password: 'password',
    fullName: 'Rodrigo Bautista', firstName: 'Rodrigo', lastName: 'Bautista', middleName: 'Santos',
    role: 'employee', email: 'rodrigo.bautista@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-03-05', lastLogin: '2024-12-06 10:15',
    createdDate: '2024-03-05', basicSalary: '20000', gender: 'Male',
    sss: '34-4567890-4', philhealth: '12-456789012-4', pagibig: '4567-8901-2345', tin: '456-789-012-064',
  },
  {
    id: 'U065', employeeId: 'U065', username: 'u065', password: 'password',
    fullName: 'Sabrina Garcia', firstName: 'Sabrina', lastName: 'Garcia', middleName: 'Garcia',
    role: 'employee', email: 'sabrina.garcia@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-04-10', lastLogin: '2024-12-06 10:30',
    createdDate: '2024-04-10', basicSalary: '20000', gender: 'Female',
    sss: '34-5678901-5', philhealth: '12-567890123-5', pagibig: '5678-9012-3456', tin: '567-890-123-065',
  },
  {
    id: 'U066', employeeId: 'U066', username: 'u066', password: 'password',
    fullName: 'Tomas Mercado', firstName: 'Tomas', lastName: 'Mercado', middleName: 'Ramos',
    role: 'employee', email: 'tomas.mercado@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-05-15', lastLogin: '2024-12-06 10:45',
    createdDate: '2024-05-15', basicSalary: '20000', gender: 'Male',
    sss: '34-6789012-6', philhealth: '12-678901234-6', pagibig: '6789-0123-4567', tin: '678-901-234-066',
  },
  {
    id: 'U067', employeeId: 'U067', username: 'u067', password: 'password',
    fullName: 'Vanessa Flores', firstName: 'Vanessa', lastName: 'Flores', middleName: 'Torres',
    role: 'employee', email: 'vanessa.flores@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-06-20', lastLogin: '2024-12-06 11:00',
    createdDate: '2024-06-20', basicSalary: '20000', gender: 'Female',
    sss: '34-7890123-7', philhealth: '12-789012345-7', pagibig: '7890-1234-5678', tin: '789-012-345-067',
  },
  {
    id: 'U068', employeeId: 'U068', username: 'u068', password: 'password',
    fullName: 'Walter Reyes', firstName: 'Walter', lastName: 'Reyes', middleName: 'Cruz',
    role: 'employee', email: 'walter.reyes@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-07-25', lastLogin: '2024-12-06 11:15',
    createdDate: '2024-07-25', basicSalary: '20000', gender: 'Male',
    sss: '34-8901234-8', philhealth: '12-890123456-8', pagibig: '8901-2345-6789', tin: '890-123-456-068',
  },
  {
    id: 'U069', employeeId: 'U069', username: 'u069', password: 'password',
    fullName: 'Ximena Cruz', firstName: 'Ximena', lastName: 'Cruz', middleName: 'Santos',
    role: 'employee', email: 'ximena.cruz@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-08-30', lastLogin: '2024-12-06 11:30',
    createdDate: '2024-08-30', basicSalary: '20000', gender: 'Female',
    sss: '34-9012345-9', philhealth: '12-901234567-9', pagibig: '9012-3456-7890', tin: '901-234-567-069',
  },
  {
    id: 'U070', employeeId: 'U070', username: 'u070', password: 'password',
    fullName: 'Ygor Domingo', firstName: 'Ygor', lastName: 'Domingo', middleName: 'Garcia',
    role: 'employee', email: 'ygor.domingo@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-10-05', lastLogin: '2024-12-06 11:45',
    createdDate: '2024-10-05', basicSalary: '20000', gender: 'Male',
    sss: '34-0123456-0', philhealth: '12-012345678-0', pagibig: '0123-4567-8901', tin: '012-345-678-070',
  },
  {
    id: 'U071', employeeId: 'U071', username: 'u071', password: 'password',
    fullName: 'Zara Silva', firstName: 'Zara', lastName: 'Silva', middleName: 'Ramos',
    role: 'employee', email: 'zara.silva@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-11-10', lastLogin: '2024-12-06 12:00',
    createdDate: '2024-11-10', basicSalary: '20000', gender: 'Female',
    sss: '34-1234567-1', philhealth: '12-123456789-1', pagibig: '1234-5678-9012', tin: '123-456-789-071',
  },
  {
    id: 'U072', employeeId: 'U072', username: 'u072', password: 'password',
    fullName: 'Adrian Morales', firstName: 'Adrian', lastName: 'Morales', middleName: 'Torres',
    role: 'employee', email: 'adrian.morales@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-02-15', lastLogin: '2024-12-06 12:15',
    createdDate: '2023-02-15', basicSalary: '20000', gender: 'Male',
    sss: '34-2345678-2', philhealth: '12-234567890-2', pagibig: '2345-6789-0123', tin: '234-567-890-072',
  },
  {
    id: 'U073', employeeId: 'U073', username: 'u073', password: 'password',
    fullName: 'Beatriz Fernandez', firstName: 'Beatriz', lastName: 'Fernandez', middleName: 'Cruz',
    role: 'employee', email: 'beatriz.fernandez@fastservices.com', department: 'Admin', position: 'Admin Staff',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-03-20', lastLogin: '2024-12-06 12:30',
    createdDate: '2023-03-20', basicSalary: '20000', gender: 'Female',
    sss: '34-3456789-3', philhealth: '12-345678901-3', pagibig: '3456-7890-1234', tin: '345-678-901-073',
  },
  // ========== QA DEPARTMENT (27 more needed) ==========
  {
    id: 'U074', employeeId: 'U074', username: 'u074', password: 'password',
    fullName: 'Cesar Castillo', firstName: 'Cesar', lastName: 'Castillo', middleName: 'Santos',
    role: 'employee', email: 'cesar.castillo@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-04-25', lastLogin: '2024-12-06 08:00',
    createdDate: '2023-04-25', basicSalary: '22000', gender: 'Male',
    sss: '34-4567890-4', philhealth: '12-456789012-4', pagibig: '4567-8901-2345', tin: '456-789-012-074',
  },
  {
    id: 'U075', employeeId: 'U075', username: 'u075', password: 'password',
    fullName: 'Diana Gonzales', firstName: 'Diana', lastName: 'Gonzales', middleName: 'Garcia',
    role: 'employee', email: 'diana.gonzales@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-05-30', lastLogin: '2024-12-06 08:15',
    createdDate: '2023-05-30', basicSalary: '22000', gender: 'Female',
    sss: '34-5678901-5', philhealth: '12-567890123-5', pagibig: '5678-9012-3456', tin: '567-890-123-075',
  },
  {
    id: 'U076', employeeId: 'U076', username: 'u076', password: 'password',
    fullName: 'Emilio Rivera', firstName: 'Emilio', lastName: 'Rivera', middleName: 'Ramos',
    role: 'employee', email: 'emilio.rivera@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-07-05', lastLogin: '2024-12-06 08:30',
    createdDate: '2023-07-05', basicSalary: '22000', gender: 'Male',
    sss: '34-6789012-6', philhealth: '12-678901234-6', pagibig: '6789-0123-4567', tin: '678-901-234-076',
  },
  {
    id: 'U077', employeeId: 'U077', username: 'u077', password: 'password',
    fullName: 'Felicia Santos', firstName: 'Felicia', lastName: 'Santos', middleName: 'Torres',
    role: 'employee', email: 'felicia.santos@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-08-10', lastLogin: '2024-12-06 08:45',
    createdDate: '2023-08-10', basicSalary: '22000', gender: 'Female',
    sss: '34-7890123-7', philhealth: '12-789012345-7', pagibig: '7890-1234-5678', tin: '789-012-345-077',
  },
  {
    id: 'U078', employeeId: 'U078', username: 'u078', password: 'password',
    fullName: 'Gabriel Cruz', firstName: 'Gabriel', lastName: 'Cruz', middleName: 'Cruz',
    role: 'employee', email: 'gabriel.cruz@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-09-15', lastLogin: '2024-12-06 09:00',
    createdDate: '2023-09-15', basicSalary: '22000', gender: 'Male',
    sss: '34-8901234-8', philhealth: '12-890123456-8', pagibig: '8901-2345-6789', tin: '890-123-456-078',
  },
  {
    id: 'U079', employeeId: 'U079', username: 'u079', password: 'password',
    fullName: 'Helena Reyes', firstName: 'Helena', lastName: 'Reyes', middleName: 'Santos',
    role: 'employee', email: 'helena.reyes@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-10-20', lastLogin: '2024-12-06 09:15',
    createdDate: '2023-10-20', basicSalary: '22000', gender: 'Female',
    sss: '34-9012345-9', philhealth: '12-901234567-9', pagibig: '9012-3456-7890', tin: '901-234-567-079',
  },
  {
    id: 'U080', employeeId: 'U080', username: 'u080', password: 'password',
    fullName: 'Ivan Mendoza', firstName: 'Ivan', lastName: 'Mendoza', middleName: 'Garcia',
    role: 'employee', email: 'ivan.mendoza@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-11-25', lastLogin: '2024-12-06 09:30',
    createdDate: '2023-11-25', basicSalary: '22000', gender: 'Male',
    sss: '34-0123456-0', philhealth: '12-012345678-0', pagibig: '0123-4567-8901', tin: '012-345-678-080',
  },
  {
    id: 'U081', employeeId: 'U081', username: 'u081', password: 'password',
    fullName: 'Jasmine Bautista', firstName: 'Jasmine', lastName: 'Bautista', middleName: 'Ramos',
    role: 'employee', email: 'jasmine.bautista@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-12-30', lastLogin: '2024-12-06 09:45',
    createdDate: '2023-12-30', basicSalary: '22000', gender: 'Female',
    sss: '34-1234567-1', philhealth: '12-123456789-1', pagibig: '1234-5678-9012', tin: '123-456-789-081',
  },
  {
    id: 'U082', employeeId: 'U082', username: 'u082', password: 'password',
    fullName: 'Kevin Garcia', firstName: 'Kevin', lastName: 'Garcia', middleName: 'Torres',
    role: 'employee', email: 'kevin.garcia@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-02-05', lastLogin: '2024-12-06 10:00',
    createdDate: '2024-02-05', basicSalary: '22000', gender: 'Male',
    sss: '34-2345678-2', philhealth: '12-234567890-2', pagibig: '2345-6789-0123', tin: '234-567-890-082',
  },
  {
    id: 'U083', employeeId: 'U083', username: 'u083', password: 'password',
    fullName: 'Lourdes Mercado', firstName: 'Lourdes', lastName: 'Mercado', middleName: 'Cruz',
    role: 'employee', email: 'lourdes.mercado@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-03-10', lastLogin: '2024-12-06 10:15',
    createdDate: '2024-03-10', basicSalary: '22000', gender: 'Female',
    sss: '34-3456789-3', philhealth: '12-345678901-3', pagibig: '3456-7890-1234', tin: '345-678-901-083',
  },
  {
    id: 'U084', employeeId: 'U084', username: 'u084', password: 'password',
    fullName: 'Manuel Flores', firstName: 'Manuel', lastName: 'Flores', middleName: 'Santos',
    role: 'employee', email: 'manuel.flores@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-04-15', lastLogin: '2024-12-06 10:30',
    createdDate: '2024-04-15', basicSalary: '22000', gender: 'Male',
    sss: '34-4567890-4', philhealth: '12-456789012-4', pagibig: '4567-8901-2345', tin: '456-789-012-084',
  },
  {
    id: 'U085', employeeId: 'U085', username: 'u085', password: 'password',
    fullName: 'Natalia Reyes', firstName: 'Natalia', lastName: 'Reyes', middleName: 'Garcia',
    role: 'employee', email: 'natalia.reyes@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-05-20', lastLogin: '2024-12-06 10:45',
    createdDate: '2024-05-20', basicSalary: '22000', gender: 'Female',
    sss: '34-5678901-5', philhealth: '12-567890123-5', pagibig: '5678-9012-3456', tin: '567-890-123-085',
  },
  {
    id: 'U086', employeeId: 'U086', username: 'u086', password: 'password',
    fullName: 'Oscar Cruz', firstName: 'Oscar', lastName: 'Cruz', middleName: 'Ramos',
    role: 'employee', email: 'oscar.cruz@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-06-25', lastLogin: '2024-12-06 11:00',
    createdDate: '2024-06-25', basicSalary: '22000', gender: 'Male',
    sss: '34-6789012-6', philhealth: '12-678901234-6', pagibig: '6789-0123-4567', tin: '678-901-234-086',
  },
  {
    id: 'U087', employeeId: 'U087', username: 'u087', password: 'password',
    fullName: 'Pamela Domingo', firstName: 'Pamela', lastName: 'Domingo', middleName: 'Torres',
    role: 'employee', email: 'pamela.domingo@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-07-30', lastLogin: '2024-12-06 11:15',
    createdDate: '2024-07-30', basicSalary: '22000', gender: 'Female',
    sss: '34-7890123-7', philhealth: '12-789012345-7', pagibig: '7890-1234-5678', tin: '789-012-345-087',
  },
  {
    id: 'U088', employeeId: 'U088', username: 'u088', password: 'password',
    fullName: 'Quincy Silva', firstName: 'Quincy', lastName: 'Silva', middleName: 'Cruz',
    role: 'employee', email: 'quincy.silva@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-09-05', lastLogin: '2024-12-06 11:30',
    createdDate: '2024-09-05', basicSalary: '22000', gender: 'Male',
    sss: '34-8901234-8', philhealth: '12-890123456-8', pagibig: '8901-2345-6789', tin: '890-123-456-088',
  },
  {
    id: 'U089', employeeId: 'U089', username: 'u089', password: 'password',
    fullName: 'Regina Morales', firstName: 'Regina', lastName: 'Morales', middleName: 'Santos',
    role: 'employee', email: 'regina.morales@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-10-10', lastLogin: '2024-12-06 11:45',
    createdDate: '2024-10-10', basicSalary: '22000', gender: 'Female',
    sss: '34-9012345-9', philhealth: '12-901234567-9', pagibig: '9012-3456-7890', tin: '901-234-567-089',
  },
  {
    id: 'U090', employeeId: 'U090', username: 'u090', password: 'password',
    fullName: 'Samuel Fernandez', firstName: 'Samuel', lastName: 'Fernandez', middleName: 'Garcia',
    role: 'employee', email: 'samuel.fernandez@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2024-11-15', lastLogin: '2024-12-06 12:00',
    createdDate: '2024-11-15', basicSalary: '22000', gender: 'Male',
    sss: '34-0123456-0', philhealth: '12-012345678-0', pagibig: '0123-4567-8901', tin: '012-345-678-090',
  },
  {
    id: 'U091', employeeId: 'U091', username: 'u091', password: 'password',
    fullName: 'Tanya Castillo', firstName: 'Tanya', lastName: 'Castillo', middleName: 'Ramos',
    role: 'employee', email: 'tanya.castillo@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-01-20', lastLogin: '2024-12-06 12:15',
    createdDate: '2023-01-20', basicSalary: '22000', gender: 'Female',
    sss: '34-1234567-1', philhealth: '12-123456789-1', pagibig: '1234-5678-9012', tin: '123-456-789-091',
  },
  {
    id: 'U092', employeeId: 'U092', username: 'u092', password: 'password',
    fullName: 'Ulysses Gonzales', firstName: 'Ulysses', lastName: 'Gonzales', middleName: 'Torres',
    role: 'employee', email: 'ulysses.gonzales@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-02-25', lastLogin: '2024-12-06 12:30',
    createdDate: '2023-02-25', basicSalary: '22000', gender: 'Male',
    sss: '34-2345678-2', philhealth: '12-234567890-2', pagibig: '2345-6789-0123', tin: '234-567-890-092',
  },
  {
    id: 'U093', employeeId: 'U093', username: 'u093', password: 'password',
    fullName: 'Valerie Rivera', firstName: 'Valerie', lastName: 'Rivera', middleName: 'Cruz',
    role: 'employee', email: 'valerie.rivera@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-04-01', lastLogin: '2024-12-06 12:45',
    createdDate: '2023-04-01', basicSalary: '22000', gender: 'Female',
    sss: '34-3456789-3', philhealth: '12-345678901-3', pagibig: '3456-7890-1234', tin: '345-678-901-093',
  },
  {
    id: 'U094', employeeId: 'U094', username: 'u094', password: 'password',
    fullName: 'William Santos', firstName: 'William', lastName: 'Santos', middleName: 'Santos',
    role: 'employee', email: 'william.santos@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-05-05', lastLogin: '2024-12-06 13:00',
    createdDate: '2023-05-05', basicSalary: '22000', gender: 'Male',
    sss: '34-4567890-4', philhealth: '12-456789012-4', pagibig: '4567-8901-2345', tin: '456-789-012-094',
  },
  {
    id: 'U095', employeeId: 'U095', username: 'u095', password: 'password',
    fullName: 'Xena Cruz', firstName: 'Xena', lastName: 'Cruz', middleName: 'Garcia',
    role: 'employee', email: 'xena.cruz@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-06-10', lastLogin: '2024-12-06 13:15',
    createdDate: '2023-06-10', basicSalary: '22000', gender: 'Female',
    sss: '34-5678901-5', philhealth: '12-567890123-5', pagibig: '5678-9012-3456', tin: '567-890-123-095',
  },
  {
    id: 'U096', employeeId: 'U096', username: 'u096', password: 'password',
    fullName: 'York Reyes', firstName: 'York', lastName: 'Reyes', middleName: 'Ramos',
    role: 'employee', email: 'york.reyes@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-07-15', lastLogin: '2024-12-06 13:30',
    createdDate: '2023-07-15', basicSalary: '22000', gender: 'Male',
    sss: '34-6789012-6', philhealth: '12-678901234-6', pagibig: '6789-0123-4567', tin: '678-901-234-096',
  },
  {
    id: 'U097', employeeId: 'U097', username: 'u097', password: 'password',
    fullName: 'Zelda Mendoza', firstName: 'Zelda', lastName: 'Mendoza', middleName: 'Torres',
    role: 'employee', email: 'zelda.mendoza@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-08-20', lastLogin: '2024-12-06 13:45',
    createdDate: '2023-08-20', basicSalary: '22000', gender: 'Female',
    sss: '34-7890123-7', philhealth: '12-789012345-7', pagibig: '7890-1234-5678', tin: '789-012-345-097',
  },
  {
    id: 'U098', employeeId: 'U098', username: 'u098', password: 'password',
    fullName: 'Arthur Bautista', firstName: 'Arthur', lastName: 'Bautista', middleName: 'Cruz',
    role: 'employee', email: 'arthur.bautista@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-09-25', lastLogin: '2024-12-06 14:00',
    createdDate: '2023-09-25', basicSalary: '22000', gender: 'Male',
    sss: '34-8901234-8', philhealth: '12-890123456-8', pagibig: '8901-2345-6789', tin: '890-123-456-098',
  },
  {
    id: 'U099', employeeId: 'U099', username: 'u099', password: 'password',
    fullName: 'Brenda Garcia', firstName: 'Brenda', lastName: 'Garcia', middleName: 'Santos',
    role: 'employee', email: 'brenda.garcia@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Middle',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-10-30', lastLogin: '2024-12-06 14:15',
    createdDate: '2023-10-30', basicSalary: '22000', gender: 'Female',
    sss: '34-9012345-9', philhealth: '12-901234567-9', pagibig: '9012-3456-7890', tin: '901-234-567-099',
  },
  {
    id: 'U100', employeeId: 'U100', username: 'u100', password: 'password',
    fullName: 'Connor Mercado', firstName: 'Connor', lastName: 'Mercado', middleName: 'Garcia',
    role: 'employee', email: 'connor.mercado@fastservices.com', department: 'QA', position: 'QA Analyst',
    branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Ring',
    status: 'active', employmentStatus: 'Regular', hireDate: '2023-12-05', lastLogin: '2024-12-06 14:30',
    createdDate: '2023-12-05', basicSalary: '22000', gender: 'Male',
    sss: '34-0123456-0', philhealth: '12-012345678-0', pagibig: '0123-4567-8901', tin: '012-345-678-100',
  },
];

const STORAGE_KEY = 'system_users';

// ✅ SAFE LOCALSTORAGE WRAPPER - Always verify write operations
const safeSetItem = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    
    // Immediately verify the write
    const verification = localStorage.getItem(key);
    if (verification === value) {
      return true;
    } else {
      console.error(`❌ localStorage verification FAILED for key: ${key}`);
      console.error('Expected:', value.substring(0, 100));
      console.error('Got:', verification ? verification.substring(0, 100) : 'null');
      return false;
    }
  } catch (error) {
    console.error(`❌ localStorage.setItem FAILED for key: ${key}`, error);
    return false;
  }
};

// Initialize users in localStorage
export const initializeUsers = () => {
  // ✅ CRITICAL: Check if system is already initialized to prevent data loss
  const systemInitialized = localStorage.getItem('SYSTEM_FULLY_INITIALIZED');
  const existingUsers = localStorage.getItem(STORAGE_KEY);
  
  if (systemInitialized === 'true' && existingUsers) {
    // System already initialized with data - DO NOT RESET!
    console.log('✅ Users already initialized. Preserving existing data.');
    const userCount = JSON.parse(existingUsers).length;
    console.log(`📊 Existing users preserved: ${userCount}`);
    
    // ✅ SPECIAL MIGRATION: Upgrade to 100 employees (from ANY count < 100)
    // ✅ SAFETY: Only runs once via migration flag
    const hasUpgradedTo100 = localStorage.getItem('USER_UPGRADED_TO_100');
    if (userCount < 100 && defaultUsers.length === 100 && !hasUpgradedTo100) {
      console.log(`🔄 MIGRATION: Upgrading from ${userCount} to 100 employees...`);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultUsers));
      localStorage.setItem('USER_UPGRADED_TO_100', 'true'); // ✅ Set flag - never runs again
      console.log('✅ Successfully upgraded to 100 employees!');
      return;
    }
    
    // Still run migrations (safe - only updates if needed)
    const users = JSON.parse(existingUsers) as SystemUser[];
    let migrated = false;
    
    users.forEach((user, index) => {
      if ((user.role as any) === 'supervisor') {
        console.log(`🔄 Migrating user ${user.fullName} from supervisor to hr role`);
        user.role = 'hr';
        migrated = true;
      }
      
      // ✅ MIGRATION: Add employeeId to users who don't have it
      if (!user.employeeId) {
        user.employeeId = user.id;
        console.log(`🔄 Adding employeeId ${user.id} to user ${user.fullName}`);
        migrated = true;
      }
      
      // ✅ MIGRATION: Update hire dates to 2026 if they're before 2026
      if (user.hireDate && (user.hireDate.startsWith('2023') || user.hireDate.startsWith('2024') || user.hireDate.startsWith('2025'))) {
        // Distribute employees across March-December 2026
        const monthIndex = (index % 10) + 3; // 3-12 (March to December)
        const day = ((index % 28) + 1).toString().padStart(2, '0'); // 01-28
        const month = monthIndex.toString().padStart(2, '0');
        const newHireDate = `2026-${month}-${day}`;
        
        console.log(`🔄 Updating ${user.fullName} hire date: ${user.hireDate} → ${newHireDate}`);
        user.hireDate = newHireDate;
        user.createdDate = newHireDate;
        migrated = true;
      }
    });
    
    if (migrated) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
      console.log('✅ User migration completed');
    }
    return;
  }
  
  if (!existingUsers) {
    // First time initialization - set default users
    console.log('🔵 First time user initialization - Creating default users');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultUsers));
    console.log(`✅ Default users created: ${defaultUsers.length}`);
  } else {
    console.log('✅ Users exist, skipping initialization');
  }
};

// Get all users
export const getAllUsers = (): SystemUser[] => {
  const users = localStorage.getItem(STORAGE_KEY);
  if (!users) {
    // ✅ Check if system is initialized - if yes, something went wrong
    const systemInitialized = localStorage.getItem('SYSTEM_FULLY_INITIALIZED');
    if (systemInitialized === 'true') {
      console.error('❌ CRITICAL: System initialized but no users found! Possible data corruption.');
      return [];
    }
    // If not initialized yet, just return empty silently (initialization in progress)
    return [];
  }
  return JSON.parse(users);
};

// Get user by ID
export const getUserById = (id: string): SystemUser | null => {
  const users = getAllUsers();
  return users.find(u => u.id === id) || null;
};

// Get user by username and password (for login)
export const authenticateUser = (username: string, password: string): SystemUser | null => {
  const users = getAllUsers();
  const user = users.find(u => 
    (u.username === username || u.email === username) && 
    u.password === password &&
    u.status === 'active'
  );
  
  if (user) {
    // Update last login
    updateUserLastLogin(user.id);
  }
  
  return user || null;
};

// Add new user
export const addUser = (user: Omit<SystemUser, 'id' | 'createdDate' | 'lastLogin'>): SystemUser => {
  const users = getAllUsers();
  
  // ✅ FIX: Generate unique ID based on highest existing ID, not array length
  // This prevents duplicate IDs when users are deleted
  let maxId = 0;
  users.forEach(u => {
    const idNum = parseInt(u.id.replace('U', ''));
    if (idNum > maxId) maxId = idNum;
  });
  
  const newId = `U${String(maxId + 1).padStart(3, '0')}`;
  const newUser: SystemUser = {
    ...user,
    id: newId,
    createdDate: new Date().toISOString().split('T')[0],
    lastLogin: 'Never',
  };
  
  users.push(newUser);
  const dataToSave = JSON.stringify(users);
  const saveSuccess = safeSetItem(STORAGE_KEY, dataToSave);
  
  if (!saveSuccess) {
    console.error('❌ CRITICAL: Failed to save user to localStorage!');
    alert('❌ CRITICAL ERROR: Failed to save user!\n\nCheck console for details.');
  } else {
    console.log(`✅ VERIFIED: User ${newUser.id} successfully saved to localStorage`);
  }
  
  return newUser;
};

// Update user
export const updateUser = (id: string, updates: Partial<SystemUser>): boolean => {
  const users = getAllUsers();
  const index = users.findIndex(u => u.id === id);
  
  if (index === -1) return false;
  
  const oldUserData = users[index];
  users[index] = { ...users[index], ...updates };
  const updatedUser = users[index];
  const dataToSave = JSON.stringify(users);
  const saveSuccess = safeSetItem(STORAGE_KEY, dataToSave);
  
  if (!saveSuccess) {
    console.error(`❌ CRITICAL: Failed to update user ${id} in localStorage!`);
    return false;
  }
  
  console.log(`✅ VERIFIED: User ${id} successfully updated in localStorage`);
  
  // ✅ CASCADE UPDATE: If employee name changed, update ALL related records
  if (updates.fullName && updates.fullName !== oldUserData.fullName) {
    console.log(`\n🔄 CASCADE UPDATE: Employee name changed from "${oldUserData.fullName}" to "${updates.fullName}"`);
    cascadeEmployeeNameUpdate(id, updates.fullName);
  }
  
  // ✅ CASCADE UPDATE: If department/position changed, update ALL related records
  if (updates.department && updates.department !== oldUserData.department) {
    console.log(`\n🔄 CASCADE UPDATE: Department changed from "${oldUserData.department}" to "${updates.department}"`);
    cascadeEmployeeDepartmentUpdate(id, updates.department);
  }
  
  // ✅ CRITICAL FIX: If the updated user is currently logged in, update their session too!
  // Update BOTH currentUser and fast_services_current_user (app uses both)
  const currentUserStr = localStorage.getItem('currentUser');
  if (currentUserStr) {
    const currentUser = JSON.parse(currentUserStr);
    if (currentUser.id === id) {
      // Update session with new data
      const updatedSessionUser = { ...currentUser, ...updates };
      localStorage.setItem('currentUser', JSON.stringify(updatedSessionUser));
      localStorage.setItem('fast_services_current_user', JSON.stringify(updatedSessionUser));
      console.log(`✅ Updated session for logged-in user: ${updatedSessionUser.fullName || updatedSessionUser.name} (${id})`);
      
      // Dispatch event to notify all components to refresh
      window.dispatchEvent(new Event('userSessionUpdated'));
    }
  }
  
  return true;
};

/**
 * 🔄 CASCADE EMPLOYEE NAME UPDATE
 * Updates employee name across ALL system records when changed in Employee Records
 */
const cascadeEmployeeNameUpdate = (employeeId: string, newName: string): void => {
  console.log(`📋 Cascading name update for ${employeeId} to: "${newName}"`);
  
  let totalUpdates = 0;
  
  // 1. UPDATE PAYROLL RECORDS
  try {
    const payrollData = localStorage.getItem('payroll');
    if (payrollData) {
      const payrollRecords = JSON.parse(payrollData);
      let payrollUpdated = 0;
      payrollRecords.forEach((record: any) => {
        if (record.employeeId === employeeId) {
          record.employeeName = newName;
          payrollUpdated++;
        }
      });
      if (payrollUpdated > 0) {
        localStorage.setItem('payroll', JSON.stringify(payrollRecords));
        console.log(`   ✅ Updated ${payrollUpdated} payroll record(s)`);
        totalUpdates += payrollUpdated;
      }
    }
  } catch (error) {
    console.error('   ❌ Error updating payroll records:', error);
  }
  
  // 2. UPDATE LEAVE REQUESTS
  try {
    const leaveData = localStorage.getItem('requests');
    if (leaveData) {
      const requests = JSON.parse(leaveData);
      let leaveUpdated = 0;
      if (requests.leaveRequests) {
        requests.leaveRequests.forEach((req: any) => {
          if (req.employeeId === employeeId) {
            req.employeeName = newName;
            leaveUpdated++;
          }
        });
      }
      if (leaveUpdated > 0) {
        localStorage.setItem('requests', JSON.stringify(requests));
        console.log(`   ✅ Updated ${leaveUpdated} leave request(s)`);
        totalUpdates += leaveUpdated;
      }
    }
  } catch (error) {
    console.error('   ❌ Error updating leave requests:', error);
  }
  
  // 3. UPDATE OVERTIME REQUESTS
  try {
    const requestsData = localStorage.getItem('requests');
    if (requestsData) {
      const requests = JSON.parse(requestsData);
      let overtimeUpdated = 0;
      if (requests.overtimeRequests) {
        requests.overtimeRequests.forEach((req: any) => {
          if (req.employeeId === employeeId) {
            req.employeeName = newName;
            overtimeUpdated++;
          }
        });
      }
      if (overtimeUpdated > 0) {
        localStorage.setItem('requests', JSON.stringify(requests));
        console.log(`   ✅ Updated ${overtimeUpdated} overtime request(s)`);
        totalUpdates += overtimeUpdated;
      }
    }
  } catch (error) {
    console.error('   ❌ Error updating overtime requests:', error);
  }
  
  // 4. UPDATE SHIFT SWAP REQUESTS
  try {
    const requestsData = localStorage.getItem('requests');
    if (requestsData) {
      const requests = JSON.parse(requestsData);
      let shiftSwapUpdated = 0;
      if (requests.shiftSwapRequests) {
        requests.shiftSwapRequests.forEach((req: any) => {
          if (req.employeeId === employeeId) {
            req.employeeName = newName;
            shiftSwapUpdated++;
          }
          if (req.swapWithId === employeeId) {
            req.swapWithName = newName;
            shiftSwapUpdated++;
          }
        });
      }
      if (shiftSwapUpdated > 0) {
        localStorage.setItem('requests', JSON.stringify(requests));
        console.log(`   ✅ Updated ${shiftSwapUpdated} shift swap request(s)`);
        totalUpdates += shiftSwapUpdated;
      }
    }
  } catch (error) {
    console.error('   ❌ Error updating shift swap requests:', error);
  }
  
  // 5. UPDATE LOAN RECORDS
  try {
    const loansData = localStorage.getItem('loans');
    if (loansData) {
      const loans = JSON.parse(loansData);
      let loansUpdated = 0;
      loans.forEach((loan: any) => {
        if (loan.employeeId === employeeId) {
          loan.employeeName = newName;
          loansUpdated++;
        }
      });
      if (loansUpdated > 0) {
        localStorage.setItem('loans', JSON.stringify(loans));
        console.log(`   ✅ Updated ${loansUpdated} loan record(s)`);
        totalUpdates += loansUpdated;
      }
    }
  } catch (error) {
    console.error('   ❌ Error updating loan records:', error);
  }
  
  // 6. UPDATE AUDIT LOGS (for context, not critical)
  try {
    const auditData = localStorage.getItem('audit_logs');
    if (auditData) {
      const logs = JSON.parse(auditData);
      let auditUpdated = 0;
      logs.forEach((log: any) => {
        if (log.userId === employeeId) {
          log.userName = newName;
          auditUpdated++;
        }
      });
      if (auditUpdated > 0) {
        localStorage.setItem('audit_logs', JSON.stringify(logs));
        console.log(`   ✅ Updated ${auditUpdated} audit log(s)`);
        totalUpdates += auditUpdated;
      }
    }
  } catch (error) {
    console.error('   ❌ Error updating audit logs:', error);
  }
  
  console.log(`\n✅ CASCADE COMPLETE: Updated ${totalUpdates} total record(s) with new name`);
  
  // ✅ DISPATCH GLOBAL EVENT TO TRIGGER REAL-TIME UI REFRESH IN ALL COMPONENTS
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('employeeDataUpdated', { 
      detail: { 
        employeeId, 
        fullName: newName,
        cascadeType: 'name',
        recordsUpdated: totalUpdates 
      } 
    }));
    console.log(`🔄 Global event dispatched: employeeDataUpdated (cascade complete)`);
  }
};

/**
 * 🔄 CASCADE EMPLOYEE DEPARTMENT UPDATE
 * Updates employee department across ALL system records when changed in Employee Records
 */
const cascadeEmployeeDepartmentUpdate = (employeeId: string, newDepartment: string): void => {
  console.log(`🏢 Cascading department update for ${employeeId} to: "${newDepartment}"`);
  
  let totalUpdates = 0;
  
  // UPDATE PAYROLL RECORDS
  try {
    const payrollData = localStorage.getItem('payroll');
    if (payrollData) {
      const payrollRecords = JSON.parse(payrollData);
      let payrollUpdated = 0;
      payrollRecords.forEach((record: any) => {
        if (record.employeeId === employeeId) {
          record.department = newDepartment;
          payrollUpdated++;
        }
      });
      if (payrollUpdated > 0) {
        localStorage.setItem('payroll', JSON.stringify(payrollRecords));
        console.log(`   ✅ Updated ${payrollUpdated} payroll record(s) with new department`);
        totalUpdates += payrollUpdated;
      }
    }
  } catch (error) {
    console.error('   ❌ Error updating payroll records with department:', error);
  }
  
  console.log(`✅ Department cascade complete: ${totalUpdates} record(s) updated`);
  
  // ✅ DISPATCH GLOBAL EVENT TO TRIGGER REAL-TIME UI REFRESH IN ALL COMPONENTS
  if (typeof window !== 'undefined' && totalUpdates > 0) {
    window.dispatchEvent(new CustomEvent('employeeDataUpdated', { 
      detail: { 
        employeeId, 
        department: newDepartment,
        cascadeType: 'department',
        recordsUpdated: totalUpdates 
      } 
    }));
    console.log(`🔄 Global event dispatched: employeeDataUpdated (department cascade complete)`);
  }
};

// Delete user
export const deleteUser = (id: string): boolean => {
  const users = getAllUsers();
  const filteredUsers = users.filter(u => u.id !== id);
  
  if (filteredUsers.length === users.length) return false;
  
  const dataToSave = JSON.stringify(filteredUsers);
  const saveSuccess = safeSetItem(STORAGE_KEY, dataToSave);
  
  if (!saveSuccess) {
    console.error('❌ CRITICAL: Failed to delete user from localStorage!');
  }
  
  return saveSuccess;
};

// Update last login
export const updateUserLastLogin = (id: string): void => {
  const users = getAllUsers();
  const index = users.findIndex(u => u.id === id);
  
  if (index !== -1) {
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    users[index].lastLogin = formattedDate;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  }
};

// Check if username exists
export const usernameExists = (username: string, excludeId?: string): boolean => {
  const users = getAllUsers();
  return users.some(u => u.username === username && u.id !== excludeId);
};

// Check if email exists
export const emailExists = (email: string, excludeId?: string): boolean => {
  const users = getAllUsers();
  return users.some(u => u.email === email && u.id !== excludeId);
};

// Get users by role
export const getUsersByRole = (role: string): SystemUser[] => {
  const users = getAllUsers();
  return users.filter(u => u.role === role);
};

// Get user statistics
export const getUserStats = () => {
  const users = getAllUsers();
  return {
    total: users.length,
    active: users.filter(u => u.status === 'active').length,
    inactive: users.filter(u => u.status === 'inactive').length,
    employees: users.filter(u => u.role === 'employee').length,
    hr: users.filter(u => u.role === 'hr').length,
    accounting: users.filter(u => u.role === 'accounting').length,
    admins: users.filter(u => u.role === 'admin').length,
  };
};

// Get currently logged in user
export const getCurrentUser = (): SystemUser | null => {
  const currentUserJson = localStorage.getItem('currentUser');
  if (!currentUserJson) return null;
  return JSON.parse(currentUserJson);
};

// Set current user (called after login)
export const setCurrentUser = (user: SystemUser): void => {
  localStorage.setItem('currentUser', JSON.stringify(user));
};

// Clear current user (called on logout)
export const clearCurrentUser = (): void => {
  localStorage.removeItem('currentUser');
};

// 🔧 UTILITY: Remove duplicate user IDs from storage
export const cleanupDuplicateUsers = (): number => {
  const users = getAllUsers();
  const seenIds = new Set<string>();
  const uniqueUsers: SystemUser[] = [];
  
  users.forEach(user => {
    if (!seenIds.has(user.id)) {
      seenIds.add(user.id);
      uniqueUsers.push(user);
    }
  });
  
  const duplicatesRemoved = users.length - uniqueUsers.length;
  
  if (duplicatesRemoved > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(uniqueUsers));
  }
  
  return duplicatesRemoved;
};

// 🔧 UTILITY: Force upgrade to 100 employees (Manual trigger)
export const upgradeTo100Employees = (): boolean => {
  try {
    const currentUsers = getAllUsers();
    console.log(`📊 Current employee count: ${currentUsers.length}`);
    
    if (currentUsers.length >= 100) {
      console.log('✅ Already have 100 or more employees. No upgrade needed.');
      return false;
    }
    
    console.log('🔄 Upgrading to 100 employees...');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultUsers));
    console.log(`✅ Successfully upgraded from ${currentUsers.length} to ${defaultUsers.length} employees!`);
    console.log('🔄 Refreshing page to apply changes...');
    setTimeout(() => location.reload(), 500);
    return true;
  } catch (error) {
    console.error('❌ Failed to upgrade employees:', error);
    return false;
  }
};

// 🔧 UTILITY: Update existing users with default salary data if missing
export const migrateSalaryData = (): number => {
  const users = getAllUsers();
  let updatedCount = 0;
  
  // Default salary mapping by user ID
  const defaultSalaries: Record<string, string> = {
    'U001': '50000',  // Angelo Delacruz - Admin
    'U002': '18000',  // John Gabriel Ostinado - Employee
    'U003': '15000',  // Jeezyl Arevalo - Accounting
    'U004': '35000',  // Jeypiryl Carriedo - HR
    'U005': '28000',  // Jerome Rebuldela - Supervisor
    'U006': '22000',  // Jear Gay Kupal - Employee
    'U007': '16000',  // jezz - Supervisor
    'U008': '20000',  // Maria Santos - Employee
  };
  
  users.forEach(user => {
    // Only add salary if user doesn't have one AND has a default salary defined
    if (!user.basicSalary && defaultSalaries[user.id]) {
      user.basicSalary = defaultSalaries[user.id];
      updatedCount++;
      console.log(`✅ Added salary for ${user.fullName}: ₱${user.basicSalary}`);
    }
  });
  
  if (updatedCount > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    console.log(`✅ Salary migration complete! Updated ${updatedCount} users.`);
  }
  
  return updatedCount;
};

// 🔧 UTILITY: Update existing users with default gender data if missing
export const migrateGenderData = (): number => {
  const users = getAllUsers();
  let updatedCount = 0;
  
  // Default gender mapping by user ID (for known default users)
  const defaultGenders: Record<string, string> = {
    'U001': 'Male',    // Angelo Delacruz - Admin
    'U002': 'Male',    // John Gabriel Ostinado - Employee
    'U003': 'Female',  // Jeezyl Arevalo - Accounting
    'U004': 'Female',  // Jeypiryl Carriedo - HR
    'U005': 'Male',    // Jerome Rebuldela - Supervisor
    'U006': 'Male',    // Jear Gay Kupal - Employee
    'U007': 'Female',  // jezz - Supervisor
    'U008': 'Female',  // Maria Santos - Employee
    'U009': 'Male',    // sai somosa - Default to Male (HR can update manually)
  };
  
  // ✅ ENHANCED: Auto-infer gender from common Filipino names if not in default mapping
  const inferGenderFromName = (fullName: string): string | null => {
    const name = fullName.toLowerCase();
    
    // Common female name patterns in Philippines
    const femalePatterns = [
      'jeezyl', 'jeypiryl', 'jezz', 'maria', 'ana', 'jane', 'jasmine', 'angel',
      'mary', 'grace', 'rose', 'joy', 'faith', 'hope', 'cristina', 'marilyn',
      'jessica', 'jennifer', 'michelle', 'andrea', 'angela', 'karen', 'sarah',
      'paula', 'diana', 'elena', 'monica', 'patricia', 'rachel', 'sophia',
      'victoria', 'vanessa', 'ysabel', 'isabel', 'gabriela', 'francesca'
    ];
    
    // Common male name patterns in Philippines
    const malePatterns = [
      'angelo', 'john', 'jerome', 'jear', 'gabriel', 'jose', 'juan', 'pedro',
      'mark', 'michael', 'joseph', 'james', 'david', 'daniel', 'robert',
      'carlo', 'mario', 'paulo', 'rafael', 'samuel', 'victor', 'william'
    ];
    
    // Check female patterns
    for (const pattern of femalePatterns) {
      if (name.includes(pattern)) {
        return 'Female';
      }
    }
    
    // Check male patterns
    for (const pattern of malePatterns) {
      if (name.includes(pattern)) {
        return 'Male';
      }
    }
    
    return null; // Cannot infer
  };
  
  users.forEach(user => {
    // Only add gender if user doesn't have one
    if (!user.gender) {
      let assignedGender: string | null = null;
      
      // 1. Try default mapping first
      if (defaultGenders[user.id]) {
        assignedGender = defaultGenders[user.id];
        console.log(`✅ Added gender for ${user.fullName} (${user.id}): ${assignedGender} [from default mapping]`);
      }
      // 2. Try to infer from name
      else {
        assignedGender = inferGenderFromName(user.fullName);
        if (assignedGender) {
          console.log(`✅ Added gender for ${user.fullName} (${user.id}): ${assignedGender} [inferred from name]`);
        } else {
          // ℹ️ Silent - gender can be set by HR manually in Edit User form
          console.log(`ℹ️ Gender not auto-detected for ${user.fullName} (${user.id}). HR can set this via Edit User.`);
        }
      }
      
      if (assignedGender) {
        user.gender = assignedGender;
        updatedCount++;
      }
    }
  });
  
  if (updatedCount > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    console.log(`✅ Gender migration complete! Updated ${updatedCount} user(s).`);
  } else {
    console.log(`✅ No gender migration needed - all users already have gender set.`);
  }
  
  return updatedCount;
};

// 🔧 UTILITY: Update existing users with government IDs if missing
export const migrateGovernmentIds = (): number => {
  const users = getAllUsers();
  let updatedCount = 0;
  
  // Default government ID mapping by user ID
  const defaultGovernmentIds: Record<string, { 
    firstName?: string;
    lastName?: string;
    middleName?: string;
    sss?: string;
    philhealth?: string;
    pagibig?: string;
    tin?: string;
  }> = {
    'U001': { 
      firstName: 'Angelo',
      lastName: 'Delacruz',
      middleName: 'Santos',
      sss: '34-1234567-1',
      philhealth: '12-123456789-1',
      pagibig: '1234-5678-9012',
      tin: '123-456-789-001'
    },
    'U002': { 
      firstName: 'John Gabriel',
      lastName: 'Ostinado',
      middleName: 'Reyes',
      sss: '34-2345678-2',
      philhealth: '12-234567890-2',
      pagibig: '2345-6789-0123',
      tin: '234-567-890-002'
    },
    'U003': { 
      firstName: 'Jeezyl',
      lastName: 'Arevalo',
      middleName: 'Cruz',
      sss: '34-3456789-3',
      philhealth: '12-345678901-3',
      pagibig: '3456-7890-1234',
      tin: '345-678-901-003'
    },
    'U004': { 
      firstName: 'Jeypiryl',
      lastName: 'Carriedo',
      middleName: 'Dela Cruz',
      sss: '34-4567890-4',
      philhealth: '12-456789012-4',
      pagibig: '4567-8901-2345',
      tin: '456-789-012-004'
    },
    'U005': { 
      firstName: 'Jerome',
      lastName: 'Rebuldela',
      middleName: 'Garcia',
      sss: '34-5678901-5',
      philhealth: '12-567890123-5',
      pagibig: '5678-9012-3456',
      tin: '567-890-123-005'
    },
    'U006': { 
      firstName: 'Jear Gay',
      lastName: 'Kupal',
      middleName: 'Ramos',
      sss: '34-6789012-6',
      philhealth: '12-678901234-6',
      pagibig: '6789-0123-4567',
      tin: '678-901-234-006'
    },
    'U007': { 
      firstName: 'Jezz',
      lastName: 'Mendoza',
      middleName: 'Torres',
      sss: '34-7890123-7',
      philhealth: '12-789012345-7',
      pagibig: '7890-1234-5678',
      tin: '789-012-345-007'
    },
    'U008': { 
      firstName: 'Maria',
      lastName: 'Santos',
      middleName: 'Rivera',
      sss: '34-8901234-8',
      philhealth: '12-890123456-8',
      pagibig: '8901-2345-6789',
      tin: '890-123-456-008'
    },
  };
  
  users.forEach(user => {
    const defaultIds = defaultGovernmentIds[user.id];
    if (!defaultIds) return; // Skip users not in default mapping
    
    let userUpdated = false;
    
    // Update firstName if missing
    if (!user.firstName && defaultIds.firstName) {
      user.firstName = defaultIds.firstName;
      userUpdated = true;
    }
    
    // Update lastName if missing
    if (!user.lastName && defaultIds.lastName) {
      user.lastName = defaultIds.lastName;
      userUpdated = true;
    }
    
    // Update middleName if missing
    if (!user.middleName && defaultIds.middleName) {
      user.middleName = defaultIds.middleName;
      userUpdated = true;
    }
    
    // Update SSS if missing
    if (!user.sss && defaultIds.sss) {
      user.sss = defaultIds.sss;
      userUpdated = true;
    }
    
    // Update PhilHealth if missing
    if (!user.philhealth && defaultIds.philhealth) {
      user.philhealth = defaultIds.philhealth;
      userUpdated = true;
    }
    
    // Update Pag-IBIG if missing
    if (!user.pagibig && defaultIds.pagibig) {
      user.pagibig = defaultIds.pagibig;
      userUpdated = true;
    }
    
    // Update TIN if missing
    if (!user.tin && defaultIds.tin) {
      user.tin = defaultIds.tin;
      userUpdated = true;
    }
    
    if (userUpdated) {
      updatedCount++;
      console.log(`✅ Added government IDs for ${user.fullName} (${user.id})`);
    }
  });
  
  if (updatedCount > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    console.log(`✅ Government ID migration complete! Updated ${updatedCount} user(s).`);
  } else {
    console.log(`✅ No government ID migration needed - all users already have IDs set.`);
  }
  
  return updatedCount;
};

// 🔧 UTILITY: Set default leave credits for Regular employees (5 days each type)
export const migrateLeaveCredits = (): number => {
  const users = getAllUsers();
  let updatedCount = 0;
  
  users.forEach(user => {
    // Only set leave credits for Regular employees
    if (user.employmentStatus === 'Regular') {
      let userUpdated = false;
      
      // ✅ FORCE UPDATE: Set all leave credits to 5 days (total 15 days per year)
      // Set BOTH "Credits" and "Balance" properties for compatibility
      
      // Vacation Leave - 5 days
      if (user.vacationLeaveCredits !== 5 || user.vacationLeaveBalance !== 5) {
        user.vacationLeaveCredits = 5;
        user.vacationLeaveBalance = 5;
        userUpdated = true;
      }
      
      // Sick Leave - 5 days
      if (user.sickLeaveCredits !== 5 || user.sickLeaveBalance !== 5) {
        user.sickLeaveCredits = 5;
        user.sickLeaveBalance = 5;
        userUpdated = true;
      }
      
      // Emergency Leave - 5 days
      if (user.emergencyLeaveCredits !== 5 || user.emergencyLeaveBalance !== 5) {
        user.emergencyLeaveCredits = 5;
        user.emergencyLeaveBalance = 5;
        userUpdated = true;
      }
      
      // Set Leave Credits Start Date (use regularization date or hire date)
      if (!user.leaveCreditsStartDate) {
        // Use hire date as default start date
        user.leaveCreditsStartDate = user.hireDate || new Date().toISOString().split('T')[0];
        userUpdated = true;
      }
      
      if (userUpdated) {
        updatedCount++;
        console.log(`✅ Set leave credits for ${user.fullName} (${user.id}): Vacation=5, Sick=5, Emergency=5 (Total: 15 days/year)`);
      }
    }
  });
  
  if (updatedCount > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    console.log(`✅ Leave credits migration complete! Updated ${updatedCount} Regular employee(s).`);
    console.log(`📋 NEW DEFAULTS: Vacation=5, Sick=5, Emergency=5 (Total: 15 days per year)`);
  } else {
    console.log(`✅ No leave credits migration needed - all Regular employees already have 5/5/5 credits.`);
  }
  
  return updatedCount;
};

// ✅ CHECK EMPLOYMENT STATUS: Monitor regularization eligibility (Manual promotion by HR required)
export const updateEmploymentStatus = (): { updated: number; employees: string[] } => {
  // ✅ USE CENTRALIZED SYSTEM DATE (supports test mode)
  const currentDate = getSystemDate();
  const testModeEnabled = isTestModeEnabled();
  
  if (testModeEnabled) {
    console.log('🧪 TEST MODE ENABLED - Using system date:', currentDate.toISOString());
  } else {
    console.log('📅 Using real system date:', currentDate.toISOString());
  }
  
  const users = getAllUsers();
  let updatedCount = 0;
  const updatedEmployees: string[] = [];
  
  console.log(`\n🔍 ===== EMPLOYMENT STATUS AUTO-UPDATE CHECK =====`);
  console.log(`📊 Total users to check: ${users.length}`);
  console.log(`📅 Current Date: ${currentDate.toISOString().split('T')[0]}`);
  console.log(`⏰ Test Mode: ${testModeEnabled ? 'YES' : 'NO'}`);
  
  // Count probationary employees
  const probationaryUsers = users.filter(u => u.employmentStatus === 'Probationary');
  console.log(`📋 Probationary employees: ${probationaryUsers.length}`);
  
  // ✅ AUTO-FIX: Set regularization date for Probationary employees without one
  let fixedCount = 0;
  users.forEach(user => {
    if (user.employmentStatus === 'Probationary' && !user.regularizationDate && user.hireDate) {
      // Calculate regularization date (hire date + 6 months)
      const hireDateObj = new Date(user.hireDate);
      const regDate = new Date(hireDateObj);
      regDate.setMonth(regDate.getMonth() + 6);
      user.regularizationDate = regDate.toISOString().split('T')[0];
      fixedCount++;
      console.log(`🔧 AUTO-FIX: Set regularization date for ${user.fullName} (${user.id}): ${user.regularizationDate}`);
    }
  });
  
  if (fixedCount > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    console.log(`✅ Fixed ${fixedCount} Probationary employee(s) - regularization dates set`);
  }
  
  users.forEach(user => {
    // ✅ CHECK PROBATIONARY EMPLOYEES FOR PROMOTION
    if (user.employmentStatus === 'Probationary') {
      console.log(`\n👤 Found Probationary: ${user.fullName} (${user.id})`);
      console.log(`   - Employment Status: ${user.employmentStatus}`);
      console.log(`   - Hire Date: ${user.hireDate || 'NOT SET'}`);
      console.log(`   - Regularization Date: ${user.regularizationDate || 'NOT SET'}`);
      
      if (!user.regularizationDate) {
        console.log(`   ⚠️ SKIPPED: No regularization date set (no hire date available)!`);
        return;
      }
      
      const regularizationDate = new Date(user.regularizationDate);
      
      // ✅ NORMALIZE DATES to midnight for accurate comparison (ignore time)
      const currentDateOnly = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
      const regularizationDateOnly = new Date(regularizationDate.getFullYear(), regularizationDate.getMonth(), regularizationDate.getDate());
      
      console.log(`   - Current Date (normalized): ${currentDateOnly.toISOString().split('T')[0]}`);
      console.log(`   - Regularization Date (normalized): ${regularizationDateOnly.toISOString().split('T')[0]}`);
      console.log(`   - Comparison: ${currentDateOnly.getTime()} >= ${regularizationDateOnly.getTime()} = ${currentDateOnly >= regularizationDateOnly}`);
      
      // ❌ AUTOMATIC PROMOTION DISABLED - HR must manually change status
      if (currentDateOnly >= regularizationDateOnly) {
        console.log(`   ✓ READY FOR REGULARIZATION (6 months completed) - HR must manually promote`);
        // user.employmentStatus = 'Regular'; // DISABLED - Manual only
        // updatedCount++;
        // updatedEmployees.push(`${user.fullName} (${user.id}) - PROMOTED to Regular`);
      } else {
        console.log(`   ⏳ Still in probation (${Math.ceil((regularizationDateOnly.getTime() - currentDateOnly.getTime()) / (1000 * 60 * 60 * 24))} days remaining)`);
      }
    }
    
    // ✅ CHECK REGULAR EMPLOYEES FOR DEMOTION (BIDIRECTIONAL FOR TESTING)
    else if (user.employmentStatus === 'Regular' && user.regularizationDate && user.hireDate) {
      console.log(`\n👤 Found Regular: ${user.fullName} (${user.id})`);
      console.log(`   - Employment Status: ${user.employmentStatus}`);
      console.log(`   - Hire Date: ${user.hireDate}`);
      console.log(`   - Regularization Date: ${user.regularizationDate}`);
      
      const regularizationDate = new Date(user.regularizationDate);
      
      // ✅ NORMALIZE DATES to midnight for accurate comparison (ignore time)
      const currentDateOnly = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
      const regularizationDateOnly = new Date(regularizationDate.getFullYear(), regularizationDate.getMonth(), regularizationDate.getDate());
      
      console.log(`   - Current Date (normalized): ${currentDateOnly.toISOString().split('T')[0]}`);
      console.log(`   - Regularization Date (normalized): ${regularizationDateOnly.toISOString().split('T')[0]}`);
      console.log(`   - Comparison: ${currentDateOnly.getTime()} < ${regularizationDateOnly.getTime()} = ${currentDateOnly < regularizationDateOnly}`);
      
      // ❌ AUTOMATIC DEMOTION DISABLED - HR must manually change status
      if (currentDateOnly < regularizationDateOnly) {
        console.log(`   ℹ️ Note: System date is before regularization date - HR can manually adjust if needed`);
        // user.employmentStatus = 'Probationary'; // DISABLED - Manual only
        // updatedCount++;
        // updatedEmployees.push(`${user.fullName} (${user.id}) - DEMOTED to Probationary (Testing)`);
      } else {
        console.log(`   ✅ Remains Regular (regularization date has passed)`);
      }
    }
  });
  
  console.log(`\n📊 ===== UPDATE SUMMARY =====`);
  console.log(`✅ Status changes: ${updatedCount}`);
  if (updatedCount > 0) {
    console.log(`👥 Updated employees:`, updatedEmployees);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    console.log(`💾 Changes saved to localStorage`);
  } else {
    console.log(`ℹ️ No status changes needed - all employees have correct status`);
  }
  console.log(`=======================================\n`);
  
  return { updated: updatedCount, employees: updatedEmployees };
};

// 🔧 UTILITY: Reset all hire dates to March 2026 onwards (Manual trigger)
export const resetHireDatesTo2026 = (): number => {
  try {
    const users = getAllUsers();
    let updatedCount = 0;
    
    const updatedUsers = users.map((user, index) => {
      // Distribute employees across March-December 2026
      const monthIndex = (index % 10) + 3; // 3-12 (March to December)
      const day = ((index % 28) + 1).toString().padStart(2, '0'); // 01-28
      const month = monthIndex.toString().padStart(2, '0');
      const newHireDate = `2026-${month}-${day}`;
      
      if (user.hireDate !== newHireDate) {
        updatedCount++;
        
        return {
          ...user,
          hireDate: newHireDate,
          createdDate: newHireDate
        };
      }
      
      return user;
    });
    
    // Only save and log if there were updates
    if (updatedCount > 0) {
      console.log(`🔧 Resetting hire dates to March 2026 onwards...`);
      
      // Save updated users
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUsers));
      
      console.log(`✅ Hire date migration complete! Updated ${updatedCount} employees.`);
      console.log(`📅 All hire dates now range from March 2026 to December 2026`);
    }
    
    return updatedCount;
  } catch (error) {
    console.error('❌ Failed to reset hire dates:', error);
    return 0;
  }
};

// 🔧 UTILITY: Complete data verification and fix (ensures all defaults are set)
export const verifyAndFixAllEmployeeData = (): void => {
  console.log('🔍 Running complete employee data verification...');
  
  const users = getAllUsers();
  let totalUpdates = 0;
  
  // 1. Fix hire dates
  const hireDateUpdates = resetHireDatesTo2026();
  totalUpdates += hireDateUpdates;
  
  // 2. Fix leave credits
  const leaveUpdates = migrateLeaveCredits();
  totalUpdates += leaveUpdates;
  
  // 3. Fix salary data
  const salaryUpdates = migrateSalaryData();
  totalUpdates += salaryUpdates;
  
  // 4. Fix government IDs
  const idUpdates = migrateGovernmentIds();
  totalUpdates += idUpdates;
  
  console.log(`\n✅ Complete verification done!`);
  console.log(`📊 Total updates made: ${totalUpdates}`);
  console.log(`👥 Total employees: ${users.length}`);
  console.log(`\n📋 Current defaults:`);
  console.log(`   • Hire Dates: March 2026 onwards`);
  console.log(`   • Leave Credits: Sick(5), Vacation(5), Emergency(5)`);
  console.log(`   • All data persists across refresh ✅`);
};

// 🔧 UTILITY: Upgrade to 277 employees with actual departments (Manual trigger)
export const upgradeTo277Employees = (): boolean => {
  try {
    const currentUsers = getAllUsers();
    console.log(`📊 Current employee count: ${currentUsers.length}`);
    
    if (currentUsers.length >= 277) {
      console.log('✅ Already have 277 or more employees. No upgrade needed.');
      return false;
    }
    
    console.log('🔄 Upgrading to 277 employees with ACTUAL Fast Services Corporation structure...');
    
    // Step 1: Fix Admin Accounts (U001-U003)
    const fixedAdminAccounts: SystemUser[] = [
      {
        ...currentUsers.find(u => u.id === 'U001') || {},
        id: 'U001', employeeId: 'U001', username: 'admin', password: 'admin123',
        fullName: 'Delacruz, Angelo Santos', firstName: 'Angelo', lastName: 'Delacruz', middleName: 'Santos',
        role: 'admin', email: 'admin@fastservices.com', department: 'Administration', position: 'Admin Manager',
        branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Thumb',
        status: 'active', employmentStatus: 'Regular', hireDate: '2024-01-15', lastLogin: '2024-12-06 09:30',
        createdDate: '2024-01-15', basicSalary: '55000', gender: 'Male',
        sss: '34-1234567-1', philhealth: '12-123456789-1', pagibig: '1234-5678-9012', tin: '123-456-789-001',
      } as SystemUser,
      {
        ...currentUsers.find(u => u.id === 'U002') || {},
        id: 'U002', employeeId: 'U002', username: 'hr', password: 'hr123',
        fullName: 'Carriedo, Jeypiryl Dela Cruz', firstName: 'Jeypiryl', lastName: 'Carriedo', middleName: 'Dela Cruz',
        role: 'hr', email: 'hr@fastservices.com', department: 'Administration', position: 'HR Manager',
        branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Right Index',
        status: 'active', employmentStatus: 'Regular', hireDate: '2024-01-15', lastLogin: '2024-12-06 08:15',
        createdDate: '2024-01-15', basicSalary: '50000', gender: 'Female',
        sss: '34-2345678-2', philhealth: '12-234567890-2', pagibig: '2345-6789-0123', tin: '234-567-890-002',
      } as SystemUser,
      {
        ...currentUsers.find(u => u.id === 'U003') || {},
        id: 'U003', employeeId: 'U003', username: 'accounting', password: 'accounting123',
        fullName: 'Arevalo, Jeezyl Cruz', firstName: 'Jeezyl', lastName: 'Arevalo', middleName: 'Cruz',
        role: 'accounting', email: 'accounting@fastservices.com', department: 'Administration', position: 'Accounting Manager',
        branch: 'Meycauayan Main', biometricEnrolled: true, fingerEnrolled: 'Left Index',
        status: 'active', employmentStatus: 'Regular', hireDate: '2024-01-15', lastLogin: '2024-12-06 08:45',
        createdDate: '2024-01-15', basicSalary: '48000', gender: 'Female',
        sss: '34-3456789-3', philhealth: '12-345678901-3', pagibig: '3456-7890-1234', tin: '345-678-901-003',
      } as SystemUser,
    ];
    
    // Step 2: Redistribute existing employees U004-U100 across actual departments
    const existingEmployees = currentUsers.filter(u => {
      const idNum = parseInt(u.id.substring(1));
      return idNum >= 4 && idNum <= 100;
    });
    
    // Define department allocation for existing 97 employees
    const existingDeptAllocation = [
      { dept: 'Outbound', count: 45, positions: ['Outbound Sales Agent', 'Outbound Call Center Agent', 'Senior Outbound Agent', 'Lead Generation Specialist'], salaries: [18000, 20000, 25000, 22000] },
      { dept: 'Inbound', count: 20, positions: ['Customer Service Representative', 'Inbound Call Center Agent', 'Senior Customer Service Representative'], salaries: [18000, 19000, 24000] },
      { dept: 'Quality Assurance', count: 10, positions: ['Quality Assurance Analyst', 'Senior QA Analyst', 'Call Quality Specialist'], salaries: [25000, 30000, 26000] },
      { dept: 'Management Team', count: 8, positions: ['Account Manager', 'Project Manager', 'Operations Manager'], salaries: [40000, 45000, 60000] },
      { dept: 'Central Advertising Warehouse', count: 4, positions: ['Warehouse Staff', 'Warehouse Supervisor'], salaries: [16000, 32000] },
      { dept: 'Inventory', count: 4, positions: ['Inventory Clerk', 'Inventory Analyst'], salaries: [17000, 24000] },
      { dept: 'Administration', count: 2, positions: ['HR Specialist', 'Administrative Assistant'], salaries: [28000, 20000] },
      { dept: 'Safety', count: 2, positions: ['Security Guard', 'Safety Coordinator'], salaries: [16000, 25000] },
      { dept: 'POD', count: 1, positions: ['POD Clerk'], salaries: [17000] },
      { dept: 'S&C', count: 1, positions: ['Logistics Assistant'], salaries: [17000] },
    ];
    
    // Remap existing employees
    const remappedExisting: SystemUser[] = [];
    let existingIndex = 0;
    for (const allocConfig of existingDeptAllocation) {
      for (let i = 0; i < allocConfig.count && existingIndex < existingEmployees.length; i++) {
        const employee = existingEmployees[existingIndex];
        const posIndex = i % allocConfig.positions.length;
        remappedExisting.push({
          ...employee,
          password: 'password123',
          username: employee.id.toLowerCase(),
          department: allocConfig.dept,
          position: allocConfig.positions[posIndex],
          basicSalary: String(allocConfig.salaries[posIndex]),
        });
        existingIndex++;
      }
    }
    
    // Step 3: Generate Filipino names for new employees
    const filipinoFirstNames = ['Miguel', 'Gabriel', 'Rafael', 'Joshua', 'Daniel', 'John', 'Mark', 'Paul', 'Luke', 'Matthew',
      'Maria', 'Ana', 'Rosa', 'Carmen', 'Isabel', 'Sofia', 'Angelica', 'Patricia', 'Michelle', 'Christine',
      'Jose', 'Antonio', 'Juan', 'Pedro', 'Ramon', 'Ricardo', 'Roberto', 'Carlos', 'Manuel', 'Francisco',
      'Liza', 'Jenny', 'Mary Ann', 'Cristina', 'Diana', 'Elena', 'Grace', 'Hannah', 'Irene', 'Jasmine',
      'Angelo', 'Benedict', 'Christian', 'David', 'Edward', 'Fernando', 'George', 'Henry', 'Ivan', 'James'];
    
    const filipinoLastNames = ['Santos', 'Reyes', 'Cruz', 'Bautista', 'Garcia', 'Mendoza', 'Torres', 'Gonzales', 'Rodriguez', 'Flores',
      'Rivera', 'Ramos', 'Castillo', 'Aquino', 'Valdez', 'De Leon', 'Villanueva', 'Santiago', 'Mercado', 'Fernandez',
      'Diaz', 'Lopez', 'Martinez', 'Gomez', 'Hernandez', 'Perez', 'Sanchez', 'Morales', 'Navarro', 'Pascual',
      'Del Rosario', 'Castro', 'Gutierrez', 'Alvarez', 'Jimenez', 'Romero', 'Aguilar', 'Medina', 'Vargas', 'Ortiz'];
    
    const filipinoMiddleNames = ['Santos', 'Cruz', 'Dela Cruz', 'Garcia', 'Reyes', 'Bautista', 'Mendoza', 'Torres', 'Ramos', 'Gonzales'];
    
    const getRandomName = () => {
      const first = filipinoFirstNames[Math.floor(Math.random() * filipinoFirstNames.length)];
      const last = filipinoLastNames[Math.floor(Math.random() * filipinoLastNames.length)];
      const middle = filipinoMiddleNames[Math.floor(Math.random() * filipinoMiddleNames.length)];
      const gender = ['Male', 'Female'][Math.floor(Math.random() * 2)];
      return { first, last, middle, gender, fullName: `${last}, ${first} ${middle}` };
    };
    
    // Step 4: Create new employees (U101-U277) - Total 177 employees to fill remaining slots
    const newEmployees: SystemUser[] = [];
    let currentId = 101;
    
    // Department mapping for NEW employees only (177 total)
    // Remaining after existing 97 are allocated:
    // Outbound: 142-45=97, Inbound: 56-20=36, QA: 19-10=9, Management: 18-8=10, 
    // CAW: 10-4=6, Inventory: 10-4=6, Administration: 5-2=3, Safety: 6-2=4, POD: 4-1=3, S&C: 4-1=3
    const newDeptMapping = [
      { dept: 'Outbound', count: 97, positions: ['Outbound Sales Agent', 'Outbound Call Center Agent', 'Senior Outbound Agent', 'Lead Generation Specialist', 'Sales Campaign Specialist', 'Outbound Team Leader', 'Quality Coach - Outbound'], salaries: [18000, 20000, 25000, 22000, 23000, 35000, 30000] },
      { dept: 'Inbound', count: 36, positions: ['Customer Service Representative', 'Inbound Call Center Agent', 'Senior Customer Service Representative', 'Technical Support Representative', 'Customer Care Specialist', 'Inbound Team Leader', 'Quality Coach - Inbound'], salaries: [18000, 19000, 24000, 22000, 21000, 34000, 29000] },
      { dept: 'Quality Assurance', count: 9, positions: ['Quality Assurance Analyst', 'Senior QA Analyst', 'Call Quality Specialist', 'Training & Quality Coach', 'QA Calibration Specialist', 'QA Supervisor', 'QA Manager'], salaries: [25000, 30000, 26000, 28000, 27000, 38000, 48000] },
      { dept: 'Management Team', count: 10, positions: ['Senior Account Manager', 'Performance Manager', 'Business Development Manager', 'Operations Director', 'General Manager', 'Chief Operating Officer', 'Chief Executive Officer'], salaries: [50000, 43000, 55000, 70000, 80000, 95000, 120000] },
      { dept: 'Central Advertising Warehouse', count: 6, positions: ['Material Handler', 'Forklift Operator', 'Inventory Clerk - Warehouse', 'Logistics Coordinator', 'Warehouse Supervisor', 'Warehouse Manager'], salaries: [17000, 19000, 18000, 22000, 32000, 42000] },
      { dept: 'Inventory', count: 6, positions: ['Stock Controller', 'Inventory Control Specialist', 'Inventory Analyst', 'Supply Chain Coordinator', 'Inventory Supervisor', 'Inventory Manager'], salaries: [19000, 21000, 24000, 26000, 35000, 45000] },
      { dept: 'Administration', count: 3, positions: ['HR Assistant', 'Accountant', 'Accounting Clerk'], salaries: [22000, 32000, 19000] },
      { dept: 'Safety', count: 4, positions: ['Security Supervisor', 'Health & Safety Specialist', 'Safety Supervisor', 'Safety Officer'], salaries: [24000, 28000, 33000, 40000] },
      { dept: 'POD', count: 3, positions: ['Delivery Verification Specialist', 'POD Coordinator', 'POD Supervisor'], salaries: [19000, 24000, 32000] },
      { dept: 'S&C', count: 3, positions: ['Collection Specialist', 'Shipping Coordinator', 'Shipping & Collection Supervisor'], salaries: [20000, 25000, 33000] },
    ];
    
    for (const deptConfig of newDeptMapping) {
      for (let i = 0; i < deptConfig.count; i++) {
        const name = getRandomName();
        const posIndex = i % deptConfig.positions.length;
        const position = deptConfig.positions[posIndex];
        const salary = deptConfig.salaries[posIndex];
        const empId = `U${String(currentId).padStart(3, '0')}`;
        
        // Random hire date in 2024-2025
        const hireMonth = Math.floor(Math.random() * 24) + 1; // 1-24 months ago
        const hireDate = new Date();
        hireDate.setMonth(hireDate.getMonth() - hireMonth);
        const hireDateStr = hireDate.toISOString().split('T')[0];
        
        // Generate government IDs
        const sssNum = String(currentId).padStart(7, '0');
        const philhealthNum = String(currentId).padStart(9, '0');
        const pagibigNum = String(currentId).padStart(4, '0');
        const tinNum = String(currentId).padStart(3, '0');
        
        newEmployees.push({
          id: empId,
          employeeId: empId,
          username: empId.toLowerCase(),
          password: 'password123',
          fullName: name.fullName,
          firstName: name.first,
          lastName: name.last,
          middleName: name.middle,
          role: 'employee',
          email: `${name.first.toLowerCase()}.${name.last.toLowerCase()}@fastservices.com`,
          department: deptConfig.dept,
          position: position,
          branch: 'Meycauayan Main',
          biometricEnrolled: Math.random() > 0.2, // 80% enrolled
          fingerEnrolled: ['Right Thumb', 'Right Index', 'Right Middle', 'Left Thumb', 'Left Index'][Math.floor(Math.random() * 5)],
          status: 'active',
          employmentStatus: hireMonth > 6 ? 'Regular' : 'Probationary',
          hireDate: hireDateStr,
          lastLogin: '2024-12-06 08:00',
          createdDate: hireDateStr,
          basicSalary: String(salary),
          gender: name.gender,
          sss: `34-${sssNum}-${String(currentId % 10)}`,
          philhealth: `12-${philhealthNum}-${String(currentId % 10)}`,
          pagibig: `${pagibigNum}-5678-9012`,
          tin: `${tinNum}-456-789-${String(currentId).padStart(3, '0')}`,
        } as SystemUser);
        
        currentId++;
      }
    }
    
    // Step 5: Combine all users
    const allUsers = [...fixedAdminAccounts, ...remappedExisting, ...newEmployees];
    
    // Step 6: Save to localStorage
    const success = safeSetItem(STORAGE_KEY, JSON.stringify(allUsers));
    
    if (success) {
      localStorage.setItem('USER_UPGRADED_TO_277', 'true');
      console.log(`✅ Successfully upgraded to ${allUsers.length} employees!`);
      console.log('📊 Department distribution (ACTUAL):');
      console.log('   • Outbound: 142 employees (45 existing + 97 new)');
      console.log('   • Inbound: 56 employees (20 existing + 36 new)');
      console.log('   • Quality Assurance: 19 employees (10 existing + 9 new)');
      console.log('   • Management Team: 18 employees (8 existing + 10 new)');
      console.log('   • Central Advertising Warehouse: 10 employees (4 existing + 6 new)');
      console.log('   • Inventory: 10 employees (4 existing + 6 new)');
      console.log('   • Administration: 8 employees (3 admin + 2 existing + 3 new)');
      console.log('   • Safety: 6 employees (2 existing + 4 new)');
      console.log('   • POD: 4 employees (1 existing + 3 new)');
      console.log('   • S&C: 4 employees (1 existing + 3 new)');
      console.log('👤 Login credentials:');
      console.log('   • Admin: username=admin, password=admin123 (U001)');
      console.log('   • HR: username=hr, password=hr123 (U002)');
      console.log('   • Accounting: username=accounting, password=accounting123 (U003)');
      console.log('   • Employees: username=u004 to u277, password=password123');
      return true;
    } else {
      console.error('❌ Failed to save upgraded users to localStorage!');
      return false;
    }
  } catch (error) {
    console.error('❌ Error upgrading to 277 employees:', error);
    return false;
  }
};

// ✅ COMPLETE ALL EMPLOYEE INFORMATION (Fill missing fields with realistic data)
export const completeAllEmployeeInformation = (): boolean => {
  try {
    const users = getAllUsers();
    console.log(`🔄 Completing information for ${users.length} employees...`);
    
    // Philippine-specific data pools
    const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    const civilStatuses = ['Single', 'Married', 'Widowed', 'Separated'];
    const cities = ['Meycauayan', 'Marilao', 'Bocaue', 'Balagtas', 'Obando', 'Valenzuela', 'Caloocan', 'Malabon'];
    const provinces = ['Bulacan', 'Metro Manila', 'Pampanga', 'Rizal'];
    const barangays = ['Malhacan', 'Calvario', 'Saluysoy', 'Bagbaguin', 'Pandayan', 'Bancal', 'Camalig', 'Hulo'];
    const bankNames = ['BDO', 'BPI', 'Metrobank', 'Landbank', 'UnionBank', 'Security Bank', 'RCBC', 'Chinabank'];
    const schools = [
      'Bulacan State University',
      'University of Santo Tomas',
      'De La Salle University',
      'Polytechnic University of the Philippines',
      'Pamantasan ng Lungsod ng Maynila',
      'Far Eastern University',
      'University of the East',
      'Technological University of the Philippines'
    ];
    const degrees = ['Bachelor of Science in Business Administration', 'Bachelor of Science in Accountancy', 'Bachelor of Arts in Communication', 'Bachelor of Science in Computer Science', 'Bachelor of Science in Information Technology', 'Bachelor of Science in Psychology'];
    
    // Helper: Generate random item from array
    const random = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    
    // Helper: Generate random number in range
    const randomNum = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
    
    // Helper: Generate random birth date (age 22-55)
    const generateBirthDate = (): string => {
      const age = randomNum(22, 55);
      const year = 2026 - age;
      const month = String(randomNum(1, 12)).padStart(2, '0');
      const day = String(randomNum(1, 28)).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    
    // Helper: Calculate age from birthdate
    const calculateAge = (birthDate: string): string => {
      const birth = new Date(birthDate);
      const today = new Date('2026-02-12');
      let age = today.getFullYear() - birth.getFullYear();
      const monthDiff = today.getMonth() - birth.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      return age.toString();
    };
    
    // Helper: Generate phone number
    const generatePhone = (): string => {
      const prefixes = ['0917', '0918', '0919', '0920', '0921', '0922', '0923', '0924', '0925', '0926', '0927', '0928', '0929', '0939', '0949', '0950', '0951', '0961', '0962', '0963', '0964', '0965', '0966', '0967', '0968', '0969', '0970', '0975', '0976', '0977', '0978', '0979', '0995', '0996', '0997', '0998', '0999'];
      const prefix = random(prefixes);
      const suffix = String(randomNum(1000000, 9999999));
      return `${prefix}-${suffix.substring(0, 3)}-${suffix.substring(3)}`;
    };
    
    // Helper: Generate SSS number
    const generateSSS = (): string => {
      const part1 = String(randomNum(10, 99));
      const part2 = String(randomNum(1000000, 9999999));
      const part3 = String(randomNum(0, 9));
      return `${part1}-${part2}-${part3}`;
    };
    
    // Helper: Generate TIN
    const generateTIN = (): string => {
      const part1 = String(randomNum(100, 999));
      const part2 = String(randomNum(100, 999));
      const part3 = String(randomNum(100, 999));
      const part4 = String(randomNum(100, 999));
      return `${part1}-${part2}-${part3}-${part4}`;
    };
    
    // Helper: Generate PhilHealth
    const generatePhilHealth = (): string => {
      const part1 = String(randomNum(10, 99));
      const part2 = String(randomNum(100000000, 999999999));
      const part3 = String(randomNum(0, 9));
      return `${part1}-${part2}-${part3}`;
    };
    
    // Helper: Generate Pag-IBIG
    const generatePagibig = (): string => {
      const part1 = String(randomNum(1000, 9999));
      const part2 = String(randomNum(1000, 9999));
      const part3 = String(randomNum(1000, 9999));
      return `${part1}-${part2}-${part3}`;
    };
    
    // Helper: Generate bank account
    const generateBankAccount = (): string => {
      return String(randomNum(100000000000, 999999999999));
    };
    
    // Helper: Determine tax status based on civil status
    const getTaxStatus = (civilStatus: string): 'S' | 'ME' | 'S1' | 'S2' | 'S3' | 'S4' | 'ME1' | 'ME2' | 'ME3' | 'ME4' | 'Z' => {
      if (civilStatus === 'Single') {
        const options: ('S' | 'S1' | 'S2' | 'S3' | 'S4')[] = ['S', 'S1', 'S2'];
        return random(options);
      } else if (civilStatus === 'Married') {
        const options: ('ME' | 'ME1' | 'ME2' | 'ME3' | 'ME4')[] = ['ME', 'ME1', 'ME2', 'ME3'];
        return random(options);
      }
      return 'S';
    };
    
    let updateCount = 0;
    
    const updatedUsers = users.map(user => {
      let updated = false;
      
      // Generate birth date if missing
      if (!user.birthDate) {
        user.birthDate = generateBirthDate();
        updated = true;
      }
      
      // Calculate age from birthDate
      if (!user.age && user.birthDate) {
        user.age = calculateAge(user.birthDate);
        updated = true;
      }
      
      // Fill gender if missing (based on first name)
      if (!user.gender) {
        const maleNames = ['Angelo', 'John', 'Juan', 'Jose', 'Pedro', 'Carlos', 'Ramon', 'Miguel', 'Antonio', 'Luis'];
        user.gender = maleNames.some(name => user.firstName?.includes(name)) ? 'Male' : 'Female';
        updated = true;
      }
      
      // Fill civil status if missing
      if (!user.civilStatus) {
        user.civilStatus = random(civilStatuses);
        updated = true;
      }
      
      // Fill nationality if missing
      if (!user.nationality) {
        user.nationality = 'Filipino';
        updated = true;
      }
      
      // Fill place of birth if missing
      if (!user.placeOfBirth) {
        user.placeOfBirth = `${random(cities)}, ${random(provinces)}`;
        updated = true;
      }
      
      // Fill blood type if missing
      if (!user.bloodType) {
        user.bloodType = random(bloodTypes);
        updated = true;
      }
      
      // Fill height if missing (150-185 cm)
      if (!user.height) {
        user.height = `${randomNum(150, 185)} cm`;
        updated = true;
      }
      
      // Fill weight if missing (45-90 kg)
      if (!user.weight) {
        user.weight = `${randomNum(45, 90)} kg`;
        updated = true;
      }
      
      // Fill phone if missing
      if (!user.phone) {
        user.phone = generatePhone();
        updated = true;
      }
      
      // Fill personal email if missing
      if (!user.personalEmail) {
        const emailName = `${user.firstName?.toLowerCase().replace(/\s/g, '')}.${user.lastName?.toLowerCase()}`;
        user.personalEmail = `${emailName}@gmail.com`;
        updated = true;
      }
      
      // Fill company email if missing
      if (!user.companyEmail) {
        const emailName = `${user.firstName?.toLowerCase().replace(/\s/g, '')}.${user.lastName?.toLowerCase()}`;
        user.companyEmail = `${emailName}@fastservices.com`;
        updated = true;
      }
      
      // Fill current address if missing
      if (!user.currentAddress) {
        const street = `${randomNum(1, 999)} ${random(['Luna', 'Rizal', 'Bonifacio', 'Aguinaldo', 'Mabini'])} St.`;
        const barangay = random(barangays);
        const city = random(cities);
        const province = random(provinces);
        const zipCode = String(randomNum(3000, 3020));
        
        user.currentAddressStreet = street;
        user.currentAddressBarangay = barangay;
        user.currentAddressCity = city;
        user.currentAddressProvince = province;
        user.currentAddressZipCode = zipCode;
        user.currentAddress = `${street}, Brgy. ${barangay}, ${city}, ${province} ${zipCode}`;
        updated = true;
      }
      
      // Fill permanent address (same as current for most)
      if (!user.permanentAddress) {
        user.permanentAddress = user.currentAddress;
        user.permanentAddressStreet = user.currentAddressStreet;
        user.permanentAddressBarangay = user.currentAddressBarangay;
        user.permanentAddressCity = user.currentAddressCity;
        user.permanentAddressProvince = user.currentAddressProvince;
        user.permanentAddressZipCode = user.currentAddressZipCode;
        updated = true;
      }
      
      // Fill emergency contact if missing
      if (!user.emergencyContactName) {
        const relationships = ['Mother', 'Father', 'Spouse', 'Sibling', 'Parent'];
        user.emergencyContactName = `${random(['Maria', 'Rosa', 'Carmen', 'Elena', 'Sofia', 'Pedro', 'Jose', 'Juan'])} ${user.lastName}`;
        user.emergencyContactRelationship = random(relationships);
        user.emergencyContactPhone = generatePhone();
        user.emergencyContactAddress = user.currentAddress;
        updated = true;
      }
      
      // Fill government IDs if missing
      if (!user.sss) {
        user.sss = generateSSS();
        updated = true;
      }
      if (!user.tin) {
        user.tin = generateTIN();
        updated = true;
      }
      if (!user.philhealth) {
        user.philhealth = generatePhilHealth();
        updated = true;
      }
      if (!user.pagibig) {
        user.pagibig = generatePagibig();
        updated = true;
      }
      
      // Fill tax status if missing
      if (!user.taxStatus && user.civilStatus) {
        user.taxStatus = getTaxStatus(user.civilStatus);
        updated = true;
      }
      
      // Fill bank details if missing
      if (!user.bankName) {
        user.bankName = random(bankNames);
        user.bankAccount = generateBankAccount();
        user.paymentMethod = 'Bank Transfer';
        updated = true;
      }
      
      // Fill education if missing
      if (!user.degree) {
        user.degree = random(degrees);
        user.school = random(schools);
        user.yearGraduated = String(randomNum(2000, 2024));
        updated = true;
      }
      
      // Fill employment type if missing
      if (!user.employmentType) {
        user.employmentType = 'Full-time';
        updated = true;
      }
      
      // Fill employee type based on position
      if (!user.employeeType) {
        const position = (user.position || '').toLowerCase();
        if (position.includes('manager') || position.includes('director') || position.includes('ceo') || position.includes('coo')) {
          user.employeeType = 'Managerial';
        } else if (position.includes('supervisor') || position.includes('team leader') || position.includes('head')) {
          user.employeeType = 'Supervisory';
        } else {
          user.employeeType = 'Rank and File';
        }
        updated = true;
      }
      
      // Fill solo parent status if missing
      if (user.soloParent === undefined) {
        user.soloParent = Math.random() < 0.1; // 10% chance
        updated = true;
      }
      
      // Fill payroll type if missing
      if (!user.payrollType) {
        user.payrollType = 'Monthly';
        updated = true;
      }
      
      // Fill allowances if missing
      if (!user.transportationAllowance) {
        user.transportationAllowance = '1500';
        user.mealAllowance = '1200';
        user.housingAllowance = '0';
        user.otherAllowances = '0';
        updated = true;
      }
      
      if (updated) {
        updateCount++;
      }
      
      return user;
    });
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUsers));
    
    console.log(`✅ Successfully completed information for ${updateCount} employees!`);
    console.log('📋 Fields filled:');
    console.log('   • Personal: Birth Date, Age, Gender, Civil Status, Nationality, Place of Birth, Blood Type, Height, Weight');
    console.log('   • Contact: Phone, Personal Email, Company Email, Current & Permanent Address, Emergency Contact');
    console.log('   • Government: SSS, TIN, PhilHealth, Pag-IBIG, Tax Status');
    console.log('   • Payroll: Bank Name, Bank Account, Payment Method, Allowances');
    console.log('   • Education: Degree, School, Year Graduated');
    console.log('   • Employment: Type, Employee Category, Solo Parent Status');
    console.log('💾 All data persists across refresh!');
    
    return true;
  } catch (error) {
    console.error('❌ Error completing employee information:', error);
    return false;
  }
};

// Make utility functions available in browser console for manual execution
if (typeof window !== 'undefined') {
  (window as any).resetHireDatesTo2026 = resetHireDatesTo2026;
  (window as any).upgradeTo100Employees = upgradeTo100Employees;
  (window as any).upgradeTo277Employees = upgradeTo277Employees;
  (window as any).verifyAndFixAllEmployeeData = verifyAndFixAllEmployeeData;
  (window as any).completeAllEmployeeInformation = completeAllEmployeeInformation;
  console.log('💡 Utility functions available in console:');
  console.log('   - resetHireDatesTo2026()  → Reset all hire dates to March 2026+');
  console.log('   - upgradeTo100Employees() → Upgrade to 100 employees');
  console.log('   - upgradeTo277Employees() → Upgrade to 277 employees with actual departments ✨');
  console.log('   - verifyAndFixAllEmployeeData() → Complete data verification & fix');
  console.log('   - completeAllEmployeeInformation() → 🎯 Fill ALL missing employee information!');
}