
export interface UserProfile {
  name: string;
}

export enum StorageKeys {
  USER_PROFILE = 'minha_escala_user_profile',
  SHIFT_CONFIG = 'minha_escala_shift_config',
  EVENTS = 'minha_escala_events',
  USER_LOCATION = 'minha_escala_user_location',
  MUNICIPAL_HOLIDAYS = 'minha_escala_municipal_holidays',
  APP_SETTINGS = 'minha_escala_app_settings',
  FINANCIAL_ENTRIES = 'minha_escala_financial_entries'
}

export type ShiftType = '6x1' | '6x2' | '5x1' | '4x1' | '5x2' | '12x36' | '24x48' | 'Custom';

export type EventType = 'Work' | 'DayOff' | 'Vacation' | 'SickNote' | 'Holiday' | 'Note' | 'License' | 'Unemployment';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface NotificationConfig {
  enabled: boolean;
  minutesBefore: number; // 0 = at time
}

export interface CardStyleConfig {
  shiftBadgeBg: string;
  shiftBadgeText: string;
}

export interface HolidayStyleConfig {
    color: string;
    style: 'text' | 'border'; // text = colored text, border = colored border
}

export interface AppSettings {
  theme: ThemeMode;
  colors: Record<EventType, string>;
  calendarColorsEnabled: Record<EventType, boolean>;
  selectedDateColor: string;
  
  // Specific Holiday Configs
  nationalHoliday: HolidayStyleConfig;
  municipalHoliday: HolidayStyleConfig;

  notification: NotificationConfig;
  cardStyle: CardStyleConfig;
}

// 'hours_increment' for continuous cycle logic (adding hours to start time on return)
export type RotationCriterion = 'always' | 'x_offs' | 'x_months' | 'x_years' | 'date' | 'hours_increment' | 'none';

export interface RotationConfig {
  enabled: boolean;
  criterion: RotationCriterion;
  value?: string; // stores the number (as string) or date (YYYY-MM-DD)
  altStartTime: string; // The "new" time after rotation (ignored if hours_increment)
  altEndTime: string;
}

export interface ShiftConfig {
  id: string;
  name?: string; // Name of the Shift (e.g. "Turno Manhã")
  type: ShiftType;
  startDate: string; // ISO Date String (YYYY-MM-DD)
  endDate?: string; // Optional
  customPattern?: string; // Used if type is Custom (e.g., "TTTF")
  startTime?: string; // Standard start time
  endTime?: string; // Standard end time
  
  // Rotation Logic
  rotation?: RotationConfig; 
  
  createdAt: number;
}

export interface DayNote {
  id: string;
  content: string;
  createdAt: number;
}

export interface DayEvent {
  id: string;
  shiftId?: string; // Links this event to a specific ShiftConfig
  date: string; // Key for lookup: YYYY-MM-DD
  type: EventType;
  title?: string;
  description?: string;
  startTime?: string;
  endTime?: string;
  color: string; // Hex color string
  isSystemGenerated: boolean; // To distinguish between manual events and generated shift events
  notes?: DayNote[]; // Array of notes attached to this specific card
  linkedEventId?: string; // ID of another event involved in a swap/move
}

export interface UserLocation {
  state: string;
  city: string;
  ibgeCode: string;
}

export interface MunicipalHoliday {
  date: string; // YYYY-MM-DD
  name: string;
  type: string;
}

// --- FINANCIAL TYPES ---

export type FinancialType = 'Salary' | 'Advance' | 'Vacation' | '13th' | 'Allowance' | 'PIS' | 'Other';

export interface FinancialEntry {
  id: string;
  type: FinancialType;
  description: string;
  amount: number;
  
  // Temporal Logic
  date: string; // YYYY-MM-DD. For Salary, this is Start Date.
  endDate?: string; // For Salary (if null, indefinite) or Vacation ranges.
  
  isRecurring: boolean; // True for Salary usually
  deductFromSalary: boolean; // For 'Other' types or Advances (implicit)
  
  linkedEventId?: string; // Link to a Shift Card or Vacation Event
}

export interface BackupData {
  version: number;
  timestamp: number;
  userProfile: UserProfile | null;
  shiftConfig: ShiftConfig[] | null; 
  events: Record<string, DayEvent[]>; 
  userLocation: UserLocation | null;
  municipalHolidays: MunicipalHoliday[];
  appSettings: AppSettings;
  financialEntries?: FinancialEntry[]; // Added to backup
}

// Default colors for event types
export const DefaultEventColors: Record<EventType, string> = {
  Work: '#3B82F6', // Blue-500
  DayOff: '#10B981', // Emerald-500
  Vacation: '#F59E0B', // Amber-500
  SickNote: '#EF4444', // Red-500
  Holiday: '#8B5CF6', // Violet-500
  Note: '#64748B', // Slate-500
  License: '#EC4899', // Pink-500
  Unemployment: '#6B7280', // Gray-500
};

export const EventColors = DefaultEventColors;
