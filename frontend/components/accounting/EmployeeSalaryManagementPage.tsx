import { useState, useEffect } from 'react';
import { 
  Users, DollarSign, TrendingUp, Search, Eye, Edit, Save, X, 
  ChevronRight, Zap, CheckCircle, UserCheck, Building2, Phone, Calendar
} from 'lucide-react';
import { getAllUsers, updateUser, SystemUser } from '../../utils/userStorage';
import { computeGovernmentContributions } from '../../utils/payrollComputation';
import { setSalaryConfig } from '../../utils/payrollStorage';
import { toast } from 'sonner';
import { calculateWorkingDaysInMonth } from '../../utils/workingDaysCalculator'; // ✅ DYNAMIC WORKING DAYS
import { getSystemDate } from '../../utils/systemDateStorage'; // ✅ GET CURRENT MONTH

interface EmployeeWithSalary extends SystemUser {
  monthlySalary: number;
  dailyRate: number;
  hourlyRate: number;
}

function EmployeeSalaryManagementPage() {
  const [employees, setEmployees] = useState<EmployeeWithSalary[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<EmployeeWithSalary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
  const [selectedPosition, setSelectedPosition] = useState<string>('All');
  const [editingEmployee, setEditingEmployee] = useState<string | null>(null);
  const [expandedEmployee, setExpandedEmployee] = useState<string | null>(null);
  
  // Bulk update mode
  const [bulkUpdateMode, setBulkUpdateMode] = useState(false);
  const [bulkPosition, setBulkPosition] = useState<string>('');
  const [bulkSalary, setBulkSalary] = useState('');
  const [selectedEmployees, setSelectedEmployees] = useState<Set<string>>(new Set());
  
  // Edit form state
  const [editForm, setEditForm] = useState({
    basicSalary: ''
  });

  useEffect(() => {
    loadEmployees();
  }, []);

  useEffect(() => {
    filterEmployees();
  }, [searchQuery, selectedDepartment, selectedPosition, employees]);

  const loadEmployees = () => {
    const allUsers = getAllUsers().filter(u => u.status === 'active');
    
    // ✅ GET CURRENT MONTH FROM SYSTEM DATE
    const currentDate = getSystemDate();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1; // 1-12
    
    const employeesWithSalary: EmployeeWithSalary[] = allUsers.map(user => {
      const monthlySalary = parseFloat(user.basicSalary || '24000'); // Default ₱24,000
      
      // ✅ DYNAMIC DAILY RATE: Calculate based on employee's working days this month
      const workingDaysThisMonth = calculateWorkingDaysInMonth(currentYear, currentMonth, user.id);
      const dailyRate = monthlySalary / workingDaysThisMonth;
      
      // Hourly Rate: Daily Rate / 8 hours
      const hourlyRate = dailyRate / 8;

      // ✅ AUTO-INITIALIZE SALARY CONFIG FOR THIS EMPLOYEE
      setSalaryConfig({
        employeeId: user.id,
        basicSalary: monthlySalary,
        dailyRate: dailyRate,
        hourlyRate: hourlyRate,
        overtimeRate: hourlyRate * 1.25, // Default Regular OT rate
        allowances: {
          rice: 0,
          transportation: 0,
          communication: 0
        }
      });

      return {
        ...user,
        monthlySalary,
        dailyRate,
        hourlyRate
      };
    });

    setEmployees(employeesWithSalary);
    console.log(`✅ Initialized salary configs for ${employeesWithSalary.length} employees (based on ${currentYear}-${currentMonth})`);
  };

  const filterEmployees = () => {
    let filtered = employees;

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(emp =>
        emp.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.position.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.department.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by department
    if (selectedDepartment !== 'All') {
      filtered = filtered.filter(emp => emp.department === selectedDepartment);
    }

    // Filter by position
    if (selectedPosition !== 'All') {
      filtered = filtered.filter(emp => emp.position === selectedPosition);
    }

    setFilteredEmployees(filtered);
  };

  const handleEditClick = (employee: EmployeeWithSalary) => {
    setEditingEmployee(employee.id);
    setEditForm({
      basicSalary: employee.monthlySalary.toString()
    });
  };

  const handleSaveEdit = async (employeeId: string) => {
    const basicSalary = parseFloat(editForm.basicSalary);

    if (isNaN(basicSalary) || basicSalary <= 0) {
      toast.error('Invalid Salary', { description: 'Please enter a valid basic salary amount' });
      return;
    }

    // ✅ CALCULATE RATES DYNAMICALLY BASED ON CURRENT MONTH
    const currentDate = getSystemDate();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;
    const workingDaysThisMonth = calculateWorkingDaysInMonth(currentYear, currentMonth, employeeId);
    
    const dailyRate = basicSalary / workingDaysThisMonth;
    const hourlyRate = dailyRate / 8;

    // Update user in storage
    const success = updateUser(employeeId, {
      basicSalary: basicSalary.toString()
    });

    if (success) {
      // ✅ SAVE SALARY CONFIG FOR OVERTIME CALCULATION
      setSalaryConfig({
        employeeId: employeeId,
        basicSalary: basicSalary,
        dailyRate: dailyRate,
        hourlyRate: hourlyRate,
        overtimeRate: hourlyRate * 1.25, // Default Regular OT rate
        allowances: {
          rice: 0,
          transportation: 0,
          communication: 0
        }
      });

      toast.success('Salary Updated!', {
        description: `Employee salary saved: ₱${basicSalary.toLocaleString()} (Daily: ₱${dailyRate.toFixed(2)} for ${workingDaysThisMonth} working days)`
      });
      setEditingEmployee(null);
      loadEmployees(); // Reload to reflect changes
    } else {
      toast.error('Update Failed', { description: 'Could not update employee salary' });
    }
  };

  const handleCancelEdit = () => {
    setEditingEmployee(null);
    setEditForm({ basicSalary: '' });
  };

  const getUniqueDepartments = () => {
    const departments = employees.map(emp => emp.department);
    return ['All', ...Array.from(new Set(departments))];
  };

  const getUniquePositions = () => {
    const positions = employees.map(emp => emp.position);
    return ['All', ...Array.from(new Set(positions))];
  };

  const getTotalMonthlyPayroll = () => {
    return employees.reduce((sum, emp) => sum + emp.monthlySalary, 0);
  };

  const getAverageSalary = () => {
    if (employees.length === 0) return 0;
    return getTotalMonthlyPayroll() / employees.length;
  };

  const handleBulkUpdate = () => {
    const basicSalary = parseFloat(bulkSalary);

    if (isNaN(basicSalary) || basicSalary <= 0) {
      toast.error('Invalid Salary', { description: 'Please enter a valid basic salary amount' });
      return;
    }

    // ✅ GET CURRENT MONTH FOR DYNAMIC CALCULATION
    const currentDate = getSystemDate();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;

    const updatedEmployees: string[] = [];
    selectedEmployees.forEach(empId => {
      // ✅ CALCULATE RATES DYNAMICALLY FOR EACH EMPLOYEE
      const workingDaysThisMonth = calculateWorkingDaysInMonth(currentYear, currentMonth, empId);
      const dailyRate = basicSalary / workingDaysThisMonth;
      const hourlyRate = dailyRate / 8;
      
      const success = updateUser(empId, {
        basicSalary: basicSalary.toString(),
        position: bulkPosition
      });
      
      if (success) {
        // ✅ SAVE SALARY CONFIG FOR EACH EMPLOYEE
        setSalaryConfig({
          employeeId: empId,
          basicSalary: basicSalary,
          dailyRate: dailyRate,
          hourlyRate: hourlyRate,
          overtimeRate: hourlyRate * 1.25, // Default Regular OT rate
          allowances: {
            rice: 0,
            transportation: 0,
            communication: 0
          }
        });
        updatedEmployees.push(empId);
      }
    });

    if (updatedEmployees.length > 0) {
      toast.success('Bulk Update Successful!', {
        description: `${updatedEmployees.length} employee(s) updated with salary ₱${basicSalary.toLocaleString()}`
      });
      setBulkUpdateMode(false);
      setBulkPosition('');
      setBulkSalary('');
      setSelectedEmployees(new Set());
      loadEmployees(); // Reload to reflect changes
    } else {
      toast.error('Bulk Update Failed', { description: 'Could not update employee salaries' });
    }
  };

  const handleBulkCancel = () => {
    setBulkUpdateMode(false);
    setBulkPosition('');
    setBulkSalary('');
    setSelectedEmployees(new Set());
  };

  const initializeSalaryConfigs = () => {
    employees.forEach(emp => {
      const basicSalary = parseFloat(emp.basicSalary || '24000');
      const dailyRate = basicSalary / 26;
      const hourlyRate = dailyRate / 8;

      setSalaryConfig({
        employeeId: emp.id,
        basicSalary: basicSalary,
        dailyRate: dailyRate,
        hourlyRate: hourlyRate,
        overtimeRate: hourlyRate * 1.25, // Default Regular OT rate
        allowances: {
          rice: 0,
          transportation: 0,
          communication: 0
        }
      });
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-white text-2xl mb-1">Employee Salary Management</h1>
          <p className="text-gray-400 text-sm">
            Manage employee salaries, allowances, and compensation details
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative overflow-hidden rounded-2xl p-5 backdrop-blur-xl bg-[#252a42]/60 border border-emerald-500/40">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center mb-3 border border-emerald-500/30">
              <Users className="w-5 h-5 text-emerald-400" />
            </div>
            <p className="text-gray-400 text-xs mb-1">Total Employees</p>
            <p className="text-white text-2xl">{employees.length}</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-5 backdrop-blur-xl bg-[#252a42]/60 border border-blue-500/40">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center mb-3 border border-blue-500/30">
              <DollarSign className="w-5 h-5 text-blue-400" />
            </div>
            <p className="text-gray-400 text-xs mb-1">Total Monthly Payroll</p>
            <p className="text-white text-2xl">
              ₱{getTotalMonthlyPayroll().toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-5 backdrop-blur-xl bg-[#252a42]/60 border border-purple-500/40">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center mb-3 border border-purple-500/30">
              <TrendingUp className="w-5 h-5 text-purple-400" />
            </div>
            <p className="text-gray-400 text-xs mb-1">Average Salary</p>
            <p className="text-white text-2xl">
              ₱{getAverageSalary().toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>

      {/* Bulk Salary Update Section */}
      {!bulkUpdateMode ? (
        <button
          onClick={() => setBulkUpdateMode(true)}
          className="w-full p-4 bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-500/40 hover:border-purple-500/60 rounded-xl transition-all text-left flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center border border-purple-500/30 group-hover:bg-purple-500/30 transition-all">
              <Zap className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h3 className="text-white mb-1">Bulk Salary Update</h3>
              <p className="text-gray-400 text-sm">Update multiple employees' salaries by position at once</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-purple-400 transition-colors" />
        </button>
      ) : (
        <div className="bg-gradient-to-br from-purple-500/10 via-blue-500/10 to-transparent border border-purple-500/40 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center border border-purple-500/30">
                <Zap className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="text-white">Bulk Salary Update Mode</h3>
                <p className="text-gray-400 text-sm">Select position, set salary, then choose employees</p>
              </div>
            </div>
            <button
              onClick={handleBulkCancel}
              className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-400 rounded-lg transition-all text-sm flex items-center gap-2"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* Position Selector */}
            <div>
              <label className="text-gray-400 text-xs mb-2 block">Select Position *</label>
              <select
                value={bulkPosition}
                onChange={(e) => setBulkPosition(e.target.value)}
                className="w-full bg-gray-900/50 border border-gray-700/50 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-500/50"
              >
                <option value="">-- Select Position --</option>
                {getUniquePositions().filter(p => p !== 'All').map(pos => (
                  <option key={pos} value={pos}>{pos}</option>
                ))}
              </select>
            </div>

            {/* Salary Input */}
            <div>
              <label className="text-gray-400 text-xs mb-2 block">Set Monthly Salary *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₱</span>
                <input
                  type="number"
                  value={bulkSalary}
                  onChange={(e) => setBulkSalary(e.target.value)}
                  autoComplete="off"
                  className="w-full bg-gray-900/50 border border-gray-700/50 rounded-lg pl-8 pr-4 py-3 text-white focus:outline-none focus:border-purple-500/50"
                  placeholder="15000"
                />
              </div>
            </div>
          </div>

          {/* Employee Selection (Only show if position is selected) */}
          {bulkPosition && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-gray-700/50">
                <h4 className="text-white text-sm">
                  Select Employees ({employees.filter(e => e.position === bulkPosition).length} found)
                </h4>
                <button
                  onClick={() => {
                    const employeesInPosition = employees.filter(e => e.position === bulkPosition);
                    if (selectedEmployees.size === employeesInPosition.length) {
                      // Deselect all
                      setSelectedEmployees(new Set());
                    } else {
                      // Select all
                      setSelectedEmployees(new Set(employeesInPosition.map(e => e.id)));
                    }
                  }}
                  className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/40 text-blue-400 rounded-lg transition-all text-xs"
                >
                  {selectedEmployees.size === employees.filter(e => e.position === bulkPosition).length
                    ? 'Deselect All'
                    : 'Select All'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-2">
                {employees.filter(e => e.position === bulkPosition).map(emp => {
                  const isSelected = selectedEmployees.has(emp.id);
                  return (
                    <div
                      key={emp.id}
                      onClick={() => {
                        const newSelection = new Set(selectedEmployees);
                        if (isSelected) {
                          newSelection.delete(emp.id);
                        } else {
                          newSelection.add(emp.id);
                        }
                        setSelectedEmployees(newSelection);
                      }}
                      className={`p-4 rounded-lg border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-purple-500/20 border-purple-500/50'
                          : 'bg-gray-800/30 border-gray-700/50 hover:border-gray-600/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                          isSelected ? 'border-purple-500 bg-purple-500' : 'border-gray-600'
                        }`}>
                          {isSelected && <CheckCircle className="w-4 h-4 text-white" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-sm truncate">{emp.fullName}</p>
                          <p className="text-gray-400 text-xs">{emp.id} • {emp.department}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-gray-400 text-xs">Current</p>
                          <p className="text-emerald-400 text-sm">₱{emp.monthlySalary.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedEmployees.size > 0 && (
                <div className="flex items-center justify-between p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                  <div>
                    <p className="text-white">
                      {selectedEmployees.size} employee(s) selected
                    </p>
                    <p className="text-gray-400 text-sm">
                      New salary: ₱{parseFloat(bulkSalary || '0').toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={handleBulkUpdate}
                    disabled={!bulkSalary || parseFloat(bulkSalary) <= 0}
                    className="px-6 py-3 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-400 rounded-lg transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Save className="w-4 h-4" />
                    Apply Bulk Update
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Search */}
        <div>
          <label className="text-gray-400 text-xs mb-2 block">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, ID, position..."
              autoComplete="off"
              className="w-full bg-gray-900/50 border border-gray-700/50 rounded-lg pl-10 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/50"
            />
          </div>
        </div>

        {/* Department Filter */}
        <div>
          <label className="text-gray-400 text-xs mb-2 block">Department</label>
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="w-full bg-gray-900/50 border border-gray-700/50 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500/50"
          >
            {getUniqueDepartments().map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>

        {/* Position Filter */}
        <div>
          <label className="text-gray-400 text-xs mb-2 block">Position</label>
          <select
            value={selectedPosition}
            onChange={(e) => setSelectedPosition(e.target.value)}
            className="w-full bg-gray-900/50 border border-gray-700/50 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500/50"
          >
            {getUniquePositions().map(pos => (
              <option key={pos} value={pos}>{pos}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Employee List */}
      <div className="space-y-3">
        {filteredEmployees.length > 0 ? (
          filteredEmployees.map(employee => {
            const isEditing = editingEmployee === employee.id;
            const isExpanded = expandedEmployee === employee.id;
            const govContrib = computeGovernmentContributions(employee);

            return (
              <div
                key={employee.id}
                className="bg-[#0d1117] border border-gray-800/50 rounded-xl overflow-hidden hover:border-blue-500/30 transition-all"
              >
                {/* Main Row */}
                <div className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    {/* Employee Info */}
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-lg flex items-center justify-center border border-blue-500/30">
                        <UserCheck className="w-6 h-6 text-blue-400" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-white mb-1">{employee.fullName}</h3>
                        <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                          <span className="flex items-center gap-1">
                            <Building2 className="w-3 h-3" />
                            {employee.id}
                          </span>
                          <span>{employee.position}</span>
                          <span>{employee.department}</span>
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {employee.email}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setExpandedEmployee(isExpanded ? null : employee.id)}
                        className="px-3 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/40 text-blue-400 rounded-lg transition-all text-sm flex items-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        {isExpanded ? 'Hide' : 'View'} Details
                      </button>
                      {!isEditing ? (
                        <button
                          onClick={() => handleEditClick(employee)}
                          className="px-3 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-400 rounded-lg transition-all text-sm flex items-center gap-2"
                        >
                          <Edit className="w-4 h-4" />
                          Edit Salary
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => handleSaveEdit(employee.id)}
                            className="px-3 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-400 rounded-lg transition-all text-sm flex items-center gap-2"
                          >
                            <Save className="w-4 h-4" />
                            Save
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-400 rounded-lg transition-all text-sm flex items-center gap-2"
                          >
                            <X className="w-4 h-4" />
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Salary Information */}
                  {isEditing ? (
                    <div className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/50">
                      <div className="max-w-md">
                        <label className="text-gray-400 text-xs mb-2 block">Monthly Basic Salary *</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₱</span>
                          <input
                            type="number"
                            value={editForm.basicSalary}
                            onChange={(e) => setEditForm({ basicSalary: e.target.value })}
                            autoComplete="off"
                            className="w-full bg-gray-900/50 border border-gray-700/50 rounded-lg pl-8 pr-4 py-2 text-white focus:outline-none focus:border-emerald-500/50"
                            placeholder="24000"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                        <p className="text-gray-400 text-xs mb-1">Monthly Salary</p>
                        <p className="text-emerald-400">
                          ₱{employee.monthlySalary.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
                        <p className="text-gray-400 text-xs mb-1">Daily Rate</p>
                        <p className="text-blue-400">
                          ₱{employee.dailyRate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div className="p-3 bg-purple-500/10 rounded-lg border border-purple-500/20">
                        <p className="text-gray-400 text-xs mb-1">Hourly Rate</p>
                        <p className="text-purple-400">
                          ₱{employee.hourlyRate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-gray-800/50 p-5 bg-gray-900/30">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Employment Details */}
                      <div>
                        <h4 className="text-white mb-3 flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-blue-400" />
                          Employment Details
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Employment Status:</span>
                            <span className="text-white">{employee.employmentStatus || 'Regular'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Hire Date:</span>
                            <span className="text-white">{employee.hireDate || 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Branch:</span>
                            <span className="text-white">{employee.branch}</span>
                          </div>
                        </div>
                      </div>

                      {/* Government Contributions */}
                      <div>
                        <h4 className="text-white mb-3 flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-emerald-400" />
                          Monthly Government Contributions
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">SSS (EE/ER):</span>
                            <span className="text-white">
                              ₱{govContrib.sssEE.toFixed(2)} / ₱{govContrib.sssER.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">PhilHealth (EE/ER):</span>
                            <span className="text-white">
                              ₱{govContrib.philhealthEE.toFixed(2)} / ₱{govContrib.philhealthER.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Pag-IBIG (EE/ER):</span>
                            <span className="text-white">
                              ₱{govContrib.pagibigEE.toFixed(2)} / ₱{govContrib.pagibigER.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Withholding Tax:</span>
                            <span className="text-white">₱{govContrib.withholdingTax.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between pt-2 border-t border-gray-700/50">
                            <span className="text-emerald-400">Total Deductions:</span>
                            <span className="text-emerald-400">
                              ₱{govContrib.totalEmployeeShare.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="bg-[#0d1117] border border-gray-800/50 rounded-xl p-12 text-center">
            <div className="w-16 h-16 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-600" />
            </div>
            <h3 className="text-white text-lg mb-2">No Employees Found</h3>
            <p className="text-gray-400">
              {searchQuery || selectedDepartment !== 'All' || selectedPosition !== 'All'
                ? 'Try adjusting your search filters'
                : 'No active employees in the system'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default EmployeeSalaryManagementPage;