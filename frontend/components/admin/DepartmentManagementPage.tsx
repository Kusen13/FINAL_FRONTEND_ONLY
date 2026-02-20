import { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Trash2, Users, Building2, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  getAllDepartments,
  addDepartment,
  updateDepartment,
  deleteDepartment,
  Department,
  getAllBranches,
  updateDepartmentEmployeeCounts,
} from '../../utils/organizationStorage';
import { getAllUsers } from '../../utils/userStorage';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger';

function DepartmentManagementPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [positions, setPositions] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPosition, setFilterPosition] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    headName: '',
    headId: '',
    branch: 'Meycauayan Main',
    description: '',
    status: 'active' as 'active' | 'inactive',
  });
  
  // ✅ NEW: State for multiple department heads
  const [departmentHeads, setDepartmentHeads] = useState<string[]>(['']);
  
  // ✅ Form refs to capture input values
  const nameRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const branchRef = useRef<HTMLSelectElement>(null);
  const statusRef = useRef<HTMLSelectElement>(null);

  // Load departments and branches
  useEffect(() => {
    // Initialize organization data first (this will clean up duplicates and update employee counts)
    import('../../utils/organizationStorage').then(module => {
      module.initializeOrganizationData();
      loadDepartments();
      loadBranches();
      loadPositions();
    });
  }, []);

  const loadDepartments = () => {
    // Update employee counts before loading
    updateDepartmentEmployeeCounts();
    const depts = getAllDepartments();
    setDepartments(depts);
  };

  const loadBranches = () => {
    const allBranches = getAllBranches();
    setBranches(allBranches.map(b => b.name));
  };

  const loadPositions = () => {
    const storedPositions = localStorage.getItem('positions');
    if (storedPositions) {
      const parsedPositions = JSON.parse(storedPositions);
      // Get unique position names only (remove duplicates)
      const uniquePositions = Array.from(new Set(parsedPositions.map((p: any) => p.name)));
      setPositions(uniquePositions as string[]);
    }
  };
  
  // Get potential department heads - FILTERED by department name being edited
  const getPotentialHeads = (departmentName: string) => {
    return getAllUsers().filter(u => 
      u.department === departmentName && // ONLY same department
      u.status === 'active'
    );
  };

  // ✅ SAVE HANDLER - Create or Update Department
  const handleSaveDepartment = () => {
    const name = nameRef.current?.value.trim();
    const code = codeRef.current?.value.trim();
    const description = descriptionRef.current?.value.trim();
    const branch = branchRef.current?.value || 'Meycauayan Main';
    const status = statusRef.current?.value as 'active' | 'inactive';
    
    // Validation
    if (!name) {
      toast.error('Department name is required');
      return;
    }
    if (!code) {
      toast.error('Department code is required');
      return;
    }
    
    // Filter out empty heads and join with comma
    const filteredHeads = departmentHeads.filter(h => h.trim() !== '');
    const headName = filteredHeads.join(', ');
    
    // ✅ EXTRACT Employee IDs from selected head names
    const allUsers = getAllUsers();
    const headIds = filteredHeads.map(fullName => {
      const user = allUsers.find(u => u.fullName === fullName);
      return user?.employeeId || '';
    }).filter(id => id !== '').join(', ');
    
    if (selectedDept) {
      // UPDATE existing department
      const updatedDept: Department = {
        ...selectedDept,
        name,
        code,
        description: description || '',
        headName,
        headId: headIds, // ✅ Save actual employee IDs
        branch,
        status,
      };
      
      updateDepartment(selectedDept.id, updatedDept);
      
      // ✅ AUDIT LOG
      addAuditLog({
        action: AUDIT_ACTIONS.UPDATE,
        module: AUDIT_MODULES.DEPARTMENT,
        description: `Updated department: ${name} (${code})`,
        performedBy: 'Admin',
      });
      
      toast.success('Department updated successfully!');
    } else {
      // CREATE new department
      const newDept: Department = {
        id: `DEPT${Date.now()}`,
        name,
        code,
        description: description || '',
        headName,
        headId: headIds, // ✅ Save actual employee IDs
        branch,
        status,
        employeeCount: 0,
      };
      
      addDepartment(newDept);
      
      // ✅ AUDIT LOG
      addAuditLog({
        action: AUDIT_ACTIONS.CREATE,
        module: AUDIT_MODULES.DEPARTMENT,
        description: `Created new department: ${name} (${code})`,
        performedBy: 'Admin',
      });
      
      toast.success('Department created successfully!');
    }
    
    // Reset and close
    loadDepartments();
    setShowAddModal(false);
    setSelectedDept(null);
    setDepartmentHeads(['']);
  };

  // ✅ DELETE HANDLER - Delete Department with Confirmation
  const handleDeleteDepartment = (dept: Department) => {
    // Check if department has employees
    if (dept.employeeCount > 0) {
      toast.error('Cannot Delete Department', {
        description: `This department has ${dept.employeeCount} employee(s). Please reassign them first before deleting.`
      });
      return;
    }

    // Confirmation dialog
    const confirmed = confirm(
      `Are you sure you want to delete "${dept.name}" department?\n\n` +
      `Department Code: ${dept.code}\n` +
      `Branch: ${dept.branch}\n\n` +
      `This action cannot be undone.`
    );

    if (!confirmed) return;

    // Delete department
    const success = deleteDepartment(dept.id);

    if (success) {
      // ✅ AUDIT LOG
      addAuditLog({
        action: AUDIT_ACTIONS.DELETE,
        module: AUDIT_MODULES.DEPARTMENT,
        description: `Deleted department: ${dept.name} (${dept.code}) from ${dept.branch}`,
        performedBy: 'Admin',
      });

      toast.success('Department Deleted!', {
        description: `${dept.name} has been successfully removed.`
      });

      // Reload departments
      loadDepartments();
    } else {
      toast.error('Delete Failed', {
        description: 'Unable to delete department. Please try again.'
      });
    }
  };

  const filteredDepartments = departments.filter((dept) => {
    const matchesSearch =
      dept.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dept.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dept.headName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBranch = filterBranch === 'all' || dept.branch === filterBranch;
    const matchesStatus = filterStatus === 'all' || dept.status === filterStatus;
    
    // Filter by position of the department head
    let matchesPosition = true;
    if (filterPosition !== 'all') {
      const headUser = getAllUsers().find(u => u.id === dept.headId);
      matchesPosition = headUser?.position === filterPosition;
    }
    
    return matchesSearch && matchesBranch && matchesStatus && matchesPosition;
  });

  const totalEmployees = departments.reduce((sum, dept) => sum + dept.employeeCount, 0);
  const activeDepartments = departments.filter((d) => d.status === 'active').length;
  
  // Calculate largest department dynamically
  const largestDept = departments.reduce((max, dept) => 
    dept.employeeCount > (max?.employeeCount || 0) ? dept : max
  , departments[0] || null);
  
  // Get total branches count
  const totalBranches = branches.length;

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-white mb-2 text-[18px] font-bold font-normal">Department Management</h1>
            <p className="text-gray-400 text-[13px]">Organize and manage company departments</p>
          </div>
          <button
            onClick={() => {
              if (confirm('Reset all departments and positions to ACTUAL Fast Services Corporation data?\n\nThis will:\n- Load 10 real departments (277 employees total)\n- Load 67 actual positions\n- Remove old sample data\n\nContinue?')) {
                localStorage.removeItem('departments');
                localStorage.removeItem('branches');
                localStorage.removeItem('positions');
                window.location.reload();
              }
            }}
            className="px-4 py-2 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 rounded-lg transition-colors border border-orange-500/30 text-sm"
          >
            Reset to Actual Data
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="relative overflow-hidden rounded-2xl p-6 backdrop-blur-xl bg-[#252a42]/60 border border-blue-500/40 shadow-xl animate-scale-in">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mb-4 border border-blue-500/30">
              <Building2 className="w-6 h-6 text-blue-400" />
            </div>
            <p className="text-gray-400 text-base mb-2">Total Departments</p>
            <p className="text-white text-2xl mb-1">{departments.length}</p>
            <p className="text-gray-500 text-sm">{activeDepartments} active</p>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-500"></div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-6 backdrop-blur-xl bg-[#252a42]/60 border border-green-500/40 shadow-xl animate-scale-in" style={{ animationDelay: '0.1s' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center mb-4 border border-green-500/30">
              <Users className="w-6 h-6 text-green-400" />
            </div>
            <p className="text-gray-400 text-base mb-2">Total Employees</p>
            <p className="text-white text-2xl mb-1">{totalEmployees}</p>
            <p className="text-gray-500 text-sm">Across all departments</p>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-green-400 via-emerald-400 to-green-500"></div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-6 backdrop-blur-xl bg-[#252a42]/60 border border-purple-500/40 shadow-xl animate-scale-in" style={{ animationDelay: '0.2s' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center mb-4 border border-purple-500/30">
              <Building2 className="w-6 h-6 text-purple-400" />
            </div>
            <p className="text-gray-400 text-base mb-2">Largest Department</p>
            <p className="text-white text-2xl mb-1">{largestDept?.name || 'N/A'}</p>
            <p className="text-gray-500 text-sm">{largestDept?.employeeCount || 0} employees</p>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-400 via-pink-400 to-purple-500"></div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-6 backdrop-blur-xl bg-[#252a42]/60 border border-orange-500/40 shadow-xl animate-scale-in" style={{ animationDelay: '0.3s' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center mb-4 border border-orange-500/30">
              <Building2 className="w-6 h-6 text-orange-400" />
            </div>
            <p className="text-gray-400 text-base mb-2">Branches</p>
            <p className="text-white text-2xl mb-1">{totalBranches}</p>
            <p className="text-gray-500 text-sm">Meycauayan Main</p>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-400 via-red-400 to-orange-500"></div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="dashboard-card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label className="block text-gray-400 text-base mb-2">Search Department</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="text"
                placeholder="Search by name, code, or head..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoComplete="off"
                className="w-full pl-10 pr-4 py-3 text-base bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="block text-gray-400 text-base mb-2">Filter by Branch</label>
            <select
              value={filterBranch}
              onChange={(e) => setFilterBranch(e.target.value)}
              className="w-full px-4 py-3 text-base bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Branches</option>
              {branches.map(branch => (
                <option key={branch} value={branch}>{branch}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-gray-400 text-base mb-2">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-4 py-3 text-base bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-gray-400 text-base mb-2">Position</label>
            <select
              value={filterPosition}
              onChange={(e) => setFilterPosition(e.target.value)}
              className="w-full px-4 py-3 text-base bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Positions</option>
              {positions.map(position => (
                <option key={position} value={position}>{position}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              onClick={() => {
                setDepartmentHeads(['']); // ✅ Reset to single empty field
                setShowAddModal(true);
              }}
              className="w-full px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Add Department
            </button>
          </div>
        </div>
      </div>

      {/* Departments Table */}
      <div className="dashboard-card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-4 px-4 text-gray-400 font-medium text-[16px] text-[15px]">Department</th>
                <th className="text-left py-4 px-4 text-gray-400 font-medium text-[16px] text-[15px]">Code</th>
                <th className="text-left py-4 px-4 text-gray-400 font-medium text-[16px]">Department Head</th>
                <th className="text-left py-4 px-4 text-gray-400 font-medium text-[16px] text-[15px]">Employees</th>
                <th className="text-left py-4 px-4 text-gray-400 font-medium text-[16px] text-[15px]">Branch</th>
                <th className="text-left py-4 px-4 text-gray-400 font-medium text-[16px] text-[15px]">Status</th>
                <th className="text-left py-4 px-4 text-gray-400 font-medium text-[16px] text-[15px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDepartments.map((dept) => (
                <tr key={dept.id} className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors">
                  <td className="py-4 px-4">
                    <div>
                      <p className="text-white text-[16px]">{dept.name}</p>
                      <p className="text-gray-500 text-xs">{dept.description}</p>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded border border-blue-500/30">
                      {dept.code}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div>
                      <p className="text-white text-[13px]">{dept.headName}</p>
                      <p className="text-gray-500 text-xs">{dept.headId}</p>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-gray-400" />
                      <span className="text-white text-[16px]">{dept.employeeCount}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className="text-gray-300 text-[16px]">{dept.branch}</span>
                  </td>
                  <td className="py-4 px-4">
                    {dept.status === 'active' ? (
                      <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded border border-green-500/30 text-[12px]">
                        Active
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-gray-500/20 text-gray-400 text-xs rounded border border-gray-500/30">
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedDept(dept);
                          // ✅ Initialize department heads from existing data
                          // Split headName by comma or use as single entry
                          const heads = dept.headName ? dept.headName.split(',').map(h => h.trim()) : [''];
                          setDepartmentHeads(heads);
                          setShowAddModal(true);
                        }}
                        className="p-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-colors"
                        title="Edit Department"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteDepartment(dept)}
                        className="p-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors"
                        title="Delete Department"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredDepartments.length === 0 && (
          <div className="text-center py-12">
            <Building2 className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No departments found</p>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#252a42] border border-gray-700 rounded-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-white text-xl mb-6">
              {selectedDept ? 'Edit Department' : 'Add New Department'}
            </h2>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 text-base mb-2">Department Name</label>
                  <input
                    ref={nameRef}
                    type="text"
                    defaultValue={selectedDept?.name}
                    placeholder="e.g., Production"
                    autoComplete="off"
                    className="w-full px-4 py-3 text-base bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-base mb-2">Department Code</label>
                  <input
                    ref={codeRef}
                    type="text"
                    defaultValue={selectedDept?.code}
                    placeholder="e.g., PROD"
                    autoComplete="off"
                    className="w-full px-4 py-3 text-base bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-400 text-base mb-2">Description</label>
                <textarea
                  ref={descriptionRef}
                  defaultValue={selectedDept?.description}
                  placeholder="Department description..."
                  rows={3}
                  className="w-full px-4 py-3 text-base bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                ></textarea>
              </div>

              {/* ✅ UPDATED: Department Heads as DROPDOWN (shows employees with highest positions in department) */}
              <div>
                <label className="block text-gray-400 text-base mb-2">Department Head(s)</label>
                <div className="space-y-3">
                  {departmentHeads.map((head, index) => {
                    // Get the department being edited
                    const deptName = selectedDept?.name || nameRef.current?.value || '';
                    
                    // Get all employees with Supervisor/Manager/Leader positions in this department
                    const allUsers = getAllUsers();
                    const headCandidates = allUsers.filter(user => {
                      // Check if employee is in the selected department
                      const isInDept = user.department === deptName;
                      // Check if position contains key leadership terms (Supervisor, Manager, Team Leader, Head)
                      const isLeader = user.position && (
                        user.position.toLowerCase().includes('supervisor') ||
                        user.position.toLowerCase().includes('manager') ||
                        user.position.toLowerCase().includes('team leader') ||
                        user.position.toLowerCase().includes('head') ||
                        user.position.toLowerCase().includes('officer')
                      );
                      return isInDept && isLeader;
                    });
                    
                    return (
                      <div key={index} className="flex gap-2">
                        <select
                          value={head}
                          onChange={(e) => {
                            const newHeads = [...departmentHeads];
                            newHeads[index] = e.target.value;
                            setDepartmentHeads(newHeads);
                          }}
                          className="flex-1 px-4 py-3 text-base bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="">Select a department head...</option>
                          {headCandidates.map(user => (
                            <option key={user.employeeId} value={user.fullName}>
                              {user.fullName} - {user.position}
                            </option>
                          ))}
                        </select>
                        {departmentHeads.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const newHeads = departmentHeads.filter((_, i) => i !== index);
                              setDepartmentHeads(newHeads);
                            }}
                            className="px-3 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                  
                  <button
                    type="button"
                    onClick={() => setDepartmentHeads([...departmentHeads, ''])}
                    className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-colors"
                  >
                    <Plus size={16} />
                    Add Another Head
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-gray-400 text-base mb-2">Branch</label>
                <select
                  ref={branchRef}
                  defaultValue={selectedDept?.branch}
                  className="w-full px-4 py-3 text-base bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  {branches.map(branch => (
                    <option key={branch} value={branch}>{branch}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-400 text-base mb-2">Status</label>
                <select
                  ref={statusRef}
                  defaultValue={selectedDept?.status || 'active'}
                  className="w-full px-4 py-3 text-base bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setSelectedDept(null);
                  setDepartmentHeads(['']); // ✅ Reset department heads
                }}
                className="flex-1 px-4 py-3 text-base bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveDepartment}
                className="flex-1 px-4 py-3 text-base bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
              >
                {selectedDept ? 'Update Department' : 'Create Department'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DepartmentManagementPage;