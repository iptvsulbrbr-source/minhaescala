import { StorageKeys, UserProfile, ShiftConfig, DayEvent, UserLocation, MunicipalHoliday, AppSettings, DefaultEventColors, EventType, BackupData, DayNote, FinancialEntry } from '../types';

// Event Dispatcher Helper for App.tsx to listen
export const triggerSettingsChange = () => {
  window.dispatchEvent(new Event('storage-settings-changed'));
};

// --- User Profile ---

export const getUserProfile = (): UserProfile | null => {
  try {
    const data = localStorage.getItem(StorageKeys.USER_PROFILE);
    if (!data) return null;
    return JSON.parse(data) as UserProfile;
  } catch (error) {
    console.error('Error reading user profile:', error);
    return null;
  }
};

export const saveUserProfile = (profile: UserProfile): void => {
  try {
    localStorage.setItem(StorageKeys.USER_PROFILE, JSON.stringify(profile));
  } catch (error) {
    console.error('Error saving user profile:', error);
  }
};

export const clearUserProfile = (): void => {
  localStorage.removeItem(StorageKeys.USER_PROFILE);
};

// --- App Settings (Colors & Theme & Notifications) ---

const DEFAULT_APP_SETTINGS: AppSettings = {
    theme: 'dark',
    colors: { ...DefaultEventColors },
    calendarColorsEnabled: {
        Work: false,
        DayOff: false,
        Vacation: false,
        SickNote: false,
        Holiday: false,
        Note: false,
        License: false,
        Unemployment: false,
    },
    selectedDateColor: '#2563EB', // Default Blue-600
    nationalHoliday: { color: '#8B5CF6', style: 'text' }, // Default Violet, Text Style
    municipalHoliday: { color: '#06B6D4', style: 'text' }, // Default Cyan, Text Style
    notification: { enabled: false, minutesBefore: 30 },
    cardStyle: { shiftBadgeBg: '#10B981', shiftBadgeText: '#FFFFFF' }
};

export const getAppSettings = (): AppSettings => {
  try {
    const data = localStorage.getItem(StorageKeys.APP_SETTINGS);

    if (!data) {
      return DEFAULT_APP_SETTINGS;
    }
    
    const settings = JSON.parse(data) as AppSettings;
    
    // Merge logic to ensure new keys exist if user has old settings
    return {
      theme: settings.theme || DEFAULT_APP_SETTINGS.theme,
      colors: { ...DEFAULT_APP_SETTINGS.colors, ...settings.colors },
      calendarColorsEnabled: { ...DEFAULT_APP_SETTINGS.calendarColorsEnabled, ...settings.calendarColorsEnabled },
      selectedDateColor: settings.selectedDateColor || DEFAULT_APP_SETTINGS.selectedDateColor,
      nationalHoliday: settings.nationalHoliday || DEFAULT_APP_SETTINGS.nationalHoliday,
      municipalHoliday: settings.municipalHoliday || DEFAULT_APP_SETTINGS.municipalHoliday,
      notification: { ...DEFAULT_APP_SETTINGS.notification, ...settings.notification },
      cardStyle: { ...DEFAULT_APP_SETTINGS.cardStyle, ...settings.cardStyle }
    };
  } catch (error) {
    return DEFAULT_APP_SETTINGS;
  }
};

export const saveAppSettings = (settings: AppSettings): void => {
  try {
    localStorage.setItem(StorageKeys.APP_SETTINGS, JSON.stringify(settings));
    triggerSettingsChange();
  } catch (error) {
    console.error('Error saving settings:', error);
  }
};

export const resetAppSettingsToDefault = (): void => {
    saveAppSettings(DEFAULT_APP_SETTINGS);
};

export const getSavedEventColors = (): Record<EventType, string> => {
  return getAppSettings().colors;
};

// --- User Location ---

export const getUserLocation = (): UserLocation | null => {
  try {
    const data = localStorage.getItem(StorageKeys.USER_LOCATION);
    if (!data) return null;
    return JSON.parse(data) as UserLocation;
  } catch (error) {
    console.error('Error reading user location:', error);
    return null;
  }
};

export const saveUserLocation = (location: UserLocation): void => {
  try {
    localStorage.setItem(StorageKeys.USER_LOCATION, JSON.stringify(location));
  } catch (error) {
    console.error('Error saving user location:', error);
  }
};

// --- Municipal Holidays ---

export const getMunicipalHolidays = (): MunicipalHoliday[] => {
  try {
    const data = localStorage.getItem(StorageKeys.MUNICIPAL_HOLIDAYS);
    if (!data) return [];
    return JSON.parse(data) as MunicipalHoliday[];
  } catch (error) {
    console.error('Error reading municipal holidays:', error);
    return [];
  }
};

export const saveMunicipalHolidays = (holidays: MunicipalHoliday[]): void => {
  try {
    localStorage.setItem(StorageKeys.MUNICIPAL_HOLIDAYS, JSON.stringify(holidays));
  } catch (error) {
    console.error('Error saving municipal holidays:', error);
  }
};

// --- Financial Entries ---

export const getFinancialEntries = (): FinancialEntry[] => {
  try {
    const data = localStorage.getItem(StorageKeys.FINANCIAL_ENTRIES);
    if (!data) return [];
    return JSON.parse(data) as FinancialEntry[];
  } catch (error) {
    console.error('Error reading financial entries:', error);
    return [];
  }
};

export const saveFinancialEntry = (entry: FinancialEntry): void => {
  try {
    const entries = getFinancialEntries();
    const index = entries.findIndex(e => e.id === entry.id);
    
    if (index >= 0) {
      entries[index] = entry;
    } else {
      entries.push(entry);
    }
    
    localStorage.setItem(StorageKeys.FINANCIAL_ENTRIES, JSON.stringify(entries));
  } catch (error) {
    console.error('Error saving financial entry:', error);
  }
};

export const deleteFinancialEntry = (id: string): void => {
  try {
    const entries = getFinancialEntries();
    const newEntries = entries.filter(e => e.id !== id);
    localStorage.setItem(StorageKeys.FINANCIAL_ENTRIES, JSON.stringify(newEntries));
  } catch (error) {
    console.error('Error deleting financial entry:', error);
  }
};

// --- Shift Configuration (Multiple Support) ---

export const getShiftConfigs = (): ShiftConfig[] => {
  try {
    const data = localStorage.getItem(StorageKeys.SHIFT_CONFIG);
    if (!data) return [];
    
    const parsed = JSON.parse(data);
    if (Array.isArray(parsed)) {
        return parsed;
    } else if (parsed && typeof parsed === 'object') {
        // Migration: Convert single object to array
        return [parsed];
    }
    return [];
  } catch (error) {
    console.error('Error reading shift configs:', error);
    return [];
  }
};

// Alias for backward compatibility (returns first or null)
export const getShiftConfig = (): ShiftConfig | null => {
    const configs = getShiftConfigs();
    return configs.length > 0 ? configs[0] : null;
}

export const saveShiftConfig = (config: ShiftConfig): void => {
  try {
    const configs = getShiftConfigs();
    const index = configs.findIndex(c => c.id === config.id);
    
    if (index >= 0) {
        configs[index] = config; // Update
    } else {
        configs.push(config); // Create
    }
    
    localStorage.setItem(StorageKeys.SHIFT_CONFIG, JSON.stringify(configs));
  } catch (error) {
    console.error('Error saving shift config:', error);
  }
};

export const deleteShiftConfigById = (id: string): void => {
    const configs = getShiftConfigs();
    const newConfigs = configs.filter(c => c.id !== id);
    localStorage.setItem(StorageKeys.SHIFT_CONFIG, JSON.stringify(newConfigs));
};

// --- Day Events (Multiple Events per Day Support) ---

// MIGRATION HELPER: Ensures we always work with Record<string, DayEvent[]>
const getEventsMap = (): Record<string, DayEvent[]> => {
  try {
    const data = localStorage.getItem(StorageKeys.EVENTS);
    if (!data) return {};
    
    const parsed = JSON.parse(data);
    
    // Check if migration is needed (if values are objects instead of arrays)
    const keys = Object.keys(parsed);
    if (keys.length > 0) {
        const firstValue = parsed[keys[0]];
        if (firstValue && !Array.isArray(firstValue)) {
            // Migrating old format: { "date": obj } -> { "date": [obj] }
            const migrated: Record<string, DayEvent[]> = {};
            keys.forEach(key => {
                migrated[key] = [parsed[key]];
            });
            return migrated;
        }
    }
    
    return parsed as Record<string, DayEvent[]>;
  } catch (error) {
    console.error('Error reading events:', error);
    return {};
  }
};

export const getEventsForDate = (dateIsoString: string): DayEvent[] => {
  const eventsMap = getEventsMap();
  return eventsMap[dateIsoString] || [];
};

// Deprecated alias for singular use cases, returns first event found
export const getEventForDate = (dateIsoString: string): DayEvent | undefined => {
  const events = getEventsForDate(dateIsoString);
  return events.length > 0 ? events[0] : undefined;
};

// Helper to look ahead and find the next work event
export const getNextWorkEvent = (currentDateStr: string, shiftId?: string): DayEvent | null => {
  const eventsMap = getEventsMap();
  let current = new Date(currentDateStr + 'T12:00:00');

  // Look ahead up to 45 days
  for(let i = 1; i <= 45; i++) {
    current.setDate(current.getDate() + 1);
    const dateString = current.toISOString().split('T')[0];
    const events = eventsMap[dateString];

    if (events) {
      // Find a work event.
      // Criteria:
      // 1. Must be type 'Work'
      // 2. AND (If searching for a specific shift, it matches that shift ID OR it is a manual event without ID)
      //    (If no specific shift searched, accept any work event)
      // This ensures manual swaps (which have no shiftId) are detected as the next work day.
      const workEvent = events.find(e => 
        e.type === 'Work' && 
        (!shiftId || e.shiftId === shiftId || !e.shiftId)
      );
      if (workEvent) return workEvent;
    }
  }
  return null;
};

export const saveDayEvent = (event: DayEvent): void => {
  try {
    const eventsMap = getEventsMap();
    const dayEvents = eventsMap[event.date] || [];
    
    // Check if updating existing event by ID
    const index = dayEvents.findIndex(e => e.id === event.id);
    
    if (index >= 0) {
        dayEvents[index] = event;
    } else {
        dayEvents.push(event);
    }
    
    eventsMap[event.date] = dayEvents;
    localStorage.setItem(StorageKeys.EVENTS, JSON.stringify(eventsMap));
  } catch (error) {
    console.error('Error saving day event:', error);
  }
};

// --- Note Management ---

export const addNoteToEvent = (eventDate: string, eventId: string, noteContent: string): void => {
    try {
        const eventsMap = getEventsMap();
        const dayEvents = eventsMap[eventDate];
        if (!dayEvents) return;

        const event = dayEvents.find(e => e.id === eventId);
        if (!event) return;

        if (!event.notes) event.notes = [];
        
        event.notes.push({
            id: crypto.randomUUID(),
            content: noteContent,
            createdAt: Date.now()
        });

        localStorage.setItem(StorageKeys.EVENTS, JSON.stringify(eventsMap));
    } catch (error) {
        console.error('Error adding note:', error);
    }
};

export const removeNoteFromEvent = (eventDate: string, eventId: string, noteId: string): void => {
    try {
        const eventsMap = getEventsMap();
        const dayEvents = eventsMap[eventDate];
        if (!dayEvents) return;

        const event = dayEvents.find(e => e.id === eventId);
        if (!event || !event.notes) return;

        event.notes = event.notes.filter(n => n.id !== noteId);

        localStorage.setItem(StorageKeys.EVENTS, JSON.stringify(eventsMap));
    } catch (error) {
        console.error('Error removing note:', error);
    }
};

// -----------------------

export const saveMultipleDayEvents = (newEvents: DayEvent[]): void => {
  try {
    const eventsMap = getEventsMap();
    
    // Group new events by date for efficiency
    const newEventsByDate: Record<string, DayEvent[]> = {};
    newEvents.forEach(e => {
        if (!newEventsByDate[e.date]) newEventsByDate[e.date] = [];
        newEventsByDate[e.date].push(e);
    });

    Object.keys(newEventsByDate).forEach(date => {
        const currentEvents = eventsMap[date] || [];
        const incoming = newEventsByDate[date];
        
        // Strategy: Filter out events that belong to the same shiftId as incoming, then append incoming
        let filtered = currentEvents;
        
        // If the incoming batch belongs to a specific shift, remove old events of that shift
        const shiftId = incoming[0]?.shiftId;
        if (shiftId) {
             filtered = currentEvents.filter(e => e.shiftId !== shiftId);
        } else {
             // If manual events (Sick/Vacation), usually we just append.
             // But to be safe against duplicates by ID:
             const incomingIds = new Set(incoming.map(i => i.id));
             filtered = currentEvents.filter(e => !incomingIds.has(e.id));
        }

        eventsMap[date] = [...filtered, ...incoming];
    });

    localStorage.setItem(StorageKeys.EVENTS, JSON.stringify(eventsMap));
  } catch (error) {
    console.error('Error bulk saving events:', error);
  }
};

export const deleteDayEvent = (dateIsoString: string, eventId?: string): void => {
  try {
    const eventsMap = getEventsMap();
    const dayEvents = eventsMap[dateIsoString];
    
    if (dayEvents) {
      if (eventId) {
          // Delete specific event
          eventsMap[dateIsoString] = dayEvents.filter(e => e.id !== eventId);
      } else {
          // Fallback: Delete all? Or just first? Let's assume clear day if ID not provided
          delete eventsMap[dateIsoString];
      }
      
      // Cleanup empty keys
      if (eventsMap[dateIsoString] && eventsMap[dateIsoString].length === 0) {
          delete eventsMap[dateIsoString];
      }

      localStorage.setItem(StorageKeys.EVENTS, JSON.stringify(eventsMap));
    }
  } catch (error) {
    console.error('Error deleting day event:', error);
  }
};

export const getAllEvents = (): DayEvent[] => {
  const eventsMap = getEventsMap();
  let all: DayEvent[] = [];
  Object.values(eventsMap).forEach(arr => {
      all = [...all, ...arr];
  });
  return all;
};

// Updates all existing events of a certain type to a new color
export const updateAllEventColors = (type: EventType, newColor: string): void => {
  try {
    const eventsMap = getEventsMap();
    let hasChanges = false;
    
    Object.keys(eventsMap).forEach(date => {
      const events = eventsMap[date];
      events.forEach(event => {
          if (event.type === type) {
            event.color = newColor;
            hasChanges = true;
          }
      });
    });

    if (hasChanges) {
      localStorage.setItem(StorageKeys.EVENTS, JSON.stringify(eventsMap));
    }
  } catch (error) {
    console.error('Error updating event colors:', error);
  }
};

// --- Backup & Restore & Wipe ---

export const createBackupData = (): BackupData => {
  return {
    version: 3, // Bumped version for Financial Module
    timestamp: Date.now(),
    userProfile: getUserProfile(),
    shiftConfig: getShiftConfigs(),
    events: getEventsMap(),
    userLocation: getUserLocation(),
    municipalHolidays: getMunicipalHolidays(),
    appSettings: getAppSettings(),
    financialEntries: getFinancialEntries()
  };
};

export const restoreBackupData = (data: any): boolean => {
  try {
    if (!data || typeof data !== 'object') return false;
    
    localStorage.clear();

    if (data.userProfile) saveUserProfile(data.userProfile);
    
    // Handle shift config (array or single)
    if (data.shiftConfig) {
        if(Array.isArray(data.shiftConfig)) {
            localStorage.setItem(StorageKeys.SHIFT_CONFIG, JSON.stringify(data.shiftConfig));
        } else {
            saveShiftConfig(data.shiftConfig);
        }
    }

    if (data.events) localStorage.setItem(StorageKeys.EVENTS, JSON.stringify(data.events));
    if (data.userLocation) saveUserLocation(data.userLocation);
    if (data.municipalHolidays) saveMunicipalHolidays(data.municipalHolidays);
    if (data.appSettings) saveAppSettings(data.appSettings);
    if (data.financialEntries) localStorage.setItem(StorageKeys.FINANCIAL_ENTRIES, JSON.stringify(data.financialEntries));
    
    triggerSettingsChange();

    return true;
  } catch (error) {
    console.error('Error restoring backup:', error);
    return false;
  }
};

export const wipeAllData = (): void => {
    localStorage.clear();
    triggerSettingsChange();
};

export const clearShiftData = (): void => {
    localStorage.removeItem(StorageKeys.SHIFT_CONFIG);
    localStorage.removeItem(StorageKeys.EVENTS);
};

export const deleteShiftConfigAndEvents = (shiftId?: string): void => {
    const eventsMap = getEventsMap();
    
    // 1. Remove events
    Object.keys(eventsMap).forEach(key => {
        if (shiftId) {
            // Precise deletion: Only remove events belonging to this shift ID
            eventsMap[key] = eventsMap[key].filter(e => e.shiftId !== shiftId);
        } else {
            // Legacy deletion: Remove system-generated events that lack a shiftId
            // This protects events from new/other shifts that have IDs.
            eventsMap[key] = eventsMap[key].filter(e => {
                if (!e.isSystemGenerated) return true; // Keep manual
                if (e.shiftId) return true; // Keep other shifts
                return false; // Remove legacy generated
            });
        }
        
        if (eventsMap[key].length === 0) delete eventsMap[key];
    });
    
    localStorage.setItem(StorageKeys.EVENTS, JSON.stringify(eventsMap));

    // 2. Remove Config
    if (shiftId) {
        deleteShiftConfigById(shiftId);
    } else {
        // Remove legacy configs (those without ID)
        const configs = getShiftConfigs();
        const keptConfigs = configs.filter(c => !!c.id);
        
        if (keptConfigs.length === 0) {
            localStorage.removeItem(StorageKeys.SHIFT_CONFIG);
        } else {
            localStorage.setItem(StorageKeys.SHIFT_CONFIG, JSON.stringify(keptConfigs));
        }
    }
};

// --- Statistics ---

export interface MonthStatistics {
    workDays: number;
    offDays: number;
    vacationDays: number;
    sickDays: number;
    totalHours: number;
}

export const getStatisticsForRange = (startDate: Date, endDate: Date): MonthStatistics => {
    const eventsMap = getEventsMap();
    
    let stats: MonthStatistics = {
        workDays: 0,
        offDays: 0,
        vacationDays: 0,
        sickDays: 0,
        totalHours: 0
    };

    const current = new Date(startDate);
    current.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(0, 0, 0, 0);

    while (current <= end) {
        const dateString = current.toISOString().split('T')[0];
        const dayEvents = eventsMap[dateString] || [];

        dayEvents.forEach(event => {
            if (event.type === 'Work') {
                stats.workDays++;
                if (event.startTime && event.endTime) {
                    const [startH, startM] = event.startTime.split(':').map(Number);
                    const [endH, endM] = event.endTime.split(':').map(Number);
                    
                    let startMinutes = startH * 60 + startM;
                    let endMinutes = endH * 60 + endM;

                    if (endMinutes < startMinutes) {
                        endMinutes += 24 * 60; 
                    }
                    stats.totalHours += ((endMinutes - startMinutes) / 60);
                }
            } else if (event.type === 'DayOff') {
                stats.offDays++;
            } else if (event.type === 'Vacation') {
                stats.vacationDays++;
            } else if (event.type === 'SickNote') {
                stats.sickDays++;
            }
        });
        
        current.setDate(current.getDate() + 1);
    }

    return stats;
};

// Legacy wrapper
export const getMonthStatistics = (date: Date): MonthStatistics => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0);
    return getStatisticsForRange(startDate, endDate);
};