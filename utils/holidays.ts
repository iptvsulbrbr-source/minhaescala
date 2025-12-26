import { getMunicipalHolidays } from "../services/storage";

// Helper to calculate Easter Sunday (Meeus/Jones/Butcher's algorithm)
const getEasterSunday = (year: number): Date => {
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
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1; // 0-indexed month
  const day = ((h + l - 7 * m + 114) % 31) + 1;

  return new Date(year, month, day);
};

// Helper to check if two dates are the same day
const isSameDate = (d1: Date, d2: Date): boolean => {
  return d1.getDate() === d2.getDate() && d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear();
};

export const getHolidayType = (date: Date): 'National' | 'Municipal' | null => {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0 = Jan, 11 = Dec
  const day = date.getDate();
  const dateString = date.toISOString().split('T')[0];

  // 1. Fixed National Holidays (Brazil)
  if (
    (month === 0 && day === 1) ||
    (month === 3 && day === 21) ||
    (month === 4 && day === 1) ||
    (month === 8 && day === 7) ||
    (month === 9 && day === 12) ||
    (month === 10 && day === 2) ||
    (month === 10 && day === 15) ||
    (month === 10 && day === 20) ||
    (month === 11 && day === 25)
  ) {
      return 'National';
  }

  // 2. Variable National Holidays (Easter based)
  const easter = getEasterSunday(year);
  
  const carnival = new Date(easter);
  carnival.setDate(easter.getDate() - 47);
  if (isSameDate(date, carnival)) return 'National'; // Optional National
  
  const carnivalMon = new Date(easter);
  carnivalMon.setDate(easter.getDate() - 48);
  if (isSameDate(date, carnivalMon)) return 'National';

  const goodFriday = new Date(easter);
  goodFriday.setDate(easter.getDate() - 2);
  if (isSameDate(date, goodFriday)) return 'National';

  const corpusChristi = new Date(easter);
  corpusChristi.setDate(easter.getDate() + 60);
  if (isSameDate(date, corpusChristi)) return 'National'; // Optional National

  // 3. Municipal/State
  const municipalHolidays = getMunicipalHolidays();
  
  const foundExact = municipalHolidays.find(h => h.date === dateString);
  if (foundExact) return 'Municipal';

  const foundRecurring = municipalHolidays.find(h => {
      const parts = h.date.split('-');
      if (parts.length !== 3) return false;
      const hMonth = parseInt(parts[1], 10) - 1;
      const hDay = parseInt(parts[2], 10);
      return hMonth === month && hDay === day;
  });

  if (foundRecurring) return 'Municipal';

  return null;
};

export const getHolidayName = (date: Date): string | null => {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0 = Jan, 11 = Dec
  const day = date.getDate();
  const dateString = date.toISOString().split('T')[0];

  // 1. Fixed National Holidays (Brazil)
  if (month === 0 && day === 1) return 'Ano Novo';
  if (month === 3 && day === 21) return 'Tiradentes';
  if (month === 4 && day === 1) return 'Dia do Trabalho';
  if (month === 8 && day === 7) return 'Independência do Brasil';
  if (month === 9 && day === 12) return 'Nossa Senhora Aparecida';
  if (month === 10 && day === 2) return 'Finados';
  if (month === 10 && day === 15) return 'Proclamação da República';
  if (month === 10 && day === 20) return 'Dia da Consciência Negra';
  if (month === 11 && day === 25) return 'Natal';

  // 2. Variable Holidays (Calculated based on Easter)
  const easter = getEasterSunday(year);
  
  // Carnival: 47 days before Easter (Tuesday)
  const carnival = new Date(easter);
  carnival.setDate(easter.getDate() - 47);
  if (isSameDate(date, carnival)) return 'Carnaval';
  
  // Carnival Monday (Commonly observed) - 48 days before Easter
  const carnivalMon = new Date(easter);
  carnivalMon.setDate(easter.getDate() - 48);
  if (isSameDate(date, carnivalMon)) return 'Carnaval (Segunda-feira)';

  // Good Friday: 2 days before Easter
  const goodFriday = new Date(easter);
  goodFriday.setDate(easter.getDate() - 2);
  if (isSameDate(date, goodFriday)) return 'Sexta-feira Santa';

  // Corpus Christi: 60 days after Easter
  const corpusChristi = new Date(easter);
  corpusChristi.setDate(easter.getDate() + 60);
  if (isSameDate(date, corpusChristi)) return 'Corpus Christi';

  // 3. Municipal/State (from Storage)
  const municipalHolidays = getMunicipalHolidays();
  
  // Strategy A: Check strict match first (Priority for exact year data)
  const foundExact = municipalHolidays.find(h => h.date === dateString);
  if (foundExact) {
      return foundExact.name;
  }

  // Strategy B: Check recurring match (Ignore year, match Month/Day) - "Like Birthday"
  const foundRecurring = municipalHolidays.find(h => {
      // Date format stored from API is usually YYYY-MM-DD
      const parts = h.date.split('-');
      if (parts.length !== 3) return false;

      const hMonth = parseInt(parts[1], 10) - 1; // Convert to 0-indexed
      const hDay = parseInt(parts[2], 10);

      return hMonth === month && hDay === day;
  });

  if (foundRecurring) {
      return foundRecurring.name;
  }

  return null;
};

export const isHoliday = (date: Date): boolean => {
  return !!getHolidayName(date);
};
