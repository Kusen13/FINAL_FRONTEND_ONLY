import { X, Download, FileText } from 'lucide-react';
import { useState, useEffect } from 'react';

interface GovernmentCSVPreviewModalProps {
  isOpen: boolean;
  reportName: string;
  period: string;
  csvContent: string;
  onConfirmDownload: () => void;
  onClose: () => void;
}

function GovernmentCSVPreviewModal({
  isOpen,
  reportName,
  period,
  csvContent,
  onConfirmDownload,
  onClose
}: GovernmentCSVPreviewModalProps) {
  const [previewRows, setPreviewRows] = useState<string[][]>([]);

  useEffect(() => {
    if (isOpen && csvContent) {
      // Parse CSV content into rows
      const rows = csvContent.split('\n').map(row => {
        // Simple CSV parsing (handles basic cases)
        return row.split(',').map(cell => cell.trim().replace(/^"|"$/g, ''));
      });
      setPreviewRows(rows.slice(0, 100)); // Show first 100 rows
    }
  }, [isOpen, csvContent]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-lg border border-gray-700 w-full max-w-6xl h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-green-400" />
              <div>
                <h3 className="text-white text-lg">{reportName}</h3>
                <p className="text-gray-400 text-sm">Period: {period} • CSV Preview</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onConfirmDownload}
                className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
                Download CSV
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-800 rounded-lg transition-colors text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* CSV Preview */}
        <div className="flex-1 overflow-auto bg-gray-800/50 p-4">
          <div className="bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
            <table className="w-full text-sm">
              <tbody>
                {previewRows.map((row, rowIndex) => (
                  <tr 
                    key={rowIndex}
                    className={rowIndex === 0 ? 'bg-green-500/20 border-b border-gray-700' : 'border-b border-gray-800 hover:bg-gray-800/50'}
                  >
                    {row.map((cell, cellIndex) => (
                      <td 
                        key={cellIndex} 
                        className={`px-3 py-2 ${rowIndex === 0 ? 'text-green-400 font-medium' : 'text-gray-300'} border-r border-gray-800 last:border-r-0`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {previewRows.length >= 100 && (
            <p className="text-gray-400 text-sm text-center mt-4">
              Showing first 100 rows. Download to view complete data.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 bg-gray-900/50">
          <div className="flex items-center justify-between">
            <p className="text-gray-400 text-sm">
              📊 CSV Format: {previewRows.length} rows • Comma-separated values
            </p>
            <p className="text-gray-400 text-sm">
              Review the data before downloading
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GovernmentCSVPreviewModal;
