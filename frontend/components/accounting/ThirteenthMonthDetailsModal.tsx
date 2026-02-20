import { X, Calculator } from 'lucide-react';
import { ThirteenthMonthRecord } from '../../utils/thirteenthMonthStorage';

interface ThirteenthMonthDetailsModalProps {
  record: ThirteenthMonthRecord;
  onClose: () => void;
}

function ThirteenthMonthDetailsModal({ record, onClose }: ThirteenthMonthDetailsModalProps) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-[#1a2332] rounded-lg border-2 border-gray-700 max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1a2332] to-[#243447] border-b-2 border-gray-700 p-6 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
              <Calculator className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <h2 className="text-xl text-white font-bold">13th Month Pay Details</h2>
              <p className="text-gray-400 text-sm">{record.employeeName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400 hover:text-white" />
          </button>
        </div>
        
        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          {/* Formula Box */}
          <div className="bg-gradient-to-br from-green-900/40 to-green-800/20 border-2 border-green-600/40 rounded-xl p-5">
            <div className="text-center mb-3">
              <div className="text-green-300 text-sm font-medium mb-1">COMPUTATION FORMULA</div>
              <div className="text-white text-lg font-semibold">
                Total Basic Salary ÷ 12
              </div>
            </div>
            <div className="border-t border-green-600/30 pt-3 mt-3">
              <div className="text-center">
                <div className="text-gray-300 text-sm mb-1">
                  ₱{record.totalBasicSalary.toLocaleString('en-PH', { minimumFractionDigits: 2 })} ÷ 12
                </div>
              </div>
            </div>
          </div>

          {/* Amount Display Box */}
          <div className="bg-gradient-to-br from-green-700/30 to-green-800/20 border-2 border-green-500 rounded-xl p-6">
            <div className="text-center">
              <div className="text-green-300 text-base font-medium mb-2">13TH MONTH PAY</div>
              <div className="text-green-400 text-4xl font-bold">
                ₱{record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          {/* Employee Info Grid */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-[#243447] border border-gray-700 rounded-lg p-4 text-center">
              <div className="text-gray-400 text-xs mb-1">Employee ID</div>
              <div className="text-white font-semibold">{record.employeeId}</div>
            </div>
            <div className="bg-[#243447] border border-gray-700 rounded-lg p-4 text-center">
              <div className="text-gray-400 text-xs mb-1">Department</div>
              <div className="text-white font-semibold text-sm">{record.department}</div>
            </div>
            <div className="bg-[#243447] border border-gray-700 rounded-lg p-4 text-center">
              <div className="text-gray-400 text-xs mb-1">Position</div>
              <div className="text-white font-semibold text-sm">{record.position}</div>
            </div>
            <div className="bg-[#243447] border border-gray-700 rounded-lg p-4 text-center">
              <div className="text-gray-400 text-xs mb-1">Year</div>
              <div className="text-white font-semibold">{record.year}</div>
            </div>
          </div>

          {/* Work Period Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/10 border-2 border-blue-600/40 rounded-lg p-5 text-center">
              <div className="text-blue-300 text-xs font-medium mb-2">DAYS WORKED</div>
              <div className="text-white text-3xl font-bold">{record.daysWorked}</div>
              <div className="text-gray-400 text-xs mt-1">days</div>
            </div>
            <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/10 border-2 border-purple-600/40 rounded-lg p-5 text-center">
              <div className="text-purple-300 text-xs font-medium mb-2">MONTHS WORKED</div>
              <div className="text-white text-3xl font-bold">{record.monthsWorked.toFixed(2)}</div>
              <div className="text-gray-400 text-xs mt-1">
                {record.isProrated ? (
                  <span className="text-yellow-400">⚠️ Pro-rated</span>
                ) : (
                  'months'
                )}
              </div>
            </div>
            <div className="bg-gradient-to-br from-orange-900/30 to-orange-800/10 border-2 border-orange-600/40 rounded-lg p-5 text-center">
              <div className="text-orange-300 text-xs font-medium mb-2">HOURS WORKED</div>
              <div className="text-white text-3xl font-bold">{record.hoursWorked || 0}</div>
              <div className="text-gray-400 text-xs mt-1">hours</div>
            </div>
          </div>

          {/* Pro-rate Warning (if applicable) */}
          {record.isProrated && record.prorateReason && (
            <div className="bg-yellow-500/10 border-2 border-yellow-500/40 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <span className="text-yellow-400 text-lg">⚠️</span>
                <div>
                  <div className="text-yellow-300 font-semibold text-sm">Pro-rated Computation</div>
                  <div className="text-gray-300 text-xs mt-1">{record.prorateReason}</div>
                </div>
              </div>
            </div>
          )}

          {/* Detailed Computation Section */}
          <div className="bg-[#243447] border-2 border-gray-700 rounded-xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#1a2332] to-[#243447] border-b-2 border-gray-700 p-4">
              <h3 className="text-white font-bold text-base flex items-center gap-2">
                <Calculator className="w-5 h-5 text-purple-400" />
                Detailed Computation Breakdown
              </h3>
              <p className="text-gray-400 text-xs mt-1">
                Payroll periods included in {record.year} basic salary calculation
              </p>
            </div>
            
            {/* Payroll Periods Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#1a2332] border-b-2 border-gray-700">
                  <tr>
                    <th className="px-6 py-4 text-left text-gray-300 text-sm font-semibold">#</th>
                    <th className="px-6 py-4 text-left text-gray-300 text-sm font-semibold">Payroll Period</th>
                    <th className="px-6 py-4 text-right text-gray-300 text-sm font-semibold">Basic Pay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {record.basicPayBreakdown.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-700/30 transition-colors">
                      <td className="px-6 py-4 text-gray-400 text-sm font-medium">{index + 1}</td>
                      <td className="px-6 py-4 text-white font-medium">{item.period}</td>
                      <td className="px-6 py-4 text-right text-gray-200 font-semibold">
                        ₱{item.basicPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gradient-to-r from-green-900/40 to-green-800/20 border-t-2 border-green-600/40">
                  <tr>
                    <td colSpan={2} className="px-6 py-4 text-left text-white font-bold text-base">
                      TOTAL BASIC SALARY ({record.year})
                    </td>
                    <td className="px-6 py-4 text-right text-green-400 font-bold text-xl">
                      ₱{record.totalBasicSalary.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Formula Explanation */}
            <div className="bg-[#1a2332] border-t-2 border-gray-700 p-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">Step 1: Total Basic Salary</span>
                  <span className="text-white font-semibold">
                    ₱{record.totalBasicSalary.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">Step 2: Divide by 12 months</span>
                  <span className="text-white font-semibold">÷ 12</span>
                </div>
                <div className="border-t border-gray-700 pt-3 flex items-center justify-between">
                  <span className="text-green-300 font-semibold">Result: 13th Month Pay</span>
                  <span className="text-green-400 font-bold text-xl">
                    ₱{record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* PD 851 Information */}
          <div className="bg-blue-500/10 border-2 border-blue-500/30 rounded-lg p-4">
            <div className="text-blue-300 text-sm font-semibold mb-2">
              📋 Presidential Decree No. 851
            </div>
            <div className="text-gray-300 text-xs leading-relaxed">
              Only <strong className="text-white">basic salary</strong> is included in 13th month computation. 
              Overtime pay, allowances, night differential, and bonuses are excluded as per PD 851 regulations.
            </div>
          </div>
        </div>
        
        {/* Footer - Simple Close Button */}
        <div className="bg-gradient-to-r from-[#1a2332] to-[#243447] border-t-2 border-gray-700 p-4 flex justify-end flex-shrink-0">
          <button
            onClick={onClose}
            className="px-8 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default ThirteenthMonthDetailsModal;
