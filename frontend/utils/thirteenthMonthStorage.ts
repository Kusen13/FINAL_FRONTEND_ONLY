/**
 * 💰 13TH MONTH PAY STORAGE
 * 
 * Storage layer for 13th month pay records using localStorage.
 * Handles CRUD operations for annual 13th month pay computation.
 * 
 * Based on Presidential Decree 851 (Philippine Labor Law):
 * - All rank-and-file employees eligible
 * - Computation: Total Basic Salary earned in a year ÷ 12
 * - Pro-rated for employees who worked less than 12 months
 * - Includes mid-year hires and resigned employees
 */

const STORAGE_KEY = 'thirteenth_month_records';

// ==================== INTERFACE ====================

export interface ThirteenthMonthRecord {
  id: string;                           // e.g., "13TH1738123456789"
  employeeId: string;
  employeeName: string;
  department: string;
  position: string;
  year: number;                         // 2026
  hireDate: string;                     // "2024-03-15"
  separationDate?: string;              // "2026-10-15" (if resigned)
  
  // COMPUTATION DATA
  totalBasicSalary: number;             // Sum of basicPay from payroll_records
  monthsWorked: number;                 // 12.00 or 7.50 (pro-rated)
  thirteenthMonthAmount: number;        // totalBasicSalary / 12
  
  // ✅ DETAILED COMPUTATION INFO (for transparency)
  periodStart: string;                  // ISO date - First day worked in year
  periodEnd: string;                    // ISO date - Last day worked in year
  daysWorked: number;                   // Actual days worked in year
  totalDaysInYear: number;              // 365 or 366 (leap year)
  
  // PRO-RATING INFO
  isProrated: boolean;                  // true if not full year
  prorateReason?: string;               // "Mid-year hire" | "Resigned" | "Both"
  
  // BREAKDOWN (for transparency)
  payrollPeriodsIncluded: string[];     // ["January 1-15, 2026", "January 16-31, 2026", ...]
  basicPayBreakdown: {                  // Array of each period's contribution
    period: string;
    basicPay: number;
  }[];
  
  // WORKFLOW STATUS
  status: 'pending' | 'computed' | 'locked' | 'released';
  
  // AUDIT TRAIL
  computedBy: string;                   // User ID
  computedByName: string;               // User name
  computedAt: string;                   // ISO timestamp
  lockedBy?: string;
  lockedByName?: string;
  lockedAt?: string;
  releasedBy?: string;
  releasedByName?: string;
  releasedAt?: string;
  
  // OPTIONAL
  notes?: string;                       // Manual notes by Accounting
}

// ==================== HELPER FUNCTIONS ====================

function generateId(): string {
  return `13TH${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

// ==================== CRUD OPERATIONS ====================

/**
 * Get all 13th month records from localStorage
 */
export function getAll13thMonthRecords(): ThirteenthMonthRecord[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error loading 13th month records:', error);
    return [];
  }
}

/**
 * Get 13th month records by year
 */
export function get13thMonthRecordsByYear(year: number): ThirteenthMonthRecord[] {
  const allRecords = getAll13thMonthRecords();
  return allRecords.filter(r => r.year === year);
}

/**
 * Get 13th month records by employee
 */
export function get13thMonthRecordsByEmployee(employeeId: string): ThirteenthMonthRecord[] {
  const allRecords = getAll13thMonthRecords();
  return allRecords.filter(r => r.employeeId === employeeId);
}

/**
 * Get specific 13th month record by employee and year
 */
export function get13thMonthRecordByEmployeeAndYear(
  employeeId: string, 
  year: number
): ThirteenthMonthRecord | null {
  const allRecords = getAll13thMonthRecords();
  return allRecords.find(r => r.employeeId === employeeId && r.year === year) || null;
}

/**
 * Get 13th month record by ID
 */
export function get13thMonthRecordById(id: string): ThirteenthMonthRecord | null {
  const allRecords = getAll13thMonthRecords();
  return allRecords.find(r => r.id === id) || null;
}

/**
 * Add new 13th month record
 */
export function add13thMonthRecord(
  record: Omit<ThirteenthMonthRecord, 'id'>
): ThirteenthMonthRecord {
  const allRecords = getAll13thMonthRecords();
  
  const newRecord: ThirteenthMonthRecord = {
    ...record,
    id: generateId()
  };
  
  allRecords.push(newRecord);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(allRecords));
  
  console.log('✅ 13th month record added:', newRecord.id);
  return newRecord;
}

/**
 * Update existing 13th month record
 */
export function update13thMonthRecord(
  id: string, 
  updates: Partial<ThirteenthMonthRecord>
): boolean {
  const allRecords = getAll13thMonthRecords();
  const index = allRecords.findIndex(r => r.id === id);
  
  if (index === -1) {
    console.error('❌ 13th month record not found:', id);
    return false;
  }
  
  allRecords[index] = { ...allRecords[index], ...updates };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(allRecords));
  
  console.log('✅ 13th month record updated:', id);
  return true;
}

/**
 * Delete 13th month record
 */
export function delete13thMonthRecord(id: string): boolean {
  const allRecords = getAll13thMonthRecords();
  const filtered = allRecords.filter(r => r.id !== id);
  
  if (filtered.length === allRecords.length) {
    console.error('❌ 13th month record not found:', id);
    return false;
  }
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  console.log('✅ 13th month record deleted:', id);
  return true;
}

// ==================== STATUS MANAGEMENT ====================

/**
 * Get records by status
 */
export function get13thMonthRecordsByStatus(
  status: 'pending' | 'computed' | 'locked' | 'released'
): ThirteenthMonthRecord[] {
  const allRecords = getAll13thMonthRecords();
  return allRecords.filter(r => r.status === status);
}

/**
 * Get current status for a specific year
 */
export function get13thMonthStatusForYear(year: number): string {
  const records = get13thMonthRecordsByYear(year);
  
  if (records.length === 0) return 'draft';
  
  // All records should have the same status
  const statuses = records.map(r => r.status);
  const uniqueStatuses = [...new Set(statuses)];
  
  if (uniqueStatuses.length === 1) {
    return uniqueStatuses[0];
  }
  
  // If mixed statuses, return the most advanced one
  if (statuses.includes('released')) return 'released';
  if (statuses.includes('locked')) return 'locked';
  if (statuses.includes('computed')) return 'computed';
  return 'pending';
}

/**
 * Update status for all records of a specific year
 */
export function update13thMonthStatusForYear(
  year: number, 
  status: 'pending' | 'computed' | 'locked' | 'released'
): void {
  const allRecords = getAll13thMonthRecords();
  
  const updated = allRecords.map(record => {
    if (record.year === year) {
      return { ...record, status };
    }
    return record;
  });
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  console.log(`✅ Updated status for year ${year} to: ${status}`);
}

// ==================== BATCH OPERATIONS ====================

/**
 * Delete all 13th month records for a specific year
 * Used when recomputing payroll
 */
export function deleteAll13thMonthRecordsByYear(year: number): void {
  const allRecords = getAll13thMonthRecords();
  const filtered = allRecords.filter(r => r.year !== year);
  
  const deletedCount = allRecords.length - filtered.length;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  
  console.log(`✅ Deleted ${deletedCount} 13th month records for year ${year}`);
}

/**
 * Check if 13th month has been computed for a year
 */
export function has13thMonthBeenComputed(year: number): boolean {
  const records = get13thMonthRecordsByYear(year);
  return records.length > 0 && records[0].status !== 'pending';
}

/**
 * Get summary statistics for a year
 */
export function get13thMonthSummary(year: number): {
  totalEmployees: number;
  totalPayout: number;
  fullYearEmployees: number;
  proratedEmployees: number;
  averagePayout: number;
  status: string;
} {
  const records = get13thMonthRecordsByYear(year);
  
  const totalEmployees = records.length;
  const totalPayout = records.reduce((sum, r) => sum + r.thirteenthMonthAmount, 0);
  const fullYearEmployees = records.filter(r => !r.isProrated).length;
  const proratedEmployees = records.filter(r => r.isProrated).length;
  const averagePayout = totalEmployees > 0 ? totalPayout / totalEmployees : 0;
  const status = get13thMonthStatusForYear(year);
  
  return {
    totalEmployees,
    totalPayout,
    fullYearEmployees,
    proratedEmployees,
    averagePayout,
    status
  };
}

// ==================== EXPORT ====================

export default {
  getAll13thMonthRecords,
  get13thMonthRecordsByYear,
  get13thMonthRecordsByEmployee,
  get13thMonthRecordByEmployeeAndYear,
  get13thMonthRecordById,
  add13thMonthRecord,
  update13thMonthRecord,
  delete13thMonthRecord,
  get13thMonthRecordsByStatus,
  get13thMonthStatusForYear,
  update13thMonthStatusForYear,
  deleteAll13thMonthRecordsByYear,
  has13thMonthBeenComputed,
  get13thMonthSummary
};
