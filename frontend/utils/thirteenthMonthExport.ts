/**
 * 📊 13TH MONTH PAY EXPORT UTILITIES
 * 
 * Export functions for 13th month pay reports:
 * - Excel export (employee list)
 * - CSV export
 * - Summary report (multi-sheet Excel with analysis)
 * 
 * Future: PDF payslip generation
 */

import * as XLSX from 'xlsx';
import { ThirteenthMonthRecord } from './thirteenthMonthStorage';

// ==================== EXCEL EXPORT ====================

/**
 * Export 13th month pay records to Excel
 */
export function export13thMonthToExcel(
  records: ThirteenthMonthRecord[],
  year: number
): void {
  if (records.length === 0) {
    alert('No records to export');
    return;
  }
  
  console.log('📊 Exporting 13th month pay to Excel...');
  
  // Prepare data
  const excelData = records.map((record, index) => ({
    'No.': index + 1,
    'Employee ID': record.employeeId,
    'Employee Name': record.employeeName,
    'Department': record.department,
    'Position': record.position,
    'Hire Date': record.hireDate,
    'Separation Date': record.separationDate || 'Active',
    'Months Worked': record.monthsWorked.toFixed(2),
    'Total Basic Salary': record.totalBasicSalary.toFixed(2),
    '13th Month Pay': record.thirteenthMonthAmount.toFixed(2),
    'Pro-rated': record.isProrated ? 'Yes' : 'No',
    'Pro-rate Reason': record.prorateReason || 'N/A',
    'Status': record.status.toUpperCase(),
    'Computed Date': new Date(record.computedAt).toLocaleDateString('en-PH'),
    'Computed By': record.computedByName,
    'Released Date': record.releasedAt ? new Date(record.releasedAt).toLocaleDateString('en-PH') : 'Not Released'
  }));
  
  // Calculate totals
  const totalEmployees = records.length;
  const totalPayout = records.reduce((sum, r) => sum + r.thirteenthMonthAmount, 0);
  const totalBasicSalary = records.reduce((sum, r) => sum + r.totalBasicSalary, 0);
  
  // Add summary row
  excelData.push({
    'No.': '',
    'Employee ID': '',
    'Employee Name': 'TOTAL',
    'Department': '',
    'Position': '',
    'Hire Date': '',
    'Separation Date': '',
    'Months Worked': '',
    'Total Basic Salary': totalBasicSalary.toFixed(2),
    '13th Month Pay': totalPayout.toFixed(2),
    'Pro-rated': '',
    'Pro-rate Reason': '',
    'Status': '',
    'Computed Date': '',
    'Computed By': '',
    'Released Date': ''
  });
  
  // Create worksheet
  const ws = XLSX.utils.json_to_sheet(excelData);
  
  // Set column widths
  ws['!cols'] = [
    { wch: 5 },  // No.
    { wch: 12 }, // Employee ID
    { wch: 25 }, // Employee Name
    { wch: 20 }, // Department
    { wch: 20 }, // Position
    { wch: 12 }, // Hire Date
    { wch: 15 }, // Separation Date
    { wch: 12 }, // Months Worked
    { wch: 18 }, // Total Basic Salary
    { wch: 15 }, // 13th Month Pay
    { wch: 10 }, // Pro-rated
    { wch: 25 }, // Pro-rate Reason
    { wch: 10 }, // Status
    { wch: 15 }, // Computed Date
    { wch: 20 }, // Computed By
    { wch: 15 }  // Released Date
  ];
  
  // Create workbook
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `13th Month ${year}`);
  
  // Generate filename
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `13th_Month_Pay_${year}_${timestamp}.xlsx`;
  
  // Download
  XLSX.writeFile(wb, filename);
  
  console.log(`✅ Excel file exported: ${filename}`);
  console.log(`   Employees: ${totalEmployees}`);
  console.log(`   Total Payout: ₱${totalPayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`);
}

// ==================== CSV EXPORT ====================

/**
 * Export 13th month pay records to CSV
 */
export function export13thMonthToCSV(
  records: ThirteenthMonthRecord[],
  year: number
): void {
  if (records.length === 0) {
    alert('No records to export');
    return;
  }
  
  console.log('📄 Exporting 13th month pay to CSV...');
  
  // CSV headers
  const headers = [
    'No',
    'Employee ID',
    'Employee Name',
    'Department',
    'Position',
    'Hire Date',
    'Separation Date',
    'Months Worked',
    'Total Basic Salary',
    '13th Month Pay',
    'Pro-rated',
    'Pro-rate Reason',
    'Status',
    'Computed Date',
    'Computed By',
    'Released Date'
  ];
  
  // CSV rows
  const rows = records.map((record, index) => [
    index + 1,
    record.employeeId,
    `"${record.employeeName}"`, // Wrap in quotes for names with commas
    `"${record.department}"`,
    `"${record.position}"`,
    record.hireDate,
    record.separationDate || 'Active',
    record.monthsWorked.toFixed(2),
    record.totalBasicSalary.toFixed(2),
    record.thirteenthMonthAmount.toFixed(2),
    record.isProrated ? 'Yes' : 'No',
    `"${record.prorateReason || 'N/A'}"`,
    record.status.toUpperCase(),
    new Date(record.computedAt).toLocaleDateString('en-PH'),
    `"${record.computedByName}"`,
    record.releasedAt ? new Date(record.releasedAt).toLocaleDateString('en-PH') : 'Not Released'
  ]);
  
  // Calculate totals
  const totalPayout = records.reduce((sum, r) => sum + r.thirteenthMonthAmount, 0);
  const totalBasicSalary = records.reduce((sum, r) => sum + r.totalBasicSalary, 0);
  
  // Add total row
  rows.push([
    '',
    '',
    'TOTAL',
    '',
    '',
    '',
    '',
    '',
    totalBasicSalary.toFixed(2),
    totalPayout.toFixed(2),
    '',
    '',
    '',
    '',
    '',
    ''
  ]);
  
  // Build CSV content
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');
  
  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `13th_Month_Pay_${year}_${timestamp}.csv`;
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  console.log(`✅ CSV file exported: ${filename}`);
}

// ==================== SUMMARY REPORT (MULTI-SHEET EXCEL) ====================

/**
 * Export comprehensive summary report with multiple sheets
 */
export function export13thMonthSummary(
  records: ThirteenthMonthRecord[],
  year: number
): void {
  if (records.length === 0) {
    alert('No records to export');
    return;
  }
  
  console.log('📊 Generating 13th month summary report...');
  
  const wb = XLSX.utils.book_new();
  
  // ==================== SHEET 1: SUMMARY ====================
  
  const totalEmployees = records.length;
  const totalPayout = records.reduce((sum, r) => sum + r.thirteenthMonthAmount, 0);
  const fullYearCount = records.filter(r => !r.isProrated).length;
  const proratedCount = records.filter(r => r.isProrated).length;
  const averagePayout = totalPayout / totalEmployees;
  
  const summaryData = [
    { 'Metric': '13TH MONTH PAY SUMMARY', 'Value': '' },
    { 'Metric': 'Year', 'Value': year.toString() },
    { 'Metric': 'Report Generated', 'Value': new Date().toLocaleDateString('en-PH') },
    { 'Metric': '', 'Value': '' },
    { 'Metric': 'Total Employees', 'Value': totalEmployees.toString() },
    { 'Metric': 'Total Payout', 'Value': `₱${totalPayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}` },
    { 'Metric': 'Average per Employee', 'Value': `₱${averagePayout.toLocaleString('en-PH', { minimumFractionDigits: 2 })}` },
    { 'Metric': '', 'Value': '' },
    { 'Metric': 'Full Year Employees', 'Value': fullYearCount.toString() },
    { 'Metric': 'Pro-rated Employees', 'Value': proratedCount.toString() },
  ];
  
  const wsSummary = XLSX.utils.json_to_sheet(summaryData);
  wsSummary['!cols'] = [{ wch: 30 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
  
  // ==================== SHEET 2: BY DEPARTMENT ====================
  
  const byDepartment = records.reduce((acc, record) => {
    const dept = record.department;
    if (!acc[dept]) {
      acc[dept] = { count: 0, total: 0 };
    }
    acc[dept].count++;
    acc[dept].total += record.thirteenthMonthAmount;
    return acc;
  }, {} as Record<string, { count: number; total: number }>);
  
  const deptData = Object.entries(byDepartment).map(([dept, data]) => ({
    'Department': dept,
    'Employee Count': data.count,
    'Total Payout': data.total.toFixed(2),
    'Average per Employee': (data.total / data.count).toFixed(2)
  }));
  
  // Sort by total payout descending
  deptData.sort((a, b) => parseFloat(b['Total Payout']) - parseFloat(a['Total Payout']));
  
  const wsDept = XLSX.utils.json_to_sheet(deptData);
  wsDept['!cols'] = [{ wch: 25 }, { wch: 15 }, { wch: 18 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, wsDept, 'By Department');
  
  // ==================== SHEET 3: EMPLOYEE LIST ====================
  
  const employeeData = records.map((record, index) => ({
    'No.': index + 1,
    'Employee ID': record.employeeId,
    'Employee Name': record.employeeName,
    'Department': record.department,
    'Position': record.position,
    'Hire Date': record.hireDate,
    'Months Worked': record.monthsWorked.toFixed(2),
    'Total Basic Salary': record.totalBasicSalary.toFixed(2),
    '13th Month Pay': record.thirteenthMonthAmount.toFixed(2),
    'Pro-rated': record.isProrated ? 'Yes' : 'No',
    'Status': record.status.toUpperCase()
  }));
  
  const wsEmployees = XLSX.utils.json_to_sheet(employeeData);
  wsEmployees['!cols'] = [
    { wch: 5 },  // No.
    { wch: 12 }, // Employee ID
    { wch: 25 }, // Employee Name
    { wch: 20 }, // Department
    { wch: 20 }, // Position
    { wch: 12 }, // Hire Date
    { wch: 12 }, // Months Worked
    { wch: 18 }, // Total Basic Salary
    { wch: 15 }, // 13th Month Pay
    { wch: 10 }, // Pro-rated
    { wch: 10 }  // Status
  ];
  XLSX.utils.book_append_sheet(wb, wsEmployees, 'Employee List');
  
  // ==================== SHEET 4: PRO-RATED EMPLOYEES ====================
  
  const proratedRecords = records.filter(r => r.isProrated);
  
  if (proratedRecords.length > 0) {
    const proratedData = proratedRecords.map((record, index) => ({
      'No.': index + 1,
      'Employee ID': record.employeeId,
      'Employee Name': record.employeeName,
      'Department': record.department,
      'Hire Date': record.hireDate,
      'Separation Date': record.separationDate || 'Active',
      'Months Worked': record.monthsWorked.toFixed(2),
      'Reason': record.prorateReason || 'N/A',
      '13th Month Pay': record.thirteenthMonthAmount.toFixed(2)
    }));
    
    const wsProrated = XLSX.utils.json_to_sheet(proratedData);
    wsProrated['!cols'] = [
      { wch: 5 },  // No.
      { wch: 12 }, // Employee ID
      { wch: 25 }, // Employee Name
      { wch: 20 }, // Department
      { wch: 12 }, // Hire Date
      { wch: 15 }, // Separation Date
      { wch: 12 }, // Months Worked
      { wch: 30 }, // Reason
      { wch: 15 }  // 13th Month Pay
    ];
    XLSX.utils.book_append_sheet(wb, wsProrated, 'Pro-rated Employees');
  }
  
  // ==================== DOWNLOAD ====================
  
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `13th_Month_Summary_${year}_${timestamp}.xlsx`;
  
  XLSX.writeFile(wb, filename);
  
  console.log(`✅ Summary report exported: ${filename}`);
  console.log(`   Sheets: Summary, By Department, Employee List${proratedRecords.length > 0 ? ', Pro-rated Employees' : ''}`);
}

// ==================== EXPORT ====================

export default {
  export13thMonthToExcel,
  export13thMonthToCSV,
  export13thMonthSummary
};
