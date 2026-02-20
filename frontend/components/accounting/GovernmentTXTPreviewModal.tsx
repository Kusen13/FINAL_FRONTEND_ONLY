import { X, Download, FileText } from 'lucide-react';
import { useState, useEffect } from 'react';

interface GovernmentTXTPreviewModalProps {
  isOpen: boolean;
  reportName: string;
  period: string;
  txtContent: string;
  onConfirmDownload: () => void;
  onClose: () => void;
}

function GovernmentTXTPreviewModal({
  isOpen,
  reportName,
  period,
  txtContent,
  onConfirmDownload,
  onClose
}: GovernmentTXTPreviewModalProps) {
  const [previewLines, setPreviewLines] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen && txtContent) {
      const lines = txtContent.split('\n');
      setPreviewLines(lines);
    }
  }, [isOpen, txtContent]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-lg border border-gray-700 w-full max-w-6xl h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-orange-400" />
              <div>
                <h3 className="text-white text-lg">{reportName}</h3>
                <p className="text-gray-400 text-sm">Period: {period} • TXT Preview</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onConfirmDownload}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
                Download TXT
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

        {/* TXT Preview */}
        <div className="flex-1 overflow-auto bg-gray-800/50 p-4">
          <div className="bg-gray-900 rounded-lg border border-gray-700 p-4">
            <pre className="text-gray-300 text-sm font-mono whitespace-pre overflow-x-auto">
              {previewLines.map((line, index) => (
                <div key={index} className="hover:bg-gray-800/50 px-2 py-0.5 rounded">
                  <span className="text-gray-600 select-none mr-4">{String(index + 1).padStart(4, ' ')}</span>
                  <span>{line}</span>
                </div>
              ))}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 bg-gray-900/50">
          <div className="flex items-center justify-between">
            <p className="text-gray-400 text-sm">
              📄 Text Format: {previewLines.length} lines • Fixed-width text file for BIR eFPS
            </p>
            <p className="text-gray-400 text-sm">
              Review the format before downloading
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GovernmentTXTPreviewModal;
