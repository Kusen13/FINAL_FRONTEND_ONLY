// Government Reports Generator - Excel/PDF/CSV/TXT generation for SSS, PhilHealth, Pag-IBIG, BIR
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getAllUsers, type SystemUser } from './userStorage';
import { getAllPayroll, type PayrollRecord } from './payrollStorage';

// Helper to add custom font that supports peso sign to jsPDF
const addCustomFontToDoc = (doc: jsPDF) => {
  // jsPDF doesn't support ₱ in default fonts
  // We'll use a workaround by setting output encoding
  // Note: This is a limitation of jsPDF's core fonts (Helvetica, Times, Courier)
};

// Helper function to format currency with peso sign for PDF
// **IMPORTANT**: jsPDF's standard fonts (Helvetica, Times, Courier) only support WinAnsi/CP1252 encoding
// The Philippine Peso sign ₱ (U+20B1) is NOT in this character set
// Solutions: 1) Add custom TrueType font 2) Use "PHP" currency code 3) Use visual approximation
// We're using "Php " as the most readable alternative
const formatPesoPDF = (amount: number): string => {
  const formattedAmount = amount.toLocaleString('en-PH', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  });
  // Using "Php " (Philippine Peso currency code)
  // Cannot use ₱ without adding custom Unicode-supporting font to jsPDF
  return `Php ${formattedAmount}`;
};

// ========================================
// COMPANY INFORMATION
// ========================================
const COMPANY_INFO = {
  name: 'Fast Services Corporation',
  address: 'Meycauayan, Bulacan',
  sssNumber: '34-1234567-8',
  philHealthNumber: '123456789012',
  pagibigNumber: '123456789012',
  tin: '123-456-789-000',
  contactPerson: 'Angelo Delacruze',
  contactNumber: '(044) 123-4567',
  emailAddress: 'hr@fastservices.com.ph'
};

// ========================================
// INTERFACES
// ========================================
export interface EmployeeContribution {
  employeeId: string;
  employeeName: string;
  lastName: string;
  firstName: string;
  middleName: string;
  sssNumber: string;
  philHealthNumber: string;
  pagibigNumber: string;
  tin: string;
  basicSalary: number;
  
  // SSS
  sssEmployee: number;
  sssEmployer: number;
  sssEC: number; // Employer Compensation (insurance)
  sssTotal: number;
  
  // PhilHealth
  philHealthEmployee: number;
  philHealthEmployer: number;
  philHealthTotal: number;
  
  // Pag-IBIG
  pagibigEmployee: number;
  pagibigEmployer: number;
  pagibigTotal: number;
  
  // BIR
  taxWithheld: number;
  grossCompensation: number;
  taxableIncome: number;
}

export interface GovernmentReportSummary {
  period: string;
  employeeCount: number;
  
  sssEmployeeTotal: number;
  sssEmployerTotal: number;
  sssECTotal: number;
  sssGrandTotal: number;
  
  philHealthEmployeeTotal: number;
  philHealthEmployerTotal: number;
  philHealthGrandTotal: number;
  
  pagibigEmployeeTotal: number;
  pagibigEmployerTotal: number;
  pagibigGrandTotal: number;
  
  taxWithheldTotal: number;
  grossCompensationTotal: number;
}

// ========================================
// DATA CALCULATION
// ========================================
export function calculateEmployeeContributions(period: string): EmployeeContribution[] {
  const allUsers = getAllUsers();
  const allPayroll = getAllPayroll();
  
  // Filter payroll by period
  const periodPayroll = period === 'all' 
    ? allPayroll 
    : allPayroll.filter(p => p.period === period);
  
  // Group payroll by employee
  const employeeMap = new Map<string, PayrollRecord[]>();
  periodPayroll.forEach(record => {
    const existing = employeeMap.get(record.employeeId) || [];
    existing.push(record);
    employeeMap.set(record.employeeId, existing);
  });
  
  const contributions: EmployeeContribution[] = [];
  
  employeeMap.forEach((records, employeeId) => {
    const user = allUsers.find(u => u.id === employeeId);
    if (!user) return;
    
    // Sum all contributions for this employee in this period
    const totalSSS = records.reduce((sum, r) => sum + (r.sss || 0), 0);
    const totalPhilHealth = records.reduce((sum, r) => sum + (r.philHealth || 0), 0);
    const totalPagibig = records.reduce((sum, r) => sum + (r.pagibig || 0), 0);
    const totalTax = records.reduce((sum, r) => sum + (r.tax || 0), 0);
    const totalBasicPay = records.reduce((sum, r) => sum + (r.basicPay || 0), 0);
    const totalGrossPay = records.reduce((sum, r) => sum + (r.grossPay || 0), 0);
    
    // Calculate employer shares
    const sssEmployer = totalSSS * 2; // Employer pays 2x employee
    const sssEC = totalSSS * 0.1; // EC is 1% of Monthly Salary Credit
    const philHealthEmployer = totalPhilHealth; // 50-50 split
    const pagibigEmployer = totalPagibig; // Equal share
    
    // ✅ Format name as "Last name, First name Middle name" for government compliance
    const lastName = user.lastName || '';
    const firstName = user.firstName || '';
    const middleName = user.middleName || '';
    const formattedName = middleName 
      ? `${lastName}, ${firstName} ${middleName}`
      : `${lastName}, ${firstName}`;
    
    contributions.push({
      employeeId: user.id,
      employeeName: formattedName,
      lastName: lastName,
      firstName: firstName,
      middleName: middleName,
      sssNumber: user.sss || 'N/A',
      philHealthNumber: user.philhealth || 'N/A',
      pagibigNumber: user.pagibig || 'N/A',
      tin: user.tin || 'N/A',
      basicSalary: totalBasicPay,
      
      sssEmployee: totalSSS,
      sssEmployer: sssEmployer,
      sssEC: sssEC,
      sssTotal: totalSSS + sssEmployer + sssEC,
      
      philHealthEmployee: totalPhilHealth,
      philHealthEmployer: philHealthEmployer,
      philHealthTotal: totalPhilHealth + philHealthEmployer,
      
      pagibigEmployee: totalPagibig,
      pagibigEmployer: pagibigEmployer,
      pagibigTotal: totalPagibig + pagibigEmployer,
      
      taxWithheld: totalTax,
      grossCompensation: totalGrossPay,
      taxableIncome: totalGrossPay - totalSSS - totalPhilHealth - totalPagibig
    });
  });
  
  return contributions.sort((a, b) => a.employeeName.localeCompare(b.employeeName));
}

export function calculateSummary(contributions: EmployeeContribution[], period: string): GovernmentReportSummary {
  return {
    period,
    employeeCount: contributions.length,
    
    sssEmployeeTotal: contributions.reduce((sum, c) => sum + c.sssEmployee, 0),
    sssEmployerTotal: contributions.reduce((sum, c) => sum + c.sssEmployer, 0),
    sssECTotal: contributions.reduce((sum, c) => sum + c.sssEC, 0),
    sssGrandTotal: contributions.reduce((sum, c) => sum + c.sssTotal, 0),
    
    philHealthEmployeeTotal: contributions.reduce((sum, c) => sum + c.philHealthEmployee, 0),
    philHealthEmployerTotal: contributions.reduce((sum, c) => sum + c.philHealthEmployer, 0),
    philHealthGrandTotal: contributions.reduce((sum, c) => sum + c.philHealthTotal, 0),
    
    pagibigEmployeeTotal: contributions.reduce((sum, c) => sum + c.pagibigEmployee, 0),
    pagibigEmployerTotal: contributions.reduce((sum, c) => sum + c.pagibigEmployer, 0),
    pagibigGrandTotal: contributions.reduce((sum, c) => sum + c.pagibigTotal, 0),
    
    taxWithheldTotal: contributions.reduce((sum, c) => sum + c.taxWithheld, 0),
    grossCompensationTotal: contributions.reduce((sum, c) => sum + c.grossCompensation, 0)
  };
}

// ========================================
// SSS REPORTS
// ========================================
export function generateSSSR3Report(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  // Create workbook
  const wb = XLSX.utils.book_new();
  
  // Header section
  const headerData = [
    ['SSS FORM R3 - COLLECTION LIST'],
    ['EMPLOYER INFORMATION'],
    ['Employer Name:', COMPANY_INFO.name],
    ['SSS Number:', COMPANY_INFO.sssNumber],
    ['Address:', COMPANY_INFO.address],
    ['Reporting Period:', period],
    [''],
    ['CONTRIBUTION SUMMARY'],
    ['Total Employees:', summary.employeeCount],
    ['Employee Share:', `₱${summary.sssEmployeeTotal.toFixed(2)}`],
    ['Employer Share:', `₱${summary.sssEmployerTotal.toFixed(2)}`],
    ['EC (Employer Compensation):', `₱${summary.sssECTotal.toFixed(2)}`],
    ['TOTAL REMITTANCE:', `₱${summary.sssGrandTotal.toFixed(2)}`],
    [''],
    ['EMPLOYEE CONTRIBUTIONS']
  ];
  
  const ws = XLSX.utils.aoa_to_sheet(headerData);
  
  // Column headers
  const colHeaders = [
    'No.',
    'SSS Number',
    'Last Name',
    'First Name',
    'Middle Name',
    'Monthly Salary Credit',
    'Employee Contribution',
    'Employer Contribution',
    'EC',
    'Total Contribution'
  ];
  
  XLSX.utils.sheet_add_aoa(ws, [colHeaders], { origin: `A${headerData.length + 1}` });
  
  // Employee data
  const employeeData = contributions.map((c, idx) => [
    idx + 1,
    c.sssNumber,
    c.lastName,
    c.firstName,
    c.middleName,
    `₱${c.basicSalary.toFixed(2)}`,
    `₱${c.sssEmployee.toFixed(2)}`,
    `₱${c.sssEmployer.toFixed(2)}`,
    `₱${c.sssEC.toFixed(2)}`,
    `₱${c.sssTotal.toFixed(2)}`
  ]);
  
  XLSX.utils.sheet_add_aoa(ws, employeeData, { origin: `A${headerData.length + 2}` });
  
  // Total row
  const totalRow = [
    '',
    '',
    '',
    '',
    'TOTALS:',
    '',
    `₱${summary.sssEmployeeTotal.toFixed(2)}`,
    `₱${summary.sssEmployerTotal.toFixed(2)}`,
    `₱${summary.sssECTotal.toFixed(2)}`,
    `₱${summary.sssGrandTotal.toFixed(2)}`
  ];
  
  XLSX.utils.sheet_add_aoa(ws, [totalRow], { origin: `A${headerData.length + employeeData.length + 2}` });
  
  // Set column widths
  ws['!cols'] = [
    { wch: 5 },  // No.
    { wch: 15 }, // SSS Number
    { wch: 20 }, // Last Name
    { wch: 20 }, // First Name
    { wch: 20 }, // Middle Name
    { wch: 20 }, // MSC
    { wch: 18 }, // Employee
    { wch: 18 }, // Employer
    { wch: 15 }, // EC
    { wch: 18 }  // Total
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'SSS Form R3');
  
  // Download
  XLSX.writeFile(wb, `SSS_Form_R3_${period.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}

export function generateSSSContributionList(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const wb = XLSX.utils.book_new();
  
  const data = [
    ['SSS CONTRIBUTION LIST'],
    ['Employer:', COMPANY_INFO.name],
    ['SSS Number:', COMPANY_INFO.sssNumber],
    ['Period:', period],
    [''],
    ['No.', 'SSS Number', 'Employee Name', 'Monthly Salary Credit', 'Employee Share', 'Employer Share', 'EC', 'Total']
  ];
  
  contributions.forEach((c, idx) => {
    data.push([
      idx + 1,
      c.sssNumber,
      c.employeeName,
      `₱${c.basicSalary.toFixed(2)}`,
      `₱${c.sssEmployee.toFixed(2)}`,
      `₱${c.sssEmployer.toFixed(2)}`,
      `₱${c.sssEC.toFixed(2)}`,
      `₱${c.sssTotal.toFixed(2)}`
    ]);
  });
  
  data.push([
    '',
    '',
    'TOTALS:',
    '',
    `₱${summary.sssEmployeeTotal.toFixed(2)}`,
    `₱${summary.sssEmployerTotal.toFixed(2)}`,
    `₱${summary.sssECTotal.toFixed(2)}`,
    `₱${summary.sssGrandTotal.toFixed(2)}`
  ]);
  
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 5 }, { wch: 15 }, { wch: 30 }, { wch: 20 }, 
    { wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 15 }
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'SSS Contributions');
  XLSX.writeFile(wb, `SSS_Contribution_List_${period.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}

export function generateSSSR3PDF(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const doc = new jsPDF();
  
  // Header section
  doc.setFontSize(16);
  doc.text('SSS FORM R3 - COLLECTION LIST', 10, 10);
  doc.setFontSize(12);
  doc.text('EMPLOYER INFORMATION', 10, 20);
  doc.text(`Employer Name: ${COMPANY_INFO.name}`, 10, 30);
  doc.text(`SSS Number: ${COMPANY_INFO.sssNumber}`, 10, 40);
  doc.text(`Address: ${COMPANY_INFO.address}`, 10, 50);
  doc.text(`Reporting Period: ${period}`, 10, 60);
  doc.text('', 10, 70);
  doc.text('CONTRIBUTION SUMMARY', 10, 80);
  doc.text(`Total Employees: ${summary.employeeCount}`, 10, 90);
  doc.text(`Employee Share: ${formatPesoPDF(summary.sssEmployeeTotal)}`, 10, 100);
  doc.text(`Employer Share: ${formatPesoPDF(summary.sssEmployerTotal)}`, 10, 110);
  doc.text(`EC (Employer Compensation): ${formatPesoPDF(summary.sssECTotal)}`, 10, 120);
  doc.text(`TOTAL REMITTANCE: ${formatPesoPDF(summary.sssGrandTotal)}`, 10, 130);
  doc.text('', 10, 140);
  doc.text('EMPLOYEE CONTRIBUTIONS', 10, 150);
  
  // Column headers
  const colHeaders = [
    'No.',
    'SSS Number',
    'Last Name',
    'First Name',
    'Middle Name',
    'Monthly Salary Credit',
    'Employee Contribution',
    'Employer Contribution',
    'EC',
    'Total Contribution'
  ];
  
  // Employee data
  const employeeData = contributions.map((c, idx) => [
    idx + 1,
    c.sssNumber,
    c.lastName,
    c.firstName,
    c.middleName,
    c.basicSalary.toFixed(2),
    c.sssEmployee.toFixed(2),
    c.sssEmployer.toFixed(2),
    c.sssEC.toFixed(2),
    c.sssTotal.toFixed(2)
  ]);
  
  // Add table
  autoTable(doc, {
    head: [colHeaders],
    body: employeeData,
    startY: 160,
    margin: { top: 10, bottom: 10 },
    didDrawPage: function (data) {
      // Add total row
      const lastY = data.cursor.y;
      doc.text('TOTALS:', 10, lastY + 10);
      doc.text(summary.sssEmployeeTotal.toFixed(2), 100, lastY + 10);
      doc.text(summary.sssEmployerTotal.toFixed(2), 120, lastY + 10);
      doc.text(summary.sssECTotal.toFixed(2), 140, lastY + 10);
      doc.text(summary.sssGrandTotal.toFixed(2), 160, lastY + 10);
    }
  });
  
  // Download
  doc.save(`SSS_Form_R3_${period.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

export function generateSSSContributionListPDF(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const doc = new jsPDF();
  
  // Header section
  doc.setFontSize(16);
  doc.text('SSS CONTRIBUTION LIST', 10, 10);
  doc.setFontSize(12);
  doc.text(`Employer: ${COMPANY_INFO.name}`, 10, 20);
  doc.text(`SSS Number: ${COMPANY_INFO.sssNumber}`, 10, 30);
  doc.text(`Period: ${period}`, 10, 40);
  doc.text('', 10, 50);
  doc.text('No.', 10, 60);
  doc.text('SSS Number', 20, 60);
  doc.text('Employee Name', 50, 60);
  doc.text('Monthly Salary Credit', 100, 60);
  doc.text('Employee Share', 150, 60);
  doc.text('Employer Share', 170, 60);
  doc.text('EC', 190, 60);
  doc.text('Total', 210, 60);
  
  // Employee data
  const employeeData = contributions.map((c, idx) => [
    idx + 1,
    c.sssNumber,
    c.employeeName,
    c.basicSalary.toFixed(2),
    c.sssEmployee.toFixed(2),
    c.sssEmployer.toFixed(2),
    c.sssEC.toFixed(2),
    c.sssTotal.toFixed(2)
  ]);
  
  // Add table
  autoTable(doc, {
    head: [['No.', 'SSS Number', 'Employee Name', 'Monthly Salary Credit', 'Employee Share', 'Employer Share', 'EC', 'Total']],
    body: employeeData,
    startY: 70,
    margin: { top: 10, bottom: 10 },
    didDrawPage: function (data) {
      // Add total row
      const lastY = data.cursor.y;
      doc.text('TOTALS:', 10, lastY + 10);
      doc.text(summary.sssEmployeeTotal.toFixed(2), 150, lastY + 10);
      doc.text(summary.sssEmployerTotal.toFixed(2), 170, lastY + 10);
      doc.text(summary.sssECTotal.toFixed(2), 190, lastY + 10);
      doc.text(summary.sssGrandTotal.toFixed(2), 210, lastY + 10);
    }
  });
  
  // Download
  doc.save(`SSS_Contribution_List_${period.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

// ========================================
// PHILHEALTH REPORTS
// ========================================
export function generatePhilHealthRF1(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const wb = XLSX.utils.book_new();
  
  const data = [
    ['PHILHEALTH FORM RF-1'],
    ['REMITTANCE FORM'],
    [''],
    ['EMPLOYER INFORMATION'],
    ['Employer Name:', COMPANY_INFO.name],
    ['PhilHealth Number:', COMPANY_INFO.philHealthNumber],
    ['Address:', COMPANY_INFO.address],
    ['Contact Person:', COMPANY_INFO.contactPerson],
    ['Contact Number:', COMPANY_INFO.contactNumber],
    [''],
    ['REPORTING PERIOD:', period],
    [''],
    ['CONTRIBUTION SUMMARY'],
    ['Total Members:', summary.employeeCount],
    ['Employee Premium:', `₱${summary.philHealthEmployeeTotal.toFixed(2)}`],
    ['Employer Premium:', `₱${summary.philHealthEmployerTotal.toFixed(2)}`],
    ['TOTAL REMITTANCE:', `₱${summary.philHealthGrandTotal.toFixed(2)}`],
    [''],
    ['MEMBER CONTRIBUTIONS'],
    ['No.', 'PhilHealth Number', 'Last Name', 'First Name', 'Middle Name', 'Monthly Basic Salary', 'Employee Premium', 'Employer Premium', 'Total Premium']
  ];
  
  contributions.forEach((c, idx) => {
    data.push([
      idx + 1,
      c.philHealthNumber,
      c.lastName,
      c.firstName,
      c.middleName,
      `₱${c.basicSalary.toFixed(2)}`,
      `₱${c.philHealthEmployee.toFixed(2)}`,
      `₱${c.philHealthEmployer.toFixed(2)}`,
      `₱${c.philHealthTotal.toFixed(2)}`
    ]);
  });
  
  data.push([
    '',
    '',
    '',
    '',
    'TOTALS:',
    '',
    `₱${summary.philHealthEmployeeTotal.toFixed(2)}`,
    `₱${summary.philHealthEmployerTotal.toFixed(2)}`,
    `₱${summary.philHealthGrandTotal.toFixed(2)}`
  ]);
  
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 5 }, { wch: 18 }, { wch: 20 }, { wch: 20 }, 
    { wch: 20 }, { wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 18 }
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'PhilHealth RF1');
  XLSX.writeFile(wb, `PhilHealth_RF1_${period.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}

export function generatePhilHealthContributionList(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const wb = XLSX.utils.book_new();
  
  const data = [
    ['PHILHEALTH CONTRIBUTION LIST'],
    ['Employer:', COMPANY_INFO.name],
    ['PhilHealth Number:', COMPANY_INFO.philHealthNumber],
    ['Period:', period],
    [''],
    ['No.', 'PhilHealth Number', 'Employee Name', 'Monthly Salary', 'Employee Premium', 'Employer Premium', 'Total Premium']
  ];
  
  contributions.forEach((c, idx) => {
    data.push([
      idx + 1,
      c.philHealthNumber,
      c.employeeName,
      `₱${c.basicSalary.toFixed(2)}`,
      `₱${c.philHealthEmployee.toFixed(2)}`,
      `₱${c.philHealthEmployer.toFixed(2)}`,
      `₱${c.philHealthTotal.toFixed(2)}`
    ]);
  });
  
  data.push([
    '',
    '',
    'TOTALS:',
    '',
    `₱${summary.philHealthEmployeeTotal.toFixed(2)}`,
    `₱${summary.philHealthEmployerTotal.toFixed(2)}`,
    `₱${summary.philHealthGrandTotal.toFixed(2)}`
  ]);
  
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 5 }, { wch: 18 }, { wch: 30 }, { wch: 18 }, 
    { wch: 18 }, { wch: 18 }, { wch: 18 }
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'PhilHealth List');
  XLSX.writeFile(wb, `PhilHealth_Contribution_List_${period.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}

export function generatePhilHealthRF1PDF(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const doc = new jsPDF();
  
  // Header section
  doc.setFontSize(16);
  doc.text('PHILHEALTH FORM RF-1', 10, 10);
  doc.setFontSize(12);
  doc.text('REMITTANCE FORM', 10, 20);
  doc.text('', 10, 30);
  doc.text('EMPLOYER INFORMATION', 10, 40);
  doc.text(`Employer Name: ${COMPANY_INFO.name}`, 10, 50);
  doc.text(`PhilHealth Number: ${COMPANY_INFO.philHealthNumber}`, 10, 60);
  doc.text(`Address: ${COMPANY_INFO.address}`, 10, 70);
  doc.text(`Contact Person: ${COMPANY_INFO.contactPerson}`, 10, 80);
  doc.text(`Contact Number: ${COMPANY_INFO.contactNumber}`, 10, 90);
  doc.text('', 10, 100);
  doc.text(`REPORTING PERIOD: ${period}`, 10, 110);
  doc.text('', 10, 120);
  doc.text('CONTRIBUTION SUMMARY', 10, 130);
  doc.text(`Total Members: ${summary.employeeCount}`, 10, 140);
  doc.text(`Employee Premium: ${formatPesoPDF(summary.philHealthEmployeeTotal)}`, 10, 150);
  doc.text(`Employer Premium: ${formatPesoPDF(summary.philHealthEmployerTotal)}`, 10, 160);
  doc.text(`TOTAL REMITTANCE: ${formatPesoPDF(summary.philHealthGrandTotal)}`, 10, 170);
  doc.text('', 10, 180);
  doc.text('MEMBER CONTRIBUTIONS', 10, 190);
  
  // Column headers
  const colHeaders = [
    'No.',
    'PhilHealth Number',
    'Last Name',
    'First Name',
    'Middle Name',
    'Monthly Basic Salary',
    'Employee Premium',
    'Employer Premium',
    'Total Premium'
  ];
  
  // Employee data
  const employeeData = contributions.map((c, idx) => [
    idx + 1,
    c.philHealthNumber,
    c.lastName,
    c.firstName,
    c.middleName,
    c.basicSalary.toFixed(2),
    c.philHealthEmployee.toFixed(2),
    c.philHealthEmployer.toFixed(2),
    c.philHealthTotal.toFixed(2)
  ]);
  
  // Add table
  autoTable(doc, {
    head: [colHeaders],
    body: employeeData,
    startY: 200,
    margin: { top: 10, bottom: 10 },
    didDrawPage: function (data) {
      // Add total row
      const lastY = data.cursor.y;
      doc.text('TOTALS:', 10, lastY + 10);
      doc.text(summary.philHealthEmployeeTotal.toFixed(2), 100, lastY + 10);
      doc.text(summary.philHealthEmployerTotal.toFixed(2), 120, lastY + 10);
      doc.text(summary.philHealthGrandTotal.toFixed(2), 140, lastY + 10);
    }
  });
  
  // Download
  doc.save(`PhilHealth_RF1_${period.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

export function generatePhilHealthContributionListPDF(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const doc = new jsPDF();
  
  // Header section
  doc.setFontSize(16);
  doc.text('PHILHEALTH CONTRIBUTION LIST', 10, 10);
  doc.setFontSize(12);
  doc.text(`Employer: ${COMPANY_INFO.name}`, 10, 20);
  doc.text(`PhilHealth Number: ${COMPANY_INFO.philHealthNumber}`, 10, 30);
  doc.text(`Period: ${period}`, 10, 40);
  doc.text('', 10, 50);
  doc.text('No.', 10, 60);
  doc.text('PhilHealth Number', 20, 60);
  doc.text('Employee Name', 50, 60);
  doc.text('Monthly Salary', 100, 60);
  doc.text('Employee Premium', 150, 60);
  doc.text('Employer Premium', 170, 60);
  doc.text('Total Premium', 190, 60);
  
  // Employee data
  const employeeData = contributions.map((c, idx) => [
    idx + 1,
    c.philHealthNumber,
    c.employeeName,
    c.basicSalary.toFixed(2),
    c.philHealthEmployee.toFixed(2),
    c.philHealthEmployer.toFixed(2),
    c.philHealthTotal.toFixed(2)
  ]);
  
  // Add table
  autoTable(doc, {
    head: [['No.', 'PhilHealth Number', 'Employee Name', 'Monthly Salary', 'Employee Premium', 'Employer Premium', 'Total Premium']],
    body: employeeData,
    startY: 70,
    margin: { top: 10, bottom: 10 },
    didDrawPage: function (data) {
      // Add total row
      const lastY = data.cursor.y;
      doc.text('TOTALS:', 10, lastY + 10);
      doc.text(summary.philHealthEmployeeTotal.toFixed(2), 150, lastY + 10);
      doc.text(summary.philHealthEmployerTotal.toFixed(2), 170, lastY + 10);
      doc.text(summary.philHealthGrandTotal.toFixed(2), 190, lastY + 10);
    }
  });
  
  // Download
  doc.save(`PhilHealth_Contribution_List_${period.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

// ========================================
// PAG-IBIG REPORTS
// ========================================
export function generatePagibigM11(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const wb = XLSX.utils.book_new();
  
  const data = [
    ['PAG-IBIG FORM M1-1'],
    ['MEMBER CONTRIBUTION REMITTANCE FORM (MCRF)'],
    [''],
    ['EMPLOYER INFORMATION'],
    ['Employer Name:', COMPANY_INFO.name],
    ['Pag-IBIG Number:', COMPANY_INFO.pagibigNumber],
    ['Address:', COMPANY_INFO.address],
    ['Contact Person:', COMPANY_INFO.contactPerson],
    [''],
    ['REPORTING PERIOD:', period],
    [''],
    ['CONTRIBUTION SUMMARY'],
    ['Total Members:', summary.employeeCount],
    ['Employee Contribution:', `₱${summary.pagibigEmployeeTotal.toFixed(2)}`],
    ['Employer Counterpart:', `₱${summary.pagibigEmployerTotal.toFixed(2)}`],
    ['TOTAL REMITTANCE:', `₱${summary.pagibigGrandTotal.toFixed(2)}`],
    [''],
    ['MEMBER CONTRIBUTIONS'],
    ['No.', 'Pag-IBIG MID Number', 'Last Name', 'First Name', 'Middle Name', 'Monthly Compensation', 'Employee Contribution', 'Employer Contribution', 'Total Contribution']
  ];
  
  contributions.forEach((c, idx) => {
    data.push([
      idx + 1,
      c.pagibigNumber,
      c.lastName,
      c.firstName,
      c.middleName,
      `₱${c.basicSalary.toFixed(2)}`,
      `₱${c.pagibigEmployee.toFixed(2)}`,
      `₱${c.pagibigEmployer.toFixed(2)}`,
      `₱${c.pagibigTotal.toFixed(2)}`
    ]);
  });
  
  data.push([
    '',
    '',
    '',
    '',
    'TOTALS:',
    '',
    `₱${summary.pagibigEmployeeTotal.toFixed(2)}`,
    `₱${summary.pagibigEmployerTotal.toFixed(2)}`,
    `₱${summary.pagibigGrandTotal.toFixed(2)}`
  ]);
  
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 5 }, { wch: 18 }, { wch: 20 }, { wch: 20 }, 
    { wch: 20 }, { wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 18 }
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'Pag-IBIG M1-1');
  XLSX.writeFile(wb, `Pag-IBIG_Form_M1-1_${period.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}

export function generatePagibigContributionList(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const wb = XLSX.utils.book_new();
  
  const data = [
    ['PAG-IBIG CONTRIBUTION LIST'],
    ['Employer:', COMPANY_INFO.name],
    ['Pag-IBIG Number:', COMPANY_INFO.pagibigNumber],
    ['Period:', period],
    [''],
    ['No.', 'Pag-IBIG MID', 'Employee Name', 'Monthly Compensation', 'Employee Contribution', 'Employer Contribution', 'Total Contribution']
  ];
  
  contributions.forEach((c, idx) => {
    data.push([
      idx + 1,
      c.pagibigNumber,
      c.employeeName,
      `₱${c.basicSalary.toFixed(2)}`,
      `₱${c.pagibigEmployee.toFixed(2)}`,
      `₱${c.pagibigEmployer.toFixed(2)}`,
      `₱${c.pagibigTotal.toFixed(2)}`
    ]);
  });
  
  data.push([
    '',
    '',
    'TOTALS:',
    '',
    `₱${summary.pagibigEmployeeTotal.toFixed(2)}`,
    `₱${summary.pagibigEmployerTotal.toFixed(2)}`,
    `₱${summary.pagibigGrandTotal.toFixed(2)}`
  ]);
  
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 5 }, { wch: 18 }, { wch: 30 }, { wch: 20 }, 
    { wch: 18 }, { wch: 18 }, { wch: 18 }
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'Pag-IBIG List');
  XLSX.writeFile(wb, `Pag-IBIG_Contribution_List_${period.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}

export function generatePagibigM11PDF(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const doc = new jsPDF();
  
  // Header section
  doc.setFontSize(16);
  doc.text('PAG-IBIG FORM M1-1', 10, 10);
  doc.setFontSize(12);
  doc.text('MEMBER CONTRIBUTION REMITTANCE FORM (MCRF)', 10, 20);
  doc.text('', 10, 30);
  doc.text('EMPLOYER INFORMATION', 10, 40);
  doc.text(`Employer Name: ${COMPANY_INFO.name}`, 10, 50);
  doc.text(`Pag-IBIG Number: ${COMPANY_INFO.pagibigNumber}`, 10, 60);
  doc.text(`Address: ${COMPANY_INFO.address}`, 10, 70);
  doc.text(`Contact Person: ${COMPANY_INFO.contactPerson}`, 10, 80);
  doc.text('', 10, 90);
  doc.text(`REPORTING PERIOD: ${period}`, 10, 100);
  doc.text('', 10, 110);
  doc.text('CONTRIBUTION SUMMARY', 10, 120);
  doc.text(`Total Members: ${summary.employeeCount}`, 10, 130);
  doc.text(`Employee Contribution: ${formatPesoPDF(summary.pagibigEmployeeTotal)}`, 10, 140);
  doc.text(`Employer Counterpart: ${formatPesoPDF(summary.pagibigEmployerTotal)}`, 10, 150);
  doc.text(`TOTAL REMITTANCE: ${formatPesoPDF(summary.pagibigGrandTotal)}`, 10, 160);
  doc.text('', 10, 170);
  doc.text('MEMBER CONTRIBUTIONS', 10, 180);
  
  // Column headers
  const colHeaders = [
    'No.',
    'Pag-IBIG MID Number',
    'Last Name',
    'First Name',
    'Middle Name',
    'Monthly Compensation',
    'Employee Contribution',
    'Employer Contribution',
    'Total Contribution'
  ];
  
  // Employee data
  const employeeData = contributions.map((c, idx) => [
    idx + 1,
    c.pagibigNumber,
    c.lastName,
    c.firstName,
    c.middleName,
    c.basicSalary.toFixed(2),
    c.pagibigEmployee.toFixed(2),
    c.pagibigEmployer.toFixed(2),
    c.pagibigTotal.toFixed(2)
  ]);
  
  // Add table
  autoTable(doc, {
    head: [colHeaders],
    body: employeeData,
    startY: 190,
    margin: { top: 10, bottom: 10 },
    didDrawPage: function (data) {
      // Add total row
      const lastY = data.cursor.y;
      doc.text('TOTALS:', 10, lastY + 10);
      doc.text(summary.pagibigEmployeeTotal.toFixed(2), 100, lastY + 10);
      doc.text(summary.pagibigEmployerTotal.toFixed(2), 120, lastY + 10);
      doc.text(summary.pagibigGrandTotal.toFixed(2), 140, lastY + 10);
    }
  });
  
  // Download
  doc.save(`Pag-IBIG_Form_M1-1_${period.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

export function generatePagibigContributionListPDF(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const doc = new jsPDF();
  
  // Header section
  doc.setFontSize(16);
  doc.text('PAG-IBIG CONTRIBUTION LIST', 10, 10);
  doc.setFontSize(12);
  doc.text(`Employer: ${COMPANY_INFO.name}`, 10, 20);
  doc.text(`Pag-IBIG Number: ${COMPANY_INFO.pagibigNumber}`, 10, 30);
  doc.text(`Period: ${period}`, 10, 40);
  doc.text('', 10, 50);
  doc.text('No.', 10, 60);
  doc.text('Pag-IBIG MID', 20, 60);
  doc.text('Employee Name', 50, 60);
  doc.text('Monthly Compensation', 100, 60);
  doc.text('Employee Contribution', 150, 60);
  doc.text('Employer Contribution', 170, 60);
  doc.text('Total Contribution', 190, 60);
  
  // Employee data
  const employeeData = contributions.map((c, idx) => [
    idx + 1,
    c.pagibigNumber,
    c.employeeName,
    c.basicSalary.toFixed(2),
    c.pagibigEmployee.toFixed(2),
    c.pagibigEmployer.toFixed(2),
    c.pagibigTotal.toFixed(2)
  ]);
  
  // Add table
  autoTable(doc, {
    head: [['No.', 'Pag-IBIG MID', 'Employee Name', 'Monthly Compensation', 'Employee Contribution', 'Employer Contribution', 'Total Contribution']],
    body: employeeData,
    startY: 70,
    margin: { top: 10, bottom: 10 },
    didDrawPage: function (data) {
      // Add total row
      const lastY = data.cursor.y;
      doc.text('TOTALS:', 10, lastY + 10);
      doc.text(summary.pagibigEmployeeTotal.toFixed(2), 150, lastY + 10);
      doc.text(summary.pagibigEmployerTotal.toFixed(2), 170, lastY + 10);
      doc.text(summary.pagibigGrandTotal.toFixed(2), 190, lastY + 10);
    }
  });
  
  // Download
  doc.save(`Pag-IBIG_Contribution_List_${period.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

// ========================================
// BIR REPORTS
// ========================================
export function generateBIR1601C(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const wb = XLSX.utils.book_new();
  
  const data = [
    ['BIR FORM 1601-C'],
    ['MONTHLY REMITTANCE RETURN OF INCOME TAXES WITHHELD ON COMPENSATION'],
    [''],
    ['TAXPAYER INFORMATION'],
    ['Employer Name:', COMPANY_INFO.name],
    ['TIN:', COMPANY_INFO.tin],
    ['Registered Address:', COMPANY_INFO.address],
    [''],
    ['RETURN PERIOD:', period],
    [''],
    ['WITHHOLDING TAX SUMMARY'],
    ['Number of Employees:', summary.employeeCount],
    ['Total Compensation Paid:', `₱${summary.grossCompensationTotal.toFixed(2)}`],
    ['Total Taxes Withheld:', `₱${summary.taxWithheldTotal.toFixed(2)}`],
    [''],
    ['EMPLOYEE DETAILS'],
    ['No.', 'TIN', 'Employee Name', 'Gross Compensation', 'Tax Withheld']
  ];
  
  contributions.forEach((c, idx) => {
    data.push([
      idx + 1,
      c.tin,
      c.employeeName,
      `₱${c.grossCompensation.toFixed(2)}`,
      `₱${c.taxWithheld.toFixed(2)}`
    ]);
  });
  
  data.push([
    '',
    '',
    'TOTALS:',
    `₱${summary.grossCompensationTotal.toFixed(2)}`,
    `₱${summary.taxWithheldTotal.toFixed(2)}`
  ]);
  
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 5 }, { wch: 20 }, { wch: 35 }, { wch: 18 }, { wch: 18 }
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'BIR 1601-C');
  XLSX.writeFile(wb, `BIR_Form_1601-C_${period.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}

export function generateBIRAlphalist(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const wb = XLSX.utils.book_new();
  
  const data = [
    ['BIR ALPHALIST OF EMPLOYEES'],
    ['ANNUAL INFORMATION RETURN OF INCOME TAXES WITHHELD ON COMPENSATION'],
    [''],
    ['EMPLOYER INFORMATION'],
    ['Name:', COMPANY_INFO.name],
    ['TIN:', COMPANY_INFO.tin],
    ['Address:', COMPANY_INFO.address],
    [''],
    ['TAX YEAR:', new Date().getFullYear()],
    [''],
    ['SCHEDULE 1 - GROSS COMPENSATION INCOME AND TAXES WITHHELD'],
    [''],
    [
      'SEQ NO.',
      'TIN',
      'LAST NAME',
      'FIRST NAME',
      'MIDDLE NAME',
      'GROSS COMPENSATION',
      'NON-TAXABLE COMP.',
      'TAXABLE COMP.',
      'BASIC SALARY',
      'SSS',
      'PHILHEALTH',
      'PAG-IBIG',
      'TAX WITHHELD',
      'NET PAY'
    ]
  ];
  
  contributions.forEach((c, idx) => {
    const nonTaxable = 0; // 13th month pay, de minimis benefits (for annual report)
    const taxableComp = c.grossCompensation - nonTaxable;
    const netPay = c.grossCompensation - c.sssEmployee - c.philHealthEmployee - c.pagibigEmployee - c.taxWithheld;
    
    data.push([
      idx + 1,
      c.tin,
      c.lastName,
      c.firstName,
      c.middleName,
      `₱${c.grossCompensation.toFixed(2)}`,
      `₱${nonTaxable.toFixed(2)}`,
      `₱${taxableComp.toFixed(2)}`,
      `₱${c.basicSalary.toFixed(2)}`,
      `₱${c.sssEmployee.toFixed(2)}`,
      `₱${c.philHealthEmployee.toFixed(2)}`,
      `₱${c.pagibigEmployee.toFixed(2)}`,
      `₱${c.taxWithheld.toFixed(2)}`,
      `₱${netPay.toFixed(2)}`
    ]);
  });
  
  data.push([
    '',
    '',
    '',
    '',
    'TOTALS:',
    `₱${summary.grossCompensationTotal.toFixed(2)}`,
    '₱0.00',
    `₱${summary.grossCompensationTotal.toFixed(2)}`,
    '',
    `₱${summary.sssEmployeeTotal.toFixed(2)}`,
    `₱${summary.philHealthEmployeeTotal.toFixed(2)}`,
    `₱${summary.pagibigEmployeeTotal.toFixed(2)}`,
    `₱${summary.taxWithheldTotal.toFixed(2)}`,
    ''
  ]);
  
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 8 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 },
    { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 12 },
    { wch: 12 }, { wch: 12 }, { wch: 15 }, { wch: 18 }
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'Alphalist');
  XLSX.writeFile(wb, `BIR_Alphalist_${period.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}

export function generateBIR1601CPDF(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const doc = new jsPDF();
  
  // Header section
  doc.setFontSize(16);
  doc.text('BIR FORM 1601-C', 10, 10);
  doc.setFontSize(12);
  doc.text('MONTHLY REMITTANCE RETURN OF INCOME TAXES WITHHELD ON COMPENSATION', 10, 20);
  doc.text('', 10, 30);
  doc.text('TAXPAYER INFORMATION', 10, 40);
  doc.text(`Employer Name: ${COMPANY_INFO.name}`, 10, 50);
  doc.text(`TIN: ${COMPANY_INFO.tin}`, 10, 60);
  doc.text(`Registered Address: ${COMPANY_INFO.address}`, 10, 70);
  doc.text('', 10, 80);
  doc.text(`RETURN PERIOD: ${period}`, 10, 90);
  doc.text('', 10, 100);
  doc.text('WITHHOLDING TAX SUMMARY', 10, 110);
  doc.text(`Number of Employees: ${summary.employeeCount}`, 10, 120);
  doc.text(`Total Compensation Paid: ${formatPesoPDF(summary.grossCompensationTotal)}`, 10, 130);
  doc.text(`Total Taxes Withheld: ${formatPesoPDF(summary.taxWithheldTotal)}`, 10, 140);
  doc.text('', 10, 150);
  doc.text('EMPLOYEE DETAILS', 10, 160);
  
  // Column headers
  const colHeaders = [
    'No.',
    'TIN',
    'Employee Name',
    'Gross Compensation',
    'Tax Withheld'
  ];
  
  // Employee data
  const employeeData = contributions.map((c, idx) => [
    idx + 1,
    c.tin,
    c.employeeName,
    c.grossCompensation.toFixed(2),
    c.taxWithheld.toFixed(2)
  ]);
  
  // Add table
  autoTable(doc, {
    head: [colHeaders],
    body: employeeData,
    startY: 170,
    margin: { top: 10, bottom: 10 },
    didDrawPage: function (data) {
      // Add total row
      const lastY = data.cursor.y;
      doc.text('TOTALS:', 10, lastY + 10);
      doc.text(summary.grossCompensationTotal.toFixed(2), 100, lastY + 10);
      doc.text(summary.taxWithheldTotal.toFixed(2), 120, lastY + 10);
    }
  });
  
  // Download
  doc.save(`BIR_Form_1601-C_${period.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

export function generateBIRAlphalistPDF(period: string): void {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  const doc = new jsPDF();
  
  // Header section
  doc.setFontSize(16);
  doc.text('BIR ALPHALIST OF EMPLOYEES', 10, 10);
  doc.setFontSize(12);
  doc.text('ANNUAL INFORMATION RETURN OF INCOME TAXES WITHHELD ON COMPENSATION', 10, 20);
  doc.text('', 10, 30);
  doc.text('EMPLOYER INFORMATION', 10, 40);
  doc.text(`Name: ${COMPANY_INFO.name}`, 10, 50);
  doc.text(`TIN: ${COMPANY_INFO.tin}`, 10, 60);
  doc.text(`Address: ${COMPANY_INFO.address}`, 10, 70);
  doc.text('', 10, 80);
  doc.text(`Tax Year: ${new Date().getFullYear()}`, 10, 90);
  doc.text('', 10, 100);
  doc.text('SCHEDULE 1 - GROSS COMPENSATION INCOME AND TAXES WITHHELD', 10, 110);
  doc.text('', 10, 120);
  
  // Column headers
  const colHeaders = [
    'SEQ NO.',
    'TIN',
    'LAST NAME',
    'FIRST NAME',
    'MIDDLE NAME',
    'GROSS COMPENSATION',
    'NON-TAXABLE COMP.',
    'TAXABLE COMP.',
    'BASIC SALARY',
    'SSS',
    'PHILHEALTH',
    'PAG-IBIG',
    'TAX WITHHELD',
    'NET PAY'
  ];
  
  // Employee data
  const employeeData = contributions.map((c, idx) => {
    const nonTaxable = 0; // 13th month pay, de minimis benefits (for annual report)
    const taxableComp = c.grossCompensation - nonTaxable;
    const netPay = c.grossCompensation - c.sssEmployee - c.philHealthEmployee - c.pagibigEmployee - c.taxWithheld;
    
    return [
      idx + 1,
      c.tin,
      c.lastName,
      c.firstName,
      c.middleName,
      c.grossCompensation.toFixed(2),
      nonTaxable.toFixed(2),
      taxableComp.toFixed(2),
      c.basicSalary.toFixed(2),
      c.sssEmployee.toFixed(2),
      c.philHealthEmployee.toFixed(2),
      c.pagibigEmployee.toFixed(2),
      c.taxWithheld.toFixed(2),
      netPay.toFixed(2)
    ];
  });
  
  // Add table
  autoTable(doc, {
    head: [colHeaders],
    body: employeeData,
    startY: 130,
    margin: { top: 10, bottom: 10 },
    didDrawPage: function (data) {
      // Add total row
      const lastY = data.cursor.y;
      doc.text('TOTALS:', 10, lastY + 10);
      doc.text(summary.grossCompensationTotal.toFixed(2), 100, lastY + 10);
      doc.text('0.00', 120, lastY + 10);
      doc.text(summary.grossCompensationTotal.toFixed(2), 140, lastY + 10);
      doc.text(summary.sssEmployeeTotal.toFixed(2), 160, lastY + 10);
      doc.text(summary.philHealthEmployeeTotal.toFixed(2), 180, lastY + 10);
      doc.text(summary.pagibigEmployeeTotal.toFixed(2), 200, lastY + 10);
      doc.text(summary.taxWithheldTotal.toFixed(2), 220, lastY + 10);
    }
  });
  
  // Download
  doc.save(`BIR_Alphalist_${period.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

// ========================================
// HELPER FUNCTIONS
// ========================================
export function getAvailablePeriods(): string[] {
  const allPayroll = getAllPayroll();
  const periods = [...new Set(allPayroll.map(p => p.period))];
  return periods.sort().reverse();
}

export function formatCurrency(amount: number): string {
  return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// ========================================
// CSV GENERATION FUNCTIONS
// ========================================

// CSV Content Generators (return string for preview)
export function getSSSContributionCSVContent(period: string): string {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  let csv = 'SSS CONTRIBUTION LIST\n';
  csv += `Employer,${COMPANY_INFO.name}\n`;
  csv += `SSS Number,${COMPANY_INFO.sssNumber}\n`;
  csv += `Period,${period}\n\n`;
  csv += 'No.,SSS Number,Employee Name,Monthly Salary Credit,Employee Share,Employer Share,EC,Total\n';
  
  contributions.forEach((c, idx) => {
    csv += `${idx + 1},${c.sssNumber},${c.employeeName},${c.basicSalary.toFixed(2)},${c.sssEmployee.toFixed(2)},${c.sssEmployer.toFixed(2)},${c.sssEC.toFixed(2)},${c.sssTotal.toFixed(2)}\n`;
  });
  
  csv += `,,,TOTALS:,${summary.sssEmployeeTotal.toFixed(2)},${summary.sssEmployerTotal.toFixed(2)},${summary.sssECTotal.toFixed(2)},${summary.sssGrandTotal.toFixed(2)}\n`;
  
  return csv;
}

export function getPhilHealthContributionCSVContent(period: string): string {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  let csv = 'PHILHEALTH CONTRIBUTION LIST\n';
  csv += `Employer,${COMPANY_INFO.name}\n`;
  csv += `PhilHealth Number,${COMPANY_INFO.philHealthNumber}\n`;
  csv += `Period,${period}\n\n`;
  csv += 'No.,PhilHealth Number,Employee Name,Monthly Salary,Employee Premium,Employer Premium,Total\n';
  
  contributions.forEach((c, idx) => {
    csv += `${idx + 1},${c.philHealthNumber},${c.employeeName},${c.basicSalary.toFixed(2)},${c.philHealthEmployee.toFixed(2)},${c.philHealthEmployer.toFixed(2)},${c.philHealthTotal.toFixed(2)}\n`;
  });
  
  csv += `,,,TOTALS:,${summary.philHealthEmployeeTotal.toFixed(2)},${summary.philHealthEmployerTotal.toFixed(2)},${summary.philHealthGrandTotal.toFixed(2)}\n`;
  
  return csv;
}

export function getPagibigContributionCSVContent(period: string): string {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  let csv = 'PAG-IBIG CONTRIBUTION LIST\n';
  csv += `Employer,${COMPANY_INFO.name}\n`;
  csv += `Pag-IBIG Number,${COMPANY_INFO.pagibigNumber}\n`;
  csv += `Period,${period}\n\n`;
  csv += 'No.,Pag-IBIG MID,Employee Name,Monthly Compensation,Employee Contribution,Employer Contribution,Total\n';
  
  contributions.forEach((c, idx) => {
    csv += `${idx + 1},${c.pagibigNumber},${c.employeeName},${c.basicSalary.toFixed(2)},${c.pagibigEmployee.toFixed(2)},${c.pagibigEmployer.toFixed(2)},${c.pagibigTotal.toFixed(2)}\n`;
  });
  
  csv += `,,,TOTALS:,${summary.pagibigEmployeeTotal.toFixed(2)},${summary.pagibigEmployerTotal.toFixed(2)},${summary.pagibigGrandTotal.toFixed(2)}\n`;
  
  return csv;
}

export function generateSSSContributionCSV(period: string): void {
  const csv = getSSSContributionCSVContent(period);
  downloadCSV(csv, `SSS_Contribution_List_${period.replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
}

export function generatePhilHealthContributionCSV(period: string): void {
  const csv = getPhilHealthContributionCSVContent(period);
  downloadCSV(csv, `PhilHealth_Contribution_List_${period.replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
}

export function generatePagibigContributionCSV(period: string): void {
  const csv = getPagibigContributionCSVContent(period);
  downloadCSV(csv, `Pag-IBIG_Contribution_List_${period.replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
}

// ========================================
// TXT GENERATION FUNCTIONS (Pipe-delimited)
// ========================================

// TXT Content Generators (return string for preview)
export function getBIR1601CTXTContent(period: string): string {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  let txt = 'BIR FORM 1601-C - MONTHLY REMITTANCE\n';
  txt += '='.repeat(80) + '\n';
  txt += `Employer: ${COMPANY_INFO.name}\n`;
  txt += `TIN: ${COMPANY_INFO.tin}\n`;
  txt += `Address: ${COMPANY_INFO.address}\n`;
  txt += `Return Period: ${period}\n`;
  txt += '='.repeat(80) + '\n\n';
  
  txt += 'WITHHOLDING TAX SUMMARY\n';
  txt += '-'.repeat(80) + '\n';
  txt += `Number of Employees: ${summary.employeeCount}\n`;
  txt += `Total Compensation Paid: ₱${summary.grossCompensationTotal.toFixed(2)}\n`;
  txt += `Total Taxes Withheld: ₱${summary.taxWithheldTotal.toFixed(2)}\n`;
  txt += '-'.repeat(80) + '\n\n';
  
  txt += 'EMPLOYEE DETAILS (Pipe-delimited format for BIR eFPS)\n';
  txt += '-'.repeat(80) + '\n';
  txt += 'TIN|Last Name|First Name|Middle Name|Gross Compensation|Tax Withheld\n';
  
  contributions.forEach(c => {
    txt += `${c.tin}|${c.lastName}|${c.firstName}|${c.middleName}|${c.grossCompensation.toFixed(2)}|${c.taxWithheld.toFixed(2)}\n`;
  });
  
  txt += '-'.repeat(80) + '\n';
  txt += `TOTALS:|||||${summary.grossCompensationTotal.toFixed(2)}|${summary.taxWithheldTotal.toFixed(2)}\n`;
  
  return txt;
}

export function getBIRAlphalistTXTContent(period: string): string {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  let txt = 'BIR ALPHALIST OF EMPLOYEES\n';
  txt += 'ANNUAL INFORMATION RETURN OF INCOME TAXES WITHHELD ON COMPENSATION\n';
  txt += '='.repeat(100) + '\n\n';
  
  txt += 'EMPLOYER INFORMATION\n';
  txt += '-'.repeat(100) + '\n';
  txt += `Name: ${COMPANY_INFO.name}\n`;
  txt += `TIN: ${COMPANY_INFO.tin}\n`;
  txt += `Address: ${COMPANY_INFO.address}\n`;
  txt += `Tax Year: ${new Date().getFullYear()}\n`;
  txt += '-'.repeat(100) + '\n\n';
  
  txt += 'SCHEDULE 1 - GROSS COMPENSATION INCOME AND TAXES WITHHELD\n';
  txt += '='.repeat(100) + '\n';
  txt += 'SEQ|TIN|Last Name|First Name|Middle Name|Gross Comp|Non-Taxable|Taxable|Basic|SSS|PhilHealth|Pag-IBIG|Tax|Net Pay\n';
  txt += '-'.repeat(100) + '\n';
  
  contributions.forEach((c, idx) => {
    const nonTaxable = 0;
    const taxableComp = c.grossCompensation - nonTaxable;
    const netPay = c.grossCompensation - c.sssEmployee - c.philHealthEmployee - c.pagibigEmployee - c.taxWithheld;
    
    txt += `${idx + 1}|${c.tin}|${c.lastName}|${c.firstName}|${c.middleName}|`;
    txt += `${c.grossCompensation.toFixed(2)}|${nonTaxable.toFixed(2)}|${taxableComp.toFixed(2)}|`;
    txt += `${c.basicSalary.toFixed(2)}|${c.sssEmployee.toFixed(2)}|${c.philHealthEmployee.toFixed(2)}|`;
    txt += `${c.pagibigEmployee.toFixed(2)}|${c.taxWithheld.toFixed(2)}|${netPay.toFixed(2)}\n`;
  });
  
  txt += '-'.repeat(100) + '\n';
  txt += 'TOTALS|||||';
  txt += `${summary.grossCompensationTotal.toFixed(2)}|0.00|${summary.grossCompensationTotal.toFixed(2)}|`;
  txt += `${summary.grossCompensationTotal.toFixed(2)}|${summary.sssEmployeeTotal.toFixed(2)}|`;
  txt += `${summary.philHealthEmployeeTotal.toFixed(2)}|${summary.pagibigEmployeeTotal.toFixed(2)}|`;
  txt += `${summary.taxWithheldTotal.toFixed(2)}|\n`;
  
  return txt;
}

export function generateBIR1601CTXT(period: string): void {
  const txt = getBIR1601CTXTContent(period);
  downloadTXT(txt, `BIR_Form_1601-C_${period.replace(/[^a-zA-Z0-9]/g, '_')}.txt`);
}

export function generateBIRAlphalistTXT(period: string): void {
  const txt = getBIRAlphalistTXTContent(period);
  downloadTXT(txt, `BIR_Alphalist_${period.replace(/[^a-zA-Z0-9]/g, '_')}.txt`);
}

// ========================================
// DOWNLOAD HELPER FUNCTIONS
// ========================================

function downloadCSV(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function downloadTXT(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ========================================
// PDF PREVIEW GENERATION FUNCTIONS
// Returns blob URL for iframe preview
// ========================================

export function generateSSSR3PDFBlob(period: string): string {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  // Initialize jsPDF with UTF-8 support
  const doc = new jsPDF({
    putOnlyUsedFonts: true,
    compress: true
  });
  
  // Try to enable Unicode support
  doc.setLanguage("ph");
  
  doc.setFontSize(16);
  doc.text('SSS FORM R3 - COLLECTION LIST', 105, 15, { align: 'center' });
  
  doc.setFontSize(10);
  doc.text('EMPLOYER INFORMATION', 14, 30);
  doc.text(`Employer Name: ${COMPANY_INFO.name}`, 14, 38);
  doc.text(`SSS Number: ${COMPANY_INFO.sssNumber}`, 14, 44);
  doc.text(`Address: ${COMPANY_INFO.address}`, 14, 50);
  doc.text(`Reporting Period: ${period}`, 14, 56);
  
  doc.text('CONTRIBUTION SUMMARY', 14, 66);
  doc.text(`Total Employees: ${summary.employeeCount}`, 14, 72);
  doc.text(`Employee Share: ${formatPesoPDF(summary.sssEmployeeTotal)}`, 14, 78);
  doc.text(`Employer Share: ${formatPesoPDF(summary.sssEmployerTotal)}`, 14, 84);
  doc.text(`EC: ${formatPesoPDF(summary.sssECTotal)}`, 14, 90);
  doc.text(`TOTAL REMITTANCE: ${formatPesoPDF(summary.sssGrandTotal)}`, 14, 96);
  
  const tableData = contributions.map((c, idx) => [
    idx + 1,
    c.sssNumber,
    `${c.lastName}, ${c.firstName}`,
    formatPesoPDF(c.basicSalary),
    formatPesoPDF(c.sssEmployee),
    formatPesoPDF(c.sssEmployer),
    formatPesoPDF(c.sssEC),
    formatPesoPDF(c.sssTotal)
  ]);
  
  autoTable(doc, {
    head: [['#', 'SSS Number', 'Employee Name', 'MSC', 'Employee', 'Employer', 'EC', 'Total']],
    body: tableData,
    startY: 106,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [41, 128, 185], textColor: 255 }
  });
  
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}

export function generatePhilHealthRF1PDFBlob(period: string): string {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  // Initialize jsPDF with UTF-8 support
  const doc = new jsPDF({
    putOnlyUsedFonts: true,
    compress: true
  });
  
  // Try to enable Unicode support
  doc.setLanguage("ph");
  
  doc.setFontSize(16);
  doc.text('PHILHEALTH FORM RF-1', 105, 15, { align: 'center' });
  doc.setFontSize(12);
  doc.text('REMITTANCE FORM', 105, 22, { align: 'center' });
  
  doc.setFontSize(10);
  doc.text('EMPLOYER INFORMATION', 14, 32);
  doc.text(`Employer Name: ${COMPANY_INFO.name}`, 14, 40);
  doc.text(`PhilHealth Number: ${COMPANY_INFO.philHealthNumber}`, 14, 46);
  doc.text(`Address: ${COMPANY_INFO.address}`, 14, 52);
  doc.text(`Contact Person: ${COMPANY_INFO.contactPerson}`, 14, 58);
  doc.text(`Reporting Period: ${period}`, 14, 64);
  
  doc.text('CONTRIBUTION SUMMARY', 14, 74);
  doc.text(`Total Members: ${summary.employeeCount}`, 14, 80);
  doc.text(`Employee Premium: ${formatPesoPDF(summary.philHealthEmployeeTotal)}`, 14, 86);
  doc.text(`Employer Premium: ${formatPesoPDF(summary.philHealthEmployerTotal)}`, 14, 92);
  doc.text(`TOTAL REMITTANCE: ${formatPesoPDF(summary.philHealthGrandTotal)}`, 14, 98);
  
  const tableData = contributions.map((c, idx) => [
    idx + 1,
    c.philHealthNumber,
    `${c.lastName}, ${c.firstName}`,
    formatPesoPDF(c.basicSalary),
    formatPesoPDF(c.philHealthEmployee),
    formatPesoPDF(c.philHealthEmployer),
    formatPesoPDF(c.philHealthTotal)
  ]);
  
  autoTable(doc, {
    head: [['#', 'PhilHealth #', 'Employee Name', 'Monthly Salary', 'Employee', 'Employer', 'Total']],
    body: tableData,
    startY: 108,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [46, 204, 113], textColor: 255 }
  });
  
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}

export function generatePagibigM11PDFBlob(period: string): string {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  // Initialize jsPDF with UTF-8 support
  const doc = new jsPDF({
    putOnlyUsedFonts: true,
    compress: true
  });
  
  // Try to enable Unicode support
  doc.setLanguage("ph");
  
  doc.setFontSize(16);
  doc.text('PAG-IBIG FORM M1-1', 105, 15, { align: 'center' });
  doc.setFontSize(12);
  doc.text('MEMBER CONTRIBUTION REMITTANCE FORM (MCRF)', 105, 22, { align: 'center' });
  
  doc.setFontSize(10);
  doc.text('EMPLOYER INFORMATION', 14, 32);
  doc.text(`Employer Name: ${COMPANY_INFO.name}`, 14, 40);
  doc.text(`Pag-IBIG Number: ${COMPANY_INFO.pagibigNumber}`, 14, 46);
  doc.text(`Address: ${COMPANY_INFO.address}`, 14, 52);
  doc.text(`Contact Person: ${COMPANY_INFO.contactPerson}`, 14, 58);
  doc.text(`Reporting Period: ${period}`, 14, 64);
  
  doc.text('CONTRIBUTION SUMMARY', 14, 74);
  doc.text(`Total Members: ${summary.employeeCount}`, 14, 80);
  doc.text(`Employee Contribution: ${formatPesoPDF(summary.pagibigEmployeeTotal)}`, 14, 86);
  doc.text(`Employer Counterpart: ${formatPesoPDF(summary.pagibigEmployerTotal)}`, 14, 92);
  doc.text(`TOTAL REMITTANCE: ${formatPesoPDF(summary.pagibigGrandTotal)}`, 14, 98);
  
  const tableData = contributions.map((c, idx) => [
    idx + 1,
    c.pagibigNumber,
    `${c.lastName}, ${c.firstName}`,
    formatPesoPDF(c.basicSalary),
    formatPesoPDF(c.pagibigEmployee),
    formatPesoPDF(c.pagibigEmployer),
    formatPesoPDF(c.pagibigTotal)
  ]);
  
  autoTable(doc, {
    head: [['#', 'Pag-IBIG MID', 'Employee Name', 'Monthly Comp', 'Employee', 'Employer', 'Total']],
    body: tableData,
    startY: 108,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [241, 196, 15], textColor: 255 }
  });
  
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}

export function generateBIR1601CPDFBlob(period: string): string {
  const contributions = calculateEmployeeContributions(period);
  const summary = calculateSummary(contributions, period);
  
  // Initialize jsPDF with UTF-8 support
  const doc = new jsPDF({
    putOnlyUsedFonts: true,
    compress: true
  });
  
  // Try to enable Unicode support
  doc.setLanguage("ph");
  
  doc.setFontSize(16);
  doc.text('BIR FORM 1601-C', 105, 15, { align: 'center' });
  doc.setFontSize(11);
  doc.text('MONTHLY REMITTANCE RETURN OF INCOME TAXES', 105, 22, { align: 'center' });
  doc.text('WITHHELD ON COMPENSATION', 105, 28, { align: 'center' });
  
  doc.setFontSize(10);
  doc.text('TAXPAYER INFORMATION', 14, 38);
  doc.text(`Employer Name: ${COMPANY_INFO.name}`, 14, 46);
  doc.text(`TIN: ${COMPANY_INFO.tin}`, 14, 52);
  doc.text(`Registered Address: ${COMPANY_INFO.address}`, 14, 58);
  doc.text(`Return Period: ${period}`, 14, 64);
  
  doc.text('WITHHOLDING TAX SUMMARY', 14, 74);
  doc.text(`Number of Employees: ${summary.employeeCount}`, 14, 80);
  doc.text(`Total Compensation Paid: ${formatPesoPDF(summary.grossCompensationTotal)}`, 14, 86);
  doc.text(`Total Taxes Withheld: ${formatPesoPDF(summary.taxWithheldTotal)}`, 14, 92);
  
  const tableData = contributions.map((c, idx) => [
    idx + 1,
    c.tin,
    c.employeeName,
    formatPesoPDF(c.grossCompensation),
    formatPesoPDF(c.taxWithheld)
  ]);
  
  autoTable(doc, {
    head: [['#', 'TIN', 'Employee Name', 'Gross Compensation', 'Tax Withheld']],
    body: tableData,
    startY: 102,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [231, 76, 60], textColor: 255 }
  });
  
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}