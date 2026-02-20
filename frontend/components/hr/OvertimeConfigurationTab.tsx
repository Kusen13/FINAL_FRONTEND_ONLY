import { useState, useEffect } from 'react';
import { 
  Clock3, 
  Plus, 
  Save, 
  Building2, 
  CheckCircle, 
  XCircle,
  AlertTriangle,
  Settings,
  TrendingUp
} from 'lucide-react';
import { getAllUsers } from '../../utils/userStorage';
import { User } from '../../App';

export interface OvertimeConfig {
  id: string;
  departmentId: string | 'company-wide';
  departmentName: string;
  
  // Limits
  maxDailyOTHours: number;
  maxWeeklyOTHours: number;
  maxMonthlyOTHours: number;
  
  // Rate Multipliers
  regularOTRate: number;      // Default: 1.25x
  restDayOTRate: number;       // Default: 1.5x
  holidayOTRate: number;       // Default: 2.0x
  restDayHolidayOTRate: number; // Default: 2.5x
  
  // Approval Settings
  requireApproval: boolean;
  autoApproveUnder: number;    // Auto-approve if OT hours < this value
  
  // Enabled
  enabled: boolean;
  
  // Metadata
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

const STORAGE_KEY = 'overtime_configurations';

// ✅ DEFAULT COMPANY-WIDE CONFIGURATION
const DEFAULT_COMPANY_CONFIG: OvertimeConfig = {
  id: 'company-wide',
  departmentId: 'company-wide',
  departmentName: 'Company-Wide Default',
  maxDailyOTHours: 3,
  maxWeeklyOTHours: 12,
  maxMonthlyOTHours: 40,
  regularOTRate: 1.25,
  restDayOTRate: 1.5,
  holidayOTRate: 2.0,
  restDayHolidayOTRate: 2.5,
  requireApproval: true,
  autoApproveUnder: 1, // Auto-approve OT less than 1 hour
  enabled: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  createdBy: 'system'
};

// ✅ STORAGE FUNCTIONS
const loadOvertimeConfigs = (): OvertimeConfig[] => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    // Initialize with default company-wide config
    const defaultConfigs = [DEFAULT_COMPANY_CONFIG];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultConfigs));
    return defaultConfigs;
  }
  return JSON.parse(stored);
};

const saveOvertimeConfigs = (configs: OvertimeConfig[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
};

export const getOvertimeConfigForDepartment = (departmentId: string): OvertimeConfig => {
  const configs = loadOvertimeConfigs();
  
  // Try to find department-specific config
  const deptConfig = configs.find(c => c.departmentId === departmentId && c.enabled);
  if (deptConfig) return deptConfig;
  
  // Fallback to company-wide config
  const companyConfig = configs.find(c => c.departmentId === 'company-wide');
  return companyConfig || DEFAULT_COMPANY_CONFIG;
};

export const validateOvertimeHours = (
  hours: number,
  departmentId: string,
  period: 'daily' | 'weekly' | 'monthly'
): { valid: boolean; message: string; level: 'ok' | 'warning' | 'error' } => {
  const config = getOvertimeConfigForDepartment(departmentId);
  
  let limit = 0;
  let periodName = '';
  
  switch (period) {
    case 'daily':
      limit = config.maxDailyOTHours;
      periodName = 'day';
      break;
    case 'weekly':
      limit = config.maxWeeklyOTHours;
      periodName = 'week';
      break;
    case 'monthly':
      limit = config.maxMonthlyOTHours;
      periodName = 'month';
      break;
  }
  
  if (hours > limit) {
    return {
      valid: false,
      message: `⛔ EXCEEDS LIMIT! ${hours}h exceeds max ${limit}h per ${periodName}`,
      level: 'error'
    };
  }
  
  if (hours >= limit * 0.8) {
    return {
      valid: true,
      message: `⚠️ WARNING: ${hours}h approaching limit (${limit}h per ${periodName})`,
      level: 'warning'
    };
  }
  
  return {
    valid: true,
    message: `✅ OK: ${hours}h within limit (${limit}h per ${periodName})`,
    level: 'ok'
  };
};

export default function OvertimeConfigurationTab() {
  const [configs, setConfigs] = useState<OvertimeConfig[]>([]);
  const [editingConfig, setEditingConfig] = useState<OvertimeConfig | null>(null);
  const [showAddDepartment, setShowAddDepartment] = useState(false);
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const loadedConfigs = loadOvertimeConfigs();
    setConfigs(loadedConfigs);
    setUsers(getAllUsers());
  };

  const handleSave = (config: OvertimeConfig) => {
    const updatedConfigs = configs.map(c => 
      c.id === config.id ? { ...config, updatedAt: new Date().toISOString() } : c
    );
    
    if (!configs.find(c => c.id === config.id)) {
      updatedConfigs.push(config);
    }
    
    setConfigs(updatedConfigs);
    saveOvertimeConfigs(updatedConfigs);
    setEditingConfig(null);
    setShowAddDepartment(false);
  };

  const handleDelete = (configId: string) => {
    if (configId === 'company-wide') {
      alert('❌ Cannot delete company-wide default configuration!');
      return;
    }
    
    if (confirm('Are you sure you want to delete this configuration?')) {
      const updatedConfigs = configs.filter(c => c.id !== configId);
      setConfigs(updatedConfigs);
      saveOvertimeConfigs(updatedConfigs);
    }
  };

  const handleAddDepartment = () => {
    // Get unique departments from users
    const departments = Array.from(new Set(users.map(u => u.department).filter(Boolean)));
    
    // Find department without config
    const configuredDepts = configs.map(c => c.departmentId);
    const availableDepts = departments.filter(d => !configuredDepts.includes(d || ''));
    
    if (availableDepts.length === 0) {
      alert('ℹ️ All departments already have configurations!');
      return;
    }
    
    const newConfig: OvertimeConfig = {
      id: `dept-${Date.now()}`,
      departmentId: availableDepts[0] || '',
      departmentName: availableDepts[0] || '',
      ...DEFAULT_COMPANY_CONFIG,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'hr'
    };
    
    setEditingConfig(newConfig);
    setShowAddDepartment(true);
  };

  return (
    <div className="space-y-6">
      {/* ✅ APPROVAL WORKFLOW NOTICE */}
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
        <h3 className="text-blue-400 font-semibold mb-2 flex items-center gap-2">
          <CheckCircle className="w-5 h-5" />
          📋 Overtime Approval Workflow
        </h3>
        <div className="text-gray-300 text-sm space-y-1">
          <p>1️⃣ <strong>Employee</strong> files OT request</p>
          <p>2️⃣ <strong>Supervisor</strong> gives initial approval</p>
          <p>3️⃣ <strong>HR</strong> validates and gives final approval (via Pending Validation)</p>
          <p>4️⃣ <strong>Accounting</strong> processes payment automatically in payroll</p>
          <p className="text-xs text-gray-400 mt-2">
            ⚡ OT hours below the "Auto-approve Under" threshold are automatically approved and paid without requiring manual approval.
          </p>
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-purple-500/20 rounded-lg">
            <Clock3 className="w-6 h-6 text-purple-400" />
          </div>
          <div>
            <h2 className="text-xl text-white">Overtime Configuration</h2>
            <p className="text-gray-400 text-sm">Manage overtime limits, rates, and approval settings</p>
          </div>
        </div>
        <button
          onClick={handleAddDepartment}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Department Config
        </button>
      </div>

      {/* Configurations List */}
      <div className="space-y-4">
        {configs.map(config => (
          <div 
            key={config.id}
            className={`bg-gray-800/50 rounded-lg border ${
              config.departmentId === 'company-wide' 
                ? 'border-purple-500/50' 
                : 'border-gray-700'
            } overflow-hidden`}
          >
            {/* Header */}
            <div className="p-4 bg-gray-900/50 border-b border-gray-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Building2 className="w-5 h-5 text-purple-400" />
                <div>
                  <h3 className="text-white font-semibold">{config.departmentName}</h3>
                  <p className="text-gray-400 text-xs">
                    {config.departmentId === 'company-wide' ? 'Default for all departments' : 'Department-specific'}
                  </p>
                </div>
                {config.enabled ? (
                  <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded">
                    ✓ Active
                  </span>
                ) : (
                  <span className="px-2 py-1 bg-gray-500/20 text-gray-400 text-xs rounded">
                    Disabled
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditingConfig(config)}
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors"
                >
                  Edit
                </button>
                {config.departmentId !== 'company-wide' && (
                  <button
                    onClick={() => handleDelete(config.id)}
                    className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm rounded transition-colors"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>

            {/* Configuration Details */}
            <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* Limits */}
              <div>
                <p className="text-gray-400 text-xs mb-2">Daily Limit</p>
                <p className="text-white font-semibold">{config.maxDailyOTHours}h</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs mb-2">Weekly Limit</p>
                <p className="text-white font-semibold">{config.maxWeeklyOTHours}h</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs mb-2">Monthly Limit</p>
                <p className="text-white font-semibold">{config.maxMonthlyOTHours}h</p>
              </div>
              
              {/* Rates */}
              <div>
                <p className="text-gray-400 text-xs mb-2">Regular OT</p>
                <p className="text-white font-semibold">{config.regularOTRate}x</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs mb-2">Rest Day OT</p>
                <p className="text-white font-semibold">{config.restDayOTRate}x</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs mb-2">Holiday OT</p>
                <p className="text-white font-semibold">{config.holidayOTRate}x</p>
              </div>
              
              {/* Approval */}
              <div>
                <p className="text-gray-400 text-xs mb-2">Approval</p>
                <p className="text-white font-semibold">
                  {config.requireApproval ? 'Required' : 'Auto'}
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-xs mb-2">Auto-approve Under</p>
                <p className="text-white font-semibold">{config.autoApproveUnder}h</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Modal */}
      {editingConfig && (
        <EditConfigModal
          config={editingConfig}
          onSave={handleSave}
          onCancel={() => {
            setEditingConfig(null);
            setShowAddDepartment(false);
          }}
          allDepartments={Array.from(new Set(users.map(u => u.department).filter(Boolean)))}
        />
      )}
    </div>
  );
}

// ✅ EDIT MODAL COMPONENT
interface EditConfigModalProps {
  config: OvertimeConfig;
  onSave: (config: OvertimeConfig) => void;
  onCancel: () => void;
  allDepartments: string[];
}

function EditConfigModal({ config, onSave, onCancel, allDepartments }: EditConfigModalProps) {
  const [formData, setFormData] = useState<OvertimeConfig>(config);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (formData.maxDailyOTHours <= 0 || formData.maxWeeklyOTHours <= 0 || formData.maxMonthlyOTHours <= 0) {
      alert('❌ All limits must be greater than 0!');
      return;
    }
    
    if (formData.regularOTRate <= 0 || formData.restDayOTRate <= 0 || formData.holidayOTRate <= 0) {
      alert('❌ All rates must be greater than 0!');
      return;
    }
    
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="p-6 border-b border-gray-700">
            <h2 className="text-xl text-white font-semibold flex items-center gap-2">
              <Settings className="w-5 h-5 text-purple-400" />
              {config.id === 'company-wide' ? 'Edit Company-Wide Configuration' : 'Edit Department Configuration'}
            </h2>
          </div>

          {/* Form */}
          <div className="p-6 space-y-6">
            {/* Department Selection (only for non-company-wide) */}
            {config.departmentId !== 'company-wide' && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Department
                </label>
                <select
                  value={formData.departmentId}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    departmentId: e.target.value,
                    departmentName: e.target.value 
                  })}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                  required
                >
                  {allDepartments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
            )}

            {/* OT Limits */}
            <div>
              <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400" />
                Overtime Limits
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Daily Max (hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={formData.maxDailyOTHours}
                    onChange={(e) => setFormData({ ...formData, maxDailyOTHours: parseFloat(e.target.value) })}
                    autoComplete="off"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Weekly Max (hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={formData.maxWeeklyOTHours}
                    onChange={(e) => setFormData({ ...formData, maxWeeklyOTHours: parseFloat(e.target.value) })}
                    autoComplete="off"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Monthly Max (hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={formData.maxMonthlyOTHours}
                    onChange={(e) => setFormData({ ...formData, maxMonthlyOTHours: parseFloat(e.target.value) })}
                    autoComplete="off"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    required
                  />
                </div>
              </div>
            </div>

            {/* OT Rate Multipliers */}
            <div>
              <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-400" />
                Rate Multipliers
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Regular OT (e.g., 1.25x)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={formData.regularOTRate}
                    onChange={(e) => setFormData({ ...formData, regularOTRate: parseFloat(e.target.value) })}
                    autoComplete="off"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Rest Day OT (e.g., 1.5x)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={formData.restDayOTRate}
                    onChange={(e) => setFormData({ ...formData, restDayOTRate: parseFloat(e.target.value) })}
                    autoComplete="off"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Holiday OT (e.g., 2.0x)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={formData.holidayOTRate}
                    onChange={(e) => setFormData({ ...formData, holidayOTRate: parseFloat(e.target.value) })}
                    autoComplete="off"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Rest Day + Holiday OT (e.g., 2.5x)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={formData.restDayHolidayOTRate}
                    onChange={(e) => setFormData({ ...formData, restDayHolidayOTRate: parseFloat(e.target.value) })}
                    autoComplete="off"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Approval Settings */}
            <div>
              <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-blue-400" />
                Approval Settings (Hybrid System)
              </h3>
              <div className="space-y-4">
                <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <p className="text-blue-400 text-sm mb-1">📋 Approval Workflow</p>
                  <p className="text-gray-300 text-xs">
                    Employee → Supervisor Approval → HR Final Validation
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="requireApproval"
                    checked={formData.requireApproval}
                    onChange={(e) => setFormData({ ...formData, requireApproval: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <label htmlFor="requireApproval" className="text-gray-300">
                    Require supervisor + HR approval for OT requests
                  </label>
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">
                    Auto-approve OT under (hours)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={formData.autoApproveUnder}
                    onChange={(e) => setFormData({ ...formData, autoApproveUnder: parseFloat(e.target.value) })}
                    autoComplete="off"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                  />
                  <p className="text-gray-400 text-xs mt-1">
                    OT hours below this value will be auto-approved and paid. OT hours equal or above will require approval.
                  </p>
                </div>
              </div>
            </div>

            {/* Enable/Disable */}
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="enabled"
                checked={formData.enabled}
                onChange={(e) => setFormData({ ...formData, enabled: e.target.checked })}
                className="w-4 h-4"
              />
              <label htmlFor="enabled" className="text-gray-300">
                Enable this configuration
              </label>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-gray-700 flex justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              Save Configuration
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}