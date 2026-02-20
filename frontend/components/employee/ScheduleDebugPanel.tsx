/**
 * ═══════════════════════════════════════════════════════════
 * 🔍 SCHEDULE DEBUG PANEL
 * ═══════════════════════════════════════════════════════════
 * 
 * PURPOSE:
 * - Show current employee's day off configuration
 * - Detect schedule vs configuration mismatches
 * - Provide one-click fix button
 * - Real-time debugging visible in UI
 */

import { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, RefreshCw, X, Bug } from 'lucide-react';
import { getEmployeeDayOffs } from '../../utils/dayOffStorage';
import { getAllSchedules } from '../../utils/attendanceStorage';
import { calculateExpectedShift } from '../../utils/scheduleRotationUtils';
import { completeScheduleRegeneration } from '../../utils/completeScheduleRegeneration';

interface ScheduleDebugPanelProps {
  employeeId: string;
  employeeName: string;
}

interface ScheduleIssue {
  date: string;
  dayOfWeek: string;
  currentShift: string;
  expectedShift: string;
  issue: string;
}

export default function ScheduleDebugPanel({ employeeId, employeeName }: ScheduleDebugPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [configuredDayOffs, setConfiguredDayOffs] = useState<string[]>([]);
  const [scheduleIssues, setScheduleIssues] = useState<ScheduleIssue[]>([]);
  const [isFixing, setIsFixing] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date>(new Date());

  const runDiagnostic = () => {
    console.log('🔍 [DEBUG PANEL] Running diagnostic for', employeeId);
    
    // Get configured day offs
    const dayOffs = getEmployeeDayOffs(employeeId);
    setConfiguredDayOffs(dayOffs);
    
    // Get all schedules for this employee
    const allSchedules = getAllSchedules();
    const mySchedules = allSchedules.filter(s => s.employeeId === employeeId);
    
    // Check for mismatches
    const issues: ScheduleIssue[] = [];
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    mySchedules.forEach(schedule => {
      const date = new Date(schedule.date + 'T12:00:00');
      const dayOfWeek = date.getDay();
      const dayName = dayNames[dayOfWeek];
      
      // Calculate what the shift SHOULD be
      const expected = calculateExpectedShift(schedule.date, employeeId, 0, 0);
      
      // Check if there's a mismatch
      const currentShift = schedule.shift;
      const expectedShift = expected.shift;
      
      if (currentShift !== expectedShift) {
        issues.push({
          date: schedule.date,
          dayOfWeek: dayName,
          currentShift,
          expectedShift,
          issue: `Should be "${expectedShift}" but showing "${currentShift}"`
        });
      }
    });
    
    setScheduleIssues(issues);
    setLastChecked(new Date());
    
    console.log('🔍 [DEBUG PANEL] Diagnostic complete:', {
      dayOffs,
      totalSchedules: mySchedules.length,
      issues: issues.length
    });
  };

  useEffect(() => {
    if (isOpen) {
      runDiagnostic();
    }
  }, [isOpen, employeeId]);

  const handleFixSchedules = async () => {
    if (!confirm('⚠️ This will regenerate ALL schedules for ALL employees. Continue?')) {
      return;
    }
    
    setIsFixing(true);
    
    try {
      // Run the complete schedule regeneration
      completeScheduleRegeneration();
      
      // Wait a bit for localStorage to update
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Re-run diagnostic
      runDiagnostic();
      
      alert('✅ Schedules regenerated successfully! Please refresh the page (F5) to see changes.');
    } catch (error) {
      console.error('Error fixing schedules:', error);
      alert('❌ Error fixing schedules. Check console for details.');
    } finally {
      setIsFixing(false);
    }
  };

  return (
    <>
      {/* Debug Button - Floating */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-full shadow-lg transition-all duration-200 flex items-center gap-2"
        title="Schedule Debugger"
      >
        <Bug className="w-5 h-5" />
        {scheduleIssues.length > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
            {scheduleIssues.length > 99 ? '99+' : scheduleIssues.length}
          </span>
        )}
      </button>

      {/* Debug Panel */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-slate-800 border border-slate-700 rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-900">
              <div className="flex items-center gap-3">
                <Bug className="w-6 h-6 text-purple-400" />
                <div>
                  <h2 className="text-lg font-bold text-white">Schedule Debugger</h2>
                  <p className="text-sm text-slate-400">
                    {employeeName} ({employeeId})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Status Summary */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-900 border border-slate-700 rounded-lg p-4">
                  <div className="text-sm text-slate-400 mb-1">Configured Day Offs</div>
                  <div className="text-2xl font-bold text-white">
                    {configuredDayOffs.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {configuredDayOffs.join(', ') || 'None'}
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-lg p-4">
                  <div className="text-sm text-slate-400 mb-1">Schedule Issues</div>
                  <div className="text-2xl font-bold text-white">
                    {scheduleIssues.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {scheduleIssues.length === 0 ? 'All good!' : 'Conflicts detected'}
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-700 rounded-lg p-4">
                  <div className="text-sm text-slate-400 mb-1">Last Checked</div>
                  <div className="text-lg font-bold text-white">
                    {lastChecked.toLocaleTimeString()}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {lastChecked.toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* Status Badge */}
              {scheduleIssues.length === 0 ? (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 flex items-center gap-3">
                  <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-green-400">All Schedules Correct!</div>
                    <div className="text-sm text-green-300/70">
                      No mismatches detected between schedules and day off configurations.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-center gap-3">
                  <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-red-400">
                      {scheduleIssues.length} Schedule Conflict{scheduleIssues.length !== 1 ? 's' : ''} Detected
                    </div>
                    <div className="text-sm text-red-300/70">
                      Your schedules don't match your configured day offs. This causes "Swapped Shift" badges.
                    </div>
                  </div>
                </div>
              )}

              {/* Issues List */}
              {scheduleIssues.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">
                      Detected Issues ({scheduleIssues.length})
                    </h3>
                    <button
                      onClick={runDiagnostic}
                      className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Refresh
                    </button>
                  </div>

                  <div className="bg-slate-900 border border-slate-700 rounded-lg overflow-hidden">
                    <div className="max-h-64 overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-800 sticky top-0">
                          <tr>
                            <th className="text-left p-3 text-slate-400 font-medium">Date</th>
                            <th className="text-left p-3 text-slate-400 font-medium">Day</th>
                            <th className="text-left p-3 text-slate-400 font-medium">Current</th>
                            <th className="text-left p-3 text-slate-400 font-medium">Expected</th>
                            <th className="text-left p-3 text-slate-400 font-medium">Issue</th>
                          </tr>
                        </thead>
                        <tbody>
                          {scheduleIssues.slice(0, 50).map((issue, index) => (
                            <tr key={index} className="border-t border-slate-700/50 hover:bg-slate-800/50">
                              <td className="p-3 text-white font-mono text-xs">{issue.date}</td>
                              <td className="p-3 text-slate-300">{issue.dayOfWeek}</td>
                              <td className="p-3">
                                <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded text-xs">
                                  {issue.currentShift}
                                </span>
                              </td>
                              <td className="p-3">
                                <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs">
                                  {issue.expectedShift}
                                </span>
                              </td>
                              <td className="p-3 text-slate-400 text-xs">{issue.issue}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {scheduleIssues.length > 50 && (
                        <div className="p-3 text-center text-sm text-slate-500 border-t border-slate-700">
                          ... and {scheduleIssues.length - 50} more issues
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Configuration Info */}
              <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 space-y-2">
                <h3 className="text-sm font-semibold text-white mb-3">Your Day Off Configuration</h3>
                <div className="grid grid-cols-7 gap-2">
                  {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => {
                    const isConfigured = configuredDayOffs.includes(day);
                    return (
                      <div
                        key={day}
                        className={`
                          text-center p-2 rounded text-xs font-medium
                          ${isConfigured 
                            ? 'bg-red-500/20 text-red-400 border border-red-500/50' 
                            : 'bg-slate-800 text-slate-500 border border-slate-700'
                          }
                        `}
                      >
                        {day.slice(0, 3)}
                      </div>
                    );
                  })}
                </div>
                <div className="text-xs text-slate-500 mt-2">
                  Red = Day Off | Gray = Work Day
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-slate-700 p-4 bg-slate-900 flex items-center justify-between">
              <div className="text-xs text-slate-400">
                {scheduleIssues.length > 0 
                  ? '⚠️ Fix recommended: Regenerate schedules to match day off configuration'
                  : '✅ Everything looks good!'
                }
              </div>
              <div className="flex gap-3">
                <button
                  onClick={runDiagnostic}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Re-check
                </button>
                {scheduleIssues.length > 0 && (
                  <button
                    onClick={handleFixSchedules}
                    disabled={isFixing}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded text-sm font-medium transition-colors flex items-center gap-2"
                  >
                    {isFixing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Fixing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        Fix All Issues
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
