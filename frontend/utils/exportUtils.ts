// Export utilities for PDF and Excel generation
import { printDocument } from './printManager';
import { getDeferredBalanceFromPreviousCutoff } from './deferredBalanceCarryover';

// PDF Export utility
export const exportToPDF = (title: string, content: any, filename: string) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: Arial, sans-serif; 
          padding: 40px;
          background: white;
          color: #000;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          border-bottom: 3px solid #1a1f37;
          padding-bottom: 20px;
        }
        .company-name {
          font-size: 24px;
          font-weight: bold;
          color: #1a1f37;
          margin-bottom: 5px;
        }
        .company-address {
          font-size: 12px;
          color: #666;
        }
        .document-title {
          font-size: 20px;
          font-weight: bold;
          margin: 20px 0;
          text-align: center;
          text-transform: uppercase;
        }
        .info-section {
          margin: 20px 0;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          border-bottom: 1px solid #eee;
        }
        .info-label {
          font-weight: bold;
          color: #333;
        }
        .info-value {
          color: #666;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 12px;
          text-align: left;
        }
        th {
          background-color: #1a1f37;
          color: white;
          font-weight: bold;
        }
        tr:nth-child(even) {
          background-color: #f9f9f9;
        }
        .summary-section {
          margin-top: 30px;
          padding: 20px;
          background: #f5f5f5;
          border-radius: 8px;
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          font-size: 14px;
        }
        .summary-row.total {
          font-size: 18px;
          font-weight: bold;
          border-top: 2px solid #1a1f37;
          margin-top: 10px;
          padding-top: 10px;
        }
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 2px solid #1a1f37;
          text-align: center;
          font-size: 12px;
          color: #666;
        }
        .signatures {
          display: flex;
          justify-content: space-around;
          margin-top: 60px;
        }
        .signature-line {
          text-align: center;
          min-width: 200px;
        }
        .signature-line div:first-child {
          border-top: 1px solid #000;
          margin-bottom: 5px;
          padding-top: 5px;
        }
        @media print {
          body { padding: 20px; }
          .no-print { display: none !important; }
        }
      </style>
    </head>
    <body>
      ${content}
      <div class="footer">
        <p>Generated on ${new Date().toLocaleString('en-PH', { timeZone: 'Asia/Manila' })}</p>
        <p>Fast Services Corporation - LAN-Based Automated Payroll & Workforce Scheduling System</p>
      </div>
    </body>
    </html>
  `;

  // Use the centralized print manager instead of window.open()
  printDocument(html, {
    onSuccess: () => console.log('✅ Document printed successfully'),
    onError: (error) => console.error('❌ Print error:', error),
    onCancel: () => console.log('🚫 Print cancelled')
  });
};

// Excel Export utility (CSV format)
export const exportToExcel = (data: any[], filename: string, sheetName: string = 'Sheet1') => {
  if (data.length === 0) return;

  // Convert data to CSV format
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Escape commas and quotes
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    )
  ].join('\n');

  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// Helper function to generate a single payslip HTML
const generateSinglePayslipHTML = (payslip: any, pageBreak: boolean = false): string => {
  // ✅ Calculate previous deferred amount (from previous cutoff)
  const previousDeferred = getDeferredBalanceFromPreviousCutoff(payslip.employeeId, payslip.payPeriod);
  
  return `
    <div style="${pageBreak ? 'page-break-before: always; padding-top: 15mm;' : ''}">
      <div class="header">
        <div class="company-name">FAST SERVICES CORPORATION</div>
        <div class="company-details">Meycauayan, Bulacan, Philippines</div>
        <div class="company-details">Email: hr@fastservices.com.ph | Phone: (044) 123-4567</div>
        <div class="document-title">PAYROLL SLIP</div>
        <div class="pay-period">
          Pay Period: ${payslip.payPeriod} | 
          Payment Date: ${payslip.paymentDate}
        </div>
      </div>
      <div class="employee-info">
        <div class="info-title">Employee Information</div>
        <div class="info-grid">
          <div class="info-item">
            <div class="info-label">Employee Name</div>
            <div class="info-value">${payslip.employeeName}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Employee ID</div>
            <div class="info-value">${payslip.employeeId}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Department</div>
            <div class="info-value">${payslip.department}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Position</div>
            <div class="info-value">${payslip.position}</div>
          </div>
        </div>
      </div>
      <!-- ✅ DEDUCTIONS FIRST (Single Column) -->
      <div class="single-section">
        <div class="section-header deductions-header">DEDUCTIONS</div>
        <div class="section-content">
          <div class="line-item">
            <span class="item-label">SSS Contribution</span>
            <span class="item-value">-₱${(payslip.sss || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          <div class="line-item">
            <span class="item-label">PhilHealth</span>
            <span class="item-value">-₱${(payslip.philHealth || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          <div class="line-item">
            <span class="item-label">Pag-IBIG</span>
            <span class="item-value">-₱${(payslip.pagIbig || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          <div class="line-item">
            <span class="item-label">Withholding Tax</span>
            <span class="item-value">-₱${(payslip.withholdingTax || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          ${(payslip.lateUndertime || 0) > 0 ? `
          <div class="line-item">
            <span class="item-label">Tardiness</span>
            <span class="item-value">-₱${(payslip.lateUndertime || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          ` : ''}
          ${previousDeferred > 0 ? `
          <div class="line-item">
            <span class="item-label">Deferred from Previous Period</span>
            <span class="item-value">-₱${previousDeferred.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          ` : ''}
          ${(payslip.otherDeductions || 0) > 0 ? `
          <div class="line-item">
            <span class="item-label">Other Deductions</span>
            <span class="item-value">-₱${(payslip.otherDeductions || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          ` : ''}
        </div>
      </div>
      <div class="total-row total-deductions">
        <span class="total-label">TOTAL DEDUCTIONS</span>
        <span class="total-value">₱${(payslip.totalDeductions || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
      </div>
      
      <!-- ✅ EARNINGS SECOND (Single Column) -->
      <div class="single-section">
        <div class="section-header earnings-header">EARNINGS</div>
        <div class="section-content">
          <div class="line-item">
            <span class="item-label">Basic Pay</span>
            <span class="item-value">₱${(payslip.basicSalary || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          <div class="line-item">
            <span class="item-label">Overtime Pay</span>
            <span class="item-value">₱${(payslip.overtimePay || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          ${(() => {
            // Check if has Rest Day Pay (consolidated)
            const hasRestDayPay = (payslip.restDayPay || 0) > 0;
            
            if (hasRestDayPay) {
              // Show Rest Day Pay with multiplier label
              const restDayLabel = (() => {
                if (payslip.restDayType === 'regular_holiday') {
                  return payslip.restDayHasNightShift 
                    ? 'Rest Day Pay (RH+RD+ND: 2.86×)' 
                    : 'Rest Day Pay (2.60×)';
                } else if (payslip.restDayType === 'special_holiday') {
                  return payslip.restDayHasNightShift 
                    ? 'Rest Day Pay (SH+RD+ND: 1.65×)' 
                    : 'Rest Day Pay (1.50×)';
                } else {
                  return payslip.restDayHasNightShift 
                    ? 'Rest Day Pay (RD+ND: 1.43×)' 
                    : 'Rest Day Pay (1.30×)';
                }
              })();
              
              return `
                <div class="line-item">
                  <span class="item-label">${restDayLabel}</span>
                  <span class="item-value">₱${(payslip.restDayPay || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                </div>
              `;
            } else {
              // Show Night Diff & Holiday Pay separately
              return `
                <div class="line-item">
                  <span class="item-label">Night Differential</span>
                  <span class="item-value">₱${(payslip.nightDifferential || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                </div>
                <div class="line-item">
                  <span class="item-label">Holiday Pay</span>
                  <span class="item-value">₱${(payslip.holidayPay || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                </div>
              `;
            }
          })()}
          ${(payslip.leavePay || 0) > 0 ? `
            <div class="line-item">
              <span class="item-label">Leave Pay</span>
              <span class="item-value">₱${(payslip.leavePay || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
            </div>
          ` : ''}
          ${(payslip.additionalShiftPay || 0) > 0 && (payslip.additionalShiftCount || 0) > 0 ? `
            <div class="line-item">
              <span class="item-label">Additional Shift Pay (${payslip.additionalShiftCount} shift${payslip.additionalShiftCount > 1 ? 's' : ''})</span>
              <span class="item-value">₱${(payslip.additionalShiftPay || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
            </div>
          ` : ''}
        </div>
      </div>
      <div class="total-row gross-pay">
        <span class="total-label">GROSS PAY</span>
        <span class="total-value">₱${(payslip.grossPay || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
      </div>
      
      <div class="total-row net-pay">
        <span class="total-label">NET PAY</span>
        <span class="total-value">₱${Math.round(payslip.netPay || 0).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
      </div>
    </div>
  `;
};

// Generate Payslip PDF - Supports single payslip or array of payslips
export const generatePayslipPDF = (payslipOrArray: any | any[]): Promise<void> => {
  return new Promise((resolve, reject) => {
    // Check if it's an array or single payslip
    const payslips = Array.isArray(payslipOrArray) ? payslipOrArray : [payslipOrArray];
    const isMultiPage = payslips.length > 1;
    
    // Generate HTML for all payslips
    const payslipsHTML = payslips.map((payslip, index) => 
      generateSinglePayslipHTML(payslip, index > 0)
    ).join('');
    
    const title = isMultiPage 
      ? `All Payslips - ${payslips[0].payPeriod}` 
      : `Payslip - ${payslips[0].employeeName} - ${payslips[0].payPeriod}`;
    
    const printContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>${title}</title>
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
          ${isMultiPage ? `<div style="margin-left: 16px; display: inline; color: #6b7280; font-size: 14px;">📄 ${payslips.length} pages total</div>` : ''}
        </div>
        ${payslipsHTML}
      </body>
    </html>
  `;
  
    // Use the centralized print manager with Promise callbacks
    printDocument(printContent, {
      onSuccess: () => {
        console.log('✅ Payslip dialog closed (printed or cancelled)');
        resolve(); // ✅ Resolve regardless - user made their choice
      },
      onError: (error) => {
        console.error('❌ Print error:', error);
        reject(new Error(error)); // Only reject on actual errors
      },
      onCancel: () => {
        console.log('⚠️ Print timeout');
        resolve(); // Resolve on timeout too
      }
    });
  });
};

// Generate Attendance Report PDF
export const generateAttendanceReportPDF = (data: any[], period: string) => {
  const tableRows = data.map(record => `
    <tr>
      <td>${record.employeeId}</td>
      <td>${record.employeeName}</td>
      <td style="text-align: center;">${record.daysPresent}</td>
      <td style="text-align: center;">${record.daysAbsent}</td>
      <td style="text-align: center;">${record.daysLate}</td>
      <td style="text-align: center;">${record.totalOT}</td>
    </tr>
  `).join('');

  const content = `
    <div class="header">
      <div class="company-name">FAST SERVICES CORPORATION</div>
      <div class="company-address">Meycauayan, Bulacan | Tel: (044) 123-4567</div>
    </div>

    <div class="document-title">Attendance Summary Report</div>

    <div class="info-section">
      <div class="info-row">
        <span class="info-label">Report Period:</span>
        <span class="info-value">${period}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Total Employees:</span>
        <span class="info-value">${data.length}</span>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Employee ID</th>
          <th>Employee Name</th>
          <th style="text-align: center;">Present</th>
          <th style="text-align: center;">Absent</th>
          <th style="text-align: center;">Late</th>
          <th style="text-align: center;">OT Hours</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>

    <div class="signatures">
      <div class="signature-line">
        <div>_________________________</div>
        <div>Prepared By</div>
      </div>
      <div class="signature-line">
        <div>_________________________</div>
        <div>Reviewed By</div>
      </div>
      <div class="signature-line">
        <div>_________________________</div>
        <div>Approved By</div>
      </div>
    </div>
  `;

  exportToPDF(
    'Attendance Report',
    content,
    `Attendance_Report_${period.replace(/\s+/g, '_')}.pdf`
  );
};

// Export payroll data to Excel
export const exportPayrollToExcel = (data: any[], filename: string) => {
  const excelData = data.map(item => ({
    'Employee ID': item.employeeId,
    'Employee Name': item.employeeName,
    'Department': item.department,
    'Position': item.position,
    'Basic Salary': item.basicSalary,
    'Overtime': item.overtimePay,
    'Night Diff': item.nightDifferential,
    'Allowances': item.allowances,
    'Gross Pay': item.grossPay,
    'SSS': item.sss,
    'PhilHealth': item.philHealth,
    'Pag-IBIG': item.pagIbig,
    'Withholding Tax': item.withholdingTax,
    'Tardiness': item.lateUndertime,
    'Other Deductions': item.otherDeductions,
    'Total Deductions': item.totalDeductions,
    'Net Pay': item.netPay,
    'Status': item.status
  }));

  exportToExcel(excelData, filename, 'Payroll Data');
};

// ==================== PAYROLL SUMMARY PDF ====================

interface PayrollSummaryData {
  period: string;
  totalGrossPay: number;
  totalDeductions: number;
  totalNetPay: number;
  employeeCount: number;
  totalSSS: number;
  totalPhilHealth: number;
  totalPagibig: number;
  totalTax: number;
  status: string;
  generatedDate: string;
}

export const generatePayrollSummaryPDF = (data: PayrollSummaryData): Promise<void> => {
  return new Promise((resolve, reject) => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Payroll Summary - ${data.period}</title>
        <style>
          @page {
            size: Letter;
            margin: 0.5in;
          }
          
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: white;
            color: #000;
            line-height: 1.4;
          }
          
          .container {
            max-width: 100%;
            margin: 0 auto;
          }
          
          /* Header Section */
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 3px solid #1a1f37;
            padding-bottom: 20px;
          }
          
          .company-logo {
            font-size: 28px;
            font-weight: bold;
            color: #1a1f37;
            margin-bottom: 5px;
          }
          
          .company-name {
            font-size: 20px;
            font-weight: bold;
            color: #1a1f37;
            margin-bottom: 3px;
          }
          
          .company-address {
            font-size: 11px;
            color: #666;
            line-height: 1.6;
          }
          
          .document-title {
            font-size: 22px;
            font-weight: bold;
            margin: 25px 0 20px 0;
            text-align: center;
            color: #1a1f37;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          
          /* Period Info */
          .period-info {
            background: #f8f9fa;
            border: 2px solid #dee2e6;
            border-radius: 8px;
            padding: 15px;
            margin-bottom: 30px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          
          .period-label {
            font-size: 12px;
            color: #666;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          
          .period-value {
            font-size: 16px;
            font-weight: bold;
            color: #1a1f37;
            margin-top: 3px;
          }
          
          .status-badge {
            display: inline-block;
            padding: 6px 16px;
            border-radius: 20px;
            font-size: 13px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          
          .status-released {
            background: #d4edda;
            color: #155724;
            border: 2px solid #28a745;
          }
          
          .status-locked {
            background: #fff3cd;
            color: #856404;
            border: 2px solid #ffc107;
          }
          
          .status-computed {
            background: #cfe2ff;
            color: #084298;
            border: 2px solid #0d6efd;
          }
          
          /* Summary Cards Grid */
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 15px;
            margin-bottom: 30px;
          }
          
          .summary-card {
            border: 2px solid #dee2e6;
            border-radius: 8px;
            padding: 15px;
            background: #f8f9fa;
          }
          
          .summary-card.gross {
            border-color: #28a745;
            background: #d4edda;
          }
          
          .summary-card.deductions {
            border-color: #dc3545;
            background: #f8d7da;
          }
          
          .summary-card.netpay {
            border-color: #0d6efd;
            background: #cfe2ff;
          }
          
          .summary-card.employees {
            border-color: #6f42c1;
            background: #e2d9f3;
          }
          
          .card-label {
            font-size: 11px;
            color: #666;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 8px;
          }
          
          .card-value {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          
          .card-value.green { color: #28a745; }
          .card-value.red { color: #dc3545; }
          .card-value.blue { color: #0d6efd; }
          .card-value.purple { color: #6f42c1; }
          
          .card-subtitle {
            font-size: 10px;
            color: #666;
          }
          
          /* Government Remittances Section */
          .section-title {
            font-size: 16px;
            font-weight: bold;
            color: #1a1f37;
            margin: 30px 0 15px 0;
            padding-bottom: 10px;
            border-bottom: 2px solid #dee2e6;
          }
          
          .remittances-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 15px;
            margin-bottom: 30px;
          }
          
          .remittance-card {
            border-radius: 8px;
            padding: 15px;
            border: 2px solid;
          }
          
          .remittance-card.sss {
            background: #d1ecf1;
            border-color: #0d6efd;
          }
          
          .remittance-card.philhealth {
            background: #d4edda;
            border-color: #28a745;
          }
          
          .remittance-card.pagibig {
            background: #fff3cd;
            border-color: #ffc107;
          }
          
          .remittance-card.tax {
            background: #f8d7da;
            border-color: #dc3545;
          }
          
          .remittance-label {
            font-size: 11px;
            color: #666;
            margin-bottom: 5px;
          }
          
          .remittance-value {
            font-size: 20px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          
          .remittance-value.blue { color: #0d6efd; }
          .remittance-value.green { color: #28a745; }
          .remittance-value.yellow { color: #fd7e14; }
          .remittance-value.red { color: #dc3545; }
          
          .remittance-note {
            font-size: 9px;
            color: #666;
            font-style: italic;
          }
          
          /* Footer Section */
          .footer {
            margin-top: 50px;
            padding-top: 20px;
            border-top: 2px solid #dee2e6;
          }
          
          .signatures {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 30px;
            margin-top: 40px;
          }
          
          .signature-box {
            text-align: center;
          }
          
          .signature-line {
            border-top: 2px solid #000;
            margin-bottom: 8px;
            padding-top: 5px;
            font-size: 12px;
            font-weight: bold;
          }
          
          .signature-role {
            font-size: 10px;
            color: #666;
            text-transform: uppercase;
          }
          
          .generated-info {
            text-align: center;
            margin-top: 30px;
            font-size: 10px;
            color: #999;
          }
          
          /* Print Optimization */
          @media print {
            body {
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }
            
            .summary-card,
            .remittance-card {
              break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <!-- Header -->
          <div class="header">
            <div class="company-logo">🏢 FAST SERVICES</div>
            <div class="company-name">FAST SERVICES CORPORATION</div>
            <div class="company-address">
              Meycauayan, Bulacan<br>
              Tel: (044) 123-4567 | Email: hr@fastservices.com
            </div>
          </div>
          
          <!-- Document Title -->
          <div class="document-title">Payroll Summary Report</div>
          
          <!-- Period Info -->
          <div class="period-info">
            <div>
              <div class="period-label">Payroll Period</div>
              <div class="period-value">${data.period}</div>
            </div>
            <div>
              <span class="status-badge status-${data.status.toLowerCase()}">${data.status}</span>
            </div>
          </div>
          
          <!-- Summary Cards -->
          <div class="summary-grid">
            <div class="summary-card gross">
              <div class="card-label">Total Gross Pay</div>
              <div class="card-value green">₱${data.totalGrossPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
              <div class="card-subtitle">Before deductions</div>
            </div>
            
            <div class="summary-card deductions">
              <div class="card-label">Total Deductions</div>
              <div class="card-value red">₱${data.totalDeductions.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
              <div class="card-subtitle">All deductions</div>
            </div>
            
            <div class="summary-card netpay">
              <div class="card-label">Total Net Pay</div>
              <div class="card-value blue">₱${data.totalNetPay.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
              <div class="card-subtitle">To be paid out</div>
            </div>
            
            <div class="summary-card employees">
              <div class="card-label">Employees</div>
              <div class="card-value purple">${data.employeeCount}</div>
              <div class="card-subtitle">In this period</div>
            </div>
          </div>
          
          <!-- Government Remittances -->
          <div class="section-title">Government Remittances Summary</div>
          <div class="remittances-grid">
            <div class="remittance-card sss">
              <div class="remittance-label">SSS Total</div>
              <div class="remittance-value blue">₱${data.totalSSS.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
              <div class="remittance-note">Employee share (semi-monthly)</div>
            </div>
            
            <div class="remittance-card philhealth">
              <div class="remittance-label">PhilHealth Total</div>
              <div class="remittance-value green">₱${data.totalPhilHealth.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
              <div class="remittance-note">Employee share (semi-monthly)</div>
            </div>
            
            <div class="remittance-card pagibig">
              <div class="remittance-label">Pag-IBIG Total</div>
              <div class="remittance-value yellow">₱${data.totalPagibig.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
              <div class="remittance-note">Employee share (semi-monthly)</div>
            </div>
            
            <div class="remittance-card tax">
              <div class="remittance-label">Withholding Tax</div>
              <div class="remittance-value red">₱${data.totalTax.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
              <div class="remittance-note">To be remitted to BIR (semi-monthly)</div>
            </div>
          </div>
          
          <!-- Footer -->
          <div class="footer">
            <div class="signatures">
              <div class="signature-box">
                <div class="signature-line">Prepared By</div>
                <div class="signature-role">Accounting Department</div>
              </div>
              <div class="signature-box">
                <div class="signature-line">Reviewed By</div>
                <div class="signature-role">HR Department</div>
              </div>
              <div class="signature-box">
                <div class="signature-line">Approved By</div>
                <div class="signature-role">Management</div>
              </div>
            </div>
            
            <div class="generated-info">
              Generated on ${data.generatedDate}<br>
              This is a computer-generated document. No signature required.
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    try {
      printDocument(
        html,
        `Payroll_Summary_${data.period.replace(/\s+/g, '_')}.pdf`,
        (success) => {
          if (success) {
            resolve();
          } else {
            reject(new Error('Failed to generate PDF'));
          }
        }
      );
    } catch (error) {
      reject(error);
    }
  });
};