import { useState, useEffect } from 'react';
import {
  getSystemDate,
  setTestDate as setTestDateUtil,
  setTestMode as setTestModeUtil,
  isTestModeEnabled,
  formatDateYYYYMMDD,
} from '../utils/systemDateStorage';

/**
 * ✅ Hook to access and control the centralized system date
 * This affects ALL modules: Payroll, Loans, Schedules, Attendance
 */
export function useSystemDate() {
  const [systemDate, setSystemDate] = useState<Date>(getSystemDate());
  const [isTestMode, setIsTestMode] = useState<boolean>(isTestModeEnabled());

  // Listen for storage changes (when other components update the date)
  useEffect(() => {
    const handleStorageChange = () => {
      const newDate = getSystemDate();
      const newTestMode = isTestModeEnabled();
      
      // ✅ ONLY UPDATE STATE IF VALUE ACTUALLY CHANGED (prevents infinite loops)
      setSystemDate(prev => {
        const prevDateStr = formatDateYYYYMMDD(prev);
        const newDateStr = formatDateYYYYMMDD(newDate);
        return prevDateStr !== newDateStr ? newDate : prev;
      });
      
      setIsTestMode(prev => prev !== newTestMode ? newTestMode : prev);
    };

    // Refresh every 100ms to keep in sync
    const interval = setInterval(handleStorageChange, 100);

    return () => clearInterval(interval);
  }, []);

  const setTestMode = (enabled: boolean) => {
    setTestModeUtil(enabled);
    const newTestMode = isTestModeEnabled();
    const newDate = getSystemDate();
    setIsTestMode(newTestMode);
    setSystemDate(newDate);
  };

  const setTestDate = (date: string) => {
    setTestDateUtil(date);
    const newDate = getSystemDate();
    setSystemDate(newDate);
  };

  const getSystemDateString = (): string => {
    return formatDateYYYYMMDD(systemDate);
  };

  const resetToRealTime = () => {
    setTestMode(false);
  };

  return {
    systemDate,
    isTestMode,
    setTestMode,
    setTestDate,
    getSystemDateString,
    resetToRealTime,
  };
}