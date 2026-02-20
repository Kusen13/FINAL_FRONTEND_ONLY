import React, { useState, useEffect } from 'react';
import { X, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { getAttendanceByEmployee, getScheduleByEmployee } from '../../utils/attendanceStorage';

interface DebugModalProps {
  isOpen: boolean;
  onClose: () => void;
  employeeId: string;
  employeeName: string;
  selectedDate?: string;
}

interface DebugLog {
  timestamp: string;
  type: 'info' | 'success' | 'error' | 'warning';
  message: string;
  data?: any;
}

function DebugModal({ isOpen, onClose, employeeId, employeeName, selectedDate }: DebugModalProps) {
  const [debugLogs, setDebugLogs] = useState<DebugLog[]>([]);
  const [autoRefresh, setAutoRefresh] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadDebugData();
    }

    // Listen for schedule updates (when shift is acquired)
    const handleScheduleUpdate = () => {
      if (isOpen) {
        console.log('🔄 Debug Modal: Schedule updated, refreshing data...');
        setTimeout(() => loadDebugData(), 100); // Small delay to ensure data is saved
      }
    };

    window.addEventListener('scheduleUpdated', handleScheduleUpdate);
    return () => window.removeEventListener('scheduleUpdated', handleScheduleUpdate);
  }, [isOpen, employeeId, selectedDate]);

  useEffect(() => {
    if (autoRefresh && isOpen) {
      const interval = setInterval(() => {
        loadDebugData();
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh, isOpen]);

  const loadDebugData = () => {
    const logs: DebugLog[] = [];
    const timestamp = new Date().toLocaleTimeString();

    // Load system debug logs
    try {
      const systemLogs = JSON.parse(localStorage.getItem('payroll_debug_logs') || '[]');
      const relevantLogs = systemLogs.filter((log: any) => 
        log.employeeId === employeeId && 
        (!selectedDate || log.date === selectedDate)
      );

      if (relevantLogs.length > 0) {
        logs.push({
          timestamp,
          type: 'info',
          message: `📋 Found ${relevantLogs.length} system debug log(s)`,
          data: null
        });

        relevantLogs.forEach((log: any) => {
          logs.push({
            timestamp: new Date(log.timestamp).toLocaleTimeString(),
            type: log.success === false ? 'error' : 'success',
            message: log.action === 'SHIFT_SLOT_ACQUISITION_COMPLETE' 
              ? `✅ Shift Slot Acquired on ${log.date}`
              : log.action,
            data: {
              date: log.date,
              beforeSchedules: log.beforeSchedules,
              afterSchedules: log.afterSchedules,
              beforeAttendance: log.beforeAttendance,
              afterAttendance: log.afterAttendance,
              attendanceChanged: log.attendanceChanged,
              schedulesChanged: JSON.stringify(log.beforeSchedules) !== JSON.stringify(log.afterSchedules)
            }
          });
        });
      }
    } catch (error) {
      console.error('Failed to load system logs:', error);
    }

    // Get all attendance records
    const allAttendance = getAttendanceByEmployee(employeeId);
    const filteredAttendance = selectedDate 
      ? allAttendance.filter(a => a.date === selectedDate)
      : allAttendance;

    // Get all schedules
    const allSchedules = getScheduleByEmployee(employeeId);
    const filteredSchedules = selectedDate
      ? allSchedules.filter(s => s.date === selectedDate)
      : allSchedules;

    logs.push({
      timestamp,
      type: 'info',
      message: `📊 Current Data for ${employeeName}${selectedDate ? ` on ${selectedDate}` : ''}`,
      data: {
        attendanceCount: filteredAttendance.length,
        scheduleCount: filteredSchedules.length
      }
    });

    // Check for issues
    if (selectedDate && filteredAttendance.length > 0 && filteredSchedules.length > 0) {
      const attendanceShifts = filteredAttendance.map(a => ({
        id: a.id,
        shift: a.shift,
        timeIn: a.timeIn,
        timeOut: a.timeOut,
        shiftType: a.shiftType
      }));

      const scheduleShifts = filteredSchedules.map(s => ({
        id: s.id,
        shift: s.shift,
        startTime: s.startTime,
        endTime: s.endTime,
        shiftType: s.shiftType
      }));

      logs.push({
        timestamp,
        type: 'info',
        message: 'Attendance Records:',
        data: attendanceShifts
      });

      logs.push({
        timestamp,
        type: 'info',
        message: 'Schedule Records:',
        data: scheduleShifts
      });

      // Check for mismatches
      filteredAttendance.forEach(att => {
        const timeInHour = att.timeIn ? parseInt(att.timeIn.split(':')[0]) : 0;
        const isNightTime = timeInHour >= 22 || timeInHour < 6;
        const isLabeledNight = att.shift?.toLowerCase().includes('night');

        if (isNightTime && !isLabeledNight) {
          logs.push({
            timestamp,
            type: 'error',
            message: `⚠️ MISMATCH DETECTED!`,
            data: {
              attendanceId: att.id,
              shift: att.shift,
              timeIn: att.timeIn,
              issue: 'Day Shift label with Night Shift hours!',
              expected: 'Night Shift',
              actual: att.shift
            }
          });
        } else if (!isNightTime && isLabeledNight) {
          logs.push({
            timestamp,
            type: 'error',
            message: `⚠️ MISMATCH DETECTED!`,
            data: {
              attendanceId: att.id,
              shift: att.shift,
              timeIn: att.timeIn,
              issue: 'Night Shift label with Day Shift hours!',
              expected: 'Day Shift',
              actual: att.shift
            }
          });
        }
      });

      // Check for double shifts
      if (filteredAttendance.length > 1) {
        logs.push({
          timestamp,
          type: 'success',
          message: '✅ Double Shift Detected',
          data: {
            count: filteredAttendance.length,
            shifts: filteredAttendance.map(a => a.shift)
          }
        });
      }

      if (filteredSchedules.length > 1) {
        logs.push({
          timestamp,
          type: 'success',
          message: '✅ Multiple Schedules Detected',
          data: {
            count: filteredSchedules.length,
            shifts: filteredSchedules.map(s => s.shift)
          }
        });
      }
    }

    setDebugLogs(logs);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-700 flex items-center justify-between bg-gradient-to-r from-red-900/20 to-orange-900/20">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-red-400" />
            <div>
              <h2 className="text-xl font-bold text-white">Debug Panel</h2>
              <p className="text-sm text-gray-400">{employeeName}{selectedDate && ` - ${selectedDate}`}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Controls */}
        <div className="p-4 border-b border-gray-700 bg-gray-800/50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={loadDebugData}
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
            >
              🔄 Refresh Data
            </button>
            <button
              onClick={() => {
                localStorage.removeItem('payroll_debug_logs');
                loadDebugData();
              }}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors"
            >
              🗑️ Clear Logs
            </button>
            <label className="flex items-center gap-2 text-sm text-gray-300">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500"
              />
              Auto-refresh (1s)
            </label>
          </div>
          <span className="text-xs text-gray-500">
            Last updated: {debugLogs[0]?.timestamp || 'Never'}
          </span>
        </div>

        {/* Logs */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {debugLogs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Info className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No debug data available. Click "Refresh Data" to load.</p>
            </div>
          ) : (
            debugLogs.map((log, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border ${
                  log.type === 'error'
                    ? 'bg-red-500/10 border-red-500/30'
                    : log.type === 'warning'
                    ? 'bg-yellow-500/10 border-yellow-500/30'
                    : log.type === 'success'
                    ? 'bg-green-500/10 border-green-500/30'
                    : 'bg-blue-500/10 border-blue-500/30'
                }`}
              >
                <div className="flex items-start gap-3">
                  {log.type === 'error' && <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />}
                  {log.type === 'warning' && <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />}
                  {log.type === 'success' && <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />}
                  {log.type === 'info' && <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />}
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <p className={`font-semibold ${
                        log.type === 'error' ? 'text-red-300' :
                        log.type === 'warning' ? 'text-yellow-300' :
                        log.type === 'success' ? 'text-green-300' :
                        'text-blue-300'
                      }`}>
                        {log.message}
                      </p>
                      <span className="text-xs text-gray-500">{log.timestamp}</span>
                    </div>
                    
                    {log.data && (
                      <pre className="mt-2 p-3 bg-black/30 rounded text-xs text-gray-300 overflow-x-auto">
                        {JSON.stringify(log.data, null, 2)}
                      </pre>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 bg-gray-800/50 flex justify-between items-center">
          <div className="text-sm text-gray-400">
            <span className="font-semibold">{debugLogs.length}</span> debug entries
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default DebugModal;
