import { X, Printer } from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { ThirteenthMonthRecord } from '../../utils/thirteenthMonthStorage';
import { generate13thMonthSlipPDF } from '../../utils/thirteenthMonthPrintUtils';
import { getAllUsers } from '../../utils/userStorage';
import { getAllAttendance } from '../../utils/attendanceStorage';

interface ThirteenthMonthPreviewModalProps {
  record: ThirteenthMonthRecord;
  onClose: () => void;
}

interface AttendanceStats {
  totalHours: number;
  completedDays: number;
  monthsWorked: number;
  periodStart: string;
  periodEnd: string;
}

export function ThirteenthMonthPreviewModal({ record, onClose }: ThirteenthMonthPreviewModalProps) {
  const [attendanceStats, setAttendanceStats] = useState<AttendanceStats | null>(null);

  // ✅ CALCULATE REAL ATTENDANCE DATA
  useEffect(() => {
    const calculateRealAttendance = () => {
      try {
        const users = getAllUsers();
        const employee = users.find(u => u.id === record.employeeId);
        
        if (!employee) {
          setAttendanceStats({
            totalHours: 0,
            completedDays: record.daysWorked,
            monthsWorked: record.monthsWorked,
            periodStart: record.periodStart,
            periodEnd: record.periodEnd
          });
          return;
        }

        const allAttendance = getAllAttendance();
        
        if (allAttendance.length === 0) {
          setAttendanceStats({
            totalHours: 0,
            completedDays: record.daysWorked,
            monthsWorked: record.monthsWorked,
            periodStart: record.periodStart,
            periodEnd: record.periodEnd
          });
          return;
        }

        const yearStart = `${record.year}-01-01`;
        const yearEnd = `${record.year}-12-31`;

        const employeeAttendance = allAttendance.filter((att) => 
          att.employeeId === record.employeeId &&
          att.date >= yearStart &&
          att.date <= yearEnd &&
          att.status !== 'absent'
        );
        
        if (employeeAttendance.length === 0) {
          setAttendanceStats({
            totalHours: 0,
            completedDays: record.daysWorked,
            monthsWorked: record.monthsWorked,
            periodStart: record.periodStart,
            periodEnd: record.periodEnd
          });
          return;
        }
        
        let totalHours = 0;
        let completedDays = employeeAttendance.length;

        employeeAttendance.forEach((att: any) => {
          if (att.hoursWorked && att.hoursWorked > 0) {
            totalHours += att.hoursWorked;
          } else if (att.timeIn && att.timeOut) {
            const timeIn = new Date(`${att.date}T${att.timeIn}`);
            const timeOut = new Date(`${att.date}T${att.timeOut}`);
            let hours = (timeOut.getTime() - timeIn.getTime()) / (1000 * 60 * 60);
            
            if (hours < 0) {
              hours += 24;
            }

            totalHours += hours;
          }
        });

        const totalDaysInYear = record.totalDaysInYear || 365;
        const monthsWorked = (completedDays / totalDaysInYear) * 12;

        setAttendanceStats({
          totalHours: Math.round(totalHours * 100) / 100,
          completedDays,
          monthsWorked,
          periodStart: record.periodStart,
          periodEnd: record.periodEnd
        });

      } catch (error) {
        console.error('Error calculating attendance:', error);
        setAttendanceStats({
          totalHours: 0,
          completedDays: record.daysWorked,
          monthsWorked: record.monthsWorked,
          periodStart: record.periodStart,
          periodEnd: record.periodEnd
        });
      }
    };

    calculateRealAttendance();
  }, [record]);

  const handlePrint = async () => {
    try {
      toast.info('🖨️ Generating 13th Month Pay Slip...', {
        description: 'Preparing PDF document',
        duration: 2000
      });

      await generate13thMonthSlipPDF(record);
      
      toast.success('✅ Print Ready!', {
        description: 'Print dialog opened'
      });
    } catch (error) {
      console.error('❌ Print error:', error);
      toast.error('❌ Print Failed', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      {/* ✅ DARK THEME PAYSLIP FORMAT */}
      <div className="bg-[#0f172a] rounded-xl shadow-2xl max-w-4xl w-full max-h-[95vh] flex flex-col overflow-hidden border border-gray-700">
        
        {/* ========== HEADER (Green Gradient) ========== */}
        <div className="bg-gradient-to-r from-green-600 via-green-500 to-emerald-600 p-6 flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold text-white">13th Month Pay Slip</h3>
            <p className="text-sm text-green-100 mt-1">
              Pay Period: {formatDate(record.periodStart)} - {formatDate(record.periodEnd)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-white" />
          </button>
        </div>

        {/* ========== SLIP CONTENT (Scrollable) ========== */}
        <div className="flex-1 overflow-y-auto p-8 bg-[#0f172a]">
          
          {/* ========== EMPLOYEE INFORMATION ========== */}
          <div className="bg-[#1e293b] rounded-lg border border-gray-700 overflow-hidden mb-6">
            <div className="bg-gray-800 px-5 py-3 border-b border-gray-700">
              <h4 className="text-sm font-bold text-gray-200 uppercase tracking-wide">Employee Information</h4>
            </div>
            <div className="p-5 grid grid-cols-3 gap-x-8 gap-y-3">
              <div>
                <span className="text-xs text-gray-500">Name:</span>
                <div className="text-sm font-bold text-gray-200">{record.employeeName}</div>
              </div>
              <div>
                <span className="text-xs text-gray-500">ID:</span>
                <div className="text-sm font-bold text-gray-200">{record.employeeId}</div>
              </div>
              <div>
                <span className="text-xs text-gray-500">Type:</span>
                <div className="text-sm font-bold text-gray-200">Regular</div>
              </div>
              <div>
                <span className="text-xs text-gray-500">Position:</span>
                <div className="text-sm font-bold text-gray-200">{record.position}</div>
              </div>
              <div>
                <span className="text-xs text-gray-500">Department:</span>
                <div className="text-sm font-bold text-gray-200">{record.department}</div>
              </div>
              <div>
                <span className="text-xs text-gray-500">Year:</span>
                <div className="text-sm font-bold text-gray-200">{record.year}</div>
              </div>
            </div>
          </div>

          {/* ========== ATTENDANCE SUMMARY (BORDERED BOXES) ========== */}
          <div className="bg-[#1e293b] rounded-lg border border-gray-700 overflow-hidden mb-6">
            <div className="bg-blue-600 px-5 py-3 border-b border-blue-700">
              <h4 className="text-sm font-bold text-white uppercase tracking-wide">Attendance Summary</h4>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-3 gap-4">
                {/* Total Hours - Bordered Box */}
                <div className="bg-[#334155] border-2 border-blue-500/40 rounded-lg p-4 text-center">
                  <div className="text-xs text-gray-400 mb-2 uppercase">Total Hours Worked</div>
                  <div className="text-3xl font-bold text-blue-400">
                    {attendanceStats?.totalHours.toFixed(1) || '0.0'}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">hrs</div>
                </div>

                {/* Days Worked - Bordered Box */}
                <div className="bg-[#334155] border-2 border-green-500/40 rounded-lg p-4 text-center">
                  <div className="text-xs text-gray-400 mb-2 uppercase">Days Worked</div>
                  <div className="text-3xl font-bold text-green-400">
                    {attendanceStats?.completedDays || record.daysWorked}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">days</div>
                </div>

                {/* Months Worked - Bordered Box */}
                <div className="bg-[#334155] border-2 border-purple-500/40 rounded-lg p-4 text-center">
                  <div className="text-xs text-gray-400 mb-2 uppercase">Months Worked</div>
                  <div className="text-3xl font-bold text-purple-400">
                    {attendanceStats?.monthsWorked.toFixed(2) || record.monthsWorked.toFixed(2)}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">months</div>
                </div>
              </div>

              {/* ⚠️ WARNING - IF NO ATTENDANCE */}
              {(attendanceStats?.completedDays === 0 || record.daysWorked === 0) && (
                <div className="mt-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <span className="text-yellow-400 text-lg">⚠️</span>
                    <div className="flex-1">
                      <p className="text-xs text-yellow-300 font-semibold mb-1">No Attendance Records</p>
                      <p className="text-xs text-gray-400">
                        This employee has <strong className="text-white">0 days worked</strong> based on attendance records. 
                        However, 13th month pay is computed based on <strong className="text-white">released payroll records with basic salary</strong>, 
                        not attendance (as per PD 851 - based on actual salary received).
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ========== EARNINGS (COMPUTATION) ========== */}
          <div className="bg-[#1e293b] rounded-lg border border-gray-700 overflow-hidden mb-6">
            <div className="bg-green-600 px-5 py-3 border-b border-green-700">
              <h4 className="text-sm font-bold text-white uppercase tracking-wide">Earnings</h4>
            </div>
            <div className="p-0">
              <div className="flex justify-between items-center px-5 py-3 border-b border-gray-700 hover:bg-[#334155]/50">
                <span className="text-sm text-gray-400">Total Basic Salary ({record.year})</span>
                <span className="text-sm font-bold text-gray-200">
                  ₱{record.totalBasicSalary.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between items-center px-5 py-3 border-b border-gray-700 hover:bg-[#334155]/50">
                <span className="text-sm text-gray-400">Number of Payroll Periods</span>
                <span className="text-sm font-bold text-gray-200">{record.basicPayBreakdown.length} periods</span>
              </div>
              <div className="flex justify-between items-center px-5 py-3 bg-green-600/10">
                <div>
                  <div className="text-sm text-gray-300 mb-1">Computation Formula (PD 851)</div>
                  <div className="text-xs text-gray-500 font-mono">
                    13th Month Pay = Total Basic Salary ÷ 12
                  </div>
                </div>
                <span className="text-base font-bold text-green-400">
                  ₱{record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* ========== GROSS PAY ========== */}
          <div className="bg-[#1e293b] rounded-lg border-2 border-blue-500 overflow-hidden mb-6">
            <div className="flex justify-between items-center px-5 py-4 bg-blue-600/10">
              <span className="text-base font-bold text-blue-400 uppercase tracking-wide">Gross Pay</span>
              <span className="text-2xl font-bold text-blue-400">
                ₱{record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* ========== NET PAY (13TH MONTH PAY) ========== */}
          <div className="bg-gradient-to-r from-green-600 to-green-500 rounded-lg overflow-hidden border border-green-500">
            <div className="flex justify-between items-center px-6 py-5">
              <div>
                <div className="text-xs text-green-100 uppercase tracking-wide mb-1">13th Month Pay</div>
                <div className="text-sm font-bold text-white uppercase tracking-wide">NET PAY</div>
              </div>
              <span className="text-4xl font-bold text-white">
                ₱{record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* ========== ACTION BUTTONS ========== */}
        <div className="bg-[#0f172a] border-t border-gray-700 p-5 flex gap-3">
          <button
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-bold"
          >
            <Printer className="w-5 h-5" />
            Print 13th Month Pay Slip
          </button>
          <button
            onClick={onClose}
            className="px-8 py-4 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
