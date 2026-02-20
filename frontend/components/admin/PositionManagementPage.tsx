import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Briefcase, Search } from 'lucide-react';
import { toast } from 'sonner';
import { 
  getAllPositions, 
  addPosition, 
  updatePosition, 
  deletePosition,
  Position,
  getAllDepartments
} from '../../utils/organizationStorage';

function PositionManagementPage() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    department: '',
    description: '',
    status: 'active' as 'active' | 'inactive',
  });

  useEffect(() => {
    loadPositions();
    loadDepartments();
  }, []);

  const loadPositions = () => {
    const loadedPositions = getAllPositions();
    setPositions(loadedPositions);
  };

  const loadDepartments = () => {
    const loadedDepartments = getAllDepartments();
    setDepartments(loadedDepartments.map(d => d.name));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      department: '',
      description: '',
      status: 'active',
    });
  };

  const handleAddPosition = () => {
    if (!formData.name || !formData.department) {
      toast.error('Missing Required Fields', {
        description: 'Position name and department are required.'
      });
      return;
    }

    addPosition({
      name: formData.name,
      department: formData.department,
      description: formData.description,
      status: formData.status,
      createdDate: new Date().toISOString().split('T')[0],
    });

    loadPositions();
    setShowAddModal(false);
    resetForm();
    toast.success('Position Added Successfully!', {
      description: `${formData.name} has been added to ${formData.department}.`
    });
  };

  const handleEditPosition = () => {
    if (!selectedPosition) return;

    if (!formData.name || !formData.department) {
      toast.error('Missing Required Fields', {
        description: 'Position name and department are required.'
      });
      return;
    }

    updatePosition(selectedPosition.id, {
      name: formData.name,
      department: formData.department,
      description: formData.description,
      status: formData.status,
    });

    loadPositions();
    setShowEditModal(false);
    setSelectedPosition(null);
    resetForm();
    toast.success('Position Updated Successfully!', {
      description: `${formData.name} has been updated.`
    });
  };

  const openEditModal = (position: Position) => {
    setSelectedPosition(position);
    setFormData({
      name: position.name,
      department: position.department,
      description: position.description,
      status: position.status,
    });
    setShowEditModal(true);
  };

  const handleDeletePosition = (position: Position) => {
    if (confirm(`Delete position "${position.name}"?\n\nThis action cannot be undone.`)) {
      deletePosition(position.id);
      loadPositions();
      toast.success('Position Deleted Successfully!', {
        description: `${position.name} has been removed from the system.`
      });
    }
  };

  const filteredPositions = positions.filter(position => {
    const matchesSearch = position.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         position.department.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDepartment = filterDepartment === 'all' || position.department === filterDepartment;
    return matchesSearch && matchesDepartment;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white mb-2 text-[16px] text-[15px]">Position Management</h2>
          <p className="text-gray-400 text-[12px]">Manage job positions and their departments</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => {
              if (confirm('Reset all positions to ACTUAL Fast Services Corporation data?\n\nThis will:\n- Load 67 actual positions\n- Map to 10 real departments (277 employees total)\n- Remove old sample data\n\nContinue?')) {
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
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-300"
          >
            <Plus className="w-5 h-5" />
            Add Position
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="dashboard-card">
          <h4 className="text-white text-sm mb-2">Total Positions</h4>
          <p className="text-3xl text-blue-400">{positions.length}</p>
        </div>
        <div className="dashboard-card">
          <h4 className="text-white text-sm mb-2">Active Positions</h4>
          <p className="text-3xl text-green-400">{positions.filter(p => p.status === 'active').length}</p>
        </div>
        <div className="dashboard-card">
          <h4 className="text-white text-sm mb-2">Departments</h4>
          <p className="text-3xl text-purple-400">{departments.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="dashboard-card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">
              <Search className="w-4 h-4 inline mr-1" />
              Search Position
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoComplete="off"
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:border-green-500 focus:outline-none"
              placeholder="Search by position or department..."
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">Filter by Department</label>
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
            >
              <option value="all">All Departments</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Positions List */}
      <div className="dashboard-card">
        <h3 className="text-white mb-4">Positions ({filteredPositions.length})</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-400 text-[14px] text-[13px]">Position Name</th>
                <th className="text-left py-3 px-4 text-gray-400 text-[14px] text-[13px]">Department</th>
                <th className="text-left py-3 px-4 text-gray-400 text-[14px] text-[13px]">Description</th>
                <th className="text-left py-3 px-4 text-gray-400 text-[14px]">Status</th>
                <th className="text-center py-3 px-4 text-gray-400 text-[14px] text-[13px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPositions.map((position) => (
                <tr key={position.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-blue-400" />
                      <span className="text-white text-[14px]">{position.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-white text-[14px] text-[13px]">{position.department}</td>
                  <td className="py-3 px-4 text-gray-400 text-xs text-[14px]">{position.description || '-'}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs border ${
                      position.status === 'active'
                        ? 'bg-green-500/10 text-green-400 border-green-500/30'
                        : 'bg-red-500/10 text-red-400 border-red-500/30'
                    }`}>
                      {position.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => openEditModal(position)}
                        className="p-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors"
                        title="Edit Position"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeletePosition(position)}
                        className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                        title="Delete Position"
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
      </div>

      {/* Add Position Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a2332] border border-gray-700 rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-white text-xl mb-4">Add New Position</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Position Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  autoComplete="off"
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                  placeholder="e.g., Production Operator"
                />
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
                <label className="block text-sm text-gray-400 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                  placeholder="Brief description of the position..."
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={handleAddPosition}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg transition-colors"
              >
                Add Position
              </button>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  resetForm();
                }}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Position Modal */}
      {showEditModal && selectedPosition && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a2332] border border-gray-700 rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-white text-xl mb-4">Edit Position</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Position Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  autoComplete="off"
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                />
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
                <label className="block text-sm text-gray-400 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                  className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={handleEditPosition}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 rounded-lg transition-colors"
              >
                Update Position
              </button>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setSelectedPosition(null);
                  resetForm();
                }}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PositionManagementPage;
