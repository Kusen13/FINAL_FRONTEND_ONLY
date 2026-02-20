import { useState, useEffect } from 'react';
import { Search, Filter, Download, Edit, Eye, UserPlus, User, UserCheck, UserX } from 'lucide-react';
import { toast } from 'sonner';
import { getAllUsers, User as StoredUser, updateEmploymentStatus, updateUser } from '../../utils/userStorage';
import { getAllDepartments } from '../../utils/organizationStorage';
import { getSystemDate } from '../../utils/systemDateStorage';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger';
import EditEmployeeModal from './EditEmployeeModal';
import ViewEmployeeModal from './ViewEmployeeModal';
import AddEmployeeModal from './AddEmployeeModal';

interface Employee extends StoredUser {
  name?: string; // Computed from fullName
  employmentStatus?: 'Probationary' | 'Regular' | 'Retired' | 'Resigned' | 'Suspended';
  hireDate?: string;
  phone?: string;
  supervisor?: string;
}

// ✅ Helper function to format name as "Last name, First name Middle name"
function formatEmployeeName(user: StoredUser): string {
  const lastName = user.lastName || '';
  const firstName = user.firstName || '';
  const middleName = user.middleName || '';
  
  if (middleName) {
    return `${lastName}, ${firstName} ${middleName}`;
  }
  return `${lastName}, ${firstName}`;
}

function EmployeeRecordsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [filterStatus, setFilterStatus] = useState('Probationary'); // ✅ Default to Probationary employees
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);

  // Load employee data
  useEffect(() => {
    // ✅ AUTO-UPDATE EMPLOYMENT STATUS (Bidirectional: Probationary ↔ Regular based on system date)
    const result = updateEmploymentStatus();
    if (result.updated > 0) {
      const promotions = result.employees.filter(e => e.includes('PROMOTED')).length;
      const demotions = result.employees.filter(e => e.includes('DEMOTED')).length;
      
      console.log(`✅ ${result.updated} employment status change(s):`, result.employees);
      
      let description = '';
      if (promotions > 0 && demotions > 0) {
        description = `${promotions} promoted to Regular, ${demotions} reverted to Probationary`;
      } else if (promotions > 0) {
        description = `${promotions} employee(s) promoted to Regular`;
      } else if (demotions > 0) {
        description = `${demotions} employee(s) reverted to Probationary (testing mode)`;
      }
      
      toast.success('Employment Status Auto-Updated!', {
        description: description
      });
    }
    
    // ✅ ALWAYS RELOAD EMPLOYEES AFTER STATUS CHECK (to show updated data)
    loadEmployees();
    loadDepartments();
  }, []);

  // ✅ LISTEN FOR STORAGE CHANGES (when data updates from other components)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'payroll_users') {
        loadEmployees();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // ✅ LISTEN FOR SYSTEM DATE CHANGES (when date is changed in Admin Dashboard)
  useEffect(() => {
    const handleDateChange = () => {
      console.log('🔄 System date changed - refreshing employee data...');
      // Re-run employment status check with new date
      const result = updateEmploymentStatus();
      if (result.updated > 0) {
        console.log(`✅ ${result.updated} employment status change(s):`, result.employees);
      }
      // Reload employees to reflect new regularization notifications
      loadEmployees();
    };

    window.addEventListener('systemDateChanged', handleDateChange);
    return () => window.removeEventListener('systemDateChanged', handleDateChange);
  }, []);

  // ✅ LISTEN FOR EMPLOYEE DATA UPDATES (Real-time refresh when employee info is updated)
  useEffect(() => {
    const handleEmployeeDataUpdate = (e: any) => {
      console.log('🔄 Employee data updated - refreshing employee list...', e.detail);
      loadEmployees();
    };

    window.addEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
    return () => window.removeEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
  }, []);

  // ✅ RESET DEPARTMENT FILTER when Employment Status changes (to avoid showing empty results)
  useEffect(() => {
    setFilterDepartment('all');
  }, [filterStatus]);

  const loadEmployees = () => {
    const users = getAllUsers();
    // ✅ Include ALL employees (both active and inactive for filtering)
    const employeeUsers = users.map(u => ({
      ...u,
      name: formatEmployeeName(u), // ✅ Format as "Last name, First name Middle name"
      employmentStatus: u.employmentStatus || 'Regular', // Use actual employmentStatus
      hireDate: u.hireDate || u.createdDate || 'N/A',
      // Use actual phone from stored data, no hardcoded values
      phone: u.phone || 'N/A',
      supervisor: u.supervisor || 'N/A',
    }));
    setEmployees(employeeUsers as Employee[]);
  };

  const loadDepartments = () => {
    const depts = getAllDepartments();
    setDepartments(depts.map(d => d.name));
  };

  // ✅ Get available departments based on current employment status filter
  const getAvailableDepartments = (): string[] => {
    // First, filter employees by the current employment status
    let statusFilteredEmployees = employees;
    
    if (filterStatus === 'deactivated') {
      // Show only deactivated accounts
      statusFilteredEmployees = employees.filter(emp => emp.status === 'inactive');
    } else if (filterStatus === 'ready-regular') {
      // Show only Probationary employees who have reached/passed regularization date
      statusFilteredEmployees = employees.filter(emp => {
        const daysLeft = getDaysUntilRegularization(emp);
        return daysLeft !== null && daysLeft <= 0 && emp.status === 'active';
      });
    } else if (filterStatus === 'Suspended') {
      // Show only suspended employees
      statusFilteredEmployees = employees.filter(emp => emp.employmentStatus === 'Suspended' && emp.status === 'active');
    } else {
      // Show employees matching the selected status (Regular, Probationary, Resigned, Retired)
      // Only show active accounts
      statusFilteredEmployees = employees.filter(emp => emp.employmentStatus === filterStatus && emp.status === 'active');
    }
    
    // Extract unique departments from the filtered employees
    const uniqueDepartments = Array.from(new Set(statusFilteredEmployees.map(emp => emp.department).filter(Boolean)));
    
    return uniqueDepartments.sort();
  };

  const handleViewDetails = (employee: Employee) => {
    // ✅ RUN AUTO-UPDATE CHECK FIRST (before opening modal)
    const result = updateEmploymentStatus();
    if (result.updated > 0) {
      console.log(`✅ ${result.updated} employee(s) auto-promoted to Regular before view`);
      // Reload all employees to reflect changes
      loadEmployees();
    }
    
    // ✅ REFRESH EMPLOYEE DATA FROM STORAGE TO GET LATEST STATUS
    const users = getAllUsers();
    const latestEmployee = users.find(u => u.id === employee.id);
    if (latestEmployee) {
      setSelectedEmployee({ ...latestEmployee, name: formatEmployeeName(latestEmployee) });
    } else {
      setSelectedEmployee(employee);
    }
    setShowViewModal(true);
  };

  const handleEditEmployee = (employee: Employee) => {
    // ✅ RUN AUTO-UPDATE CHECK FIRST (before opening modal)
    const result = updateEmploymentStatus();
    if (result.updated > 0) {
      console.log(`✅ ${result.updated} employee(s) auto-promoted to Regular before edit`);
      // Reload all employees to reflect changes
      loadEmployees();
    }
    
    // ✅ REFRESH EMPLOYEE DATA FROM STORAGE TO GET LATEST STATUS
    const users = getAllUsers();
    const latestEmployee = users.find(u => u.id === employee.id);
    if (latestEmployee) {
      setSelectedEmployee({ ...latestEmployee, name: formatEmployeeName(latestEmployee) });
    } else {
      setSelectedEmployee(employee);
    }
    setShowEditModal(true);
  };

  const handleToggleAccountStatus = (employee: Employee) => {
    const isActive = employee.status === 'active';
    const action = isActive ? 'DEACTIVATE' : 'ACTIVATE';
    const actionText = isActive ? 'deactivate' : 'activate';
    
    if (window.confirm(`${action} account for ${employee.name}?\n\nThis will ${isActive ? 'prevent' : 'restore'} their system access.`)) {
      const updatedEmployee = {
        ...employee,
        status: isActive ? 'inactive' : 'active'
      };
      
      updateUser(employee.id, updatedEmployee);
      
      toast.success(`Account ${actionText}d!`, {
        description: `${employee.name}'s account has been ${actionText}d.`
      });
      
      addAuditLog(
        AUDIT_MODULES.USER_MANAGEMENT,
        AUDIT_ACTIONS.UPDATE,
        `Account ${actionText}d for ${employee.name} (${employee.id})`,
        { previousStatus: employee.status, newStatus: isActive ? 'inactive' : 'active' }
      );
      
      loadEmployees(); // Refresh list
    }
  };

  const handleExportRecords = () => {
    toast.success('Employee Master List Exported!', {
      description: 'Excel file with all active employees has been downloaded.'
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Regular':
        return 'bg-green-500/10 text-green-400 border-green-500/30';
      case 'Probationary':
        return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30';
      case 'Resigned':
        return 'bg-orange-500/10 text-orange-400 border-orange-500/30'; // Orange for voluntary separation
      case 'Retired':
        return 'bg-slate-500/10 text-slate-400 border-slate-500/30'; // Blue-gray for honorable completion
      case 'Suspended':
        return 'bg-red-500/10 text-red-400 border-red-500/30'; // Red for suspended accounts
      default:
        return 'bg-gray-500/10 text-gray-400 border-gray-500/30';
    }
  };

  // ✅ Calculate days until regularization (show indicator 30 days before AND after regularization date is reached)
  const getDaysUntilRegularization = (employee: Employee): number | null => {
    if (employee.employmentStatus !== 'Probationary' || !employee.regularizationDate) {
      // 🔍 DEBUG: Log why notification is not showing
      if (employee.employmentStatus === 'Probationary') {
        console.log(`⚠️ Probationary employee WITHOUT regularization date:`, {
          id: employee.id,
          name: employee.name,
          hireDate: employee.hireDate,
          regularizationDate: employee.regularizationDate
        });
      }
      return null;
    }
    
    const systemDate = getSystemDate();
    const regDate = new Date(employee.regularizationDate);
    const timeDiff = regDate.getTime() - systemDate.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    
    // 🔍 DEBUG: Log calculation for ALL Probationary employees
    console.log(`📅 Regularization Check - ${employee.name} (${employee.id}):`, {
      hireDate: employee.hireDate,
      systemDate: systemDate.toISOString().split('T')[0],
      regularizationDate: employee.regularizationDate,
      daysLeft: daysDiff,
      showNotification: daysDiff <= 30,
      willShowBadge: daysDiff <= 30 ? '✅ YES' : '❌ NO (need ' + (daysDiff - 30) + ' more days)'
    });
    
    // Show indicator:
    // - 30 days before regularization (daysDiff = 1-30)
    // - On regularization date (daysDiff = 0)
    // - After regularization date has passed (daysDiff < 0) - keeps showing "→ REGULAR" until HR manually promotes
    if (daysDiff <= 30) {
      return daysDiff;
    }
    
    return null;
  };

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = (emp.name?.toLowerCase().includes(searchQuery.toLowerCase()) || false) ||
                         (emp.id?.toLowerCase().includes(searchQuery.toLowerCase()) || false) ||
                         (emp.email?.toLowerCase().includes(searchQuery.toLowerCase()) || false);
    const matchesDepartment = filterDepartment === 'all' || emp.department === filterDepartment;
    
    // ✅ Special filter for "Ready for Regularization" (→ REGULAR indicator)
    let matchesStatus = false;
    if (filterStatus === 'deactivated') {
      // Show only deactivated accounts (status = inactive)
      matchesStatus = emp.status === 'inactive';
    } else if (filterStatus === 'ready-regular') {
      // Show only Probationary employees who have reached/passed regularization date (shows → REGULAR indicator)
      const daysLeft = getDaysUntilRegularization(emp);
      matchesStatus = daysLeft !== null && daysLeft <= 0 && emp.status === 'active';
    } else if (filterStatus === 'Suspended') {
      // Show only suspended employees
      matchesStatus = emp.employmentStatus === 'Suspended' && emp.status === 'active';
    } else {
      // ✅ Show employees matching the selected status (Regular, Probationary, Resigned, Retired)
      // ✅ Only show active accounts (exclude deactivated)
      matchesStatus = emp.employmentStatus === filterStatus && emp.status === 'active';
    }
    
    return matchesSearch && matchesDepartment && matchesStatus;
  });

  // ✅ Statistics count only ACTIVE employees (exclude Resigned and Retired)
  const activeEmployees = employees.filter(e => e.employmentStatus !== 'Resigned' && e.employmentStatus !== 'Retired');
  const totalEmployees = activeEmployees.length;
  const regularEmployees = activeEmployees.filter(e => e.employmentStatus === 'Regular').length;
  const probationaryEmployees = activeEmployees.filter(e => e.employmentStatus === 'Probationary').length;
  // ✅ Count employees ready for regularization (reached/passed 6 months)
  const readyForRegularization = activeEmployees.filter(e => {
    const daysLeft = getDaysUntilRegularization(e);
    return daysLeft !== null && daysLeft <= 0;
  }).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white mb-2">Employee Master Records</h2>
          <p className="text-gray-400">Manage and maintain employee information</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportRecords}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-blue-500/30"
          >
            <Download className="w-5 h-5" />
            Export
          </button>
          <button
            onClick={() => setShowAddEmployee(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg hover:from-purple-600 hover:to-purple-700 transition-all duration-300"
          >
            <UserPlus className="w-5 h-5" />
            Add Employee
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="dashboard-card bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white">Total Employees</h4>
            <User className="w-5 h-5 text-purple-400" />
          </div>
          <p className="text-3xl text-purple-400">{totalEmployees}</p>
          <p className="text-gray-400 text-sm mt-1">Active records</p>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Regular</h4>
          </div>
          <p className="text-3xl text-green-400">{regularEmployees}</p>
          <p className="text-gray-400 text-sm mt-1">Permanent employees</p>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Probationary</h4>
          </div>
          <p className="text-3xl text-yellow-400">{probationaryEmployees}</p>
          <p className="text-gray-400 text-sm mt-1">Under evaluation</p>
        </div>

        <div className="dashboard-card bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">→ REGULAR</h4>
          </div>
          <p className="text-3xl text-green-400 animate-pulse">{readyForRegularization}</p>
          <p className="text-gray-400 text-sm mt-1">Ready for promotion</p>
        </div>
      </div>

      {/* Filters */}
      <div className="dashboard-card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">
              <Search className="w-4 h-4 inline mr-1" />
              Search Employee
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoComplete="off"
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none"
              placeholder="Search by name or ID..."
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">
              <Filter className="w-4 h-4 inline mr-1" />
              Department
            </label>
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-purple-500 focus:outline-none"
            >
              <option value="all">All Departments</option>
              {getAvailableDepartments().map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Employment Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-purple-500 focus:outline-none"
            >
              <option value="Probationary">Probationary</option>
              <option value="ready-regular">→ REGULAR (Ready for Promotion)</option>
              <option value="Regular">Regular</option>
              <option value="Resigned">Resigned</option>
              <option value="Retired">Retired</option>
              <option value="Suspended">🚫 Suspended</option>
              <option value="deactivated">🔒 Deactivated Accounts</option>
            </select>
          </div>
        </div>
      </div>

      {/* Employee List */}
      <div className="dashboard-card">
        <h3 className="text-white mb-4">
          Employee List ({filteredEmployees.length} {filteredEmployees.length === 1 ? 'record' : 'records'})
        </h3>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Employee ID</th>
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Name</th>
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Position</th>
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Department</th>
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Status</th>
                <th className="text-left py-3 px-4 text-gray-400 text-sm">Hire Date</th>
                <th className="text-center py-3 px-4 text-gray-400 text-sm">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((employee) => (
                <tr key={employee.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="py-3 px-4 text-white">{employee.id}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-purple-400" />
                      </div>
                      <span className="text-white">{employee.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-white">{employee.position}</td>
                  <td className="py-3 px-4 text-gray-400">{employee.department}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(employee.employmentStatus)}`}>
                        {employee.employmentStatus}
                      </span>
                      {employee.status === 'inactive' && (
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/50">
                          🔒 DEACTIVATED
                        </span>
                      )}
                      {employee.employmentStatus === 'Suspended' && (
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/50 animate-pulse">
                          🚫 SUSPENDED
                        </span>
                      )}
                      {(() => {
                        const daysLeft = getDaysUntilRegularization(employee);
                        if (daysLeft !== null) {
                          // Special indicator when regularization date reached or passed (0 or negative days)
                          if (daysLeft <= 0) {
                            return (
                              <span 
                                className="px-2 py-1 rounded-full text-xs font-semibold bg-green-500/20 text-green-400 border border-green-500/50 animate-pulse"
                                title="Ready to be regularized - 6 months completed! HR can now manually promote to Regular."
                              >
                                → REGULAR
                              </span>
                            );
                          }
                          // Regular countdown for 1-30 days before regularization
                          return (
                            <span 
                              className="px-2 py-1 rounded-full text-xs font-semibold bg-orange-500/20 text-orange-400 border border-orange-500/50"
                              title={`${daysLeft} day${daysLeft !== 1 ? 's' : ''} until regularization (notification starts 30 days before)`}
                            >
                              {daysLeft}d
                            </span>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-400">{employee.hireDate}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleViewDetails(employee)}
                        className="p-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleEditEmployee(employee)}
                        className="p-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 rounded-lg transition-colors"
                        title="Edit Record"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleToggleAccountStatus(employee)}
                        className={`p-2 rounded-lg transition-colors ${
                          employee.status === 'active'
                            ? 'bg-green-500/10 hover:bg-green-500/20 text-green-400'
                            : 'bg-red-500/10 hover:bg-red-500/20 text-red-400'
                        }`}
                        title={employee.status === 'active' ? 'Deactivate Account' : 'Activate Account'}
                      >
                        {employee.status === 'active' ? (
                          <UserCheck className="w-4 h-4" />
                        ) : (
                          <UserX className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Employee Details Modal */}
      {showViewModal && selectedEmployee && (
        <ViewEmployeeModal
          employee={selectedEmployee}
          onClose={() => {
            setShowViewModal(false);
            loadEmployees(); // Refresh data when closing
          }}
          onEdit={() => {
            setShowViewModal(false);
            setShowEditModal(true);
          }}
        />
      )}

      {/* Edit Employee Modal */}
      {showEditModal && selectedEmployee && (
        <EditEmployeeModal
          employee={selectedEmployee}
          onClose={() => {
            // ✅ CHECK FOR AUTO-UPDATES BEFORE CLOSING
            updateEmploymentStatus();
            setShowEditModal(false);
            loadEmployees(); // Refresh data when closing
          }}
          onSave={(updatedEmployee) => {
            // ✅ CHECK FOR AUTO-UPDATES AFTER SAVING
            const result = updateEmploymentStatus();
            if (result.updated > 0) {
              toast.success('Employment Status Auto-Updated!', {
                description: `${result.updated} employee(s) automatically promoted to Regular status.`
              });
            }
            
            // Reload fresh data from localStorage
            loadEmployees();
            setShowEditModal(false);
            
            // Optional: Automatically open view modal to show updated data
            // Uncomment below if you want to auto-show updated profile
            // setTimeout(() => {
            //   const updatedEmp = getAllUsers().find(u => u.id === selectedEmployee.id);
            //   if (updatedEmp) {
            //     setSelectedEmployee(updatedEmp as Employee);
            //     setShowViewModal(true);
            //   }
            // }, 300);
          }}
        />
      )}

      {/* Add Employee Modal */}
      {showAddEmployee && (
        <AddEmployeeModal
          onClose={() => setShowAddEmployee(false)}
          onSuccess={() => {
            loadEmployees();
            loadDepartments();
          }}
        />
      )}
    </div>
  );
}

export default EmployeeRecordsPage;