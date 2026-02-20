// Organization Storage - Departments, Branches, Positions, Structure
export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  headId: string;
  headName: string;
  employeeCount: number;
  branch: string;
  status: 'active' | 'inactive';
  createdDate: string;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  address: string;
  contactNumber: string;
  email: string;
  managerName: string;
  employeeCount: number;
  status: 'active' | 'inactive';
  createdDate: string;
}

export interface Position {
  id: string;
  name: string;
  department: string;
  description: string;
  status: 'active' | 'inactive';
  createdDate: string;
}

// ==================== HELPER FUNCTIONS ====================

// Get actual employee count per department from user data
export const getActualEmployeeCount = (departmentName: string): number => {
  const users = JSON.parse(localStorage.getItem('system_users') || '[]');
  return users.filter((user: any) => user.department === departmentName && user.status === 'active').length;
};

// Update all department employee counts with actual data
export const updateDepartmentEmployeeCounts = (): void => {
  const departments = getAllDepartments();
  const updated = departments.map(dept => ({
    ...dept,
    employeeCount: getActualEmployeeCount(dept.name),
  }));
  localStorage.setItem('departments', JSON.stringify(updated));
};

// ✅ AUTO-ASSIGN Department Heads based on highest positions (Supervisor/Manager/Leader)
export const autoAssignDepartmentHeads = (): void => {
  const departments = getAllDepartments();
  const allUsers = JSON.parse(localStorage.getItem('system_users') || '[]');
  
  // Leadership position hierarchy (highest to lowest priority)
  const leadershipKeywords = [
    'chief executive officer',
    'chief operating officer',
    'general manager',
    'operations director',
    'director',
    'manager',
    'supervisor',
    'team leader',
    'officer',
    'head',
  ];
  
  const updated = departments.map(dept => {
    // Skip if department already has heads assigned
    if (dept.headName && dept.headName.trim() !== '') {
      return dept;
    }
    
    // Get all employees in this department with leadership positions
    const departmentEmployees = allUsers.filter((user: any) => 
      user.department === dept.name && user.status === 'active'
    );
    
    // Find employees with leadership positions
    const leaders = departmentEmployees.filter((user: any) => {
      const position = (user.position || '').toLowerCase();
      return leadershipKeywords.some(keyword => position.includes(keyword));
    });
    
    if (leaders.length === 0) {
      return dept; // No leaders found, keep empty
    }
    
    // Sort leaders by position hierarchy
    const sortedLeaders = leaders.sort((a: any, b: any) => {
      const posA = (a.position || '').toLowerCase();
      const posB = (b.position || '').toLowerCase();
      
      const priorityA = leadershipKeywords.findIndex(kw => posA.includes(kw));
      const priorityB = leadershipKeywords.findIndex(kw => posB.includes(kw));
      
      return priorityA - priorityB; // Lower index = higher priority
    });
    
    // Assign top 1-2 leaders as department heads
    const topLeaders = sortedLeaders.slice(0, 2);
    const headNames = topLeaders.map((user: any) => user.fullName).join(', ');
    const headIds = topLeaders.map((user: any) => user.employeeId).join(', ');
    
    return {
      ...dept,
      headName: headNames,
      headId: headIds,
    };
  });
  
  localStorage.setItem('departments', JSON.stringify(updated));
  console.log('✅ Department heads auto-assigned successfully!');
};

// ==================== DEPARTMENTS ====================

export const getAllDepartments = (): Department[] => {
  const stored = localStorage.getItem('departments');
  return stored ? JSON.parse(stored) : [];
};

export const getDepartmentById = (id: string): Department | null => {
  const departments = getAllDepartments();
  return departments.find(d => d.id === id) || null;
};

export const addDepartment = (dept: Omit<Department, 'id'>): Department => {
  const departments = getAllDepartments();
  
  // Generate unique ID with counter to avoid duplicates
  let newId = `DEPT${Date.now()}`;
  let counter = 0;
  while (departments.some(d => d.id === newId)) {
    counter++;
    newId = `DEPT${Date.now()}${counter}`;
  }
  
  const newDept = {
    ...dept,
    id: newId,
  };
  departments.push(newDept);
  localStorage.setItem('departments', JSON.stringify(departments));
  return newDept;
};

export const updateDepartment = (id: string, updates: Partial<Department>): boolean => {
  const departments = getAllDepartments();
  const index = departments.findIndex(d => d.id === id);
  if (index !== -1) {
    departments[index] = { ...departments[index], ...updates };
    localStorage.setItem('departments', JSON.stringify(departments));
    return true;
  }
  return false;
};

export const deleteDepartment = (id: string): boolean => {
  const departments = getAllDepartments();
  const filtered = departments.filter(d => d.id !== id);
  localStorage.setItem('departments', JSON.stringify(filtered));
  return true;
};

// ==================== BRANCHES ====================

export const getAllBranches = (): Branch[] => {
  const stored = localStorage.getItem('branches');
  return stored ? JSON.parse(stored) : [];
};

export const getBranchById = (id: string): Branch | null => {
  const branches = getAllBranches();
  return branches.find(b => b.id === id) || null;
};

export const addBranch = (branch: Omit<Branch, 'id'>): Branch => {
  const branches = getAllBranches();
  
  // Generate unique ID with counter to avoid duplicates
  let newId = `BR${Date.now()}`;
  let counter = 0;
  while (branches.some(b => b.id === newId)) {
    counter++;
    newId = `BR${Date.now()}${counter}`;
  }
  
  const newBranch = {
    ...branch,
    id: newId,
  };
  branches.push(newBranch);
  localStorage.setItem('branches', JSON.stringify(branches));
  return newBranch;
};

export const updateBranch = (id: string, updates: Partial<Branch>): boolean => {
  const branches = getAllBranches();
  const index = branches.findIndex(b => b.id === id);
  if (index !== -1) {
    branches[index] = { ...branches[index], ...updates };
    localStorage.setItem('branches', JSON.stringify(branches));
    return true;
  }
  return false;
};

export const deleteBranch = (id: string): boolean => {
  const branches = getAllBranches();
  const filtered = branches.filter(b => b.id !== id);
  localStorage.setItem('branches', JSON.stringify(filtered));
  return true;
};

// ==================== POSITIONS ====================

export const getAllPositions = (): Position[] => {
  const stored = localStorage.getItem('positions');
  return stored ? JSON.parse(stored) : [];
};

export const getPositionById = (id: string): Position | null => {
  const positions = getAllPositions();
  return positions.find(p => p.id === id) || null;
};

export const addPosition = (position: Omit<Position, 'id'>): Position => {
  const positions = getAllPositions();
  
  // Check if position with same name and department already exists
  const existingPosition = positions.find(
    p => p.name === position.name && p.department === position.department
  );
  
  if (existingPosition) {
    console.log(`⚠️ Position "${position.name}" in "${position.department}" already exists, skipping...`);
    return existingPosition;
  }
  
  // Generate unique ID with counter to avoid duplicates
  let newId = `POS${Date.now()}`;
  let counter = 0;
  while (positions.some(p => p.id === newId)) {
    counter++;
    newId = `POS${Date.now()}${counter}`;
  }
  
  const newPosition = {
    ...position,
    id: newId,
  };
  positions.push(newPosition);
  localStorage.setItem('positions', JSON.stringify(positions));
  return newPosition;
};

export const updatePosition = (id: string, updates: Partial<Position>): boolean => {
  const positions = getAllPositions();
  const index = positions.findIndex(p => p.id === id);
  if (index !== -1) {
    positions[index] = { ...positions[index], ...updates };
    localStorage.setItem('positions', JSON.stringify(positions));
    return true;
  }
  return false;
};

export const deletePosition = (id: string): boolean => {
  const positions = getAllPositions();
  const filtered = positions.filter(p => p.id !== id);
  localStorage.setItem('positions', JSON.stringify(filtered));
  return true;
};

// ==================== INITIALIZE DEFAULT DATA ====================

// Clean up duplicate IDs (in case they exist from previous bugs)
const cleanupDuplicates = () => {
  // Clean departments
  const departments = getAllDepartments();
  const seenIds = new Set<string>();
  const uniqueDepts = departments.filter(dept => {
    if (seenIds.has(dept.id)) {
      return false; // Skip duplicate
    }
    seenIds.add(dept.id);
    return true;
  });
  
  if (uniqueDepts.length !== departments.length) {
    localStorage.setItem('departments', JSON.stringify(uniqueDepts));
  }

  // Clean branches
  const branches = getAllBranches();
  const seenBranchIds = new Set<string>();
  const uniqueBranches = branches.filter(branch => {
    if (seenBranchIds.has(branch.id)) {
      return false; // Skip duplicate
    }
    seenBranchIds.add(branch.id);
    return true;
  });
  
  if (uniqueBranches.length !== branches.length) {
    localStorage.setItem('branches', JSON.stringify(uniqueBranches));
  }

  // Clean positions - Remove duplicates by ID AND by name+department combination
  const positions = getAllPositions();
  const seenPositionIds = new Set<string>();
  const seenPositionKeys = new Set<string>();
  const uniquePositions = positions.filter(position => {
    const positionKey = `${position.name}_${position.department}`;
    if (seenPositionIds.has(position.id) || seenPositionKeys.has(positionKey)) {
      return false; // Skip duplicate
    }
    seenPositionIds.add(position.id);
    seenPositionKeys.add(positionKey);
    return true;
  });
  
  if (uniquePositions.length !== positions.length) {
    localStorage.setItem('positions', JSON.stringify(uniquePositions));
    console.log(`🧹 Cleaned ${positions.length - uniquePositions.length} duplicate positions`);
  }
};

// Check if departments are from old sample data and need migration
const needsMigration = (): boolean => {
  const departments = getAllDepartments();
  if (departments.length === 0) return false;
  
  // Check if any old sample department names exist (old sample data OR old 5-user data)
  const oldDeptNames = ['Production', 'Quality Control', 'Warehouse', 'Human Resources', 'Accounting', 'Maintenance', 'IT', 'Operation', 'Cashier', 'Admin', 'QA'];
  const hasOldDepts = departments.some(dept => oldDeptNames.includes(dept.name));
  
  return hasOldDepts;
};

// Migrate from old sample data to actual data
const migrateToActualData = () => {
  console.log('🔄 Migrating to actual Fast Services Corporation data...');
  
  // Clear ALL old data (departments, branches, AND positions)
  localStorage.removeItem('departments');
  localStorage.removeItem('branches');
  localStorage.removeItem('positions');
  
  // Initialize with actual data
  initializeActualDepartments();
  
  console.log('✅ Migration complete! Loaded 10 departments and 67 positions.');
};

// Initialize departments with actual data
const initializeActualDepartments = () => {
  // Initialize Branches based on actual data
  addBranch({
    name: 'Meycauayan Main',
    code: 'MYC-MAIN',
    address: 'Meycauayan, Bulacan',
    contactNumber: '(044) 123-4567',
    email: 'main@fastservices.com',
    managerName: 'TBD',
    employeeCount: 0, // Will be calculated from actual users
    status: 'active',
    createdDate: '2024-01-15',
  });

  // ✅ Initialize Departments based on ACTUAL Fast Services Corporation data
  const departments = [
    {
      name: 'Outbound',
      code: 'OUT',
      description: 'Outbound sales and telemarketing operations',
      headName: '',
      headId: '',
      employeeCount: 142,
      branch: 'Meycauayan Main',
      status: 'active' as const,
      createdDate: '2024-01-15',
    },
    {
      name: 'Inbound',
      code: 'IN',
      description: 'Inbound customer service and support',
      headName: '',
      headId: '',
      employeeCount: 56,
      branch: 'Meycauayan Main',
      status: 'active' as const,
      createdDate: '2024-01-15',
    },
    {
      name: 'Quality Assurance',
      code: 'QA',
      description: 'Quality assurance and call monitoring',
      headName: '',
      headId: '',
      employeeCount: 19,
      branch: 'Meycauayan Main',
      status: 'active' as const,
      createdDate: '2024-01-15',
    },
    {
      name: 'Management Team',
      code: 'MGT',
      description: 'Executive and senior management',
      headName: '',
      headId: '',
      employeeCount: 18,
      branch: 'Meycauayan Main',
      status: 'active' as const,
      createdDate: '2024-01-15',
    },
    {
      name: 'Central Advertising Warehouse',
      code: 'CAW',
      description: 'Warehouse and logistics operations',
      headName: '',
      headId: '',
      employeeCount: 10,
      branch: 'Meycauayan Main',
      status: 'active' as const,
      createdDate: '2024-01-15',
    },
    {
      name: 'Inventory',
      code: 'INV',
      description: 'Inventory management and control',
      headName: '',
      headId: '',
      employeeCount: 10,
      branch: 'Meycauayan Main',
      status: 'active' as const,
      createdDate: '2024-01-15',
    },
    {
      name: 'Administration',
      code: 'ADM',
      description: 'HR, Admin, and Accounting functions',
      headName: '',
      headId: '',
      employeeCount: 8,
      branch: 'Meycauayan Main',
      status: 'active' as const,
      createdDate: '2024-01-15',
    },
    {
      name: 'Safety',
      code: 'SAF',
      description: 'Safety and security operations',
      headName: '',
      headId: '',
      employeeCount: 6,
      branch: 'Meycauayan Main',
      status: 'active' as const,
      createdDate: '2024-01-15',
    },
    {
      name: 'POD',
      code: 'POD',
      description: 'Proof of Delivery operations',
      headName: '',
      headId: '',
      employeeCount: 4,
      branch: 'Meycauayan Main',
      status: 'active' as const,
      createdDate: '2024-01-15',
    },
    {
      name: 'S&C',
      code: 'SNC',
      description: 'Shipping and Collection operations',
      headName: '',
      headId: '',
      employeeCount: 4,
      branch: 'Meycauayan Main',
      status: 'active' as const,
      createdDate: '2024-01-15',
    },
  ];

  departments.forEach(dept => addDepartment(dept));
  
  // ✅ Initialize ALL 69 Positions based on ACTUAL Fast Services Corporation structure
  const positions = [
    // OUTBOUND DEPARTMENT (142 employees)
    { name: 'Outbound Team Leader', department: 'Outbound', description: 'Leads outbound sales teams', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Outbound Sales Agent', department: 'Outbound', description: 'Handles outbound sales calls', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Senior Outbound Agent', department: 'Outbound', description: 'Senior outbound sales specialist', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Lead Generation Specialist', department: 'Outbound', description: 'Generates sales leads', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Sales Campaign Specialist', department: 'Outbound', description: 'Manages sales campaigns', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Outbound Call Center Agent', department: 'Outbound', description: 'General outbound call center agent', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Quality Coach - Outbound', department: 'Outbound', description: 'Coaches outbound team quality', status: 'active' as const, createdDate: '2024-01-15' },

    // INBOUND DEPARTMENT (56 employees)
    { name: 'Inbound Team Leader', department: 'Inbound', description: 'Leads inbound service teams', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Customer Service Representative', department: 'Inbound', description: 'Handles customer inquiries', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Senior Customer Service Representative', department: 'Inbound', description: 'Senior CSR specialist', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Technical Support Representative', department: 'Inbound', description: 'Provides technical support', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Customer Care Specialist', department: 'Inbound', description: 'Specialized customer care', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Inbound Call Center Agent', department: 'Inbound', description: 'General inbound call center agent', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Quality Coach - Inbound', department: 'Inbound', description: 'Coaches inbound team quality', status: 'active' as const, createdDate: '2024-01-15' },

    // QUALITY ASSURANCE DEPARTMENT (19 employees)
    { name: 'QA Manager', department: 'Quality Assurance', description: 'Manages quality assurance operations', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'QA Supervisor', department: 'Quality Assurance', description: 'Supervises QA team', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Quality Assurance Analyst', department: 'Quality Assurance', description: 'Analyzes call quality', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Senior QA Analyst', department: 'Quality Assurance', description: 'Senior quality analyst', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Call Quality Specialist', department: 'Quality Assurance', description: 'Specializes in call quality', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Training & Quality Coach', department: 'Quality Assurance', description: 'Trains and coaches quality standards', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'QA Calibration Specialist', department: 'Quality Assurance', description: 'Calibrates quality metrics', status: 'active' as const, createdDate: '2024-01-15' },

    // MANAGEMENT TEAM (18 employees)
    { name: 'Chief Executive Officer', department: 'Management Team', description: 'CEO of the organization', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Chief Operating Officer', department: 'Management Team', description: 'COO of the organization', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Operations Manager', department: 'Management Team', description: 'Manages daily operations', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Operations Director', department: 'Management Team', description: 'Directs operations strategy', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'General Manager', department: 'Management Team', description: 'General management oversight', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Business Development Manager', department: 'Management Team', description: 'Manages business development', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Account Manager', department: 'Management Team', description: 'Manages client accounts', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Senior Account Manager', department: 'Management Team', description: 'Senior account management', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Project Manager', department: 'Management Team', description: 'Manages projects', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Performance Manager', department: 'Management Team', description: 'Manages performance metrics', status: 'active' as const, createdDate: '2024-01-15' },

    // CENTRAL ADVERTISING WAREHOUSE (10 employees)
    { name: 'Warehouse Manager', department: 'Central Advertising Warehouse', description: 'Manages warehouse operations', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Warehouse Supervisor', department: 'Central Advertising Warehouse', description: 'Supervises warehouse staff', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Warehouse Staff', department: 'Central Advertising Warehouse', description: 'General warehouse operations', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Logistics Coordinator', department: 'Central Advertising Warehouse', description: 'Coordinates logistics', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Inventory Clerk - Warehouse', department: 'Central Advertising Warehouse', description: 'Manages warehouse inventory', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Forklift Operator', department: 'Central Advertising Warehouse', description: 'Operates forklift equipment', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Material Handler', department: 'Central Advertising Warehouse', description: 'Handles materials and goods', status: 'active' as const, createdDate: '2024-01-15' },

    // INVENTORY DEPARTMENT (10 employees)
    { name: 'Inventory Manager', department: 'Inventory', description: 'Manages inventory operations', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Inventory Supervisor', department: 'Inventory', description: 'Supervises inventory team', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Inventory Analyst', department: 'Inventory', description: 'Analyzes inventory data', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Inventory Control Specialist', department: 'Inventory', description: 'Controls inventory levels', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Stock Controller', department: 'Inventory', description: 'Controls stock movement', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Inventory Clerk', department: 'Inventory', description: 'Handles inventory records', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Supply Chain Coordinator', department: 'Inventory', description: 'Coordinates supply chain', status: 'active' as const, createdDate: '2024-01-15' },

    // ADMINISTRATION DEPARTMENT (8 employees: 3 HR + 2 Admin + 3 Accounting)
    { name: 'HR Manager', department: 'Administration', description: 'Manages human resources', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'HR Specialist', department: 'Administration', description: 'HR specialist functions', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'HR Assistant', department: 'Administration', description: 'Assists HR operations', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Admin Manager', department: 'Administration', description: 'Manages administrative operations', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Administrative Assistant', department: 'Administration', description: 'Provides administrative support', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Accounting Manager', department: 'Administration', description: 'Manages accounting operations', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Accountant', department: 'Administration', description: 'Handles accounting tasks', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Accounting Clerk', department: 'Administration', description: 'Assists with accounting records', status: 'active' as const, createdDate: '2024-01-15' },

    // SAFETY DEPARTMENT (6 employees)
    { name: 'Safety Officer', department: 'Safety', description: 'Manages safety compliance', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Safety Supervisor', department: 'Safety', description: 'Supervises safety team', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Health & Safety Specialist', department: 'Safety', description: 'Specializes in health and safety', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Security Guard', department: 'Safety', description: 'Provides security services', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Security Supervisor', department: 'Safety', description: 'Supervises security personnel', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Safety Coordinator', department: 'Safety', description: 'Coordinates safety programs', status: 'active' as const, createdDate: '2024-01-15' },

    // POD - PROOF OF DELIVERY (4 employees)
    { name: 'POD Supervisor', department: 'POD', description: 'Supervises POD operations', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'POD Coordinator', department: 'POD', description: 'Coordinates proof of delivery', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Delivery Verification Specialist', department: 'POD', description: 'Verifies delivery completion', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'POD Clerk', department: 'POD', description: 'Handles POD documentation', status: 'active' as const, createdDate: '2024-01-15' },

    // S&C - SHIPPING & COLLECTION (4 employees)
    { name: 'Shipping & Collection Supervisor', department: 'S&C', description: 'Supervises shipping and collection', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Shipping Coordinator', department: 'S&C', description: 'Coordinates shipping operations', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Collection Specialist', department: 'S&C', description: 'Handles collection processes', status: 'active' as const, createdDate: '2024-01-15' },
    { name: 'Logistics Assistant', department: 'S&C', description: 'Assists with logistics tasks', status: 'active' as const, createdDate: '2024-01-15' },
  ];

  positions.forEach(pos => addPosition(pos));
  
  // Update employee counts with actual data
  updateDepartmentEmployeeCounts();
};

export const initializeOrganizationData = () => {
  // First, clean up any duplicates
  cleanupDuplicates();

  // Check if migration is needed
  if (needsMigration()) {
    migrateToActualData();
    return;
  }

  // Initialize Branches, Departments, and Positions if needed
  if (getAllBranches().length === 0 || getAllDepartments().length === 0 || getAllPositions().length === 0) {
    initializeActualDepartments();
  } else {
    // If data exists and no migration needed, just update employee counts
    updateDepartmentEmployeeCounts();
  }
  
  // ✅ Auto-assign department heads after initialization
  autoAssignDepartmentHeads();
};