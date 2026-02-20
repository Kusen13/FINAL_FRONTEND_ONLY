import { X, Download, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';

interface GovernmentPDFPreviewModalProps {
  isOpen: boolean;
  reportName: string;
  period: string;
  pdfBlobUrl: string;
  onConfirmDownload: () => void;
  onClose: () => void;
}

function GovernmentPDFPreviewModal({
  isOpen,
  reportName,
  period,
  pdfBlobUrl,
  onConfirmDownload,
  onClose
}: GovernmentPDFPreviewModalProps) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isOpen && pdfBlobUrl) {
      setIsLoading(false);
    }
  }, [isOpen, pdfBlobUrl]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-lg border border-gray-700 w-full max-w-6xl h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="text-white text-lg">{reportName}</h3>
                <p className="text-gray-400 text-sm">Period: {period} • PDF Preview</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onConfirmDownload}
                className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
                Download PDF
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

        {/* PDF Viewer */}
        <div className="flex-1 overflow-hidden bg-gray-800/50 p-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4 mx-auto"></div>
                <p className="text-gray-400">Generating PDF preview...</p>
              </div>
            </div>
          ) : (
            <iframe
              src={pdfBlobUrl}
              className="w-full h-full rounded-lg border border-gray-700"
              title="PDF Preview"
            />
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 bg-gray-900/50">
          <p className="text-gray-400 text-sm text-center">
            📄 Review the PDF layout before downloading. You can print this directly to save as PDF if needed.
          </p>
        </div>
      </div>
    </div>
  );
}

export default GovernmentPDFPreviewModal;