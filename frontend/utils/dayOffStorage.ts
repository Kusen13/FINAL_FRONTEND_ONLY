// ✅ DAY OFF CONFIGURATION STORAGE
// Manages employee day off settings per day of the week

export interface DayOffConfig {
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  employeeIds: string[]; // Array of employee IDs who have day off on this day
}

const STORAGE_KEY = 'dayOffConfigurations';

// Get all day off configurations
export function getAllDayOffConfigs(): DayOffConfig[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : getDefaultDayOffConfigs();
  } catch (error) {
    console.error('Error loading day off configs:', error);
    return getDefaultDayOffConfigs();
  }
}

// Get default configuration (Sunday off for all employees)
function getDefaultDayOffConfigs(): DayOffConfig[] {
  return [
    { day: 'Monday', employeeIds: [] },
    { day: 'Tuesday', employeeIds: [] },
    { day: 'Wednesday', employeeIds: [] },
    { day: 'Thursday', employeeIds: [] },
    { day: 'Friday', employeeIds: [] },
    { day: 'Saturday', employeeIds: [] },
    { day: 'Sunday', employeeIds: [] }, // Default: all employees off on Sunday
  ];
}

// Save all day off configurations
export function saveDayOffConfigs(configs: DayOffConfig[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
  } catch (error) {
    console.error('Error saving day off configs:', error);
  }
}

// Get employees who have day off on a specific day
export function getEmployeesOffOnDay(day: string): string[] {
  const configs = getAllDayOffConfigs();
  const config = configs.find(c => c.day === day);
  return config ? config.employeeIds : [];
}

// Set employees who have day off on a specific day
export function setEmployeesOffOnDay(day: string, employeeIds: string[]): void {
  const configs = getAllDayOffConfigs();
  const configIndex = configs.findIndex(c => c.day === day);
  
  if (configIndex >= 0) {
    configs[configIndex].employeeIds = employeeIds;
  } else {
    configs.push({
      day: day as DayOffConfig['day'],
      employeeIds,
    });
  }
  
  saveDayOffConfigs(configs);
}

// Check if an employee has day off on a specific day
export function isEmployeeOffOnDay(employeeId: string, day: string): boolean {
  const employeesOff = getEmployeesOffOnDay(day);
  return employeesOff.includes(employeeId);
}

// Get all day offs for a specific employee
export function getEmployeeDayOffs(employeeId: string): string[] {
  const configs = getAllDayOffConfigs();
  const dayOffs: string[] = [];
  
  configs.forEach(config => {
    if (config.employeeIds.includes(employeeId)) {
      dayOffs.push(config.day);
    }
  });
  
  return dayOffs;
}

// Convert day of week number (0-6) to day name
export function getDayNameFromNumber(dayNumber: number): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[dayNumber];
}

// ✅ Initialize default Sunday off for all employees (call this once on first setup)
export function initializeDefaultSundayOff(allEmployeeIds: string[]): void {
  const configs = getAllDayOffConfigs();
  
  // Check if Sunday config is empty (first time setup)
  const sundayConfig = configs.find(c => c.day === 'Sunday');
  
  // Only initialize if Sunday has no employees configured yet
  if (sundayConfig && sundayConfig.employeeIds.length === 0) {
    setEmployeesOffOnDay('Sunday', allEmployeeIds);
  }
}