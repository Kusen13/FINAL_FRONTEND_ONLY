import { useState } from 'react';
import { 
  FileText, Download, Calendar, Users, DollarSign, Clock, 
  Filter, Search, RefreshCw, X, Check, AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { useSystemDate } from '../../hooks/useSystemDate';
import HRReportPreviewModal from './HRReportPreviewModal';
import {
  getReportAvailability,
  generateEmployeeMasterList,
  generateDTRReport,
  generatePayrollRegister,
  generateSSSLoansReport,
  generatePagIbigLoansReport,
} from '../../utils/hrReportsGenerator';

interface ReportCard {
  id: string;
  title: string;
  description: string;
  category: 'payroll' | 'attendance' | 'analytics';
  icon: any;
  color: string;
  government: string;
  frequency: string;
  available: boolean;
}

function HRReportsPage() {
  const { systemDate } = useSystemDate();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const date = systemDate || new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });
  const [cutoffPeriod, setCutoffPeriod] = useState<'full' | 'first' | 'second'>('full'); // ✅ NEW: Cutoff selector
  const [isGenerating, setIsGenerating] = useState(false);
  const [showUnavailableModal, setShowUnavailableModal] = useState(false);
  const [selectedUnavailableReport, setSelectedUnavailableReport] = useState<any>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  const [previewReportId, setPreviewReportId] = useState<string>('');
  const [previewReportTitle, setPreviewReportTitle] = useState<string>('');

  // Get report availability status
  const reportAvailability = getReportAvailability();
  const availabilityMap = new Map(reportAvailability.map(r => [r.id, r]));

  // 📊 HR REPORTS - ESSENTIAL REPORTS + LOAN SUMMARIES
  const reports: ReportCard[] = [
    // ✅ AVAILABLE REPORTS
    {
      id: 'employee-masterlist',
      title: 'Employee Master List (201 Files)',
      description: 'Complete employee roster with personal and employment details',
      category: 'analytics',
      icon: Users,
      color: 'blue',
      government: 'DOLE',
      frequency: 'As needed',
      available: true,
    },
    {
      id: 'daily-attendance',
      title: 'Daily Time Record (DTR) Summary',
      description: 'Employee attendance, tardiness, and absences',
      category: 'attendance',
      icon: Clock,
      color: 'blue',
      government: 'DOLE',
      frequency: 'Daily/Monthly',
      available: true,
    },
    {
      id: 'payroll-register',
      title: 'Payroll Register',
      description: 'Complete payroll summary with gross pay, deductions, and net pay',
      category: 'payroll',
      icon: DollarSign,
      color: 'yellow',
      government: 'Internal/DOLE',
      frequency: 'Per payroll period',
      available: true,
    },
    {
      id: 'sss-loans-summary',
      title: 'SSS Loans Summary',
      description: 'Complete list of all SSS loans with payment details',
      category: 'payroll',
      icon: DollarSign,
      color: 'purple',
      government: 'SSS',
      frequency: 'As needed',
      available: true,
    },
    {
      id: 'pagibig-loans-summary',
      title: 'Pag-Ibig Loans Summary',
      description: 'Complete list of all Pag-Ibig loans with payment details',
      category: 'payroll',
      icon: DollarSign,
      color: 'teal',
      government: 'Pag-Ibig',
      frequency: 'As needed',
      available: true,
    },
  ];

  // Filter reports
  const filteredReports = reports.filter(report => {
    const matchesCategory = selectedCategory === 'all' || report.category === selectedCategory;
    const matchesSearch = report.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          report.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          report.government.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Generate report function - PREVIEW FIRST
  const handleGenerateReport = async (reportId: string) => {
    const report = reports.find(r => r.id === reportId);
    const availability = availabilityMap.get(reportId);

    // Check if report is unavailable
    if (!availability?.available) {
      setSelectedUnavailableReport(availability);
      setShowUnavailableModal(true);
      return;
    }

    setIsGenerating(true);
    
    try {
      // Calculate date range from selected month and cutoff period
      const [year, month] = selectedMonth.split('-').map(Number);
      const monthName = new Date(year, month - 1).toLocaleDateString('en-US', { month: 'long' });
      const lastDay = new Date(year, month, 0).getDate();
      
      // ✅ Calculate dates based on cutoff period
      let startDate: string;
      let endDate: string;
      let periodString: string;
      
      if (cutoffPeriod === 'first') {
        // 1st Cutoff: 1-15
        startDate = `${year}-${String(month).padStart(2, '0')}-01`;
        endDate = `${year}-${String(month).padStart(2, '0')}-15`;
        periodString = `${monthName} 1-15, ${year}`;
      } else if (cutoffPeriod === 'second') {
        // 2nd Cutoff: 16-end of month
        startDate = `${year}-${String(month).padStart(2, '0')}-16`;
        endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
        periodString = `${monthName} 16-${lastDay}, ${year}`;
      } else {
        // Full Month
        startDate = `${year}-${String(month).padStart(2, '0')}-01`;
        endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
        periodString = `${monthName} ${year}`;
      }

      let data: any;

      // Generate actual data based on report type
      console.log('📊 GENERATING REPORT:', reportId);
      
      switch (reportId) {
        case 'employee-masterlist':
          data = generateEmployeeMasterList();
          console.log('📊 EMPLOYEE MASTER LIST DATA:', {
            type: typeof data,
            isArray: Array.isArray(data),
            length: Array.isArray(data) ? data.length : 'N/A',
            data: data
          });
          break;
        
        case 'daily-attendance':
          data = generateDTRReport(startDate, endDate);
          break;
        
        case 'payroll-register':
          // ✅ Use periodString based on cutoff selection
          // Full: "January 2026" | 1st: "January 1-15, 2026" | 2nd: "January 16-31, 2026"
          data = generatePayrollRegister(periodString);
          break;
        
        case 'sss-loans-summary':
          data = generateSSSLoansReport();
          break;
        
        case 'pagibig-loans-summary':
          data = generatePagIbigLoansReport();
          break;
        
        default:
          throw new Error('Unknown report type');
      }

      // Show preview modal
      setPreviewData(data);
      setPreviewReportId(reportId);
      setPreviewReportTitle(report?.title || 'Report');
      setShowPreviewModal(true);
      
      toast.success('Report Generated!', {
        description: 'Preview your report before downloading.'
      });
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Error generating report', {
        description: 'Please try again or contact support.'
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Download report after preview
  const handleDownloadFromPreview = () => {
    const [year, month] = selectedMonth.split('-').map(Number);
    let filename: string;

    switch (previewReportId) {
      case 'employee-masterlist':
        filename = `Employee_Master_List_${selectedMonth}.csv`;
        break;
      case 'daily-attendance':
        filename = `DTR_Report_${selectedMonth}.csv`;
        break;
      case 'payroll-register':
        filename = `Payroll_Register_${selectedMonth}.csv`;
        break;
      case 'sss-loans-summary':
        filename = `SSS_Loans_Summary_${selectedMonth}.csv`;
        break;
      case 'pagibig-loans-summary':
        filename = `PagIbig_Loans_Summary_${selectedMonth}.csv`;
        break;
      default:
        filename = `HR_Report_${selectedMonth}.csv`;
    }

    downloadReport(previewData, filename);
    
    // Check if data is empty
    const isEmpty = Array.isArray(previewData) ? previewData.length === 0 : 
                    (typeof previewData === 'object' && Object.keys(previewData).length === 0);
    
    if (isEmpty) {
      toast.warning(`${previewReportTitle} - No Data`, {
        description: 'No data available for the selected period.'
      });
    } else {
      toast.success(`${previewReportTitle} Downloaded!`, {
        description: `File saved as ${filename}`
      });
    }

    setShowPreviewModal(false);
  };

  // Download report as file
  const downloadReport = (data: any, filename: string) => {
    let content: string;
    let mimeType: string;

    if (filename.endsWith('.json')) {
      content = JSON.stringify(data, null, 2);
      mimeType = 'application/json';
    } else if (filename.endsWith('.csv')) {
      // Convert to CSV with proper formatting
      if (Array.isArray(data) && data.length > 0) {
        // Format headers (convert camelCase to Title Case)
        const headers = Object.keys(data[0]).map(key => {
          // Convert camelCase to Title Case with spaces
          return key
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase())
            .trim();
        }).join(',');
        
        const rows = data.map(row => 
          Object.values(row).map(val => {
            // Handle different data types
            if (val === null || val === undefined) return '';
            if (typeof val === 'string' && (val.includes(',') || val.includes('"') || val.includes('\n'))) {
              // Escape quotes and wrap in quotes
              return `"${val.replace(/"/g, '""')}"`;
            }
            if (typeof val === 'number') {
              return val.toString();
            }
            return val;
          }).join(',')
        );
        
        // Add BOM for Excel UTF-8 support
        const BOM = '\uFEFF';
        content = BOM + [headers, ...rows].join('\n');
      } else {
        content = 'No data available for the selected period';
      }
      mimeType = 'text/csv;charset=utf-8';
    } else {
      content = JSON.stringify(data, null, 2);
      mimeType = 'text/plain';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };



  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white mb-2">HR Reports</h2>
          <p className="text-gray-400">
            Generate essential employee and payroll reports
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Month Selector */}
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-gray-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-gray-800 text-white px-4 py-2 rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none"
            >
              {Array.from({ length: 12 }, (_, i) => {
                const date = systemDate || new Date();
                const month = i + 1;
                const value = `${date.getFullYear()}-${String(month).padStart(2, '0')}`;
                const label = new Date(date.getFullYear(), i).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                return <option key={value} value={value}>{label}</option>;
              })}
            </select>
          </div>

          {/* ✅ Cutoff Period Selector */}
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-400" />
            <select
              value={cutoffPeriod}
              onChange={(e) => setCutoffPeriod(e.target.value as 'full' | 'first' | 'second')}
              className="bg-gray-800 text-white px-4 py-2 rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="full">Full Month</option>
              <option value="first">1st Cutoff (1-15)</option>
              <option value="second">2nd Cutoff (16-31)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search reports..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-800 text-white pl-10 pr-4 py-3 rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none"
          />
        </div>

      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredReports.map((report) => {
          const Icon = report.icon;
          const colorClasses = {
            blue: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
            green: 'bg-green-500/10 border-green-500/30 text-green-400',
            red: 'bg-red-500/10 border-red-500/30 text-red-400',
            yellow: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
            purple: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
            orange: 'bg-orange-500/10 border-orange-500/30 text-orange-400',
            teal: 'bg-teal-500/10 border-teal-500/30 text-teal-400',
          }[report.color];

          return (
            <div
              key={report.id}
              className={`bg-gray-800/50 border rounded-lg p-4 hover:border-gray-600 transition-all ${
                report.available ? 'border-gray-700' : 'border-red-500/30 opacity-75'
              }`}
            >
              {/* Header */}
              <div className="flex items-start gap-3 mb-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorClasses} border`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-white font-semibold text-sm mb-1 text-[14px] font-bold font-normal">{report.title}</h3>
                    {report.available ? (
                      <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                    ) : (
                      <X className="w-4 h-4 text-red-400 flex-shrink-0" />
                    )}
                  </div>
                  
                </div>
              </div>

              {/* Meta Info */}
              <div className="space-y-2 mb-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">Required by:</span>
                  <span className="text-gray-300 font-semibold">{report.government}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">Frequency:</span>
                  <span className="text-gray-300">{report.frequency}</span>
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => handleGenerateReport(report.id)}
                disabled={isGenerating}
                className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg transition-all text-sm font-medium ${
                  report.available
                    ? 'bg-gray-700 hover:bg-gray-600 text-gray-100'
                    : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                } disabled:bg-gray-700 disabled:cursor-not-allowed`}
              >
                <FileText className="w-4 h-4" />
                {isGenerating ? 'Generating...' : report.available ? 'Preview Report' : 'Not Available'}
              </button>
            </div>
          );
        })}
      </div>

      {/* No Results */}
      {filteredReports.length === 0 && (
        <div className="text-center py-12">
          <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 text-lg mb-2">No reports found</p>
          <p className="text-gray-500 text-sm">Try adjusting your search or filter</p>
        </div>
      )}

      {/* Preview Modal */}
      <HRReportPreviewModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        reportTitle={previewReportTitle}
        reportData={previewData}
        reportType={previewReportId}
        period={selectedMonth}
        onDownload={handleDownloadFromPreview}
      />

      {/* Unavailable Report Modal */}
      {showUnavailableModal && selectedUnavailableReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg max-w-md w-full p-6 border border-red-500/30">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 bg-red-500/10 rounded-lg flex items-center justify-center border border-red-500/30">
                <AlertCircle className="w-5 h-5 text-red-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-white font-semibold mb-1">Report Not Available</h3>
                <p className="text-gray-400 text-sm">{selectedUnavailableReport.title}</p>
              </div>
            </div>

            <div className="bg-gray-900/50 rounded-lg p-4 mb-4">
              <p className="text-yellow-400 text-sm font-semibold mb-2">Reason:</p>
              <p className="text-gray-300 text-sm mb-3">{selectedUnavailableReport.reason}</p>
              
              <p className="text-blue-400 text-sm font-semibold mb-2">Needs Implementation:</p>
              <p className="text-gray-300 text-sm">{selectedUnavailableReport.needsImplementation}</p>
            </div>

            <button
              onClick={() => {
                setShowUnavailableModal(false);
                setSelectedUnavailableReport(null);
              }}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 rounded-lg transition-all"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default HRReportsPage;
