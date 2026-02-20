import { X, Download, FileText, Users } from 'lucide-react';
import { type EmployeeContribution } from '../../utils/governmentReportGenerator';

interface GovernmentReportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDownload: () => void;
  reportType: string;
  reportName: string;
  period: string;
  data: EmployeeContribution[];
  summary: {
    employeeTotal: number;
    employerTotal: number;
    grandTotal: number;
    additionalInfo?: { label: string; value: string }[];
  };
  columns: { header: string; key: string; format?: (val: any) => string }[];
}

function GovernmentReportPreviewModal({
  isOpen,
  onClose,
  onConfirmDownload,
  reportType,
  reportName,
  period,
  data,
  summary,
  columns
}: GovernmentReportPreviewModalProps) {
  if (!isOpen) return null;

  const formatCurrency = (amount: number): string => {
    return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const handleDownload = () => {
    onConfirmDownload();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-lg border border-gray-700 w-full max-w-6xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6 text-blue-400" />
            <div>
              <h3 className="text-white text-lg">{reportName}</h3>
              <p className="text-gray-400 text-sm">{reportType}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Report Info */}
        <div className="p-6 border-b border-gray-700 bg-gray-800/50">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-gray-400 text-xs mb-1">Period</p>
              <p className="text-white">{period}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs mb-1">Total Employees</p>
              <p className="text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-400" />
                {data.length}
              </p>
            </div>
            <div>
              <p className="text-gray-400 text-xs mb-1">Employee Share</p>
              <p className="text-green-400">{formatCurrency(summary.employeeTotal)}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs mb-1">Employer Share</p>
              <p className="text-blue-400">{formatCurrency(summary.employerTotal)}</p>
            </div>
          </div>

          {summary.additionalInfo && summary.additionalInfo.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-gray-700">
              {summary.additionalInfo.map((info, idx) => (
                <div key={idx}>
                  <p className="text-gray-400 text-xs mb-1">{info.label}</p>
                  <p className="text-white">{info.value}</p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-gray-700">
            <p className="text-gray-400 text-xs mb-1">Total Remittance</p>
            <p className="text-2xl text-yellow-400">{formatCurrency(summary.grandTotal)}</p>
          </div>
        </div>

        {/* Data Preview */}
        <div className="flex-1 overflow-auto p-6">
          <div className="mb-4">
            <h4 className="text-white mb-2">Report Preview</h4>
            <p className="text-gray-400 text-sm">This is a preview of the Excel file that will be downloaded</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left p-3 text-gray-400 bg-gray-800/50 whitespace-nowrap">No.</th>
                  {columns.map((col, idx) => (
                    <th 
                      key={idx} 
                      className={`text-left p-3 text-gray-400 bg-gray-800/50 whitespace-nowrap ${
                        col.header.includes('SSS') || col.header.includes('PhilHealth') || col.header.includes('Pag-IBIG') || col.header.includes('TIN') 
                          ? 'min-w-[140px]' 
                          : ''
                      }`}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, idx) => (
                  <tr key={idx} className="border-b border-gray-800 hover:bg-gray-800/30">
                    <td className="p-3 text-gray-300">{idx + 1}</td>
                    {columns.map((col, colIdx) => {
                      const value = (row as any)[col.key];
                      const displayValue = col.format ? col.format(value) : value;
                      return (
                        <td key={colIdx} className="p-3 text-white whitespace-nowrap">
                          {displayValue}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-gray-600 bg-gray-800/50">
                  <td className="p-3 text-gray-400"></td>
                  <td colSpan={columns.length - 3} className="p-3 text-gray-400 font-medium">
                    TOTALS:
                  </td>
                  <td className="p-3 text-green-400 font-medium">
                    {formatCurrency(summary.employeeTotal)}
                  </td>
                  <td className="p-3 text-blue-400 font-medium">
                    {formatCurrency(summary.employerTotal)}
                  </td>
                  <td className="p-3 text-yellow-400 font-medium">
                    {formatCurrency(summary.grandTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* ✅ REMOVED: No longer limiting to 10 rows - showing all employees */}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-700 bg-gray-800/50">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-400">
              <p>✓ Government-compliant format</p>
              <p>✓ Ready for submission to government agency</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDownload}
                className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Proceed to Download
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GovernmentReportPreviewModal;