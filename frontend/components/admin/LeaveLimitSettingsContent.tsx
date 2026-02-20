import { useState, useEffect } from 'react';
import { Save, AlertCircle, Users, Calendar, Clock } from 'lucide-react';
import { toast } from 'sonner';
import {
  getLeaveLimitConfig,
  saveLeaveLimitConfig,
  type LeaveLimitConfig
} from '../../utils/leaveLimitConfig';
import { getAllUsers } from '../../utils/userStorage';
import { getAllDepartments } from '../../utils/organizationStorage';

type TabType = 'global' | 'departments' | 'shifts';

export function LeaveLimitSettingsContent() {
  const [activeTab, setActiveTab] = useState<TabType>('global');
  const [config, setConfig] = useState<LeaveLimitConfig>(getLeaveLimitConfig());
  const [hasChanges, setHasChanges] = useState(false);

  const handleSaveSettings = () => {
    console.log('💾 Saving Leave Limit Settings...', config);
    const success = saveLeaveLimitConfig(config);
    console.log('💾 Save result:', success);
    
    if (success) {
      toast.success('✅ Leave Limit Settings Saved Successfully!', {
        description: 'All changes have been applied and are now active. The save button has been disabled.'
      });
      setHasChanges(false); // ✅ DISABLE SAVE BUTTON AFTER SUCCESSFUL SAVE
      console.log('✅ Success toast shown, hasChanges set to false');
    } else {
      toast.error('❌ Failed to Save Settings', {
        description: 'An error occurred while saving. Please try again.'
      });
      console.log('❌ Error toast shown');
    }
  };

  const handleInputChange = () => {
    setHasChanges(true);
  };

  // Calculate department limits preview
  const getDepartmentPreview = () => {
    const employees = getAllUsers();
    const departments = getAllDepartments();

    return departments.map(dept => {
      const deptEmployees = employees.filter(emp => emp.department === dept.name);
      const totalCount = deptEmployees.length;
      const dayShiftCount = deptEmployees.filter(emp => emp.shift === 'Day Shift').length;
      const nightShiftCount = deptEmployees.filter(emp => emp.shift === 'Night Shift').length;

      const percentage = config.departmentLimits[dept.name]?.percentage ?? config.globalPercentage;
      // ✅ NEW RULE: Minimum daily limit is 2 for departments with < 20 employees
      const calculatedLimit = Math.floor(totalCount * (percentage / 100));
      const dailyLimit = totalCount < 20 ? Math.max(2, calculatedLimit) : calculatedLimit;
      const dayShiftMax = config.perShiftEnabled 
        ? Math.floor(dailyLimit * (config.dayShiftPercentage / 100))
        : dailyLimit;
      const nightShiftMax = config.perShiftEnabled
        ? Math.floor(dailyLimit * (config.nightShiftPercentage / 100))
        : dailyLimit;

      return {
        name: dept.name,
        totalEmployees: totalCount,
        dailyLimit,
        dayShiftMax,
        nightShiftMax,
        percentage
      };
    });
  };

  const departmentPreviews = getDepartmentPreview();

  const tabs = [
    { id: 'global' as TabType, label: 'Global Settings' },
    { id: 'departments' as TabType, label: 'Department Limits' },
    { id: 'shifts' as TabType, label: 'Shift & Staffing' }
  ];

  return (
    <div className="space-y-6">
      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSaveSettings}
          disabled={!hasChanges}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="w-5 h-5" />
          Save Leave Limit Settings
        </button>
      </div>

      {/* Sub-Tab Navigation */}
      <div className="flex gap-2 border-b border-gray-700">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 font-medium transition-all duration-200 border-b-2 ${
              activeTab === tab.id
                ? 'text-orange-400 border-orange-400'
                : 'text-gray-400 border-transparent hover:text-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'global' && (
          <div className="space-y-4">
            {/* Enable/Disable */}
            <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
              <div>
                <h4 className="text-white mb-1">Enable Daily Leave Limits</h4>
                <p className="text-gray-400 text-sm">Prevent too many employees from being on leave at the same time</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.enabled}
                  onChange={(e) => {
                    setConfig(prev => ({ ...prev, enabled: e.target.checked }));
                    handleInputChange();
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
              </label>
            </div>

            {/* Global Percentage */}
            <div className="p-4 bg-gray-800/50 rounded-lg">
              <label className="block text-sm text-gray-400 mb-3">Global Percentage Limit</label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="5"
                  max="30"
                  step="1"
                  value={config.globalPercentage}
                  onChange={(e) => {
                    setConfig(prev => ({ ...prev, globalPercentage: parseInt(e.target.value) }));
                    handleInputChange();
                  }}
                  className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  disabled={!config.enabled}
                />
                <span className="text-white font-bold text-2xl min-w-[60px]">{config.globalPercentage}%</span>
              </div>
              <p className="text-gray-400 text-xs mt-2">
                Maximum percentage of employees per department allowed on leave per day
              </p>
            </div>

            {/* First Come First Serve */}
            <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
              <div>
                <h4 className="text-white mb-1">First Come First Serve (FCFS)</h4>
                <p className="text-gray-400 text-sm">
                  When limit is reached, only approved requests count. Pending requests can still be submitted.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.fcfsEnabled}
                  onChange={(e) => {
                    setConfig(prev => ({ ...prev, fcfsEnabled: e.target.checked }));
                    handleInputChange();
                  }}
                  className="sr-only peer"
                  disabled={!config.enabled}
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500 peer-disabled:opacity-50"></div>
              </label>
            </div>

            {/* HR Override */}
            <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
              <div>
                <h4 className="text-white mb-1">Allow HR Override</h4>
                <p className="text-gray-400 text-sm">HR can approve requests even when limit is reached</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.allowHROverride}
                  onChange={(e) => {
                    setConfig(prev => ({ ...prev, allowHROverride: e.target.checked }));
                    handleInputChange();
                  }}
                  className="sr-only peer"
                  disabled={!config.enabled}
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500 peer-disabled:opacity-50"></div>
              </label>
            </div>

            {/* Info Banner */}
            <div className="p-3 bg-orange-500/10 rounded-lg border border-orange-500/30">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-orange-400 text-sm">
                    <strong>How it works:</strong> When enabled, the system will limit the number of employees who can be on leave per day based on the percentage you set. 
                    {config.fcfsEnabled 
                      ? ' With FCFS enabled, Vacation Leave requests are auto-denied when daily limit is reached (First Come First Serve). Pending requests count towards the limit immediately upon submission.'
                      : ' With FCFS disabled, only approved Vacation Leave requests count towards the limit - pending requests can still be submitted and HR will manually approve/deny.'}
                    {config.allowHROverride && ' HR can override these limits when necessary.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'departments' && (
          <div className="space-y-4">
            <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/30">
              <p className="text-blue-400 text-sm">
                ℹ️ Preview of daily leave limits per department based on current employee count and configured percentages.
              </p>
            </div>

            <div className="bg-gray-800/50 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left p-4 text-gray-400 font-medium">Department</th>
                    <th className="text-center p-4 text-gray-400 font-medium">Total Employees</th>
                    <th className="text-center p-4 text-gray-400 font-medium">Percentage</th>
                    <th className="text-center p-4 text-gray-400 font-medium">Daily Limit</th>
                    <th className="text-center p-4 text-gray-400 font-medium">Day Shift Max</th>
                    <th className="text-center p-4 text-gray-400 font-medium">Night Shift Max</th>
                  </tr>
                </thead>
                <tbody>
                  {departmentPreviews.map((dept, index) => (
                    <tr key={dept.name} className={index % 2 === 0 ? 'bg-gray-900/30' : ''}>
                      <td className="p-4 text-white">{dept.name}</td>
                      <td className="p-4 text-center text-white">
                        <div className="flex items-center justify-center gap-2">
                          <Users className="w-4 h-4 text-gray-400" />
                          {dept.totalEmployees}
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        <span className="text-orange-400 font-medium">{dept.percentage}%</span>
                      </td>
                      <td className="p-4 text-center">
                        <span className="text-green-400 font-bold">{dept.dailyLimit}</span>
                      </td>
                      <td className="p-4 text-center text-gray-300">{dept.dayShiftMax}</td>
                      <td className="p-4 text-center text-gray-300">{dept.nightShiftMax}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-gray-800/50 rounded-lg">
              <p className="text-gray-400 text-sm">
                <strong>Note:</strong> Daily limits are calculated as: <code className="text-orange-400">Total Employees × Percentage ÷ 100</code> (rounded down). 
                <strong className="text-orange-400"> Departments with less than 20 employees have a minimum daily limit of 2.</strong>
                {config.perShiftEnabled && ' Per-shift limits are shown when shift-based limits are enabled.'}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'shifts' && (
          <div className="space-y-4">
            {/* Enable Per-Shift Limits */}
            <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
              <div>
                <h4 className="text-white mb-1">Enable Per-Shift Limits</h4>
                <p className="text-gray-400 text-sm">Apply separate limits for Day Shift and Night Shift employees</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.perShiftEnabled}
                  onChange={(e) => {
                    setConfig(prev => ({ ...prev, perShiftEnabled: e.target.checked }));
                    handleInputChange();
                  }}
                  className="sr-only peer"
                  disabled={!config.enabled}
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500 peer-disabled:opacity-50"></div>
              </label>
            </div>

            {/* Day Shift Percentage */}
            <div className="p-4 bg-gray-800/50 rounded-lg">
              <label className="block text-sm text-gray-400 mb-3">Day Shift Percentage</label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={config.dayShiftPercentage}
                  onChange={(e) => {
                    setConfig(prev => ({
                      ...prev,
                      dayShiftPercentage: parseInt(e.target.value)
                    }));
                    handleInputChange();
                  }}
                  className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  disabled={!config.enabled || !config.perShiftEnabled}
                />
                <span className="text-white font-bold text-2xl min-w-[60px]">{config.dayShiftPercentage}%</span>
              </div>
              <p className="text-gray-400 text-xs mt-2">
                Maximum percentage of Day Shift employees allowed on leave
              </p>
            </div>

            {/* Night Shift Percentage */}
            <div className="p-4 bg-gray-800/50 rounded-lg">
              <label className="block text-sm text-gray-400 mb-3">Night Shift Percentage</label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={config.nightShiftPercentage}
                  onChange={(e) => {
                    setConfig(prev => ({
                      ...prev,
                      nightShiftPercentage: parseInt(e.target.value)
                    }));
                    handleInputChange();
                  }}
                  className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  disabled={!config.enabled || !config.perShiftEnabled}
                />
                <span className="text-white font-bold text-2xl min-w-[60px]">{config.nightShiftPercentage}%</span>
              </div>
              <p className="text-gray-400 text-xs mt-2">
                Maximum percentage of Night Shift employees allowed on leave
              </p>
            </div>

            {/* Minimum Staffing Warning */}
            <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
              <div>
                <h4 className="text-white mb-1">Minimum Staffing Warning</h4>
                <p className="text-gray-400 text-sm">Show warning when staffing falls below threshold</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.enableStaffingWarning}
                  onChange={(e) => {
                    setConfig(prev => ({ ...prev, enableStaffingWarning: e.target.checked }));
                    handleInputChange();
                  }}
                  className="sr-only peer"
                  disabled={!config.enabled}
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500 peer-disabled:opacity-50"></div>
              </label>
            </div>

            {/* Minimum Staffing Threshold */}
            <div className="p-4 bg-gray-800/50 rounded-lg">
              <label className="block text-sm text-gray-400 mb-3">Minimum Staffing Threshold (%)</label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="50"
                  max="100"
                  step="5"
                  value={config.minimumStaffingThreshold}
                  onChange={(e) => {
                    setConfig(prev => ({ ...prev, minimumStaffingThreshold: parseInt(e.target.value) }));
                    handleInputChange();
                  }}
                  className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-red-500"
                  disabled={!config.enabled || !config.enableStaffingWarning}
                />
                <span className="text-white font-bold text-2xl min-w-[60px]">{config.minimumStaffingThreshold}%</span>
              </div>
              <p className="text-gray-400 text-xs mt-2">
                Warn when available staff falls below this percentage
              </p>
            </div>

            {/* Info Banner */}
            <div className="p-3 bg-orange-500/10 rounded-lg border border-orange-500/30">
              <div className="flex items-start gap-2">
                <Clock className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-orange-400 text-sm">
                    <strong>Shift-Based Limits:</strong> When enabled, the system will calculate separate limits for Day Shift and Night Shift employees. 
                    This ensures balanced coverage across all shifts.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
