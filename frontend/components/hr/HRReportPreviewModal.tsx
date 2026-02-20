import { X, Download, Printer, FileSpreadsheet } from 'lucide-react';
import { useRef } from 'react';
import * as XLSX from 'xlsx';

interface HRReportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportTitle: string;
  reportData: any;
  reportType: string;
  period: string;
  onDownload: () => void;
}

function HRReportPreviewModal({
  isOpen,
  onClose,
  reportTitle,
  reportData,
  reportType,
  period,
  onDownload,
}: HRReportPreviewModalProps) {
  const printRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  // Format period display (YYYY-MM to "Month YYYY")
  const formatPeriod = (periodStr: string) => {
    const [year, month] = periodStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const formattedPeriod = formatPeriod(period);

  const handlePrint = () => {
    if (!printRef.current) return;

    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow popups to print reports');
      return;
    }

    // Get the content
    const content = printRef.current.innerHTML;

    // Write the full HTML document
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${reportTitle}</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
              background: white;
              color: #1f2937;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 20px 0;
            }
            th, td {
              border: 1px solid #d1d5db;
              padding: 4px 6px;
              text-align: left;
              font-size: 9px;
              word-wrap: break-word;
              max-width: 150px;
            }
            th {
              background-color: #f3f4f6;
              font-weight: 600;
            }
            tr:nth-child(even) {
              background-color: #f9fafb;
            }
            .text-center {
              text-align: center;
            }
            .text-right {
              text-align: right;
            }
            .font-bold {
              font-weight: 700;
            }
            .text-xs {
              font-size: 0.75rem;
            }
            .text-sm {
              font-size: 0.875rem;
            }
            .mb-1 {
              margin-bottom: 0.25rem;
            }
            .mb-2 {
              margin-bottom: 0.5rem;
            }
            .mb-3 {
              margin-bottom: 0.75rem;
            }
            .mb-4 {
              margin-bottom: 1rem;
            }
            .p-4 {
              padding: 1rem;
            }
            .p-6 {
              padding: 1.5rem;
            }
            .space-y-4 > * + * {
              margin-top: 1rem;
            }
            .space-y-6 > * + * {
              margin-top: 1.5rem;
            }
            .border-b {
              border-bottom: 1px solid #e5e7eb;
            }
            .pb-2 {
              padding-bottom: 0.5rem;
            }
            .grid {
              display: grid;
            }
            .grid-cols-2 {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .gap-4 {
              gap: 1rem;
            }
            .col-span-2 {
              grid-column: span 2 / span 2;
            }
            .rounded {
              border-radius: 0.375rem;
            }
            .overflow-x-auto {
              overflow-x: auto;
            }
            @media print {
              body {
                padding: 5px;
                font-size: 8px;
              }
              table {
                font-size: 8px;
                page-break-inside: auto;
              }
              th, td {
                padding: 2px 4px;
                font-size: 8px;
              }
              tr {
                page-break-inside: avoid;
                page-break-after: auto;
              }
              .no-print {
                display: none;
              }
              @page {
                size: landscape;
                margin: 0.5cm;
              }
            }
            /* Hide color badges in print */
            span[class*="bg-"] {
              background-color: transparent !important;
              color: #000 !important;
              padding: 0 !important;
            }
          </style>
        </head>
        <body>
          ${content}
        </body>
      </html>
    `);

    printWindow.document.close();
    
    // Wait for content to load then print
    printWindow.onload = () => {
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    };
  };

  // Handle Excel Export
  const handleExcelExport = () => {
    const dataArray = Array.isArray(reportData) ? reportData : [];
    let worksheetData: any[] = [];
    let fileName = `${reportTitle}_${period}.xlsx`;

    // Prepare data based on report type
    switch (reportType) {
      case 'employee-masterlist':
        worksheetData = [
          ['EMPLOYEE MASTER LIST (201 FILES)'],
          [`As of ${formattedPeriod}`],
          [],
          ['Employee ID', 'Full Name', 'Position', 'Department', 'Status', 'Hire Date', 'Gender', 'Contact', 'SSS No.', 'PhilHealth No.', 'Pag-IBIG No.', 'TIN'],
          ...dataArray.map(emp => [
            emp.employeeId,
            emp.fullName,
            emp.position,
            emp.department,
            emp.employmentStatus,
            emp.hireDate,
            emp.gender,
            emp.contactNumber,
            emp.sss,
            emp.philHealth,
            emp.pagIbig,
            emp.tin
          ]),
          [],
          ['Total Employees:', dataArray.length]
        ];
        break;

      case 'headcount-report':
        const hcData = reportData;
        worksheetData = [
          ['HEADCOUNT ANALYSIS REPORT'],
          [`Period: ${formattedPeriod}`],
          [],
          ['Total Employees:', hcData.totalEmployees],
          [],
          ['BY DEPARTMENT'],
          ['Department', 'Count'],
          ...(hcData.byDepartment?.map((item: any) => [item.department, item.count]) || []),
          [],
          ['BY EMPLOYMENT STATUS'],
          ['Status', 'Count'],
          ...(hcData.byEmploymentStatus?.map((item: any) => [item.status, item.count]) || []),
          [],
          ['BY GENDER'],
          ['Gender', 'Count'],
          ...(hcData.byGender?.map((item: any) => [item.gender, item.count]) || []),
          [],
          ['BY POSITION'],
          ['Position', 'Count'],
          ...(hcData.byPosition?.map((item: any) => [item.position, item.count]) || [])
        ];
        break;

      case 'daily-attendance':
        worksheetData = [
          ['DAILY TIME RECORD (DTR)'],
          [`Period: ${formattedPeriod}`],
          [],
          ['Employee ID', 'Employee Name', 'Department', 'Date', 'Shift', 'Time In', 'Time Out', 'Hours Worked', 'Status', 'Late (min)', 'UT (min)'],
          ...dataArray.map(record => [
            record.employeeId,
            record.employeeName,
            record.department,
            record.date,
            record.shift,
            record.timeIn || '-',
            record.timeOut || '-',
            record.hoursWorked.toFixed(2),
            record.status,
            record.lateMinutes || 0,
            record.undertimeMinutes || 0
          ]),
          [],
          ['Total Records:', dataArray.length]
        ];
        break;

      case 'leave-records':
        worksheetData = [
          ['LEAVE CREDITS REPORT'],
          [`Period: ${formattedPeriod}`],
          [],
          ['Employee ID', 'Employee Name', 'Department', 
           'VL Total', 'VL Used', 'VL Remaining',
           'SL Total', 'SL Used', 'SL Remaining',
           'Other Leaves',
           'Total Credits', 'Total Used', 'Total Remaining'],
          ...dataArray.map(leave => [
            leave.employeeId,
            leave.employeeName,
            leave.department,
            leave.totalVacationLeave,
            leave.usedVacationLeave,
            leave.remainingVacationLeave,
            leave.totalSickLeave,
            leave.usedSickLeave,
            leave.remainingSickLeave,
            leave.usedEmergencyLeave + leave.usedMaternityPaternityLeave,
            leave.totalLeaveCredits,
            leave.totalUsedLeave,
            leave.totalRemainingLeave
          ]),
          [],
          ['Total Employees:', dataArray.length]
        ];
        break;

      case 'overtime-records':
        worksheetData = [
          ['OVERTIME RECORDS REPORT'],
          [`Period: ${formattedPeriod}`],
          [],
          ['Employee ID', 'Employee Name', 'Department', 'Date', 'Hours', 'Reason', 'Status', 'Submitted'],
          ...dataArray.map(ot => [
            ot.employeeId,
            ot.employeeName,
            ot.department,
            ot.date,
            ot.hours,
            ot.reason,
            ot.status,
            ot.submittedDate
          ]),
          [],
          ['Total OT Hours:', dataArray.reduce((sum, ot) => sum + ot.hours, 0).toFixed(2)]
        ];
        break;

      case 'tardiness-report':
        worksheetData = [
          ['TARDINESS & ABSENCES REPORT'],
          [`Period: ${formattedPeriod}`],
          [],
          ['Employee ID', 'Employee Name', 'Department', 'Late Days', 'Total Late (min)', 'UT Days', 'Total UT (min)', 'Absences'],
          ...dataArray.map(emp => [
            emp.employeeId,
            emp.employeeName,
            emp.department,
            emp.lateDays,
            emp.totalLateMinutes,
            emp.undertimeDays,
            emp.totalUndertimeMinutes,
            emp.totalAbsences
          ])
        ];
        break;

      case 'perfect-attendance':
        worksheetData = [
          ['PERFECT ATTENDANCE REPORT'],
          [`Period: ${formattedPeriod}`],
          [],
          ['Employee ID', 'Employee Name', 'Department', 'Status'],
          ...dataArray.map(emp => [
            emp.employeeId,
            emp.employeeName,
            emp.department,
            'Perfect Attendance'
          ]),
          [],
          ['Total Employees with Perfect Attendance:', dataArray.length]
        ];
        break;

      case 'payroll-register':
        worksheetData = [
          ['PAYROLL REGISTER'],
          [`Period: ${formattedPeriod}`],
          [],
          ['Employee ID', 'Employee Name', 'Basic Pay', 'OT Pay', 'Allowance', 'Gross Pay', 'SSS', 'PhilHealth', 'Pag-IBIG', 'Tax', 'Loan', 'Late/UT', 'Total Deductions', 'Net Pay'],
          ...dataArray.map(pay => [
            pay.employeeId,
            pay.employeeName,
            pay.basicPay,
            pay.overtimePay,
            pay.allowances,
            pay.grossPay,
            pay.sss,
            pay.philHealth,
            pay.pagibig,
            pay.tax,
            pay.loanDeductions,
            pay.lateDeductions + pay.undertimeDeductions,
            pay.totalDeductions,
            pay.netPay
          ]),
          [],
          ['TOTALS', '', 
            dataArray.reduce((sum, p) => sum + p.basicPay, 0),
            dataArray.reduce((sum, p) => sum + p.overtimePay, 0),
            dataArray.reduce((sum, p) => sum + p.allowances, 0),
            dataArray.reduce((sum, p) => sum + p.grossPay, 0),
            dataArray.reduce((sum, p) => sum + p.sss, 0),
            dataArray.reduce((sum, p) => sum + p.philHealth, 0),
            dataArray.reduce((sum, p) => sum + p.pagibig, 0),
            dataArray.reduce((sum, p) => sum + p.tax, 0),
            dataArray.reduce((sum, p) => sum + p.loanDeductions, 0),
            dataArray.reduce((sum, p) => sum + (p.lateDeductions + p.undertimeDeductions), 0),
            dataArray.reduce((sum, p) => sum + p.totalDeductions, 0),
            dataArray.reduce((sum, p) => sum + p.netPay, 0)
          ]
        ];
        break;

      case 'deductions-summary':
        const dedData = reportData;
        worksheetData = [
          ['DEDUCTIONS SUMMARY REPORT'],
          [`Period: ${formattedPeriod}`],
          [],
          ['GOVERNMENT CONTRIBUTIONS'],
          ['Type', 'Amount'],
          ['SSS', dedData.sssTotal],
          ['PhilHealth', dedData.philHealthTotal],
          ['Pag-IBIG', dedData.pagIbigTotal],
          [],
          ['LOAN DEDUCTIONS'],
          ['Type', 'Amount'],
          ['SSS Loan', dedData.sssLoanTotal],
          ['Pag-IBIG Loan', dedData.pagIbigLoanTotal],
          ['Company Loan', dedData.companyLoanTotal],
          [],
          ['OTHER DEDUCTIONS'],
          ['Type', 'Amount'],
          ['Late Deductions', dedData.lateTotal],
          ['Undertime Deductions', dedData.undertimeTotal],
          [],
          ['TOTAL DEDUCTIONS', dedData.totalDeductions]
        ];
        break;

      case 'sss-loans-summary':
        worksheetData = [
          ['SSS LOANS SUMMARY'],
          [`As of ${formattedPeriod}`],
          [],
          ['Employee ID', 'Employee Name', 'Department', 'Loan Amount', 'Monthly Amortization', 'Term (Months)', 'Start Date', 'Payments Made', 'Remaining Balance', 'Status', 'Created Date'],
          ...dataArray.map(loan => [
            loan.employeeId,
            loan.employeeName,
            loan.department,
            loan.loanAmount,
            loan.monthlyAmortization,
            loan.term,
            loan.startDate,
            loan.paymentsMade,
            loan.remainingBalance,
            loan.status,
            loan.createdDate
          ]),
          [],
          ['Total Loans:', dataArray.length],
          ['Total Loan Amount:', dataArray.reduce((sum: number, l: any) => sum + l.loanAmount, 0)],
          ['Total Remaining Balance:', dataArray.reduce((sum: number, l: any) => sum + l.remainingBalance, 0)]
        ];
        break;

      case 'pagibig-loans-summary':
        worksheetData = [
          ['PAG-IBIG LOANS SUMMARY'],
          [`As of ${formattedPeriod}`],
          [],
          ['Employee ID', 'Employee Name', 'Department', 'Loan Amount', 'Monthly Amortization', 'Term (Months)', 'Start Date', 'Payments Made', 'Remaining Balance', 'Status', 'Created Date'],
          ...dataArray.map(loan => [
            loan.employeeId,
            loan.employeeName,
            loan.department,
            loan.loanAmount,
            loan.monthlyAmortization,
            loan.term,
            loan.startDate,
            loan.paymentsMade,
            loan.remainingBalance,
            loan.status,
            loan.createdDate
          ]),
          [],
          ['Total Loans:', dataArray.length],
          ['Total Loan Amount:', dataArray.reduce((sum: number, l: any) => sum + l.loanAmount, 0)],
          ['Total Remaining Balance:', dataArray.reduce((sum: number, l: any) => sum + l.remainingBalance, 0)]
        ];
        break;

      case 'new-hire-report':
        worksheetData = [
          ['NEW HIRE REPORT'],
          [`Period: ${formattedPeriod}`],
          [],
          ['Employee ID', 'Full Name', 'Position', 'Department', 'Hire Date', 'Status', 'Email'],
          ...dataArray.map(emp => [
            emp.employeeId,
            emp.fullName,
            emp.position,
            emp.department,
            emp.hireDate,
            emp.employmentStatus,
            emp.email
          ]),
          [],
          ['Total New Hires:', dataArray.length]
        ];
        break;

      case 'probationary-tracking':
        worksheetData = [
          ['PROBATIONARY EMPLOYEE TRACKING'],
          [`Period: ${formattedPeriod}`],
          [],
          ['Employee ID', 'Full Name', 'Position', 'Department', 'Hire Date', 'Status', 'Regularization Date', 'Days Until Regularization'],
          ...dataArray.map(emp => [
            emp.employeeId,
            emp.fullName,
            emp.position,
            emp.department,
            emp.hireDate,
            emp.employmentStatus,
            emp.regularizationDate || 'N/A',
            emp.daysUntilRegularization !== undefined ? emp.daysUntilRegularization : 'N/A'
          ]),
          [],
          ['Total Probationary Employees:', dataArray.length]
        ];
        break;

      case 'turnover-report':
        const toData = reportData;
        worksheetData = [
          ['EMPLOYEE TURNOVER REPORT'],
          [`Period: ${formattedPeriod}`],
          [],
          ['Metric', 'Value'],
          ['Total Employees', toData.totalEmployees],
          ['Active Employees', toData.activeEmployees],
          ['New Hires', toData.newHires],
          ['Separations', toData.separations],
          ['Turnover Rate', `${toData.turnoverRate}%`]
        ];
        break;

      default:
        worksheetData = [['No data available']];
    }

    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(worksheetData);

    // Set column widths
    const colWidths = worksheetData[0]?.map(() => ({ wch: 15 }));
    ws['!cols'] = colWidths;

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, reportTitle.substring(0, 31)); // Excel sheet name limit is 31 chars

    // Generate and download file
    XLSX.writeFile(wb, fileName);
  };

  // Render different formats based on report type
  const renderReportContent = () => {
    const dataArray = Array.isArray(reportData) ? reportData : [];
    
    // Debug logging
    console.log('📊 PREVIEW MODAL - Report Data:', {
      reportType,
      reportData,
      dataArray,
      isArray: Array.isArray(reportData),
      length: dataArray.length,
      firstItem: dataArray.length > 0 ? dataArray[0] : null
    });

    switch (reportType) {
      case 'employee-masterlist':
        return renderEmployeeMasterList(dataArray);
      case 'headcount-report':
        return renderHeadcountReport(reportData);
      case 'daily-attendance':
        return renderDTRReport(dataArray);
      case 'leave-records':
        return renderLeaveRecords(dataArray);
      case 'overtime-records':
        return renderOvertimeRecords(dataArray);
      case 'tardiness-report':
        return renderTardinessReport(dataArray);
      case 'perfect-attendance':
        return renderPerfectAttendance(dataArray);
      case 'payroll-register':
        return renderPayrollRegister(dataArray);
      case 'deductions-summary':
        return renderDeductionsSummary(reportData);
      case 'new-hire-report':
        return renderNewHireReport(dataArray);
      case 'probationary-tracking':
        return renderProbationaryTracking(dataArray);
      case 'turnover-report':
        return renderTurnoverReport(reportData);
      case 'sss-loans-summary':
        return renderSSSLoansReport(dataArray);
      case 'pagibig-loans-summary':
        return renderPagIbigLoansReport(dataArray);
      default:
        return <pre className="text-xs text-gray-300">{JSON.stringify(reportData, null, 2)}</pre>;
    }
  };

  // 📋 EMPLOYEE MASTER LIST (201 FILES) - DOLE FORMAT
  const renderEmployeeMasterList = (data: any[]) => {
    console.log('📋 RENDERING EMPLOYEE MASTER LIST:', data);
    
    if (!data || data.length === 0) {
      return (
        <div className="text-center py-12">
          <p className="text-gray-400">No employees found in the system</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="border-b border-gray-700 pb-2">
          <h3 className="font-bold text-center text-[rgb(0,0,0)]">EMPLOYEE MASTER LIST (201 FILES)</h3>
          <p className="text-sm text-center text-gray-400">As of {formattedPeriod}</p>
        </div>
        <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-700">
              <th className="border border-gray-600 px-2 py-1 text-white">Employee ID</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Full Name</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Position</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Department</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Status</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Hire Date</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Gender</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Contact</th>
              <th className="border border-gray-600 px-2 py-1 text-white">SSS No.</th>
              <th className="border border-gray-600 px-2 py-1 text-white">PhilHealth No.</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Pag-IBIG No.</th>
              <th className="border border-gray-600 px-2 py-1 text-white">TIN</th>
            </tr>
          </thead>
          <tbody>
            {data.map((emp, idx) => (
              <tr key={idx} className="hover:bg-gray-100">
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.employeeId}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-900 font-semibold">{emp.fullName}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.position}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.department}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.employmentStatus}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.hireDate}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.gender}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.contactNumber}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.sss}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.philHealth}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.pagIbig}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.tin}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
        <div className="text-xs text-gray-600 text-right">
          Total Employees: <span className="font-bold text-gray-900">{data.length}</span>
        </div>
      </div>
    );
  };

  // 📊 HEADCOUNT ANALYSIS
  const renderHeadcountReport = (data: any) => {
    if (!data || data.totalEmployees === 0) {
      return (
        <div className="text-center py-12">
          <p className="text-gray-400">No employees found in the system</p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="border-b border-gray-700 pb-2">
          <h3 className="font-bold text-center text-[rgb(0,0,0)]">HEADCOUNT ANALYSIS REPORT</h3>
          <p className="text-sm text-center text-gray-400">Period: {formattedPeriod}</p>
        </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
        <p className="text-sm text-gray-600 mb-1">Total Employees</p>
        <p className="text-3xl font-bold text-blue-600">{data.totalEmployees}</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* By Department */}
        <div className="bg-gray-50 border border-gray-300 rounded-lg p-4">
          <h4 className="font-semibold mb-3 text-sm text-gray-900">By Department</h4>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="text-left py-1 text-gray-700">Department</th>
                <th className="text-right py-1 text-gray-700">Count</th>
              </tr>
            </thead>
            <tbody>
              {data.byDepartment?.map((item: any, idx: number) => (
                <tr key={idx} className="border-b border-gray-200">
                  <td className="py-1 text-gray-800">{item.department}</td>
                  <td className="text-right font-semibold text-gray-900">{item.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* By Employment Status */}
        <div className="bg-gray-50 border border-gray-300 rounded-lg p-4">
          <h4 className="font-semibold mb-3 text-sm text-gray-900">By Employment Status</h4>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="text-left py-1 text-gray-700">Status</th>
                <th className="text-right py-1 text-gray-700">Count</th>
              </tr>
            </thead>
            <tbody>
              {data.byEmploymentStatus?.map((item: any, idx: number) => (
                <tr key={idx} className="border-b border-gray-200">
                  <td className="py-1 text-gray-800">{item.status}</td>
                  <td className="text-right font-semibold text-gray-900">{item.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* By Gender */}
        <div className="bg-gray-50 border border-gray-300 rounded-lg p-4">
          <h4 className="font-semibold mb-3 text-sm text-gray-900">By Gender</h4>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="text-left py-1 text-gray-700">Gender</th>
                <th className="text-right py-1 text-gray-700">Count</th>
              </tr>
            </thead>
            <tbody>
              {data.byGender?.map((item: any, idx: number) => (
                <tr key={idx} className="border-b border-gray-200">
                  <td className="py-1 text-gray-800">{item.gender}</td>
                  <td className="text-right font-semibold text-gray-900">{item.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* By Position */}
        <div className="bg-gray-50 border border-gray-300 rounded-lg p-4">
          <h4 className="font-semibold mb-3 text-sm text-gray-900">By Position</h4>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="text-left py-1 text-gray-700">Position</th>
                <th className="text-right py-1 text-gray-700">Count</th>
              </tr>
            </thead>
            <tbody>
              {data.byPosition?.map((item: any, idx: number) => (
                <tr key={idx} className="border-b border-gray-200">
                  <td className="py-1 text-gray-800">{item.position}</td>
                  <td className="text-right font-semibold text-gray-900">{item.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </div>
    );
  };

  // 🕒 DAILY TIME RECORD (DTR) - DOLE FORMAT
  const renderDTRReport = (data: any[]) => {
    if (!data || data.length === 0) {
      return (
        <div className="text-center py-12">
          <p className="text-gray-400">No attendance records found for the selected period</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
      <div className="border-b-2 border-gray-700 pb-3">
        <h3 className="font-bold text-center text-[rgb(0,0,0)] text-lg">DAILY TIME RECORD (DTR)</h3>
        <p className="text-base text-center font-semibold text-[rgb(0,0,0)] mt-1">
          Period: <span className="text-blue-600">{formattedPeriod}</span>
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-700">
              <th className="border border-gray-600 px-2 py-1 text-white">Employee ID</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Employee Name</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Department</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Date</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Shift</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Time In</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Time Out</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Hours Worked</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Status</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Late (min)</th>
              <th className="border border-gray-600 px-2 py-1 text-white">UT (min)</th>
            </tr>
          </thead>
          <tbody>
            {data.map((record, idx) => (
              <tr key={idx} className="hover:bg-gray-100">
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{record.employeeId}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-900 font-semibold">{record.employeeName}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{record.department}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{record.date}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{record.shift}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{record.timeIn || '-'}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{record.timeOut || '-'}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-900 font-semibold">{record.hoursWorked.toFixed(2)}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{record.status}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">{record.lateMinutes || 0}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">{record.undertimeMinutes || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
        <div className="text-xs text-gray-600 text-right">
          Total Records: <span className="font-bold text-gray-900">{data.length}</span>
        </div>
      </div>
    );
  };

  // 📅 LEAVE CREDITS REPORT - Shows balance per employee
  const renderLeaveRecords = (data: any[]) => {
    if (!data || data.length === 0) {
      return (
        <div className="text-center py-12">
          <p className="text-gray-400">No leave records found for the selected period</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
      <div className="border-b border-gray-700 pb-2">
        <h3 className="font-bold text-center text-[rgb(0,0,0)]">LEAVE CREDITS REPORT</h3>
        <p className="text-sm text-center text-gray-400">Period: {formattedPeriod}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-700">
              <th className="border border-gray-600 px-2 py-1 text-white" rowSpan={2}>Employee ID</th>
              <th className="border border-gray-600 px-2 py-1 text-white" rowSpan={2}>Employee Name</th>
              <th className="border border-gray-600 px-2 py-1 text-white" rowSpan={2}>Department</th>
              <th className="border border-gray-600 px-2 py-1 text-white text-center" colSpan={3}>Vacation Leave</th>
              <th className="border border-gray-600 px-2 py-1 text-white text-center" colSpan={3}>Sick Leave</th>
              <th className="border border-gray-600 px-2 py-1 text-white" rowSpan={2}>Other Leaves</th>
              <th className="border border-gray-600 px-2 py-1 text-white text-center" colSpan={3}>Total</th>
            </tr>
            <tr className="bg-gray-700">
              <th className="border border-gray-600 px-2 py-1 text-white text-xs">Total</th>
              <th className="border border-gray-600 px-2 py-1 text-white text-xs">Used</th>
              <th className="border border-gray-600 px-2 py-1 text-white text-xs">Remaining</th>
              <th className="border border-gray-600 px-2 py-1 text-white text-xs">Total</th>
              <th className="border border-gray-600 px-2 py-1 text-white text-xs">Used</th>
              <th className="border border-gray-600 px-2 py-1 text-white text-xs">Remaining</th>
              <th className="border border-gray-600 px-2 py-1 text-white text-xs">Credits</th>
              <th className="border border-gray-600 px-2 py-1 text-white text-xs">Used</th>
              <th className="border border-gray-600 px-2 py-1 text-white text-xs">Remaining</th>
            </tr>
          </thead>
          <tbody>
            {data.map((leave, idx) => (
              <tr key={idx} className="hover:bg-gray-100">
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{leave.employeeId}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-900 font-semibold">{leave.employeeName}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{leave.department}</td>
                
                {/* Vacation Leave */}
                <td className="border border-gray-300 px-2 py-1 text-center text-gray-900 font-semibold">{leave.totalVacationLeave}</td>
                <td className="border border-gray-300 px-2 py-1 text-center text-gray-800">{leave.usedVacationLeave}</td>
                <td className="border border-gray-300 px-2 py-1 text-center text-gray-900 font-semibold">{leave.remainingVacationLeave}</td>
                
                {/* Sick Leave */}
                <td className="border border-gray-300 px-2 py-1 text-center text-gray-900 font-semibold">{leave.totalSickLeave}</td>
                <td className="border border-gray-300 px-2 py-1 text-center text-gray-800">{leave.usedSickLeave}</td>
                <td className="border border-gray-300 px-2 py-1 text-center text-gray-900 font-semibold">{leave.remainingSickLeave}</td>
                
                {/* Other Leaves */}
                <td className="border border-gray-300 px-2 py-1 text-center text-gray-800">
                  {leave.usedEmergencyLeave + leave.usedMaternityPaternityLeave}
                </td>
                
                {/* Total */}
                <td className="border border-gray-300 px-2 py-1 text-center text-gray-900 font-semibold bg-blue-50">{leave.totalLeaveCredits}</td>
                <td className="border border-gray-300 px-2 py-1 text-center text-gray-800 bg-blue-50">{leave.totalUsedLeave}</td>
                <td className="border border-gray-300 px-2 py-1 text-center text-gray-900 font-semibold bg-blue-50">{leave.totalRemainingLeave}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
        <div className="text-xs text-gray-600 text-right">
          Total Employees: <span className="font-bold text-gray-900">{data.length}</span>
        </div>
      </div>
    );
  };

  // ⏰ OVERTIME RECORDS
  const renderOvertimeRecords = (data: any[]) => (
    <div className="space-y-4">
      <div className="border-b-2 border-gray-700 pb-3">
        <h3 className="font-bold text-center text-[rgb(0,0,0)] text-lg">OVERTIME RECORDS REPORT</h3>
        <p className="text-base text-center font-semibold text-[rgb(0,0,0)] mt-1">
          Period: <span className="text-blue-600">{formattedPeriod}</span>
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-700">
              <th className="border border-gray-600 px-2 py-1 text-white">Employee ID</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Employee Name</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Department</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Date</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Hours</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Reason</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Status</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Submitted</th>
            </tr>
          </thead>
          <tbody>
            {data.map((ot, idx) => (
              <tr key={idx} className="hover:bg-gray-100">
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{ot.employeeId}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-900 font-semibold">{ot.employeeName}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{ot.department}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{ot.date}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-900 font-semibold">{ot.hours}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{ot.reason}</td>
                <td className="border border-gray-300 px-2 py-1">
                  <span className={`px-2 py-0.5 rounded text-xs border ${
                    ot.status === 'approved' || ot.status === 'paid' ? 'bg-green-100 text-green-700 border-green-300' :
                    ot.status === 'rejected' ? 'bg-red-100 text-red-700 border-red-300' :
                    'bg-yellow-100 text-yellow-700 border-yellow-300'
                  }`}>
                    {ot.status}
                  </span>
                </td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{ot.submittedDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-xs text-gray-600 text-right">
        Total OT Hours: <span className="font-bold text-gray-900">{data.reduce((sum, ot) => sum + ot.hours, 0).toFixed(2)}</span>
      </div>
    </div>
  );

  // 🚨 TARDINESS & ABSENCES
  const renderTardinessReport = (data: any[]) => (
    <div className="space-y-4">
      <div className="border-b-2 border-gray-700 pb-3">
        <h3 className="font-bold text-center text-[rgb(0,0,0)] text-lg">TARDINESS & ABSENCES REPORT</h3>
        <p className="text-base text-center font-semibold text-[rgb(0,0,0)] mt-1">
          Period: <span className="text-blue-600">{formattedPeriod}</span>
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-600">
              <th className="border border-gray-500 px-2 py-1 text-white">Employee ID</th>
              <th className="border border-gray-500 px-2 py-1 text-white">Employee Name</th>
              <th className="border border-gray-500 px-2 py-1 text-white">Department</th>
              <th className="border border-gray-500 px-2 py-1 text-white">Late Days</th>
              <th className="border border-gray-500 px-2 py-1 text-white">Total Late (min)</th>
              <th className="border border-gray-500 px-2 py-1 text-white">UT Days</th>
              <th className="border border-gray-500 px-2 py-1 text-white">Total UT (min)</th>
              <th className="border border-gray-500 px-2 py-1 text-white">Absences</th>
            </tr>
          </thead>
          <tbody>
            {data.map((emp, idx) => (
              <tr key={idx} className="hover:bg-gray-100">
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.employeeId}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-900 font-semibold">{emp.employeeName}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.department}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">{emp.lateDays}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">{emp.totalLateMinutes}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">{emp.undertimeDays}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">{emp.totalUndertimeMinutes}</td>
                <td className="border border-gray-300 px-2 py-1 text-right font-semibold text-red-600">{emp.totalAbsences}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // ✅ PERFECT ATTENDANCE
  const renderPerfectAttendance = (data: any[]) => (
    <div className="space-y-4">
      <div className="border-b border-gray-700 pb-2">
        <h3 className="font-bold text-center text-[rgb(0,0,0)]">PERFECT ATTENDANCE REPORT</h3>
        <p className="text-sm text-center text-gray-400">Period: {formattedPeriod}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-green-600">
              <th className="border border-green-500 px-2 py-1 text-white">Employee ID</th>
              <th className="border border-green-500 px-2 py-1 text-white">Employee Name</th>
              <th className="border border-green-500 px-2 py-1 text-white">Department</th>
              <th className="border border-green-500 px-2 py-1 text-white">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.map((emp, idx) => (
              <tr key={idx} className="hover:bg-green-50">
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.employeeId}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-900 font-semibold">{emp.employeeName}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.department}</td>
                <td className="border border-gray-300 px-2 py-1">
                  <span className="px-2 py-0.5 rounded text-xs bg-green-100 text-green-700 border border-green-300">
                    ✅ Perfect Attendance
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-xs text-gray-600 text-right">
        Total Employees with Perfect Attendance: <span className="font-bold text-green-700">{data.length}</span>
      </div>
    </div>
  );

  // 💰 PAYROLL REGISTER - STANDARD FORMAT
  const renderPayrollRegister = (data: any[]) => (
    <div className="space-y-4">
      <div className="border-b-2 border-gray-700 pb-3">
        <h3 className="font-bold text-center text-[rgb(0,0,0)] text-lg">PAYROLL REGISTER</h3>
        <p className="text-base text-center font-semibold text-[rgb(0,0,0)] mt-1">
          Period: <span className="text-blue-600">{formattedPeriod}</span>
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-700">
              <th className="border border-gray-600 px-2 py-1 text-white" rowSpan={2}>Employee ID</th>
              <th className="border border-gray-600 px-2 py-1 text-white" rowSpan={2}>Employee Name</th>
              <th className="border border-gray-600 px-2 py-1 text-white" colSpan={4}>EARNINGS</th>
              <th className="border border-gray-600 px-2 py-1 text-white" colSpan={7}>DEDUCTIONS</th>
              <th className="border border-gray-600 px-2 py-1 text-white" rowSpan={2}>NET PAY</th>
            </tr>
            <tr className="bg-gray-700">
              <th className="border border-gray-600 px-2 py-1 text-white">Basic</th>
              <th className="border border-gray-600 px-2 py-1 text-white">OT</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Allowance</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Gross</th>
              <th className="border border-gray-600 px-2 py-1 text-white">SSS</th>
              <th className="border border-gray-600 px-2 py-1 text-white">PhilHealth</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Pag-IBIG</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Tax</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Loan</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Late</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Total</th>
            </tr>
          </thead>
          <tbody>
            {data.map((pay, idx) => (
              <tr key={idx} className="hover:bg-gray-100">
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{pay.employeeId}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-900 font-semibold">{pay.employeeName}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">₱{pay.basicPay.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">₱{pay.overtimePay.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">₱{pay.allowances.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-900 font-semibold">₱{pay.grossPay.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">₱{pay.sss.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">₱{pay.philHealth.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">₱{pay.pagibig.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">₱{pay.tax.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">₱{pay.loanDeductions.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">₱{(pay.lateDeductions + pay.undertimeDeductions).toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-900 font-semibold">₱{pay.totalDeductions.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1 text-right font-bold text-green-700">₱{pay.netPay.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-gray-700 font-bold">
              <td className="border border-gray-600 px-2 py-1 text-white" colSpan={2}>TOTALS:</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-white">₱{data.reduce((sum, p) => sum + p.basicPay, 0).toLocaleString()}</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-white">₱{data.reduce((sum, p) => sum + p.overtimePay, 0).toLocaleString()}</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-white">₱{data.reduce((sum, p) => sum + p.allowances, 0).toLocaleString()}</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-white">₱{data.reduce((sum, p) => sum + p.grossPay, 0).toLocaleString()}</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-white">₱{data.reduce((sum, p) => sum + p.sss, 0).toLocaleString()}</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-white">₱{data.reduce((sum, p) => sum + p.philHealth, 0).toLocaleString()}</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-white">₱{data.reduce((sum, p) => sum + p.pagibig, 0).toLocaleString()}</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-white">₱{data.reduce((sum, p) => sum + p.tax, 0).toLocaleString()}</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-white">₱{data.reduce((sum, p) => sum + p.loanDeductions, 0).toLocaleString()}</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-white">₱{data.reduce((sum, p) => sum + (p.lateDeductions + p.undertimeDeductions), 0).toLocaleString()}</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-white">₱{data.reduce((sum, p) => sum + p.totalDeductions, 0).toLocaleString()}</td>
              <td className="border border-gray-600 px-2 py-1 text-right text-green-400">₱{data.reduce((sum, p) => sum + p.netPay, 0).toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );

  // 💵 DEDUCTIONS SUMMARY
  const renderDeductionsSummary = (data: any) => (
    <div className="space-y-4">
      <div className="border-b-2 border-gray-700 pb-3">
        <h3 className="font-bold text-center text-[rgb(0,0,0)] text-lg">DEDUCTIONS SUMMARY REPORT</h3>
        <p className="text-base text-center font-semibold text-[rgb(0,0,0)] mt-1">
          Period: <span className="text-blue-600">{formattedPeriod}</span>
        </p>
      </div>
      <div className="max-w-md mx-auto space-y-3">
        <div className="bg-gray-50 border border-gray-300 rounded-lg p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-700">SSS Contributions:</span>
            <span className="font-bold text-gray-900">₱{data.totalSSS.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-700">PhilHealth Contributions:</span>
            <span className="font-bold text-gray-900">₱{data.totalPhilHealth.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-700">Pag-IBIG Contributions:</span>
            <span className="font-bold text-gray-900">₱{data.totalPagIbig.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-700">Withholding Tax:</span>
            <span className="font-bold text-gray-900">₱{data.totalTax.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-700">Loan Deductions:</span>
            <span className="font-bold text-gray-900">₱{data.totalLoanDeductions.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-700">Late Deductions:</span>
            <span className="font-bold text-gray-900">₱{data.totalLateDeductions.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-700">Undertime Deductions:</span>
            <span className="font-bold text-gray-900">₱{data.totalUndertimeDeductions.toLocaleString()}</span>
          </div>
          <div className="border-t border-gray-300 mt-3 pt-3 flex justify-between items-center">
            <span className="text-lg font-bold text-gray-900">TOTAL DEDUCTIONS:</span>
            <span className="text-xl font-bold text-red-600">₱{data.grandTotal.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );

  // 🆕 NEW HIRE REPORT
  const renderNewHireReport = (data: any[]) => (
    <div className="space-y-4">
      <div className="border-b border-gray-700 pb-2">
        <h3 className="font-bold text-center text-[rgb(0,0,0)]">NEW HIRE REPORT</h3>
        <p className="text-sm text-center text-gray-400">Period: {formattedPeriod}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-blue-600">
              <th className="border border-blue-500 px-2 py-1 text-white">Employee ID</th>
              <th className="border border-blue-500 px-2 py-1 text-white">Full Name</th>
              <th className="border border-blue-500 px-2 py-1 text-white">Position</th>
              <th className="border border-blue-500 px-2 py-1 text-white">Department</th>
              <th className="border border-blue-500 px-2 py-1 text-white">Hire Date</th>
              <th className="border border-blue-500 px-2 py-1 text-white">Status</th>
              <th className="border border-blue-500 px-2 py-1 text-white">Email</th>
            </tr>
          </thead>
          <tbody>
            {data.map((emp, idx) => (
              <tr key={idx} className="hover:bg-blue-50">
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.employeeId}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-900 font-semibold">{emp.fullName}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.position}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.department}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.hireDate}</td>
                <td className="border border-gray-300 px-2 py-1">
                  <span className="px-2 py-0.5 rounded text-xs bg-green-100 text-green-700 border border-green-300">
                    {emp.employmentStatus}
                  </span>
                </td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-xs text-gray-600 text-right">
        Total New Hires: <span className="font-bold text-blue-700">{data.length}</span>
      </div>
    </div>
  );

  // 📅 PROBATIONARY TRACKING
  const renderProbationaryTracking = (data: any[]) => (
    <div className="space-y-4">
      <div className="border-b border-gray-700 pb-2">
        <h3 className="font-bold text-center text-[rgb(0,0,0)]">PROBATIONARY STATUS TRACKER</h3>
        <p className="text-sm text-center text-gray-400">As of {formattedPeriod}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-700">
              <th className="border border-gray-600 px-2 py-1 text-white">Employee ID</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Full Name</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Position</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Department</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Hire Date</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Status</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Regularization Date</th>
              <th className="border border-gray-600 px-2 py-1 text-white">Days Until Regularization</th>
            </tr>
          </thead>
          <tbody>
            {data.map((emp, idx) => (
              <tr key={idx} className="hover:bg-yellow-50">
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.employeeId}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-900 font-semibold">{emp.fullName}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.position}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.department}</td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.hireDate}</td>
                <td className="border border-gray-300 px-2 py-1">
                  <span className="px-2 py-0.5 rounded text-xs bg-yellow-100 text-yellow-700 border border-yellow-300">
                    {emp.employmentStatus}
                  </span>
                </td>
                <td className="border border-gray-300 px-2 py-1 text-gray-800">{emp.regularizationDate || 'N/A'}</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">
                  {emp.daysUntilRegularization !== undefined ? (
                    <span className={emp.daysUntilRegularization <= 30 ? 'text-orange-600 font-semibold' : 'text-gray-800'}>
                      {emp.daysUntilRegularization} days
                    </span>
                  ) : 'N/A'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-xs text-gray-600 text-right">
        Total Probationary Employees: <span className="font-bold text-yellow-700">{data.length}</span>
      </div>
    </div>
  );

  // 📈 TURNOVER REPORT
  const renderTurnoverReport = (data: any) => (
    <div className="space-y-4">
      <div className="border-b border-gray-700 pb-2">
        <h3 className="font-bold text-center text-[rgb(0,0,0)]">EMPLOYEE TURNOVER REPORT</h3>
        <p className="text-sm text-center text-gray-400">Period: {formattedPeriod}</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 mb-1">Total Employees</p>
          <p className="text-2xl font-bold text-blue-700">{data.totalEmployees}</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 mb-1">Active Employees</p>
          <p className="text-2xl font-bold text-green-700">{data.activeEmployees}</p>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 mb-1">New Hires</p>
          <p className="text-2xl font-bold text-yellow-700">{data.newHires}</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 mb-1">Separations</p>
          <p className="text-2xl font-bold text-red-700">{data.separations}</p>
        </div>
        <div className="col-span-2 bg-purple-50 border border-purple-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 mb-1">Turnover Rate</p>
          <p className="text-3xl font-bold text-purple-700">{data.turnoverRate}%</p>
        </div>
      </div>
    </div>
  );

  // 💳 SSS LOANS SUMMARY
  const renderSSSLoansReport = (data: any[]) => {
    if (!data || data.length === 0) {
      return (
        <div className="text-center py-12">
          <p className="text-gray-400">No SSS loans found in the system</p>
        </div>
      );
    }

    const totalLoanAmount = data.reduce((sum, loan) => sum + loan.loanAmount, 0);
    const totalRemainingBalance = data.reduce((sum, loan) => sum + loan.remainingBalance, 0);
    const activeLoans = data.filter(loan => loan.status === 'Active').length;
    const completedLoans = data.filter(loan => loan.status === 'Completed').length;

    return (
      <div className="space-y-4">
        <div className="border-b-2 border-gray-700 pb-3">
          <h3 className="font-bold text-center text-[rgb(0,0,0)] text-lg">SSS LOANS SUMMARY</h3>
          <p className="text-base text-center font-semibold text-[rgb(0,0,0)] mt-1">
            As of <span className="text-blue-600">{formattedPeriod}</span>
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-4 gap-3 mb-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-xs text-gray-600 mb-1">Total Loans</p>
            <p className="text-xl font-bold text-blue-700">{data.length}</p>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <p className="text-xs text-gray-600 mb-1">Active Loans</p>
            <p className="text-xl font-bold text-green-700">{activeLoans}</p>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
            <p className="text-xs text-gray-600 mb-1">Completed</p>
            <p className="text-xl font-bold text-purple-700">{completedLoans}</p>
          </div>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-xs text-gray-600 mb-1">Total Balance</p>
            <p className="text-xl font-bold text-yellow-700">₱{totalRemainingBalance.toLocaleString()}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-blue-600">
                <th className="border border-blue-500 px-2 py-1 text-white">Employee ID</th>
                <th className="border border-blue-500 px-2 py-1 text-white">Employee Name</th>
                <th className="border border-blue-500 px-2 py-1 text-white">Department</th>
                <th className="border border-blue-500 px-2 py-1 text-white">Loan Amount</th>
                <th className="border border-blue-500 px-2 py-1 text-white">Monthly</th>
                <th className="border border-blue-500 px-2 py-1 text-white">Term</th>
                <th className="border border-blue-500 px-2 py-1 text-white">Start Date</th>
                <th className="border border-blue-500 px-2 py-1 text-white">Payments</th>
                <th className="border border-blue-500 px-2 py-1 text-white">Balance</th>
                <th className="border border-blue-500 px-2 py-1 text-white">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((loan, idx) => (
                <tr key={idx} className="hover:bg-blue-50">
                  <td className="border border-gray-300 px-2 py-1 text-gray-800">{loan.employeeId}</td>
                  <td className="border border-gray-300 px-2 py-1 text-gray-900 font-semibold">{loan.employeeName}</td>
                  <td className="border border-gray-300 px-2 py-1 text-gray-800">{loan.department}</td>
                  <td className="border border-gray-300 px-2 py-1 text-right text-gray-900 font-semibold">₱{loan.loanAmount.toLocaleString()}</td>
                  <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">₱{loan.monthlyAmortization.toLocaleString()}</td>
                  <td className="border border-gray-300 px-2 py-1 text-center text-gray-800">{loan.term} mos</td>
                  <td className="border border-gray-300 px-2 py-1 text-gray-800">{loan.startDate}</td>
                  <td className="border border-gray-300 px-2 py-1 text-center text-gray-800">{loan.paymentsMade}/{loan.term}</td>
                  <td className="border border-gray-300 px-2 py-1 text-right font-semibold text-blue-700">₱{loan.remainingBalance.toLocaleString()}</td>
                  <td className="border border-gray-300 px-2 py-1">
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      loan.status === 'Active' 
                        ? 'bg-green-100 text-green-700 border border-green-300' 
                        : 'bg-gray-100 text-gray-700 border border-gray-300'
                    }`}>
                      {loan.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-100 font-bold">
                <td colSpan={3} className="border border-gray-300 px-2 py-1 text-right">TOTALS:</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-blue-700">₱{totalLoanAmount.toLocaleString()}</td>
                <td colSpan={4} className="border border-gray-300 px-2 py-1"></td>
                <td className="border border-gray-300 px-2 py-1 text-right text-blue-700">₱{totalRemainingBalance.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  };

  // 🏠 PAG-IBIG LOANS SUMMARY
  const renderPagIbigLoansReport = (data: any[]) => {
    if (!data || data.length === 0) {
      return (
        <div className="text-center py-12">
          <p className="text-gray-400">No Pag-Ibig loans found in the system</p>
        </div>
      );
    }

    const totalLoanAmount = data.reduce((sum, loan) => sum + loan.loanAmount, 0);
    const totalRemainingBalance = data.reduce((sum, loan) => sum + loan.remainingBalance, 0);
    const activeLoans = data.filter(loan => loan.status === 'Active').length;
    const completedLoans = data.filter(loan => loan.status === 'Completed').length;

    return (
      <div className="space-y-4">
        <div className="border-b-2 border-gray-700 pb-3">
          <h3 className="font-bold text-center text-[rgb(0,0,0)] text-lg">PAG-IBIG LOANS SUMMARY</h3>
          <p className="text-base text-center font-semibold text-[rgb(0,0,0)] mt-1">
            As of <span className="text-teal-600">{formattedPeriod}</span>
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-4 gap-3 mb-4">
          <div className="bg-teal-50 border border-teal-200 rounded-lg p-3">
            <p className="text-xs text-gray-600 mb-1">Total Loans</p>
            <p className="text-xl font-bold text-teal-700">{data.length}</p>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <p className="text-xs text-gray-600 mb-1">Active Loans</p>
            <p className="text-xl font-bold text-green-700">{activeLoans}</p>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
            <p className="text-xs text-gray-600 mb-1">Completed</p>
            <p className="text-xl font-bold text-purple-700">{completedLoans}</p>
          </div>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-xs text-gray-600 mb-1">Total Balance</p>
            <p className="text-xl font-bold text-yellow-700">₱{totalRemainingBalance.toLocaleString()}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-teal-600">
                <th className="border border-teal-500 px-2 py-1 text-white">Employee ID</th>
                <th className="border border-teal-500 px-2 py-1 text-white">Employee Name</th>
                <th className="border border-teal-500 px-2 py-1 text-white">Department</th>
                <th className="border border-teal-500 px-2 py-1 text-white">Loan Amount</th>
                <th className="border border-teal-500 px-2 py-1 text-white">Monthly</th>
                <th className="border border-teal-500 px-2 py-1 text-white">Term</th>
                <th className="border border-teal-500 px-2 py-1 text-white">Start Date</th>
                <th className="border border-teal-500 px-2 py-1 text-white">Payments</th>
                <th className="border border-teal-500 px-2 py-1 text-white">Balance</th>
                <th className="border border-teal-500 px-2 py-1 text-white">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((loan, idx) => (
                <tr key={idx} className="hover:bg-teal-50">
                  <td className="border border-gray-300 px-2 py-1 text-gray-800">{loan.employeeId}</td>
                  <td className="border border-gray-300 px-2 py-1 text-gray-900 font-semibold">{loan.employeeName}</td>
                  <td className="border border-gray-300 px-2 py-1 text-gray-800">{loan.department}</td>
                  <td className="border border-gray-300 px-2 py-1 text-right text-gray-900 font-semibold">₱{loan.loanAmount.toLocaleString()}</td>
                  <td className="border border-gray-300 px-2 py-1 text-right text-gray-800">₱{loan.monthlyAmortization.toLocaleString()}</td>
                  <td className="border border-gray-300 px-2 py-1 text-center text-gray-800">{loan.term} mos</td>
                  <td className="border border-gray-300 px-2 py-1 text-gray-800">{loan.startDate}</td>
                  <td className="border border-gray-300 px-2 py-1 text-center text-gray-800">{loan.paymentsMade}/{loan.term}</td>
                  <td className="border border-gray-300 px-2 py-1 text-right font-semibold text-teal-700">₱{loan.remainingBalance.toLocaleString()}</td>
                  <td className="border border-gray-300 px-2 py-1">
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      loan.status === 'Active' 
                        ? 'bg-green-100 text-green-700 border border-green-300' 
                        : 'bg-gray-100 text-gray-700 border border-gray-300'
                    }`}>
                      {loan.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-100 font-bold">
                <td colSpan={3} className="border border-gray-300 px-2 py-1 text-right">TOTALS:</td>
                <td className="border border-gray-300 px-2 py-1 text-right text-teal-700">₱{totalLoanAmount.toLocaleString()}</td>
                <td colSpan={4} className="border border-gray-300 px-2 py-1"></td>
                <td className="border border-gray-300 px-2 py-1 text-right text-teal-700">₱{totalRemainingBalance.toLocaleString()}</td>
                <td className="border border-gray-300 px-2 py-1"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-lg w-full max-w-6xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div>
            <h2 className="text-white font-bold">{reportTitle}</h2>
            <p className="text-sm text-gray-400">Preview before download</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6" ref={printRef}>
          <div className="bg-white text-gray-900 p-6 rounded">
            {renderReportContent()}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between p-4 border-t border-gray-700">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all"
            >
              <Printer className="w-4 h-4" />
              Print Preview
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleExcelExport}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-all"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export to Excel
            </button>
            <button
              onClick={onDownload}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-all"
            >
              <Download className="w-4 h-4" />
              Export to PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HRReportPreviewModal;
