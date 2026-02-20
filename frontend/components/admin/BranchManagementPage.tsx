import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, MapPin, Building2, Users, Phone } from 'lucide-react';
import { 
  getAllBranches, 
  addBranch, 
  updateBranch, 
  deleteBranch,
  Branch as OrgBranch,
  initializeOrganizationData,
  getAllDepartments,
} from '../../utils/organizationStorage';
import { getAllUsers } from '../../utils/userStorage';

interface Branch {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  contactNumber: string;
  email?: string;
  managerName: string;
  managerId?: string;
  employeeCount: number;
  departmentCount: number;
  status: 'active' | 'inactive';
  isMainBranch: boolean;
  createdDate: string;
}

function BranchManagementPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    city: '',
    contactNumber: '',
    email: '',
    managerName: '',
    status: 'active' as 'active' | 'inactive',
    isMainBranch: false,
  });

  useEffect(() => {
    initializeOrganizationData();
    loadBranches();
  }, []);

  const loadBranches = () => {
    const orgBranches = getAllBranches();
    const users = getAllUsers();
    const departments = getAllDepartments();
    
    // Convert org branches to UI branches with calculated counts
    const uiBranches: Branch[] = orgBranches.map(branch => {
      // Count employees in this branch
      const branchEmployeeCount = users.filter(u => 
        u.branch === branch.name && u.status === 'active'
      ).length;
      
      // Count departments in this branch
      const branchDeptCount = departments.filter(d => 
        d.branch === branch.name && d.status === 'active'
      ).length;
      
      return {
        id: branch.id,
        name: branch.name,
        code: branch.code,
        address: branch.address,
        city: branch.address, // Use address as city for now
        contactNumber: branch.contactNumber,
        email: branch.email,
        managerName: branch.managerName,
        managerId: branch.managerName, // Use name as ID for now
        employeeCount: branchEmployeeCount,
        departmentCount: branchDeptCount,
        status: branch.status,
        isMainBranch: branch.name.toLowerCase().includes('main'),
        createdDate: branch.createdDate,
      };
    });
    
    setBranches(uiBranches);
  };

  const totalEmployees = branches.reduce((sum, branch) => sum + branch.employeeCount, 0);
  const totalDepartments = branches.reduce((sum, branch) => sum + branch.departmentCount, 0);
  const activeBranches = branches.filter((b) => b.status === 'active').length;
  
  // Count unique cities/locations
  const uniqueLocations = new Set(branches.map(b => b.city)).size;

  const handleSaveBranch = () => {
    console.log('💾 === SAVE BRANCH STARTED ===');
    console.log('   Form Data:', formData);
    console.log('   Mode:', selectedBranch ? 'EDIT' : 'CREATE');

    // ✅ VALIDATION
    if (!formData.name.trim()) {
      alert('❌ ERROR: Branch Name is required!');
      return;
    }
    if (!formData.code.trim()) {
      alert('❌ ERROR: Branch Code is required!');
      return;
    }
    if (!formData.address.trim()) {
      alert('❌ ERROR: Address is required!');
      return;
    }
    if (!formData.city.trim()) {
      alert('❌ ERROR: City is required!');
      return;
    }
    if (!formData.contactNumber.trim()) {
      alert('❌ ERROR: Contact Number is required!');
      return;
    }
    if (!formData.managerName.trim()) {
      alert('❌ ERROR: Branch Manager is required!');
      return;
    }

    try {
      if (selectedBranch) {
        // ✅ UPDATE EXISTING BRANCH
        console.log('   Updating branch ID:', selectedBranch.id);
        
        const updatedBranch: OrgBranch = {
          id: selectedBranch.id,
          name: formData.name,
          code: formData.code,
          address: formData.address,
          contactNumber: formData.contactNumber,
          email: formData.email,
          managerName: formData.managerName,
          status: formData.status,
          createdDate: selectedBranch.createdDate,
        };

        updateBranch(selectedBranch.id, updatedBranch);
        console.log('   ✅ Branch updated successfully!');
        alert(`✅ SUCCESS!\n\nBranch "${formData.name}" has been updated successfully!`);
      } else {
        // ✅ CREATE NEW BRANCH
        console.log('   Creating new branch...');
        
        const newBranch: OrgBranch = {
          id: `branch-${Date.now()}`,
          name: formData.name,
          code: formData.code,
          address: formData.address,
          contactNumber: formData.contactNumber,
          email: formData.email,
          managerName: formData.managerName,
          status: formData.status,
          createdDate: new Date().toISOString(),
        };

        addBranch(newBranch);
        console.log('   ✅ Branch created successfully!');
        alert(`✅ SUCCESS!\n\nBranch "${formData.name}" has been created successfully!`);
      }

      // ✅ RELOAD DATA & CLOSE MODAL
      loadBranches();
      setShowAddModal(false);
      setSelectedBranch(null);
      setFormData({
        name: '',
        code: '',
        address: '',
        city: '',
        contactNumber: '',
        email: '',
        managerName: '',
        status: 'active',
        isMainBranch: false,
      });

      console.log('💾 === SAVE BRANCH COMPLETED ===');
    } catch (error) {
      console.error('❌ Error saving branch:', error);
      alert(`❌ ERROR!\n\nFailed to save branch. Please try again.\n\nError: ${error}`);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-white mb-2">Branch Management</h1>
        <p className="text-gray-400">Manage company branches and locations</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="relative overflow-hidden rounded-2xl p-6 backdrop-blur-xl bg-[#252a42]/60 border border-blue-500/40 shadow-xl animate-scale-in">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mb-4 border border-blue-500/30">
              <Building2 className="w-6 h-6 text-blue-400" />
            </div>
            <p className="text-gray-400 text-sm mb-2">Total Branches</p>
            <p className="text-white text-2xl mb-1">{branches.length}</p>
            <p className="text-gray-500 text-xs">{activeBranches} active</p>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-500"></div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-6 backdrop-blur-xl bg-[#252a42]/60 border border-green-500/40 shadow-xl animate-scale-in" style={{ animationDelay: '0.1s' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center mb-4 border border-green-500/30">
              <Users className="w-6 h-6 text-green-400" />
            </div>
            <p className="text-gray-400 text-sm mb-2">Total Employees</p>
            <p className="text-white text-2xl mb-1">{totalEmployees}</p>
            <p className="text-gray-500 text-xs">Across all branches</p>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-green-400 via-emerald-400 to-green-500"></div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-6 backdrop-blur-xl bg-[#252a42]/60 border border-purple-500/40 shadow-xl animate-scale-in" style={{ animationDelay: '0.2s' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center mb-4 border border-purple-500/30">
              <Building2 className="w-6 h-6 text-purple-400" />
            </div>
            <p className="text-gray-400 text-sm mb-2">Departments</p>
            <p className="text-white text-2xl mb-1">{totalDepartments}</p>
            <p className="text-gray-500 text-xs">Total departments</p>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-400 via-pink-400 to-purple-500"></div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-6 backdrop-blur-xl bg-[#252a42]/60 border border-orange-500/40 shadow-xl animate-scale-in" style={{ animationDelay: '0.3s' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-transparent"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center mb-4 border border-orange-500/30">
              <MapPin className="w-6 h-6 text-orange-400" />
            </div>
            <p className="text-gray-400 text-sm mb-2">Locations</p>
            <p className="text-white text-2xl mb-1">{uniqueLocations}</p>
            <p className="text-gray-500 text-xs">Cities covered</p>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-400 via-red-400 to-orange-500"></div>
        </div>
      </div>

      {/* Action Button */}
      <div className="mb-6 flex justify-end">
        <button
          onClick={() => {
            setSelectedBranch(null);
            setFormData({
              name: '',
              code: '',
              address: '',
              city: '',
              contactNumber: '',
              email: '',
              managerName: '',
              status: 'active',
              isMainBranch: false,
            });
            setShowAddModal(true);
          }}
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add New Branch
        </button>
      </div>

      {/* Branches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {branches.map((branch) => (
          <div key={branch.id} className="dashboard-card hover:border-blue-500/50 transition-all">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center border border-blue-500/30">
                  <Building2 className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-white">{branch.name}</h3>
                    {branch.isMainBranch && (
                      <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs rounded border border-yellow-500/30">
                        MAIN
                      </span>
                    )}
                  </div>
                  <p className="text-gray-500 text-xs">{branch.code}</p>
                </div>
              </div>
              {branch.status === 'active' ? (
                <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded border border-green-500/30">
                  Active
                </span>
              ) : (
                <span className="px-2 py-1 bg-gray-500/20 text-gray-400 text-xs rounded border border-gray-500/30">
                  Inactive
                </span>
              )}
            </div>

            <div className="space-y-3 mb-4">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-gray-300 text-sm">{branch.address}</p>
                  <p className="text-gray-500 text-xs">{branch.city}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-gray-400" />
                <p className="text-gray-300 text-sm">{branch.contactNumber}</p>
              </div>

              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-gray-400" />
                <div>
                  <span className="text-gray-300 text-sm">Branch Manager: </span>
                  <span className="text-white text-sm">{branch.managerName}</span>
                  <span className="text-gray-500 text-xs ml-1">({branch.managerId})</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-700">
              <div className="text-center">
                <p className="text-gray-400 text-xs mb-1">Employees</p>
                <p className="text-white text-xl">{branch.employeeCount}</p>
              </div>
              <div className="text-center">
                <p className="text-gray-400 text-xs mb-1">Departments</p>
                <p className="text-white text-xl">{branch.departmentCount}</p>
              </div>
            </div>

            <div className="flex gap-2 mt-4">
              <button
                onClick={() => {
                  setSelectedBranch(branch);
                  setFormData({
                    name: branch.name,
                    code: branch.code,
                    address: branch.address,
                    city: branch.city,
                    contactNumber: branch.contactNumber,
                    email: branch.email || '',
                    managerName: branch.managerName,
                    status: branch.status,
                    isMainBranch: branch.isMainBranch,
                  });
                  setShowAddModal(true);
                }}
                className="flex-1 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Edit className="w-4 h-4" />
                Edit
              </button>
              <button className="flex-1 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors flex items-center justify-center gap-2">
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#252a42] border border-gray-700 rounded-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-white text-xl mb-6">
              {selectedBranch ? 'Edit Branch' : 'Add New Branch'}
            </h2>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Branch Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Meycauayan Main Office"
                    autoComplete="off"
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Branch Code</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="e.g., MYC-MAIN"
                    autoComplete="off"
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-400 text-sm mb-2">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street address"
                  autoComplete="off"
                  className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 text-sm mb-2">City/Municipality</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g., Meycauayan, Bulacan"
                    autoComplete="off"
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Contact Number</label>
                  <input
                    type="text"
                    value={formData.contactNumber}
                    onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                    placeholder="+63 XX XXX XXXX"
                    autoComplete="off"
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Branch Manager</label>
                  <input
                    type="text"
                    value={formData.managerName}
                    onChange={(e) => setFormData({ ...formData, managerName: e.target.value })}
                    placeholder="Manager's Full Name"
                    autoComplete="off"
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isMainBranch"
                  checked={formData.isMainBranch}
                  onChange={(e) => setFormData({ ...formData, isMainBranch: e.target.checked })}
                  className="w-4 h-4 bg-gray-800 border-gray-700 rounded focus:ring-blue-500"
                />
                <label htmlFor="isMainBranch" className="text-gray-300 text-sm">
                  Set as main branch
                </label>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setSelectedBranch(null);
                  setFormData({
                    name: '',
                    code: '',
                    address: '',
                    city: '',
                    contactNumber: '',
                    email: '',
                    managerName: '',
                    status: 'active',
                    isMainBranch: false,
                  });
                }}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveBranch}
                className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
              >
                {selectedBranch ? 'Update Branch' : 'Create Branch'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BranchManagementPage;