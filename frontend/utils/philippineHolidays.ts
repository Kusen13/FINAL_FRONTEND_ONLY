/**
 * 🇵🇭 PHILIPPINE HOLIDAYS - DYNAMIC SYSTEM FOR ALL YEARS
 * 
 * Automatically calculates holidays for any year including:
 * - Regular Holidays (200% pay if working, 100% if not)
 * - Special Non-Working Holidays (130% pay if working, 0% if not)
 * - Islamic Holidays (130% pay if working for Muslims)
 */

export interface Holiday {
  date: string; // YYYY-MM-DD format
  name: string;
  type: 'regular' | 'special' | 'islamic';
  workingRate: number; // Percentage (e.g., 200 for 200%)
  notWorkingRate: number; // Percentage (e.g., 100 for 100%)
  description?: string;
  isMovable: boolean;
}

/**
 * Calculate Easter Sunday using Computus algorithm
 * This is needed for Maundy Thursday, Good Friday, and Black Saturday
 */
function calculateEaster(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  
  return new Date(year, month - 1, day);
}

/**
 * Calculate last Monday of August (National Heroes Day)
 */
function calculateLastMondayOfAugust(year: number): Date {
  const lastDayOfAugust = new Date(year, 7, 31); // Month is 0-indexed
  const dayOfWeek = lastDayOfAugust.getDay();
  
  // Calculate days to subtract to get to Monday
  const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  
  const lastMonday = new Date(year, 7, 31 - daysToSubtract);
  return lastMonday;
}

/**
 * Format date to YYYY-MM-DD
 */
function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Approximate Islamic holidays (actual dates depend on moon sighting)
 * These are estimates and should be verified annually
 */
function getIslamicHolidays(year: number): Holiday[] {
  // Islamic calendar is ~11 days shorter than Gregorian
  // These are APPROXIMATE - actual dates depend on moon sighting by Islamic authorities
  
  const islamicHolidays: Holiday[] = [];
  
  // Base dates for 2025 (verified)
  const eidFitr2025 = new Date(2025, 2, 31); // March 31, 2025
  const eidAdha2025 = new Date(2025, 5, 7); // June 7, 2025
  
  // Calculate approximate dates for other years (shifts ~11 days earlier each year)
  const yearDiff = year - 2025;
  const dayShift = yearDiff * 11;
  
  // Eid al-Fitr (End of Ramadan)
  const eidFitrDate = new Date(eidFitr2025);
  eidFitrDate.setDate(eidFitrDate.getDate() - dayShift);
  
  // Eid al-Adha (Feast of Sacrifice)
  const eidAdhaDate = new Date(eidAdha2025);
  eidAdhaDate.setDate(eidAdhaDate.getDate() - dayShift);
  
  // Only add if the calculated date is in the correct year
  if (eidFitrDate.getFullYear() === year) {
    islamicHolidays.push({
      date: formatDate(eidFitrDate),
      name: "Eid al-Fitr",
      type: 'islamic',
      workingRate: 130,
      notWorkingRate: 0,
      description: "End of Ramadan (Islamic)",
      isMovable: true,
    });
  }
  
  if (eidAdhaDate.getFullYear() === year) {
    islamicHolidays.push({
      date: formatDate(eidAdhaDate),
      name: "Eid al-Adha",
      type: 'islamic',
      workingRate: 130,
      notWorkingRate: 0,
      description: "Feast of Sacrifice (Islamic)",
      isMovable: true,
    });
  }
  
  return islamicHolidays;
}

/**
 * Get all Philippine holidays for a specific year
 */
export function getPhilippineHolidays(year: number): Holiday[] {
  const holidays: Holiday[] = [];
  
  // ========== FIXED-DATE REGULAR HOLIDAYS ==========
  
  // New Year's Day
  holidays.push({
    date: `${year}-01-01`,
    name: "New Year's Day",
    type: 'regular',
    workingRate: 200,
    notWorkingRate: 100,
    isMovable: false,
  });
  
  // Araw ng Kagitingan (Day of Valor)
  holidays.push({
    date: `${year}-04-09`,
    name: "Araw ng Kagitingan",
    type: 'regular',
    workingRate: 200,
    notWorkingRate: 100,
    description: "Day of Valor (Bataan Day)",
    isMovable: false,
  });
  
  // Labor Day
  holidays.push({
    date: `${year}-05-01`,
    name: "Labor Day",
    type: 'regular',
    workingRate: 200,
    notWorkingRate: 100,
    isMovable: false,
  });
  
  // Independence Day
  holidays.push({
    date: `${year}-06-12`,
    name: "Independence Day",
    type: 'regular',
    workingRate: 200,
    notWorkingRate: 100,
    isMovable: false,
  });
  
  // Bonifacio Day
  holidays.push({
    date: `${year}-11-30`,
    name: "Bonifacio Day",
    type: 'regular',
    workingRate: 200,
    notWorkingRate: 100,
    isMovable: false,
  });
  
  // Christmas Day
  holidays.push({
    date: `${year}-12-25`,
    name: "Christmas Day",
    type: 'regular',
    workingRate: 200,
    notWorkingRate: 100,
    isMovable: false,
  });
  
  // Rizal Day
  holidays.push({
    date: `${year}-12-30`,
    name: "Rizal Day",
    type: 'regular',
    workingRate: 200,
    notWorkingRate: 100,
    isMovable: false,
  });
  
  // ========== MOVABLE REGULAR HOLIDAYS ==========
  
  const easter = calculateEaster(year);
  
  // Maundy Thursday (3 days before Easter)
  const maundyThursday = new Date(easter);
  maundyThursday.setDate(easter.getDate() - 3);
  holidays.push({
    date: formatDate(maundyThursday),
    name: "Maundy Thursday",
    type: 'regular',
    workingRate: 200,
    notWorkingRate: 100,
    description: "Holy Week",
    isMovable: true,
  });
  
  // Good Friday (2 days before Easter)
  const goodFriday = new Date(easter);
  goodFriday.setDate(easter.getDate() - 2);
  holidays.push({
    date: formatDate(goodFriday),
    name: "Good Friday",
    type: 'regular',
    workingRate: 200,
    notWorkingRate: 100,
    description: "Holy Week",
    isMovable: true,
  });
  
  // National Heroes Day (Last Monday of August)
  const heroesDay = calculateLastMondayOfAugust(year);
  holidays.push({
    date: formatDate(heroesDay),
    name: "National Heroes Day",
    type: 'regular',
    workingRate: 200,
    notWorkingRate: 100,
    isMovable: true,
  });
  
  // ========== FIXED-DATE SPECIAL NON-WORKING HOLIDAYS ==========
  
  // EDSA People Power Revolution
  holidays.push({
    date: `${year}-02-25`,
    name: "EDSA People Power Revolution",
    type: 'special',
    workingRate: 130,
    notWorkingRate: 0,
    description: "Special Non-Working - No Work, No Pay",
    isMovable: false,
  });
  
  // Ninoy Aquino Day
  holidays.push({
    date: `${year}-08-21`,
    name: "Ninoy Aquino Day",
    type: 'special',
    workingRate: 130,
    notWorkingRate: 0,
    description: "Special Non-Working - No Work, No Pay",
    isMovable: false,
  });
  
  // All Saints' Day
  holidays.push({
    date: `${year}-11-01`,
    name: "All Saints' Day",
    type: 'special',
    workingRate: 130,
    notWorkingRate: 0,
    description: "Special Non-Working - No Work, No Pay",
    isMovable: false,
  });
  
  // All Souls' Day
  holidays.push({
    date: `${year}-11-02`,
    name: "All Souls' Day",
    type: 'special',
    workingRate: 130,
    notWorkingRate: 0,
    description: "Special Non-Working - No Work, No Pay",
    isMovable: false,
  });
  
  // Feast of Immaculate Conception
  holidays.push({
    date: `${year}-12-08`,
    name: "Feast of Immaculate Conception",
    type: 'special',
    workingRate: 130,
    notWorkingRate: 0,
    description: "Special Non-Working - No Work, No Pay",
    isMovable: false,
  });
  
  // Last Day of the Year (New Year's Eve)
  holidays.push({
    date: `${year}-12-31`,
    name: "Last Day of the Year",
    type: 'special',
    workingRate: 130,
    notWorkingRate: 0,
    description: "New Year's Eve - Special Non-Working - No Work, No Pay",
    isMovable: false,
  });
  
  // ========== MOVABLE SPECIAL NON-WORKING HOLIDAYS ==========
  
  // Black Saturday (1 day before Easter)
  const blackSaturday = new Date(easter);
  blackSaturday.setDate(easter.getDate() - 1);
  holidays.push({
    date: formatDate(blackSaturday),
    name: "Black Saturday",
    type: 'special',
    workingRate: 130,
    notWorkingRate: 0,
    description: "Holy Week - No Work, No Pay",
    isMovable: true,
  });
  
  // ========== ISLAMIC HOLIDAYS (APPROXIMATE) ==========
  
  const islamicHolidays = getIslamicHolidays(year);
  holidays.push(...islamicHolidays);
  
  // Sort by date
  holidays.sort((a, b) => a.date.localeCompare(b.date));
  
  return holidays;
}

/**
 * Check if a date is a holiday
 */
export function isHoliday(dateStr: string): Holiday | null {
  const year = new Date(dateStr).getFullYear();
  const holidays = getPhilippineHolidays(year);
  return holidays.find(h => h.date === dateStr) || null;
}

/**
 * Initialize holidays in localStorage for caching
 */
export function initializeHolidays(): void {
  const currentYear = new Date().getFullYear();
  
  // Pre-generate holidays for current year ± 2 years
  for (let year = currentYear - 2; year <= currentYear + 2; year++) {
    const holidays = getPhilippineHolidays(year);
    localStorage.setItem(`holidays_${year}`, JSON.stringify(holidays));
  }
  
  console.log(`✅ Holidays initialized for ${currentYear - 2} to ${currentYear + 2}`);
}