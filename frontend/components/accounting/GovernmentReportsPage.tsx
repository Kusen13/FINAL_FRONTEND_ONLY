import { useState, useEffect } from 'react';
import { FileText, Calendar, CheckCircle, AlertCircle, Download, ChevronLeft, ChevronRight, Clock, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import {
  calculateEmployeeContributions,
  calculateSummary,
  generateSSSR3Report,
  generateSSSContributionList,
  generatePhilHealthRF1,
  generatePhilHealthContributionList,
  generatePagibigM11,
  generatePagibigContributionList,
  generateBIR1601C,
  generateBIRAlphalist,
  generateSSSR3PDF,
  generatePhilHealthRF1PDF,
  generatePagibigM11PDF,
  generateBIR1601CPDF,
  generateSSSContributionCSV,
  generatePhilHealthContributionCSV,
  generatePagibigContributionCSV,
  generateBIR1601CTXT,
  generateBIRAlphalistTXT,
  generateSSSR3PDFBlob,
  generatePhilHealthRF1PDFBlob,
  generatePagibigM11PDFBlob,
  generateBIR1601CPDFBlob,
  getSSSContributionCSVContent,
  getPhilHealthContributionCSVContent,
  getPagibigContributionCSVContent,
  getBIR1601CTXTContent,
  getBIRAlphalistTXTContent,
  formatCurrency,
  getAvailablePeriods,
  type GovernmentReportSummary
} from '../../utils/governmentReportGenerator';
import {
  getOrCreateSubmissionStatus,
  recordReportGeneration,
  markAgencyAsSubmitted,
  unmarkAgencyAsSubmitted,
  getDeadlineStatus,
  formatDeadline,
  getLastGeneratedReport,
  isPeriodOverdue,
  type PeriodSubmissionStatus
} from '../../utils/governmentReportHistoryStorage';
import GovernmentReportPreviewModal from './GovernmentReportPreviewModal';
import GovernmentPDFPreviewModal from './GovernmentPDFPreviewModal';
import GovernmentCSVPreviewModal from './GovernmentCSVPreviewModal';
import GovernmentTXTPreviewModal from './GovernmentTXTPreviewModal';
import FormatDownloadButtons from './FormatDownloadButtons';

interface EmployeeContribution {
  employeeId: string;
  employeeName: string;
  firstName: string;
  lastName: string;
  middleName: string;
  tin: string;
  sssNumber: string;
  philHealthNumber: string;
  pagibigNumber: string;
  basicSalary: number;
  grossCompensation: number;
  taxableIncome: number;
  sssEmployee: number;
  sssEmployer: number;
  sssEC: number;
  sssTotal: number;
  philHealthEmployee: number;
  philHealthEmployer: number;
  philHealthTotal: number;
  pagibigEmployee: number;
  pagibigEmployer: number;
  pagibigTotal: number;
  taxWithheld: number;
}

function GovernmentReportsPage() {
  const [summary, setSummary] = useState<GovernmentReportSummary | null>(null);
  const [contributions, setContributions] = useState<EmployeeContribution[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('current');
  const [availablePeriods, setAvailablePeriods] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [periodStatus, setPeriodStatus] = useState<PeriodSubmissionStatus | null>(null);
  
  // Excel Preview Modal State
  const [previewModal, setPreviewModal] = useState<{
    isOpen: boolean;
    reportType: string;
    reportName: string;
    generator: () => void;
    columns: any[];
    summaryData: any;
  }>({
    isOpen: false,
    reportType: '',
    reportName: '',
    generator: () => {},
    columns: [],
    summaryData: {}
  });

  // PDF Preview Modal State
  const [pdfPreviewModal, setPdfPreviewModal] = useState<{
    isOpen: boolean;
    reportName: string;
    period: string;
    pdfBlobUrl: string;
    downloadFn: () => void;
  }>({
    isOpen: false,
    reportName: '',
    period: '',
    pdfBlobUrl: '',
    downloadFn: () => {}
  });

  // CSV Preview Modal State
  const [csvPreviewModal, setCsvPreviewModal] = useState<{
    isOpen: boolean;
    reportName: string;
    period: string;
    csvContent: string;
    downloadFn: () => void;
  }>({
    isOpen: false,
    reportName: '',
    period: '',
    csvContent: '',
    downloadFn: () => {}
  });

  // TXT Preview Modal State
  const [txtPreviewModal, setTxtPreviewModal] = useState<{
    isOpen: boolean;
    reportName: string;
    period: string;
    txtContent: string;
    downloadFn: () => void;
  }>({
    isOpen: false,
    reportName: '',
    period: '',
    txtContent: '',
    downloadFn: () => {}
  });

  useEffect(() => {
    loadGovernmentData();
  }, [selectedPeriod]);

  const loadGovernmentData = () => {
    setLoading(true);
    
    const periods = getAvailablePeriods();
    setAvailablePeriods(periods);
    
    // Determine actual period to use
    let actualPeriod = selectedPeriod;
    if (selectedPeriod === 'current' && periods.length > 0) {
      actualPeriod = periods[0];
    } else if (selectedPeriod === 'all') {
      actualPeriod = 'all';
    }
    
    const contributionsData = calculateEmployeeContributions(actualPeriod);
    const summaryData = calculateSummary(contributionsData, actualPeriod);
    setContributions(contributionsData);
    setSummary(summaryData);
    
    // Load period status
    if (actualPeriod !== 'all') {
      const status = getOrCreateSubmissionStatus(actualPeriod);
      setPeriodStatus(status);
    } else {
      setPeriodStatus(null);
    }
    
    setLoading(false);
  };

  const getPeriodForDownload = (): string => {
    if (selectedPeriod === 'current' && availablePeriods.length > 0) {
      return availablePeriods[0];
    }
    return selectedPeriod;
  };

  // Period Navigation Handlers
  const handlePreviousPeriod = () => {
    const currentIndex = availablePeriods.indexOf(selectedPeriod);
    if (currentIndex > 0) {
      setSelectedPeriod(availablePeriods[currentIndex - 1]);
    }
  };

  const handleNextPeriod = () => {
    const currentIndex = availablePeriods.indexOf(selectedPeriod);
    if (currentIndex < availablePeriods.length - 1 && currentIndex !== -1) {
      setSelectedPeriod(availablePeriods[currentIndex + 1]);
    }
  };

  // Submission Status Handlers
  const handleToggleAgencySubmission = (agency: 'sss' | 'philhealth' | 'pagibig' | 'bir') => {
    if (!periodStatus) return;
    
    const period = getPeriodForDownload();
    const isCurrentlySubmitted = periodStatus[`${agency}Submitted` as keyof PeriodSubmissionStatus] as boolean;
    
    if (isCurrentlySubmitted) {
      unmarkAgencyAsSubmitted(period, agency);
      toast.success(`${agency.toUpperCase()} Unmarked`, {
        description: `${agency.toUpperCase()} has been unmarked as submitted for ${period}.`
      });
    } else {
      markAgencyAsSubmitted(period, agency);
      toast.success(`${agency.toUpperCase()} Submitted!`, {
        description: `${agency.toUpperCase()} has been marked as submitted for ${period}.`
      });
    }
    
    // Reload period status
    const updatedStatus = getOrCreateSubmissionStatus(period);
    setPeriodStatus(updatedStatus);
  };

  // Format last generated time
  const formatLastGenerated = (isoDate: string): string => {
    const date = new Date(isoDate);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const handleDirectDownload = (generator: () => void, formatName: string, reportName: string) => {
    try {
      generator();
      toast.success(`${reportName} Downloaded!`, {
        description: `${formatName} file has been generated successfully.`,
        duration: 3000
      });
    } catch (error) {
      toast.error('Download Failed', {
        description: `There was an error generating the ${formatName} file. Please try again.`
      });
      console.error('Report generation error:', error);
    }
  };

  const showPreview = (
    reportType: string,
    reportName: string,
    generator: () => void,
    columns: any[],
    summaryData: any
  ) => {
    setPreviewModal({
      isOpen: true,
      reportType,
      reportName,
      generator,
      columns,
      summaryData
    });
  };

  const handleConfirmDownload = () => {
    try {
      previewModal.generator();
      toast.success(`${previewModal.reportName} Downloaded!`, {
        description: 'Excel file has been generated successfully.',
        duration: 4000
      });
    } catch (error) {
      toast.error('Download Failed', {
        description: 'There was an error generating the report.'
      });
      console.error('Report generation error:', error);
    }
  };

  const showPDFPreview = (
    reportName: string,
    period: string,
    pdfBlobUrl: string,
    downloadFn: () => void
  ) => {
    setPdfPreviewModal({
      isOpen: true,
      reportName,
      period,
      pdfBlobUrl,
      downloadFn
    });
  };

  const handlePDFDownload = () => {
    try {
      pdfPreviewModal.downloadFn();
      toast.success(`${pdfPreviewModal.reportName} Downloaded!`, {
        description: 'PDF file has been generated successfully.',
        duration: 4000
      });
      // Close the preview modal after download
      setPdfPreviewModal({ ...pdfPreviewModal, isOpen: false });
    } catch (error) {
      toast.error('Download Failed', {
        description: 'There was an error generating the report.'
      });
      console.error('Report generation error:', error);
    }
  };

  const showCSVPreview = (
    reportName: string,
    period: string,
    csvContent: string,
    downloadFn: () => void
  ) => {
    setCsvPreviewModal({
      isOpen: true,
      reportName,
      period,
      csvContent,
      downloadFn
    });
  };

  const handleCSVDownload = () => {
    try {
      csvPreviewModal.downloadFn();
      toast.success(`${csvPreviewModal.reportName} Downloaded!`, {
        description: 'CSV file has been generated successfully.',
        duration: 4000
      });
      // Close the preview modal after download
      setCsvPreviewModal({ ...csvPreviewModal, isOpen: false });
    } catch (error) {
      toast.error('Download Failed', {
        description: 'There was an error generating the report.'
      });
      console.error('Report generation error:', error);
    }
  };

  const showTXTPreview = (
    reportName: string,
    period: string,
    txtContent: string,
    downloadFn: () => void
  ) => {
    setTxtPreviewModal({
      isOpen: true,
      reportName,
      period,
      txtContent,
      downloadFn
    });
  };

  const handleTXTDownload = () => {
    try {
      txtPreviewModal.downloadFn();
      toast.success(`${txtPreviewModal.reportName} Downloaded!`, {
        description: 'TXT file has been generated successfully.',
        duration: 4000
      });
      // Close the preview modal after download
      setTxtPreviewModal({ ...txtPreviewModal, isOpen: false });
    } catch (error) {
      toast.error('Download Failed', {
        description: 'There was an error generating the report.'
      });
      console.error('Report generation error:', error);
    }
  };

  // PDF Preview Handlers - Generate blob and show preview modal
  const handleSSSR3PDFPreview = () => {
    try {
      const period = getPeriodForDownload();
      const blobUrl = generateSSSR3PDFBlob(period);
      showPDFPreview(
        'SSS Form R3 - Collection List',
        period,
        blobUrl,
        () => generateSSSR3PDF(period)
      );
    } catch (error) {
      toast.error('Preview Failed', {
        description: 'Unable to generate PDF preview. Please try again.'
      });
      console.error('PDF preview error:', error);
    }
  };

  const handlePhilHealthRF1PDFPreview = () => {
    try {
      const period = getPeriodForDownload();
      const blobUrl = generatePhilHealthRF1PDFBlob(period);
      showPDFPreview(
        'PhilHealth Form RF-1 - Remittance Form',
        period,
        blobUrl,
        () => generatePhilHealthRF1PDF(period)
      );
    } catch (error) {
      toast.error('Preview Failed', {
        description: 'Unable to generate PDF preview. Please try again.'
      });
      console.error('PDF preview error:', error);
    }
  };

  const handlePagibigM11PDFPreview = () => {
    try {
      const period = getPeriodForDownload();
      const blobUrl = generatePagibigM11PDFBlob(period);
      showPDFPreview(
        'Pag-IBIG Form M1-1 - MCRF',
        period,
        blobUrl,
        () => generatePagibigM11PDF(period)
      );
    } catch (error) {
      toast.error('Preview Failed', {
        description: 'Unable to generate PDF preview. Please try again.'
      });
      console.error('PDF preview error:', error);
    }
  };

  const handleBIR1601CPDFPreview = () => {
    try {
      const period = getPeriodForDownload();
      const blobUrl = generateBIR1601CPDFBlob(period);
      showPDFPreview(
        'BIR Form 1601-C - Monthly Remittance',
        period,
        blobUrl,
        () => generateBIR1601CPDF(period)
      );
    } catch (error) {
      toast.error('Preview Failed', {
        description: 'Unable to generate PDF preview. Please try again.'
      });
      console.error('PDF preview error:', error);
    }
  };

  // SSS Reports Preview Handlers
  const handleSSSR3Preview = () => {
    showPreview(
      'SSS Form R3 - Remittance Report',
      'SSS Form R3',
      () => generateSSSR3Report(getPeriodForDownload()),
      [
        { header: 'SSS Number', key: 'sssNumber' },
        { header: 'Last Name', key: 'lastName' },
        { header: 'First Name', key: 'firstName' },
        { header: 'Middle Name', key: 'middleName' },
        { header: 'Monthly Salary Credit', key: 'basicSalary', format: (v: number) => v.toFixed(2) },
        { header: 'Employee Contribution', key: 'sssEmployee', format: (v: number) => v.toFixed(2) },
        { header: 'Employer Contribution', key: 'sssEmployer', format: (v: number) => v.toFixed(2) },
        { header: 'EC', key: 'sssEC', format: (v: number) => v.toFixed(2) },
        { header: 'Total', key: 'sssTotal', format: (v: number) => v.toFixed(2) }
      ],
      {
        employeeTotal: summary?.sssEmployeeTotal || 0,
        employerTotal: summary?.sssEmployerTotal || 0,
        grandTotal: summary?.sssGrandTotal || 0,
        additionalInfo: [
          { label: 'EC (Employer Compensation)', value: formatCurrency(summary?.sssECTotal || 0) }
        ]
      }
    );
  };

  const handleSSSContributionListPreview = () => {
    showPreview(
      'SSS Contribution List',
      'SSS Contribution List',
      () => generateSSSContributionList(getPeriodForDownload()),
      [
        { header: 'SSS Number', key: 'sssNumber' },
        { header: 'Employee Name', key: 'employeeName' },
        { header: 'Monthly Salary Credit', key: 'basicSalary', format: (v: number) => v.toFixed(2) },
        { header: 'Employee Share', key: 'sssEmployee', format: (v: number) => v.toFixed(2) },
        { header: 'Employer Share', key: 'sssEmployer', format: (v: number) => v.toFixed(2) },
        { header: 'EC', key: 'sssEC', format: (v: number) => v.toFixed(2) },
        { header: 'Total', key: 'sssTotal', format: (v: number) => v.toFixed(2) }
      ],
      {
        employeeTotal: summary?.sssEmployeeTotal || 0,
        employerTotal: summary?.sssEmployerTotal || 0,
        grandTotal: summary?.sssGrandTotal || 0
      }
    );
  };

  // PhilHealth Reports Preview Handlers
  const handlePhilHealthRF1Preview = () => {
    showPreview(
      'PhilHealth Form RF1 - Remittance Form',
      'PhilHealth RF1',
      () => generatePhilHealthRF1(getPeriodForDownload()),
      [
        { header: 'PhilHealth Number', key: 'philHealthNumber' },
        { header: 'Last Name', key: 'lastName' },
        { header: 'First Name', key: 'firstName' },
        { header: 'Middle Name', key: 'middleName' },
        { header: 'Monthly Basic Salary', key: 'basicSalary', format: (v: number) => v.toFixed(2) },
        { header: 'Employee Premium', key: 'philHealthEmployee', format: (v: number) => v.toFixed(2) },
        { header: 'Employer Premium', key: 'philHealthEmployer', format: (v: number) => v.toFixed(2) },
        { header: 'Total Premium', key: 'philHealthTotal', format: (v: number) => v.toFixed(2) }
      ],
      {
        employeeTotal: summary?.philHealthEmployeeTotal || 0,
        employerTotal: summary?.philHealthEmployerTotal || 0,
        grandTotal: summary?.philHealthGrandTotal || 0
      }
    );
  };

  const handlePhilHealthContributionListPreview = () => {
    showPreview(
      'PhilHealth Contribution List',
      'PhilHealth Contribution List',
      () => generatePhilHealthContributionList(getPeriodForDownload()),
      [
        { header: 'PhilHealth Number', key: 'philHealthNumber' },
        { header: 'Employee Name', key: 'employeeName' },
        { header: 'Monthly Salary', key: 'basicSalary', format: (v: number) => v.toFixed(2) },
        { header: 'Employee Premium', key: 'philHealthEmployee', format: (v: number) => v.toFixed(2) },
        { header: 'Employer Premium', key: 'philHealthEmployer', format: (v: number) => v.toFixed(2) },
        { header: 'Total Premium', key: 'philHealthTotal', format: (v: number) => v.toFixed(2) }
      ],
      {
        employeeTotal: summary?.philHealthEmployeeTotal || 0,
        employerTotal: summary?.philHealthEmployerTotal || 0,
        grandTotal: summary?.philHealthGrandTotal || 0
      }
    );
  };

  // Pag-IBIG Reports Preview Handlers
  const handlePagibigM11Preview = () => {
    showPreview(
      'Pag-IBIG Form M1-1 (MCRF)',
      'Pag-IBIG Form M1-1',
      () => generatePagibigM11(getPeriodForDownload()),
      [
        { header: 'Pag-IBIG MID Number', key: 'pagibigNumber' },
        { header: 'Last Name', key: 'lastName' },
        { header: 'First Name', key: 'firstName' },
        { header: 'Middle Name', key: 'middleName' },
        { header: 'Monthly Compensation', key: 'basicSalary', format: (v: number) => v.toFixed(2) },
        { header: 'Employee Contribution', key: 'pagibigEmployee', format: (v: number) => v.toFixed(2) },
        { header: 'Employer Contribution', key: 'pagibigEmployer', format: (v: number) => v.toFixed(2) },
        { header: 'Total Contribution', key: 'pagibigTotal', format: (v: number) => v.toFixed(2) }
      ],
      {
        employeeTotal: summary?.pagibigEmployeeTotal || 0,
        employerTotal: summary?.pagibigEmployerTotal || 0,
        grandTotal: summary?.pagibigGrandTotal || 0
      }
    );
  };

  const handlePagibigContributionListPreview = () => {
    showPreview(
      'Pag-IBIG Contribution List',
      'Pag-IBIG Contribution List',
      () => generatePagibigContributionList(getPeriodForDownload()),
      [
        { header: 'Pag-IBIG MID', key: 'pagibigNumber' },
        { header: 'Employee Name', key: 'employeeName' },
        { header: 'Monthly Compensation', key: 'basicSalary', format: (v: number) => v.toFixed(2) },
        { header: 'Employee Contribution', key: 'pagibigEmployee', format: (v: number) => v.toFixed(2) },
        { header: 'Employer Contribution', key: 'pagibigEmployer', format: (v: number) => v.toFixed(2) },
        { header: 'Total Contribution', key: 'pagibigTotal', format: (v: number) => v.toFixed(2) }
      ],
      {
        employeeTotal: summary?.pagibigEmployeeTotal || 0,
        employerTotal: summary?.pagibigEmployerTotal || 0,
        grandTotal: summary?.pagibigGrandTotal || 0
      }
    );
  };

  // BIR Reports Preview Handlers
  const handleBIR1601CPreview = () => {
    showPreview(
      'BIR Form 1601-C - Monthly Remittance',
      'BIR Form 1601-C',
      () => generateBIR1601C(getPeriodForDownload()),
      [
        { header: 'TIN', key: 'tin' },
        { header: 'Employee Name', key: 'employeeName' },
        { header: 'Gross Compensation', key: 'grossCompensation', format: (v: number) => v.toFixed(2) },
        { header: 'Tax Withheld', key: 'taxWithheld', format: (v: number) => v.toFixed(2) }
      ],
      {
        employeeTotal: 0,
        employerTotal: summary?.taxWithheldTotal || 0,
        grandTotal: summary?.taxWithheldTotal || 0,
        additionalInfo: [
          { label: 'Total Compensation', value: formatCurrency(summary?.grossCompensationTotal || 0) }
        ]
      }
    );
  };

  const handleBIRAlphalistPreview = () => {
    showPreview(
      'BIR Alphalist of Employees (Annual)',
      'BIR Alphalist',
      () => generateBIRAlphalist(getPeriodForDownload()),
      [
        { header: 'TIN', key: 'tin' },
        { header: 'Last Name', key: 'lastName' },
        { header: 'First Name', key: 'firstName' },
        { header: 'Gross Compensation', key: 'grossCompensation', format: (v: number) => v.toFixed(2) },
        { header: 'SSS', key: 'sssEmployee', format: (v: number) => v.toFixed(2) },
        { header: 'PhilHealth', key: 'philHealthEmployee', format: (v: number) => v.toFixed(2) },
        { header: 'Pag-IBIG', key: 'pagibigEmployee', format: (v: number) => v.toFixed(2) },
        { header: 'Tax Withheld', key: 'taxWithheld', format: (v: number) => v.toFixed(2) }
      ],
      {
        employeeTotal: 0,
        employerTotal: summary?.taxWithheldTotal || 0,
        grandTotal: summary?.taxWithheldTotal || 0
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-white mb-2">Government Reports</h2>
        <p className="text-gray-400">Generate compliance reports for SSS, PhilHealth, Pag-IBIG, and BIR</p>
      </div>

      {/* Period Selector */}
      <div className="dashboard-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-blue-400" />
            <h3 className="text-white">Reporting Period</h3>
          </div>
          <div className="flex items-center gap-3">
            {selectedPeriod !== 'all' && selectedPeriod !== 'current' && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePreviousPeriod}
                  disabled={availablePeriods.indexOf(selectedPeriod) <= 0}
                  className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  title="Previous Period"
                >
                  <ChevronLeft className="w-4 h-4 text-gray-300" />
                </button>
                <button
                  onClick={handleNextPeriod}
                  disabled={availablePeriods.indexOf(selectedPeriod) >= availablePeriods.length - 1}
                  className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  title="Next Period"
                >
                  <ChevronRight className="w-4 h-4 text-gray-300" />
                </button>
              </div>
            )}
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="current">Current Period</option>
              {availablePeriods.map(period => (
                <option key={period} value={period}>{period}</option>
              ))}
              <option value="all">All Periods</option>
            </select>
          </div>
        </div>
      </div>

      {/* Deadline Warning Banner */}
      {periodStatus && selectedPeriod !== 'all' && selectedPeriod !== 'current' && availablePeriods.length > 0 && (() => {
        const period = getPeriodForDownload();
        const deadlineInfo = getDeadlineStatus(period);
        const deadline = formatDeadline(period);
        
        let bgColor = 'from-green-500/10 to-green-600/5';
        let borderColor = 'border-green-500/20';
        let textColor = 'text-green-400';
        let iconColor = 'text-green-400';
        
        if (deadlineInfo.statusColor === 'red') {
          bgColor = 'from-red-500/10 to-red-600/5';
          borderColor = 'border-red-500/20';
          textColor = 'text-red-400';
          iconColor = 'text-red-400';
        } else if (deadlineInfo.statusColor === 'orange') {
          bgColor = 'from-orange-500/10 to-orange-600/5';
          borderColor = 'border-orange-500/20';
          textColor = 'text-orange-400';
          iconColor = 'text-orange-400';
        } else if (deadlineInfo.statusColor === 'yellow') {
          bgColor = 'from-yellow-500/10 to-yellow-600/5';
          borderColor = 'border-yellow-500/20';
          textColor = 'text-yellow-400';
          iconColor = 'text-yellow-400';
        }
        
        return (
          <div className={`dashboard-card bg-gradient-to-br ${bgColor} ${borderColor}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock className={`w-6 h-6 ${iconColor}`} />
                <div>
                  <h3 className={`${textColor} text-lg mb-1`}>
                    {deadlineInfo.icon} Submission Deadline: {deadline}
                  </h3>
                  <p className="text-gray-400 text-sm">{deadlineInfo.statusText}</p>
                </div>
              </div>
              {periodStatus.lastGenerated && (
                <div className="text-right">
                  <p className="text-gray-400 text-xs mb-1">Last Generated</p>
                  <p className="text-white text-sm">{formatLastGenerated(periodStatus.lastGenerated)}</p>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* No Payroll Data State */}
      {availablePeriods.length === 0 && selectedPeriod === 'current' && (
        <div className="dashboard-card bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-500/20 rounded-lg">
              <AlertCircle className="w-8 h-8 text-blue-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-blue-400 text-lg mb-2">No Payroll Data Available</h3>
              <p className="text-gray-400 text-sm mb-3">
                Government reports are generated from actual payroll records. To see reports, please complete the following steps:
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-xs font-bold">1</div>
                  <p className="text-gray-300">Create attendance records for all employees (Cutoff 1: Day 1-15, Cutoff 2: Day 16-31)</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-xs font-bold">2</div>
                  <p className="text-gray-300">Process payroll in <span className="text-blue-400">Accounting → Payroll Summary</span></p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-xs font-bold">3</div>
                  <p className="text-gray-300">Release payslips to employees</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-xs font-bold">4</div>
                  <p className="text-gray-300">Return here to generate government reports</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submission Status Tracking */}
      {periodStatus && selectedPeriod !== 'all' && selectedPeriod !== 'current' && availablePeriods.length > 0 && (
        <div className="dashboard-card">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle className="w-5 h-5 text-purple-400" />
            <h3 className="text-white">Submission Status</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* SSS Status */}
            <div 
              className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
                periodStatus.sssSubmitted 
                  ? 'bg-blue-500/10 border-blue-500/50' 
                  : 'bg-gray-800/50 border-gray-700 hover:border-blue-500/30'
              }`}
              onClick={() => handleToggleAgencySubmission('sss')}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white text-sm font-medium">SSS</h4>
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                  periodStatus.sssSubmitted 
                    ? 'bg-blue-500 border-blue-500' 
                    : 'border-gray-600'
                }`}>
                  {periodStatus.sssSubmitted && (
                    <CheckCircle className="w-4 h-4 text-white" />
                  )}
                </div>
              </div>
              <p className="text-gray-400 text-xs">
                {periodStatus.sssSubmitted ? 'Submitted' : 'Not yet submitted'}
              </p>
              {periodStatus.sssSubmittedDate && (
                <p className="text-blue-400 text-xs mt-1">
                  {formatLastGenerated(periodStatus.sssSubmittedDate)}
                </p>
              )}
            </div>

            {/* PhilHealth Status */}
            <div 
              className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
                periodStatus.philHealthSubmitted 
                  ? 'bg-green-500/10 border-green-500/50' 
                  : 'bg-gray-800/50 border-gray-700 hover:border-green-500/30'
              }`}
              onClick={() => handleToggleAgencySubmission('philhealth')}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white text-sm font-medium">PhilHealth</h4>
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                  periodStatus.philHealthSubmitted 
                    ? 'bg-green-500 border-green-500' 
                    : 'border-gray-600'
                }`}>
                  {periodStatus.philHealthSubmitted && (
                    <CheckCircle className="w-4 h-4 text-white" />
                  )}
                </div>
              </div>
              <p className="text-gray-400 text-xs">
                {periodStatus.philHealthSubmitted ? 'Submitted' : 'Not yet submitted'}
              </p>
              {periodStatus.philHealthSubmittedDate && (
                <p className="text-green-400 text-xs mt-1">
                  {formatLastGenerated(periodStatus.philHealthSubmittedDate)}
                </p>
              )}
            </div>

            {/* Pag-IBIG Status */}
            <div 
              className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
                periodStatus.pagibigSubmitted 
                  ? 'bg-yellow-500/10 border-yellow-500/50' 
                  : 'bg-gray-800/50 border-gray-700 hover:border-yellow-500/30'
              }`}
              onClick={() => handleToggleAgencySubmission('pagibig')}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white text-sm font-medium">Pag-IBIG</h4>
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                  periodStatus.pagibigSubmitted 
                    ? 'bg-yellow-500 border-yellow-500' 
                    : 'border-gray-600'
                }`}>
                  {periodStatus.pagibigSubmitted && (
                    <CheckCircle className="w-4 h-4 text-white" />
                  )}
                </div>
              </div>
              <p className="text-gray-400 text-xs">
                {periodStatus.pagibigSubmitted ? 'Submitted' : 'Not yet submitted'}
              </p>
              {periodStatus.pagibigSubmittedDate && (
                <p className="text-yellow-400 text-xs mt-1">
                  {formatLastGenerated(periodStatus.pagibigSubmittedDate)}
                </p>
              )}
            </div>

            {/* BIR Status */}
            <div 
              className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
                periodStatus.birSubmitted 
                  ? 'bg-red-500/10 border-red-500/50' 
                  : 'bg-gray-800/50 border-gray-700 hover:border-red-500/30'
              }`}
              onClick={() => handleToggleAgencySubmission('bir')}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white text-sm font-medium">BIR</h4>
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                  periodStatus.birSubmitted 
                    ? 'bg-red-500 border-red-500' 
                    : 'border-gray-600'
                }`}>
                  {periodStatus.birSubmitted && (
                    <CheckCircle className="w-4 h-4 text-white" />
                  )}
                </div>
              </div>
              <p className="text-gray-400 text-xs">
                {periodStatus.birSubmitted ? 'Submitted' : 'Not yet submitted'}
              </p>
              {periodStatus.birSubmittedDate && (
                <p className="text-red-400 text-xs mt-1">
                  {formatLastGenerated(periodStatus.birSubmittedDate)}
                </p>
              )}
            </div>
          </div>

          {/* Overall Status Message */}
          <div className="mt-4 p-3 bg-gray-800/50 rounded-lg">
            {periodStatus.status === 'submitted' ? (
              <p className="text-green-400 text-sm">✓ All agencies submitted for this period</p>
            ) : (
              <p className="text-gray-400 text-sm">
                Click on each agency card to mark as submitted
              </p>
            )}
          </div>
        </div>
      )}

      {/* Summary Cards */}
      {summary && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="dashboard-card bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white text-sm">SSS Total</h4>
                <FileText className="w-5 h-5 text-blue-400" />
              </div>
              <p className="text-3xl text-blue-400 mb-1">{formatCurrency(summary.sssGrandTotal)}</p>
              <p className="text-gray-400 text-sm">Employee + Employer</p>
            </div>

            <div className="dashboard-card bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white text-sm">PhilHealth Total</h4>
                <FileText className="w-5 h-5 text-green-400" />
              </div>
              <p className="text-3xl text-green-400 mb-1">{formatCurrency(summary.philHealthGrandTotal)}</p>
              <p className="text-gray-400 text-sm">Employee + Employer</p>
            </div>

            <div className="dashboard-card bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 border-yellow-500/20">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white text-sm">Pag-IBIG Total</h4>
                <FileText className="w-5 h-5 text-yellow-400" />
              </div>
              <p className="text-3xl text-yellow-400 mb-1">{formatCurrency(summary.pagibigGrandTotal)}</p>
              <p className="text-gray-400 text-sm">Employee + Employer</p>
            </div>

            <div className="dashboard-card bg-gradient-to-br from-red-500/10 to-red-600/5 border-red-500/20">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white text-sm">Withholding Tax</h4>
                <FileText className="w-5 h-5 text-red-400" />
              </div>
              <p className="text-3xl text-red-400 mb-1">{formatCurrency(summary.taxWithheldTotal)}</p>
              <p className="text-gray-400 text-sm">Total tax withheld</p>
            </div>
          </div>

          {/* Employee Count */}
          <div className="dashboard-card bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-gray-400 text-sm mb-1">Total Employees in Report</h4>
                <p className="text-3xl text-purple-400">{summary.employeeCount}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-purple-400" />
            </div>
          </div>
        </>
      )}

      {/* SSS Reports */}
      <div className="dashboard-card">
        <div className="flex items-center gap-3 mb-4">
          <FileText className="w-6 h-6 text-blue-400" />
          <h3 className="text-white">SSS Reports</h3>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h4 className="text-white mb-1">SSS Form R3 - Remittance Report</h4>
                <p className="text-gray-400 text-sm mb-2">Monthly contribution report for all employees</p>
                <p className="text-xs text-gray-500">✓ Available in Excel & PDF formats</p>
              </div>
              <FormatDownloadButtons
                color="blue"
                onExcelClick={handleSSSR3Preview}
                onPDFClick={handleSSSR3PDFPreview}
              />
            </div>

            {summary && (
              <div className="grid grid-cols-3 gap-4 p-3 bg-gray-900/50 rounded">
                <div>
                  <p className="text-gray-400 text-xs mb-1">Employee Share</p>
                  <p className="text-white">{formatCurrency(summary.sssEmployeeTotal)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Employer Share</p>
                  <p className="text-white">{formatCurrency(summary.sssEmployerTotal)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Total Remittance</p>
                  <p className="text-blue-400">{formatCurrency(summary.sssGrandTotal)}</p>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h4 className="text-white mb-1">SSS Contribution List</h4>
                <p className="text-gray-400 text-sm mb-2">Detailed per-employee breakdown</p>
                <p className="text-xs text-gray-500">✓ Available in Excel & CSV formats</p>
              </div>
              <FormatDownloadButtons
                color="blue"
                onExcelClick={handleSSSContributionListPreview}
                onCSVClick={() => {
                  const period = getPeriodForDownload();
                  const csvContent = getSSSContributionCSVContent(period);
                  showCSVPreview(
                    'SSS Contribution List',
                    period,
                    csvContent,
                    () => generateSSSContributionCSV(period)
                  );
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* PhilHealth Reports */}
      <div className="dashboard-card">
        <div className="flex items-center gap-3 mb-4">
          <FileText className="w-6 h-6 text-green-400" />
          <h3 className="text-white">PhilHealth Reports</h3>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h4 className="text-white mb-1">PhilHealth Form RF1 - Remittance Form</h4>
                <p className="text-gray-400 text-sm mb-2">Monthly premium contribution report</p>
                <p className="text-xs text-gray-500">✓ Available in Excel & PDF formats</p>
              </div>
              <FormatDownloadButtons
                color="green"
                onExcelClick={handlePhilHealthRF1Preview}
                onPDFClick={handlePhilHealthRF1PDFPreview}
              />
            </div>

            {summary && (
              <div className="grid grid-cols-3 gap-4 p-3 bg-gray-900/50 rounded">
                <div>
                  <p className="text-gray-400 text-xs mb-1">Employee Share</p>
                  <p className="text-white">{formatCurrency(summary.philHealthEmployeeTotal)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Employer Share</p>
                  <p className="text-white">{formatCurrency(summary.philHealthEmployerTotal)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Total Remittance</p>
                  <p className="text-green-400">{formatCurrency(summary.philHealthGrandTotal)}</p>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h4 className="text-white mb-1">PhilHealth Contribution List</h4>
                <p className="text-gray-400 text-sm mb-2">Employee contribution breakdown</p>
                <p className="text-xs text-gray-500">✓ Available in Excel & CSV formats</p>
              </div>
              <FormatDownloadButtons
                color="green"
                onExcelClick={handlePhilHealthContributionListPreview}
                onCSVClick={() => {
                  const period = getPeriodForDownload();
                  const csvContent = getPhilHealthContributionCSVContent(period);
                  showCSVPreview(
                    'PhilHealth Contribution List',
                    period,
                    csvContent,
                    () => generatePhilHealthContributionCSV(period)
                  );
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Pag-IBIG Reports */}
      <div className="dashboard-card">
        <div className="flex items-center gap-3 mb-4">
          <FileText className="w-6 h-6 text-yellow-400" />
          <h3 className="text-white">Pag-IBIG Reports</h3>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h4 className="text-white mb-1">Pag-IBIG Form M1-1 - MCRF</h4>
                <p className="text-gray-400 text-sm mb-2">Member Contribution Remittance Form</p>
                <p className="text-xs text-gray-500">✓ Available in Excel & PDF formats</p>
              </div>
              <FormatDownloadButtons
                color="yellow"
                onExcelClick={handlePagibigM11Preview}
                onPDFClick={handlePagibigM11PDFPreview}
              />
            </div>

            {summary && (
              <div className="grid grid-cols-3 gap-4 p-3 bg-gray-900/50 rounded">
                <div>
                  <p className="text-gray-400 text-xs mb-1">Employee Share</p>
                  <p className="text-white">{formatCurrency(summary.pagibigEmployeeTotal)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Employer Share</p>
                  <p className="text-white">{formatCurrency(summary.pagibigEmployerTotal)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Total Remittance</p>
                  <p className="text-yellow-400">{formatCurrency(summary.pagibigGrandTotal)}</p>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h4 className="text-white mb-1">Pag-IBIG Contribution List</h4>
                <p className="text-gray-400 text-sm mb-2">Employee contribution breakdown</p>
                <p className="text-xs text-gray-500">✓ Available in Excel & CSV formats</p>
              </div>
              <FormatDownloadButtons
                color="yellow"
                onExcelClick={handlePagibigContributionListPreview}
                onCSVClick={() => {
                  const period = getPeriodForDownload();
                  const csvContent = getPagibigContributionCSVContent(period);
                  showCSVPreview(
                    'Pag-IBIG Contribution List',
                    period,
                    csvContent,
                    () => generatePagibigContributionCSV(period)
                  );
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* BIR Reports */}
      <div className="dashboard-card">
        <div className="flex items-center gap-3 mb-4">
          <FileText className="w-6 h-6 text-red-400" />
          <h3 className="text-white">BIR Reports (Withholding Tax)</h3>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h4 className="text-white mb-1">BIR Form 1601-C - Monthly Remittance</h4>
                <p className="text-gray-400 text-sm mb-2">Withholding tax on compensation</p>
                <p className="text-xs text-gray-500">✓ Available in Excel, PDF & TXT formats</p>
              </div>
              <FormatDownloadButtons
                color="red"
                onExcelClick={handleBIR1601CPreview}
                onPDFClick={handleBIR1601CPDFPreview}
                onTXTClick={() => {
                  const period = getPeriodForDownload();
                  const txtContent = getBIR1601CTXTContent(period);
                  showTXTPreview(
                    'BIR Form 1601-C - Monthly Remittance',
                    period,
                    txtContent,
                    () => generateBIR1601CTXT(period)
                  );
                }}
              />
            </div>

            {summary && (
              <div className="grid grid-cols-2 gap-4 p-3 bg-gray-900/50 rounded">
                <div>
                  <p className="text-gray-400 text-xs mb-1">Total Tax Withheld</p>
                  <p className="text-white">{formatCurrency(summary.taxWithheldTotal)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Number of Employees</p>
                  <p className="text-red-400">{summary.employeeCount}</p>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h4 className="text-white mb-1">Alphalist of Employees (Annual)</h4>
                <p className="text-gray-400 text-sm mb-2">Year-end tax reporting (January submission)</p>
                <p className="text-xs text-gray-500">✓ Available in Excel & TXT formats</p>
              </div>
              <FormatDownloadButtons
                color="red"
                onExcelClick={handleBIRAlphalistPreview}
                onTXTClick={() => {
                  const period = getPeriodForDownload();
                  const txtContent = getBIRAlphalistTXTContent(period);
                  showTXTPreview(
                    'BIR Alphalist of Employees (Annual)',
                    period,
                    txtContent,
                    () => generateBIRAlphalistTXT(period)
                  );
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Remittance Deadlines & Guidelines */}
      <div className="dashboard-card bg-gradient-to-br from-orange-500/10 to-orange-600/5 border-orange-500/20">
        <div className="flex items-center gap-3 mb-4">
          <AlertCircle className="w-6 h-6 text-orange-400" />
          <h3 className="text-white">Remittance Deadlines & Important Notes</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="p-3 bg-gray-800/50 rounded-lg">
            <h4 className="text-white text-sm mb-2">SSS</h4>
            <p className="text-gray-400 text-sm">Due: Last day of the month following the applicable month</p>
            <p className="text-xs text-gray-500 mt-1">Online filing via SSS Business Portal</p>
          </div>

          <div className="p-3 bg-gray-800/50 rounded-lg">
            <h4 className="text-white text-sm mb-2">PhilHealth</h4>
            <p className="text-gray-400 text-sm">Due: Last day of the month following the applicable month</p>
            <p className="text-xs text-gray-500 mt-1">Submit via PhilHealth Member Portal</p>
          </div>

          <div className="p-3 bg-gray-800/50 rounded-lg">
            <h4 className="text-white text-sm mb-2">Pag-IBIG</h4>
            <p className="text-gray-400 text-sm">Due: 10th day of the month following the applicable month</p>
            <p className="text-xs text-gray-500 mt-1">Virtual Pag-IBIG online submission available</p>
          </div>

          <div className="p-3 bg-gray-800/50 rounded-lg">
            <h4 className="text-white text-sm mb-2">BIR (Withholding Tax)</h4>
            <p className="text-gray-400 text-sm">Due: 10th day of the month following the applicable month</p>
            <p className="text-xs text-gray-500 mt-1">eFPS (Electronic Filing and Payment System) required</p>
          </div>
        </div>

        <div className="p-3 bg-gray-900/50 rounded-lg border border-orange-500/30">
          <h4 className="text-orange-400 text-sm mb-2">⚠️ Important Reminders:</h4>
          <ul className="text-gray-400 text-sm space-y-1">
            <li>• All reports use actual employee data from payroll records</li>
            <li>• Ensure employee government numbers (SSS, PhilHealth, Pag-IBIG, TIN) are updated</li>
            <li>• Late remittances are subject to penalties and surcharges</li>
            <li>• Keep copies of all reports for audit purposes (minimum 3 years)</li>
            <li>• Verify totals before submitting to government agencies</li>
          </ul>
        </div>
      </div>

      {/* Preview Modal */}
      <GovernmentReportPreviewModal
        isOpen={previewModal.isOpen}
        reportType={previewModal.reportType}
        reportName={previewModal.reportName}
        period={getPeriodForDownload()}
        data={contributions}
        columns={previewModal.columns}
        summary={previewModal.summaryData}
        onConfirmDownload={handleConfirmDownload}
        onClose={() => setPreviewModal({ ...previewModal, isOpen: false })}
      />

      {/* PDF Preview Modal */}
      <GovernmentPDFPreviewModal
        isOpen={pdfPreviewModal.isOpen}
        reportName={pdfPreviewModal.reportName}
        period={getPeriodForDownload()}
        pdfBlobUrl={pdfPreviewModal.pdfBlobUrl}
        onConfirmDownload={handlePDFDownload}
        onClose={() => setPdfPreviewModal({ ...pdfPreviewModal, isOpen: false })}
      />

      {/* CSV Preview Modal */}
      <GovernmentCSVPreviewModal
        isOpen={csvPreviewModal.isOpen}
        reportName={csvPreviewModal.reportName}
        period={getPeriodForDownload()}
        csvContent={csvPreviewModal.csvContent}
        onConfirmDownload={handleCSVDownload}
        onClose={() => setCsvPreviewModal({ ...csvPreviewModal, isOpen: false })}
      />

      {/* TXT Preview Modal */}
      <GovernmentTXTPreviewModal
        isOpen={txtPreviewModal.isOpen}
        reportName={txtPreviewModal.reportName}
        period={getPeriodForDownload()}
        txtContent={txtPreviewModal.txtContent}
        onConfirmDownload={handleTXTDownload}
        onClose={() => setTxtPreviewModal({ ...txtPreviewModal, isOpen: false })}
      />
    </div>
  );
}

export default GovernmentReportsPage;