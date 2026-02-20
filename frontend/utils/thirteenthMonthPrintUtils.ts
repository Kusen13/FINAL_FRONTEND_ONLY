/**
 * 🖨️ 13TH MONTH PAY PRINTING UTILITIES
 * 
 * Clean, compact print layout for 13th Month Pay Slip (1-page optimized)
 */

import { printDocument } from './printManager';
import { ThirteenthMonthRecord } from './thirteenthMonthStorage';
import { getAllAttendance } from './attendanceStorage';

// ==================== INDIVIDUAL 13TH MONTH SLIP ====================

/**
 * Generate and print individual 13th month pay slip
 * ✅ OPTIMIZED FOR 1 PAGE - Compact layout, essential info only
 */
export const generate13thMonthSlipPDF = (record: ThirteenthMonthRecord): Promise<void> => {
  return new Promise((resolve, reject) => {
    // ✅ CALCULATE REAL ATTENDANCE DATA (same as modal)
    let attendanceStats = {
      totalHours: 0,
      completedDays: record.daysWorked,
      monthsWorked: record.monthsWorked
    };

    try {
      const allAttendance = getAllAttendance();
      
      if (allAttendance.length > 0) {
        const yearStart = `${record.year}-01-01`;
        const yearEnd = `${record.year}-12-31`;

        const employeeAttendance = allAttendance.filter((att: any) => 
          att.employeeId === record.employeeId &&
          att.date >= yearStart &&
          att.date <= yearEnd &&
          att.status !== 'absent'
        );
        
        if (employeeAttendance.length > 0) {
          let totalHours = 0;
          
          employeeAttendance.forEach((att: any) => {
            if (att.hoursWorked && att.hoursWorked > 0) {
              totalHours += att.hoursWorked;
            } else if (att.timeIn && att.timeOut) {
              const timeIn = new Date(`${att.date}T${att.timeIn}`);
              const timeOut = new Date(`${att.date}T${att.timeOut}`);
              let hours = (timeOut.getTime() - timeIn.getTime()) / (1000 * 60 * 60);
              
              if (hours < 0) {
                hours += 24;
              }

              totalHours += hours;
            }
          });

          const totalDaysInYear = record.totalDaysInYear || 365;
          const monthsWorked = (employeeAttendance.length / totalDaysInYear) * 12;

          attendanceStats = {
            totalHours: Math.round(totalHours * 100) / 100,
            completedDays: employeeAttendance.length,
            monthsWorked: monthsWorked
          };
        }
      }
    } catch (error) {
      console.error('Error calculating attendance for print:', error);
    }

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>13th Month Pay Slip - ${record.employeeName}</title>
        <style>
          @page {
            size: Letter;
            margin: 0.4in 0.5in;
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
            line-height: 1.3;
          }
          
          .container {
            max-width: 100%;
            margin: 0 auto;
          }
          
          /* Header Section - Compact */
          .header {
            text-align: center;
            margin-bottom: 15px;
            border-bottom: 3px solid #1a1f37;
            padding-bottom: 10px;
          }
          
          .company-logo {
            font-size: 22px;
            font-weight: bold;
            color: #1a1f37;
            margin-bottom: 3px;
          }
          
          .company-name {
            font-size: 16px;
            font-weight: bold;
            color: #1a1f37;
            margin-bottom: 2px;
          }
          
          .company-address {
            font-size: 9px;
            color: #666;
            line-height: 1.4;
          }
          
          .document-title {
            font-size: 18px;
            font-weight: bold;
            margin: 12px 0 5px 0;
            text-align: center;
            color: #1a1f37;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          
          .year-badge {
            text-align: center;
            font-size: 13px;
            color: #28a745;
            font-weight: bold;
            margin-bottom: 15px;
          }
          
          /* Employee Info Section - Compact */
          .info-section {
            background: #f8f9fa;
            border: 2px solid #dee2e6;
            border-radius: 6px;
            padding: 10px;
            margin-bottom: 12px;
          }
          
          .section-title {
            font-size: 10px;
            font-weight: bold;
            color: #666;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 8px;
            border-bottom: 2px solid #dee2e6;
            padding-bottom: 3px;
          }
          
          .info-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 8px;
          }
          
          .info-item {
            display: flex;
            flex-direction: column;
          }
          
          .info-label {
            font-size: 8px;
            color: #666;
            margin-bottom: 2px;
          }
          
          .info-value {
            font-size: 11px;
            font-weight: 600;
            color: #000;
          }
          
          /* Attendance Summary - Bordered Boxes */
          .attendance-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            margin-bottom: 12px;
          }
          
          .attendance-box {
            background: #f8f9fa;
            border: 2px solid #007bff;
            border-radius: 6px;
            padding: 10px;
            text-align: center;
          }
          
          .attendance-box.hours { border-color: #007bff; }
          .attendance-box.days { border-color: #28a745; }
          .attendance-box.months { border-color: #6f42c1; }
          
          .attendance-label {
            font-size: 8px;
            color: #666;
            text-transform: uppercase;
            margin-bottom: 4px;
          }
          
          .attendance-value {
            font-size: 22px;
            font-weight: bold;
            margin-bottom: 2px;
          }
          
          .attendance-value.blue { color: #007bff; }
          .attendance-value.green { color: #28a745; }
          .attendance-value.purple { color: #6f42c1; }
          
          .attendance-unit {
            font-size: 8px;
            color: #999;
          }
          
          /* Earnings Section - Compact */
          .earnings-section {
            background: #f8f9fa;
            border: 2px solid #dee2e6;
            border-radius: 6px;
            padding: 10px;
            margin-bottom: 12px;
          }
          
          .earnings-row {
            display: flex;
            justify-content: space-between;
            padding: 6px 0;
            border-bottom: 1px solid #dee2e6;
          }
          
          .earnings-row:last-child {
            border-bottom: none;
            background: #e9ecef;
            padding: 8px;
            margin: 6px -10px -10px -10px;
            border-radius: 0 0 4px 4px;
          }
          
          .earnings-label {
            font-size: 10px;
            color: #666;
          }
          
          .earnings-value {
            font-size: 10px;
            font-weight: 600;
            color: #000;
          }
          
          .formula {
            font-size: 9px;
            color: #666;
            font-family: 'Courier New', monospace;
            margin-top: 2px;
          }
          
          .formula-result {
            font-size: 12px;
            font-weight: bold;
            color: #28a745;
          }
          
          /* Gross Pay Box */
          .gross-box {
            background: #cfe2ff;
            border: 2px solid #0d6efd;
            border-radius: 6px;
            padding: 10px 15px;
            margin-bottom: 12px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          
          .gross-label {
            font-size: 11px;
            color: #084298;
            font-weight: bold;
            text-transform: uppercase;
          }
          
          .gross-value {
            font-size: 18px;
            font-weight: bold;
            color: #0d6efd;
          }
          
          /* NET PAY - Big Display */
          .netpay-box {
            background: linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%);
            border: 3px solid #28a745;
            border-radius: 8px;
            padding: 15px 20px;
            text-align: center;
            margin-bottom: 10px;
          }
          
          .netpay-label {
            font-size: 10px;
            color: #155724;
            font-weight: 600;
            margin-bottom: 3px;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          
          .netpay-title {
            font-size: 11px;
            color: #155724;
            font-weight: bold;
            margin-bottom: 5px;
            text-transform: uppercase;
          }
          
          .netpay-value {
            font-size: 32px;
            font-weight: bold;
            color: #28a745;
          }
          
          /* Footer - Minimal */
          .footer {
            margin-top: 10px;
            padding-top: 8px;
            border-top: 1px solid #dee2e6;
            text-align: center;
            font-size: 8px;
            color: #999;
          }
          
          /* Print Optimization */
          @media print {
            body {
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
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
          <div class="document-title">13th Month Pay Slip</div>
          <div class="year-badge">Year ${record.year}</div>
          
          <!-- Employee Information -->
          <div class="info-section">
            <div class="section-title">Employee Information</div>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Employee ID</div>
                <div class="info-value">${record.employeeId}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Full Name</div>
                <div class="info-value">${record.employeeName}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Type</div>
                <div class="info-value">Regular</div>
              </div>
              <div class="info-item">
                <div class="info-label">Position</div>
                <div class="info-value">${record.position}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Department</div>
                <div class="info-value">${record.department}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Year</div>
                <div class="info-value">${record.year}</div>
              </div>
            </div>
          </div>
          
          <!-- Attendance Summary - Bordered Boxes -->
          <div class="info-section">
            <div class="section-title">Attendance Summary</div>
            <div class="attendance-grid">
              <div class="attendance-box hours">
                <div class="attendance-label">Total Hours Worked</div>
                <div class="attendance-value blue">${attendanceStats.totalHours.toFixed(1)}</div>
                <div class="attendance-unit">hrs</div>
              </div>
              <div class="attendance-box days">
                <div class="attendance-label">Days Worked</div>
                <div class="attendance-value green">${attendanceStats.completedDays}</div>
                <div class="attendance-unit">days</div>
              </div>
              <div class="attendance-box months">
                <div class="attendance-label">Months Worked</div>
                <div class="attendance-value purple">${attendanceStats.monthsWorked.toFixed(2)}</div>
                <div class="attendance-unit">months</div>
              </div>
            </div>
          </div>
          
          <!-- Earnings -->
          <div class="earnings-section">
            <div class="section-title">Earnings</div>
            <div class="earnings-row">
              <div class="earnings-label">Total Basic Salary (${record.year})</div>
              <div class="earnings-value">₱${record.totalBasicSalary.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
            </div>
            <div class="earnings-row">
              <div class="earnings-label">Number of Payroll Periods</div>
              <div class="earnings-value">${record.basicPayBreakdown.length} periods</div>
            </div>
            <div class="earnings-row">
              <div>
                <div class="earnings-label">Computation Formula (PD 851)</div>
                <div class="formula">13th Month Pay = Total Basic Salary ÷ 12</div>
              </div>
              <div class="formula-result">₱${record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
            </div>
          </div>
          
          <!-- Gross Pay -->
          <div class="gross-box">
            <span class="gross-label">Gross Pay</span>
            <span class="gross-value">₱${record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          
          <!-- NET PAY - Big Display -->
          <div class="netpay-box">
            <div class="netpay-label">13th Month Pay</div>
            <div class="netpay-title">NET PAY</div>
            <div class="netpay-value">₱${record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
          </div>
          
          <!-- Footer - Minimal -->
          <div class="footer">
            Computer-generated document. No signature required. | Generated on ${new Date().toLocaleDateString('en-PH', {
              month: 'long',
              day: 'numeric',
              year: 'numeric'
            })}
          </div>
        </div>
      </body>
      </html>
    `;

    try {
      printDocument(
        html,
        `13th_Month_Pay_Slip_${record.employeeId}_${record.year}.pdf`,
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

// ==================== SUMMARY REPORT ====================

interface SummaryData {
  year: number;
  totalEmployees: number;
  totalPayout: number;
  fullYearEmployees: number;
  proratedEmployees: number;
  averagePayout: number;
  status: string;
  generatedDate: string;
}

/**
 * ✅ OPTIMIZED: Generate and print 13th month pay summary report (1-PAGE, CORE INFO ONLY)
 */
export const generate13thMonthSummaryPDF = (data: SummaryData): Promise<void> => {
  return new Promise((resolve, reject) => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>13th Month Pay Summary - ${data.year}</title>
        <style>
          @page {
            size: Letter;
            margin: 0.4in 0.5in;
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
            line-height: 1.2;
          }
          
          .container {
            max-width: 100%;
            margin: 0 auto;
          }
          
          /* Header - Compact */
          .header {
            text-align: center;
            margin-bottom: 15px;
            border-bottom: 3px solid #1a1f37;
            padding-bottom: 8px;
          }
          
          .company-logo {
            font-size: 22px;
            font-weight: bold;
            color: #1a1f37;
            margin-bottom: 2px;
          }
          
          .company-name {
            font-size: 14px;
            font-weight: bold;
            color: #1a1f37;
          }
          
          .document-title {
            font-size: 18px;
            font-weight: bold;
            margin: 10px 0;
            text-align: center;
            color: #1a1f37;
            text-transform: uppercase;
          }
          
          /* Year Info - Compact */
          .year-info {
            background: #f8f9fa;
            border: 2px solid #dee2e6;
            border-radius: 6px;
            padding: 10px 15px;
            margin-bottom: 15px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          
          .year-value {
            font-size: 20px;
            font-weight: bold;
            color: #1a1f37;
          }
          
          .status-badge {
            padding: 6px 15px;
            border-radius: 15px;
            font-size: 12px;
            font-weight: 600;
            text-transform: uppercase;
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
          
          /* Summary Cards - 2x2 Grid */
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
            margin-bottom: 15px;
          }
          
          .summary-card {
            border: 2px solid #dee2e6;
            border-radius: 6px;
            padding: 12px;
            background: #f8f9fa;
            text-align: center;
          }
          
          .summary-card.employees { border-color: #6f42c1; background: #e2d9f3; }
          .summary-card.payout { border-color: #28a745; background: #d4edda; }
          .summary-card.distribution { border-color: #0d6efd; background: #cfe2ff; }
          .summary-card.average { border-color: #fd7e14; background: #ffe5d0; }
          
          .card-label {
            font-size: 9px;
            color: #666;
            text-transform: uppercase;
            margin-bottom: 5px;
          }
          
          .card-value {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 3px;
          }
          
          .card-value.purple { color: #6f42c1; }
          .card-value.green { color: #28a745; }
          .card-value.blue { color: #0d6efd; }
          .card-value.orange { color: #fd7e14; }
          
          .card-subtitle {
            font-size: 8px;
            color: #666;
          }
          
          /* Statistics - Compact Table */
          .stats-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
            background: #f8f9fa;
            border: 2px solid #dee2e6;
            border-radius: 6px;
            overflow: hidden;
          }
          
          .stats-table th {
            background: #1a1f37;
            color: white;
            padding: 8px;
            text-align: left;
            font-size: 11px;
            font-weight: 600;
          }
          
          .stats-table td {
            padding: 8px;
            font-size: 11px;
            border-bottom: 1px solid #dee2e6;
          }
          
          .stats-table tr:last-child td {
            border-bottom: none;
          }
          
          .stats-label {
            color: #666;
          }
          
          .stats-value {
            font-weight: bold;
            color: #000;
            text-align: right;
          }
          
          /* Footer - Minimal */
          .footer {
            margin-top: 15px;
            padding-top: 10px;
            border-top: 2px solid #dee2e6;
            text-align: center;
            font-size: 9px;
            color: #999;
          }
          
          /* Print Optimization */
          @media print {
            body {
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <!-- Header -->
          <div class="header">
            <div class="company-logo">🏢 FAST SERVICES CORPORATION</div>
            <div class="company-name">Meycauayan, Bulacan</div>
          </div>
          
          <!-- Document Title -->
          <div class="document-title">13th Month Pay Summary Report</div>
          
          <!-- Year Info -->
          <div class="year-info">
            <div class="year-value">Year ${data.year}</div>
            <span class="status-badge status-${data.status.toLowerCase()}">${data.status}</span>
          </div>
          
          <!-- Summary Cards (2x2 Grid) -->
          <div class="summary-grid">
            <div class="summary-card employees">
              <div class="card-label">Total Employees</div>
              <div class="card-value purple">${data.totalEmployees}</div>
              <div class="card-subtitle">processed</div>
            </div>
            
            <div class="summary-card payout">
              <div class="card-label">Total Payout</div>
              <div class="card-value green">₱${data.totalPayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
              <div class="card-subtitle">total amount</div>
            </div>
            
            <div class="summary-card distribution">
              <div class="card-label">Distribution</div>
              <div class="card-value blue">${data.fullYearEmployees} / ${data.proratedEmployees}</div>
              <div class="card-subtitle">full / pro-rated</div>
            </div>
            
            <div class="summary-card average">
              <div class="card-label">Average</div>
              <div class="card-value orange">₱${data.averagePayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
              <div class="card-subtitle">per employee</div>
            </div>
          </div>
          
          <!-- Core Statistics Table -->
          <table class="stats-table">
            <thead>
              <tr>
                <th colspan="2">CORE INFORMATION</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="stats-label">Computation Period</td>
                <td class="stats-value">January 1 - December 31, ${data.year}</td>
              </tr>
              <tr>
                <td class="stats-label">Total Employees</td>
                <td class="stats-value">${data.totalEmployees}</td>
              </tr>
              <tr>
                <td class="stats-label">Full Year Employees</td>
                <td class="stats-value">${data.fullYearEmployees}</td>
              </tr>
              <tr>
                <td class="stats-label">Pro-rated Employees</td>
                <td class="stats-value">${data.proratedEmployees}</td>
              </tr>
              <tr>
                <td class="stats-label">Total Payout</td>
                <td class="stats-value">₱${data.totalPayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr>
                <td class="stats-label">Average per Employee</td>
                <td class="stats-value">₱${data.averagePayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</td>
              </tr>
            </tbody>
          </table>
          
          <!-- Footer -->
          <div class="footer">
            Computer-generated report | Generated on ${data.generatedDate} | Presidential Decree No. 851
          </div>
        </div>
      </body>
      </html>
    `;

    try {
      printDocument(
        html,
        `13th_Month_Summary_${data.year}.pdf`,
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

// Export
export default {
  generate13thMonthSlipPDF,
  generate13thMonthSummaryPDF
};
