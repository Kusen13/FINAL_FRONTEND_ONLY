import { useState, useEffect } from 'react';
import { 
  Save, 
  Wifi, 
  Database, 
  Clock,
  Shield,
  DollarSign,
  Trash2,
  HardDrive,
  AlertCircle,
  RefreshCw,
  Download,
  Calendar,
  Settings as SettingsIcon
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getSystemSettings,
  saveSystemSettings,
  calculateStorageSize,
  clearSystemCache,
  initializeSystemSettings,
  type SystemSettings as Settings
} from '../../utils/systemSettingsStorage';

// ── ADD these imports at the top ──────────────────────────────────────────────
import {
  getDeviceInfo,
  saveDeviceInfo,
  getAllFingerprints,
  isSerialSupported,
  sendSerialCommand,
  parseStatusResponse,
  type BiometricDeviceInfo,
} from '../../utils/biometricsStorage'; // adjust path as needed

import { migrateOvertimeSettings, syncOvertimeRatesWithSystemSettings } from '../../utils/migrateOvertimeSettings';
import { LeaveLimitSettingsContent } from './LeaveLimitSettingsContent';

type TabType = 'general' | 'leave-limits' | 'payroll-attendance';

function SystemSettingsPage() {

  const [activeTab, setActiveTab] = useState<TabType>('general');
const [hasChanges, setHasChanges] = useState(false);
const [settings, setSettings] = useState<Settings>(getSystemSettings());
const [storageSize, setStorageSize] = useState(0);

// ✅ NEW: Biometric state from localStorage
const [deviceInfo, setDeviceInfo] = useState<BiometricDeviceInfo>(getDeviceInfo());
const [enrolledCount, setEnrolledCount] = useState(getAllFingerprints().length);
const [isTesting, setIsTesting] = useState(false);


// ── REPLACE useEffect ─────────────────────────────────────────────────────────

useEffect(() => {
  initializeSystemSettings();
  migrateOvertimeSettings();
  setSettings(getSystemSettings());
  setStorageSize(calculateStorageSize());

  // ✅ Load biometric state from localStorage
  setDeviceInfo(getDeviceInfo());
  setEnrolledCount(getAllFingerprints().length);
}, []);

  const handleInputChange = () => {
    setHasChanges(true);
  };

  const handleSaveSettings = () => {
    const success = saveSystemSettings(settings);
    if (success) {
      // ✅ Sync overtime rates with new System Settings values
      syncOvertimeRatesWithSystemSettings();
      
      toast.success('System Settings Saved!', {
        description: 'All configuration changes have been applied successfully. Overtime rates synced across the system.'
      });
      setHasChanges(false);
    } else {
      toast.error('Failed to save settings', {
        description: 'Please try again.'
      });
    }
  };

// ── REPLACE handleTestBiometric ───────────────────────────────────────────────

const handleTestBiometric = async () => {
  if (!isSerialSupported()) {
    toast.error('Web Serial Not Supported', {
      description: 'Use Chrome or Edge browser for biometric connection.'
    });
    return;
  }

  setIsTesting(true);
  try {
    const { raw } = await sendSerialCommand(deviceInfo.baudRate, 'PING\n', 8000);
    const parsed = parseStatusResponse(raw);

    if (parsed.ok) {
      const updated: Partial<BiometricDeviceInfo> = {
        status: 'connected',
        lastTested: new Date().toISOString(),
        firmwareVersion: parsed.firmware,
        enrolledCount: parsed.enrolled,
      };
      saveDeviceInfo(updated);
      setDeviceInfo(getDeviceInfo());
      setEnrolledCount(getAllFingerprints().length);

      toast.success('Biometric Connection Successful!', {
        description: `Firmware: ${parsed.firmware} | Enrolled: ${parsed.enrolled} templates`
      });
    } else {
      saveDeviceInfo({ status: 'error', lastTested: new Date().toISOString() });
      setDeviceInfo(getDeviceInfo());
      toast.error('Device responded with error', { description: raw });
    }
  } catch (err: any) {
    saveDeviceInfo({ status: 'error', lastTested: new Date().toISOString() });
    setDeviceInfo(getDeviceInfo());
    toast.error('Connection Failed', { description: err?.message ?? 'Unknown error' });
  } finally {
    setIsTesting(false);
  }
};

  const handleBackupNow = () => {
    const timestamp = new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    
    setSettings(prev => ({
      ...prev,
      backup: { ...prev.backup, lastBackup: new Date().toISOString() }
    }));
    
    toast.success('Database Backup Complete!', {
      description: `FastServices_Backup_${new Date().getTime()}.db (${storageSize.toFixed(2)} MB) saved to /backups/`
    });
    
    handleInputChange();
  };

  const handleClearCache = () => {
    const success = clearSystemCache();
    if (success) {
      setStorageSize(calculateStorageSize());
      toast.success('Cache Cleared Successfully!', {
        description: 'System cache has been cleared. Performance may be improved.'
      });
    } else {
      toast.error('Failed to clear cache', {
        description: 'Please try again.'
      });
    }
  };

  const tabs = [
    { id: 'general' as TabType, label: 'General Settings', icon: <SettingsIcon className="w-5 h-5" /> },
    { id: 'leave-limits' as TabType, label: 'Leave Limit Settings', icon: <Calendar className="w-5 h-5" /> },
    { id: 'payroll-attendance' as TabType, label: 'Payroll & Attendance', icon: <DollarSign className="w-5 h-5" /> }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white mb-2">System Settings</h2>
          <p className="text-gray-400">Configure system-wide preferences and integrations</p>
        </div>
        {activeTab !== 'leave-limits' && (
          <button
            onClick={handleSaveSettings}
            disabled={!hasChanges}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-5 h-5" />
            Save Settings
          </button>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="dashboard-card">
        <div className="flex gap-2 border-b border-gray-700">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-3 font-medium transition-all duration-200 border-b-2 ${
                activeTab === tab.id
                  ? 'text-blue-400 border-blue-400'
                  : 'text-gray-400 border-transparent hover:text-gray-300'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="mt-6">
          {activeTab === 'general' && (
            <div className="space-y-6">
              {/* Biometric Device Settings */}
// ── REPLACE the entire "Biometric Device Settings" JSX section ────────────────

<div>
  <div className="flex items-center gap-3 mb-4">
    <Wifi className="w-6 h-6 text-blue-400" />
    <h3 className="text-white">Biometric Device Integration</h3>
  </div>

  <div className="space-y-4">
    {/* Status card */}
    <div className="p-4 bg-gray-800/50 rounded-lg">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h4 className="text-white mb-1">Device Status</h4>
          <p className="text-gray-400 text-sm">
            Arduino + Adafruit Fingerprint Sensor (AS608/R307)
          </p>
          {deviceInfo.firmwareVersion && (
            <p className="text-gray-500 text-xs mt-1">Firmware: {deviceInfo.firmwareVersion}</p>
          )}
        </div>
        <span className={`px-3 py-1 rounded-full text-sm border ${
          deviceInfo.status === 'connected'
            ? 'bg-green-500/10 text-green-400 border-green-500/30'
            : deviceInfo.status === 'error'
            ? 'bg-red-500/10 text-red-400 border-red-500/30'
            : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
        }`}>
          {deviceInfo.status === 'connected' ? 'Connected'
            : deviceInfo.status === 'error' ? 'Error'
            : 'Unknown'}
        </span>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3 mt-3">
        <div className="p-2 bg-gray-900/50 rounded text-center">
          <p className="text-gray-400 text-xs">Enrolled</p>
          <p className="text-white font-bold">{enrolledCount}</p>
        </div>
        <div className="p-2 bg-gray-900/50 rounded text-center">
          <p className="text-gray-400 text-xs">Baud Rate</p>
          <p className="text-white font-bold">{deviceInfo.baudRate}</p>
        </div>
        <div className="p-2 bg-gray-900/50 rounded text-center">
          <p className="text-gray-400 text-xs">Last Tested</p>
          <p className="text-white text-xs">
            {deviceInfo.lastTested
              ? new Date(deviceInfo.lastTested).toLocaleTimeString()
              : '—'}
          </p>
        </div>
      </div>
    </div>

    {/* Baud Rate */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-sm text-gray-400 mb-2">Baud Rate</label>
        <select
          value={deviceInfo.baudRate}
          onChange={(e) => {
            const updated = { baudRate: parseInt(e.target.value) };
            saveDeviceInfo(updated);
            setDeviceInfo(getDeviceInfo());
            handleInputChange();
          }}
          className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
        >
          <option value={9600}>9600</option>
          <option value={57600}>57600</option>
          <option value={115200}>115200</option>
        </select>
        <p className="text-gray-400 text-xs mt-1">AS608/R307 default: 57600</p>
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-2">Port Name (info only)</label>
        <input
          type="text"
          value={deviceInfo.portName}
          onChange={(e) => {
            saveDeviceInfo({ portName: e.target.value });
            setDeviceInfo(getDeviceInfo());
            handleInputChange();
          }}
          placeholder="e.g. COM3 or /dev/ttyUSB0"
          className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
        />
        <p className="text-gray-400 text-xs mt-1">Web Serial picks the port via browser dialog</p>
      </div>
    </div>

    <button
      onClick={handleTestBiometric}
      disabled={isTesting}
      className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isTesting
        ? <RefreshCw className="w-5 h-5 animate-spin" />
        : <Wifi className="w-5 h-5" />}
      {isTesting ? 'Connecting...' : 'Test Connection (PING)'}
    </button>

    {!isSerialSupported() && (
      <div className="p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
        <p className="text-yellow-400 text-sm">
          ⚠️ Web Serial API not detected. Use <strong>Chrome</strong> or <strong>Edge</strong> for biometric features.
        </p>
      </div>
    )}

    <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/30">
      <p className="text-blue-400 text-sm">
        ℹ️ Connect your Arduino via USB, then click <strong>Test Connection</strong>. The browser will prompt you to select the COM port.
        Biometric enrollment data is stored locally in your browser.
      </p>
    </div>
  </div>
</div>

              {/* Database Backup & Maintenance */}
              <div className="pt-6 border-t border-gray-700">
                <div className="flex items-center gap-3 mb-4">
                  <Database className="w-6 h-6 text-purple-400" />
                  <h3 className="text-white">Database Backup & Maintenance</h3>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-gray-800/50 rounded-lg">
                      <p className="text-gray-400 text-sm mb-1">Last Backup</p>
                      <p className="text-white">
                        {new Date(settings.backup.lastBackup).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>

                    <div className="p-4 bg-gray-800/50 rounded-lg">
                      <p className="text-gray-400 text-sm mb-1">Database Size</p>
                      <p className="text-white">{storageSize.toFixed(2)} MB</p>
                    </div>

                    <div className="p-4 bg-gray-800/50 rounded-lg">
                      <p className="text-gray-400 text-sm mb-1">Backup Frequency</p>
                      <select
                        value={settings.backup.frequency}
                        onChange={(e) => {
                          setSettings(prev => ({
                            ...prev,
                            backup: { ...prev.backup, frequency: e.target.value as 'daily' | 'weekly' | 'monthly' }
                          }));
                          handleInputChange();
                        }}
                        className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-2 py-1 text-white text-sm focus:border-purple-500 focus:outline-none"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                    <div>
                      <h4 className="text-white mb-1">Automatic Backup</h4>
                      <p className="text-gray-400 text-sm">Automatically backup database based on schedule</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.backup.autoBackup}
                        onChange={(e) => {
                          setSettings(prev => ({
                            ...prev,
                            backup: { ...prev.backup, autoBackup: e.target.checked }
                          }));
                          handleInputChange();
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-500"></div>
                    </label>
                  </div>

                  <button
                    onClick={handleBackupNow}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 rounded-lg transition-colors border border-purple-500/30"
                  >
                    <Download className="w-5 h-5" />
                    Backup Now
                  </button>
                </div>
              </div>

              {/* Session & Security */}
              <div className="pt-6 border-t border-gray-700">
                <div className="flex items-center gap-3 mb-4">
                  <Shield className="w-6 h-6 text-red-400" />
                  <h3 className="text-white">Session & Security</h3>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <label className="block text-sm text-gray-400 mb-2">Auto-Logout Timer (minutes)</label>
                    <input
                      type="number"
                      min="5"
                      max="120"
                      value={settings.security.autoLogoutMinutes}
                      onChange={(e) => {
                        setSettings(prev => ({
                          ...prev,
                          security: { ...prev.security, autoLogoutMinutes: parseInt(e.target.value) }
                        }));
                        handleInputChange();
                      }}
                      className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-red-500 focus:outline-none"
                    />
                    <p className="text-gray-400 text-xs mt-1">Automatically log out users after inactivity</p>
                  </div>

                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <label className="block text-sm text-gray-400 mb-2">Audit Log Retention (days)</label>
                    <select
                      value={settings.security.auditLogRetentionDays}
                      onChange={(e) => {
                        setSettings(prev => ({
                          ...prev,
                          security: { ...prev.security, auditLogRetentionDays: parseInt(e.target.value) }
                        }));
                        handleInputChange();
                      }}
                      className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-red-500 focus:outline-none"
                    >
                      <option value="30">30 days</option>
                      <option value="60">60 days</option>
                      <option value="90">90 days</option>
                      <option value="180">180 days</option>
                      <option value="365">1 year</option>
                    </select>
                    <p className="text-gray-400 text-xs mt-1">How long to keep audit logs</p>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                    <div>
                      <h4 className="text-white mb-1">Allow Concurrent Login</h4>
                      <p className="text-gray-400 text-sm">Allow same user to login from multiple devices</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.security.allowConcurrentLogin}
                        onChange={(e) => {
                          setSettings(prev => ({
                            ...prev,
                            security: { ...prev.security, allowConcurrentLogin: e.target.checked }
                          }));
                          handleInputChange();
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-500"></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* System Maintenance */}
              <div className="pt-6 border-t border-gray-700">
                <div className="flex items-center gap-3 mb-4">
                  <HardDrive className="w-6 h-6 text-cyan-400" />
                  <h3 className="text-white">System Maintenance</h3>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-gray-800/50 rounded-lg">
                      <p className="text-gray-400 text-sm mb-1">Storage Used</p>
                      <p className="text-white text-2xl font-bold">{storageSize.toFixed(2)} MB</p>
                      <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
                        <div 
                          className="bg-cyan-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min((storageSize / 10) * 100, 100)}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="p-4 bg-gray-800/50 rounded-lg">
                      <p className="text-gray-400 text-sm mb-1">Last Cache Cleared</p>
                      <p className="text-white">
                        {new Date(settings.maintenance.lastCacheCleared).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </p>
                    </div>

                    <div className="p-4 bg-gray-800/50 rounded-lg">
                      <p className="text-gray-400 text-sm mb-1">Last Archive</p>
                      <p className="text-white">
                        {new Date(settings.maintenance.lastArchive).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleClearCache}
                    className="flex items-center gap-2 px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 rounded-lg transition-colors border border-cyan-500/30"
                  >
                    <Trash2 className="w-5 h-5" />
                    Clear System Cache
                  </button>

                  <div className="p-3 bg-cyan-500/10 rounded-lg border border-cyan-500/30">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-cyan-400 text-sm">
                          <strong>Cache Clearing:</strong> Removes temporary files and cached data to improve performance. User data, payroll records, and attendance logs will NOT be affected.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'leave-limits' && (
            <LeaveLimitSettingsContent />
          )}

          {activeTab === 'payroll-attendance' && (
            <div className="space-y-6">
              {/* Payroll Computation Rules */}
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <DollarSign className="w-6 h-6 text-green-400" />
                  <h3 className="text-white">Payroll Computation Rules</h3>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <label className="block text-sm text-gray-400 mb-2">Night Shift Differential (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={settings.payroll.nightShiftDifferential ?? 10}
                      onChange={(e) => {
                        setSettings(prev => ({
                          ...prev,
                          payroll: { ...prev.payroll, nightShiftDifferential: parseFloat(e.target.value) || 10 }
                        }));
                        handleInputChange();
                      }}
                      className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                    />
                    <p className="text-gray-400 text-xs mt-1">Default: 10% (as per Philippine Labor Code)</p>
                  </div>

                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <h4 className="text-white mb-3">Overtime Multipliers</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-gray-400 mb-2">Regular OT</label>
                        <input
                          type="number"
                          min="1"
                          max="5"
                          step="0.01"
                          value={settings.payroll.overtimeMultipliers.regular ?? 1.25}
                          onChange={(e) => {
                            setSettings(prev => ({
                              ...prev,
                              payroll: {
                                ...prev.payroll,
                                overtimeMultipliers: { ...prev.payroll.overtimeMultipliers, regular: parseFloat(e.target.value) || 1.25 }
                              }
                            }));
                            handleInputChange();
                          }}
                          className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                        />
                        <p className="text-gray-400 text-xs mt-1">Default: 1.25x</p>
                      </div>

                      <div>
                        <label className="block text-sm text-gray-400 mb-2">Rest Day OT</label>
                        <input
                          type="number"
                          min="1"
                          max="5"
                          step="0.01"
                          value={settings.payroll.overtimeMultipliers.restDay ?? 1.3}
                          onChange={(e) => {
                            setSettings(prev => ({
                              ...prev,
                              payroll: {
                                ...prev.payroll,
                                overtimeMultipliers: { ...prev.payroll.overtimeMultipliers, restDay: parseFloat(e.target.value) || 1.3 }
                              }
                            }));
                            handleInputChange();
                          }}
                          className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                        />
                        <p className="text-gray-400 text-xs mt-1">Default: 1.3x</p>
                      </div>

                      <div>
                        <label className="block text-sm text-gray-400 mb-2">Regular Holiday</label>
                        <input
                          type="number"
                          min="1"
                          max="5"
                          step="0.01"
                          value={settings.payroll.overtimeMultipliers.regularHoliday ?? 2.0}
                          onChange={(e) => {
                            setSettings(prev => ({
                              ...prev,
                              payroll: {
                                ...prev.payroll,
                                overtimeMultipliers: { ...prev.payroll.overtimeMultipliers, regularHoliday: parseFloat(e.target.value) || 2.0 }
                              }
                            }));
                            handleInputChange();
                          }}
                          className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                        />
                        <p className="text-gray-400 text-xs mt-1">Default: 2.0x</p>
                      </div>

                      <div>
                        <label className="block text-sm text-gray-400 mb-2">Special Holiday</label>
                        <input
                          type="number"
                          min="1"
                          max="5"
                          step="0.01"
                          value={settings.payroll.overtimeMultipliers.specialHoliday ?? 1.3}
                          onChange={(e) => {
                            setSettings(prev => ({
                              ...prev,
                              payroll: {
                                ...prev.payroll,
                                overtimeMultipliers: { ...prev.payroll.overtimeMultipliers, specialHoliday: parseFloat(e.target.value) || 1.3 }
                              }
                            }));
                            handleInputChange();
                          }}
                          className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                        />
                        <p className="text-gray-400 text-xs mt-1">Default: 1.3x</p>
                      </div>

                      <div>
                        <label className="block text-sm text-gray-400 mb-2">Night Shift</label>
                        <input
                          type="number"
                          min="0.05"
                          max="1"
                          step="0.01"
                          value={settings.payroll.overtimeMultipliers.nightShift ?? 0.10}
                          onChange={(e) => {
                            setSettings(prev => ({
                              ...prev,
                              payroll: {
                                ...prev.payroll,
                                overtimeMultipliers: { ...prev.payroll.overtimeMultipliers, nightShift: parseFloat(e.target.value) || 0.10 }
                              }
                            }));
                            handleInputChange();
                          }}
                          className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-green-500 focus:outline-none"
                        />
                        <p className="text-gray-400 text-xs mt-1">Default: 0.10 (10% additional)</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Attendance & Leave Rules */}
              <div className="pt-6 border-t border-gray-700">
                <div className="flex items-center gap-3 mb-4">
                  <Clock className="w-6 h-6 text-orange-400" />
                  <h3 className="text-white">Attendance & Leave Rules</h3>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-800/50 rounded-lg">
                      <label className="block text-sm text-gray-400 mb-2">Grace Period (minutes)</label>
                      <input
                        type="number"
                        min="0"
                        max="60"
                        value={settings.attendance.gracePeriodMinutes}
                        onChange={(e) => {
                          setSettings(prev => ({
                            ...prev,
                            attendance: { ...prev.attendance, gracePeriodMinutes: parseInt(e.target.value) }
                          }));
                          handleInputChange();
                        }}
                        className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-orange-500 focus:outline-none"
                      />
                      <p className="text-gray-400 text-xs mt-1">Late tolerance before deduction</p>
                    </div>

                    <div className="p-4 bg-gray-800/50 rounded-lg">
                      <label className="block text-sm text-gray-400 mb-2">Regular Leave Credits</label>
                      <input
                        type="number"
                        min="0"
                        max="30"
                        value={settings.attendance.annualLeaveCredits.regular}
                        onChange={(e) => {
                          setSettings(prev => ({
                            ...prev,
                            attendance: {
                              ...prev.attendance,
                              annualLeaveCredits: { ...prev.attendance.annualLeaveCredits, regular: parseInt(e.target.value) }
                            }
                          }));
                          handleInputChange();
                        }}
                        className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-orange-500 focus:outline-none"
                      />
                      <p className="text-gray-400 text-xs mt-1">Annual leave days for regular employees</p>
                    </div>
                  </div>

                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <label className="block text-sm text-gray-400 mb-2">Max Consecutive Leave Days</label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={settings.attendance.maxConsecutiveLeaveDays}
                      onChange={(e) => {
                        setSettings(prev => ({
                          ...prev,
                          attendance: { ...prev.attendance, maxConsecutiveLeaveDays: parseInt(e.target.value) }
                        }));
                        handleInputChange();
                      }}
                      className="w-full bg-[#0f1729] border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-orange-500 focus:outline-none"
                    />
                    <p className="text-gray-400 text-xs mt-1">Maximum days that can be filed in one request</p>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                    <div>
                      <h4 className="text-white mb-1">Leave Carry-Over</h4>
                      <p className="text-gray-400 text-sm">Allow unused leave credits to carry over to next year</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.attendance.leaveCarryOver}
                        onChange={(e) => {
                          setSettings(prev => ({
                            ...prev,
                            attendance: { ...prev.attendance, leaveCarryOver: e.target.checked }
                          }));
                          handleInputChange();
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SystemSettingsPage;
