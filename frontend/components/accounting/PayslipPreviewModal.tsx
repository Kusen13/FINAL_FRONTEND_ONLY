import { X, Download, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { printDocument } from '../../utils/printManager';
import { getDeferredBalanceFromPreviousCutoff } from '../../utils/deferredBalanceCarryover';

// ✅ HELPER: Format Net Pay (whole number, no decimals)
const formatNetPay = (amount: number): string => {
  const rounded = Math.round(amount);
  return rounded.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
};

interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  position: string;
  employmentType: string;
  salary: number;
  status: string;
}

interface PayrollComputation {
  basicPay: number;
  daysWorked: number;
  regularHours: number;
  overtimeHours: number;
  overtimePay: number;
  holidayPay: number;
  leavePay?: number; // ✅ Leave Pay
  restDayPay?: number; // ✅ Rest Day Pay
  restDayType?: 'regular' | 'special_holiday' | 'regular_holiday' | null; // ✅ Rest day type
  restDayHasNightShift?: boolean; // ✅ Track if night shift was involved
  additionalShiftPay?: number; // ✅ Additional Shift Pay (TOTAL)
  additionalShiftBasePay?: number; // ✅ Base pay for additional shifts
  additionalShiftHolidayPay?: number; // ✅ Holiday pay premium for additional shifts
  additionalShiftNightDiff?: number; // ✅ Night differential for additional shifts
  additionalShiftLateDeductions?: number; // ✅ Late deductions for additional shifts
  additionalShiftUndertimeDeductions?: number; // ✅ Undertime deductions for additional shifts
  additionalShiftCount?: number; // ✅ Number of additional shifts
  nightDiffPay: number;
  lateDeductions: number;
  undertimeDeductions?: number; // ✅ Undertime deductions
  absentDeductions: number;
  leaveDeductions: number;
  loanDeductions?: number; // ✅ Loan deductions
  grossPay: number;
  sssContribution: number;
  philHealthContribution: number;
  pagIbigContribution: number;
  withholdingTax: number;
  totalDeductions: number;
  netPay: number;
  // ✅ LEAVE STATUS FIELDS
  isOnLeave?: boolean;
  leaveType?: string | null;
  deductionsSuspended?: boolean;
  leaveStartDate?: string;
  leaveEndDate?: string;
}

interface PayslipPreviewModalProps {
  employee: Employee;
  payroll: PayrollComputation;
  month: string;
  year: number;
  cutoffPeriod?: 'first-half' | 'second-half' | 'full-month'; // ✅ ADD CUTOFF PERIOD
  onClose: () => void;
}

export function PayslipPreviewModal({ employee, payroll, month, year, cutoffPeriod = 'full-month', onClose }: PayslipPreviewModalProps) {
  const period = `${month} ${year}`;
  
  // ✅ DETERMINE PAY PERIOD LABEL
  const getPayPeriodLabel = (): string => {
    if (cutoffPeriod === 'first-half') {
      return '1st - 15th';
    } else if (cutoffPeriod === 'second-half') {
      // Get last day of month
      const lastDay = new Date(year, getMonthIndex(month) + 1, 0).getDate();
      return `16th - ${lastDay}`;
    } else {
      return 'Full Month';
    }
  };
  
  const getMonthIndex = (monthName: string): number => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    return months.indexOf(monthName);
  };
  
  // Handle PDF Download
  const handleDownloadPDF = async () => {
    try {
      console.log('Starting PDF generation...');
      console.log('Employee:', employee);
      console.log('Payroll:', payroll);
      
      // Dynamically import jsPDF
      const { default: jsPDF } = await import('jspdf');
      
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const pageWidth = doc.internal.pageSize.getWidth();
      let yPos = 15;
      
      // Company Header
      doc.setFillColor(37, 99, 235);
      doc.rect(0, 0, pageWidth, 35, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('FAST SERVICES CORPORATION', pageWidth / 2, 12, { align: 'center' });
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text('Meycauayan, Bulacan | hr@fastservices.com.ph | (044) 123-4567', pageWidth / 2, 18, { align: 'center' });
      
      // Document Title
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('PAYROLL SLIP', pageWidth / 2, 26, { align: 'center' });
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Pay Period: ${period} | ${getPayPeriodLabel()}`, pageWidth / 2, 31, { align: 'center' });
      
      yPos = 40;
      doc.setTextColor(0, 0, 0);
      
      // Employee Information Box
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(15, yPos, pageWidth - 30, 25, 2, 2, 'FD');
      
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text('EMPLOYEE INFORMATION', 18, yPos + 5);
      
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      
      const colWidth = (pageWidth - 36) / 3;
      const infoYStart = yPos + 10;
      
      // Row 1
      doc.text('Employee Name', 18, infoYStart);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(employee.name, 18, infoYStart + 4);
      
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('Employee ID', 18 + colWidth, infoYStart);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(employee.id, 18 + colWidth, infoYStart + 4);
      
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('Employment Type', 18 + colWidth * 2, infoYStart);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(employee.employmentType, 18 + colWidth * 2, infoYStart + 4);
      
      // Row 2
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('Position', 18, infoYStart + 10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(employee.position, 18, infoYStart + 14);
      
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('Department', 18 + colWidth, infoYStart + 10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(employee.department, 18 + colWidth, infoYStart + 14);
      
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('Email Address', 18 + colWidth * 2, infoYStart + 10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(employee.email, 18 + colWidth * 2, infoYStart + 14, { maxWidth: colWidth - 5 });
      
      yPos += 30;
      
      // ✅ LEAVE NOTICE BANNER (if employee is on leave)
      if (payroll.isOnLeave) {
        const bannerColor = payroll.deductionsSuspended ? [236, 72, 153] : [59, 130, 246]; // Pink or Blue
        const bgColor = payroll.deductionsSuspended ? [253, 242, 248] : [239, 246, 255];
        
        doc.setFillColor(bgColor[0], bgColor[1], bgColor[2]);
        doc.setDrawColor(bannerColor[0], bannerColor[1], bannerColor[2]);
        const bannerHeight = payroll.deductionsSuspended ? 35 : 20;
        doc.roundedRect(15, yPos, pageWidth - 30, bannerHeight, 2, 2, 'FD');
        
        doc.setTextColor(bannerColor[0], bannerColor[1], bannerColor[2]);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text(`🏖️ ON LEAVE - ${payroll.leaveType}`, 18, yPos + 5);
        
        // Leave Date Range
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'normal');
        const startDate = payroll.leaveStartDate ? new Date(payroll.leaveStartDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
        const endDate = payroll.leaveEndDate ? new Date(payroll.leaveEndDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
        doc.text(`📅 ${startDate} → ${endDate}`, 18, yPos + 10);
        
        if (payroll.deductionsSuspended) {
          doc.setFontSize(7.5);
          doc.setFont('helvetica', 'bold');
          doc.text('⚠️ DEDUCTION SUSPENSION ACTIVE', 18, yPos + 16);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7);
          doc.setTextColor(75, 85, 99);
          doc.text('Government deductions (SSS, PhilHealth, Pag-IBIG, Tax) are SUSPENDED to prevent negative payroll.', 18, yPos + 21, { maxWidth: pageWidth - 36 });
          doc.text('This is automatically applied for Maternity Leave periods.', 18, yPos + 25, { maxWidth: pageWidth - 36 });
          
          // Suspension badges
          doc.setFontSize(6.5);
          doc.setTextColor(236, 72, 153);
          doc.text('SSS: ₱0', 18, yPos + 31);
          doc.text('PhilHealth: ₱0', 33, yPos + 31);
          doc.text('Pag-IBIG: ₱0', 55, yPos + 31);
          doc.text('Tax: ₱0', 72, yPos + 31);
        }
        
        yPos += bannerHeight + 5;
        doc.setTextColor(0, 0, 0);
      }
      
      // ✅ SINGLE COLUMN LAYOUT - Deductions First, Then Earnings
      const startX = 15;
      const tableWidth = pageWidth - 30;
      
      // ========== DEDUCTIONS SECTION ==========
      // Deductions Header
      doc.setFillColor(220, 38, 38);
      doc.setDrawColor(220, 38, 38);
      doc.rect(startX, yPos, tableWidth, 8, 'FD');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('DEDUCTIONS', startX + 3, yPos + 5.5);
      
      yPos += 8;
      
      // Deductions Items
      const tardinessTotal = payroll.lateDeductions + (payroll.undertimeDeductions || 0) + payroll.absentDeductions;
      
      // ✅ GET DEFERRED BALANCE FROM PREVIOUS PERIOD (1st-15th → 16th-End)
      const periodLabel = (() => {
        const monthIndex = getMonthIndex(month);
        const lastDay = new Date(year, monthIndex + 1, 0).getDate();
        const range = cutoffPeriod === 'first-half' ? `1-15` : cutoffPeriod === 'second-half' ? `16-${lastDay}` : `1-${lastDay}`;
        return `${month} ${range}, ${year}`;
      })();
      
      const deferredFromPrevious = getDeferredBalanceFromPreviousCutoff(employee.id, periodLabel);
      
      const deductionsItems = [
        ['SSS Contribution', `P${payroll.sssContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        ['PhilHealth', `P${payroll.philHealthContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        ['Pag-IBIG', `P${payroll.pagIbigContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        ['Withholding Tax', `P${payroll.withholdingTax.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        ['Loans Deductions', `P${(payroll.loanDeductions || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        ['Tardiness', `P${tardinessTotal.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        ['Other Deductions', `P${(payroll.companyDeductions || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
      ];
      
      // ✅ ADD DEFERRED BALANCE IF EXISTS (only show if > 0)
      if (deferredFromPrevious > 0) {
        deductionsItems.push(['Deferred from Previous Period', `P${deferredFromPrevious.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]);
      }
      
      doc.setDrawColor(229, 231, 235);
      doc.setFontSize(8.5);
      
      deductionsItems.forEach((item, index) => {
        const itemY = yPos + (index * 6);
        doc.setFillColor(255, 255, 255);
        doc.rect(startX, itemY, tableWidth, 6, 'FD');
        doc.setTextColor(55, 65, 81);
        doc.setFont('helvetica', 'normal');
        doc.text(item[0], startX + 3, itemY + 4);
        doc.setFont('helvetica', 'bold');
        doc.text(item[1], startX + tableWidth - 3, itemY + 4, { align: 'right' });
      });
      
      yPos += (deductionsItems.length * 6) + 3;
      
      // Total Deductions
      doc.setFillColor(254, 226, 226);
      doc.setDrawColor(220, 38, 38);
      doc.rect(startX, yPos, tableWidth, 8, 'FD');
      doc.setTextColor(220, 38, 38);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Total Deductions', startX + 3, yPos + 5.5);
      doc.text(`P${payroll.totalDeductions.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`, startX + tableWidth - 3, yPos + 5.5, { align: 'right' });
      
      yPos += 12;
      
      // ========== EARNINGS SECTION ==========
      // Earnings Header
      doc.setFillColor(16, 185, 129);
      doc.setDrawColor(16, 185, 129);
      doc.rect(startX, yPos, tableWidth, 8, 'FD');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('EARNINGS', startX + 3, yPos + 5.5);
      
      yPos += 8;
      
      // ✅ EARNINGS ITEMS - Conditional display based on Rest Day Pay consolidation
      const earningsItems: [string, string][] = [
        ['Basic Pay', `P${payroll.basicPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        [`Overtime (${payroll.overtimeHours.toFixed(2)} hrs)`, `P${payroll.overtimePay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
      ];
      
      // ✅ CONDITIONAL DISPLAY LOGIC
      const hasRestDayPay = (payroll.restDayPay || 0) > 0;
      
      if (hasRestDayPay) {
        // ✅ CASE 1: Has Rest Day Pay - HIDE Night Diff & Holiday Pay (consolidated)
        // Show Rest Day Pay with formula
        const restDayLabel = (() => {
          if (payroll.restDayType === 'regular_holiday') {
            return payroll.restDayHasNightShift 
              ? 'Rest Day Pay (RH+RD+ND: 2.86×)' 
              : 'Rest Day Pay (2.60×)';
          } else if (payroll.restDayType === 'special_holiday') {
            return payroll.restDayHasNightShift 
              ? 'Rest Day Pay (SH+RD+ND: 1.65×)' 
              : 'Rest Day Pay (1.50×)';
          } else {
            return payroll.restDayHasNightShift 
              ? 'Rest Day Pay (RD+ND: 1.43×)' 
              : 'Rest Day Pay (1.30×)';
          }
        })();
        
        earningsItems.push([restDayLabel, `P${payroll.restDayPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]);
      } else {
        // ✅ CASE 2: No Rest Day Pay - SHOW Night Diff & Holiday Pay separately
        earningsItems.push(['Night Differential', `P${payroll.nightDiffPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]);
        earningsItems.push(['Holiday Pay', `P${payroll.holidayPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]);
      }
      
      // ✅ ADD LEAVE PAY (if applicable)
      if ((payroll.leavePay || 0) > 0) {
        earningsItems.push(['Leave Pay', `P${payroll.leavePay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]);
      }
      
      // ✅ ADD ADDITIONAL SHIFT PAY (if applicable) - with breakdown
      if ((payroll.additionalShiftPay || 0) > 0 && (payroll.additionalShiftCount || 0) > 0) {
        const shiftLabel = `Additional Shift Pay (${payroll.additionalShiftCount} shift${payroll.additionalShiftCount! > 1 ? 's' : ''})`;
        earningsItems.push([shiftLabel, `P${payroll.additionalShiftPay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]);
      }
      
      doc.setDrawColor(229, 231, 235);
      doc.setFontSize(8.5);
      
      earningsItems.forEach((item, index) => {
        const itemY = yPos + (index * 6);
        doc.setFillColor(255, 255, 255);
        doc.rect(startX, itemY, tableWidth, 6, 'FD');
        doc.setTextColor(55, 65, 81);
        doc.setFont('helvetica', 'normal');
        doc.text(item[0], startX + 3, itemY + 4);
        doc.setFont('helvetica', 'bold');
        doc.text(item[1], startX + tableWidth - 3, itemY + 4, { align: 'right' });
      });
      
      yPos += (earningsItems.length * 6) + 3;
      
      // ✅ REMOVED WORK SUMMARY SECTION (as per requirement)
      
      // Totals Section
      // Gross Pay
      doc.setFillColor(219, 234, 254);
      doc.setDrawColor(147, 197, 253);
      doc.roundedRect(15, yPos, pageWidth - 30, 10, 2, 2, 'FD');
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 64, 175);
      doc.text('GROSS PAY', 18, yPos + 6.5);
      doc.text(`P${payroll.grossPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`, pageWidth - 18, yPos + 6.5, { align: 'right' });
      
      yPos += 12;
      
      // Total Deductions
      doc.setFillColor(254, 226, 226);
      doc.setDrawColor(252, 165, 165);
      doc.roundedRect(15, yPos, pageWidth - 30, 10, 2, 2, 'FD');
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(153, 27, 27);
      doc.text('TOTAL DEDUCTIONS', 18, yPos + 6.5);
      doc.text(`P${payroll.totalDeductions.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`, pageWidth - 18, yPos + 6.5, { align: 'right' });
      
      yPos += 12;
      
      // Net Pay
      doc.setFillColor(5, 150, 105);
      doc.roundedRect(15, yPos, pageWidth - 30, 14, 2, 2, 'F');
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text('NET PAY', 18, yPos + 9);
      doc.setFontSize(16);
      doc.text(`P${formatNetPay(payroll.netPay)}`, pageWidth - 18, yPos + 9, { align: 'right' });
      
      yPos += 18;
      
      // Footer
      doc.setDrawColor(203, 213, 225);
      doc.line(15, yPos, pageWidth - 15, yPos);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(107, 114, 128);
      doc.text('This is a system-generated payslip. No signature required.', pageWidth / 2, yPos + 4, { align: 'center' });
      doc.text('For inquiries, please contact HR Department at hr@fastservices.com.ph', pageWidth / 2, yPos + 8, { align: 'center' });
      doc.setFontSize(7);
      doc.setTextColor(156, 163, 175);
      doc.text(`(c) ${new Date().getFullYear()} Fast Services Corporation Meycauayan. All rights reserved.`, pageWidth / 2, yPos + 12, { align: 'center' });
      
      // Save PDF
      const filename = `Payslip_${employee.name.replace(/\s+/g, '_')}_${month}_${year}.pdf`;
      doc.save(filename);
      
      console.log('PDF saved successfully:', filename);
      
      toast.success('PDF Downloaded Successfully!', {
        description: `Payslip for ${employee.name} - ${period}`
      });
    } catch (error) {
      console.error('PDF Generation Error:', error);
      toast.error('Failed to generate PDF', {
        description: error instanceof Error ? error.message : 'Please try again'
      });
    }
  };

  const handleDownloadExcel = async () => {
    try {
      const XLSX = await import('xlsx');
      
      const workbookData = [
        ['PAYROLL SLIP'],
        [`Pay Period: ${period}`],
        [`Generated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`],
        [],
        ['EMPLOYEE INFORMATION'],
        ['Employee Name:', employee.name, 'Employee ID:', employee.id],
        ['Position:', employee.position, 'Department:', employee.department],
        ['Employment Type:', employee.employmentType, 'Email:', employee.email],
        [],
      ];
      
      // ✅ ADD LEAVE NOTICE IF EMPLOYEE IS ON LEAVE
      if (payroll.isOnLeave && payroll.leaveStartDate && payroll.leaveEndDate) {
        workbookData.push(
          ['⚠️ LEAVE STATUS NOTICE'],
          ['Leave Type:', payroll.leaveType || 'N/A'],
          ['Leave Period:', `${new Date(payroll.leaveStartDate).toLocaleDateString('en-US')} to ${new Date(payroll.leaveEndDate).toLocaleDateString('en-US')}`],
          []
        );
        
        if (payroll.deductionsSuspended) {
          workbookData.push(
            ['🚨 DEDUCTION SUSPENSION ACTIVE'],
            ['Notice:', 'Government deductions (SSS, PhilHealth, Pag-IBIG, Tax) are SUSPENDED to prevent negative payroll.'],
            ['Suspended Deductions:', 'SSS: ₱0 | PhilHealth: ₱0 | Pag-IBIG: ₱0 | Tax: ₱0'],
            []
          );
        }
      }
      
      // ✅ CONDITIONAL EARNINGS FOR EXCEL
      const hasRestDayPay = (payroll.restDayPay || 0) > 0;
      
      const excelTardinessTotal = payroll.lateDeductions + (payroll.undertimeDeductions || 0) + payroll.absentDeductions;
      
      // ✅ GET DEFERRED BALANCE FOR EXCEL
      const excelPeriodLabel = (() => {
        const monthIndex = getMonthIndex(month);
        const lastDay = new Date(year, monthIndex + 1, 0).getDate();
        const range = cutoffPeriod === 'first-half' ? `1-15` : cutoffPeriod === 'second-half' ? `16-${lastDay}` : `1-${lastDay}`;
        return `${month} ${range}, ${year}`;
      })();
      const excelDeferredFromPrevious = getDeferredBalanceFromPreviousCutoff(employee.id, excelPeriodLabel);
      
      const excelDeductions: Array<[string, string]> = [
        ['DEDUCTIONS', ''],
        ['SSS Contribution', `-P${payroll.sssContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        ['PhilHealth', `-P${payroll.philHealthContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        ['Pag-IBIG', `-P${payroll.pagIbigContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        ['Withholding Tax', `-P${payroll.withholdingTax.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        ['Tardiness', `-P${excelTardinessTotal.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
      ];
      
      // ✅ ADD DEFERRED BALANCE IF EXISTS
      if (excelDeferredFromPrevious > 0) {
        excelDeductions.push(['Deferred from Previous Period', `-P${excelDeferredFromPrevious.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]);
      }
      
      excelDeductions.push(
        [],
        ['TOTAL DEDUCTIONS', `P${payroll.totalDeductions.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]
      );
      
      workbookData.push(...excelDeductions,
        [],
        ['EARNINGS', ''],
        ['Basic Pay', `P${payroll.basicPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        [`Overtime (${payroll.overtimeHours.toFixed(2)} hrs)`, `P${payroll.overtimePay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
      );
      
      // ✅ CONDITIONAL DISPLAY LOGIC FOR EXCEL
      if (hasRestDayPay) {
        // Show Rest Day Pay with formula
        const restDayLabel = (() => {
          if (payroll.restDayType === 'regular_holiday') {
            return payroll.restDayHasNightShift 
              ? 'Rest Day Pay (RH+RD+ND: 2.86×)' 
              : 'Rest Day Pay (2.60×)';
          } else if (payroll.restDayType === 'special_holiday') {
            return payroll.restDayHasNightShift 
              ? 'Rest Day Pay (SH+RD+ND: 1.65×)' 
              : 'Rest Day Pay (1.50×)';
          } else {
            return payroll.restDayHasNightShift 
              ? 'Rest Day Pay (RD+ND: 1.43×)' 
              : 'Rest Day Pay (1.30×)';
          }
        })();
        
        workbookData.push([restDayLabel, `P${payroll.restDayPay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]);
      } else {
        // Show Night Diff & Holiday Pay separately
        workbookData.push(
          ['Night Differential', `P${payroll.nightDiffPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
          ['Holiday Pay', `P${payroll.holidayPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]
        );
      }
      
      // ✅ ADD LEAVE PAY (if applicable)
      if ((payroll.leavePay || 0) > 0) {
        workbookData.push(['Leave Pay', `P${payroll.leavePay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]);
      }
      
      // ✅ ADD ADDITIONAL SHIFT PAY (if applicable)
      if ((payroll.additionalShiftPay || 0) > 0 && (payroll.additionalShiftCount || 0) > 0) {
        const shiftLabel = `Additional Shift Pay (${payroll.additionalShiftCount} shift${payroll.additionalShiftCount! > 1 ? 's' : ''})`;
        workbookData.push([shiftLabel, `P${payroll.additionalShiftPay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`]);
      }
      
      workbookData.push(
        [],
        ['GROSS PAY', `P${payroll.grossPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`],
        [],
        ['NET PAY', `P${formatNetPay(payroll.netPay)}`],
      );
      
      const ws = XLSX.utils.aoa_to_sheet(workbookData);
      ws['!cols'] = [{ wch: 25 }, { wch: 20 }, { wch: 25 }, { wch: 20 }];
      
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Payslip');
      
      XLSX.writeFile(wb, `Payslip_${employee.name.replace(/\s+/g, '_')}_${month}_${year}.xlsx`);
      
      toast.success('Excel Downloaded Successfully!', {
        description: `Payslip for ${employee.name} - ${period}`
      });
    } catch (error) {
      console.error('Excel Generation Error:', error);
      toast.error('Failed to generate Excel');
    }
  };

  const handlePrint = () => {
    // Show immediate feedback
    toast.info('Preparing print...', {
      description: 'Please wait while we prepare your document',
      duration: 2000
    });
    
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>Payslip - ${employee.name} - ${period}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: 'Segoe UI', Arial, sans-serif;
              font-size: 11pt;
              line-height: 1.4;
              color: #1a1a1a;
              background: white;
              padding: 15mm;
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #2563eb;
              padding-bottom: 12px;
              margin-bottom: 12px;
            }
            .company-name {
              font-size: 20pt;
              font-weight: bold;
              color: #1a1a1a;
              margin-bottom: 4px;
            }
            .company-details {
              font-size: 9pt;
              color: #4b5563;
              margin-bottom: 2px;
            }
            .document-title {
              font-size: 16pt;
              font-weight: bold;
              color: #1a1a1a;
              margin-top: 10px;
              margin-bottom: 4px;
            }
            .pay-period {
              font-size: 10pt;
              color: #4b5563;
            }
            .employee-info {
              background: #f8fafc;
              border: 1px solid #cbd5e1;
              border-radius: 6px;
              padding: 12px;
              margin-bottom: 12px;
            }
            .info-title {
              font-size: 9pt;
              font-weight: bold;
              color: #475569;
              text-transform: uppercase;
              margin-bottom: 8px;
              letter-spacing: 0.5px;
            }
            .info-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 8px;
              font-size: 9.5pt;
            }
            .info-item { line-height: 1.5; }
            .info-label {
              color: #64748b;
              font-size: 8.5pt;
            }
            .info-value {
              color: #1e293b;
              font-weight: 600;
            }
            .single-section {
              border: 1px solid #cbd5e1;
              border-radius: 6px;
              overflow: hidden;
              margin-bottom: 12px;
            }
            .section-header {
              padding: 8px 12px;
              font-weight: bold;
              font-size: 10pt;
              color: white;
            }
            .earnings-header {
              background: linear-gradient(135deg, #059669, #10b981);
            }
            .deductions-header {
              background: linear-gradient(135deg, #dc2626, #ef4444);
            }
            .section-content { padding: 10px 12px; }
            .line-item {
              display: flex;
              justify-content: space-between;
              padding: 6px 0;
              border-bottom: 1px solid #e5e7eb;
              font-size: 9.5pt;
            }
            .line-item:last-child { border-bottom: none; }
            .item-label { color: #374151; }
            .item-value {
              font-weight: 600;
              color: #1f2937;
            }
            .deduction-value { color: #dc2626; }
            .work-summary {
              background: #f8fafc;
              border: 1px solid #cbd5e1;
              border-radius: 6px;
              padding: 10px 12px;
              margin-bottom: 12px;
            }
            .summary-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 12px;
              margin-top: 8px;
            }
            .summary-item {
              text-align: center;
              padding: 8px;
              background: white;
              border: 1px solid #e5e7eb;
              border-radius: 4px;
            }
            .summary-value {
              font-size: 15pt;
              font-weight: bold;
              color: #1e293b;
              display: block;
              margin-bottom: 2px;
            }
            .summary-label {
              font-size: 8.5pt;
              color: #64748b;
            }
            .totals-section {
              border-top: 2px solid #cbd5e1;
              padding-top: 12px;
              margin-top: 12px;
            }
            .total-row {
              display: flex;
              justify-content: space-between;
              padding: 8px 12px;
              margin-bottom: 6px;
              border-radius: 4px;
              font-size: 11pt;
            }
            .gross-pay {
              background: #dbeafe;
              border: 1px solid #93c5fd;
            }
            .total-deductions {
              background: #fee2e2;
              border: 1px solid #fca5a5;
            }
            .net-pay {
              background: linear-gradient(135deg, #059669, #10b981);
              border: none;
              color: white;
              font-weight: bold;
              font-size: 14pt;
              padding: 12px;
            }
            .total-label { font-weight: bold; }
            .total-value { font-weight: bold; }
            .footer {
              margin-top: 15px;
              padding-top: 10px;
              border-top: 1px solid #cbd5e1;
              text-align: center;
              font-size: 8.5pt;
              color: #6b7280;
            }
            .footer p { margin: 3px 0; }
            .no-print {
              position: fixed;
              top: 10px;
              right: 10px;
              z-index: 1000;
            }
            .leave-notice {
              background: #fdf2f8;
              border: 2px solid #ec4899;
              border-radius: 6px;
              padding: 12px;
              margin-bottom: 12px;
            }
            .leave-notice.regular {
              background: #eff6ff;
              border-color: #3b82f6;
            }
            .leave-notice-title {
              font-size: 10pt;
              font-weight: bold;
              color: #831843;
              margin-bottom: 4px;
            }
            .leave-notice.regular .leave-notice-title {
              color: #1e3a8a;
            }
            .leave-notice-text {
              font-size: 8.5pt;
              color: #374151;
              margin-bottom: 6px;
            }
            .leave-suspension-box {
              background: #fce7f3;
              border: 1px solid #f9a8d4;
              border-radius: 4px;
              padding: 8px;
              margin-top: 6px;
            }
            .leave-suspension-title {
              font-size: 8.5pt;
              font-weight: bold;
              color: #831843;
              margin-bottom: 3px;
            }
            .leave-suspension-text {
              font-size: 7.5pt;
              color: #4b5563;
              line-height: 1.3;
              margin-bottom: 4px;
            }
            .leave-badges {
              display: flex;
              gap: 6px;
              flex-wrap: wrap;
              margin-top: 4px;
            }
            .leave-badge {
              font-size: 7.5pt;
              font-weight: bold;
              color: #831843;
              background: #f9a8d4;
              padding: 3px 6px;
              border-radius: 3px;
            }
            @media print {
              body { padding: 0; }
              .no-print { display: none !important; }
              @page {
                size: A4 portrait;
                margin: 10mm;
              }
            }
          </style>
        </head>
        <body>
          <div class="no-print">
            <button onclick="window.print()" style="background: #7c3aed; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 14px; margin-right: 8px;">
              Print / Save as PDF
            </button>
            <button onclick="window.close()" style="background: #6b7280; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 14px;">
              Close
            </button>
          </div>
          <div class="header">
            <div class="company-name">FAST SERVICES CORPORATION</div>
            <div class="company-details">Meycauayan, Bulacan, Philippines</div>
            <div class="company-details">Email: hr@fastservices.com.ph | Phone: (044) 123-4567</div>
            <div class="document-title">PAYROLL SLIP</div>
            <div class="pay-period">
              Pay Period: ${period} | 
              ${getPayPeriodLabel()}
            </div>
          </div>
          <div class="employee-info">
            <div class="info-title">Employee Information</div>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Employee Name</div>
                <div class="info-value">${employee.name}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Employee ID</div>
                <div class="info-value">${employee.id}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Employment Type</div>
                <div class="info-value">${employee.employmentType}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Position</div>
                <div class="info-value">${employee.position}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Department</div>
                <div class="info-value">${employee.department}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Email Address</div>
                <div class="info-value">${employee.email}</div>
              </div>
            </div>
          </div>
          ${payroll.isOnLeave && payroll.leaveStartDate && payroll.leaveEndDate ? `
          <div class="leave-notice ${!payroll.deductionsSuspended ? 'regular' : ''}">
            <div class="leave-notice-title">🏖️ ON LEAVE - ${payroll.leaveType}</div>
            <div class="leave-notice-text">
              <strong>Leave Period:</strong> ${new Date(payroll.leaveStartDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} to ${new Date(payroll.leaveEndDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
            </div>
            ${payroll.deductionsSuspended ? `
            <div class="leave-suspension-box">
              <div class="leave-suspension-title">⚠️ DEDUCTION SUSPENSION ACTIVE</div>
              <div class="leave-suspension-text">
                Government deductions (SSS, PhilHealth, Pag-IBIG, Tax) are <strong>SUSPENDED</strong> from ${new Date(payroll.leaveStartDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to ${new Date(payroll.leaveEndDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to prevent negative payroll.
              </div>
              <div class="leave-badges">
                <span class="leave-badge">SSS: ₱0</span>
                <span class="leave-badge">PhilHealth: ₱0</span>
                <span class="leave-badge">Pag-IBIG: ₱0</span>
                <span class="leave-badge">Tax: ₱0</span>
              </div>
            </div>
            ` : ''}
          </div>
          ` : ''}
          <!-- ✅ DEDUCTIONS FIRST (Single Column) -->
          <div class="single-section">
            <div class="section-header deductions-header">DEDUCTIONS</div>
            <div class="section-content">
              <div class="line-item">
                <span class="item-label">SSS</span>
                <span class="item-value">-₱${payroll.sssContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              <div class="line-item">
                <span class="item-label">PhilHealth</span>
                <span class="item-value">-₱${payroll.philHealthContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              <div class="line-item">
                <span class="item-label">Pag-IBIG</span>
                <span class="item-value">-₱${payroll.pagIbigContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              <div class="line-item">
                <span class="item-label">Withholding Tax</span>
                <span class="item-value">-₱${payroll.withholdingTax.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              ${(() => {
                const printTardinessTotal = payroll.lateDeductions + (payroll.undertimeDeductions || 0) + payroll.absentDeductions;
                if (printTardinessTotal > 0) {
                  return `
                    <div class="line-item">
                      <span class="item-label">Tardiness</span>
                      <span class="item-value">-₱${printTardinessTotal.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  `;
                }
                return '';
              })()}
              ${(() => {
                // ✅ GET DEFERRED BALANCE FOR PRINT
                const printPeriodLabel = (() => {
                  const monthIndex = getMonthIndex(month);
                  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
                  const range = cutoffPeriod === 'first-half' ? '1-15' : cutoffPeriod === 'second-half' ? '16-' + lastDay : '1-' + lastDay;
                  return month + ' ' + range + ', ' + year;
                })();
                
                const printDeferredFromPrevious = getDeferredBalanceFromPreviousCutoff(employee.id, printPeriodLabel);
                
                if (printDeferredFromPrevious > 0) {
                  return `
                    <div class="line-item">
                      <span class="item-label">Deferred from Previous Period</span>
                      <span class="item-value">-₱${printDeferredFromPrevious.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  `;
                }
                return '';
              })()}
            </div>
          </div>
          <div class="total-row total-deductions">
            <span class="total-label">TOTAL DEDUCTIONS</span>
            <span class="total-value">₱${payroll.totalDeductions.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          
          <!-- ✅ EARNINGS SECOND (Single Column) -->
          <div class="single-section">
            <div class="section-header earnings-header">EARNINGS</div>
            <div class="section-content">
              <div class="line-item">
                <span class="item-label">Basic Pay</span>
                <span class="item-value">₱${payroll.basicPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              <div class="line-item">
                <span class="item-label">Overtime (${payroll.overtimeHours.toFixed(2)} hrs)</span>
                <span class="item-value">₱${payroll.overtimePay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              ${(() => {
                const hasRestDayPay = (payroll.restDayPay || 0) > 0;
                let html = '';
                
                if (hasRestDayPay) {
                  // Show Rest Day Pay with formula
                  const restDayLabel = (() => {
                    if (payroll.restDayType === 'regular_holiday') {
                      return payroll.restDayHasNightShift 
                        ? 'Rest Day Pay (RH+RD+ND: 2.86×)' 
                        : 'Rest Day Pay (2.60×)';
                    } else if (payroll.restDayType === 'special_holiday') {
                      return payroll.restDayHasNightShift 
                        ? 'Rest Day Pay (SH+RD+ND: 1.65×)' 
                        : 'Rest Day Pay (1.50×)';
                    } else {
                      return payroll.restDayHasNightShift 
                        ? 'Rest Day Pay (RD+ND: 1.43×)' 
                        : 'Rest Day Pay (1.30×)';
                    }
                  })();
                  html += `
                    <div class="line-item">
                      <span class="item-label">${restDayLabel}</span>
                      <span class="item-value">₱${payroll.restDayPay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  `;
                } else {
                  // Show Night Diff & Holiday Pay separately
                  html += `
                    <div class="line-item">
                      <span class="item-label">Night Differential</span>
                      <span class="item-value">₱${payroll.nightDiffPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div class="line-item">
                      <span class="item-label">Holiday Pay</span>
                      <span class="item-value">₱${payroll.holidayPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  `;
                }
                
                // Add Leave Pay if applicable
                if ((payroll.leavePay || 0) > 0) {
                  html += `
                    <div class="line-item">
                      <span class="item-label">Leave Pay</span>
                      <span class="item-value">₱${payroll.leavePay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  `;
                }
                
                // Add Additional Shift Pay if applicable
                if ((payroll.additionalShiftPay || 0) > 0 && (payroll.additionalShiftCount || 0) > 0) {
                  const shiftLabel = `Additional Shift Pay (${payroll.additionalShiftCount} shift${payroll.additionalShiftCount! > 1 ? 's' : ''})`;
                  html += `
                    <div class="line-item">
                      <span class="item-label">${shiftLabel}</span>
                      <span class="item-value">₱${payroll.additionalShiftPay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  `;
                }
                
                return html;
              })()}
            </div>
          </div>
          <div class="total-row gross-pay">
            <span class="total-label">GROSS PAY</span>
            <span class="total-value">₱${payroll.grossPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          
          <div class="total-row net-pay">
            <span class="total-label">NET PAY</span>
            <span class="total-value">₱${formatNetPay(payroll.netPay)}</span>
          </div>
        </body>
      </html>
    `;
    
    printDocument(printContent, {
      onSuccess: () => {
        toast.success('Print Completed!', {
          description: 'Payslip printed successfully'
        });
      },
      onError: (error) => {
        toast.error('Print Failed', {
          description: error
        });
      },
      onCancel: () => {
        toast.info('Print Cancelled', {
          description: 'Print operation was cancelled'
        });
      },
    });
  };

  return (
    <div 
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Payslip Preview</h2>
            <p className="text-blue-100 text-sm mt-1">Review and download payslip</p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="bg-gray-50 border-b border-gray-200 p-4 flex gap-3">
          <button
            onClick={handleDownloadPDF}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors font-medium"
          >
            <Download className="w-5 h-5" />
            Download as PDF
          </button>
          <button
            onClick={handleDownloadExcel}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium"
          >
            <FileText className="w-5 h-5" />
            Download as Excel
          </button>
          <button
            onClick={handlePrint}
            className="px-6 py-3 bg-gray-700 hover:bg-gray-800 text-white rounded-lg transition-colors font-medium"
          >
            Print
          </button>
        </div>

        <div className="p-8 bg-white">
          <div className="text-center border-b-2 border-blue-600 pb-2 mb-3">
            <h1 className="text-xl font-bold text-gray-900 mb-0.5">FAST SERVICES CORPORATION</h1>
            <p className="text-xs text-gray-600">Meycauayan, Bulacan | hr@fastservices.com.ph | (044) 123-4567</p>
          </div>

          <div className="text-center mb-3">
            <h2 className="text-lg font-bold text-gray-800 mb-0">PAYROLL SLIP</h2>
            <p className="text-xs text-gray-600">
              Pay Period: <span className="font-semibold">{period}</span> | 
              {getPayPeriodLabel()}
            </p>
          </div>

          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded p-2.5 mb-3">
            <h3 className="text-xs font-bold text-gray-700 mb-1.5 uppercase">Employee Information</h3>
            <div className="grid grid-cols-3 gap-x-4 gap-y-1 text-xs">
              <div>
                <span className="text-gray-500">Name: </span>
                <span className="text-gray-900 font-semibold">{employee.name}</span>
              </div>
              <div>
                <span className="text-gray-500">ID: </span>
                <span className="text-gray-900 font-semibold">{employee.id}</span>
              </div>
              <div>
                <span className="text-gray-500">Type: </span>
                <span className="text-gray-900 font-semibold">{employee.employmentType}</span>
              </div>
              <div>
                <span className="text-gray-500">Position: </span>
                <span className="text-gray-900 font-semibold">{employee.position}</span>
              </div>
              <div>
                <span className="text-gray-500">Department: </span>
                <span className="text-gray-900 font-semibold">{employee.department}</span>
              </div>
              <div>
                <span className="text-gray-500">Email: </span>
                <span className="text-gray-900 font-semibold text-xs">{employee.email}</span>
              </div>
            </div>
          </div>

          {/* ✅ LEAVE NOTICE BANNER - SHOW IF EMPLOYEE IS ON LEAVE */}
          {payroll.isOnLeave && payroll.leaveStartDate && payroll.leaveEndDate && (
            <div className={`mb-3 p-3 rounded-lg border-2 ${
              payroll.deductionsSuspended 
                ? 'bg-pink-50 border-pink-300' 
                : 'bg-blue-50 border-blue-300'
            }`}>
              <div className="flex items-start gap-2">
                <div className={`p-1.5 rounded ${
                  payroll.deductionsSuspended 
                    ? 'bg-pink-200' 
                    : 'bg-blue-200'
                }`}>
                  <svg className={`w-4 h-4 ${
                    payroll.deductionsSuspended 
                      ? 'text-pink-700' 
                      : 'text-blue-700'
                  }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h4 className={`text-xs font-bold mb-0.5 ${
                    payroll.deductionsSuspended 
                      ? 'text-pink-800' 
                      : 'text-blue-800'
                  }`}>
                    🏖️ ON LEAVE - {payroll.leaveType}
                  </h4>
                  <p className="text-xs text-gray-700 mb-1">
                    <strong>Leave Period:</strong> {new Date(payroll.leaveStartDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} to {new Date(payroll.leaveEndDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </p>
                  {payroll.deductionsSuspended && (
                    <div className="bg-pink-100 border border-pink-200 rounded p-2 mt-1">
                      <p className="text-[10px] text-pink-800 font-semibold mb-0.5">
                        ⚠️ DEDUCTION SUSPENSION ACTIVE
                      </p>
                      <p className="text-[9px] text-gray-700">
                        Government deductions (SSS, PhilHealth, Pag-IBIG, Tax) are <strong>SUSPENDED</strong> from {new Date(payroll.leaveStartDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to {new Date(payroll.leaveEndDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to prevent negative payroll.
                      </p>
                      <div className="mt-1 flex gap-1 text-[9px]">
                        <span className="px-1.5 py-0.5 bg-pink-200 text-pink-800 rounded font-semibold">SSS: ₱0</span>
                        <span className="px-1.5 py-0.5 bg-pink-200 text-pink-800 rounded font-semibold">PhilHealth: ₱0</span>
                        <span className="px-1.5 py-0.5 bg-pink-200 text-pink-800 rounded font-semibold">Pag-IBIG: ₱0</span>
                        <span className="px-1.5 py-0.5 bg-pink-200 text-pink-800 rounded font-semibold">Tax: ₱0</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ✅ DEDUCTIONS FIRST (Single Column) */}
          <div className="border border-red-200 rounded overflow-hidden mb-3">
            <div className="bg-gradient-to-r from-red-500 to-red-600 text-white py-1 px-2">
              <h3 className="text-xs font-bold uppercase">Deductions</h3>
            </div>
            <div className="p-2 space-y-0.5">
              <div className="flex justify-between py-1 border-b border-gray-200">
                <span className="text-gray-700 text-xs">SSS</span>
                <span className="text-gray-900 font-semibold text-xs">-₱{payroll.sssContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-200">
                <span className="text-gray-700 text-xs">PhilHealth</span>
                <span className="text-gray-900 font-semibold text-xs">-₱{payroll.philHealthContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-200">
                <span className="text-gray-700 text-xs">Pag-IBIG</span>
                <span className="text-gray-900 font-semibold text-xs">-₱{payroll.pagIbigContribution.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-200">
                <span className="text-gray-700 text-xs">Withholding Tax</span>
                <span className="text-gray-900 font-semibold text-xs">-₱{payroll.withholdingTax.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              {(() => {
                const previewTardinessTotal = payroll.lateDeductions + (payroll.undertimeDeductions || 0) + payroll.absentDeductions;
                if (previewTardinessTotal > 0) {
                  return (
                    <div className="flex justify-between py-1 border-b border-gray-200">
                      <span className="text-gray-700 text-xs">Tardiness</span>
                      <span className="text-gray-900 font-semibold text-xs">-₱{previewTardinessTotal.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  );
                }
                return null;
              })()}
              
              {/* ✅ DEFERRED FROM PREVIOUS PERIOD */}
              {(() => {
                const previewPeriodLabel = (() => {
                  const monthIndex = getMonthIndex(month);
                  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
                  const range = cutoffPeriod === 'first-half' ? `1-15` : cutoffPeriod === 'second-half' ? `16-${lastDay}` : `1-${lastDay}`;
                  return `${month} ${range}, ${year}`;
                })();
                
                const previewDeferredFromPrevious = getDeferredBalanceFromPreviousCutoff(employee.id, previewPeriodLabel);
                
                if (previewDeferredFromPrevious > 0) {
                  return (
                    <div className="flex justify-between py-1">
                      <span className="text-gray-700 text-xs">Deferred from Previous Period</span>
                      <span className="text-gray-900 font-semibold text-xs">-₱{previewDeferredFromPrevious.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  );
                }
                return null;
              })()}
            </div>
          </div>

          <div className="flex justify-between items-center py-2 px-3 bg-red-50 border border-red-200 rounded mb-3">
            <span className="text-red-800 font-bold text-sm">TOTAL DEDUCTIONS</span>
            <span className="text-red-900 font-bold text-lg">₱{payroll.totalDeductions.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>

          {/* ✅ EARNINGS SECOND (Single Column) */}
          <div className="border border-green-200 rounded overflow-hidden mb-3">
            <div className="bg-gradient-to-r from-green-500 to-green-600 text-white py-1 px-2">
              <h3 className="text-xs font-bold uppercase">Earnings</h3>
            </div>
            <div className="p-2 space-y-0.5">
              <div className="flex justify-between py-1 border-b border-gray-200">
                <span className="text-gray-700 text-xs">Basic Pay</span>
                <span className="text-gray-900 font-semibold text-xs">₱{payroll.basicPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-200">
                <span className="text-gray-700 text-xs">Overtime ({payroll.overtimeHours.toFixed(2)} hrs)</span>
                <span className="text-gray-900 font-semibold text-xs">₱{payroll.overtimePay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
              </div>
              {/* ✅ CONDITIONAL DISPLAY - Hide Night Diff & Holiday Pay when consolidated into Rest Day Pay */}
              {(() => {
                const hasRestDayPay = (payroll.restDayPay || 0) > 0;
                const elements = [];
                
                if (hasRestDayPay) {
                  // Show Rest Day Pay with formula
                  const restDayLabel = (() => {
                    if (payroll.restDayType === 'regular_holiday') {
                      return payroll.restDayHasNightShift 
                        ? 'Rest Day Pay (RH+RD+ND: 2.86×)' 
                        : 'Rest Day Pay (2.60×)';
                    } else if (payroll.restDayType === 'special_holiday') {
                      return payroll.restDayHasNightShift 
                        ? 'Rest Day Pay (SH+RD+ND: 1.65×)' 
                        : 'Rest Day Pay (1.50×)';
                    } else {
                      return payroll.restDayHasNightShift 
                        ? 'Rest Day Pay (RD+ND: 1.43×)' 
                        : 'Rest Day Pay (1.30×)';
                    }
                  })();
                  elements.push(
                    <div key="rest-day-pay" className="flex justify-between py-1 border-b border-gray-200">
                      <span className="text-gray-700 text-xs">{restDayLabel}</span>
                      <span className="text-gray-900 font-semibold text-xs">₱{payroll.restDayPay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  );
                } else {
                  // Show Night Diff & Holiday Pay separately
                  elements.push(
                    <div key="night-diff" className="flex justify-between py-1 border-b border-gray-200">
                      <span className="text-gray-700 text-xs">Night Differential</span>
                      <span className="text-gray-900 font-semibold text-xs">₱{payroll.nightDiffPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  );
                  elements.push(
                    <div key="holiday-pay" className="flex justify-between py-1 border-b border-gray-200">
                      <span className="text-gray-700 text-xs">Holiday Pay</span>
                      <span className="text-gray-900 font-semibold text-xs">₱{payroll.holidayPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  );
                }
                
                // Add Leave Pay if applicable
                if ((payroll.leavePay || 0) > 0) {
                  elements.push(
                    <div key="leave-pay" className="flex justify-between py-1 border-b border-gray-200">
                      <span className="text-gray-700 text-xs">Leave Pay</span>
                      <span className="text-gray-900 font-semibold text-xs">₱{payroll.leavePay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  );
                }
                
                // Add Additional Shift Pay if applicable
                if ((payroll.additionalShiftPay || 0) > 0 && (payroll.additionalShiftCount || 0) > 0) {
                  const shiftLabel = `Additional Shift Pay (${payroll.additionalShiftCount} shift${payroll.additionalShiftCount! > 1 ? 's' : ''})`;
                  elements.push(
                    <div key="additional-shift" className="flex justify-between py-1">
                      <span className="text-gray-700 text-xs">{shiftLabel}</span>
                      <span className="text-gray-900 font-semibold text-xs">₱{payroll.additionalShiftPay!.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                  );
                }
                
                return <>{elements}</>;
              })()}
            </div>
          </div>

          <div className="flex justify-between items-center py-2 px-3 bg-blue-50 border border-blue-200 rounded mb-3">
            <span className="text-blue-800 font-bold text-sm">GROSS PAY</span>
            <span className="text-blue-900 font-bold text-lg">₱{payroll.grossPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>

          <div className="flex justify-between items-center py-2.5 px-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded shadow-lg">
            <span className="font-bold text-base">NET PAY</span>
            <span className="font-bold text-2xl">₱{formatNetPay(payroll.netPay)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}