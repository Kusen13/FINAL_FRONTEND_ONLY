import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  getAllLoanApplications,
  saveLoanApplication,
  deleteLoanApplication,
  getLoanApplicationById,
  generateLoanId,
  calculateRemainingBalance,
  calculateLoanProgress,
  LoanApplication,
  LOAN_TYPES,
  LOAN_TYPE_COLORS,
  updateLoansBasedOnSystemDate,
} from '../../utils/loanStorage';
import { getAllUsers } from '../../utils/userStorage';
import { getSystemDate } from '../../utils/systemDateStorage';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '../ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  CreditCard,
  PlusCircle,
  Eye,
  Pencil,
  Trash2,
  DollarSign,
  TrendingUp,
  Users,
  CheckCircle,
  Search,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';

function LoanManagementPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [allLoans, setAllLoans] = useState<LoanApplication[]>([]);
  const [filteredLoans, setFilteredLoans] = useState<LoanApplication[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<LoanApplication | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('active');
  const [loanTypeFilter, setLoanTypeFilter] = useState('all');

  // Form state
  const [formData, setFormData] = useState({
    employeeId: '',
    loanTypeId: '',
    amount: '',
    monthlyAmortization: '',
    startDate: '',
    term: '24',
  });

  const [allEmployees, setAllEmployees] = useState<any[]>([]);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [filteredEmployees, setFilteredEmployees] = useState<any[]>([]);
  const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
  const [selectedEmployeeName, setSelectedEmployeeName] = useState('');

  useEffect(() => {
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      setCurrentUser(JSON.parse(userStr));
    }

    const users = getAllUsers();
    // Include ALL users (admin, accounting, hr, employee) - they are all employees who can have loans
    const allUsers = users.filter(u => u.role); // Get all users with a role
    setAllEmployees(allUsers);
    setFilteredEmployees(allUsers);
  }, []);

  // Filter employees based on search
  useEffect(() => {
    if (employeeSearch.trim() === '') {
      setFilteredEmployees(allEmployees);
      setShowEmployeeDropdown(false);
    } else {
      const search = employeeSearch.toLowerCase();
      const filtered = allEmployees.filter(emp => {
        const name = (emp.fullName || emp.name || emp.username || '').toLowerCase();
        const id = (emp.id || '').toLowerCase();
        const department = (emp.department || '').toLowerCase();
        const role = (emp.role || '').toLowerCase();
        return name.includes(search) || id.includes(search) || department.includes(search) || role.includes(search);
      });
      setFilteredEmployees(filtered);
      setShowEmployeeDropdown(true);
    }
  }, [employeeSearch, allEmployees]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setShowEmployeeDropdown(false);
    };

    if (showEmployeeDropdown) {
      document.addEventListener('click', handleClickOutside);
      return () => {
        document.removeEventListener('click', handleClickOutside);
      };
    }
  }, [showEmployeeDropdown]);

  // Auto-calculate monthly amortization
  useEffect(() => {
    if (formData.amount && formData.term && formData.term !== 'custom') {
      const loanAmount = parseFloat(formData.amount);
      const termMonths = parseInt(formData.term);
      
      if (loanAmount > 0 && termMonths > 0) {
        const calculatedAmortization = (loanAmount / termMonths).toFixed(2);
        setFormData(prev => ({
          ...prev,
          monthlyAmortization: calculatedAmortization
        }));
      }
    }
  }, [formData.amount, formData.term]);

  // ✅ DEFINE CALLBACKS FIRST (BEFORE useEffect)
  const loadAllLoans = useCallback(() => {
    const loans = getAllLoanApplications();
    setAllLoans(loans.sort((a, b) => 
      new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime()
    ));
  }, []);

  const filterLoans = useCallback(() => {
    let filtered = [...allLoans];

    // Tab filter
    if (activeTab === 'active') {
      filtered = filtered.filter(l => l.status === 'active');
    } else if (activeTab === 'completed') {
      filtered = filtered.filter(l => l.status === 'completed');
    }

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(l =>
        l.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.loanTypeName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Loan type filter
    if (loanTypeFilter !== 'all') {
      filtered = filtered.filter(l => l.loanTypeId === loanTypeFilter);
    }

    setFilteredLoans(filtered);
  }, [allLoans, searchTerm, activeTab, loanTypeFilter]);

  // ✅ useEffect HOOKS (AFTER CALLBACKS ARE DEFINED)
  useEffect(() => {
    loadAllLoans();
  }, [loadAllLoans]);

  useEffect(() => {
    filterLoans();
  }, [filterLoans]);

  // ✅ LISTEN FOR SYSTEM DATE CHANGES & AUTO-UPDATE LOANS
  useEffect(() => {
    const handleSystemDateChange = () => {
      console.log('📅 System date changed, updating loans...');
      updateLoansBasedOnSystemDate();
      loadAllLoans(); // Reload to show updated data
    };

    // Listen for system date changes
    window.addEventListener('systemDateChanged', handleSystemDateChange);

    // Also update on mount (in case date was already set)
    updateLoansBasedOnSystemDate();

    return () => {
      window.removeEventListener('systemDateChanged', handleSystemDateChange);
    };
  }, [loadAllLoans]);

  const resetForm = () => {
    setFormData({
      employeeId: '',
      loanTypeId: '',
      amount: '',
      monthlyAmortization: '',
      startDate: '',
      term: '24',
    });
    setEmployeeSearch('');
    setSelectedEmployeeName('');
    setShowEmployeeDropdown(false);
  };

  const handleAddLoan = () => {
    if (!currentUser) return;

    if (!formData.employeeId || !formData.loanTypeId || !formData.amount || !formData.monthlyAmortization || !formData.startDate || !formData.term) {
      toast.error('Please fill in all required fields');
      return;
    }

    const employee = allEmployees.find(e => e.id === formData.employeeId);
    const loanType = LOAN_TYPES.find(t => t.id === formData.loanTypeId);

    if (!employee || !loanType) return;

    const amount = parseFloat(formData.amount);
    const monthlyAmortization = parseFloat(formData.monthlyAmortization);
    const term = parseInt(formData.term);

    if (amount <= 0 || monthlyAmortization <= 0 || term <= 0) {
      toast.error('Please enter valid amounts and term');
      return;
    }

    const newLoan: LoanApplication = {
      id: generateLoanId(),
      employeeId: formData.employeeId,
      employeeName: employee.fullName || employee.name || employee.username,
      loanTypeId: formData.loanTypeId,
      loanTypeName: loanType.name,
      amount,
      monthlyAmortization,
      term,
      startDate: formData.startDate,
      paymentsMade: 0,
      remainingBalance: amount,
      status: 'active',
      createdDate: new Date().toISOString(),
      createdBy: currentUser.name || currentUser.username,
    };

    saveLoanApplication(newLoan);
    toast.success('Loan added successfully');
    setShowAddModal(false);
    resetForm();
    loadAllLoans();
  };

  const handleEditLoan = () => {
    if (!selectedLoan || !currentUser) return;

    if (!formData.amount || !formData.monthlyAmortization || !formData.startDate || !formData.term) {
      toast.error('Please fill in all required fields');
      return;
    }

    const amount = parseFloat(formData.amount);
    const monthlyAmortization = parseFloat(formData.monthlyAmortization);
    const term = parseInt(formData.term);

    const updatedLoan: LoanApplication = {
      ...selectedLoan,
      amount,
      monthlyAmortization,
      term,
      startDate: formData.startDate,
      remainingBalance: calculateRemainingBalance(amount, monthlyAmortization, selectedLoan.paymentsMade),
    };

    saveLoanApplication(updatedLoan);
    toast.success('Loan updated successfully');
    setShowEditModal(false);
    setSelectedLoan(null);
    resetForm();
    loadAllLoans();
  };

  const openEditModal = (loan: LoanApplication) => {
    setSelectedLoan(loan);
    setFormData({
      employeeId: loan.employeeId,
      loanTypeId: loan.loanTypeId,
      amount: loan.amount.toString(),
      monthlyAmortization: loan.monthlyAmortization.toString(),
      startDate: loan.startDate,
      term: loan.term.toString(),
    });
    setShowEditModal(true);
  };

  const handleDeleteLoan = () => {
    if (!selectedLoan) return;

    deleteLoanApplication(selectedLoan.id);
    toast.success('Loan deleted successfully');
    setShowDeleteConfirm(false);
    setSelectedLoan(null);
    loadAllLoans();
  };

  const openDeleteConfirm = (loan: LoanApplication) => {
    setSelectedLoan(loan);
    setShowDeleteConfirm(true);
  };

  const viewLoanDetails = (loan: LoanApplication) => {
    setSelectedLoan(loan);
    setShowViewModal(true);
  };

  const getStatusBadge = (status: string) => {
    if (status === 'active') {
      return (
        <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
          <CheckCircle className="w-3 h-3 mr-1" />
          Active
        </Badge>
      );
    }
    return (
      <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30">
        <CheckCircle className="w-3 h-3 mr-1" />
        Completed
      </Badge>
    );
  };

  const getLoanTypeColor = (loanTypeId: string) => {
    return LOAN_TYPE_COLORS[loanTypeId] || LOAN_TYPE_COLORS.sss;
  };

  // ✅ TEST MODE INDICATOR (MEMOIZED)
  const testModeIndicator = useMemo(() => {
    const systemDate = getSystemDate();
    const realDate = new Date();
    const isTestMode = systemDate.toDateString() !== realDate.toDateString();
    
    if (!isTestMode) return null;
    
    return (
      <div className="mt-2 flex items-center gap-2">
        <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 text-xs">
          🌐 Testing Mode
        </Badge>
        <span className="text-purple-300 text-xs">
          System Date: {systemDate.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </span>
      </div>
    );
  }, [allLoans]); // Re-calculate when loans change (because date might have changed)

  // Statistics
  const stats = {
    totalActive: allLoans.filter(l => l.status === 'active').length,
    totalCompleted: allLoans.filter(l => l.status === 'completed').length,
    totalSSSLoans: allLoans.filter(l => l.loanTypeId === 'sss' && l.status === 'active').length,
    totalPagibigLoans: allLoans.filter(l => l.loanTypeId === 'pagibig' && l.status === 'active').length,
    totalActiveAmount: allLoans
      .filter(l => l.status === 'active')
      .reduce((sum, l) => sum + (l.remainingBalance || 0), 0),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Loan Management</h1>
          <p className="text-gray-400 text-sm">Manage SSS and PAG-IBIG loan deductions</p>
          {testModeIndicator}
        </div>
        <Button
          onClick={() => {
            resetForm();
            setShowAddModal(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <PlusCircle className="w-4 h-4 mr-2" />
          Add Loan
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="dashboard-card">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Active Loans</p>
                <p className="text-2xl font-bold text-white mt-1">{stats.totalActive}</p>
              </div>
              <TrendingUp className="w-10 h-10 text-green-400 opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card className="dashboard-card">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Completed Loans</p>
                <p className="text-2xl font-bold text-white mt-1">{stats.totalCompleted}</p>
              </div>
              <CheckCircle className="w-10 h-10 text-gray-400 opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card className="dashboard-card">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">SSS Loans</p>
                <p className="text-2xl font-bold text-blue-400 mt-1">{stats.totalSSSLoans}</p>
              </div>
              <CreditCard className="w-10 h-10 text-blue-400 opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card className="dashboard-card">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">PAG-IBIG Loans</p>
                <p className="text-2xl font-bold text-green-400 mt-1">{stats.totalPagibigLoans}</p>
              </div>
              <CreditCard className="w-10 h-10 text-green-400 opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card className="dashboard-card">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Balance</p>
                <p className="text-2xl font-bold text-white mt-1">
                  ₱{(stats.totalActiveAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              <DollarSign className="w-10 h-10 text-yellow-400 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="dashboard-card">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search by employee name, loan ID, or type..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-gray-800 border-gray-700 text-white"
                />
              </div>
            </div>
            <div className="w-full md:w-48">
              <Select value={loanTypeFilter} onValueChange={setLoanTypeFilter}>
                <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="sss">SSS Loan</SelectItem>
                  <SelectItem value="pagibig">PAG-IBIG Loan</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Loans Table */}
      <Card className="dashboard-card">
        <CardHeader>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setActiveTab('active')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all text-base ${
                activeTab === 'active'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
              }`}
            >
              Active Loans ({stats.totalActive})
            </button>
            <button
              onClick={() => setActiveTab('completed')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all text-base ${
                activeTab === 'completed'
                  ? 'bg-gray-600 text-white shadow-lg'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
              }`}
            >
              Completed ({stats.totalCompleted})
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all text-base ${
                activeTab === 'all'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
              }`}
            >
              All Loans ({allLoans.length})
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {filteredLoans.length === 0 ? (
            <div className="text-center py-12">
              <CreditCard className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400">No loans found</p>
              <p className="text-gray-500 text-sm mt-1">
                {activeTab === 'active' ? 'No active loans at the moment' : 'No completed loans yet'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-base">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left py-4 px-4 text-gray-400 text-base font-semibold">Loan ID</th>
                    <th className="text-left py-4 px-4 text-gray-400 text-base font-semibold">Employee</th>
                    <th className="text-left py-4 px-4 text-gray-400 text-base font-semibold">Type</th>
                    <th className="text-right py-4 px-4 text-gray-400 text-base font-semibold">Loan Amount</th>
                    <th className="text-right py-4 px-4 text-gray-400 text-base font-semibold">Monthly</th>
                    <th className="text-center py-4 px-4 text-gray-400 text-base font-semibold">Payments</th>
                    <th className="text-right py-4 px-4 text-gray-400 text-base font-semibold">Balance</th>
                    <th className="text-center py-4 px-4 text-gray-400 text-base font-semibold">Status</th>
                    <th className="text-center py-4 px-4 text-gray-400 text-base font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLoans.map((loan) => {
                    const progress = calculateLoanProgress(loan.paymentsMade, loan.term);
                    const color = getLoanTypeColor(loan.loanTypeId);
                    
                    return (
                      <tr key={loan.id} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                        <td className="py-4 px-4">
                          <span className="text-blue-400 font-mono text-base font-medium">{loan.id}</span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            <Users className="w-5 h-5 text-gray-400" />
                            <span className="text-white text-base font-medium">{loan.employeeName}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <Badge className={`${color.badge} text-sm px-3 py-1`}>{loan.loanTypeName}</Badge>
                        </td>
                        <td className="py-4 px-4 text-right text-white font-semibold text-base">
                          ₱{(loan.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-4 px-4 text-right text-gray-300 text-base">
                          ₱{(loan.monthlyAmortization || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex flex-col items-center gap-1.5">
                            <span className="text-white font-mono text-sm font-semibold">
                              {loan.paymentsMade || 0}/{loan.term || 0}
                            </span>
                            <div className="w-full bg-gray-700 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${loan.loanTypeId === 'sss' ? 'bg-blue-500' : 'bg-green-500'}`}
                                style={{ width: `${progress}%` }}
                              ></div>
                            </div>
                            <span className="text-gray-400 text-xs font-medium">{progress}%</span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span className={`font-bold text-lg ${(loan.remainingBalance || 0) === 0 ? 'text-gray-400' : 'text-yellow-400'}`}>
                            ₱{(loan.remainingBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          {getStatusBadge(loan.status)}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => viewLoanDetails(loan)}
                              className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 h-9 w-9"
                            >
                              <Eye className="w-5 h-5" />
                            </Button>
                            {loan.status === 'active' && (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => openEditModal(loan)}
                                  className="text-yellow-400 hover:text-yellow-300 hover:bg-yellow-500/10 h-9 w-9"
                                >
                                  <Pencil className="w-5 h-5" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => openDeleteConfirm(loan)}
                                  className="text-red-400 hover:text-red-300 hover:bg-red-500/10 h-9 w-9"
                                >
                                  <Trash2 className="w-5 h-5" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Loan Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-4xl bg-gray-900 border-gray-800 text-white max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-white">Add New Loan</DialogTitle>
            <DialogDescription className="text-base text-gray-400">
              Enter loan details from approved SSS/PAG-IBIG notice
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            {/* Employee Selector with Auto-Complete Search */}
            <div>
              <Label className="text-base font-semibold mb-3 block text-white">Employee *</Label>
              <div className="space-y-3">
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 z-10" />
                  <Input
                    type="text"
                    placeholder="Type to search by name, ID, role, or department..."
                    value={employeeSearch}
                    onChange={(e) => {
                      setEmployeeSearch(e.target.value);
                      setSelectedEmployeeName('');
                    }}
                    onFocus={() => {
                      if (employeeSearch.trim()) {
                        setShowEmployeeDropdown(true);
                      }
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="pl-12 bg-gray-800 border-gray-700 text-white text-base h-14"
                  />
                  
                  {/* Auto-complete Dropdown */}
                  {showEmployeeDropdown && filteredEmployees.length > 0 && (
                    <div className="absolute z-50 w-full mt-2 bg-gray-800 border border-gray-700 rounded-lg shadow-2xl max-h-80 overflow-y-auto">
                      {filteredEmployees.map(emp => {
                        // Get role badge color
                        const getRoleBadge = (role: string) => {
                          switch (role) {
                            case 'admin':
                              return { color: 'text-red-400', bg: 'bg-red-500/10', label: 'Admin' };
                            case 'hr':
                              return { color: 'text-blue-400', bg: 'bg-blue-500/10', label: 'HR' };
                            case 'accounting':
                              return { color: 'text-green-400', bg: 'bg-green-500/10', label: 'Accounting' };
                            default:
                              return { color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Employee' };
                          }
                        };
                        const roleBadge = getRoleBadge(emp.role);
                        
                        return (
                          <button
                            key={emp.id}
                            type="button"
                            onClick={() => {
                              setFormData({ ...formData, employeeId: emp.id });
                              setSelectedEmployeeName(emp.fullName || emp.name || emp.username);
                              setEmployeeSearch(emp.fullName || emp.name || emp.username);
                              setShowEmployeeDropdown(false);
                            }}
                            className="w-full px-4 py-3 text-left hover:bg-gray-700 transition-colors flex items-center gap-3 border-b border-gray-700/50 last:border-b-0"
                          >
                            <Users className="w-5 h-5 text-gray-400 flex-shrink-0" />
                            <div className="flex items-center gap-2 flex-wrap flex-1">
                              <span className="font-medium text-white">{emp.fullName || emp.name || emp.username}</span>
                              <span className="text-gray-500 text-sm">({emp.id})</span>
                              {emp.role && emp.role !== 'employee' && (
                                <span className={`text-xs px-2 py-1 rounded ${roleBadge.bg} ${roleBadge.color} font-semibold`}>
                                  {roleBadge.label}
                                </span>
                              )}
                              {emp.department && <span className="text-gray-500 text-sm">• {emp.department}</span>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  
                  {/* No Results Message */}
                  {showEmployeeDropdown && employeeSearch.trim() && filteredEmployees.length === 0 && (
                    <div className="absolute z-50 w-full mt-2 bg-gray-800 border border-gray-700 rounded-lg shadow-2xl p-4 text-center text-gray-400">
                      No results for "{employeeSearch}"
                    </div>
                  )}
                </div>
                
                {/* Selected Employee Display */}
                {formData.employeeId && selectedEmployeeName && (
                  <div className="flex items-center gap-2 px-4 py-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                    <CheckCircle className="w-5 h-5 text-blue-400" />
                    <span className="text-white font-medium">Selected: {selectedEmployeeName}</span>
                    <span className="text-gray-400 text-sm">({formData.employeeId})</span>
                  </div>
                )}
              </div>
            </div>

            {/* Loan Type */}
            <div>
              <Label className="text-base font-semibold mb-3 block text-white">Loan Type *</Label>
              <Select value={formData.loanTypeId} onValueChange={(value) => setFormData({ ...formData, loanTypeId: value })}>
                <SelectTrigger className="bg-gray-800 border-gray-700 text-white h-14 text-base">
                  <SelectValue placeholder="Select loan type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sss" className="text-base py-3">
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-5 h-5 text-blue-400" />
                      <span className="font-medium">SSS Loan</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="pagibig" className="text-base py-3">
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-5 h-5 text-green-400" />
                      <span className="font-medium">PAG-IBIG Loan</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Loan Amount and Monthly Amortization - Side by Side */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <Label className="text-base font-semibold mb-3 block text-white">Total Loan Amount *</Label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-base font-semibold">₱</span>
                  <Input
                    type="number"
                    placeholder="24000"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="pl-10 bg-gray-800 border-gray-700 text-white h-14 text-base"
                    min="0"
                    step="100"
                  />
                </div>
              </div>

              <div>
                <Label className="text-base font-semibold mb-3 block text-white">
                  Monthly Amortization * 
                  {/* <span className="text-green-400 text-xs ml-2 font-normal">✓ Auto-calculated</span> */}
                </Label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-base font-semibold">₱</span>
                  <Input
                    type="number"
                    placeholder="Auto-calculated"
                    value={formData.monthlyAmortization}
                    onChange={(e) => setFormData({ ...formData, monthlyAmortization: e.target.value })}
                    className="pl-10 bg-green-900/20 border-green-700/50 text-white h-14 text-base font-semibold"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
            </div>

            {/* Start Date and Term - Side by Side */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <Label className="text-base font-semibold mb-3 block text-white">Start Date *</Label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none z-10" />
                  <Input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="pl-12 bg-gray-800 border-gray-700 text-white h-14 text-base"
                  />
                </div>
              </div>

              <div>
                <Label className="text-base font-semibold mb-3 block text-white">Number of Payments *</Label>
                <Select value={formData.term} onValueChange={(value) => setFormData({ ...formData, term: value })}>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-white h-14 text-base">
                    <SelectValue placeholder="Select term" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12" className="text-base py-3">12 months (1 year)</SelectItem>
                    <SelectItem value="18" className="text-base py-3">18 months (1.5 years)</SelectItem>
                    <SelectItem value="24" className="text-base py-3">24 months (2 years)</SelectItem>
                    <SelectItem value="36" className="text-base py-3">36 months (3 years)</SelectItem>
                    <SelectItem value="48" className="text-base py-3">48 months (4 years)</SelectItem>
                    <SelectItem value="custom" className="text-base py-3">Custom...</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Custom Term Input (show if custom selected) */}
            {formData.term === 'custom' && (
              <div>
                <Label className="text-base font-semibold mb-3 block text-white">Custom Term (months) *</Label>
                <Input
                  type="number"
                  placeholder="Enter number of months"
                  value=""
                  onChange={(e) => setFormData({ ...formData, term: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-white h-14 text-base"
                  min="1"
                  max="120"
                />
              </div>
            )}

            {/* Summary Preview */}
            {formData.amount && formData.monthlyAmortization && formData.term && formData.term !== 'custom' && (
              <div className="p-5 bg-blue-500/10 border-2 border-blue-500/30 rounded-xl">
                <p className="text-blue-400 font-bold mb-4 flex items-center gap-2 text-base">
                  <AlertCircle className="w-5 h-5" />
                  Loan Summary Preview
                </p>
                <div className="grid grid-cols-2 gap-4 text-base">
                  <div>
                    <p className="text-gray-400 mb-1">Total Loan Amount:</p>
                    <p className="text-white font-bold text-lg">₱{parseFloat(formData.amount || '0').toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 mb-1">Monthly Payment:</p>
                    <p className="text-green-400 font-bold text-lg">₱{parseFloat(formData.monthlyAmortization || '0').toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 mb-1">Number of Payments:</p>
                    <p className="text-white font-bold text-lg">{formData.term} months</p>
                  </div>
                  <div>
                    <p className="text-gray-400 mb-1">Total to Pay:</p>
                    <p className="text-white font-bold text-lg">
                      ₱{(parseFloat(formData.monthlyAmortization || '0') * parseInt(formData.term || '0')).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-blue-500/20">
                  <p className="text-sm text-blue-300 flex items-center gap-2">
                    <span className="font-semibold">Calculation:</span>
                    ₱{parseFloat(formData.amount || '0').toLocaleString()} ÷ {formData.term} months = ₱{parseFloat(formData.monthlyAmortization || '0').toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/month
                  </p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="gap-3 mt-6">
            <Button 
              variant="outline" 
              onClick={() => setShowAddModal(false)} 
              className="border-gray-700 h-12 px-6 text-base"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAddLoan} 
              className="bg-blue-600 hover:bg-blue-700 h-12 px-6 text-base"
            >
              <PlusCircle className="w-5 h-5 mr-2" />
              Add Loan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Loan Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl bg-gray-900 border-gray-800 text-white max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl text-white">Edit Loan</DialogTitle>
            <DialogDescription className="text-gray-400">
              Update loan details • Payments made: {selectedLoan?.paymentsMade || 0}/{selectedLoan?.term || 0}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5 py-4">
            {/* Employee Info (Read-only) */}
            <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
              <p className="text-gray-400 text-sm mb-1">Employee</p>
              <p className="text-white font-semibold">{selectedLoan?.employeeName}</p>
              <p className="text-gray-500 text-xs mt-1">Loan Type: {selectedLoan?.loanTypeName}</p>
            </div>

            {/* Loan Amount and Monthly Amortization */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300 font-semibold mb-2 block">Total Loan Amount *</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="pl-10 bg-gray-800 border-gray-700 text-white h-11"
                    min="0"
                    step="100"
                  />
                </div>
              </div>

              <div>
                <Label className="text-gray-300 font-semibold mb-2 block">Monthly Amortization *</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    type="number"
                    value={formData.monthlyAmortization}
                    onChange={(e) => setFormData({ ...formData, monthlyAmortization: e.target.value })}
                    className="pl-10 bg-gray-800 border-gray-700 text-white h-11"
                    min="0"
                    step="50"
                  />
                </div>
              </div>
            </div>

            {/* Start Date and Term */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300 font-semibold mb-2 block">Start Date *</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none z-10" />
                  <Input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="pl-10 bg-gray-800 border-gray-700 text-white h-11"
                  />
                </div>
              </div>

              <div>
                <Label className="text-gray-300 font-semibold mb-2 block">Number of Payments *</Label>
                <Select value={formData.term} onValueChange={(value) => setFormData({ ...formData, term: value })}>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-white h-11">
                    <SelectValue placeholder="Select term" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12">12 months</SelectItem>
                    <SelectItem value="18">18 months</SelectItem>
                    <SelectItem value="24">24 months</SelectItem>
                    <SelectItem value="36">36 months</SelectItem>
                    <SelectItem value="48">48 months</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Calculated Summary */}
            {formData.amount && formData.monthlyAmortization && selectedLoan && (
              <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                <p className="text-yellow-400 font-semibold mb-3 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Updated Balance Calculation
                </p>
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-gray-400">Payments Made:</p>
                    <p className="text-white font-bold">{selectedLoan.paymentsMade}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Total Paid:</p>
                    <p className="text-white font-bold">
                      ₱{(parseFloat(formData.monthlyAmortization || '0') * selectedLoan.paymentsMade).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400">New Balance:</p>
                    <p className="text-yellow-400 font-bold">
                      ₱{Math.max(0, parseFloat(formData.amount || '0') - (parseFloat(formData.monthlyAmortization || '0') * selectedLoan.paymentsMade)).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowEditModal(false)} className="border-gray-700">
              Cancel
            </Button>
            <Button onClick={handleEditLoan} className="bg-yellow-600 hover:bg-yellow-700">
              <Pencil className="w-4 h-4 mr-2" />
              Update Loan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Details Modal */}
      <Dialog open={showViewModal} onOpenChange={setShowViewModal}>
        <DialogContent className="max-w-2xl bg-gray-900 border-gray-800 text-white max-h-[90vh] overflow-y-auto">
          <DialogHeader className="pb-4 border-b border-gray-700">
            <DialogTitle className="text-white text-2xl">Loan Details</DialogTitle>
            <DialogDescription className="text-gray-400 text-base">
              View complete loan information and payment schedule
            </DialogDescription>
          </DialogHeader>
          {selectedLoan && (
            <div className="space-y-6 py-6">
              {/* Top Info Grid - Loan ID, Status, Start Date, Created Date */}
              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <p className="text-gray-400 text-base">Loan ID</p>
                  <p className="text-white font-mono text-lg font-medium">{selectedLoan.id}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-gray-400 text-base">Status</p>
                  <div className="flex items-start">
                    {getStatusBadge(selectedLoan.status)}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-gray-400 text-base">Start Date</p>
                  <p className="text-white text-lg font-medium">{new Date(selectedLoan.startDate).toLocaleDateString()}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-gray-400 text-base">Created Date</p>
                  <p className="text-white text-lg font-medium">{new Date(selectedLoan.createdDate).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Employee & Loan Type */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <p className="text-gray-400 text-lg">Employee</p>
                  <p className="text-[rgb(255,255,255)] text-xl font-medium">{selectedLoan.employeeName}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-gray-400 text-lg">Loan Type</p>
                  <Badge className={`${getLoanTypeColor(selectedLoan.loanTypeId).badge} text-lg px-4 py-1.5`}>
                    {selectedLoan.loanTypeName}
                  </Badge>
                </div>
              </div>

              {/* Payment Progress */}
              <div className="space-y-3">
                <p className="text-gray-400 text-lg">Payment Progress</p>
                <div className="flex items-center gap-4">
                  <div className="flex-1 bg-gray-700 rounded-full h-5">
                    <div
                      className={`h-5 rounded-full ${selectedLoan.loanTypeId === 'sss' ? 'bg-blue-500' : 'bg-green-500'}`}
                      style={{ width: `${calculateLoanProgress(selectedLoan.paymentsMade, selectedLoan.term)}%` }}
                    ></div>
                  </div>
                  <span className="text-white font-mono text-xl font-semibold min-w-[90px] text-right">
                    {selectedLoan.paymentsMade}/{selectedLoan.term}
                  </span>
                </div>
                <p className="text-gray-400 text-lg">
                  {calculateLoanProgress(selectedLoan.paymentsMade, selectedLoan.term)}% completed
                </p>
              </div>

              {/* Remaining Balance with Loan Amount */}
              <div className="p-6 bg-yellow-500/5 border-2 border-yellow-500/20 rounded-lg">
                <div className="flex items-start justify-between gap-6">
                  {/* Remaining Balance - Main highlight */}
                  <div className="flex-1">
                    <p className="text-gray-400 text-lg mb-2">Remaining Balance</p>
                    <p className="text-yellow-400 text-4xl font-bold">
                      ₱{(selectedLoan.remainingBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  {/* Loan Amount - Smaller on the right */}
                  <div className="text-right">
                    <p className="text-gray-400 text-base mb-1">Loan Amount</p>
                    <p className="text-white font-semibold text-xl">
                      ₱{(selectedLoan.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-gray-500 text-sm mt-1">Monthly: ₱{(selectedLoan.monthlyAmortization || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              </div>

              {/* Next Payment Info - Only show for active loans */}
              {selectedLoan.status === 'active' && selectedLoan.remainingBalance > 0 && (
                <div className="p-6 bg-blue-500/10 border-2 border-blue-500/30 rounded-lg">
                  <p className="text-blue-400 font-semibold text-xl mb-4 flex items-center gap-2">
                    <Calendar className="w-6 h-6" />
                    Next Payment Information
                  </p>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <p className="text-gray-400 text-lg">Next Payment Date</p>
                      <p className="text-white font-bold text-xl">
                        {(() => {
                          const startDate = new Date(selectedLoan.startDate);
                          const nextPaymentDate = new Date(startDate);
                          // ✅ Next payment = startDate + paymentsMade months
                          // If paymentsMade = 1, next payment is startDate + 1 month
                          nextPaymentDate.setMonth(startDate.getMonth() + selectedLoan.paymentsMade);
                          return nextPaymentDate.toLocaleDateString('en-US', { 
                            month: 'long', 
                            day: 'numeric', 
                            year: 'numeric' 
                          });
                        })()}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-gray-400 text-lg">Next Payment Amount</p>
                      <p className="text-green-400 font-bold text-3xl">
                        ₱{selectedLoan.monthlyAmortization.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Created By and Completed Date - Optional info */}
              {(selectedLoan.createdBy || selectedLoan.completedDate) && (
                <div className="flex gap-6 text-base">
                  {selectedLoan.createdBy && (
                    <div className="space-y-1">
                      <p className="text-gray-400">Created By</p>
                      <p className="text-white font-medium">{selectedLoan.createdBy}</p>
                    </div>
                  )}
                  {selectedLoan.completedDate && (
                    <div className="space-y-1">
                      <p className="text-gray-400">Completed Date</p>
                      <p className="text-green-400 font-medium">{new Date(selectedLoan.completedDate).toLocaleDateString()}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          <DialogFooter className="pt-4 border-t border-gray-700">
            <Button onClick={() => setShowViewModal(false)} className="bg-gray-700 hover:bg-gray-600 h-11 px-8 text-base">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="max-w-md bg-gray-900 border-gray-800 text-white">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-400" />
              Delete Loan
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Are you sure you want to delete this loan? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {selectedLoan && (
            <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/30">
              <p className="text-white"><strong>Loan ID:</strong> {selectedLoan.id}</p>
              <p className="text-white"><strong>Employee:</strong> {selectedLoan.employeeName}</p>
              <p className="text-white"><strong>Type:</strong> {selectedLoan.loanTypeName}</p>
              <p className="text-white"><strong>Balance:</strong> ₱{selectedLoan.remainingBalance.toLocaleString()}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)} className="border-gray-700">
              Cancel
            </Button>
            <Button onClick={handleDeleteLoan} className="bg-red-600 hover:bg-red-700">
              Delete Loan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default LoanManagementPage;
