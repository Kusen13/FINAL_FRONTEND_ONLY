import { FileSpreadsheet, FileText, FileCode } from 'lucide-react';

interface FormatDownloadButtonsProps {
  onExcelClick?: () => void;
  onPDFClick?: () => void;
  onCSVClick?: () => void;
  onTXTClick?: () => void;
  color: 'blue' | 'green' | 'yellow' | 'red';
}

function FormatDownloadButtons({ 
  onExcelClick, 
  onPDFClick, 
  onCSVClick, 
  onTXTClick,
  color 
}: FormatDownloadButtonsProps) {
  const colorClasses = {
    blue: {
      bg: 'bg-blue-500/10 hover:bg-blue-500/20',
      text: 'text-blue-400',
      border: 'border-blue-500/30'
    },
    green: {
      bg: 'bg-green-500/10 hover:bg-green-500/20',
      text: 'text-green-400',
      border: 'border-green-500/30'
    },
    yellow: {
      bg: 'bg-yellow-500/10 hover:bg-yellow-500/20',
      text: 'text-yellow-400',
      border: 'border-yellow-500/30'
    },
    red: {
      bg: 'bg-red-500/10 hover:bg-red-500/20',
      text: 'text-red-400',
      border: 'border-red-500/30'
    }
  };

  const colors = colorClasses[color];

  return (
    <div className="flex items-center gap-2">
      {onExcelClick && (
        <button
          onClick={onExcelClick}
          className={`flex items-center gap-1.5 px-3 py-2 ${colors.bg} ${colors.text} rounded-lg transition-colors border ${colors.border} text-sm`}
          title="Download Excel (.xlsx)"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Excel
        </button>
      )}
      {onPDFClick && (
        <button
          onClick={onPDFClick}
          className={`flex items-center gap-1.5 px-3 py-2 ${colors.bg} ${colors.text} rounded-lg transition-colors border ${colors.border} text-sm`}
          title="Download PDF (.pdf)"
        >
          <FileText className="w-4 h-4" />
          PDF
        </button>
      )}
      {onCSVClick && (
        <button
          onClick={onCSVClick}
          className={`flex items-center gap-1.5 px-3 py-2 ${colors.bg} ${colors.text} rounded-lg transition-colors border ${colors.border} text-sm`}
          title="Download CSV (.csv)"
        >
          <FileCode className="w-4 h-4" />
          CSV
        </button>
      )}
      {onTXTClick && (
        <button
          onClick={onTXTClick}
          className={`flex items-center gap-1.5 px-3 py-2 ${colors.bg} ${colors.text} rounded-lg transition-colors border ${colors.border} text-sm`}
          title="Download TXT (.txt)"
        >
          <FileCode className="w-4 h-4" />
          TXT
        </button>
      )}
    </div>
  );
}

export default FormatDownloadButtons;
