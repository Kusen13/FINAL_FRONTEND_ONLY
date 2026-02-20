/**
 * Government Report History Storage
 * Tracks submission status and generation history for each reporting period
 */

export interface ReportGenerationHistory {
  reportType: 'sss_r3' | 'sss_contribution' | 'philhealth_rf1' | 'philhealth_contribution' | 
              'pagibig_m11' | 'pagibig_contribution' | 'bir_1601c' | 'bir_alphalist';
  format: 'excel' | 'pdf' | 'csv' | 'txt';
  generatedAt: string; // ISO date string
  generatedBy: string; // User ID or name
  period: string; // e.g., "January 2024"
}

export interface PeriodSubmissionStatus {
  period: string; // e.g., "January 2024"
  year: number;
  month: number;
  status: 'pending' | 'submitted' | 'overdue';
  sssSubmitted: boolean;
  philHealthSubmitted: boolean;
  pagibigSubmitted: boolean;
  birSubmitted: boolean;
  sssSubmittedDate?: string;
  philHealthSubmittedDate?: string;
  pagibigSubmittedDate?: string;
  birSubmittedDate?: string;
  lastGenerated?: string; // Last time any report was generated
  generationHistory: ReportGenerationHistory[];
}

const STORAGE_KEY = 'government_report_history';

// Get all submission status records
export const getAllSubmissionStatuses = (): PeriodSubmissionStatus[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error loading submission statuses:', error);
    return [];
  }
};

// Get submission status for a specific period
export const getSubmissionStatus = (period: string): PeriodSubmissionStatus | null => {
  const statuses = getAllSubmissionStatuses();
  return statuses.find(s => s.period === period) || null;
};

// Initialize status for a new period
export const initializeSubmissionStatus = (period: string): PeriodSubmissionStatus => {
  // Parse period (e.g., "January 2024")
  const [monthName, yearStr] = period.split(' ');
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December'];
  const month = monthNames.indexOf(monthName) + 1;
  const year = parseInt(yearStr);

  return {
    period,
    year,
    month,
    status: 'pending',
    sssSubmitted: false,
    philHealthSubmitted: false,
    pagibigSubmitted: false,
    birSubmitted: false,
    generationHistory: []
  };
};

// Get or create submission status
export const getOrCreateSubmissionStatus = (period: string): PeriodSubmissionStatus => {
  let status = getSubmissionStatus(period);
  if (!status) {
    status = initializeSubmissionStatus(period);
    saveSubmissionStatus(status);
  }
  return status;
};

// Save submission status
export const saveSubmissionStatus = (status: PeriodSubmissionStatus): void => {
  try {
    const statuses = getAllSubmissionStatuses();
    const index = statuses.findIndex(s => s.period === status.period);
    
    if (index >= 0) {
      statuses[index] = status;
    } else {
      statuses.push(status);
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(statuses));
  } catch (error) {
    console.error('Error saving submission status:', error);
  }
};

// Record report generation
export const recordReportGeneration = (
  period: string,
  reportType: ReportGenerationHistory['reportType'],
  format: ReportGenerationHistory['format'],
  generatedBy: string = 'Current User'
): void => {
  const status = getOrCreateSubmissionStatus(period);
  
  const newHistory: ReportGenerationHistory = {
    reportType,
    format,
    generatedAt: new Date().toISOString(),
    generatedBy,
    period
  };
  
  status.generationHistory.push(newHistory);
  status.lastGenerated = newHistory.generatedAt;
  
  saveSubmissionStatus(status);
};

// Mark agency as submitted
export const markAgencyAsSubmitted = (
  period: string,
  agency: 'sss' | 'philhealth' | 'pagibig' | 'bir'
): void => {
  const status = getOrCreateSubmissionStatus(period);
  const now = new Date().toISOString();
  
  switch (agency) {
    case 'sss':
      status.sssSubmitted = true;
      status.sssSubmittedDate = now;
      break;
    case 'philhealth':
      status.philHealthSubmitted = true;
      status.philHealthSubmittedDate = now;
      break;
    case 'pagibig':
      status.pagibigSubmitted = true;
      status.pagibigSubmittedDate = now;
      break;
    case 'bir':
      status.birSubmitted = true;
      status.birSubmittedDate = now;
      break;
  }
  
  // Update overall status
  if (status.sssSubmitted && status.philHealthSubmitted && 
      status.pagibigSubmitted && status.birSubmitted) {
    status.status = 'submitted';
  }
  
  saveSubmissionStatus(status);
};

// Unmark agency as submitted
export const unmarkAgencyAsSubmitted = (
  period: string,
  agency: 'sss' | 'philhealth' | 'pagibig' | 'bir'
): void => {
  const status = getOrCreateSubmissionStatus(period);
  
  switch (agency) {
    case 'sss':
      status.sssSubmitted = false;
      status.sssSubmittedDate = undefined;
      break;
    case 'philhealth':
      status.philHealthSubmitted = false;
      status.philHealthSubmittedDate = undefined;
      break;
    case 'pagibig':
      status.pagibigSubmitted = false;
      status.pagibigSubmittedDate = undefined;
      break;
    case 'bir':
      status.birSubmitted = false;
      status.birSubmittedDate = undefined;
      break;
  }
  
  status.status = 'pending';
  saveSubmissionStatus(status);
};

// Calculate deadline for a period
export const calculateDeadline = (period: string): Date => {
  // Parse period (e.g., "January 2024")
  const [monthName, yearStr] = period.split(' ');
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December'];
  const month = monthNames.indexOf(monthName);
  const year = parseInt(yearStr);
  
  // Deadline is 10th day of the following month
  let deadlineMonth = month + 1;
  let deadlineYear = year;
  
  if (deadlineMonth > 11) {
    deadlineMonth = 0;
    deadlineYear++;
  }
  
  return new Date(deadlineYear, deadlineMonth, 10, 23, 59, 59);
};

// Get days until deadline
export const getDaysUntilDeadline = (period: string): number => {
  const deadline = calculateDeadline(period);
  const now = new Date();
  const diffTime = deadline.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

// Check if period is overdue
export const isPeriodOverdue = (period: string): boolean => {
  return getDaysUntilDeadline(period) < 0;
};

// Get last generated report info for a period
export const getLastGeneratedReport = (period: string): ReportGenerationHistory | null => {
  const status = getSubmissionStatus(period);
  if (!status || status.generationHistory.length === 0) {
    return null;
  }
  
  // Sort by date and return most recent
  const sorted = [...status.generationHistory].sort((a, b) => 
    new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime()
  );
  
  return sorted[0];
};

// Get generation count for a specific report type
export const getReportGenerationCount = (
  period: string,
  reportType: ReportGenerationHistory['reportType']
): number => {
  const status = getSubmissionStatus(period);
  if (!status) return 0;
  
  return status.generationHistory.filter(h => h.reportType === reportType).length;
};

// Format deadline for display
export const formatDeadline = (period: string): string => {
  const deadline = calculateDeadline(period);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                  'July', 'August', 'September', 'October', 'November', 'December'];
  
  return `${months[deadline.getMonth()]} ${deadline.getDate()}, ${deadline.getFullYear()}`;
};

// Get deadline status with color coding
export const getDeadlineStatus = (period: string): {
  daysRemaining: number;
  statusText: string;
  statusColor: string;
  icon: string;
} => {
  const days = getDaysUntilDeadline(period);
  
  if (days < 0) {
    return {
      daysRemaining: days,
      statusText: `${Math.abs(days)} days overdue`,
      statusColor: 'red',
      icon: '🚨'
    };
  } else if (days === 0) {
    return {
      daysRemaining: days,
      statusText: 'Due today!',
      statusColor: 'red',
      icon: '⚠️'
    };
  } else if (days === 1) {
    return {
      daysRemaining: days,
      statusText: 'Due tomorrow',
      statusColor: 'orange',
      icon: '⚠️'
    };
  } else if (days <= 3) {
    return {
      daysRemaining: days,
      statusText: `${days} days remaining`,
      statusColor: 'orange',
      icon: '⏰'
    };
  } else if (days <= 7) {
    return {
      daysRemaining: days,
      statusText: `${days} days remaining`,
      statusColor: 'yellow',
      icon: '📅'
    };
  } else {
    return {
      daysRemaining: days,
      statusText: `${days} days remaining`,
      statusColor: 'green',
      icon: '✅'
    };
  }
};
