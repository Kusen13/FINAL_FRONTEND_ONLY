import { useState, useEffect } from 'react';
import { Gift, Lock, Send, Eye, Download, AlertCircle, FileSpreadsheet, CheckCircle, Loader2, Calendar, Users, DollarSign, Calculator, Printer } from 'lucide-react';
import { toast } from 'sonner';
import {
  get13thMonthRecordsByYear,
  get13thMonthStatusForYear,
  update13thMonthRecord,
  deleteAll13thMonthRecordsByYear,
  get13thMonthSummary,
  ThirteenthMonthRecord
} from '../../utils/thirteenthMonthStorage';
import {
  computeBatch13thMonthPay,
  generateYearOptions,
  getDefault13thMonthYear,
  ThirteenthMonthComputationResult
} from '../../utils/thirteenthMonthComputation';
import {
  export13thMonthToExcel,
  export13thMonthToCSV,
  export13thMonthSummary
} from '../../utils/thirteenthMonthExport';
import {
  isValidYear,
  hasDuplicate13thMonth,
  getExisting13thMonthStatus
} from '../../utils/thirteenthMonthValidator';
import { getCurrentUser } from '../../utils/userStorage';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger';
import ThirteenthMonthDetailsModal from './ThirteenthMonthDetailsModal';
import { ThirteenthMonthPreviewModal } from './ThirteenthMonthPreviewModal';
import { ThirteenthMonthBulkPreviewModal } from './ThirteenthMonthBulkPreviewModal';
import { generate13thMonthSummaryPDF } from '../../utils/thirteenthMonthPrintUtils';

function ThirteenthMonthPage() {
  const [selectedYear, setSelectedYear] = useState<number>(getDefault13thMonthYear());
  const [yearOptions, setYearOptions] = useState<number[]>([]);
  const [status, setStatus] = useState<'draft' | 'computed' | 'locked' | 'released'>('draft');
  const [records, setRecords] = useState<ThirteenthMonthRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<ThirteenthMonthRecord | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showBulkPreviewModal, setShowBulkPreviewModal] = useState(false);
  
  // Loading states
  const [isComputing, setIsComputing] = useState(false);
  const [isLocking, setIsLocking] = useState(false);
  const [isReleasing, setIsReleasing] = useState(false);
  
  // Summary data
  const [summary, setSummary] = useState({
    totalEmployees: 0,
    totalPayout: 0,
    fullYearEmployees: 0,
    proratedEmployees: 0,
    averagePayout: 0
  });
  
  const user = getCurrentUser();
  
  // ✅ Initialize year options (respects system date changes)
  useEffect(() => {
    const options = generateYearOptions();
    setYearOptions(options);
    
    // ✅ Update selected year to match system date
    const defaultYear = getDefault13thMonthYear();
    setSelectedYear(defaultYear);
    
    console.log('📅 13TH MONTH PAY - YEAR OPTIONS:');
    console.log('   Default Year:', defaultYear);
    console.log('   Available Years:', options);
    
    // ✅ Listen for system date changes (same-window custom event)
    const handleSystemDateChange = () => {
      const newOptions = generateYearOptions();
      const newDefaultYear = getDefault13thMonthYear();
      setYearOptions(newOptions);
      setSelectedYear(newDefaultYear);
      
      console.log('🔄 System date changed - updating 13th Month year');
      console.log('   New Default Year:', newDefaultYear);
      console.log('   New Year Options:', newOptions);
    };
    
    // ✅ Listen for storage changes (cross-window)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'system_test_date' || e.key === 'system_test_mode_enabled') {
        handleSystemDateChange();
      }
    };
    
    window.addEventListener('systemDateChanged', handleSystemDateChange);
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('systemDateChanged', handleSystemDateChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);
  
  // Load data when year changes
  useEffect(() => {
    loadRecords();
  }, [selectedYear]);
  
  const loadRecords = () => {
    const yearRecords = get13thMonthRecordsByYear(selectedYear);
    setRecords(yearRecords);
    
    // Update status
    const yearStatus = get13thMonthStatusForYear(selectedYear);
    setStatus(yearStatus as 'draft' | 'computed' | 'locked' | 'released');
    
    // Update summary
    const summaryData = get13thMonthSummary(selectedYear);
    setSummary({
      totalEmployees: summaryData.totalEmployees,
      totalPayout: summaryData.totalPayout,
      fullYearEmployees: summaryData.fullYearEmployees,
      proratedEmployees: summaryData.proratedEmployees,
      averagePayout: summaryData.averagePayout
    });
    
    console.log(`📊 13th Month Pay loaded for ${selectedYear}:`, {
      records: yearRecords.length,
      status: yearStatus,
      totalPayout: summaryData.totalPayout
    });
  };
  
  /**
   * ✅ STAGE 1: COMPUTE 13TH MONTH PAY
   */
  const handleCompute = async () => {
    if (status !== 'draft') {
      toast.error('Cannot recompute', {
        description: `Current status is: ${status.toUpperCase()}. Delete existing records first.`
      });
      return;
    }
    
    // Validate year
    const validation = isValidYear(selectedYear);
    if (!validation.valid) {
      toast.error('Cannot compute', {
        description: validation.message
      });
      return;
    }
    
    // Show warnings if any
    if (validation.warnings && validation.warnings.length > 0) {
      const proceed = window.confirm(
        `⚠️ Warning:\n\n${validation.warnings.join('\n')}\n\nDo you want to proceed?`
      );
      if (!proceed) return;
    }
    
    // Check for existing data
    const existing = getExisting13thMonthStatus(selectedYear);
    if (existing.exists) {
      const deleteConfirm = window.confirm(
        `⚠️ 13th month pay already computed for ${selectedYear}!\n\n` +
        `Status: ${existing.status?.toUpperCase()}\n` +
        `Employees: ${existing.recordCount}\n` +
        `Total: ₱${existing.totalPayout?.toLocaleString('en-PH', { minimumFractionDigits: 2 })}\n\n` +
        `Delete and recompute?`
      );
      
      if (!deleteConfirm) return;
      
      // Delete existing records
      deleteAll13thMonthRecordsByYear(selectedYear);
      toast.info('Previous records deleted', {
        description: `Deleted ${existing.recordCount} records for ${selectedYear}`
      });
    }
    
    setIsComputing(true);
    
    try {
      console.log(`🚀 Starting 13th month computation for ${selectedYear}...`);
      
      // Run computation
      const result: ThirteenthMonthComputationResult = await computeBatch13thMonthPay(selectedYear);
      
      if (result.success) {
        // Reload data
        loadRecords();
        
        // Show success message
        toast.success('13th Month Pay Computed!', {
          description: `Processed ${result.employeesProcessed} employees. Total payout: ₱${result.totalPayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`
        });
        
        // Show warnings if any
        if (result.warnings.length > 0) {
          console.warn('⚠️ Computation warnings:', result.warnings);
          toast.warning('Computation completed with warnings', {
            description: `${result.warnings.length} warnings. Check console for details.`
          });
        }
        
        // Audit log
        if (user) {
          addAuditLog(
            user.fullName,
            user.role,
            AUDIT_ACTIONS.THIRTEENTH_MONTH_COMPUTED,
            AUDIT_MODULES.PAYROLL,
            `Computed 13th month pay for ${selectedYear}: ${result.employeesProcessed} employees, Total: ₱${result.totalPayout.toFixed(2)}`,
            { year: selectedYear, employeesProcessed: result.employeesProcessed, totalPayout: result.totalPayout }
          );
        }
      } else {
        // Show errors
        toast.error('Computation Failed', {
          description: `${result.errors.length} errors occurred. Check console for details.`
        });
        console.error('❌ Computation errors:', result.errors);
        
        // Show first few errors in alert
        if (result.errors.length > 0) {
          alert(
            '❌ Computation Errors:\n\n' +
            result.errors.slice(0, 5).join('\n') +
            (result.errors.length > 5 ? `\n\n...and ${result.errors.length - 5} more errors` : '')
          );
        }
      }
    } catch (error) {
      console.error('❌ Computation failed:', error);
      toast.error('Computation Failed', {
        description: 'An unexpected error occurred. Check console for details.'
      });
    } finally {
      setIsComputing(false);
    }
  };
  
  /**
   * ✅ STAGE 2: LOCK AMOUNTS
   */
  const handleLock = () => {
    if (status !== 'computed') {
      toast.error('Cannot lock', {
        description: `Status must be COMPUTED. Current status: ${status.toUpperCase()}`
      });
      return;
    }
    
    if (records.length === 0) {
      toast.error('No records to lock', {
        description: 'Compute 13th month pay first.'
      });
      return;
    }
    
    const confirm = window.confirm(
      `🔒 Lock 13th Month Pay for ${selectedYear}?\n\n` +
      `Employees: ${records.length}\n` +
      `Total Payout: ₱${summary.totalPayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}\n\n` +
      `You cannot edit amounts after locking. Continue?`
    );
    
    if (!confirm) return;
    
    setIsLocking(true);
    
    try {
      // Update all records to locked
      records.forEach(record => {
        update13thMonthRecord(record.id, {
          status: 'locked',
          lockedBy: user?.id,
          lockedByName: user?.fullName,
          lockedAt: new Date().toISOString()
        });
      });
      
      // Reload
      loadRecords();
      
      toast.success('13th Month Pay Locked!', {
        description: `Locked ${records.length} employee records for ${selectedYear}`
      });
      
      // Audit log
      if (user) {
        addAuditLog(
          user.fullName,
          user.role,
          AUDIT_ACTIONS.THIRTEENTH_MONTH_LOCKED,
          AUDIT_MODULES.PAYROLL,
          `Locked 13th month pay for ${selectedYear}: ${records.length} employees`,
          { year: selectedYear, recordCount: records.length }
        );
      }
    } catch (error) {
      console.error('❌ Lock failed:', error);
      toast.error('Lock Failed', {
        description: 'An unexpected error occurred.'
      });
    } finally {
      setIsLocking(false);
    }
  };
  
  /**
   * ✅ STAGE 3: RELEASE TO EMPLOYEES
   */
  const handleRelease = () => {
    if (status !== 'locked') {
      toast.error('Cannot release', {
        description: `Status must be LOCKED. Current status: ${status.toUpperCase()}`
      });
      return;
    }
    
    if (records.length === 0) {
      toast.error('No records to release');
      return;
    }
    
    // ✅ CHECK DECEMBER 24 DEADLINE (PD 851)
    const today = new Date();
    const currentYear = today.getFullYear();
    const deadline = new Date(selectedYear, 11, 24); // December 24 of selected year
    
    // If releasing for the selected year and today is after December 24
    if (selectedYear === currentYear && today > deadline) {
      const daysLate = Math.floor((today.getTime() - deadline.getTime()) / (1000 * 60 * 60 * 24));
      
      const lateConfirm = window.confirm(
        `⚠️ LATE RELEASE WARNING\n\n` +
        `Per PD 851, 13th Month Pay must be released ON OR BEFORE December 24, ${selectedYear}.\n\n` +
        `Current Date: ${today.toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}\n` +
        `Deadline: December 24, ${selectedYear}\n` +
        `Days Late: ${daysLate} day${daysLate > 1 ? 's' : ''}\n\n` +
        `⚠️ This release is PAST THE LEGAL DEADLINE.\n\n` +
        `Do you want to proceed anyway?\n` +
        `(This action will be logged in audit trail)`
      );
      
      if (!lateConfirm) return;
    }
    
    const confirm = window.confirm(
      `📤 Release 13th Month Pay for ${selectedYear}?\n\n` +
      `Employees: ${records.length}\n` +
      `Total Payout: ₱${summary.totalPayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}\n` +
      `Release Date: ${today.toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}\n\n` +
      `This will mark as PAID and release to employees. Continue?`
    );
    
    if (!confirm) return;
    
    setIsReleasing(true);
    
    try {
      // Update all records to released
      records.forEach(record => {
        update13thMonthRecord(record.id, {
          status: 'released',
          releasedBy: user?.id,
          releasedByName: user?.fullName,
          releasedAt: new Date().toISOString()
        });
      });
      
      // Reload
      loadRecords();
      
      toast.success('13th Month Pay Released!', {
        description: `Released to ${records.length} employees for ${selectedYear}`
      });
      
      // Audit log
      if (user) {
        const today = new Date();
        const deadline = new Date(selectedYear, 11, 24);
        const isLate = today > deadline;
        const daysLate = isLate ? Math.floor((today.getTime() - deadline.getTime()) / (1000 * 60 * 60 * 24)) : 0;
        
        const auditDescription = isLate
          ? `Released 13th month pay for ${selectedYear}: ${records.length} employees, Total: ₱${summary.totalPayout.toFixed(2)} | ⚠️ LATE RELEASE (${daysLate} days past deadline)`
          : `Released 13th month pay for ${selectedYear}: ${records.length} employees, Total: ₱${summary.totalPayout.toFixed(2)}`;
        
        addAuditLog(
          user.fullName,
          user.role,
          AUDIT_ACTIONS.THIRTEENTH_MONTH_RELEASED,
          AUDIT_MODULES.PAYROLL,
          auditDescription,
          { 
            year: selectedYear, 
            recordCount: records.length, 
            totalPayout: summary.totalPayout,
            isLate,
            daysLate,
            releaseDate: today.toISOString(),
            deadline: deadline.toISOString()
          }
        );
      }
    } catch (error) {
      console.error('❌ Release failed:', error);
      toast.error('Release Failed', {
        description: 'An unexpected error occurred.'
      });
    } finally {
      setIsReleasing(false);
    }
  };
  
  /**
   * ✅ STAGE 4: DOWNLOAD REPORTS
   */
  const handleDownloadExcel = () => {
    if (records.length === 0) {
      toast.error('No records to export');
      return;
    }
    
    try {
      export13thMonthToExcel(records, selectedYear);
      
      toast.success('Excel file downloaded!', {
        description: `13th month pay report for ${selectedYear}`
      });
      
      // Audit log
      if (user) {
        addAuditLog(
          user.fullName,
          user.role,
          AUDIT_ACTIONS.THIRTEENTH_MONTH_DOWNLOADED,
          AUDIT_MODULES.PAYROLL,
          `Downloaded 13th month pay Excel report for ${selectedYear}`,
          { year: selectedYear, format: 'excel' }
        );
      }
    } catch (error) {
      console.error('❌ Excel export failed:', error);
      toast.error('Export Failed', {
        description: 'An unexpected error occurred.'
      });
    }
  };
  
  const handleDownloadCSV = () => {
    if (records.length === 0) {
      toast.error('No records to export');
      return;
    }
    
    try {
      export13thMonthToCSV(records, selectedYear);
      
      toast.success('CSV file downloaded!', {
        description: `13th month pay report for ${selectedYear}`
      });
      
      // Audit log
      if (user) {
        addAuditLog(
          user.fullName,
          user.role,
          AUDIT_ACTIONS.THIRTEENTH_MONTH_DOWNLOADED,
          AUDIT_MODULES.PAYROLL,
          `Downloaded 13th month pay CSV report for ${selectedYear}`,
          { year: selectedYear, format: 'csv' }
        );
      }
    } catch (error) {
      console.error('❌ CSV export failed:', error);
      toast.error('Export Failed');
    }
  };
  
  const handleDownloadSummary = () => {
    if (records.length === 0) {
      toast.error('No records to export');
      return;
    }
    
    try {
      export13thMonthSummary(records, selectedYear);
      
      toast.success('Summary report downloaded!', {
        description: `Multi-sheet Excel report for ${selectedYear}`
      });
      
      // Audit log
      if (user) {
        addAuditLog(
          user.fullName,
          user.role,
          AUDIT_ACTIONS.THIRTEENTH_MONTH_DOWNLOADED,
          AUDIT_MODULES.PAYROLL,
          `Downloaded 13th month pay summary report for ${selectedYear}`,
          { year: selectedYear, format: 'summary' }
        );
      }
    } catch (error) {
      console.error('❌ Summary export failed:', error);
      toast.error('Export Failed');
    }
  };
  
  const handleViewDetails = (record: ThirteenthMonthRecord) => {
    setSelectedRecord(record);
    setShowDetailsModal(true);
  };
  
  /**
   * ✅ PREVIEW & PRINT INDIVIDUAL SLIP
   */
  const handlePreviewSlip = (record: ThirteenthMonthRecord) => {
    setSelectedRecord(record);
    setShowPreviewModal(true);
  };
  
  /**
   * ✅ PRINT SUMMARY REPORT
   */
  const handlePrintSummary = async () => {
    if (records.length === 0) {
      toast.warning('No data to print');
      return;
    }

    try {
      toast.info('🖨️ Generating Summary Report...', {
        description: 'Preparing PDF document',
        duration: 2000
      });

      const summaryData = {
        year: selectedYear,
        totalEmployees: summary.totalEmployees,
        totalPayout: summary.totalPayout,
        fullYearEmployees: summary.fullYearEmployees,
        proratedEmployees: summary.proratedEmployees,
        averagePayout: summary.averagePayout,
        status: status === 'draft' ? 'Draft' :
                status === 'computed' ? 'Computed' :
                status === 'locked' ? 'Locked' : 'Released',
        generatedDate: new Date().toLocaleString('en-PH', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      };

      await generate13thMonthSummaryPDF(summaryData);
      
      toast.success('✅ Summary Ready!', {
        description: 'Print dialog opened'
      });
      
      // Audit log
      if (user) {
        addAuditLog(
          user.fullName,
          user.role,
          AUDIT_ACTIONS.THIRTEENTH_MONTH_DOWNLOADED,
          AUDIT_MODULES.PAYROLL,
          `Printed 13th month pay summary report for ${selectedYear}`,
          { year: selectedYear, format: 'summary-pdf' }
        );
      }
    } catch (error) {
      console.error('❌ Print error:', error);
      toast.error('❌ Print Failed', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      });
    }
  };
  
  const getStatusBadge = () => {
    const badges = {
      draft: { color: 'bg-gray-500', icon: <AlertCircle className="w-4 h-4" />, text: 'DRAFT' },
      computed: { color: 'bg-yellow-500', icon: <Calculator className="w-4 h-4" />, text: 'COMPUTED' },
      locked: { color: 'bg-orange-500', icon: <Lock className="w-4 h-4" />, text: 'LOCKED' },
      released: { color: 'bg-green-500', icon: <CheckCircle className="w-4 h-4" />, text: 'RELEASED' }
    };
    
    const badge = badges[status];
    
    return (
      <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${badge.color} text-white font-semibold`}>
        {badge.icon}
        {badge.text}
      </div>
    );
  };
  
  // ✅ CALCULATE DEADLINE STATUS
  const getDeadlineInfo = () => {
    const today = new Date();
    const currentYear = today.getFullYear();
    const deadline = new Date(selectedYear, 11, 24); // December 24 of selected year
    
    // Only show for current year
    if (selectedYear !== currentYear) {
      return null;
    }
    
    const daysUntilDeadline = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilDeadline < 0) {
      // Past deadline
      const daysLate = Math.abs(daysUntilDeadline);
      return {
        type: 'overdue',
        message: `⚠️ OVERDUE: ${daysLate} day${daysLate > 1 ? 's' : ''} past December 24 deadline`,
        color: 'bg-red-500/20 border-red-500/50 text-red-400'
      };
    } else if (daysUntilDeadline === 0) {
      // Today is the deadline
      return {
        type: 'today',
        message: `🚨 TODAY IS THE DEADLINE: Must release by end of December 24, ${selectedYear}`,
        color: 'bg-orange-500/20 border-orange-500/50 text-orange-400'
      };
    } else if (daysUntilDeadline <= 7) {
      // Less than 7 days
      return {
        type: 'urgent',
        message: `⏰ URGENT: ${daysUntilDeadline} day${daysUntilDeadline > 1 ? 's' : ''} until December 24 deadline`,
        color: 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400'
      };
    } else if (daysUntilDeadline <= 30) {
      // Less than 30 days
      return {
        type: 'upcoming',
        message: `📅 ${daysUntilDeadline} days until December 24 deadline`,
        color: 'bg-blue-500/20 border-blue-500/50 text-blue-400'
      };
    }
    
    return null;
  };
  
  const deadlineInfo = getDeadlineInfo();
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Gift className="w-8 h-8 text-green-400" />
          <div>
            <h2 className="text-2xl text-white">13th Month Pay Processing</h2>
            <p className="text-gray-400 text-sm">Annual 13th month pay computation and release (PD 851)</p>
          </div>
        </div>
        {records.length > 0 && (
          <button
            onClick={handlePrintSummary}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium"
          >
            <Printer className="w-4 h-4" />
            Print Summary
          </button>
        )}
      </div>
      
      {/* ✅ DEADLINE ALERT BANNER */}
      {deadlineInfo && status !== 'released' && (
        <div className={`${deadlineInfo.color} border-2 rounded-lg p-4 flex items-center gap-3`}>
          <Calendar className="w-6 h-6 flex-shrink-0" />
          <div className="flex-1">
            <div className="font-bold text-base">{deadlineInfo.message}</div>
            <div className="text-sm opacity-90 mt-1">
              Per Presidential Decree No. 851, all 13th month pay must be released on or before December 24, {selectedYear}
            </div>
          </div>
          {deadlineInfo.type === 'overdue' && (
            <div className="text-xs bg-red-600 text-white px-3 py-1 rounded-full font-bold">
              OVERDUE
            </div>
          )}
          {deadlineInfo.type === 'today' && (
            <div className="text-xs bg-orange-600 text-white px-3 py-1 rounded-full font-bold animate-pulse">
              LAST DAY
            </div>
          )}
        </div>
      )}
      
      {/* Year Selector & Status */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
          <label className="block text-gray-400 text-sm mb-2">Select Year</label>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="w-full bg-gray-700 text-white p-3 rounded-lg border border-gray-600 focus:border-blue-500 focus:outline-none"
            disabled={status !== 'draft'}
          >
            {yearOptions.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
          {status !== 'draft' && (
            <p className="text-yellow-400 text-xs mt-2">⚠️ Cannot change year after computation</p>
          )}
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
          <label className="block text-gray-400 text-sm mb-2">Processing Status</label>
          <div className="text-white text-lg font-semibold">{status.toUpperCase()}</div>
          <p className="text-gray-400 text-xs mt-1">
            {status === 'draft' && '⏳ Ready to compute'}
            {status === 'computed' && '✅ Computed, ready to lock'}
            {status === 'locked' && '🔒 Locked, ready to release'}
            {status === 'released' && '📤 Released to employees'}
          </p>
        </div>
      </div>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/20 p-4 rounded-lg border border-blue-500/30">
          <div className="flex items-center gap-3 mb-2">
            <Users className="w-5 h-5 text-blue-400" />
            <span className="text-gray-400 text-sm">Total Employees</span>
          </div>
          <div className="text-white text-2xl font-bold">{summary.totalEmployees}</div>
          <div className="text-gray-400 text-xs mt-1">
            Full Year: {summary.fullYearEmployees} | Pro-rated: {summary.proratedEmployees}
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-green-500/20 to-green-600/20 p-4 rounded-lg border border-green-500/30">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign className="w-5 h-5 text-green-400" />
            <span className="text-gray-400 text-sm">Total Payout</span>
          </div>
          <div className="text-white text-2xl font-bold">
            ₱{summary.totalPayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-gray-400 text-xs mt-1">
            Avg: ₱{summary.averagePayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/20 p-4 rounded-lg border border-purple-500/30">
          <div className="flex items-center gap-3 mb-2">
            <Calendar className="w-5 h-5 text-purple-400" />
            <span className="text-gray-400 text-sm">Year</span>
          </div>
          <div className="text-white text-2xl font-bold">{selectedYear}</div>
          <div className="text-gray-400 text-xs mt-1">
            {selectedYear === new Date().getFullYear() ? 'Current Year' : 'Previous Year'}
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-orange-500/20 to-orange-600/20 p-4 rounded-lg border border-orange-500/30">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="w-5 h-5 text-orange-400" />
            <span className="text-gray-400 text-sm">Status</span>
          </div>
          <div className="text-white text-xl font-bold">{status.toUpperCase()}</div>
          <div className="text-gray-400 text-xs mt-1">
            {records.length} records
          </div>
        </div>
      </div>
      
      {/* Action Buttons (4-Stage Workflow) */}
      <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
        <h3 className="text-white font-semibold mb-4">Processing Workflow</h3>
        <div className="grid grid-cols-4 gap-4">
          {/* Stage 1: Compute */}
          <button
            onClick={handleCompute}
            disabled={status !== 'draft' || isComputing}
            className={`flex flex-col items-center gap-3 p-4 rounded-lg border-2 transition-all ${
              status === 'draft'
                ? 'bg-blue-500/20 border-blue-500 hover:bg-blue-500/30 text-white'
                : 'bg-gray-700 border-gray-600 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isComputing ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Calculator className="w-6 h-6" />
            )}
            <div className="text-center">
              <div className="font-semibold">1. COMPUTE</div>
              <div className="text-xs opacity-70">Calculate payroll</div>
            </div>
          </button>
          
          {/* Stage 2: Lock */}
          <button
            onClick={handleLock}
            disabled={status !== 'computed' || isLocking}
            className={`flex flex-col items-center gap-3 p-4 rounded-lg border-2 transition-all ${
              status === 'computed'
                ? 'bg-orange-500/20 border-orange-500 hover:bg-orange-500/30 text-white'
                : 'bg-gray-700 border-gray-600 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isLocking ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Lock className="w-6 h-6" />
            )}
            <div className="text-center">
              <div className="font-semibold">2. LOCK</div>
              <div className="text-xs opacity-70">Freeze amounts</div>
            </div>
          </button>
          
          {/* Stage 3: Release */}
          <button
            onClick={handleRelease}
            disabled={status !== 'locked' || isReleasing}
            className={`flex flex-col items-center gap-3 p-4 rounded-lg border-2 transition-all ${
              status === 'locked'
                ? 'bg-green-500/20 border-green-500 hover:bg-green-500/30 text-white'
                : 'bg-gray-700 border-gray-600 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isReleasing ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Send className="w-6 h-6" />
            )}
            <div className="text-center">
              <div className="font-semibold">3. RELEASE</div>
              <div className="text-xs opacity-70">Release to employees</div>
            </div>
          </button>
          
          {/* Stage 4: Download - Opens Bulk Print Preview */}
          <button
            onClick={() => setShowBulkPreviewModal(true)}
            disabled={records.length === 0}
            className={`flex flex-col items-center gap-3 p-4 rounded-lg border-2 transition-all ${
              records.length > 0
                ? 'bg-purple-500/20 border-purple-500 hover:bg-purple-500/30 text-white'
                : 'bg-gray-700 border-gray-600 text-gray-500 cursor-not-allowed'
            }`}
          >
            <Download className="w-6 h-6" />
            <div className="text-center">
              <div className="font-semibold">4. DOWNLOAD</div>
              <div className="text-xs opacity-70">Export reports</div>
            </div>
          </button>
        </div>
      </div>
      
      {/* Employee List Table */}
      {records.length > 0 ? (
        <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
          <div className="p-4 border-b border-gray-700">
            <h3 className="text-white font-semibold">Employee List ({records.length})</h3>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-gray-300 text-sm">Employee ID</th>
                  <th className="px-4 py-3 text-left text-gray-300 text-sm">Employee Name</th>
                  <th className="px-4 py-3 text-left text-gray-300 text-sm">Department</th>
                  <th className="px-4 py-3 text-left text-gray-300 text-sm">Position</th>
                  <th className="px-4 py-3 text-right text-gray-300 text-sm">Months Worked</th>
                  <th className="px-4 py-3 text-right text-gray-300 text-sm">Total Basic Salary</th>
                  <th className="px-4 py-3 text-right text-gray-300 text-sm">13th Month Pay</th>
                  <th className="px-4 py-3 text-center text-gray-300 text-sm">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {records.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-700/50 transition-colors">
                    <td className="px-4 py-3 text-gray-300 text-sm">{record.employeeId}</td>
                    <td className="px-4 py-3 text-white text-sm font-medium">{record.employeeName}</td>
                    <td className="px-4 py-3 text-gray-300 text-sm">{record.department}</td>
                    <td className="px-4 py-3 text-gray-300 text-sm">{record.position}</td>
                    <td className="px-4 py-3 text-right text-gray-300 text-sm">
                      <div className="flex items-center justify-end gap-2">
                        {record.monthsWorked.toFixed(2)}
                        {record.isProrated && (
                          <span className="text-yellow-400 text-xs" title={record.prorateReason}>
                            ⚠️
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-300 text-sm">
                      ₱{record.totalBasicSalary.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-right text-green-400 font-semibold text-sm">
                      ₱{record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handlePreviewSlip(record)}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs transition-colors"
                          title="Preview & Print"
                        >
                          <Printer className="w-3 h-3" />
                          Print
                        </button>
                        <button
                          onClick={() => handleViewDetails(record)}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-3 h-3" />
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-gray-800 p-12 rounded-lg border border-gray-700 text-center">
          <Gift className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-white text-lg font-semibold mb-2">No 13th Month Pay Records</h3>
          <p className="text-gray-400 mb-4">
            {status === 'draft' 
              ? `Click "COMPUTE" to process 13th month pay for ${selectedYear}`
              : 'No records available for this year'}
          </p>
        </div>
      )}
      
      {/* Preview Modal (Print) */}
      {showPreviewModal && selectedRecord && (
        <ThirteenthMonthPreviewModal
          record={selectedRecord}
          onClose={() => setShowPreviewModal(false)}
        />
      )}
      
      {/* Details Modal */}
      {showDetailsModal && selectedRecord && (
        <ThirteenthMonthDetailsModal
          record={selectedRecord}
          onClose={() => setShowDetailsModal(false)}
        />
      )}
      
      {/* Bulk Preview Modal (Download/Export) */}
      {showBulkPreviewModal && (
        <ThirteenthMonthBulkPreviewModal
          records={records}
          year={selectedYear}
          onClose={() => setShowBulkPreviewModal(false)}
        />
      )}
    </div>
  );
}

export default ThirteenthMonthPage;
